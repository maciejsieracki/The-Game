//! The map label sprites whose state the CPU modules already keep: stack
//! badge `×N`, army hunger skull, gold deficit coin, worker icons and yield
//! labels (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223).
//!
//! Web (pin `07d2fbd72`):
//! - `render/units.ts:6289-6303`, `:6470-6492` stack badge;
//!   `:6340-6467` suffering icons. Children of the token group, so the token
//!   scale (1.22 on a city hex) applies to position and size. The canvases
//!   are plain `new THREE.CanvasTexture(canvas)`: `NoColorSpace`, mipmapped
//!   minification; `SpriteMaterial({ map, transparent, opacity, depthTest:
//!   false })`;
//! - `render/workerFieldOverlay.ts:111-156`, `render/cityOkolicaOverlay.ts:
//!   183-237`: scene-level sprites, `LinearFilter`, sRGB, `depthTest` and
//!   `depthWrite` off, `toneMapped: false`.
//!
//! None of them depends on the camera zoom: the world size, the opacity and
//! the visibility are constant, `sizeAttenuation` is the three default.
//! Position, scale, opacity and `renderOrder` come from
//! [`crate::map_units::consts`], [`SufferingIcon`] and the overlay
//! [`crate::cities::overlay::SpriteNode`]s.

use std::collections::HashMap;
use std::f64::consts::PI;

use super::draw::BatchTexture;
use super::sprites::SpriteDraw;
use crate::cities::overlay::okolica::CityOkolicaOverlay;
use crate::cities::overlay::worker_field::{render_worker_icon, WorkerFieldOverlay};
use crate::cities::overlay::{CanvasTexture, TextureRef};
use crate::map_units::consts::{STACK_BADGE_POSITION, STACK_BADGE_RENDER_ORDER, STACK_BADGE_SCALE};
use crate::map_units::{MapUnitRenderer, SufferingIcon};
use crate::pick::three::{Mat4, Quat, Vec3};
use crate::raster::{Canvas2dLite, RasterError};

/// Label prefix of a stack badge (`stack:<unit id>`).
pub const STACK_LABEL: &str = "stack:";
/// Label prefix of an army hunger skull (`starving:<unit id>`).
pub const STARVING_LABEL: &str = "starving:";
/// Label prefix of a gold deficit coin (`gold:<unit id>`).
pub const GOLD_DEFICIT_LABEL: &str = "gold:";
/// Label prefix of a worker icon (`worker:<q>,<r>`).
pub const WORKER_LABEL: &str = "worker:";
/// Label prefix of a yield label (`yield:<q>,<r>`).
pub const YIELD_LABEL: &str = "yield:";

/// `new THREE.CanvasTexture(canvas)` without further settings.
fn plain_canvas_texture(ctx: &Canvas2dLite) -> BatchTexture {
    BatchTexture {
        width: ctx.width(),
        height: ctx.height(),
        rgba: ctx.to_rgba8_straight().into(),
        srgb: false,
        flip_y: true,
        mipmaps: true,
    }
}

/// The canvas of `_makeStackBadgeSprite(count)` (`units.ts:6470-6485`).
///
/// # Errors
/// [`RasterError`] when the canvas cannot be painted.
pub fn stack_badge_texture(count: u32) -> Result<BatchTexture, RasterError> {
    let mut ctx = Canvas2dLite::new(64, 64)?;
    ctx.set_fill_style("rgba(12,18,32,0.92)");
    ctx.begin_path();
    ctx.arc(32.0, 32.0, 28.0, 0.0, PI * 2.0, false)?;
    ctx.fill();
    ctx.set_stroke_style("#e8d88a");
    ctx.set_line_width(3.0);
    ctx.stroke();
    ctx.set_fill_style("#e8d88a");
    ctx.set_font("bold 26px Segoe UI, Arial, sans-serif");
    ctx.set_text_align("center");
    ctx.set_text_baseline("middle");
    ctx.fill_text(&format!("\u{d7}{count}"), 32.0, 34.0);
    Ok(plain_canvas_texture(&ctx))
}

