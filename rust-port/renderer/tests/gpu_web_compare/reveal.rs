//! Scenes `reveal_land` and `reveal_rivers`
//! (R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230): the two `setFog` options of
//! `refreshFog` (`main.ts:13489-13494`, `scene.ts:3531-3532`, pin `07d2fbd72`)
//! against the web frame. The Rust frame goes through the path of the window:
//! `RenderLayersDto` (with `reveal`) → [`FrameInputs::from_dto`] →
//! [`MapScene::apply`] → `map_scene_terrain_batches`,
//! `map_scene_river_batches`, the forest / desert decor of the scene and
//! `map_scene_background`, as `SessionScene` of `src-tauri` does.
//!
//! - `reveal_land`: the dev key `M` (`landReveal`): every non-`Morze` hex is
//!   explored for the renderer, the `Morze` hexes stay unknown, yet the ocean
//!   backdrop, the frame bars, `palette.deepOcean` and the scene fog are on and
//!   the ribbons are whole (`lastAnyHidden = false`);
//! - `reveal_rivers`: normal fog with the start circle `riverRevealKeys`: the
//!   ribbons show over unknown hexes of the circle and stay hidden outside it,
//!   the backdrop is hidden.
//!
//! ROIs: `ocean@q,r` (sea hex), `river@q,r` / `mouth@q,r` (ribbons, also the
//! ones both renderers must leave undrawn) and `edge_*` (fog boundaries).
//! `scene.json` `revealData` lists what the Rust scene draws (terrain instances
//! per hex, backdrop, background, scene fog, the drawn index array of every
//! ribbon); `entry.ts` reads the same from the web scene after `setFog` and both
//! must be equal, the indices element by element.
//!
//! Negative tests: `WEB_COMPARE_REVEAL=off` (the Rust frame without the reveal:
//! `reveal_land` with the raw `explored`, `reveal_rivers` without the keys),
//! `WEB_COMPARE_REVEAL=no-ocean` (`reveal_land`: the Rust frame with the ocean
//! hidden, i.e. no backdrop, `FOG_HIDDEN_COLOR` and no scene fog),
//! `WEB_COMPARE_REVEAL=no-plane` (`reveal_land`: only the ocean plane dropped;
//! its pixels stay within the thresholds, the plane and `palette.deepOcean`
//! behind it have nearly one colour, so only the data comparison sees it),
//! `WEB_COMPARE_NO_RIVERS=1` (no ribbon). With
//! `WEB_COMPARE_REVEAL_DATA=1` the data comparison stays on in a negative run
//! and has to fail.

use civ_renderer::gpu::{
    map_scene_background, map_scene_river_batches, map_scene_terrain_batches, TerrainBatch,
};
use civ_renderer::pick::terrain::{zero_matrix, TerrainMeshKind};
use civ_view_model::map::FogRevealDto;

use super::*;

/// The scenes of this module.
pub const LAND: &str = "reveal_land";
pub const RIVERS: &str = "reveal_rivers";

/// Whether `scene` is drawn by [`run`].
pub fn draws(scene: &str) -> bool {
    scene == LAND || scene == RIVERS
}

