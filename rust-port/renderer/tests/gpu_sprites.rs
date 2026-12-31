//! Sprites and canvas labels drawn offscreen (feature `gpu` only,
//! R-CLAUDE-R3D-ETYKIETY-A).
//!
//! Checks:
//! - billboard: for two camera settings every view-space corner of a sprite
//!   lies at the depth of its centre (the quad faces the camera), and the
//!   drawn rectangle keeps the sprite's `scale.x : scale.y` aspect on
//!   screen (an upright world quad would be foreshortened by the 52°
//!   camera elevation);
//! - screen size = three's sprite shader: with `sizeAttenuation` the
//!   height is `scale.y · P[1][1] / depth · H / 2` (shrinks with distance),
//!   without it `scale.y · P[1][1] · H / 2` (constant), ±2 px;
//! - text label: the city map badge canvas (`cityMapStatChip.ts`, CPU port
//!   `render_city_map_badge`) drawn through its sprite
//!   (`city_map_badge_sprite`) changes pixels inside the projected sprite
//!   rectangle and none outside it; the revolt glyph canvas
//!   (`cities.ts:791-804`) is not empty;
//! - determinism: two renders are byte-identical.
//!
//! The label frame is written to `<CARGO_TARGET_DIR>/gpu_sprites/`.
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::cities::overlay::stat_chip::{
    city_map_badge_sprite, legacy_input, render_city_map_badge,
};
use civ_renderer::cities::revolt::sprite::REVOLT_GLYPH;
use civ_renderer::gpu::{
    glyph_texture, render_batches, GpuContext, GpuError, MeshBatch, RgbaImage, SceneLights,
    SpriteDraw,
};
use civ_renderer::models::misc::siege::SIEGE_GLYPH;
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::pick::three::{Mat4, Quat, Vec3};

