//! Sprites and their canvas labels on the world map
//! (R-CLAUDE-R3D-ETYKIETY-A).
//!
//! The web draws every map label as a `THREE.Sprite` with a
//! `SpriteMaterial` whose `map` is a `CanvasTexture` painted with the 2D
//! canvas (pin `07d2fbd72`):
//! - the revolt glyph of a city (`gra/src/render/cities.ts:791-831`:
//!   64 × 64 canvas, `'48px serif'`, `fillText('🔥', 32, 36)`,
//!   `SpriteMaterial({ map, transparent: true, depthTest: false })`,
//!   scale 0.9, position (0, 1.35, 0) in the city group);
//! - the city map badge (`gra/src/render/cityMapStatChip.ts:1111-1124`:
//!   `SpriteMaterial({ map, transparent: true, depthTest: false,
//!   toneMapped: false })`, world height 0.52, position (0, 0.92, 0),
//!   `renderOrder` 12; texture `minFilter = LinearFilter`, sRGB);
//! - the yield labels of the city surroundings
//!   (`gra/src/render/cityOkolicaOverlay.ts:214-231`: `depthTest: false`,
//!   `depthWrite: false`, `renderOrder` 20, `center` (0.5, 0.5));
//! - the siege glyph (`gra/src/render/siegeMarker.ts:35-49`, exported by the
//!   CPU siege model with [`crate::scene::Scene::export_gpu`]).
//!
//! The CPU side already ports these canvases 1:1 ([`Canvas2dLite`] text
//! rasteriser with the bundled fonts of `assets/fonts/**` and the colour
//! emoji bitmaps; `ab_glyph` + `rustybuzz`, already dependencies of the
//! crate, so no new font crate is needed). This module turns them into
//! [`BatchTexture`]s and draws each sprite as a camera-facing quad through
//! the shared mesh pipeline ([`super::draw`]).
//!
//! Billboard = three r169 `sprite.glsl.js` vertex shader, evaluated on the
//! CPU per frame:
//!
//! ```text
//! mvPosition = modelViewMatrix * vec4(0, 0, 0, 1)
//! scale      = (length(modelMatrix[0].xyz), length(modelMatrix[1].xyz))
//! if !sizeAttenuation && isPerspective: scale *= -mvPosition.z
//! aligned    = (position.xy - (center - 0.5)) * scale
//! rotated    = rotate(aligned, rotation)
//! mvPosition.xy += rotated
//! ```
//!
//! The view-space offset `(rx, ry, 0)` is the world offset
//! `rx · cameraRight + ry · cameraUp` (the camera world matrix has a unit
//! scale), so a sprite becomes one [`MeshBatch`] whose vertices are those
//! world offsets and whose instance matrix is the translation to the
//! sprite's world origin; the transparent draw order of [`super::draw`]
//! then sorts it by its origin exactly like three sorts sprites
//! (`matrixWorld` position).
//!
//! Material = `SpriteMaterial` defaults (white, opacity 1, `transparent:
//! true`, `depthTest: true`, `depthWrite: true`, `sizeAttenuation: true`,
//! `rotation` 0, `center` (0.5, 0.5)) overridden per web call site; unlit,
//! `diffuseColor = color × map`, no tone mapping (the mesh pipeline has
//! none, so `toneMapped: false` changes nothing). Canvas textures are
//! straight alpha (`premultiplyAlpha` false), `flipY` true, `NoColorSpace`
//! unless the web sets `SRGBColorSpace`.
//!
//! `center` of exported sprites (R-CLAUDE-R3D-ETYKIETY-B): the web never
//! sets `sprite.center` on the scene sprites the CPU export carries (revolt
//! glyph `cities.ts:791-831`, siege glyph `siegeMarker.ts:35-49`), so
//! [`SpriteDraw::from_export`] keeps three's default (0.5, 0.5); overlay
//! sprites that do set it come through [`SpriteDraw::from_overlay`].
//!
//! HP bars are tilted meshes, not sprites ([`super::plates`]); sprites are
//! not pickable on the web ([`super::pick`]). Out of scope: fog opacity of
//! worker icons.

use std::collections::HashMap;

