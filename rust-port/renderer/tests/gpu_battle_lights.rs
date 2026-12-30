//! Battle lights and tone mapping (R-CLAUDE-R3D-BITWA-E), web pin
//! `07d2fbd72`, `gra/src/battle/battleScene.ts`:
//! - lights `:3439-3466`: `AmbientLight(0xfff8e0, 0.45)`,
//!   `HemisphereLight(0xbfd4ff, 0x4a4030, 0.35)`, sun
//!   `DirectionalLight(0xffe8b0, 1.15)` at `(cx + 20, 70, cz - 30)` aimed at
//!   `(cx, 0, cz)`, fill `DirectionalLight(0x8090c0, 0.30)` at
//!   `(cx - 20, 24, cz + 30)` with the default target at the origin;
//! - `toneMapping = ACESFilmicToneMapping`, exposure 1.05 (`:3419-3420`).
//!
//! Feature `gpu` (the `gpu` module is gated). The value checks need no
//! adapter; the pixel checks (no adapter → PASS with a `SKIPPED` line on the
//! real stderr, visible without `--nocapture`)
//! compare the battle frame against the same frame drawn with the former
//! world-map lights and no tone mapping, and check a flat Lambert quad under
//! the battle lights against a CPU reference of three r169
//! (`diffuse / π × irradiance` → `ACESFilmicToneMapping(1.05)` → sRGB,
//! ±2 per channel).

#![cfg(feature = "gpu")]

use civ_renderer::battle::field::{
    bterrain, build_battle_scene, cell_to_world, BattleSceneOpts, TerrainGrid, BF_COLS, BF_ROWS,
    PLAY_MID_COL, PLAY_MID_ROW,
};
use civ_renderer::gpu::{battle_effects, battle_lights, SceneLights};
use civ_renderer::terrain::color::Color;

fn plains_field() -> civ_renderer::battle::field::BattleField {
    let n = usize::try_from(BF_COLS * BF_ROWS).expect("grid size");
    build_battle_scene(BattleSceneOpts {
        grid: TerrainGrid::new(BF_COLS, BF_ROWS, vec![bterrain::PLAINS; n]),
        desert_palette: false,
        siege: false,
        deploy: None,
    })
}

fn lin(hex: u32, i: f64) -> [f64; 3] {
    let c = Color::from_hex(hex);
    [c.r * i, c.g * i, c.b * i]
}

fn unit(v: [f64; 3]) -> [f64; 3] {
    let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
    v.map(|c| c / l)
}

fn close3(a: [f64; 3], b: [f64; 3]) -> bool {
    (0..3).all(|k| (a[k] - b[k]).abs() < 1e-12)
}

#[test]
fn battle_lights_match_the_web_battle_scene() {
    let field = plains_field();
    let l = battle_lights(&field.field);
    let (cx, cz) = cell_to_world(f64::from(PLAY_MID_COL), f64::from(PLAY_MID_ROW));
    assert!(
        close3(l.ambient, lin(0x00ff_f8e0, 0.45)),
        "ambient {:?}",
        l.ambient
    );
    assert!(
        close3(l.hemi_sky, lin(0x00bf_d4ff, 0.35)),
        "sky {:?}",
        l.hemi_sky
    );
    assert!(
        close3(l.hemi_ground, lin(0x004a_4030, 0.35)),
        "ground {:?}",
        l.hemi_ground
    );
    assert!(close3(l.hemi_direction, [0.0, 1.0, 0.0]));
    let sun = l.directional[0];
    assert!(
        close3(sun.color, lin(0x00ff_e8b0, 1.15)),
        "sun {:?}",
        sun.color
    );
    assert!(
        close3(sun.direction, unit([20.0, 70.0, -30.0])),
        "sun dir {:?}",
        sun.direction
    );
    let fill = l.directional[1];
    assert!(
        close3(fill.color, lin(0x0080_90c0, 0.30)),
        "fill {:?}",
        fill.color
    );
    assert!(
        close3(fill.direction, unit([cx - 20.0, 24.0, cz + 30.0])),
        "fill dir {:?}",
        fill.direction
    );
    assert_ne!(
        l,
        SceneLights::web_roblox(),
        "battle must not use world-map lights"
    );
}

#[test]
fn battle_effects_enable_aces_with_web_exposure() {
    let field = plains_field();
    assert_eq!(battle_effects(&field).aces_exposure, Some(1.05));
    // World map (roblox) keeps NoToneMapping.
    let world =
        civ_renderer::gpu::FrameEffects::web_roblox(civ_renderer::gpu::QualityTier::High, 10, 10);
    assert_eq!(world.aces_exposure, None);
    assert_eq!(civ_renderer::gpu::FrameEffects::NONE.aces_exposure, None);
}

mod gpu {
    use std::io::Write as _;

    use super::*;
    use civ_renderer::gpu::{
        battle_batches, battle_clear_color, battle_overview_camera, render_batches_with,
        render_battle_field, BatchMaterial, BatchTopology, FrameEffects, GpuContext, GpuError,
        MeshBatch,
    };
    use civ_renderer::pick::camera::PickCamera;
    use civ_renderer::terrain::color::linear_to_srgb;

