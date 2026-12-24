//! The signs of a unit token and the band of a general
//! (R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223): veteran stars, commander star,
//! Barracks / Forge badges, owner medallion of the stat plate, 7-hex band.
//!
//! Web (pin `07d2fbd72`), all from `UnitRenderer.sync` (`units.ts:6204-6237`)
//! for every owner alike:
//! - `applyUnitVeteranBadgeStarCount` (`unitVeteranBadges.ts:252-265`) and
//!   `applyUnitCommanderStar` (`:272-301`): opaque `MeshStandardMaterial`
//!   solids, depth tested, `renderOrder` 0, no shadow flags;
//! - `applyUnitUpgradeBadgeRow` (`unitUpgradeBadges.ts:411-429`) and the owner
//!   medallion (`unitStatPlate.ts:803-810`): quads with `makeFlatMaterial`
//!   (`:379-393`), no depth test, `renderOrder` 13 / 14;
//! - `_syncGeneralRing` (`units.ts:6915-6932`): a scene-level band, not a child
//!   of the token, `renderOrder` 13, depth tested, no depth write.
//!
//! The trees and canvases are the CPU ports of [`crate::units::overlay`] and
//! [`crate::map_units::general_ring`]; this module only draws the state
//! [`MapUnitRenderer::sync`] keeps. A hidden token (fog of war, a stack member
//! that is not the representative) draws none of them (`units.ts:6260-6262`
//! for the band).
//!
//! Camera distance: the stars are token meshes with `renderOrder` 0, so
//! `applySmallPartLod` hides them below 3 px ([`super::part_lod`]); badges
//! (`renderOrder` ≠ 0) and the medallion (inside `unitStatPlate`) stay. The band
//! is widened by [`MapUnitRenderer::apply_general_ring_lod`] before the call.
//!
//! The `renderOrder` of a token group on a city hex (55, `units.ts:6001`) is not
//! added: three takes the group order from the innermost `THREE.Group`, here
//! the badge groups with 0.

use std::collections::HashMap;

use super::draw::{BatchTexture, MeshBatch};
use super::objects::scene_batches;
use super::part_lod::bounding_radius;
use super::plates::{overlay_batches, overlay_texture};
use crate::map_units::{MapToken, MapUnitRenderer};
use crate::pick::three::Mat4;
use crate::units::overlay::emblem::{render_owner_emblem, OwnerEmblemAssets, OwnerEmblemContext};
use crate::units::overlay::stat_plate::build_stat_plate;
use crate::units::overlay::upgrade_badges::{
    build_upgrade_badge_row, render_upgrade_badge, UpgradeBadgeAssets,
};
use crate::units::overlay::veteran_badges::{build_commander_star, build_veteran_badge};
use crate::units::overlay::{NodeKind, OverlayTree, TextureRef};

/// Label prefix of the veteran stars (`stars:<unit id>/<node>`).
pub const STARS_LABEL: &str = "stars:";
/// Label prefix of the commander star (`commander:<unit id>/<node>`).
pub const COMMANDER_LABEL: &str = "commander:";
/// Label prefix of the Barracks badge (`barracks:<unit id>/<node>`).
pub const BARRACKS_LABEL: &str = "barracks:";
/// Label prefix of the Forge badge (`forge:<unit id>/<node>`).
pub const FORGE_LABEL: &str = "forge:";
/// Label prefix of the owner medallion (`owner:<unit id>/<node>`).
pub const OWNER_LABEL: &str = "owner:";
/// Label prefix of a general band (`general:<unit id>#0`).
pub const GENERAL_LABEL: &str = "general:";

/// The image source of the token signs (portraits, sigils, building icons).
pub trait TokenSignAssets: OwnerEmblemAssets + UpgradeBadgeAssets {}
impl<T: OwnerEmblemAssets + UpgradeBadgeAssets> TokenSignAssets for T {}

/// Painted canvases of the signs, one per variant key as in the web module
/// caches (`unitOwnerEmblem.ts` / `unitUpgradeBadges.ts` `assetByKey`): the
/// first owner context of a key paints it. Keep it between frames.
#[derive(Clone, Debug, Default)]
pub struct TokenSignTextures(HashMap<TextureRef, Option<BatchTexture>>);

impl TokenSignTextures {
    /// Number of painted canvases.
    #[must_use]
    pub fn len(&self) -> usize {
        self.0.len()
    }

    /// Whether nothing was painted yet.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }

    fn get(
        &mut self,
        key: &TextureRef,
        owner: Option<&OwnerEmblemContext>,
        assets: &dyn TokenSignAssets,
    ) -> Option<BatchTexture> {
        self.0
            .entry(key.clone())
            .or_insert_with(|| match key {
                TextureRef::OwnerEmblem(_) => render_owner_emblem(owner?, Some(&Emblem(assets)))
                    .ok()
                    .map(|t| overlay_texture(&t.texture)),
                TextureRef::UpgradeBadge(path, level) => {
                    render_upgrade_badge(*path, *level, Some(&Badge(assets)))
                        .ok()?
                        .map(|t| overlay_texture(&t.texture))
                }
                _ => None,
            })
            .clone()
    }
}