use super::draw::{BatchMaterial, BatchTexture, BatchTopology, FaceSide, MeshBatch, Shading};
use crate::cities::overlay::{CanvasTexture, SpriteNode, TextureFilter};
use crate::jsmath::{js_cos, js_sin};
use crate::pick::camera::PickCamera;
use crate::pick::three::{Mat4, Quat, Vec3};
use crate::raster::text::{map_family, parse_font, shape_text, FALLBACK_FAMILY};
use crate::raster::{Canvas2dLite, RasterError};
use crate::scene::{GlyphTexture, GpuExport, GpuSprite, Texture};

/// One `THREE.Sprite` to draw.
#[derive(Clone, Debug, PartialEq)]
pub struct SpriteDraw {
    /// Debug label of the batch.
    pub label: String,
    /// `sprite.matrixWorld`.
    pub world: Mat4,
    /// `sprite.center`.
    pub center: [f64; 2],
    /// `material.rotation` (radians).
    pub rotation: f64,
    /// `material.sizeAttenuation`.
    pub size_attenuation: bool,
    /// `material.color` (linear).
    pub color: [f32; 3],
    /// `material.opacity`.
    pub opacity: f32,
    /// `material.transparent`.
    pub transparent: bool,
    /// `material.depthTest`.
    pub depth_test: bool,
    /// `material.depthWrite`.
    pub depth_write: bool,
    /// `sprite.renderOrder`.
    pub render_order: i32,
    /// `renderOrder` of the parent group ([`MeshBatch::group_order`]).
    pub group_order: i32,
    /// `material.map` (`None` = white).
    pub texture: Option<BatchTexture>,
}

impl SpriteDraw {
    /// `new THREE.Sprite(new THREE.SpriteMaterial({ map }))` with
    /// `matrixWorld = world`: every other parameter at its three r169
    /// default.
    #[must_use]
    pub fn new(label: impl Into<String>, world: Mat4, texture: Option<BatchTexture>) -> Self {
        Self {
            label: label.into(),
            world,
            center: [0.5, 0.5],
            rotation: 0.0,
            size_attenuation: true,
            color: [1.0; 3],
            opacity: 1.0,
            transparent: true,
            depth_test: true,
            depth_write: true,
            render_order: 0,
            group_order: 0,
            texture,
        }
    }

    /// An overlay [`SpriteNode`] (city badge, yield label, worker icon) of a
    /// group whose `matrixWorld` is `parent_world`, with its painted canvas.
    #[must_use]
    #[allow(clippy::cast_possible_truncation)]
    pub fn from_overlay(
        label: impl Into<String>,
        node: &SpriteNode,
        parent_world: &Mat4,
        texture: &CanvasTexture,
    ) -> Self {
        let local = Mat4::compose(
            Vec3::new(node.position[0], node.position[1], node.position[2]),
            Quat {
                x: 0.0,
                y: 0.0,
                z: 0.0,
                w: 1.0,
            },
            Vec3::new(node.scale[0], node.scale[1], node.scale[2]),
        );
        let m = &node.material;
        Self {
            label: label.into(),
            world: Mat4::multiply(parent_world, &local),
            center: node.center,
            rotation: 0.0,
            size_attenuation: true,
            color: [m.color[0] as f32, m.color[1] as f32, m.color[2] as f32],
            opacity: m.opacity as f32,
            transparent: m.transparent,
            depth_test: m.depth_test,
            depth_write: m.depth_write,
            render_order: node.render_order,
            group_order: 0,
            texture: Some(canvas_texture(texture)),
        }
    }

    /// A sprite of [`GpuExport::sprites`] with its map (a glyph canvas)
    /// rasterised.
    ///
    /// # Errors
    /// [`RasterError`] when the glyph canvas cannot be created.
    pub fn from_export(label: impl Into<String>, s: &GpuSprite) -> Result<Self, RasterError> {
        Self::from_export_with(label, s, &mut GlyphTextures::default())
    }

