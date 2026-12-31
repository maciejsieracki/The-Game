//! Static battlefield + deployment drawn offscreen (feature `gpu` only,
//! R-CLAUDE-R3D-BITWA-B part B1, `civ_renderer::gpu::battle`).
//!
//! Checks (vector, not golden):
//! - batches: every attached, non-empty `InstancedMesh` of the field gives
//!   at least one instanced batch whose instance count equals `mesh.count`;
//!   a detached instanced mesh gives none;
//! - field: the frame of the field with a deploy zone differs from the
//!   scene background at the image centre (the playable middle) and over
//!   most of the frame;
//! - deployment: the frame with two units (attacker / defender) differs from
//!   the field-only frame near the projected position of each unit
//!   ([`project_to_pixel`] of the unit group origin + 0.5 up), within
//!   ±6 px;
//! - determinism: two renders are byte-identical.
//!
//! The frames are written to `<CARGO_TARGET_DIR>/gpu_battle/`.
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::battle::field::{
    bterrain, build_battle_scene, cell_to_world, tile_top_y, BattleSceneOpts, DeploySide,
    TerrainGrid, BF_COLS, BF_ROWS, PLAY_MID_COL, PLAY_MID_ROW,
};
use civ_renderer::battle::units::{
    build_battle_scene_with_units, BattleSide, BattleUnitsOpts, UnitSpawn,
};
use civ_renderer::gpu::{
    battle_batches, battle_clear_color, battle_effects, battle_instanced_batches, battle_lights,
    battle_overview_camera, battle_shadow, casts_shadow, project_to_pixel, read_texture_rgba8,
    receives_shadow, render_batches_with, render_battle_field, render_battle_field_texture,
    DrawCamera, GpuContext, GpuError, RgbaImage, SceneFog,
};
use civ_renderer::pick::three::Vec3;

