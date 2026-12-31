//! R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230: the objects switched by
//! the hex-count thresholds of the web (`mapRenderStyle.ts:50-54`, pin
//! `07d2fbd72`), compared bit for bit with vectors produced by the web
//! `buildScene` itself (`tests/fixtures/large_maps/README.md`).
//!
//! Every threshold has two maps that differ by exactly one hex (an extra deep
//! sea hex, or the last one removed), so only the hex count can switch the
//! result:
//! - 3000 (`mapDetailQuality: medium`, lite above): 3000 and 3001 hexes;
//! - 8000 (any detail, lite above): 8000 and 8001 hexes;
//! - 32000 (fast river path from it on): 31999 and 32000 hexes.
//!
//! Compared per map: the coast layers (instance count, strip height, digest of
//! the instance matrices), the number of cloud puffs and every river mesh in
//! scene order (`renderOrder`, triangles, digest of positions and indices).
//! The port side is the session pipeline: [`terrain_data`] → [`build_terrain`]
//! and [`river_ribbons_of_view`].
//!
//! `LARGE_MAP_MAPS_DIR=<dir>` writes the maps as web `GameMap` JSON for the
//! generator of the vectors instead of comparing.

#[path = "fixtures/session_map/mod.rs"]
mod fixture;
#[path = "fixtures/large_maps/mod.rs"]
mod large_maps;

use std::fmt::Write as _;
use std::path::PathBuf;

use civ_renderer::models::misc::add_roblox_sky_decor;
use civ_renderer::pick::hex::HEX_R;
use civ_renderer::rivers::land::LandRiverOpts;
use civ_renderer::rivers::{scene_land_river_opts, DEFAULT_RIVER_RENDER_STAGE};
use civ_renderer::session_map::{default_hex_state, rivers::river_ribbons_of_view};
use civ_renderer::terrain::{build_terrain, MapDetailQuality};
use civ_renderer::view::terrain_data;
use civ_view_model as vm;
use serde_json::{json, Value};

const VECTORS: &str = "tests/fixtures/large_maps/vectors.json";

/// One map next to a threshold.
struct Case {
    name: &'static str,
    width: u32,
    height: u32,
    detail: MapDetailQuality,
    /// `1`: one deep sea hex added east of the map; `-1`: the last hex
    /// removed; `0`: the `width × height` rectangle.
    delta: i8,
    hexes: usize,
}

const fn case(
    name: &'static str,
    (width, height): (u32, u32),
    detail: MapDetailQuality,
    delta: i8,
    hexes: usize,
) -> Case {
    Case {
        name,
        width,
        height,
        detail,
        delta,
        hexes,
    }
}

/// Pairs `(below or at, above or at)` of the three thresholds.
const CASES: [Case; 6] = [
    case("medium_3000", (60, 50), MapDetailQuality::Medium, 0, 3000),
    case("medium_3001", (60, 50), MapDetailQuality::Medium, 1, 3001),
    case("high_8000", (100, 80), MapDetailQuality::High, 0, 8000),
    case("high_8001", (100, 80), MapDetailQuality::High, 1, 8001),
    case("high_31999", (200, 160), MapDetailQuality::High, -1, 31_999),
    case("high_32000", (200, 160), MapDetailQuality::High, 0, 32_000),
];

fn case_map(c: &Case) -> fixture::FullMap {
    // Medium side rivers are drawn at the default river stage (2): more than
    // 32 share a land batch, which the fast path widens to 128.
    let mut full = large_maps::large_map(c.width, c.height, [vm::RiverKind::Medium; 2]);
    match c.delta {
        1 => {
            let q = i32::try_from(c.width).unwrap();
            full.view.hexes.push(vm::HexStaticDto {
                coord: vm::HexCoord { q, r: 0 },
                teren_bazowy: vm::Terrain::Morze,
                rzeka_krawedzie: Vec::new(),
            });
            full.hex_state.push(default_hex_state());
        }
        -1 => {
            let gone = full.view.hexes.pop().expect("hexes");
            assert_eq!(gone.teren_bazowy, vm::Terrain::Morze);
            full.hex_state.pop();
        }
        _ => {}
    }
    assert_eq!(full.view.hexes.len(), c.hexes, "{}", c.name);
    full
}

const fn detail_id(d: MapDetailQuality) -> &'static str {
    match d {
        MapDetailQuality::Low => "low",
        MapDetailQuality::Medium => "medium",
        MapDetailQuality::High => "high",
    }
}