    /// [`Self::from_export`] with the painted glyphs kept in `glyphs`.
    ///
    /// # Errors
    /// As [`Self::from_export`].
    #[allow(clippy::cast_possible_truncation)]
    pub fn from_export_with(
        label: impl Into<String>,
        s: &GpuSprite,
        glyphs: &mut GlyphTextures,
    ) -> Result<Self, RasterError> {
        let m = &s.material;
        let texture = match m.map {
            Some(Texture::Glyph(g)) => Some(glyphs.get(&g)?),
            None => None,
        };
        Ok(Self {
            label: label.into(),
            world: Mat4::from_f32(&s.world),
            center: [0.5, 0.5],
            rotation: 0.0,
            size_attenuation: true,
            color: s.base_color,
            opacity: m.opacity as f32,
            transparent: m.transparent,
            depth_test: m.depth_test,
            depth_write: m.depth_write,
            render_order: s.render_order,
            group_order: 0,
            texture,
        })
    }

    /// `(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz))`.
    #[must_use]
    pub fn world_scale(&self) -> [f64; 2] {
        let e = &self.world.e;
        [
            Vec3::new(e[0], e[1], e[2]).length(),
            Vec3::new(e[4], e[5], e[6]).length(),
        ]
    }

    /// View-space corners of the quad (three's sprite geometry order:
    /// (−½, −½), (½, −½), (½, ½), (−½, ½)) for a camera with
    /// `matrixWorldInverse = view` and a perspective projection.
    #[must_use]
    pub fn view_corners(&self, view: &Mat4) -> [[f64; 3]; 4] {
        let mv = self.world.position().apply_matrix4(view);
        let mut scale = self.world_scale();
        if !self.size_attenuation {
            scale = [scale[0] * -mv.z, scale[1] * -mv.z];
        }
        // GLSL `sin` / `cos` of the shader; `Math`-exact helpers of the crate.
        let (s, c) = (js_sin(self.rotation), js_cos(self.rotation));
        let corner = |px: f64, py: f64| {
            let ax = (px - (self.center[0] - 0.5)) * scale[0];
            let ay = (py - (self.center[1] - 0.5)) * scale[1];
            [mv.x + (c * ax - s * ay), mv.y + (s * ax + c * ay), mv.z]
        };
        [
            corner(-0.5, -0.5),
            corner(0.5, -0.5),
            corner(0.5, 0.5),
            corner(-0.5, 0.5),
        ]
    }

    /// The camera-facing quad of this sprite for `camera` on a
    /// `width × height` viewport.
    #[must_use]
    #[allow(clippy::cast_possible_truncation)]
    pub fn batch(&self, camera: &PickCamera, width: u32, height: u32) -> MeshBatch {
        self.batch_for_camera_world(&camera.matrices(f64::from(width), f64::from(height)).world)
    }

    /// [`Self::batch`] for a camera given by its `matrixWorld` (any camera
    /// pose, e.g. the initial `buildScene` camera of the web comparison).
    #[must_use]
    #[allow(clippy::cast_possible_truncation)]
    pub fn batch_for_camera_world(&self, cam_world: &Mat4) -> MeshBatch {
        let cam_world = *cam_world;
        let view = cam_world.invert();
        let mv = self.world.position().apply_matrix4(&view);
        let e = &cam_world.e;
        let right = Vec3::new(e[0], e[1], e[2]);
        let up = Vec3::new(e[4], e[5], e[6]);
        let mut positions = Vec::with_capacity(12);
        for [x, y, _] in self.view_corners(&view) {
            let off = right.scale(x - mv.x).add_vec(up.scale(y - mv.y));
            positions.extend_from_slice(&[off.x as f32, off.y as f32, off.z as f32]);
        }
        let origin = self.world.position();
        let mut m = [0.0f32; 16];
        m[0] = 1.0;
        m[5] = 1.0;
        m[10] = 1.0;
        m[15] = 1.0;
        m[12] = origin.x as f32;
        m[13] = origin.y as f32;
        m[14] = origin.z as f32;
        MeshBatch {
            label: self.label.clone(),
            positions,
            vertex_colors: vec![1.0; 12],
            normals: Vec::new(),
            uvs: vec![0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0],
            indices: vec![0, 1, 2, 0, 2, 3],
            topology: BatchTopology::Triangles,
            texture: self.texture.clone(),
            matrices: vec![m],
            colors: vec![self.color],
            material: BatchMaterial {
                shading: Shading::Unlit,
                flat: false,
                emissive: [0.0; 3],
                opacity: self.opacity,
                transparent: self.transparent,
                depth_write: self.depth_write,
                depth_test: self.depth_test,
                side: FaceSide::Front,
                polygon_offset: None,
            },
            render_order: self.render_order,
            group_order: self.group_order,
            sort_center: None,
            sort_point: Some([origin.x, origin.y, origin.z]),
        }
    }
}

