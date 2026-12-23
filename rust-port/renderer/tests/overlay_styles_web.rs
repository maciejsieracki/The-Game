//! Styles of the culture / religion ranges, the city surroundings and the
//! worker fields pinned to the web values (pin `07d2fbd72`,
//! R-CLAUDE-R3D-SCENA-STREFY-20261223). Read from the web with
//! `git show 07d2fbd72:gra/src/render/<file>`; any drift fails here.

use civ_renderer::cities::overlay::okolica::{
    CITY_CENTER_OVERLAY_STYLE, CITY_RANGE_OVERLAY_STYLE, CITY_WORKED_OVERLAY_STYLE,
};
use civ_renderer::cities::overlay::worker_field::{
    worker_icon_sprite, worker_owner_color, WORKER_BASE_OPACITY, WORKER_ICON_SCALE,
    WORKER_OWNER_COLORS, WORKER_RENDER_ORDER, WORKER_Y_OFFSET,
};
use civ_renderer::models::misc::range::{
    RangeOverlayStyle, CULTURE_RANGE_STYLE, RELIGION_RANGE_STYLE,
};

fn style(
    tint: u32,
    tint_op: f64,
    border: u32,
    border_op: f64,
    band: Option<f64>,
    y: f64,
) -> RangeOverlayStyle {
    RangeOverlayStyle {
        tint_color: tint,
        tint_opacity: tint_op,
        border_color: border,
        border_opacity: border_op,
        border_band_width: band,
        y_offset: Some(y),
        hug_terrain_relief: false,
    }
}

/// `rangeOverlay.ts:439-452`.
#[test]
fn culture_and_religion_range_styles_match_web() {
    assert_eq!(
        CULTURE_RANGE_STYLE,
        style(0xcc66ff, 0.24, 0xee99ff, 0.85, None, 0.05)
    );
    assert_eq!(
        RELIGION_RANGE_STYLE,
        style(0xffb040, 0.22, 0xffd070, 0.85, None, 0.055)
    );
}

/// `cityOkolicaOverlay.ts:19-45` (`borderBandWidth: 0` = thin line).
#[test]
fn okolica_styles_match_web() {
    assert_eq!(
        CITY_RANGE_OVERLAY_STYLE,
        style(0xc8a840, 0.12, 0x66aaff, 0.88, Some(0.0), 0.06)
    );
    assert_eq!(
        CITY_CENTER_OVERLAY_STYLE,
        style(0x3080e0, 0.28, 0x88c4ff, 0.98, Some(0.0), 0.11)
    );
    assert_eq!(
        CITY_WORKED_OVERLAY_STYLE,
        style(0x28ff78, 0.46, 0x66ffaa, 0.78, Some(0.0), 0.09)
    );
}

/// `workerFieldOverlay.ts:12-31`, `:111-127`.
#[test]
fn worker_field_style_matches_web() {
    assert_eq!(
        WORKER_OWNER_COLORS,
        [0xffd54a, 0xe53935, 0x43a047, 0x1e88e5, 0xfb8c00, 0x8e24aa, 0x00acc1, 0xf06292]
    );
    assert_eq!(WORKER_ICON_SCALE, 0.72);
    assert_eq!(WORKER_Y_OFFSET, 0.18);
    assert_eq!(WORKER_BASE_OPACITY, 0.9);
    assert_eq!(WORKER_RENDER_ORDER, 18);
    assert_eq!(
        worker_owner_color(8.0),
        Some(0xffd54a),
        "modulo palette length"
    );
    let s = worker_icon_sprite(1.0, 0.0);
    assert_eq!(s.scale, [0.72, 0.72, 1.0]);
    assert_eq!(s.material.opacity, 0.9);
    assert!(!s.material.depth_test && !s.material.depth_write);
    assert_eq!(s.render_order, 18);
}
