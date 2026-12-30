//! Unit stat plates (movement / HP bars) on the world map
//! (R-CLAUDE-R3D-ETYKIETY-B).
//!
//! How the web draws them (pin `07d2fbd72`,
//! `gra/src/render/unitStatPlate.ts`):
//! - the plate is **not** a sprite: it is one group tilted by
//!   `-PLATE_TILT_RAD` (52°, the game camera elevation, `:299`, `:774`)
//!   at `y = PLATE_BG_Y` (`:773`) under the token group, whose children are
//!   `THREE.Mesh`es in that one plane (`:770-812`) — the background quad
//!   with its canvas (`:403-447`), the movement fill (`+PLATE_BAR_DY`) and
//!   the HP fill (`-PLATE_BAR_DY`) anchored on their left edge and scaled in
//!   x to `PLATE_BAR_W · frac` (`:748-754`, `:895-907`), the gold divider,
//!   the owner icon and the army-power box;
//! - material = `makeFlatMaterial` (`:379-393`): `MeshStandardMaterial` with a
//!   black diffuse, the colour (and the map) through `emissive` /
//!   `emissiveMap`, `transparent`, `depthTest: false`, `depthWrite: false`,
//!   `toneMapped: false`, `DoubleSide` — i.e. the output is the emissive
//!   colour × texel plus the specular light of a black dielectric (`F0` 0.04,
//!   `roughness` 1), alpha = texel alpha: [`Shading::EmissiveMap`]. The sun
//!   lifts the dark parts by about 13 levels (sRGB), the bright ones by a few;
//! - HP colour bands (`hpBandFor`, `:456-460`): `frac ≤ 0.30` red
//!   `0xd44b3c`, `≤ 0.60` amber `0xd9a133`, else green `0x50b070`
//!   (`unitVitalsPalette.ts`); missing data = full bar (`barFraction`,
//!   `:705-712`);
//! - render orders 11 (background), 12 (fills), 13 (divider), 14/15 (owner
//!   icon, power box).
//!
//! The tree itself (positions, scales, colours, visibility) is the CPU port
//! [`crate::units::overlay::stat_plate::build_stat_plate`]; this module only
//! turns an [`OverlayTree`] into [`MeshBatch`]es under the token's
//! `matrixWorld`. Cities have no HP bar on the web map (no health bar in
//! `cities.ts` / `cityMapStatChip.ts` at the pin), so none is drawn here.
//!
//! Textures: the background, the power frame and the power digits are
//! painted by the CPU port ([`plate_texture`]); a node whose texture cannot
//! be resolved (the owner medallion, which needs the portrait / sigil image
//! assets) is left out rather than drawn as a white quad. The medallion, the
//! upgrade badges and the stars are drawn by [`super::token_signs`], the two
//! former with the same material as the plate.

use std::collections::HashMap;

use super::draw::{
    geometry_bounds_center, world_sort_point, BatchMaterial, BatchTexture, BatchTopology, FaceSide,
    MeshBatch, Shading,
};
use crate::map_units::{MapToken, MapUnitRenderer};
use crate::pick::three::{Mat4, Quat, Vec3};
use crate::units::overlay::stat_plate::{
    build_stat_plate, render_plate_background, render_power_digit, render_power_frame,
};
use crate::units::overlay::{
    MaterialKind, NodeKind, OverlayTexture, OverlayTree, Side, TextureFilter, TextureRef,
};

/// `matrixWorld` of every node of `tree` with the tree root under
/// `parent_world` (`updateMatrixWorld`, Euler XYZ rotations).
#[must_use]
pub fn overlay_world_matrices(tree: &OverlayTree, parent_world: &Mat4) -> Vec<Mat4> {
    let mut out: Vec<Mat4> = Vec::with_capacity(tree.nodes.len());
    for n in &tree.nodes {
        let local = Mat4::compose(
            Vec3::new(n.position[0], n.position[1], n.position[2]),
            Quat::from_euler_xyz(n.rotation[0], n.rotation[1], n.rotation[2]),
            Vec3::new(n.scale[0], n.scale[1], n.scale[2]),
        );
        let parent = n.parent.map_or(*parent_world, |p| out[p]);
        out.push(Mat4::multiply(&parent, &local));
    }
    out
}

/// Whether a node and all its ancestors are visible (three skips a
/// subtree under an invisible group).
fn effectively_visible(tree: &OverlayTree, mut i: usize) -> bool {
    loop {
        let n = &tree.nodes[i];
        if !n.visible {
            return false;
        }
        match n.parent {
            Some(p) => i = p,
            None => return true,
        }
    }
}

pub(super) fn overlay_texture(t: &OverlayTexture) -> BatchTexture {
    BatchTexture {
        width: t.width,
        height: t.height,
        rgba: t.rgba.clone().into(),
        srgb: t.srgb,
        flip_y: t.flip_y,
        mipmaps: t.min_filter == TextureFilter::LinearMipmapLinear && t.generate_mipmaps,
    }
}