/// A canvas texture of the CPU overlay modules as a [`BatchTexture`]
/// (straight alpha, its `colorSpace`, `flipY` and minification filter).
#[must_use]
pub fn canvas_texture(t: &CanvasTexture) -> BatchTexture {
    BatchTexture {
        width: t.width,
        height: t.height,
        rgba: t.rgba.clone(),
        srgb: t.srgb,
        flip_y: t.flip_y,
        mipmaps: t.min_filter == TextureFilter::LinearMipmapLinear && t.generate_mipmaps,
    }
}

/// Outline width (px) the browser adds to the glyph of a bold `ctx.font`
/// that none of its families has: the system fallback face is a regular one,
/// so Blink asks Skia for synthetic bold (outline stroked with a mitre join,
/// `SkScalerContext` fake bold: size / 24 up to 9 px … size / 32 from 36 px).
/// Measured in Chromium for `bold 96px Arial` + U+2694: the canvas equals
/// `fillText` + `strokeText` with `lineWidth` 3 to 0.42 px of coverage. The
/// bundled bold fallback draws this symbol with the regular outline.
fn synthetic_bold_width(g: &GlyphTexture) -> Option<f64> {
    let spec = parse_font(g.font)?;
    let shaped = shape_text(&spec, g.glyph.encode_utf8(&mut [0u8; 4]));
    let fallback = FALLBACK_FAMILY.face(spec.weight);
    let from_fallback = shaped.glyphs.iter().all(|p| p.face == fallback);
    let named = spec
        .families
        .iter()
        .any(|f| map_family(f) == Some(FALLBACK_FAMILY));
    if spec.weight < 600 || !from_fallback || named {
        return None;
    }
    let t = ((spec.size_px - 9.0) / 27.0).clamp(0.0, 1.0);
    Some(spec.size_px * (1.0 / 24.0 + t * (1.0 / 32.0 - 1.0 / 24.0)))
}

/// The canvas of a [`GlyphTexture`] (`size × size`, `ctx.font = font`,
/// `textAlign = 'center'`, `textBaseline = 'middle'`, default black
/// `fillStyle`, `fillText(glyph, x, y)`) as `new THREE.CanvasTexture(c)`
/// leaves it: `NoColorSpace`, `flipY`, mipmapped minification.
///
/// # Errors
/// [`RasterError`] for an invalid canvas size.
pub fn glyph_texture(g: &GlyphTexture) -> Result<BatchTexture, RasterError> {
    let mut ctx = Canvas2dLite::new(g.size, g.size)?;
    ctx.set_font(g.font);
    ctx.set_text_align("center");
    ctx.set_text_baseline("middle");
    let mut buf = [0u8; 4];
    ctx.fill_text(
        g.glyph.encode_utf8(&mut buf),
        f64::from(g.x),
        f64::from(g.y),
    );
    if let Some(extra) = synthetic_bold_width(g) {
        ctx.set_line_join("miter");
        ctx.set_line_width(extra);
        ctx.stroke_text(
            g.glyph.encode_utf8(&mut buf),
            f64::from(g.x),
            f64::from(g.y),
        );
    }
    Ok(BatchTexture {
        width: g.size,
        height: g.size,
        rgba: ctx.to_rgba8_straight().into(),
        srgb: false,
        flip_y: true,
        mipmaps: true,
    })
}

/// Painted glyph canvases ([`glyph_texture`]) kept between frames (the web
/// keeps the canvas of a sprite with the sprite).
#[derive(Clone, Debug, Default)]
pub struct GlyphTextures(Vec<(GlyphTexture, BatchTexture)>);

