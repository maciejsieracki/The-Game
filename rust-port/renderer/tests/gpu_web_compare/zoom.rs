//! `zoom_*` scenes of `gpu_web_compare` (R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-
//! 20261230): the four thresholds of the zoom-out ladder (`zoomLod.ts:42-115`,
//! `setZoomLod`, `scene.ts:3516-3525`, pin `07d2fbd72`), each drawn right
//! before and right after it, web against Rust.
//!
//! `zoom_<one|two|three|four>_near` is level 0..3, `_far` level 1..4. The two
//! camera distances of a pair are adjacent `f64` values (the last one below the
//! threshold and the first one at it), so the two frames differ only by what the
//! level switches. The map has one block per switched family: mountains and hills
//! (relief solids), forest and jungle clumps, desert (dunes, oases), meadow with
//! a shallow bay (coast instances) and two rivers. Camera: the game
//! `CameraController` over the map centre; window 960 x 600 CSS px at device
//! pixel ratio 2, so every threshold changes the drawing buffer
//! (`effectivePixelRatio`): 2, 1.7, 1.3, 1, 0.75. The draw lists are the
//! renderer's offscreen zoom path (`retain_terrain_at_zoom`,
//! `session_object_batches_with`); shadows and pixel ratio come from
//! `QualityEffects`, as in the window. The window builds its own cached draw
//! lists, which these scenes do not cover (web_compare README).
//!
//! `scene.json` `zoomStep` carries what the Rust side switches at (level,
//! shadows, pixel ratio, buffer, object and shadow-caster counts) right before
//! and right after each threshold; `entry.ts` bisects the same thresholds on the
//! web scene and requires the same distances (bit for bit) and the same counts.
//! The web camera reaches a `_near` frame from the far side and a `_far` frame
//! from level 0, so both directions of the switch are drawn.
//!
//! Negative tests (`WEB_COMPARE_ZOOM`): `late` / `early` move the Rust
//! thresholds 1 world unit farther / closer, `off` never leaves level 0 (all
//! three fail the data check). `keep-decor` / `keep-shadows` keep that one
//! switch off with the data check disabled, so the ROIs alone must fail.
//! `keep-rivers` keeps the rivers at level 4 with the data check on: a ribbon
//! is below a pixel there and no ROI sees it.

use civ_renderer::camera::CameraController;
use civ_renderer::core::zoom_lod::{zoom_lod_for_camera, ZoomLodFlags};
use civ_renderer::gpu::effects::web_shadow_flags;
use civ_renderer::gpu::lighting::SceneLights;
use civ_renderer::gpu::{
    casts_shadow, project_to_pixel, receives_shadow, render_batches_with, retain_terrain_at_zoom,
    session_map_batches, session_object_batches_with, session_sky_batches, FrameEffects,
    GpuContext, MeshBatch, QualityEffects, SessionDraw, RIVER_LABEL,
};
use civ_renderer::improvements::sync::ExternalInputs;
use civ_renderer::pick::camera::far_clip_roblox;
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HexCoord, HEX_R};
use civ_renderer::pick::three::Vec3;
use civ_renderer::session_map::objects::{SessionObjects, SessionObjectsFrame};
use civ_renderer::session_map::{
    build_session_terrain, default_hex_state, session_fog_sets, SessionTerrain,
};
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::FogSets;
use civ_view_model as vm;

use super::{fixture, report, WebInitialCamera, BACKGROUND};

/// Name prefix of the scenes of this module.
pub const PREFIX: &str = "zoom_";
/// Scene names in threshold order: `(near, far)` of thresholds 1..=4.
const STEPS: [(&str, &str); 4] = [
    ("zoom_one_near", "zoom_one_far"),
    ("zoom_two_near", "zoom_two_far"),
    ("zoom_three_near", "zoom_three_far"),
    ("zoom_four_near", "zoom_four_far"),
];
const MAP_W: u32 = 40;
const MAP_H: u32 = 24;
/// Window in CSS px and its device pixel ratio.
const CSS: (u32, u32) = (960, 600);
const DPR: f64 = 2.0;
/// Smallest side of a block ROI (px).
const ROI_MIN: f64 = 16.0;
/// Shift of the Rust thresholds in the `late` / `early` negative tests.
const NEGATIVE_SHIFT: f64 = 1.0;