/// The canvas of `_makeStarvingChipSprite` (`units.ts:6387-6399`): the red
/// skull U+2620 without a background.
///
/// # Errors
/// [`RasterError`] when the canvas cannot be painted.
pub fn starving_icon_texture() -> Result<BatchTexture, RasterError> {
    let mut ctx = Canvas2dLite::new(128, 128)?;
    ctx.set_fill_style("#e01e1e");
    ctx.set_font(
        "bold 104px \"Segoe UI Symbol\", \"Segoe UI Emoji\", \"Segoe UI\", Arial, sans-serif",
    );
    ctx.set_text_align("center");
    ctx.set_text_baseline("middle");
    ctx.fill_text("\u{2620}", 64.0, 70.0);
    Ok(plain_canvas_texture(&ctx))
}

/// The canvas of `_makeGoldDeficitChipSprite` (`units.ts:6419-6455`): the
/// gold coin crossed by a crimson bar.
///
/// # Errors
/// [`RasterError`] when the canvas cannot be painted.
pub fn gold_deficit_icon_texture() -> Result<BatchTexture, RasterError> {
    let mut ctx = Canvas2dLite::new(128, 128)?;
    let (cx, cy) = (64.0, 64.0);
    for (radius, fill) in [(50.0, "rgba(12,18,32,0.92)"), (43.0, "#e8c84a")] {
        ctx.begin_path();
        ctx.arc(cx, cy, radius, 0.0, PI * 2.0, false)?;
        ctx.set_fill_style(fill);
        ctx.fill();
    }
    ctx.begin_path();
    ctx.arc(cx, cy, 31.0, 0.0, PI * 2.0, false)?;
    ctx.set_stroke_style("rgba(120,86,16,0.85)");
    ctx.set_line_width(5.0);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-PI / 4.0);
    ctx.set_fill_style("#c0281e");
    ctx.fill_rect(-52.0, -9.0, 104.0, 18.0);
    ctx.restore();
    Ok(plain_canvas_texture(&ctx))
}

/// Key of [`UnitLabelTextures`].
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
enum UnitLabelKey {
    Stack(u32),
    Starving,
    GoldDeficit,
}

/// Painted canvases of the unit labels, one per distinct picture (the web
/// keeps a sprite and its canvas while the state is unchanged,
/// `units.ts:6280-6282`). Keep it between frames.
#[derive(Clone, Debug, Default)]
pub struct UnitLabelTextures(HashMap<UnitLabelKey, BatchTexture>);

impl UnitLabelTextures {
    fn get(&mut self, key: UnitLabelKey) -> Result<BatchTexture, RasterError> {
        if let Some(t) = self.0.get(&key) {
            return Ok(t.clone());
        }
        let t = match key {
            UnitLabelKey::Stack(n) => stack_badge_texture(n)?,
            UnitLabelKey::Starving => starving_icon_texture()?,
            UnitLabelKey::GoldDeficit => gold_deficit_icon_texture()?,
        };
        self.0.insert(key, t.clone());
        Ok(t)
    }
}

/// `matrixWorld` of a sprite at `position` with `scale (s, s, 1)` under the
/// token group.
fn token_sprite_world(token: &Mat4, (x, y, z): (f64, f64, f64), s: f64) -> Mat4 {
    let local = Mat4::compose(
        Vec3::new(x, y, z),
        Quat {
            x: 0.0,
            y: 0.0,
            z: 0.0,
            w: 1.0,
        },
        Vec3::new(s, s, 1.0),
    );
    Mat4::multiply(token, &local)
}