impl GlyphTextures {
    fn get(&mut self, g: &GlyphTexture) -> Result<BatchTexture, RasterError> {
        if let Some((_, t)) = self.0.iter().find(|(k, _)| k == g) {
            return Ok(t.clone());
        }
        let t = glyph_texture(g)?;
        self.0.push((*g, t.clone()));
        Ok(t)
    }
}

/// The sprites of a scene export, labelled `"{prefix}/sprite#<node>"`.
///
/// # Errors
/// See [`SpriteDraw::from_export`].
pub fn export_sprites(
    export: &GpuExport,
    prefix: &str,
    glyphs: &mut GlyphTextures,
) -> Result<Vec<SpriteDraw>, RasterError> {
    let label = |s: &GpuSprite| format!("{prefix}/sprite#{}", s.node);
    export
        .sprites
        .iter()
        .map(|s| SpriteDraw::from_export_with(label(s), s, glyphs))
        .collect()
}

/// Every sprite of a scene export as a camera-facing batch.
///
/// # Errors
/// See [`SpriteDraw::from_export`].
pub fn export_sprite_batches(
    export: &GpuExport,
    prefix: &str,
    camera: &PickCamera,
    width: u32,
    height: u32,
) -> Result<Vec<MeshBatch>, RasterError> {
    let sprites = export_sprites(export, prefix, &mut GlyphTextures::default())?;
    let batches = sprites.iter().map(|s| s.batch(camera, width, height));
    Ok(batches.collect())
}

/// Screen-space height in pixels of a sprite of world height `world_h`
/// at view depth `depth` (`-mvPosition.z`) on a viewport `height` px tall
/// with vertical projection factor `p11` (`projectionMatrix[1][1]`), as
/// three's sprite shader projects it.
#[must_use]
pub fn projected_height_px(
    world_h: f64,
    depth: f64,
    p11: f64,
    height: u32,
    size_attenuation: bool,
) -> f64 {
    let h = if size_attenuation {
        world_h
    } else {
        world_h * depth
    };
    h * p11 / depth * f64::from(height) * 0.5
}

/// The city badge sprites of `chips` (`statSprites`, `cities.ts:452`,
/// `:944-960`) as [`SpriteDraw`]s: each live, visible badge under the
/// `matrixWorld` of its city group in `cities` (the group root: position and
/// scale 1.38), with its texture painted by
/// [`crate::cities::overlay::stat_chip::render_city_map_badge`] with the
/// medallion images of `assets` (the web texture after every `Image` has
/// loaded and repainted it; `None` = the first paint, no image, e.g.
/// [`crate::cities::overlay::badge_assets::BundledBadgeAssets`] for the
/// civ sigil and leader portrait of the pin). A badge whose
/// group is gone or hidden (fog of war, `grp.visible`) is not drawn, as
/// three skips a child of an invisible group.
///
/// `textures` caches the painted canvas per `cityMapBadgeKey`
/// (`statTexCache`).
///
/// # Errors
/// [`RasterError`] when a badge canvas cannot be painted.
pub fn city_badge_sprites(
    chips: &crate::cities::CityStatChips,
    cities: &crate::models::cities::renderer::CityRenderer,
    assets: Option<&dyn crate::cities::overlay::stat_chip::CityMapBadgeAssets>,
    device_pixel_ratio: Option<f64>,
    textures: &mut HashMap<String, CanvasTexture>,
) -> Result<Vec<SpriteDraw>, RasterError> {
    let mut out = Vec::new();
    for chip in chips.chips() {
        if !chip.sprite.visible {
            continue;
        }
        let Some(grp) = cities.city(&chip.city_id) else {
            continue;
        };
        if !grp.visible() {
            continue;
        }
        if !textures.contains_key(&chip.key) {
            let t = crate::cities::overlay::stat_chip::render_city_map_badge(
                &chip.input,
                assets,
                device_pixel_ratio,
            )?;
            textures.insert(chip.key.clone(), t.texture);
        }
        let parent = Mat4 {
            e: grp.model.local_matrix(crate::scene::ROOT).e,
        };
        out.push(SpriteDraw::from_overlay(
            format!("badge:{}", chip.city_id),
            &chip.sprite,
            &parent,
            &textures[&chip.key],
        ));
    }
    Ok(out)
}