const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
const BG: [f64; 4] = [20.0 / 255.0, 20.0 / 255.0, 30.0 / 255.0, 1.0];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU SPRITES [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU SPRITES [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn cameras() -> [PickCamera; 2] {
    [
        PickCamera {
            target_x: 0.0,
            target_z: 0.0,
            dist: 20.0,
            far: 1000.0,
        },
        PickCamera {
            target_x: 5.0,
            target_z: -3.0,
            dist: 45.0,
            far: 1000.0,
        },
    ]
}

fn trs(pos: [f64; 3], scale: [f64; 3]) -> Mat4 {
    Mat4::compose(
        Vec3::new(pos[0], pos[1], pos[2]),
        Quat {
            x: 0.0,
            y: 0.0,
            z: 0.0,
            w: 1.0,
        },
        Vec3::new(scale[0], scale[1], scale[2]),
    )
}

fn render(ctx: &GpuContext, cam: &PickCamera, batches: &[MeshBatch]) -> RgbaImage {
    render_batches(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        cam,
        &SceneLights::web_roblox(),
        BG,
    )
    .expect("render sprites")
}

fn png_path(name: &str) -> PathBuf {
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"));
    target.join("gpu_sprites").join(name)
}

fn bg8() -> [u8; 4] {
    [20, 20, 30, 255]
}

/// Bounding box (x0, y0, x1, y1 inclusive) of the pixels that differ from
/// the background.
fn changed_bbox(img: &RgbaImage) -> Option<(u32, u32, u32, u32)> {
    let mut b: Option<(u32, u32, u32, u32)> = None;
    for y in 0..img.height {
        for x in 0..img.width {
            if img.pixel(x, y).expect("in range") != bg8() {
                b = Some(match b {
                    None => (x, y, x, y),
                    Some((x0, y0, x1, y1)) => (x0.min(x), y0.min(y), x1.max(x), y1.max(y)),
                });
            }
        }
    }
    b
}

/// Depth (`-mvPosition.z`) and `P[1][1]` of a world point for `cam`.
fn depth_and_p11(cam: &PickCamera, p: [f64; 3]) -> (f64, f64) {
    let m = cam.matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let mv = Vec3::new(p[0], p[1], p[2]).apply_matrix4(&m.world.invert());
    (-mv.z, m.projection.e[5])
}

/// Projected pixel rectangle (x0, y0, x1, y1) of the sprite's quad.
fn projected_rect(cam: &PickCamera, s: &SpriteDraw) -> (f64, f64, f64, f64) {
    let m = cam.matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let view = m.world.invert();
    let mut r = (
        f64::INFINITY,
        f64::INFINITY,
        f64::NEG_INFINITY,
        f64::NEG_INFINITY,
    );
    for c in s.view_corners(&view) {
        let e = &m.projection.e;
        let cx = e[0] * c[0] + e[4] * c[1] + e[8] * c[2] + e[12];
        let cy = e[1] * c[0] + e[5] * c[1] + e[9] * c[2] + e[13];
        let cw = e[3] * c[0] + e[7] * c[1] + e[11] * c[2] + e[15];
        let px = (cx / cw + 1.0) * 0.5 * f64::from(WIDTH);
        let py = (1.0 - cy / cw) * 0.5 * f64::from(HEIGHT);
        r = (r.0.min(px), r.1.min(py), r.2.max(px), r.3.max(py));
    }
    r
}

#[test]
fn sprite_faces_the_camera() {
    for cam in cameras() {
        let pos = [cam.target_x + 1.0, 1.0, cam.target_z - 2.0];
        let s = SpriteDraw::new("probe", trs(pos, [3.0, 2.0, 1.0]), None);
        let view = cam
            .matrices(f64::from(WIDTH), f64::from(HEIGHT))
            .world
            .invert();
        let centre = Vec3::new(pos[0], pos[1], pos[2]).apply_matrix4(&view);
        for c in s.view_corners(&view) {
            assert!((c[2] - centre.z).abs() < 1e-9, "corner off the view plane");
        }
        // World offsets of the batch are perpendicular to the view axis.
        let b = s.batch(&cam, WIDTH, HEIGHT);
        let w = cam.matrices(f64::from(WIDTH), f64::from(HEIGHT)).world.e;
        let fwd = [w[8], w[9], w[10]];
        for v in b.positions.as_chunks::<3>().0 {
            let d = f64::from(v[0]) * fwd[0] + f64::from(v[1]) * fwd[1] + f64::from(v[2]) * fwd[2];
            assert!(d.abs() < 1e-5, "offset along the view axis: {d}");
        }
    }

    let Some(ctx) = context_or_skip("billboard") else {
        return;
    };
    for cam in cameras() {
        let pos = [cam.target_x, 1.0, cam.target_z];
        // About 80 x 54 px at both distances (rounding stays small).
        let k = cam.dist / 10.0;
        let s = SpriteDraw::new("probe", trs(pos, [3.0 * k, 2.0 * k, 1.0]), None);
        let img = render(&ctx, &cam, &[s.batch(&cam, WIDTH, HEIGHT)]);
        let (x0, y0, x1, y1) = changed_bbox(&img).expect("sprite drawn");
        let (w, h) = (f64::from(x1 - x0 + 1), f64::from(y1 - y0 + 1));
        report(&format!("billboard dist {}: {w} x {h} px", cam.dist));
        assert!(
            (w / h - 1.5).abs() < 0.05,
            "screen aspect {w}/{h} != 3/2 (sprite not facing the camera)"
        );
    }
}

#[test]
fn sprite_screen_size_matches_three() {
    let Some(ctx) = context_or_skip("size") else {
        return;
    };
    let mut constant = Vec::new();
    for cam in cameras() {
        let pos = [cam.target_x, 0.5, cam.target_z];
        let (depth, p11) = depth_and_p11(&cam, pos);
        for attenuation in [true, false] {
            let world_h = if attenuation { 2.0 } else { 0.05 };
            let mut s = SpriteDraw::new("probe", trs(pos, [world_h, world_h, 1.0]), None);
            s.size_attenuation = attenuation;
            let img = render(&ctx, &cam, &[s.batch(&cam, WIDTH, HEIGHT)]);
            let (_, y0, _, y1) = changed_bbox(&img).expect("sprite drawn");
            let got = f64::from(y1 - y0 + 1);
            let want = civ_renderer::gpu::sprites::projected_height_px(
                world_h,
                depth,
                p11,
                HEIGHT,
                attenuation,
            );
            report(&format!(
                "size dist {} attenuation {attenuation}: {got} px (three {want:.2} px)",
                cam.dist
            ));
            assert!((got - want).abs() <= 2.0, "{got} px vs three {want} px");
            if !attenuation {
                constant.push(got);
            }
        }
    }
    assert!(
        (constant[0] - constant[1]).abs() <= 1.0,
        "no attenuation: {constant:?}"
    );
}

fn label_frame(ctx: &GpuContext, cam: &PickCamera) -> (RgbaImage, SpriteDraw) {
    let badge = render_city_map_badge(&legacy_input("Kraków", 5.0), None, None).expect("badge");
    let node = city_map_badge_sprite(&badge.key, badge.texture.width, badge.texture.height);
    let parent = trs([cam.target_x, 0.0, cam.target_z], [1.0; 3]);
    let s = SpriteDraw::from_overlay("badge", &node, &parent, &badge.texture);
    // A sprite of this size occupies a good part of the frame at dist 20.
    let img = render(ctx, cam, &[s.batch(cam, WIDTH, HEIGHT)]);
    (img, s)
}

/// The ⚔ of the siege marker against Chromium (`siegeSpriteTexture`,
/// `siegeMarker.ts:35-49`, `bold 96px Arial`): sum of alpha / 255 of the canvas,
/// read back on 2026-12-24 with `getImageData`: 1700.08 (synthetic bold of the
/// fallback face). The same glyph without the bold is 1041.48.
#[test]
fn siege_glyph_is_as_bold_as_in_the_browser() {
    let glyph = glyph_texture(&SIEGE_GLYPH).expect("glyph canvas");
    let ink: f64 = (glyph.rgba.as_chunks::<4>().0.iter())
        .map(|p| f64::from(p[3]) / 255.0)
        .sum();
    report(&format!("siege glyph: {ink:.2} px of ink"));
    assert!((ink - 1700.08).abs() < 10.0, "{ink}");
}

#[test]
fn text_label_pixels_inside_sprite_rect() {
    let glyph = glyph_texture(&REVOLT_GLYPH).expect("glyph canvas");
    let inked = glyph
        .rgba
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| p[3] > 0)
        .count();
    report(&format!("revolt glyph: {inked} inked texels"));
    assert!(inked > 100, "revolt glyph canvas is empty");

    let Some(ctx) = context_or_skip("label") else {
        return;
    };
    let cam = PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 6.0,
        far: 1000.0,
    };
    let (img, s) = label_frame(&ctx, &cam);
    let path = png_path("badge_label.png");
    std::fs::create_dir_all(path.parent().expect("dir")).expect("mkdir");
    img.save_png(&path).expect("png");
    let (rx0, ry0, rx1, ry1) = projected_rect(&cam, &s);
    report(&format!(
        "label rect ({rx0:.1}, {ry0:.1})-({rx1:.1}, {ry1:.1}), png {}",
        path.display()
    ));
    let mut inside = 0usize;
    let mut colours = std::collections::HashSet::new();
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            let p = img.pixel(x, y).expect("in range");
            if p == bg8() {
                continue;
            }
            let (fx, fy) = (f64::from(x) + 0.5, f64::from(y) + 0.5);
            assert!(
                fx >= rx0 - 1.0 && fx <= rx1 + 1.0 && fy >= ry0 - 1.0 && fy <= ry1 + 1.0,
                "pixel ({x}, {y}) changed outside the sprite rect"
            );
            inside += 1;
            colours.insert(p);
        }
    }
    let area = (rx1 - rx0) * (ry1 - ry0);
    report(&format!(
        "label: {inside} changed px of {area:.0}, {} colours",
        colours.len()
    ));
    assert!(inside as f64 > area * 0.1, "label almost empty");
    assert!(
        colours.len() > 20,
        "no text detail (only {} colours)",
        colours.len()
    );
}