/// Stack badges and suffering icons of every visible unit token, in `tokens`
/// order (`_applyStackDisplay` + `_applySufferingIcons`,
/// `units.ts:6266-6371`), from [`crate::map_units::TokenOverlays`].
///
/// # Errors
/// [`RasterError`] when a canvas cannot be painted.
#[allow(clippy::cast_possible_truncation)] // opacity f64 → f32 for the GPU
pub fn unit_label_sprites(
    units: &MapUnitRenderer,
    textures: &mut UnitLabelTextures,
) -> Result<Vec<SpriteDraw>, RasterError> {
    let mut out = Vec::new();
    for t in units.tokens().filter(|t| t.visible()) {
        let token = Mat4 {
            e: t.model.local_matrix(crate::scene::ROOT).e,
        };
        // The sprites are children of the token group itself.
        let group_order = t.model.nodes[crate::scene::ROOT].render_order;
        if let Some(n) = t.overlays.stack_badge {
            let mut s = SpriteDraw::new(
                format!("{STACK_LABEL}{}", t.id),
                token_sprite_world(&token, STACK_BADGE_POSITION, STACK_BADGE_SCALE),
                Some(textures.get(UnitLabelKey::Stack(n))?),
            );
            s.depth_test = false;
            s.render_order = STACK_BADGE_RENDER_ORDER;
            s.group_order = group_order;
            out.push(s);
        }
        let mut icon =
            |icon: Option<SufferingIcon>, prefix: &str, key| -> Result<(), RasterError> {
                let Some(i) = icon else { return Ok(()) };
                let mut s = SpriteDraw::new(
                    format!("{prefix}{}", t.id),
                    token_sprite_world(&token, i.position, i.scale),
                    Some(textures.get(key)?),
                );
                s.opacity = i.opacity as f32;
                s.depth_test = false;
                s.render_order = i.render_order;
                s.group_order = group_order;
                out.push(s);
                Ok(())
            };
        icon(
            t.overlays.starving_icon,
            STARVING_LABEL,
            UnitLabelKey::Starving,
        )?;
        icon(
            t.overlays.gold_deficit_icon,
            GOLD_DEFICIT_LABEL,
            UnitLabelKey::GoldDeficit,
        )?;
    }
    Ok(out)
}

/// Owner and player ids that paint the icon of a `workerSpriteCacheKey`
/// (`<owner>|ring:<0|1>`, `workerFieldOverlay.ts:58-60`).
fn worker_key_ids(key: &str) -> Option<(f64, f64)> {
    let (owner, ring) = key.split_once("|ring:")?;
    let owner: f64 = owner.parse().ok()?;
    let player = if ring == "1" { owner } else { owner + 1.0 };
    Some((owner, player))
}

/// The worker icons of the world map (`worker-field-overlay` group). Icons
/// the fog pass hid ([`crate::cities::overlay::worker_field::sync_worker_field_overlay_fog`])
/// are left out, dimmed ones keep their opacity. `textures` is the web
/// `workerSpriteCache`.
///
/// # Errors
/// [`RasterError`] when an icon canvas cannot be painted.
pub fn worker_icon_sprites<S: std::hash::BuildHasher>(
    overlay: &WorkerFieldOverlay,
    textures: &mut HashMap<String, CanvasTexture, S>,
) -> Result<Vec<SpriteDraw>, RasterError> {
    let mut out = Vec::new();
    for s in overlay.sprites.iter().filter(|s| s.visible) {
        let (TextureRef::WorkerIcon(key), Some((q, r))) = (&s.material.map, s.hex_key) else {
            continue;
        };
        if !textures.contains_key(key) {
            let Some((owner, player)) = worker_key_ids(key) else {
                continue;
            };
            textures.insert(key.clone(), render_worker_icon(owner, player)?);
        }
        out.push(SpriteDraw::from_overlay(
            format!("{WORKER_LABEL}{q},{r}"),
            s,
            &Mat4::IDENTITY,
            &textures[key],
        ));
    }
    Ok(out)
}

/// The yield labels of an open city panel (`okolica-yields` group), each
/// with its own canvas. The range tints of the overlay are meshes
/// ([`super::overlay_group_batches`]), not labels.
#[must_use]
pub fn yield_label_sprites(overlay: &CityOkolicaOverlay) -> Vec<SpriteDraw> {
    overlay
        .yields
        .iter()
        .flatten()
        .filter(|l| l.sprite.visible)
        .map(|l| {
            SpriteDraw::from_overlay(
                format!("{YIELD_LABEL}{},{}", l.hex.0, l.hex.1),
                &l.sprite,
                &Mat4::IDENTITY,
                &l.texture,
            )
        })
        .collect()
}
