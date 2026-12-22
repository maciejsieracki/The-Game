//! P6.M18-B: full `generate` (generator.ts:150-742 @07d2fbd72) vs the RUNNING web generator.
//! Vectors: `tests/p6_m18_b_vectors/web-m18-b.json` (4 world types x 2 seeds, 76x52) and
//! `web-m18-b-big.json` (continents, 168x120) from `gen_m18_b_vectors.mjs`; default `genOpts`,
//! default river switch (enabled, phase `main+medium`).

use std::time::Instant;

use civ_engine::domain::map_generator::{Terrain, WorldType};
use civ_engine::domain::mapgen::generate::{generate, GeneratedWorld};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::Value;

const VECTORS: &str = include_str!("p6_m18_b_vectors/web-m18-b.json");
const VECTORS_BIG: &str = include_str!("p6_m18_b_vectors/web-m18-b-big.json");

fn terrain_code(t: Terrain) -> char {
    match t {
        Terrain::Sea => 'S',
        Terrain::ShallowSea => 's',
        Terrain::Grassland => 'L',
        Terrain::Plains => 'R',
        Terrain::Desert => 'P',
        Terrain::Hills => 'W',
        Terrain::Mountains => 'G',
        Terrain::Polar => 'X',
    }
}

fn overlay_code(o: Nakladka) -> char {
    match o {
        Nakladka::Brak => '.',
        Nakladka::Las => 'F',
        Nakladka::ZlozeGliny => 'c',
        Nakladka::ZlozeRudy => 'o',
        Nakladka::ZlozeKonia => 'h',
        Nakladka::ZlozeOwiec => 'w',
        Nakladka::ZlozeBydla => 'b',
        Nakladka::ZlozeLamy => 'l',
    }
}