#[test]
fn sprites_are_deterministic() {
    let Some(ctx) = context_or_skip("determinism") else {
        return;
    };
    let cam = cameras()[0];
    let (a, _) = label_frame(&ctx, &cam);
    let (b, _) = label_frame(&ctx, &cam);
    assert_eq!(a.data, b.data, "renders differ");
    report(&format!(
        "determinism: fnv {:016x}",
        civ_renderer::raster::fnv1a64(&a.data)
    ));
}

// ---------------------------------------------------------------------------
// Unit stat plate: movement / HP bars (R-CLAUDE-R3D-ETYKIETY-B)
// ---------------------------------------------------------------------------

mod plates {
    use super::*;
    use civ_renderer::gpu::{
        casts_shadow, overlay_batches, overlay_world_matrices, plate_texture, receives_shadow,
        Shading,
    };
    use civ_renderer::units::overlay::stat_plate::{
        bar_fraction, build_stat_plate, HpBand, StatPlateVitals, PLATE_BAR_W, PLATE_BG_Y,
        PLATE_TILT_RAD,
    };
    use civ_renderer::units::overlay::{NodeKind, OverlayTree, TextureRef};

    const HP_MAX: f64 = 10.0;
    /// HP values of the three cases: full (green), half (amber), low (red).
    const HP_CASES: [f64; 3] = [10.0, 5.0, 2.0];

