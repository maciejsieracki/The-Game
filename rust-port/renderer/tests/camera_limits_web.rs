//! R-CLAUDE-R3D-KAMERA-LIMITY-20261222: granice kamery mapy świata = web.
//!
//! Wartości oczekiwane policzone ręcznie z webu (pin `07d2fbd72`):
//! - `gra/src/main.ts:2193-2200` (`cameraControllerOpts`): `minDist = 8/3`,
//!   `maxDist = max(320, max(W,H) * HEX_R * 1.85 * 1.2)`, `keyPanSpeed = 0.3`;
//! - `gra/src/render/camera.ts:154-161` (`_zoom`): `clamp(dist * (1 ± 0.12))`;
//! - `gra/src/render/camera.ts:146-150` (`_pan`): przesunięcie bez clampa;
//! - `gra/src/render/camera.ts:130-144`: elewacja stała 52°, brak pochylenia.
//!
//! `HEX_R = 1.0` (`hexutil.ts`).

#![allow(clippy::float_cmp)]

use civ_renderer::camera::{CameraController, CameraInput, NoGate};
use civ_renderer::pick::camera::{max_zoom_dist, MIN_DIST};
use civ_renderer::pick::hex::ClientRect;

fn rect() -> ClientRect {
    ClientRect {
        left: 0.0,
        top: 0.0,
        width: 1280.0,
        height: 720.0,
    }
}

fn wheel(c: &mut CameraController, delta_y: f64, n: usize) {
    for _ in 0..n {
        c.apply(
            &CameraInput::Wheel {
                x: 640.0,
                y: 360.0,
                delta_y,
            },
            &NoGate,
        );
    }
}

#[test]
fn max_dist_small_map_is_web_floor_320() {
    // 40x30: 40 * 1.85 * 1.2 = 88.8 < 320.
    assert_eq!(max_zoom_dist(40, 30), 320.0);
    let c = CameraController::for_world_map(40, 30, rect());
    assert_eq!(c.dist_limits(), (8.0 / 3.0, 320.0));
    assert_eq!(MIN_DIST, 8.0 / 3.0);
}

#[test]
fn max_dist_168x120_follows_web_formula() {
    let web = 320.0f64.max(168.0 * 1.0 * 1.85 * 1.2);
    assert_eq!(max_zoom_dist(168, 120), web);
    assert!((web - 372.96).abs() < 1e-9);
    let c = CameraController::for_world_map(168, 120, rect());
    assert_eq!(c.dist_limits(), (8.0 / 3.0, web));
}

#[test]
fn wheel_clamps_to_web_limits_both_maps() {
    for (w, h) in [(40u32, 30u32), (168, 120)] {
        let mut c = CameraController::for_world_map(w, h, rect());
        let (lo, hi) = c.dist_limits();
        wheel(&mut c, 100.0, 200);
        assert_eq!(c.focus_state().dist, hi);
        wheel(&mut c, -100.0, 400);
        assert_eq!(c.focus_state().dist, lo);
        // Krok kółka: dist * (1 + 0.12) — od minimum, jak web.
        wheel(&mut c, 100.0, 1);
        assert_eq!(c.focus_state().dist, lo * (1.0 + 0.12));
    }
}

#[test]
fn pan_is_not_clamped_to_map_bounds() {
    let mut c = CameraController::for_world_map(40, 30, rect());
    c.focus_at(-10_000.0, 10_000.0, None);
    let f = c.focus_state();
    assert_eq!((f.x, f.z), (-10_000.0, 10_000.0));
}
