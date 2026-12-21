//! P6.M13-A - `mapgen::starts` wzgledem wektorow z URUCHOMIONEGO weba (pin `07d2fbd72`).
//! Temat wlasciciel: R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1 (realizacja R-CLAUDE-MAPGEN-M13-A-20261221).
//! Zakres: `computeStartPositions` (gen-helpers.ts:12681-12771 w pinie; numery :12475-12561 z tabeli P6-25 §6 sa
//! nieaktualne - patrz naglowek `starts.rs`).
//! Wektory: `p6_m13_vectors/web-starts.json` (generator w repo: `gen_m13_vectors.mjs`). Format:
//! `maps[i].rows = [q, r, teren]` (kolejnosc = kolejnosc wstawiania do `hexes`), `cases[]` =
//! `{map, seed, opts|null, rc, out:[[q,r],...]}`; `rc` = liczba wywolan `rand()` (musi sie zgadzac z webem).

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::prims::hex_key;
use civ_engine::domain::mapgen::starts::{
    compute_start_positions, compute_start_positions_counted, StartOpts, StartPosition,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::Value;

const WEB: &str = include_str!("p6_m13_vectors/web-starts.json");

fn terrain_of(s: &str) -> Terrain {
    match s {
        "morze" => Terrain::Sea,
        "plytkie_morze" => Terrain::ShallowSea,
        "laka" => Terrain::Grassland,
        "rownina" => Terrain::Plains,
        "pustynia" => Terrain::Desert,
        "wzgorza" => Terrain::Hills,
        "gory" => Terrain::Mountains,
        "polarny" => Terrain::Polar,
        other => panic!("nieznany teren {other}"),
    }
}

fn build(map: &Value) -> HexRecord {
    let mut rec = HexRecord::new();
    for row in map["rows"].as_array().unwrap() {
        let q = row[0].as_i64().unwrap();
        let r = row[1].as_i64().unwrap();
        rec.insert(
            hex_key(q, r),
            TerrainHex::new(q, r, terrain_of(row[2].as_str().unwrap())),
        );
    }
    rec
}

fn opts_of(v: &Value) -> StartOpts {
    let mut o = StartOpts::default();
    if let Some(m) = v.as_object() {
        o.min_count = m.get("minCount").map(|x| x.as_i64().unwrap());
        o.min_dist = m.get("minDist").map(|x| x.as_i64().unwrap());
        o.abs_min_dist = m.get("absMinDist").map(|x| x.as_i64().unwrap());
    }
    o
}

fn seed_of(v: &Value) -> f64 {
    v.as_f64().unwrap()
}

#[test]
fn starts_match_web_vectors() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(web["pin"], "07d2fbd72");
    let maps: Vec<HexRecord> = web["maps"].as_array().unwrap().iter().map(build).collect();
    let cases = web["cases"].as_array().unwrap();
    assert!(cases.len() >= 300, "za malo przypadkow: {}", cases.len());
    let mut nonempty = 0;
    for (ci, c) in cases.iter().enumerate() {
        let mi = c["map"].as_u64().unwrap() as usize;
        let seed = seed_of(&c["seed"]);
        let opts = opts_of(&c["opts"]);
        let (got, rc) = compute_start_positions_counted(&maps[mi], seed, opts);
        let want: Vec<StartPosition> = c["out"]
            .as_array()
            .unwrap()
            .iter()
            .map(|p| StartPosition {
                q: p[0].as_i64().unwrap(),
                r: p[1].as_i64().unwrap(),
            })
            .collect();
        assert_eq!(
            got, want,
            "przypadek {ci}: mapa {mi}, ziarno {seed}, opcje {opts:?}"
        );
        assert_eq!(
            rc,
            c["rc"].as_u64().unwrap(),
            "przypadek {ci}: liczba rand() (mapa {mi}, ziarno {seed}, opcje {opts:?})"
        );
        // wrapper bez licznika daje ten sam wynik
        assert_eq!(compute_start_positions(&maps[mi], seed, opts), want);
        if !want.is_empty() {
            nonempty += 1;
        }
    }
    assert!(nonempty > 250, "za malo niepustych wynikow: {nonempty}");
}

#[test]
fn invariants_sorted_land_unique_and_deterministic() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    let maps: Vec<HexRecord> = web["maps"].as_array().unwrap().iter().map(build).collect();
    for (mi, rec) in maps.iter().enumerate() {
        let a = compute_start_positions(rec, 1234.0, StartOpts::default());
        let b = compute_start_positions(rec, 1234.0, StartOpts::default());
        assert_eq!(a, b, "mapa {mi}: niedeterministyczne");
        for w in a.windows(2) {
            assert!(
                (w[0].q, w[0].r) < (w[1].q, w[1].r),
                "mapa {mi}: sortowanie/duplikat"
            );
        }
        for p in &a {
            let t = rec.get(&hex_key(p.q, p.r)).unwrap().terrain;
            assert!(
                matches!(
                    t,
                    Terrain::Grassland | Terrain::Plains | Terrain::Hills | Terrain::Desert
                ),
                "mapa {mi}: pozycja {p:?} nie na ladzie"
            );
        }
    }
}

#[test]
fn defaults_and_edge_cases() {
    // pusta mapa i mapa bez ladu -> [] i zero wywolan rand()
    let empty = HexRecord::new();
    assert_eq!(
        compute_start_positions_counted(&empty, 7.0, StartOpts::default()),
        (vec![], 0)
    );
    let mut water = HexRecord::new();
    water.insert(hex_key(0, 0), TerrainHex::new(0, 0, Terrain::Sea));
    water.insert(hex_key(1, 0), TerrainHex::new(1, 0, Terrain::Mountains));
    assert_eq!(
        compute_start_positions_counted(&water, 7.0, StartOpts::default()),
        (vec![], 0)
    );
    // jeden heks ladowy: zwraca go (dolaczanie reszty), tasowanie bez wywolan rand()
    let mut one = HexRecord::new();
    one.insert(hex_key(3, -2), TerrainHex::new(3, -2, Terrain::Plains));
    assert_eq!(
        compute_start_positions_counted(&one, 7.0, StartOpts::default()),
        (vec![StartPosition { q: 3, r: -2 }], 0)
    );
}