    fn plate_camera() -> PickCamera {
        PickCamera {
            target_x: 0.0,
            target_z: 0.0,
            dist: 2.5,
            far: 100.0,
        }
    }

    fn vitals(hp: f64) -> StatPlateVitals {
        StatPlateVitals {
            ruch_left: Some(2.0),
            ruch_max: Some(2.0),
            hp: Some(hp),
            hp_max: Some(HP_MAX),
            field_power_m: None,
            owner_color: None,
        }
    }

    /// Index of the HP fill node (render order 12, below the plate centre).
    fn hp_node(tree: &OverlayTree) -> usize {
        tree.nodes
            .iter()
            .position(|n| {
                matches!(n.kind, NodeKind::Mesh { .. })
                    && n.render_order == 12
                    && n.position[1] < 0.0
            })
            .expect("HP fill node")
    }

    /// Projected pixel of a world point.
    fn project(cam: &PickCamera, p: Vec3) -> (f64, f64) {
        let px = civ_renderer::gpu::project_to_pixel(p, cam, WIDTH, HEIGHT).expect("on screen");
        (px[0], px[1])
    }

    /// The light of the scene on the black `MeshStandardMaterial` of the plate
    /// (three r169 `BRDF_GGX`, `F0` 0.04, `roughness` 1, so `D` = 1/π and `V` =
    /// 0.5 / (N·L + N·V)) at the plate centre, linear.
    fn plate_light(cam: &PickCamera) -> [f64; 3] {
        let dot = |a: [f64; 3], b: [f64; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        let unit = |v: [f64; 3]| v.map(|c| c / dot(v, v).sqrt());
        let n = [0.0, PLATE_TILT_RAD.sin(), PLATE_TILT_RAD.cos()];
        let m = cam.matrices(f64::from(WIDTH), f64::from(HEIGHT)).world.e;
        let v = unit([m[12], m[13] - PLATE_BG_Y, m[14]]);
        let mut out = [0.0; 3];
        for l in SceneLights::web_roblox().directional {
            let d = l.direction;
            let nl = dot(n, d).clamp(0.0, 1.0);
            let nv = dot(n, v).clamp(0.0, 1.0);
            let vh = dot(v, unit([v[0] + d[0], v[1] + d[1], v[2] + d[2]]));
            let fresnel = 0.04 + 0.96 * ((-5.55473 * vh - 6.98316) * vh).exp2();
            let brdf = fresnel * 0.5 / (nl + nv) / std::f64::consts::PI;
            for (o, c) in out.iter_mut().zip(l.color) {
                *o += c * nl * brdf;
            }
        }
        out
    }

    /// sRGB bytes of a web hex colour drawn as `emissive` of the plate material.
    #[allow(clippy::cast_possible_truncation)]
    fn rgb(hex: u32) -> [i32; 3] {
        let c = civ_renderer::terrain::color::Color::from_hex(hex).to_array();
        let light = plate_light(&plate_camera());
        [0, 1, 2].map(|k| {
            let x: f64 = c[k] + light[k];
            (255.0 * (1.055 * x.powf(1.0 / 2.4) - 0.055)).round() as i32
        })
    }

    fn close(p: [u8; 4], c: [i32; 3]) -> bool {
        (0..3).all(|i| (i32::from(p[i]) - c[i]).abs() <= 1)
    }

    /// Every part of the plate is `makeFlatMaterial` (`unitStatPlate.ts:379-393`):
    /// lit by the scene, which lifts a black part from 0 to 13 levels.
    #[test]
    fn every_part_carries_the_light_of_the_scene() {
        let mut v = vitals(5.0);
        v.field_power_m = Some(48.0);
        v.owner_color = Some(0x2f_6fd0);
        let mut tex = civ_renderer::gpu::cached_plate_textures();
        let tree = build_stat_plate(None, &v);
        let batches = overlay_batches(&tree, &trs([0.0; 3], [1.0; 3]), "plate", &mut tex);
        // background, two fills, divider, power frame, two digits
        assert_eq!(batches.len(), 7);
        for b in &batches {
            assert_eq!(b.material.shading, Shading::EmissiveMap, "{}", b.label);
            assert_eq!(b.normals.len(), b.positions.len(), "{}", b.label);
            assert!(!receives_shadow(b) && !casts_shadow(b), "{}", b.label);
        }
        let Some(ctx) = context_or_skip("plate-light") else {
            return;
        };
        // A black fill on the clear colour: the light alone.
        let mut black = vec![bars_batches(&tree).remove(0)];
        black[0].colors = vec![[0.0; 3]];
        let cam = plate_camera();
        let world = overlay_world_matrices(&tree, &trs([0.0; 3], [1.0; 3]));
        let w = &world[tree
            .nodes
            .iter()
            .position(|n| n.render_order == 12)
            .unwrap()];
        let (x, y) = project(&cam, Vec3::new(0.5, 0.0, 0.0).apply_matrix4(w));
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let at = |img: &RgbaImage| img.pixel(x as u32, y as u32).expect("in range");
        let lit = at(&render(&ctx, &cam, &black));
        report(&format!(
            "light on a black part: {lit:?}, expected {:?}",
            rgb(0)
        ));
        assert!(close(lit, rgb(0)), "{lit:?} vs {:?}", rgb(0));
        assert_eq!(lit, [13, 13, 13, 255]);
        black[0].material.shading = Shading::Unlit;
        assert_eq!(at(&render(&ctx, &cam, &black)), [0, 0, 0, 255]);
    }

    /// Bars only (the background texture is left out so the fills lie on
    /// the clear colour).
    fn bars_batches(tree: &OverlayTree) -> Vec<MeshBatch> {
        overlay_batches(tree, &trs([0.0; 3], [1.0; 3]), "plate", &mut |_| None)
    }

    #[test]
    fn hp_band_and_length_cpu_reference() {
        let expected = [HpBand::Full, HpBand::Mid, HpBand::Low];
        for (hp, band) in HP_CASES.iter().zip(expected) {
            let frac = bar_fraction(Some(*hp), Some(HP_MAX));
            assert_eq!(HpBand::of(frac), band, "band of hp {hp}");
            let tree = build_stat_plate(None, &vitals(*hp));
            let i = hp_node(&tree);
            assert!((tree.nodes[i].scale[0] - PLATE_BAR_W * frac).abs() < 1e-12);
            let NodeKind::Mesh { material, .. } = &tree.nodes[i].kind else {
                unreachable!()
            };
            let c = civ_renderer::terrain::color::Color::from_hex(band.color());
            let e = material.emissive.expect("flat material");
            assert!((e[0] - c.r).abs() < 1e-12 && (e[2] - c.b).abs() < 1e-12);
        }
        // The background texture is painted by the CPU port.
        assert!(plate_texture(&TextureRef::PlateBackground).is_some());
        assert!(plate_texture(&TextureRef::OwnerEmblem("x".to_owned())).is_none());
    }

    #[test]
    fn hp_bar_colour_and_length_on_gpu() {
        let Some(ctx) = context_or_skip("hp-bars") else {
            return;
        };
        let cam = plate_camera();
        let mut widths = Vec::new();
        for hp in HP_CASES {
            let frac = bar_fraction(Some(hp), Some(HP_MAX));
            let band = HpBand::of(frac);
            let tree = build_stat_plate(None, &vitals(hp));
            let i = hp_node(&tree);
            let w = overlay_world_matrices(&tree, &trs([0.0; 3], [1.0; 3]))[i];
            let left = Vec3::new(0.0, 0.0, 0.0).apply_matrix4(&w);
            let right = Vec3::new(1.0, 0.0, 0.0).apply_matrix4(&w);
            let (lx, ly) = project(&cam, left);
            let (rx, _) = project(&cam, right);
            let img = render(&ctx, &cam, &bars_batches(&tree));
            if hp == HP_CASES[2] {
                img.save_png(&png_path("hp_bar_low.png")).expect("png");
            }
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let row = ly.floor() as u32;
            let colour = rgb(band.color());
            let xs: Vec<u32> = (0..WIDTH)
                .filter(|&x| close(img.pixel(x, row).expect("in range"), colour))
                .collect();
            assert!(!xs.is_empty(), "hp {hp}: no pixel of the band colour");
            let (x0, x1) = (f64::from(xs[0]), f64::from(*xs.last().unwrap()) + 1.0);
            report(&format!(
                "hp {hp}: band {band:?}, drawn x {x0}..{x1}, expected {lx:.2}..{rx:.2}"
            ));
            assert!((x0 - lx).abs() <= 2.0, "left edge {x0} vs {lx}");
            assert!((x1 - rx).abs() <= 2.0, "right edge {x1} vs {rx}");
            // No pixel of the other two band colours.
            for other in [HpBand::Full, HpBand::Mid, HpBand::Low] {
                if other == band {
                    continue;
                }
                let c = rgb(other.color());
                assert!(
                    (0..WIDTH).all(|x| !close(img.pixel(x, row).expect("in range"), c)),
                    "hp {hp}: colour of {other:?} drawn"
                );
            }
            widths.push(x1 - x0);
        }
        assert!(widths[0] > widths[1] && widths[1] > widths[2], "{widths:?}");
    }

    #[test]
    fn plate_with_background_is_deterministic() {
        let Some(ctx) = context_or_skip("plate-determinism") else {
            return;
        };
        let cam = plate_camera();
        let tree = build_stat_plate(None, &vitals(5.0));
        let mut tex = civ_renderer::gpu::cached_plate_textures();
        let batches = overlay_batches(&tree, &trs([0.0; 3], [1.0; 3]), "plate", &mut tex);
        // background + move + hp + divider
        assert_eq!(batches.len(), 4);
        for b in &batches {
            // three r169: a plate mesh sorts by geometry.boundingSphere.center.
            assert_eq!(
                b.sort_center,
                civ_renderer::gpu::geometry_bounds_center(&b.positions)
            );
            assert!(b.sort_center.is_some());
        }
        let a = render(&ctx, &cam, &batches);
        let b = render(&ctx, &cam, &batches);
        assert_eq!(a.data, b.data, "plate render not deterministic");
        a.save_png(&png_path("plate_half_hp.png")).expect("png");
        assert!(changed_bbox(&a).is_some());
    }
}

/// R-CLAUDE-R3D-ZAZNACZENIE-B: `_makePathTurnLabelSprite(text)`
/// (`units.ts:6686-6711` @ `07d2fbd72`): a 128 x 48 canvas, transparent
/// outside the rounded box, the dark `rgba(8,12,22,0.88)` fill inside, the
/// gold outline and light text pixels; the route of a `MapUnitRenderer`
/// with turn stops yields one sprite per stop (`depthTest: false`,
/// `renderOrder 12`, `scale (0.55, 0.22)`). CPU only.
#[test]
fn route_turn_label_canvas_and_sprites() {
    use civ_renderer::gpu::sprites::{path_turn_label_texture, route_label_sprites};
    use civ_renderer::map_units::{MapUnitRenderer, PathRouteOptions, TurnStop};
    use civ_renderer::pick::hex::HexCoord;
    let t = path_turn_label_texture("3").expect("canvas");
    assert_eq!((t.width, t.height), (128, 48));
    assert!(t.flip_y && t.mipmaps && !t.srgb);
    let px = |x: u32, y: u32| {
        let i = ((y * t.width + x) * 4) as usize;
        [t.rgba[i], t.rgba[i + 1], t.rgba[i + 2], t.rgba[i + 3]]
    };
    assert_eq!(px(0, 0)[3], 0, "outside the box");
    let fill = px(20, 24);
    assert!(fill[0] <= 12 && fill[1] <= 16 && fill[2] <= 26, "{fill:?}");
    assert!((215..=230).contains(&fill[3]), "alpha 0.88: {fill:?}");
    let gold = px(64, 4);
    assert!(
        gold[0] > 150 && gold[1] > 100 && gold[3] > 100,
        "outline {gold:?}"
    );
    let light = t
        .rgba
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| p[0] > 200 && p[1] > 190 && p[2] > 140 && p[3] > 200)
        .count();
    assert!(light > 20, "text pixels: {light}");

    let mut units = MapUnitRenderer::new(std::iter::empty());
    let hexes = [
        HexCoord::new(2, 2),
        HexCoord::new(3, 2),
        HexCoord::new(4, 2),
        HexCoord::new(5, 2),
    ];
    units.set_path_route(
        &hexes,
        &PathRouteOptions {
            turn_label: None,
            turn_stops: vec![
                TurnStop {
                    hex: HexCoord::new(3, 2),
                    turn: 1,
                },
                TurnStop {
                    hex: HexCoord::new(5, 2),
                    turn: 2,
                },
            ],
        },
    );
    let route = units.path_route().expect("route");
    let sprites = route_label_sprites(route).expect("sprites");
    assert_eq!(sprites.len(), 2);
    for (s, want) in sprites.iter().zip(["1", "2"]) {
        assert!(s.label.ends_with(&format!(":{want}")), "{}", s.label);
        assert!(!s.depth_test);
        assert_eq!(s.render_order, 12);
        let [sx, sy] = s.world_scale();
        assert!((sx - 0.55).abs() < 1e-9 && (sy - 0.22).abs() < 1e-9);
    }
}
