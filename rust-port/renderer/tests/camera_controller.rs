//! R3D-KAMERA-A: the map camera controller driven by abstract input events
//! (`CameraInput`) and its frame matrices.
//!
//! Expected values are derived by hand from the web source at pin
//! `07d2fbd72` (`gra/src/render/camera.ts`, `gra/src/main.ts:2193-2223`,
//! `gra/src/render/scene.ts:3082-3110`), evaluated with the same IEEE 754
//! operation order, so equality is exact unless stated otherwise:
//! - wheel: `dist = clamp(dist * (1 + dir * 0.12), minDist, maxDist)`
//!   (`camera.ts:154-161`, `:215-220`);
//! - drag: 6 px dead zone, then `target -= (ddx, ddy) * dist * 0.002`
//!   (`camera.ts:175-206`);
//! - keys: `speed = keyPanSpeed * dist / 30` per web frame (`camera.ts:275-289`),
//!   scaled by `min(dt, 0.1) * 60` (port decision Q2, P4-11);
//! - `focusAt` clamps only a given distance (`camera.ts:292-298`).
//!
//! The web controller has **no** damping, polar/azimuth limits, rotation,
//! map-bounds clamp or zoom-to-cursor; the tests pin that absence too.

#![allow(clippy::float_cmp)]

use civ_renderer::camera::{CameraController, CameraInput, CameraOptions, NoGate};
use civ_renderer::pick::camera::{far_clip_roblox, max_zoom_dist, MIN_DIST};
use civ_renderer::pick::hex::{axial_to_world_f, map_center, ClientRect, HEX_R};
use civ_renderer::pick::three::Vec3;

const W: u32 = 20;
const H: u32 = 10;

fn rect(w: f64, h: f64) -> ClientRect {
    ClientRect {
        left: 0.0,
        top: 0.0,
        width: w,
        height: h,
    }
}

fn world() -> CameraController {
    CameraController::for_world_map(W, H, rect(1280.0, 720.0))
}

fn key(k: &str) -> CameraInput {
    CameraInput::KeyDown(k.to_string())
}

#[test]
fn start_state_matches_build_scene() {
    let c = world();
    let (cx, cz) = map_center(W, H, HEX_R);
    let d = 20.0 * HEX_R * 1.65;
    let off = Vec3::new(0.0, d * 0.9, d * 0.7);
    let f = c.focus_state();
    assert_eq!((f.x, f.z), (cx, cz));
    assert_eq!(f.dist, off.length());
    assert_eq!(c.dist_limits(), (MIN_DIST, max_zoom_dist(W, H)));
    assert_eq!(c.options().key_pan_speed, 0.3);
}

#[test]
fn wheel_zoom_follows_web_formula_and_clamps() {
    let mut c = world();
    let d0 = c.focus_state().dist;
    assert!(c.apply(
        &CameraInput::Wheel {
            x: 10.0,
            y: 10.0,
            delta_y: 100.0
        },
        &NoGate
    ));
    assert_eq!(c.focus_state().dist, d0 * (1.0 + 0.12));
    assert!(c.apply(
        &CameraInput::Wheel {
            x: 10.0,
            y: 10.0,
            delta_y: -3.0
        },
        &NoGate
    ));
    assert_eq!(c.focus_state().dist, d0 * 1.12 * (1.0 - 0.12));
    for _ in 0..200 {
        c.apply(
            &CameraInput::Wheel {
                x: 0.0,
                y: 0.0,
                delta_y: 1.0,
            },
            &NoGate,
        );
    }
    assert_eq!(c.focus_state().dist, max_zoom_dist(W, H));
    for _ in 0..200 {
        c.apply(
            &CameraInput::Wheel {
                x: 0.0,
                y: 0.0,
                delta_y: -1.0,
            },
            &NoGate,
        );
    }
    assert_eq!(c.focus_state().dist, MIN_DIST);
}

