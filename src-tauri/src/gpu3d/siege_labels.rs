//! The siege label of the web over each besieged city: the HTML element of
//! `refreshSiegeHtmlLabels` (`main.ts:17565-17592` @07d2fbd72), placed every
//! frame by `updateSiegeHtmlLabels` (`:17594-17628`). The window has no HTML,
//! so the element is painted on the CPU (`civ_renderer::labels`) and drawn as a
//! screen-space quad over the whole map.
//!
//! As on the web it is drawn for every besieged city: the loop of the web takes
//! `cities` with `oblegane` and asks no fog. It keeps its CSS size at any camera
//! distance and is dropped only behind the far plane. The web element sits under
//! the panels (`WORLD_OVERLAY_Z_INDEX`), as the window sits under `main`.
//!
//! Not here: the surrender countdown and its tooltip (`:17538-17555`); the
//! engine does not report it yet (D3-64).

use std::collections::HashMap;
use std::sync::{Mutex, PoisonError};

use civ_renderer::gpu::{BatchTexture, BillboardCache, SharedBatch, SpriteDraw};
use civ_renderer::labels::{
    anchored_rect, layout_r5_titled, r5_anchor_world, render_label, siege_label_position,
    AnchorTransform, LabelLayout, ProjectionCamera,
};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::camera::{CameraMatrices, PickCamera};
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_renderer::pick::three::{Mat4, Vec3};
use civ_view_model::RenderLayersDto;

use crate::settings;

/// Label prefix of the siege label quads (not `siege:`, the 3D marker).
pub const SIEGE_LABEL_PREFIX: &str = "siege-label:";

/// View depth of the quad: beyond the near plane (0.5) and far below the near
/// distance of the fog, so the fog does not tint the label.
const VIEW_DEPTH: f64 = 1.0;

/// Over every group and sprite of the map.
const TOP_GROUP_ORDER: i32 = i32::MAX;

/// Key of the title in `locales/*/common.ftl`.
const TITLE_KEY: &str = "siege-label-title";

/// Title painted now; `None` until [`set_language`] or the first [`title`].
static TITLE: Mutex<Option<String>> = Mutex::new(None);

/// The title for the stored choice of the settings, by the rule of the titles
/// of the 3D windows ([`settings::window_title`]): the choice, without one the
/// system language, EN when neither is known. The web page is Polish only.
#[must_use]
pub fn title_of(stored: Option<&str>) -> String {
    settings::window_title(stored, TITLE_KEY)
}

/// Takes the title again: after a new stored choice and after the system
/// language was reported (`None` = no choice).
pub fn set_language(stored: Option<&str>) {
    let title = title_of(stored);
    *TITLE.lock().unwrap_or_else(PoisonError::into_inner) = Some(title);
}

/// Title of the labels painted now.
#[must_use]
pub fn title() -> String {
    TITLE
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .get_or_insert_with(|| title_of(None))
        .clone()
}

/// A painted label: the canvas, its margin and the size of the border box.
struct Painted {
    texture: BatchTexture,
    margin: u32,
    layout: LabelLayout,
}

/// The canvases and quads of the siege labels, kept between frames.
#[derive(Default)]
pub struct SiegeLabels {
    quads: BillboardCache,
    /// Batch labels of the last frame.
    shown: Vec<String>,
    /// By title, city name and device scale; only what the last frame drew.
    painted: HashMap<(String, String, u64), Painted>,
}

/// One frame of the window.
pub struct Viewport<'a> {
    pub camera: &'a PickCamera,
    /// Client size of the window in CSS pixels.
    pub css: (f64, f64),
    /// Size of the render target in pixels.
    pub target: (u32, u32),
}