    /// three r169 `ACESFilmicToneMapping` (CPU reference).
    fn aces(c: [f64; 3], exposure: f64) -> [f64; 3] {
        let inm = [
            [0.59719, 0.35458, 0.04823],
            [0.07600, 0.90834, 0.01566],
            [0.02840, 0.13383, 0.83777],
        ];
        let outm = [
            [1.60475, -0.53108, -0.07367],
            [-0.10208, 1.10813, -0.00605],
            [-0.00327, -0.07276, 1.07602],
        ];
        let x = c.map(|v| v * exposure / 0.6);
        let mul = |m: [[f64; 3]; 3], v: [f64; 3]| {
            [0, 1, 2].map(|r| m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2])
        };
        let y = mul(inm, x).map(|v| {
            (v * (v + 0.024_578_6) - 0.000_090_537) / (v * (0.983_729 * v + 0.432_951) + 0.238_081)
        });
        mul(outm, y).map(|v| v.clamp(0.0, 1.0))
    }

    /// Write one report line to the real stderr, bypassing libtest capture.
    fn report(line: &str) {
        let mut err = std::io::stderr().lock();
        writeln!(err, "{line}").expect("write report to stderr");
    }

    fn ctx(test: &str) -> Option<GpuContext> {
        match GpuContext::new_headless() {
            Ok(c) => Some(c),
            Err(e @ GpuError::NoAdapter(_)) => {
                report(&format!("SKIPPED [{test}]: no GPU adapter ({e})"));
                None
            }
            Err(e) => panic!("GPU [{test}]: {e}"),
        }
    }

    #[test]
    fn battle_frame_uses_battle_lights_and_aces() {
        let Some(ctx) = ctx("battle_frame_uses_battle_lights_and_aces") else {
            return;
        };
        let field = plains_field();
        let cam = battle_overview_camera(30.0);
        let now = render_battle_field(&ctx, 320, 240, &field, &cam).expect("battle");
        let mut no_tone = battle_effects(&field);
        no_tone.aces_exposure = None;
        let old = render_batches_with(
            &ctx,
            320,
            240,
            &battle_batches(&field.field),
            &cam,
            &SceneLights::web_roblox(),
            battle_clear_color(&field),
            &no_tone,
        )
        .expect("world-light frame");
        let a = now.pixel(160, 120).expect("centre");
        let b = old.pixel(160, 120).expect("centre");
        eprintln!("BITWA-E centre: battle {a:?}, world-lights/no-tone {b:?}");
        assert_ne!(a, b, "battle frame still uses the world-map look");
    }

    const IDENTITY: [f32; 16] = [
        1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
    ];
    const ALBEDO: [f32; 3] = [0.5, 0.45, 0.4];

    /// Horizontal Lambert quad (normal +y) of half size 30 with `ALBEDO`.
    fn ground() -> MeshBatch {
        let h = 30.0f32;
        MeshBatch {
            label: "ground".to_owned(),
            positions: vec![-h, 0.0, -h, -h, 0.0, h, h, 0.0, h, h, 0.0, -h],
            vertex_colors: vec![1.0; 12],
            normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
            uvs: Vec::new(),
            indices: vec![0, 1, 2, 0, 2, 3],
            topology: BatchTopology::Triangles,
            texture: None,
            matrices: vec![IDENTITY],
            colors: vec![ALBEDO],
            material: BatchMaterial::lambert_flat(),
            render_order: 0,
            sort_center: None,
            sort_point: None,
            figure_lod: None,
        }
    }

    #[test]
    fn lambert_ground_under_battle_lights_matches_cpu_aces() {
        let Some(ctx) = ctx("lambert_ground_under_battle_lights_matches_cpu_aces") else {
            return;
        };
        let field = plains_field();
        let lights = battle_lights(&field.field);
        let cam = PickCamera {
            target_x: 0.0,
            target_z: 0.0,
            dist: 20.0,
            far: 500.0,
        };
        let fx = FrameEffects {
            shadow: None,
            fog: None,
            aces_exposure: Some(1.05),
        };
        let img = render_batches_with(
            &ctx,
            320,
            240,
            &[ground()],
            &cam,
            &lights,
            [1.0, 0.0, 1.0, 1.0],
            &fx,
        )
        .expect("frame");
        let px = img.pixel(160, 120).expect("centre");
        let albedo = ALBEDO.map(f64::from);
        let toned = aces(lights.lambert(albedo, [0.0, 1.0, 0.0]), 1.05);
        let want = toned.map(|v| linear_to_srgb(v) * 255.0);
        let untoned = lights
            .lambert(albedo, [0.0, 1.0, 0.0])
            .map(|v| linear_to_srgb(v.clamp(0.0, 1.0)) * 255.0);
        eprintln!("BITWA-E lambert+ACES: gpu {px:?}, cpu {want:?}, cpu untoned {untoned:?}");
        for k in 0..3 {
            assert!(
                (f64::from(px[k]) - want[k]).abs() <= 2.0,
                "channel {k}: gpu {} vs cpu {:.1}",
                px[k],
                want[k]
            );
        }
    }
}