/// `&dyn TokenSignAssets` as its supertraits (no trait upcasting at the MSRV).
struct Emblem<'a>(&'a dyn TokenSignAssets);
impl OwnerEmblemAssets for Emblem<'_> {
    fn leader_portrait_jpeg(&self, civ_id: &str, era: f64) -> Option<Vec<u8>> {
        self.0.leader_portrait_jpeg(civ_id, era)
    }
    fn civ_sigil_svg(&self, civ_id: &str) -> String {
        self.0.civ_sigil_svg(civ_id)
    }
    fn barbarian_sigil_svg(&self) -> String {
        self.0.barbarian_sigil_svg()
    }
}
struct Badge<'a>(&'a dyn TokenSignAssets);
impl UpgradeBadgeAssets for Badge<'_> {
    fn barracks_svg(&self) -> String {
        self.0.barracks_svg()
    }
    fn forge_svg(&self) -> String {
        self.0.forge_svg()
    }
}

/// `tree` with only the mesh nodes `keep` accepts left visible.
fn only(mut tree: OverlayTree, keep: impl Fn(&TextureRef) -> bool) -> OverlayTree {
    for n in &mut tree.nodes {
        if let NodeKind::Mesh { material, .. } = &n.kind {
            n.visible = n.visible && material.emissive_map.as_ref().is_some_and(&keep);
        }
    }
    tree
}

/// The sign trees of one token with their label prefixes: the plate reduced to
/// its owner medallion, the badge row split into its two icons.
fn token_trees(t: &MapToken) -> Vec<(&'static str, OverlayTree)> {
    use crate::units::overlay::upgrade_badges::BadgePath;
    let o = &t.overlays;
    let mut out = Vec::new();
    if o.commander_star {
        out.push((COMMANDER_LABEL, build_commander_star()));
    }
    if let Some(row) = build_upgrade_badge_row(
        o.badge_row.armor,
        o.badge_row.soft,
        o.badge_row.stars.into(),
    ) {
        for (label, path) in [
            (BARRACKS_LABEL, BadgePath::Soft),
            (FORGE_LABEL, BadgePath::Armor),
        ] {
            let one = |r: &TextureRef| matches!(r, TextureRef::UpgradeBadge(p, _) if *p == path);
            out.push((label, only(row.clone(), one)));
        }
    }
    if let Some(stars) = build_veteran_badge(o.veteran_stars.into()) {
        out.push((STARS_LABEL, stars));
    }
    if o.plate_owner.is_some() {
        let plate = build_stat_plate(o.plate_owner.as_ref(), &o.plate_vitals);
        out.push((
            OWNER_LABEL,
            only(plate, |r| matches!(r, TextureRef::OwnerEmblem(_))),
        ));
    }
    out
}

/// Whether `SmallPartLod` leaves `b` drawn (`smallPartLod.ts:103-131`): a mesh
/// with a `renderOrder` is never cut, another one needs a diameter of at least
/// `cutoff`. `scale` = product of the largest axis scales up to the scene.
fn survives_lod(b: &MeshBatch, scale: f64, cutoff: f64) -> bool {
    b.render_order != 0 || bounding_radius(&b.positions) * scale * 2.0 >= cutoff
}

/// The signs of every visible unit token, in `tokens` order, under the token's
/// `matrixWorld`. `lod_cutoff` = [`super::small_part_cutoff`] of the frame
/// (`unitRenderer.applySmallPartLod`, `main.ts:44291`), `None` = no LOD.
/// The bars, frame and digits of the plate are [`super::unit_plate_batches`].
#[must_use]
pub fn unit_sign_batches(
    units: &MapUnitRenderer,
    assets: &dyn TokenSignAssets,
    textures: &mut TokenSignTextures,
    lod_cutoff: Option<f64>,
) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for t in units.tokens().filter(|t| t.visible()) {
        let root = &t.model.nodes[crate::scene::ROOT];
        let s = root.scale;
        let token_scale = s.x.abs().max(s.y.abs()).max(s.z.abs());
        let world = Mat4 {
            e: t.model.local_matrix(crate::scene::ROOT).e,
        };
        let owner = t.overlays.plate_owner.as_ref();
        for (label, tree) in token_trees(t) {
            let batches = overlay_batches(&tree, &world, &format!("{label}{}", t.id), &mut |r| {
                textures.get(r, owner, assets)
            });
            out.extend(batches.into_iter().filter(|b| {
                let node = b.label.rsplit_once('/').and_then(|(_, n)| n.parse().ok());
                let k = node
                    .and_then(|n: usize| tree.nodes.get(n))
                    .map_or(1.0, |n| {
                        n.scale.iter().fold(0.0, |a: f64, v| a.max(v.abs()))
                    });
                lod_cutoff.is_none_or(|c| survives_lod(b, token_scale * k, c))
            }));
        }
    }
    out
}

/// The 7-hex bands of the visible generals (`generalRings`, `Map` order) at
/// their current width; a hidden band exports no mesh.
#[must_use]
pub fn general_ring_batches(units: &MapUnitRenderer) -> Vec<MeshBatch> {
    units
        .general_rings()
        .iter()
        .flat_map(|(id, e)| scene_batches(&e.ring.scene, &format!("{GENERAL_LABEL}{id}")))
        .collect()
}