/// Label prefix of the route turn labels (`_makePathTurnLabelSprite`).
pub const ROUTE_TURN_LABEL: &str = "route-turn";

/// The canvas of `_makePathTurnLabelSprite(text)` (`units.ts:6686-6711` @
/// `07d2fbd72`): 128 x 48, rounded box `rgba(8,12,22,0.88)` with a 2 px
/// `#e0b24a` outline, `bold 20px Segoe UI, Arial, sans-serif` text
/// `#f5e6b8` centred at `(64, 25)`; `new THREE.CanvasTexture(canvas)`
/// (`NoColorSpace`, `flipY`, mipmapped minification).
///
/// # Errors
/// [`RasterError`] when the canvas cannot be created.
pub fn path_turn_label_texture(text: &str) -> Result<BatchTexture, RasterError> {
    const W: u32 = 128;
    const H: u32 = 48;
    const PAD: f64 = 4.0;
    let mut ctx = Canvas2dLite::new(W, H)?;
    ctx.set_fill_style("rgba(8,12,22,0.88)");
    ctx.set_stroke_style("#e0b24a");
    ctx.set_line_width(2.0);
    ctx.begin_path();
    ctx.round_rect(
        PAD,
        PAD,
        f64::from(W) - PAD * 2.0,
        f64::from(H) - PAD * 2.0,
        6.0,
    )?;
    ctx.fill();
    ctx.stroke();
    ctx.set_fill_style("#f5e6b8");
    ctx.set_font("bold 20px Segoe UI, Arial, sans-serif");
    ctx.set_text_align("center");
    ctx.set_text_baseline("middle");
    ctx.fill_text(text, f64::from(W) / 2.0, f64::from(H) / 2.0 + 1.0);
    Ok(BatchTexture {
        width: W,
        height: H,
        rgba: ctx.to_rgba8_straight().into(),
        srgb: false,
        flip_y: true,
        mipmaps: true,
    })
}

/// The label sprites of a route (`setPathRoute` turn stops / `turnLabel`,
/// `units.ts:6666-6683`): `SpriteMaterial({ map, transparent: true,
/// depthTest: false })`, `scale (0.55, 0.22, 1)`, `renderOrder = 12`, at
/// [`crate::map_units::RouteLabel::position`].
///
/// # Errors
/// See [`path_turn_label_texture`].
pub fn route_label_sprites(
    route: &crate::map_units::PathRoute,
) -> Result<Vec<SpriteDraw>, RasterError> {
    route_label_sprites_with(route, &mut HashMap::new())
}

/// [`route_label_sprites`] with the painted canvases kept in `textures`, one
/// per text; those of texts the route does not show are dropped.
///
/// # Errors
/// See [`path_turn_label_texture`].
pub fn route_label_sprites_with<S: std::hash::BuildHasher>(
    route: &crate::map_units::PathRoute,
    textures: &mut HashMap<String, BatchTexture, S>,
) -> Result<Vec<SpriteDraw>, RasterError> {
    textures.retain(|text, _| route.labels.iter().any(|l| l.text == *text));
    for l in &route.labels {
        if !textures.contains_key(&l.text) {
            textures.insert(l.text.clone(), path_turn_label_texture(&l.text)?);
        }
    }
    route
        .labels
        .iter()
        .enumerate()
        .map(|(i, l)| {
            let world = Mat4::compose(
                Vec3::new(l.position.0, l.position.1, l.position.2),
                Quat {
                    x: 0.0,
                    y: 0.0,
                    z: 0.0,
                    w: 1.0,
                },
                Vec3::new(l.scale.0, l.scale.1, 1.0),
            );
            let mut s = SpriteDraw::new(
                format!("{ROUTE_TURN_LABEL}#{i}:{}", l.text),
                world,
                textures.get(&l.text).cloned(),
            );
            s.depth_test = false;
            s.render_order = l.render_order;
            Ok(s)
        })
        .collect()
}