const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
const DIST: f64 = 30.0;

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU BATTLE [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU BATTLE [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn plains() -> TerrainGrid {
    let n = usize::try_from(BF_COLS * BF_ROWS).expect("grid size");
    TerrainGrid::new(BF_COLS, BF_ROWS, vec![bterrain::PLAINS; n])
}

fn field_opts() -> BattleSceneOpts {
    BattleSceneOpts {
        grid: plains(),
        desert_palette: false,
        siege: false,
        deploy: Some(DeploySide::Atk),
    }
}

fn spawn(id: &str, side: BattleSide, col: i32, row: i32, color: u32) -> UnitSpawn {
    UnitSpawn {
        id: id.to_owned(),
        side,
        category: "piechota".to_owned(),
        model_name: "Wojownik".to_owned(),
        owner_color: color,
        col,
        row,
        facing: if side == BattleSide::Atk { 0 } else { 2 },
        on_wall_walkway: false,
        hp: 100.0,
        max_hp: 100.0,
        morale: 100.0,
        morale_max: 100.0,
        ammo_left: f64::INFINITY,
        ammo_max: 0.0,
    }
}

fn unit_cells() -> [(i32, i32); 2] {
    [
        (PLAY_MID_COL - 5, PLAY_MID_ROW),
        (PLAY_MID_COL + 5, PLAY_MID_ROW),
    ]
}

fn units_opts() -> BattleUnitsOpts {
    let [(ac, ar), (dc, dr)] = unit_cells();
    BattleUnitsOpts {
        field: field_opts(),
        siege_civ: "rzym".to_owned(),
        player_side: BattleSide::Atk,
        units: vec![
            spawn("a1", BattleSide::Atk, ac, ar, 0x00c0_2020),
            spawn("d1", BattleSide::Def, dc, dr, 0x0020_40c0),
        ],
    }
}

fn png_path(name: &str) -> PathBuf {
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"));
    target.join("gpu_battle").join(name)
}

fn clear8(c: [f64; 4]) -> [u8; 4] {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    c.map(|v| (v.clamp(0.0, 1.0) * 255.0).round() as u8)
}

fn near(a: [u8; 4], b: [u8; 4], tol: u8) -> bool {
    a.iter().zip(b.iter()).all(|(x, y)| x.abs_diff(*y) <= tol)
}

#[test]
fn instanced_batches_follow_the_field_tables() {
    let field = build_battle_scene(field_opts());
    let batches = battle_instanced_batches(&field.field);
    let mut attached = 0usize;
    for (idx, im) in field.field.instanced.iter().enumerate() {
        let label = format!(":inst{idx}#{}", im.node);
        let mine: Vec<_> = batches
            .iter()
            .filter(|b| b.label.starts_with("battle/") && b.label.ends_with(&label))
            .collect();
        let is_attached = field.field.scene.nodes[im.node].parent.is_some();
        if !is_attached || im.count == 0 {
            assert!(mine.is_empty(), "{label}: detached / empty must not draw");
            continue;
        }
        attached += 1;
        assert!(
            !mine.is_empty(),
            "{label}: attached instanced mesh not drawn"
        );
        for b in mine {
            assert_eq!(b.matrices.len(), im.count, "{label}: instance count");
            assert_eq!(b.colors.len(), im.count, "{label}: colour count");
        }
    }
    assert!(attached > 0, "the field has instanced ground");
    assert!(
        battle_batches(&field.field).len() > batches.len(),
        "ordinary meshes (deploy zone) are exported too"
    );
}

#[test]
fn field_and_deployment_render_where_projected() {
    let Some(ctx) = context_or_skip("field_and_deployment_render_where_projected") else {
        return;
    };
    let cam = battle_overview_camera(DIST);
    let field = build_battle_scene(field_opts());
    let bg = clear8(battle_clear_color(&field));
    let field_img: RgbaImage =
        render_battle_field(&ctx, WIDTH, HEIGHT, &field, &cam).expect("render field");
    field_img
        .save_png(&png_path("field.png"))
        .expect("write field png");

    // Field: the centre and most of the frame are ground, not background.
    let centre = field_img.pixel(WIDTH / 2, HEIGHT / 2).expect("centre");
    assert!(!near(centre, bg, 2), "centre is background: {centre:?}");
    let covered = field_img
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| !near([p[0], p[1], p[2], p[3]], bg, 2))
        .count();
    let total = usize::try_from(WIDTH * HEIGHT).expect("px");
    report(&format!("GPU BATTLE: field covers {covered}/{total} px"));
    assert!(covered * 2 > total, "field covers less than half the frame");

    // Deployment: units change pixels around their projected position.
    let scene = build_battle_scene_with_units(units_opts());
    let with_units =
        render_battle_field(&ctx, WIDTH, HEIGHT, &scene.field, &cam).expect("render units");
    with_units
        .save_png(&png_path("deployment.png"))
        .expect("write deployment png");
    assert_eq!(scene.atk.len() + scene.def.len(), 2, "two units placed");
    for (col, row) in unit_cells() {
        let (x, z) = cell_to_world(f64::from(col), f64::from(row));
        let y = tile_top_y(&scene.field.grid, col, row) + 0.5;
        let p = project_to_pixel(Vec3::new(x, y, z), &cam, WIDTH, HEIGHT)
            .expect("unit in front of the camera");
        #[allow(clippy::cast_possible_truncation)]
        let (px, py) = (p[0].round() as i64, p[1].round() as i64);
        let mut changed = 0usize;
        for dy in -6..=6 {
            for dx in -6..=6 {
                let (Ok(sx), Ok(sy)) = (u32::try_from(px + dx), u32::try_from(py + dy)) else {
                    continue;
                };
                if let (Some(a), Some(b)) = (field_img.pixel(sx, sy), with_units.pixel(sx, sy)) {
                    if a != b {
                        changed += 1;
                    }
                }
            }
        }
        report(&format!(
            "GPU BATTLE: unit ({col},{row}) → px ({px},{py}), changed {changed} px"
        ));
        assert!(
            changed > 0,
            "unit at ({col},{row}) not drawn near ({px},{py})"
        );
    }

    // Determinism.
    let again = render_battle_field(&ctx, WIDTH, HEIGHT, &scene.field, &cam).expect("render again");
    assert_eq!(
        again.data, with_units.data,
        "renders must be byte-identical"
    );
}

#[test]
fn texture_path_matches_the_readback_frame() {
    let Some(ctx) = context_or_skip("texture_path_matches_the_readback_frame") else {
        return;
    };
    let cam = battle_overview_camera(DIST);
    let scene = build_battle_scene_with_units(units_opts());
    let image = render_battle_field(&ctx, WIDTH, HEIGHT, &scene.field, &cam).expect("render");
    let texture = render_battle_field_texture(&ctx, WIDTH, HEIGHT, &scene.field, &cam)
        .expect("render texture");
    let read = read_texture_rgba8(&ctx, &texture, WIDTH, HEIGHT).expect("read texture");
    assert_eq!(
        read.data, image.data,
        "GPU-copy frame differs from readback"
    );
}

/// R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224: the battle is antialiased at
/// every map quality (`new THREE.WebGLRenderer({ antialias: true })`,
/// `battleScene.ts:3413`), so the MSAA the window sets from the map quality
/// changes no byte of it.
#[test]
fn battle_is_antialiased_whatever_the_map_quality() {
    let Some(mut ctx) = context_or_skip("battle_is_antialiased_whatever_the_map_quality") else {
        return;
    };
    if ctx.msaa_max < 4 {
        report("SKIPPED [battle_is_antialiased_whatever_the_map_quality]: adapter without MSAA 4x");
        return;
    }
    let field = build_battle_scene(field_opts());
    let cam = &field.camera;
    ctx.set_antialias(false);
    assert_eq!(ctx.antialiased().msaa_samples, 4);
    let medium = render_battle_field(&ctx, WIDTH, HEIGHT, &field, cam).expect("medium");
    let aliased = render_batches_with(
        &ctx,
        WIDTH,
        HEIGHT,
        &battle_batches(&field.field),
        cam,
        &battle_lights(&field.field),
        battle_clear_color(&field),
        &battle_effects(&field),
    )
    .expect("aliased");
    ctx.set_antialias(true);
    let high = render_battle_field(&ctx, WIDTH, HEIGHT, &field, cam).expect("high");
    assert!(
        medium.data == high.data,
        "the map quality changes the battle"
    );
    assert!(medium.data != aliased.data, "the battle has aliased edges");
}

/// R-CLAUDE-R3D-BITWA-D: the sun shadow of `battleScene.ts:3448-3462`.
#[test]
fn battle_shadow_is_the_web_sun_shadow() {
    let field = build_battle_scene(field_opts());
    let s = battle_shadow(&field.field).expect("sun casts a shadow");
    let (cx, cz) = cell_to_world(f64::from(PLAY_MID_COL), f64::from(PLAY_MID_ROW));
    let w = f64::from(BF_COLS) * civ_renderer::battle::field::TILE_S;
    let h = f64::from(BF_ROWS) * civ_renderer::battle::field::TILE_S;
    assert_eq!(s.light_position, [cx + 20.0, 70.0, cz - 30.0]);
    assert_eq!(s.target, [cx, 0.0, cz]);
    assert!((s.extent - w * 0.6).abs() < 1e-9);
    assert!((s.extent_y - h * 0.7).abs() < 1e-9);
    assert_eq!((s.near, s.far, s.map_size), (1.0, 220.0, 2048));
    assert_eq!((s.bias, s.normal_bias), (0.0, 0.0));
    let fx = battle_effects(&field);
    assert_eq!(fx.shadow, Some(s), "shadowMap.enabled = true (:3415)");
    match fx.fog {
        Some(SceneFog::Exp2 { density, .. }) => assert!((density - 0.005).abs() < 1e-12),
        other => panic!("FogExp2(0x05070b, 0.005) expected, got {other:?}"),
    }
}

/// R-CLAUDE-R3D-BITWA-D: batch labels carry the node shadow flags (grass
/// casts and receives nothing, `:5055-5056`; the ground only receives).
#[test]
fn battle_batch_labels_carry_node_shadow_flags() {
    let field = build_battle_scene(field_opts());
    let batches = battle_batches(&field.field);
    assert!(batches.iter().all(|b| b.label.starts_with("battle/")));
    let tagged = |tag: &str| batches.iter().filter(|b| b.label.starts_with(tag)).count();
    report(&format!(
        "GPU BATTLE: labels cr={} c-={} -r={} --={}",
        tagged("battle/cr"),
        tagged("battle/c-"),
        tagged("battle/-r"),
        tagged("battle/--")
    ));
    assert!(
        tagged("battle/cr") + tagged("battle/c-") > 0,
        "no shadow caster"
    );
    for b in batches.iter().filter(|b| b.label.starts_with("battle/--")) {
        assert!(!casts_shadow(b) && !receives_shadow(b), "{}", b.label);
    }
    for b in batches.iter().filter(|b| b.label.starts_with("battle/-r")) {
        assert!(!casts_shadow(b), "{}", b.label);
    }
}

/// R-CLAUDE-R3D-BITWA-D: the battle camera follows the target aspect
/// (`_syncRendererSize`) and keeps the constructor pose.
#[test]
fn battle_camera_view_matrices_follow_the_target_aspect() {
    let field = build_battle_scene(field_opts());
    let cam = &field.camera;
    let (world, proj) = cam.view_matrices(WIDTH, HEIGHT);
    assert_eq!(world, cam.world_matrix());
    let mut expected = *cam;
    expected.aspect = f64::from(WIDTH) / f64::from(HEIGHT);
    assert_eq!(proj, expected.projection_matrix());
    // The camTarget (playable-box centre) projects to the frame centre.
    let p = project_to_pixel(cam.target, cam, WIDTH, HEIGHT).expect("target visible");
    assert!(
        (p[0] - f64::from(WIDTH) / 2.0).abs() < 0.5 && (p[1] - f64::from(HEIGHT) / 2.0).abs() < 0.5,
        "camTarget at {p:?}"
    );
}

/// R-CLAUDE-R3D-BITWA-D: a frame through the battle camera with shadows and
/// fog: units drawn where the battle camera projects them, deterministic.
#[test]
fn battle_camera_frame_renders_units_where_projected() {
    let Some(ctx) = context_or_skip("battle_camera_frame_renders_units_where_projected") else {
        return;
    };
    let field = build_battle_scene(field_opts());
    let cam = field.camera;
    let bg = clear8(battle_clear_color(&field));
    let field_img = render_battle_field(&ctx, WIDTH, HEIGHT, &field, &cam).expect("render field");
    field_img
        .save_png(&png_path("battle_camera_field.png"))
        .expect("write png");
    let covered = field_img
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| !near([p[0], p[1], p[2], p[3]], bg, 2))
        .count();
    let total = usize::try_from(WIDTH * HEIGHT).expect("px");
    report(&format!(
        "GPU BATTLE: battle camera field covers {covered}/{total} px"
    ));
    assert!(covered * 2 > total, "field covers less than half the frame");

    let scene = build_battle_scene_with_units(units_opts());
    let img = render_battle_field(&ctx, WIDTH, HEIGHT, &scene.field, &scene.field.camera)
        .expect("render units");
    img.save_png(&png_path("battle_camera_units.png"))
        .expect("write png");
    for (col, row) in unit_cells() {
        let (x, z) = cell_to_world(f64::from(col), f64::from(row));
        let y = tile_top_y(&scene.field.grid, col, row) + 0.5;
        let p = project_to_pixel(Vec3::new(x, y, z), &scene.field.camera, WIDTH, HEIGHT)
            .expect("unit in front of the camera");
        #[allow(clippy::cast_possible_truncation)]
        let (px, py) = (p[0].round() as i64, p[1].round() as i64);
        let mut changed = 0usize;
        for dy in -6..=6 {
            for dx in -6..=6 {
                let (Ok(sx), Ok(sy)) = (u32::try_from(px + dx), u32::try_from(py + dy)) else {
                    continue;
                };
                if let (Some(a), Some(b)) = (field_img.pixel(sx, sy), img.pixel(sx, sy)) {
                    if a != b {
                        changed += 1;
                    }
                }
            }
        }
        report(&format!(
            "GPU BATTLE: battle camera unit ({col},{row}) -> px ({px},{py}), changed {changed} px"
        ));
        assert!(
            changed > 0,
            "unit at ({col},{row}) not drawn near ({px},{py})"
        );
    }
    let again = render_battle_field(&ctx, WIDTH, HEIGHT, &scene.field, &scene.field.camera)
        .expect("render again");
    assert_eq!(again.data, img.data, "renders must be byte-identical");
}