/// Axial hex distance.
fn distance(a: (i32, i32), b: (i32, i32)) -> i32 {
    let (dq, dr) = (a.0 - b.0, a.1 - b.1);
    (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
}

/// Fog of one scene: the start hex, the radii of the visible and of the really
/// explored circle, and the radius of the river reveal circle.
struct Setup {
    start: (i32, i32),
    visible: i32,
    explored: i32,
    reveal: i32,
    land: bool,
}

fn setup(scene: &str) -> Setup {
    if scene == LAND {
        Setup {
            start: (8, 11),
            visible: 2,
            explored: 3,
            reveal: 4,
            land: true,
        }
    } else {
        Setup {
            start: (8, 9),
            visible: 1,
            explored: 2,
            reveal: 3,
            land: false,
        }
    }
}

/// The frame the producer sends: `fog.state` (`2` visible, `1` in
/// `exploredSetForRender`, `0` otherwise) and the `setFog` options. `land`
/// merges every non-`Morze` hex into `explored` (`visibility.ts:241-251`).
fn layers(full: &fixture::FullMap, s: &Setup, land: bool, keys: bool) -> vm::RenderLayersDto {
    let state = full
        .view
        .hexes
        .iter()
        .map(|h| {
            let d = distance((h.coord.q, h.coord.r), s.start);
            if d <= s.visible {
                vm::FogState::Visible
            } else if d <= s.explored || (land && h.teren_bazowy != vm::Terrain::Morze) {
                vm::FogState::Explored
            } else {
                vm::FogState::Unexplored
            }
        })
        .collect();
    let river_reveal_keys = keys.then(|| {
        full.view
            .hexes
            .iter()
            .map(|h| h.coord)
            .filter(|c| distance((c.q, c.r), s.start) <= s.reveal)
            .collect()
    });
    let me = vm::OwnerRef::Player(vm::PlayerId::try_new(1).expect("player"));
    vm::RenderLayersDto {
        contract_version: vm::CONTRACT_VERSION,
        viewer: vm::ViewerDto {
            owner_id: me,
            fog_active: true,
        },
        turn: 1,
        hex_state: full.hex_state.clone(),
        fog: vm::FogViewDto { state },
        owners: Vec::new(),
        cities: Vec::new(),
        units: Vec::new(),
        stacks: vm::StackViewDto {
            visible_ids: Vec::new(),
            badge_by_rep_id: Vec::new(),
            starving_rep_ids: Vec::new(),
            gold_deficit_rep_ids: Vec::new(),
            vitals_by_rep_id: Vec::new(),
        },
        sieges: Vec::new(),
        wonders: Vec::new(),
        territory: vm::TerritoryViewDto {
            by_owner: Vec::new(),
        },
        overlays: vm::OverlaysViewDto {
            culture_range: None,
            religion_range: None,
            trade_routes: Vec::new(),
            okolica: None,
            worker_fields: Vec::new(),
            reachable: Vec::new(),
            build_highlight: vm::BuildHighlightDto {
                kind: vm::BuildHighlightKind::Improvement,
                hexes: Vec::new(),
            },
            selection: None,
            path_route: None,
        },
        battle: None,
        reveal: Some(FogRevealDto {
            reveal_all_land: land,
            river_reveal_keys,
        }),
    }
}

/// The window path of one frame.
fn apply(full: &fixture::FullMap, layers: &vm::RenderLayersDto) -> MapScene {
    let map = MapStatic::from_dto(&full.view).expect("map");
    let frame =
        FrameInputs::from_dto(&map, layers, &MapUiState::WEB_INITIAL, false).expect("frame inputs");
    let mut scene = MapScene::new(&map, &frame, MapDetailQuality::High);
    scene.apply(&frame).expect("apply");
    scene
}

/// Every map hex of `full`.
fn all_hexes(full: &fixture::FullMap) -> Vec<HexCoord> {
    (full.view.hexes.iter())
        .map(|h| HexCoord::new(h.coord.q, h.coord.r))
        .collect()
}

/// `"q,r"` of every drawn terrain instance (prisms, then mountain / hill
/// solids), sorted: the matrices of the web `terrainPickMeshes`.
fn drawn_terrain(scene: &MapScene) -> Vec<String> {
    let pick = scene.terrain_pick_scene(true);
    let zero = zero_matrix();
    let mut out = Vec::new();
    for (mesh, kind) in pick.meshes.iter().zip(&pick.kinds) {
        assert!(
            matches!(kind, TerrainMeshKind::Prism(_)) || mesh.visible,
            "solids at zoom level 0"
        );
        for (m, h) in mesh.matrices.iter().zip(&mesh.hexes) {
            if let (true, Some(h)) = (*m != zero, h) {
                out.push(format!("{},{}", h.q, h.r));
            }
        }
    }
    out.sort();
    out
}

/// `[x, y, z, indices]` per ribbon of the map, `indices` the drawn index array
/// (empty: not drawn).
fn ribbon_data(ribbons: &RiverRibbons, drawn: &[MeshBatch]) -> Vec<serde_json::Value> {
    let full = river_batches(ribbons, &RiverFog::off());
    assert_eq!(full.len(), ribbons.entries.len(), "fog off: all ribbons");
    full.iter()
        .map(|f| {
            let indices: &[u32] = drawn
                .iter()
                .find(|d| d.label == f.label)
                .map_or(&[], |d| &d.indices);
            let c = f.sort_center.expect("ribbon centre");
            serde_json::json!([c[0], c[1], c[2], indices])
        })
        .collect()
}

/// `0xRRGGBB` of an sRGB clear colour in `0..=1`.
fn rgb(c: [f64; 4]) -> u32 {
    c[..3].iter().fold(0, |acc, v| {
        // An 8-bit colour, 0..=255.
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let v = (v * 255.0).round() as u32;
        (acc << 8) | v
    })
}

fn inside(b: [f64; 4]) -> bool {
    b[0] >= 0.0 && b[1] >= 0.0 && b[2] <= f64::from(FRAME_W) && b[3] <= f64::from(FRAME_H)
}

/// The `count` entries of `items` (hex, box) nearest to the camera target.
fn nearest<T>(
    cam: &WebInitialCamera,
    mut items: Vec<((i32, i32), T)>,
    count: usize,
) -> Vec<((i32, i32), T)> {
    let d = |h: (i32, i32)| {
        let (x, z) = axial_to_world(HexCoord::new(h.0, h.1), HEX_R);
        (x - cam.target.0).hypot(z - cam.target.1)
    };
    items.sort_by(|a, b| d(a.0).total_cmp(&d(b.0)).then(a.0.cmp(&b.0)));
    items.truncate(count);
    items
}

/// `ocean@q,r` and `edge_*` ROIs from the fog of the reference frame.
fn hex_rois(
    full: &fixture::FullMap,
    state: &[vm::FogState],
    cam: &WebInitialCamera,
) -> Vec<serde_json::Value> {
    let hexes: Vec<((i32, i32), vm::Terrain, vm::FogState)> = (full.view.hexes.iter())
        .zip(state)
        .map(|(h, s)| ((h.coord.q, h.coord.r), h.teren_bazowy, *s))
        .filter(|(h, _, _)| inside(hex_box(*h, cam)))
        .collect();
    let mut rois = Vec::new();
    let sea = (hexes.iter())
        .filter(|(_, t, s)| *t == vm::Terrain::Morze && *s == vm::FogState::Unexplored)
        .map(|(h, _, _)| (*h, ()))
        .collect();
    let sea = nearest(cam, sea, 3);
    assert_eq!(sea.len(), 3, "unknown sea hexes in the frame");
    for ((q, r), ()) in sea {
        rois.push(roi_json(&format!("ocean@{q},{r}"), hex_box((q, r), cam)));
    }
    for (label, a_state, b_state) in [
        (
            "edge_visible_explored",
            vm::FogState::Visible,
            vm::FogState::Explored,
        ),
        (
            "edge_explored_unknown",
            vm::FogState::Explored,
            vm::FogState::Unexplored,
        ),
    ] {
        let mut pairs = Vec::new();
        for (a, _, sa) in &hexes {
            for (b, _, sb) in &hexes {
                if *sa == a_state && *sb == b_state && distance(*a, *b) == 1 {
                    pairs.push((*a, *b));
                }
            }
        }
        let pair = nearest(cam, pairs, 1);
        let &(a, b) = pair.first().expect("fog edge in the frame");
        let (x, y) = (hex_box(a, cam), hex_box(b, cam));
        rois.push(roi_json(
            label,
            [
                x[0].min(y[0]),
                x[1].min(y[1]),
                x[2].max(y[2]),
                x[3].max(y[3]),
            ],
        ));
    }
    rois
}

/// Renders the scene and writes `rust.png`, `map.json`, `scene.json`.
pub fn run(ctx: &mut GpuContext, scene_name: &str) {
    let s = setup(scene_name);
    let full = fixture::river_map(MAP_W, MAP_H);
    let compact = fixture::compact(&full);
    let (cam, cam_json) = object_camera(MAP_W, MAP_H, &[(8, 10), (8, 15), (4, 14), (12, 12)]);
    let ribbons = session_river_ribbons(&compact.compact).expect("river ribbons");
    let hexes = all_hexes(&full);

    // The frame the web gets (scene.json) and the Rust reference state.
    let truth = layers(&full, &s, s.land, true);
    let reference = apply(&full, &truth);
    let mode = std::env::var("WEB_COMPARE_REVEAL").unwrap_or_default();
    let negative = !mode.is_empty() || std::env::var_os("WEB_COMPARE_NO_RIVERS").is_some();
    let scene = match mode.as_str() {
        "" => apply(&full, &truth),
        "no-ocean" | "no-plane" => {
            assert_eq!(scene_name, LAND, "{mode}: the backdrop of reveal_land");
            report(&format!(
                "WEB COMPARE: negative test, {mode} in the Rust frame"
            ));
            apply(&full, &truth)
        }
        "off" => {
            report("WEB COMPARE: negative test, Rust frame without the reveal");
            apply(&full, &layers(&full, &s, false, s.land))
        }
        other => panic!("unknown WEB_COMPARE_REVEAL {other:?}"),
    };

    let mut rois = hex_rois(&full, &truth.fog.state, &cam);
    // Ribbon ROIs from the full ribbons, also where the fog must hide them.
    let full_ribbons = river_batches(&ribbons, &RiverFog::off());
    let ribbon_rois = river_rois(&ribbons, &full_ribbons, &cam);
    rois.extend(ribbon_rois.as_array().expect("river rois").iter().cloned());

    let mut terrain_batches: Vec<TerrainBatch> = map_scene_terrain_batches(&scene);
    let ocean_hidden = mode == "no-ocean";
    if ocean_hidden || mode == "no-plane" {
        let dropped = if ocean_hidden {
            "backdrop:"
        } else {
            "backdrop:ocean"
        };
        let before = terrain_batches.len();
        terrain_batches.retain(|b| !b.label.starts_with(dropped));
        assert!(terrain_batches.len() < before, "a backdrop to drop");
    }
    let drawn_rivers = map_scene_river_batches(&ribbons, &scene, &hexes, true);

    // The web gets the true state (`reference`); `revealData` describes the
    // frame Rust really draws, so a negative run with the data comparison on
    // fails there too.
    let (truth_fog, _) = reference.last_fog().expect("fog");
    let key = |h: &HexCoord| format!("{},{}", h.q, h.r);
    let mut visible: Vec<String> = truth_fog.visible.iter().map(key).collect();
    let mut explored: Vec<String> = truth_fog.explored.iter().map(key).collect();
    visible.sort();
    explored.sort();
    let mut river_keys: Vec<String> = (reference.last_river_reveal_keys())
        .expect("reveal keys")
        .iter()
        .cloned()
        .collect();
    river_keys.sort();
    check_reference(&full, &s, &reference, &ribbons, &hexes);

    let backdrop = (terrain_batches.iter())
        .filter(|b| b.label.starts_with("backdrop:"))
        .count();
    let mut batches = terrain_batches;
    batches.extend(sky_decor_batches(MAP_W, MAP_H, false));
    let ribbon_indices = if std::env::var_os("WEB_COMPARE_NO_RIVERS").is_none() {
        let data = ribbon_data(&ribbons, &drawn_rivers);
        batches.extend(drawn_rivers);
        data
    } else {
        ribbon_data(&ribbons, &[])
    };
    let (fog, _) = scene.last_fog().expect("fog");
    batches.extend(forest_batches(scene.decor().forests(), Some(fog)));
    batches.extend(desert_batches(scene.decor().desert(), Some(fog)));

    let high = std::env::var("WEB_COMPARE_QUALITY").is_ok_and(|q| q == "high");
    let tier = if high {
        QualityTier::High
    } else {
        QualityTier::Medium
    };
    let effects = FrameEffects::web_roblox(tier, MAP_W, MAP_H);
    let shown = scene.show_ocean_backdrop() && !ocean_hidden;
    let effects = backdrop_scene_fog(&effects, shown);
    let msaa_off = std::env::var("WEB_COMPARE_MSAA").is_ok_and(|v| v == "0");
    let samples = ctx.set_antialias(high && !msaa_off);
    report(&format!(
        "WEB COMPARE quality={tier:?} msaa samples={samples}"
    ));
    let clear = if ocean_hidden {
        fog_hidden_clear_color()
    } else {
        map_scene_background(&scene)
    };
    let draw = || {
        render_batches_with(
            ctx,
            FRAME_W,
            FRAME_H,
            &batches,
            &cam,
            &SceneLights::web_roblox(),
            clear,
            &effects,
        )
        .expect("render")
    };
    let img = draw();
    assert_eq!(img.data, draw().data, "deterministic frame");

    let mut scene_json = serde_json::json!({
        "fog": { "visible": visible, "explored": explored },
        "reveal": { "landReveal": s.land, "riverKeys": river_keys },
        "revealData": {
            "terrain": drawn_terrain(&scene),
            "backdrop": backdrop,
            "background": rgb(clear),
            "sceneFog": effects.fog.is_some(),
            "rivers": ribbon_indices,
        },
        "roi": rois,
        "camera": cam_json,
        "terrainTriangles": terrain_triangles(&full, MapDetailQuality::High),
        "drawOrder": draw_order_json(&batches, &cam, (FRAME_W, FRAME_H)),
    });
    if negative {
        let name = if mode.is_empty() {
            "WEB_COMPARE_NO_RIVERS"
        } else {
            "WEB_COMPARE_REVEAL"
        };
        scene_json["webOnlyAllowed"] = serde_json::json!(name);
        if std::env::var_os("WEB_COMPARE_REVEAL_DATA").is_some() {
            scene_json["revealDataAlways"] = true.into();
        }
    }
    let dir = out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    std::fs::write(dir.join("map.json"), game_map_json(&full)).expect("map.json");
    std::fs::write(dir.join("scene.json"), scene_json.to_string()).expect("scene.json");
    report(&format!(
        "WEB COMPARE: scene {scene_name:?} frame {FRAME_W}x{FRAME_H}, written {}",
        dir.display()
    ));
}

/// The reference frame must hold revealed and unknown hexes at once and show
/// what the pin shows. These assertions do not read the web scene; they run in
/// the Rust step of `run.sh` (`WEB_COMPARE_SCENE=reveal_*`), before the web
/// render. A plain `cargo test` draws the default scene and skips them.
fn check_reference(
    full: &fixture::FullMap,
    s: &Setup,
    scene: &MapScene,
    ribbons: &RiverRibbons,
    hexes: &[HexCoord],
) {
    let (fog, land) = scene.last_fog().expect("frame fog");
    assert_eq!(land, s.land);
    assert_eq!(scene.show_ocean_backdrop(), s.land);
    let backdrop = map_scene_terrain_batches(scene)
        .iter()
        .filter(|b| b.label.starts_with("backdrop:"))
        .count();
    assert_eq!(backdrop, if s.land { 5 } else { 0 }, "ocean + 4 frame bars");
    let unknown = |h: &HexCoord| !fog.explored.contains(h);
    assert!(hexes.iter().any(unknown), "unknown hexes in the scene");
    let terrain = drawn_terrain(scene);
    for h in &full.view.hexes {
        let c = HexCoord::new(h.coord.q, h.coord.r);
        let water = matches!(
            h.teren_bazowy,
            vm::Terrain::Morze | vm::Terrain::PlytkieMorze
        );
        // Unknown hexes are not drawn; under the backdrop neither is water.
        let want = !unknown(&c) && !(s.land && water);
        let got = terrain.contains(&format!("{},{}", c.q, c.r));
        assert_eq!(got, want, "prism of {},{}", c.q, c.r);
    }
    let drawn = ribbon_data(
        ribbons,
        &map_scene_river_batches(ribbons, scene, hexes, true),
    );
    let indices = |r: &serde_json::Value| r[3].as_array().expect("index array").len();
    assert!(drawn.iter().any(|r| indices(r) > 0), "a ribbon is drawn");
    if s.land {
        assert!(drawn.iter().all(|r| indices(r) > 0), "every ribbon whole");
    } else {
        assert!(
            drawn.iter().any(|r| indices(r) == 0),
            "a ribbon stays hidden"
        );
        let keys = scene.last_river_reveal_keys().expect("keys");
        assert!(
            (full.view.rivers.iter().flat_map(|r| &r.hexes)).any(|c| {
                unknown(&HexCoord::new(c.q, c.r)) && keys.contains(&format!("{},{}", c.q, c.r))
            }),
            "a revealed river hex is unknown"
        );
    }
}