#[test]
fn zoom_does_not_move_target_toward_cursor() {
    let mut c = world();
    let before = c.focus_state();
    c.apply(
        &CameraInput::Wheel {
            x: 5.0,
            y: 700.0,
            delta_y: -1.0,
        },
        &NoGate,
    );
    let after = c.focus_state();
    assert_eq!((before.x, before.z), (after.x, after.z));
}

#[test]
fn drag_dead_zone_then_pan() {
    let mut c = world();
    let s0 = c.focus_state();
    let ev = [
        CameraInput::MouseDown {
            button: 0,
            x: 100.0,
            y: 100.0,
        },
        CameraInput::MouseMove { x: 103.0, y: 104.0 }, // 5 px < 6: click
        CameraInput::MouseMove { x: 110.0, y: 100.0 }, // arms, no pan
    ];
    for e in &ev {
        c.apply(e, &NoGate);
    }
    assert!(c.drag_armed());
    assert_eq!(c.focus_state(), s0);
    c.apply(&CameraInput::MouseMove { x: 120.0, y: 130.0 }, &NoGate);
    let speed = s0.dist * 0.002;
    let s1 = c.focus_state();
    assert_eq!(s1.x, s0.x + -10.0 * speed);
    assert_eq!(s1.z, s0.z + -30.0 * speed);
    c.apply(&CameraInput::MouseUp, &NoGate);
    c.apply(&CameraInput::MouseMove { x: 300.0, y: 300.0 }, &NoGate);
    assert_eq!(c.focus_state(), s1);
    // Right button never drags.
    c.apply(
        &CameraInput::MouseDown {
            button: 2,
            x: 0.0,
            y: 0.0,
        },
        &NoGate,
    );
    assert!(!c.is_dragging());
}

#[test]
fn keys_pan_per_frame_scaled_by_dt() {
    let mut c = world();
    let s0 = c.focus_state();
    c.apply(&key("W"), &NoGate);
    c.apply(&key("ArrowRight"), &NoGate);
    c.apply(&CameraInput::Frame { dt: 1.0 / 60.0 }, &NoGate);
    let speed = 0.3 * (s0.dist / 30.0) * ((1.0f64 / 60.0) * 60.0);
    let s1 = c.focus_state();
    assert_eq!(s1.z, s0.z + -speed);
    assert_eq!(s1.x, s0.x + speed);
    // A long frame is capped at 100 ms (6 web frames).
    c.apply(&CameraInput::KeyUp("arrowright".into()), &NoGate);
    c.apply(&CameraInput::Frame { dt: 0.5 }, &NoGate);
    let s2 = c.focus_state();
    assert_eq!(s2.x, s1.x);
    assert_eq!(s2.z, s1.z + -(0.3 * (s1.dist / 30.0) * (0.1 * 60.0)));
    // dt = 0 does not move.
    c.apply(&CameraInput::Frame { dt: 0.0 }, &NoGate);
    assert_eq!(c.focus_state(), s2);
}

#[test]
fn no_map_bounds_clamp_like_web() {
    let mut c = world();
    c.apply(&key("a"), &NoGate);
    for _ in 0..10_000 {
        c.apply(&CameraInput::Frame { dt: 0.1 }, &NoGate);
    }
    let (cx, _) = map_center(W, H, HEX_R);
    assert!(c.focus_state().x < cx - 1000.0);
}

#[test]
fn focus_at_and_focus_on_hex() {
    let mut c = world();
    c.apply(
        &CameraInput::FocusAt {
            x: 3.0,
            z: 4.0,
            dist: Some(1.0),
        },
        &NoGate,
    );
    assert_eq!(c.focus_state().dist, MIN_DIST);
    c.apply(
        &CameraInput::FocusAt {
            x: 1.0,
            z: 2.0,
            dist: None,
        },
        &NoGate,
    );
    assert_eq!(c.focus_state().dist, MIN_DIST);
    c.focus_on_hex(5, 3, Some(22.0));
    let (x, z) = axial_to_world_f(5.0, 3.0, HEX_R);
    let f = c.focus_state();
    assert_eq!((f.x, f.z, f.dist), (x, z, 22.0));
}