/// The map of the `zoom_*` scenes: sea border, shallow ring, then blocks of
/// columns (mountains, hills, forest / jungle, desert, meadow with a shallow
/// bay) and two rivers running south.
fn zoom_map() -> fixture::FullMap {
    let mut full = fixture::full_map(MAP_W, MAP_H);
    let (w, h) = (
        i32::try_from(MAP_W).expect("width"),
        i32::try_from(MAP_H).expect("height"),
    );
    for (i, (hex, state)) in full
        .view
        .hexes
        .iter_mut()
        .zip(&mut full.hex_state)
        .enumerate()
    {
        let (q, r) = (hex.coord.q, hex.coord.r);
        *state = default_hex_state();
        hex.rzeka_krawedzie = Vec::new();
        hex.teren_bazowy = match q.min(r).min(w - 1 - q).min(h - 1 - r) {
            0 => vm::Terrain::Morze,
            1 => vm::Terrain::PlytkieMorze,
            _ if q <= 8 => vm::Terrain::Gory,
            _ if q <= 15 => vm::Terrain::Wzgorza,
            _ if q <= 22 => {
                state.nakladka = vm::Nakladka::Las;
                vm::Terrain::Laka
            }
            _ if q <= 29 => vm::Terrain::Pustynia,
            _ if (34..=36).contains(&q) && (8..=15).contains(&r) => vm::Terrain::PlytkieMorze,
            _ => vm::Terrain::Rownina,
        };
        full.terrain[i] = hex.teren_bazowy;
    }
    let column = |q: i32| vm::RiverPathDto {
        hexes: (2..h).map(|r| vm::HexCoord { q, r }).collect(),
        kind: Some(vm::RiverKind::Main),
    };
    full.view.rivers = vec![column(19), column(32)];
    full.view.river_render_paths = fixture::render_paths(&full.view.hexes, &full.view.rivers);
    full
}

/// The window's game camera over the map centre.
fn controller() -> CameraController {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(CSS.0),
        height: f64::from(CSS.1),
    };
    CameraController::for_world_map(MAP_W, MAP_H, rect)
}

/// The game camera at distance `dist`.
fn camera_at(dist: f64) -> WebInitialCamera {
    let mut ctl = controller();
    let at = ctl.pick_camera(far_clip_roblox(MAP_W, MAP_H));
    ctl.focus_at(at.target_x, at.target_z, Some(dist));
    let pick = ctl.pick_camera(far_clip_roblox(MAP_W, MAP_H));
    assert_eq!(pick.dist, dist, "distance within the camera limits");
    WebInitialCamera {
        pick,
        cam_dist: dist,
        target: (pick.target_x, pick.target_z),
        game: true,
    }
}

/// Negative test of `WEB_COMPARE_ZOOM` (see the module header).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Negative {
    None,
    Late,
    Early,
    Off,
    KeepDecor,
    KeepShadows,
    KeepRivers,
}

impl Negative {
    fn from_env() -> Self {
        match std::env::var("WEB_COMPARE_ZOOM").as_deref() {
            Err(_) => Self::None,
            Ok("late") => Self::Late,
            Ok("early") => Self::Early,
            Ok("off") => Self::Off,
            Ok("keep-decor") => Self::KeepDecor,
            Ok("keep-shadows") => Self::KeepShadows,
            Ok("keep-rivers") => Self::KeepRivers,
            Ok(other) => panic!("WEB_COMPARE_ZOOM={other}: unknown negative test"),
        }
    }

    /// Whether the web page compares the switch data with the Rust one.
    const fn data_check(self) -> bool {
        !matches!(self, Self::KeepDecor | Self::KeepShadows)
    }

    /// Level and flags the Rust side uses at `dist`.
    fn flags(self, dist: f64) -> (u8, ZoomLodFlags) {
        let (lo, hi) = controller().dist_limits();
        let at = |d: f64| {
            let z = zoom_lod_for_camera(d, lo, hi, true);
            (z.level.as_u8(), z.flags)
        };
        let (level, mut flags) = match self {
            Self::Late => at(dist - NEGATIVE_SHIFT),
            Self::Early => at(dist + NEGATIVE_SHIFT),
            Self::Off => at(lo),
            _ => at(dist),
        };
        let near = at(lo).1;
        match self {
            Self::KeepDecor => flags.styled_decor = near.styled_decor,
            Self::KeepShadows => flags.shadows = near.shadows,
            Self::KeepRivers => flags.rivers = near.rivers,
            _ => {}
        }
        (level, flags)
    }
}