fn kind_str(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

fn world_type(s: &str) -> WorldType {
    match s {
        "kontynenty" => WorldType::Continents,
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        other => panic!("unknown world type {other}"),
    }
}

fn first_diff(a: &str, b: &str, width: usize) -> String {
    match a.chars().zip(b.chars()).position(|(x, y)| x != y) {
        Some(i) => format!("first diff at q={},r={}", i % width, i / width),
        None => format!("lengths {} vs {}", a.len(), b.len()),
    }
}

fn js_num(v: f64) -> String {
    if v.fract() == 0.0 && v.abs() < 1e15 {
        format!("{}", v as i64)
    } else {
        format!("{v}")
    }
}

fn strs(v: &Value) -> Vec<String> {
    v.as_array()
        .expect("array")
        .iter()
        .map(|x| x.as_str().expect("string").to_string())
        .collect()
}

fn assert_string(label: &str, ours: &str, web: &str, width: usize) {
    assert!(
        ours == web,
        "{label} differs, {}",
        first_diff(ours, web, width)
    );
}

fn check(c: &Value, world: &GeneratedWorld) {
    let typ = c["typ"].as_str().unwrap();
    let seed = c["seed"].as_u64().unwrap();
    let width = world.width as usize;
    let tag = format!("{typ}/{seed}");
    let keys: Vec<&String> = world.hexes.keys().collect();
    assert_eq!(
        keys.len() as u64,
        c["count"].as_u64().unwrap(),
        "{tag}: count"
    );
    assert_eq!(keys[0], c["keysFirst"].as_str().unwrap());
    assert_eq!(keys[keys.len() - 1], c["keysLast"].as_str().unwrap());

    let terrain: String = world
        .hexes
        .iter()
        .map(|(_, h)| terrain_code(h.terrain))
        .collect();
    let overlay: String = world
        .hexes
        .iter()
        .map(|(_, h)| overlay_code(h.overlay))
        .collect();
    let river: String = world
        .hexes
        .iter()
        .map(|(_, h)| if h.river_present { '1' } else { '0' })
        .collect();
    assert_string(
        &format!("{tag}: terrain"),
        &terrain,
        c["terrain"].as_str().unwrap(),
        width,
    );
    assert_string(
        &format!("{tag}: overlay"),
        &overlay,
        c["overlay"].as_str().unwrap(),
        width,
    );
    assert_string(
        &format!("{tag}: river flags"),
        &river,
        c["river"].as_str().unwrap(),
        width,
    );

    let edges: Vec<String> = world
        .hexes
        .iter()
        .enumerate()
        .filter(|(_, (_, h))| h.river_present && !h.river_edges.is_empty())
        .map(|(i, (_, h))| {
            let e: Vec<String> = h.river_edges.iter().map(|x| x.to_string()).collect();
            format!("{i}:{}", e.join(","))
        })
        .collect();
    assert_eq!(edges, strs(&c["edges"]), "{tag}: river edges");

    let deposits: Vec<String> = world
        .hexes
        .iter()
        .enumerate()
        .filter_map(|(i, (k, _))| {
            let d = world.deposits.get(k)?;
            if d.zloze.is_none() && d.zloze_min_era.is_none() {
                return None;
            }
            Some(format!(
                "{i}:{}:{}",
                d.zloze.as_deref().unwrap_or(""),
                d.zloze_min_era.map(js_num).unwrap_or_default()
            ))
        })
        .collect();
    assert_eq!(deposits, strs(&c["deposits"]), "{tag}: deposits");

    let paths: Vec<String> = world
        .river_paths
        .iter()
        .map(|p| {
            p.iter()
                .map(|x| format!("{},{}", x.q, x.r))
                .collect::<Vec<_>>()
                .join(";")
        })
        .collect();
    assert_eq!(paths, strs(&c["paths"]), "{tag}: riverPaths");
    let kinds: Vec<String> = world
        .river_path_kinds
        .iter()
        .map(|&k| kind_str(k).to_string())
        .collect();
    assert_eq!(kinds, strs(&c["kinds"]), "{tag}: riverPathKinds");

    let starts: Vec<String> = world
        .start_positions
        .iter()
        .map(|p| format!("{},{}", p.q, p.r))
        .collect();
    assert_eq!(starts, strs(&c["starts"]), "{tag}: startPositions");

    // Web lists `wioska` hexes in Object.keys order.
    let village_set: std::collections::HashSet<String> = world
        .villages
        .iter()
        .map(|v| format!("{},{}", v.q, v.r))
        .collect();
    let villages: Vec<String> = world
        .hexes
        .keys()
        .filter(|k| village_set.contains(k.as_str()))
        .cloned()
        .collect();
    assert_eq!(villages, strs(&c["villages"]), "{tag}: villages");

    assert_eq!(
        world.rand_calls,
        c["randCalls"].as_u64().unwrap(),
        "{tag}: rand() call count"
    );
}

fn run_case(c: &Value) {
    let typ = c["typ"].as_str().unwrap();
    let seed = c["seed"].as_u64().unwrap() as u32;
    let width = c["width"].as_u64().unwrap() as u32;
    let height = c["height"].as_u64().unwrap() as u32;
    let t0 = Instant::now();
    let world = generate(width, height, seed, world_type(typ), None);
    eprintln!(
        "p6_m18_b {typ} seed={seed} {width}x{height}: {} ms (web {} ms), rand={}, paths={}",
        t0.elapsed().as_millis(),
        c["webMs"],
        world.rand_calls,
        world.river_paths.len()
    );
    check(c, &world);
}

fn cases(src: &str) -> Vec<Value> {
    let v: Value = serde_json::from_str(src).expect("vectors json");
    assert_eq!(v["pin"], "07d2fbd72");
    v["cases"].as_array().expect("cases").clone()
}

fn run_typ(typ: &str) {
    let all = cases(VECTORS);
    let sel: Vec<&Value> = all.iter().filter(|c| c["typ"] == typ).collect();
    assert_eq!(sel.len(), 2, "{typ}: two seeds expected");
    for c in sel {
        run_case(c);
    }
}

#[test]
fn p6_m18_b_continents_matches_web() {
    run_typ("kontynenty");
}

#[test]
fn p6_m18_b_pangea_matches_web() {
    run_typ("pangea");
}

#[test]
fn p6_m18_b_islands_matches_web() {
    run_typ("wyspy");
}

#[test]
fn p6_m18_b_earth_matches_web() {
    run_typ("ziemia");
}

#[test]
fn p6_m18_b_continents_168x120_matches_web() {
    let all = cases(VECTORS_BIG);
    assert_eq!(all.len(), 1);
    run_case(&all[0]);
}