fn script() -> Vec<CameraInput> {
    vec![
        CameraInput::Resize(rect(800.0, 600.0)),
        CameraInput::MouseDown {
            button: 0,
            x: 50.0,
            y: 50.0,
        },
        CameraInput::MouseMove { x: 70.0, y: 40.0 },
        CameraInput::MouseMove { x: 90.0, y: 35.0 },
        CameraInput::MouseUp,
        CameraInput::Wheel {
            x: 1.0,
            y: 1.0,
            delta_y: 1.0,
        },
        key("d"),
        CameraInput::Frame { dt: 0.016 },
        CameraInput::Frame { dt: 0.033 },
        CameraInput::KeyUp("D".into()),
        CameraInput::Blur,
        CameraInput::Frame { dt: 0.02 },
    ]
}

#[test]
fn apply_is_deterministic_and_equals_direct_calls() {
    let mut a = world();
    let mut b = world();
    for e in &script() {
        a.apply(e, &NoGate);
        b.apply(e, &NoGate);
    }
    assert_eq!(a, b);

    let mut d = world();
    d.set_canvas_rect(rect(800.0, 600.0));
    d.mouse_down(0, 50.0, 50.0, &NoGate);
    d.mouse_move(70.0, 40.0);
    d.mouse_move(90.0, 35.0);
    d.mouse_up();
    d.wheel(1.0, 1.0, 1.0, &NoGate);
    d.key_down("d");
    d.update(0.016, &NoGate);
    d.update(0.033, &NoGate);
    d.key_up("D");
    d.blur();
    d.update(0.02, &NoGate);
    assert_eq!(a, d);
}

#[test]
fn view_proj_projects_target_to_screen_centre() {
    let c = world();
    let far = far_clip_roblox(W, H);
    let m = c.view_proj_wgpu(far, 1280, 720);
    let f = c.focus_state();
    let (x, y, z) = (f.x as f32, 0.0f32, f.z as f32);
    let clip = [
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
        m[3] * x + m[7] * y + m[11] * z + m[15],
    ];
    assert!((clip[0] / clip[3]).abs() < 1e-5);
    assert!((clip[1] / clip[3]).abs() < 1e-5);
    let depth = clip[2] / clip[3];
    assert!(depth > 0.0 && depth < 1.0);
    // Aspect follows the viewport: x scale ∝ 1 / aspect.
    let p1 = c.projection_matrix(far, 1280, 720);
    let p2 = c.projection_matrix(far, 640, 720);
    assert!((p2.e[0] / p1.e[0] - 2.0).abs() < 1e-12);
    // View matrix is the inverse of the camera world matrix.
    let pos = c.position();
    let v = c.view_matrix(far);
    let o = pos.apply_matrix4(&v);
    assert!(o.length() < 1e-9);
}

#[cfg(feature = "gpu")]
#[test]
fn view_proj_matches_gpu_helper_bit_for_bit() {
    let mut c = world();
    for e in &script() {
        c.apply(e, &NoGate);
    }
    let far = far_clip_roblox(W, H);
    for (w, h) in [(1280, 720), (800, 600), (1, 1), (3840, 1600)] {
        let ours = c.view_proj_wgpu(far, w, h);
        let gpu = civ_renderer::gpu::camera_view_proj_wgpu(&c.pick_camera(far), w, h);
        assert_eq!(
            ours.map(f32::to_bits),
            gpu.map(f32::to_bits),
            "viewport {w}x{h}"
        );
    }
}

#[test]
fn options_default_match_web_constructor() {
    let o = CameraOptions::default();
    assert_eq!(
        (o.min_dist, o.max_dist, o.key_pan_speed, o.mouse_pan_factor),
        (5.0, 200.0, 0.25, 0.002)
    );
    assert_eq!((o.zoom_factor, o.edge_pan_zone_px), (0.12, 32.0));
}