/// The last distance below level `k` and the first one at it (adjacent `f64`
/// values); the same bisection runs on the web scene (`entry.ts`
/// `runZoomStep`).
fn switch_dists(negative: Negative, k: u8) -> (f64, f64) {
    let (mut near, mut far) = controller().dist_limits();
    loop {
        let mid = near + (far - near) / 2.0;
        if mid <= near || mid >= far {
            return (near, far);
        }
        if negative.flags(mid).0 >= k {
            far = mid;
        } else {
            near = mid;
        }
    }
}

/// The static parts of the scene.
struct Ground {
    terrain: SessionTerrain,
    objects: SessionObjects,
    fog: FogSets,
    quality: QualityEffects,
    negative: Negative,
}

/// One frame at a camera distance.
struct Frame {
    level: u8,
    batches: Vec<MeshBatch>,
    effects: FrameEffects,
    size: (u32, u32),
    pixel_ratio: f64,
}

/// Instances of `b` that draw something (no `ZERO_MATRIX`).
fn drawn(b: &MeshBatch) -> usize {
    (b.matrices.iter())
        .filter(|m| m[..11].iter().any(|v| *v != 0.0))
        .count()
}

/// [`drawn`] instances of all batches whose label starts with one of `kinds`.
fn count(batches: &[MeshBatch], kinds: &[&str]) -> usize {
    (batches.iter())
        .filter(|b| kinds.iter().any(|k| b.label.starts_with(k)))
        .map(drawn)
        .sum()
}

impl Ground {
    /// `render` = `renderQuality` (`map_style::QualityTier` is
    /// `MapDetailQuality`), `mapDetailQuality` high.
    fn new(full: &fixture::FullMap, render: MapDetailQuality, negative: Negative) -> Self {
        let compact = fixture::compact(full).compact;
        let fog = session_fog_sets(&compact, false).expect("fog off");
        let mut objects = SessionObjects::new(&compact).expect("session objects");
        // The forest clumps come with the frame (`hexState.nakladka`).
        let frame = SessionObjectsFrame {
            hex_state: full.hex_state.clone(),
            ..SessionObjectsFrame::default()
        };
        let ext = ExternalInputs {
            show_resource_deposit_overlay: true,
            lama_deposit_visible: true,
            zloze_hidden: std::collections::HashSet::new(),
            deposit_overlay_suppressed: std::collections::HashSet::new(),
            preserves_hill_relief: std::collections::HashSet::new(),
        };
        objects.sync(&frame, &ext, &fog).expect("sync");
        Self {
            terrain: build_session_terrain(&compact, MapDetailQuality::High).expect("compact map"),
            objects,
            fog,
            quality: QualityEffects::new(render, MapDetailQuality::High, MAP_W, MAP_H),
            negative,
        }
    }

    fn frame(&self, dist: f64) -> Frame {
        let (level, flags) = self.negative.flags(dist);
        let (mut batches, _) = session_map_batches(&self.terrain);
        retain_terrain_at_zoom(&mut batches, flags.styled_decor);
        batches.extend(session_sky_batches(&self.terrain));
        batches.extend(session_object_batches_with(
            &self.objects,
            &self.fog,
            &SessionDraw::from_zoom(&flags),
        ));
        let pixel_ratio = self.quality.zoom_pixel_ratio(DPR, flags.pixel_ratio_mul);
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let px = |v: u32| (f64::from(v) * pixel_ratio).floor() as u32;
        Frame {
            level,
            batches,
            effects: self.quality.frame_effects(flags.shadows, true),
            size: (px(CSS.0), px(CSS.1)),
            pixel_ratio,
        }
    }

    /// What is switched at `dist`, as `entry.ts` `zoomProbe` reads it from the
    /// web scene.
    fn probe(&self, dist: f64) -> serde_json::Value {
        let f = self.frame(dist);
        let b = &f.batches;
        let shadows = f.effects.shadow.is_some();
        let casters = if shadows {
            (b.iter())
                .filter(|b| {
                    ["prism:", "solid:", "las:", "djungla:"]
                        .iter()
                        .any(|k| b.label.starts_with(k))
                        && casts_shadow(b)
                })
                .map(drawn)
                .sum()
        } else {
            0
        };
        // Every desert kind is drawn as one batch per part, each with all its
        // overlays.
        let desert: usize = ["dune#", "oasis#"]
            .iter()
            .filter_map(|k| b.iter().find(|b| b.label.starts_with(k)))
            .map(drawn)
            .sum();
        serde_json::json!({
            "level": f.level,
            "shadows": shadows,
            "pixelRatio": f.pixel_ratio,
            "buffer": [f.size.0, f.size.1],
            "prisms": count(b, &["prism:"]),
            "solids": count(b, &["solid:"]),
            "coast": count(b, &["coast:"]),
            "forest": count(b, &["las:", "djungla:"]),
            "desert": desert,
            "rivers": b.iter().filter(|b| b.label.starts_with(RIVER_LABEL)).count(),
            "casters": casters,
        })
    }
}

