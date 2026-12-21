//! P6.M18-A: `generate_until_coast` (generator.ts:150-477 @07d2fbd72) vs the RUNNING web generator.
//! Vectors: `tests/p6_m18_a_vectors/web-m18-a.json` from `gen_m18_a_vectors.mjs` (stop hook at
//! generator.ts:478); 4 world types x 2 seeds, 76x52, default `genOpts`.

use std::time::Instant;

use civ_engine::domain::map_generator::{Terrain, WorldType};
use civ_engine::domain::mapgen::generate::{
    generate_until_coast, generated_map_to_hex_record, hex_record_to_generated_map,
};
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::Value;

const VECTORS: &str = include_str!("p6_m18_a_vectors/web-m18-a.json");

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

fn cases() -> Vec<Value> {
    let v: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(v["pin"], "07d2fbd72");
    v["cases"].as_array().expect("cases").clone()
}

fn run_case(c: &Value) {
    let typ = c["typ"].as_str().unwrap();
    let seed = c["seed"].as_u64().unwrap() as u32;
    let width = c["width"].as_u64().unwrap() as u32;
    let height = c["height"].as_u64().unwrap() as u32;
    let t0 = Instant::now();
    let st = generate_until_coast(width, height, seed, world_type(typ), None);
    let ms = t0.elapsed().as_millis();
    eprintln!(
        "p6_m18_a {typ} seed={seed} {width}x{height}: {ms} ms, rand={}",
        st.rng.calls()
    );

    let keys: Vec<&String> = st.hexes.keys().collect();
    assert_eq!(
        keys.len() as u64,
        c["count"].as_u64().unwrap(),
        "{typ}/{seed}: count"
    );
    assert_eq!(keys[0], c["keysFirst"].as_str().unwrap());
    assert_eq!(keys[keys.len() - 1], c["keysLast"].as_str().unwrap());
    let terrain: String = st
        .hexes
        .iter()
        .map(|(_, h)| terrain_code(h.terrain))
        .collect();
    let overlay: String = st
        .hexes
        .iter()
        .map(|(_, h)| overlay_code(h.overlay))
        .collect();
    let web_t = c["terrain"].as_str().unwrap();
    let web_o = c["overlay"].as_str().unwrap();
    assert!(
        terrain == web_t,
        "{typ}/{seed}: terrain differs, {}",
        first_diff(&terrain, web_t, width as usize)
    );
    assert!(
        overlay == web_o,
        "{typ}/{seed}: overlay differs, {}",
        first_diff(&overlay, web_o, width as usize)
    );
    assert_eq!(
        st.rng.calls(),
        c["randCalls"].as_u64().unwrap(),
        "{typ}/{seed}: rand() call count"
    );

    // Adapter round trip keeps terrain, overlay `las` and order.
    let gm = hex_record_to_generated_map(&st.hexes, width, height, seed, world_type(typ));
    let back = generated_map_to_hex_record(&gm);
    let back_t: String = back.iter().map(|(_, h)| terrain_code(h.terrain)).collect();
    assert_eq!(back_t, terrain, "{typ}/{seed}: adapter round trip");
}

fn run_typ(typ: &str) {
    let all = cases();
    let sel: Vec<&Value> = all.iter().filter(|c| c["typ"] == typ).collect();
    assert_eq!(sel.len(), 2, "{typ}: two seeds expected");
    for c in sel {
        run_case(c);
    }
}

#[test]
fn p6_m18_a_continents_matches_web() {
    run_typ("kontynenty");
}

#[test]
fn p6_m18_a_pangea_matches_web() {
    run_typ("pangea");
}

#[test]
fn p6_m18_a_islands_matches_web() {
    run_typ("wyspy");
}

#[test]
fn p6_m18_a_earth_matches_web() {
    run_typ("ziemia");
}