/// The web `GameMap` of the map (terrain and rivers only).
fn web_map(full: &fixture::FullMap) -> String {
    let text = |v: Value| v.as_str().expect("string").to_owned();
    let mut hexes = String::new();
    for (i, h) in full.view.hexes.iter().enumerate() {
        let (q, r) = (h.coord.q, h.coord.r);
        let terrain = text(serde_json::to_value(h.teren_bazowy).expect("terrain"));
        let sep = if i > 0 { "," } else { "" };
        write!(
            hexes,
            "{sep}\"{q},{r}\":{{\"coords\":{{\"q\":{q},\"r\":{r}}},\"terenBazowy\":\"{terrain}\",\
             \"nakladka\":{},\"ulepszenie\":{},\"wlasciciel\":null,\
             \"wioska\":{{\"istnieje\":false,\"ludnosc\":0}},\"widocznosc\":{{}},\
             \"rzeka\":{{\"obecna\":false,\"krawedzie\":[]}}}}",
            json!(vm::Nakladka::Brak), // i18n-allow: view-model enum variant
            json!(vm::Ulepszenie::Brak), // i18n-allow: view-model enum variant
        )
        .expect("write");
    }
    let paths: Vec<Value> = full
        .view
        .rivers
        .iter()
        .map(|p| {
            json!(p
                .hexes
                .iter()
                .map(|c| json!({ "q": c.q, "r": c.r }))
                .collect::<Vec<_>>())
        })
        .collect();
    let kinds: Vec<Value> = full
        .view
        .rivers
        .iter()
        .map(|p| json!(p.kind.unwrap_or(vm::RiverKind::Main)))
        .collect();
    format!(
        "{{\"szerokoscQ\":{},\"wysokoscR\":{},\"seed\":{},\"hexes\":{{{hexes}}},\
         \"riverPaths\":{},\"riverPathKinds\":{}}}",
        full.view.width,
        full.view.height,
        full.view.seed,
        Value::from(paths),
        Value::from(kinds)
    )
}

/// FNV-1a 32 over little-endian words (`digest` of `gen_entry.ts`).
fn digest(words: impl Iterator<Item = u32>) -> u32 {
    words.flat_map(u32::to_le_bytes).fold(0x811c_9dc5, |h, b| {
        (h ^ u32::from(b)).wrapping_mul(0x0100_0193)
    })
}

fn floats(values: &[f32]) -> u32 {
    digest(values.iter().map(|v| v.to_bits()))
}

/// The port's objects of one map, in the shape of the web vectors.
fn port_objects(c: &Case) -> Value {
    let full = case_map(c);
    let data = terrain_data(&full.view, &full.hex_state).expect("terrain data");
    let scene = build_terrain(&data.input(c.detail));
    let coast: Vec<Value> = scene
        .coast
        .iter()
        .map(|(kind, layer)| {
            let ys = layer.geometry.positions.iter().skip(1).step_by(3);
            let (lo, hi) = ys.fold((f32::MAX, f32::MIN), |(lo, hi), &y| (lo.min(y), hi.max(y)));
            json!({
                "coast": kind.web_name(),
                "instances": layer.matrices.len(),
                "height": f64::from(hi) - f64::from(lo),
                "matrices": floats(layer.matrices.as_flattened()),
            })
        })
        .collect();
    let clouds = add_roblox_sky_decor(0.0, 0.0, 1.0, scene.roblox_lite)
        .export_gpu(None)
        .meshes
        .len();
    let rivers: Vec<Value> = river_ribbons_of_view(&full.view, DEFAULT_RIVER_RENDER_STAGE)
        .expect("river ribbons")
        .entries
        .iter()
        .map(|e| {
            let indices = e.geometry.indices.as_deref().expect("indexed ribbon");
            json!({
                "renderOrder": e.render_order,
                "triangles": indices.len() / 3,
                "positions": floats(&e.geometry.positions),
                "indices": digest(indices.iter().copied()),
            })
        })
        .collect();
    json!({
        "hexes": c.hexes,
        "detail": detail_id(c.detail),
        "coast": coast,
        "clouds": clouds,
        "rivers": rivers,
    })
}

fn vectors() -> Value {
    let p = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(VECTORS);
    let s = std::fs::read_to_string(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display()));
    serde_json::from_str(&s).expect("vectors.json")
}