/// The canvas of a plate texture painted by the CPU port; `None` for
/// textures that need image assets (owner medallion, upgrade badges).
#[must_use]
pub fn plate_texture(r: &TextureRef) -> Option<BatchTexture> {
    let t = match r {
        TextureRef::PlateBackground => render_plate_background().ok()?,
        TextureRef::PowerFrame => render_power_frame().ok()?,
        TextureRef::PowerDigit(d) => render_power_digit(*d).ok()??,
        TextureRef::OwnerEmblem(_) | TextureRef::UpgradeBadge(..) => return None,
    };
    Some(overlay_texture(&t))
}

/// Draw batches of the meshes of an overlay tree whose root hangs under
/// `parent_world`; `textures` resolves each map (`None` = node left out).
/// Sprite nodes (legacy medallion only) are not drawn here.
#[must_use]
#[allow(clippy::cast_possible_truncation)] // f64 → f32 for the GPU
pub fn overlay_batches(
    tree: &OverlayTree,
    parent_world: &Mat4,
    label: &str,
    textures: &mut dyn FnMut(&TextureRef) -> Option<BatchTexture>,
) -> Vec<MeshBatch> {
    let worlds = overlay_world_matrices(tree, parent_world);
    let mut out = Vec::new();
    for (i, n) in tree.nodes.iter().enumerate() {
        let NodeKind::Mesh { geometry, material } = &n.kind else {
            continue;
        };
        if !effectively_visible(tree, i) {
            continue;
        }
        let texture = match material.emissive_map.as_ref().or(material.map.as_ref()) {
            Some(r) => match textures(r) {
                Some(t) => Some(t),
                None => continue,
            },
            None => None,
        };
        let mesh = geometry.mesh();
        #[allow(clippy::cast_possible_truncation)] // a few dozen vertices
        let indices = mesh
            .indices
            .clone()
            .unwrap_or_else(|| (0..mesh.vertex_count() as u32).collect());
        let f32s = |c: [f64; 3]| [c[0] as f32, c[1] as f32, c[2] as f32];
        let emissive = material.emissive.unwrap_or(material.color);
        // The veteran / commander stars (`tone_mapped`, no map) are lit.
        let lit = material.kind == MaterialKind::Standard && material.tone_mapped;
        let (shading, colour, normals) = if lit {
            let shading = Shading::Standard {
                metalness: material.metalness.unwrap_or(0.0) as f32,
                roughness: material.roughness.unwrap_or(1.0) as f32,
            };
            (shading, f32s(material.color), mesh.normals.clone())
        } else if material.kind == MaterialKind::Standard {
            // `makeFlatMaterial`: every part of the plate, the badge row.
            (Shading::EmissiveMap, f32s(emissive), mesh.normals.clone())
        } else {
            (Shading::Unlit, f32s(emissive), Vec::new())
        };
        let sort_center = geometry_bounds_center(&mesh.positions);
        out.push(MeshBatch {
            label: format!("{label}/{i}"),
            vertex_colors: vec![1.0; mesh.positions.len()],
            normals,
            uvs: mesh.uvs.clone(),
            positions: mesh.positions,
            indices,
            topology: BatchTopology::Triangles,
            texture,
            matrices: vec![worlds[i].to_f32()],
            colors: vec![colour],
            material: BatchMaterial {
                shading,
                flat: false,
                emissive: if lit { f32s(emissive) } else { [0.0; 3] },
                opacity: material.opacity as f32,
                transparent: material.transparent,
                depth_write: material.depth_write,
                depth_test: material.depth_test,
                side: match material.side {
                    Side::Front => FaceSide::Front,
                    Side::Double => FaceSide::Double,
                },
                polygon_offset: None,
            },
            render_order: n.render_order,
            // Plate, badge row and stars are groups with `renderOrder` 0.
            group_order: 0,
            sort_center,
            sort_point: Some(world_sort_point(&worlds[i].e, sort_center)),
        });
    }
    out
}

/// A caching resolver around [`plate_texture`] (each canvas painted once,
/// like the web module singletons).
pub fn cached_plate_textures() -> impl FnMut(&TextureRef) -> Option<BatchTexture> {
    let mut cache: HashMap<TextureRef, Option<BatchTexture>> = HashMap::new();
    move |r: &TextureRef| {
        cache
            .entry(r.clone())
            .or_insert_with(|| plate_texture(r))
            .clone()
    }
}

/// Stat plates (bars, divider, background, power box) of every visible
/// unit token, in `tokens` order, each under its token's `matrixWorld`.
#[must_use]
pub fn unit_plate_batches(units: &MapUnitRenderer) -> Vec<MeshBatch> {
    let mut textures = cached_plate_textures();
    units
        .tokens()
        .filter(|t| t.visible())
        .flat_map(|t| token_plate_batches(t, &mut textures))
        .collect()
}

/// The stat plate of one token under its `matrixWorld`.
pub(super) fn token_plate_batches(
    t: &MapToken,
    textures: &mut dyn FnMut(&TextureRef) -> Option<BatchTexture>,
) -> Vec<MeshBatch> {
    let tree = build_stat_plate(t.overlays.plate_owner.as_ref(), &t.overlays.plate_vitals);
    let world = Mat4 {
        e: t.model.local_matrix(crate::scene::ROOT).e,
    };
    overlay_batches(&tree, &world, &format!("plate:{}", t.id), textures)
}