impl SiegeLabels {
    /// The quads of the labels of `frame`, in the order of the besieged cities
    /// (a later one over an earlier one).
    #[must_use]
    pub fn batches(
        &mut self,
        frame: &RenderLayersDto,
        units: &MapUnitRenderer,
        view: &Viewport<'_>,
        title: &str,
    ) -> Vec<SharedBatch> {
        let (width, height) = view.target;
        let (css_w, css_h) = view.css;
        if width == 0 || height == 0 || css_w <= 0.0 || css_h <= 0.0 {
            return Vec::new();
        }
        let matrices = view.camera.matrices(f64::from(width), f64::from(height));
        let projection = ProjectionCamera::from_matrices(&matrices);
        let scale = f64::from(width) / css_w;
        // The scale changes with nearly every window width when the pixel ratio
        // differs from the DPI: a canvas this frame does not take is dropped.
        let mut last = std::mem::take(&mut self.painted);
        let mut sprites = Vec::new();
        for siege in &frame.sieges {
            let Some(city) = frame.cities.iter().find(|c| c.id == siege.city_id) else {
                continue;
            };
            let hex = HexCoord::new(city.hex.q, city.hex.r);
            let (x, z) = axial_to_world(hex, HEX_R);
            let anchor = r5_anchor_world(x, units.top_y_at(hex), z);
            let Some((left, top)) = siege_label_position(anchor, &projection, css_w, css_h) else {
                continue;
            };
            let painted = self
                .painted
                .entry((title.to_owned(), city.name.clone(), scale.to_bits()))
                .or_insert_with_key(|key| {
                    let kept = last.remove(key);
                    kept.unwrap_or_else(|| paint(title, &city.name, scale))
                });
            let layout = &painted.layout;
            let (bx, by, _, _) = anchored_rect(
                AnchorTransform::CenterBottom,
                left,
                top,
                layout.width,
                layout.height,
            );
            let margin = f64::from(painted.margin);
            // Top left corner of the canvas on whole pixels of the target.
            let corner = (
                ((f64::from(bx) - margin) * f64::from(width) / css_w).round(),
                ((f64::from(by) - margin) * f64::from(height) / css_h).round(),
            );
            let label = format!("{SIEGE_LABEL_PREFIX}{}", siege.city_id);
            let mut sprite = screen_sprite(label, &painted.texture, corner, view, &matrices);
            sprite.render_order = i32::try_from(sprites.len()).unwrap_or(i32::MAX);
            sprites.push(sprite);
        }
        // A quad holds its canvas too: when a label is gone, free the quads.
        let shown: Vec<String> = sprites.iter().map(|s| s.label.clone()).collect();
        if self.shown.iter().any(|label| !shown.contains(label)) {
            self.quads = BillboardCache::default();
        }
        self.shown = shown;
        self.quads.batches(&sprites, view.camera, width, height)
    }
}

/// The canvas of the label of `city` at `scale` device pixels per CSS pixel.
fn paint(title: &str, city: &str, scale: f64) -> Painted {
    // The text node after the icon starts with a space (`main.ts:17574`).
    let layout = layout_r5_titled(&format!(" {title}"), city);
    let label = render_label(&layout, scale, 1.0);
    let texture = BatchTexture {
        width: label.width,
        height: label.height,
        rgba: label.to_straight().into(),
        // Display bytes: the shader writes sRGB, so the texels are decoded.
        srgb: true,
        flip_y: true,
        mipmaps: false,
    };
    Painted {
        texture,
        margin: label.margin,
        layout,
    }
}

/// The sprite that covers exactly the pixels of `texture` with its top left
/// corner at `corner` of the target, at [`VIEW_DEPTH`] in front of the camera.
fn screen_sprite(
    label: String,
    texture: &BatchTexture,
    corner: (f64, f64),
    view: &Viewport<'_>,
    matrices: &CameraMatrices,
) -> SpriteDraw {
    let (width, height) = (f64::from(view.target.0), f64::from(view.target.1));
    let (w, h) = (f64::from(texture.width), f64::from(texture.height));
    let ndc_x = (corner.0 + w * 0.5) / width * 2.0 - 1.0;
    let ndc_y = 1.0 - (corner.1 + h * 0.5) / height * 2.0;
    let p = &matrices.projection.e;
    let in_view = Vec3::new(
        VIEW_DEPTH * (ndc_x + p[8]) / p[0],
        VIEW_DEPTH * (ndc_y + p[9]) / p[5],
        -VIEW_DEPTH,
    );
    let position = in_view.apply_matrix4(&matrices.world);
    let mut world = Mat4::IDENTITY;
    world.e[0] = w / width * 2.0 * VIEW_DEPTH / p[0];
    world.e[5] = h / height * 2.0 * VIEW_DEPTH / p[5];
    world.e[12] = position.x;
    world.e[13] = position.y;
    world.e[14] = position.z;
    let mut sprite = SpriteDraw::new(label, world, Some(texture.clone()));
    sprite.depth_test = false;
    sprite.depth_write = false;
    sprite.group_order = TOP_GROUP_ORDER;
    sprite
}