#[test]
fn every_threshold_neighbour_matches_the_web_bit_for_bit() {
    if let Some(dir) = std::env::var_os("LARGE_MAP_MAPS_DIR") {
        let dir = PathBuf::from(dir);
        let mut list = Vec::new();
        for c in &CASES {
            let path = dir.join(format!("{}.json", c.name));
            std::fs::write(&path, web_map(&case_map(c))).expect("map json");
            list.push(json!({ "name": c.name, "detail": detail_id(c.detail) }));
        }
        std::fs::write(dir.join("cases.json"), Value::from(list).to_string()).expect("cases");
        return;
    }
    let web = vectors();
    let mut bad = Vec::new();
    for c in &CASES {
        let got = port_objects(c);
        let want = &web["cases"][c.name];
        for key in ["hexes", "detail", "coast", "clouds", "rivers"] {
            if got[key] != want[key] {
                bad.push(format!(
                    "{} {key}: port {} web {}",
                    c.name, got[key], want[key]
                ));
            }
        }
    }
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}

/// Land-ribbon options of `buildScene` against the literals of
/// `scene.ts:2905-2912`. The vectors above cannot see the decimation distance:
/// consecutive ribbon points of a hex path are at least `0.26 R` apart, so no
/// distance used by the web drops a point (`fixtures/large_maps/README.md`).
#[test]
fn land_river_options_are_the_web_ones() {
    let opts = |batch_size, tributary_decimate_dist| LandRiverOpts {
        batch_size,
        tributary_decimate_dist,
    };
    // riverRenderFast && sceneBuildFast (>= 32000 hexes).
    assert_eq!(
        scene_land_river_opts(HEX_R, true, true),
        opts(128, Some(HEX_R * 0.10))
    );
    // riverRenderFast alone (dense landmass below 32000 hexes).
    assert_eq!(
        scene_land_river_opts(HEX_R, true, false),
        opts(128, Some(HEX_R * 0.065))
    );
    // No opts: `RIVER_BATCH_PATHS`, no decimation.
    assert_eq!(scene_land_river_opts(HEX_R, false, false), opts(32, None));
}

/// Counts per coast layer, cloud puffs and river meshes of one web case.
fn summary(v: &Value) -> (Vec<(String, u64, f64)>, u64, usize, u64) {
    let coast = v["coast"]
        .as_array()
        .expect("coast")
        .iter()
        .map(|c| {
            (
                c["coast"].as_str().expect("layer").to_owned(),
                c["instances"].as_u64().expect("instances"),
                c["height"].as_f64().expect("height"),
            )
        })
        .collect();
    let rivers = v["rivers"].as_array().expect("rivers");
    let triangles = rivers
        .iter()
        .map(|r| r["triangles"].as_u64().expect("triangles"))
        .sum();
    (
        coast,
        v["clouds"].as_u64().expect("clouds"),
        rivers.len(),
        triangles,
    )
}

/// The vectors are not vacuous: across every threshold the web really draws
/// other objects, although the two maps differ by one hex only.
#[test]
fn each_threshold_changes_what_the_web_draws() {
    let web = vectors();
    let side = |name: &str| summary(&web["cases"][name]);
    for (below, above) in [("medium_3000", "medium_3001"), ("high_8000", "high_8001")] {
        let (full, lite) = (side(below), side(above));
        println!("{below}: {full:?}\n{above}: {lite:?}");
        let has = |v: &[(String, u64, f64)], n: &str| v.iter().any(|c| c.0 == n);
        for layer in ["waterEdge", "waterTongue"] {
            assert!(has(&full.0, layer), "{below}: {layer}");
            assert!(!has(&lite.0, layer), "{above}: no {layer}");
        }
        for l in &lite.0 {
            let f = full.0.iter().find(|c| c.0 == l.0).expect("layer below");
            assert_eq!(f.1, l.1, "{}: same instances", l.0);
            assert!(l.2 < f.2, "{}: lite strip is thinner", l.0);
        }
        assert_eq!((full.1, lite.1), (36 * 5, 14 * 5), "cloud puffs");
        assert_eq!((full.2, full.3), (lite.2, lite.3), "rivers do not change");
    }
    let (slow, fast) = (side("high_31999"), side("high_32000"));
    println!("high_31999: {slow:?}\nhigh_32000: {fast:?}");
    assert!(fast.2 < slow.2, "fast path batches the river meshes");
    // The land ribbons (render order 55): the two main rivers, then the side
    // rivers in two batches of 32 or one of 128.
    let land = |name: &str| {
        let rivers = web["cases"][name]["rivers"].as_array().expect("rivers");
        rivers.iter().filter(|r| r["renderOrder"] == 55).count()
    };
    assert_eq!((land("high_31999"), land("high_32000")), (4, 3), "batches");
    assert_eq!(fast.3, slow.3, "with the same triangles");
    assert_eq!(fast.0, slow.0, "coast unchanged above 8000 hexes");
}