/// The screen box of the hexes `q_range` x `r_range`, from the ground to the
/// mountain tops.
fn block_roi(
    label: &str,
    q_range: (i32, i32),
    r_range: (i32, i32),
    cam: &WebInitialCamera,
    (w, h): (u32, u32),
) -> serde_json::Value {
    let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for q in q_range.0..=q_range.1 {
        for r in r_range.0..=r_range.1 {
            let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
            for y in [0.2, 0.9] {
                let [px, py] = project_to_pixel(Vec3::new(x, y, z), cam, w, h)
                    .expect("block hex in the depth range");
                bb = [bb[0].min(px), bb[1].min(py), bb[2].max(px), bb[3].max(py)];
            }
        }
    }
    // At least two SSIM windows each way, around the centre of the block.
    let grow = |lo: f64, hi: f64, max: u32| {
        let pad = ((ROI_MIN - (hi - lo)) / 2.0).max(0.0);
        (
            (lo - pad).floor().max(0.0),
            (hi + pad).ceil().min(f64::from(max)),
        )
    };
    let ((x0, x1), (y0, y1)) = (grow(bb[0], bb[2], w), grow(bb[1], bb[3], h));
    assert!(x1 - x0 >= 8.0 && y1 - y0 >= 8.0, "{label} in the frame");
    serde_json::json!({ "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0 })
}

/// What threshold `k` must switch (anti self-deception: two equal frames on
/// both sides would otherwise pass).
fn assert_switches(k: u8, high: bool, near: &serde_json::Value, far: &serde_json::Value) {
    let n = |v: &serde_json::Value, key: &str| v[key].as_f64().expect("count");
    assert_eq!(far["level"], k, "level after threshold {k}");
    assert_eq!(near["level"], k - 1, "level before threshold {k}");
    assert!(
        n(far, "pixelRatio") < n(near, "pixelRatio"),
        "pixel ratio drops at threshold {k}"
    );
    assert_eq!(near["shadows"], high && k == 1, "shadows before {k}");
    assert_eq!(far["shadows"], false, "shadows after {k}");
    for key in ["solids", "coast", "forest", "desert"] {
        assert_eq!(n(near, key) > 0.0, k <= 2, "{key} before threshold {k}");
        assert_eq!(n(far, key) > 0.0, k < 2, "{key} after threshold {k}");
    }
    assert!(n(near, "rivers") > 0.0, "rivers before threshold {k}");
    assert_eq!(n(far, "rivers") > 0.0, k < 4, "rivers after threshold {k}");
}

/// Writes `rust.png`, `map.json` and `scene.json` of the `zoom_*` scene
/// `scene`.
pub fn run(ctx: &mut GpuContext, scene: &str) {
    let (step, far_side) = STEPS
        .iter()
        .enumerate()
        .find_map(|(i, (near, far))| (scene == *near || scene == *far).then(|| (i, scene == *far)))
        .expect("zoom scene");
    let k = u8::try_from(step + 1).expect("threshold");
    let negative = Negative::from_env();
    if negative != Negative::None {
        report(&format!("WEB COMPARE: negative test, zoom {negative:?}"));
    }
    let high = std::env::var("WEB_COMPARE_QUALITY").is_ok_and(|q| q == "high");
    let render = if high {
        MapDetailQuality::High
    } else {
        MapDetailQuality::Medium
    };
    let msaa_off = std::env::var("WEB_COMPARE_MSAA").is_ok_and(|v| v == "0");
    let samples = ctx.set_antialias(high && !msaa_off);
    report(&format!(
        "WEB COMPARE quality={render:?} msaa samples={samples}"
    ));
    let full = zoom_map();
    let ground = Ground::new(&full, render, negative);

    let mut switches = Vec::new();
    for t in 1..=4u8 {
        let (near, far) = switch_dists(negative, t);
        let (before, after) = (ground.probe(near), ground.probe(far));
        if negative == Negative::None {
            assert_switches(t, high, &before, &after);
        }
        switches.push(serde_json::json!({
            "level": t, "near": near, "far": far, "before": before, "after": after,
        }));
    }
    // The frame: the correct threshold, also under a negative test.
    let (near, far) = switch_dists(Negative::None, k);
    let dist = if far_side { far } else { near };
    let (lo, hi) = controller().dist_limits();
    // A near frame comes back from the far side, a far frame leaves level 0.
    let from = if far_side { lo } else { far + 1.0 };
    let frame = ground.frame(dist);
    let cam = camera_at(dist);
    let (w, h) = frame.size;

    let unlisted: Vec<&str> = (frame.batches.iter())
        .filter(|b| casts_shadow(b) || receives_shadow(b))
        .filter(|b| web_shadow_flags(&b.label).is_none())
        .map(|b| b.label.as_str())
        .collect();
    assert!(unlisted.is_empty(), "no web shadow flags for {unlisted:?}");

    let roi = [
        block_roi("mountains", (3, 7), (8, 15), &cam, (w, h)),
        block_roi("hills", (10, 14), (8, 15), &cam, (w, h)),
        block_roi("forest", (17, 21), (4, 9), &cam, (w, h)),
        block_roi("jungle", (17, 21), (10, 15), &cam, (w, h)),
        block_roi("desert", (24, 28), (8, 15), &cam, (w, h)),
        block_roi("bay", (33, 37), (8, 15), &cam, (w, h)),
        block_roi("river", (32, 32), (16, 19), &cam, (w, h)),
    ];
    let mut roi = roi.to_vec();
    // Threshold 1 switches the shadows (high only): the sun visibility of the
    // blocks with casters, as the `shadow:*` ROIs of the city scenes.
    let shadow_layer = high && k == 1;
    if shadow_layer {
        for (label, q_range) in [("mountains", (3, 7)), ("hills", (10, 14))] {
            let mut r = block_roi(&format!("shadow:{label}"), q_range, (8, 15), &cam, (w, h));
            r["layer"] = serde_json::json!("shadow");
            r["casts"] = serde_json::json!(!far_side);
            roi.push(r);
        }
    }
    let mut scene_json = serde_json::json!({
        "frame": [CSS.0, CSS.1],
        "dpr": DPR,
        "zoomStep": {
            "target": [cam.target.0, cam.target.1],
            "from": from,
            "dist": dist,
            "limits": [lo, hi],
            "switches": switches,
            "expect": ground.probe(dist),
            "check": negative.data_check(),
        },
        "roi": roi,
    });
    scene_json["terrainTriangles"] = super::terrain_triangles(&full, MapDetailQuality::High).into();
    scene_json["drawOrder"] = super::draw_order_json(&frame.batches, &cam, (w, h));
    if negative != Negative::None {
        scene_json["webOnlyAllowed"] = serde_json::json!("WEB_COMPARE_ZOOM");
    }

    let clear = BACKGROUND.map(|v| f64::from(v) / 255.0);
    let lights = SceneLights::web_roblox();
    let draw = |effects: &FrameEffects, lights: &SceneLights| {
        render_batches_with(ctx, w, h, &frame.batches, &cam, lights, clear, effects)
            .expect("render")
    };
    let img = draw(&frame.effects, &lights);
    assert_eq!(
        img.data,
        draw(&frame.effects, &lights).data,
        "deterministic frame"
    );
    let dir = super::out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    if shadow_layer {
        // Fully lit and fully shadowed: the ends of the layer (compare.mjs).
        let open = FrameEffects {
            shadow: None,
            ..frame.effects
        };
        let mut no_sun = lights;
        no_sun.directional[0].color = [0.0; 3];
        for (name, l) in [("rust_lit.png", &lights), ("rust_dark.png", &no_sun)] {
            draw(&open, l).save_png(&dir.join(name)).expect("png");
        }
    }
    std::fs::write(dir.join("map.json"), super::game_map_json(&full)).expect("map.json");
    std::fs::write(dir.join("scene.json"), scene_json.to_string()).expect("scene.json");
    report(&format!(
        "WEB COMPARE: scene {scene:?} dist {dist} level {} frame {w}x{h}: {}",
        frame.level, scene_json["zoomStep"]["expect"]
    ));
}
