//! R-CLAUDE-MAPGEN-M08-C-20261221 - `mapgen::coverage` against vectors from the RUNNING web (pin `07d2fbd72`).
//! Scope: gen-helpers.ts :12479-:12680 (`ensureDepositGridCoverage`, `forestGridCoverageRatio`,
//! `ensureForestGridCoverage`, `stripDepositsFromWater`, `relocateForestHorses`, `countDepositsOnWater`).
//! Vectors: `p6_m08_c_vectors/web-coverage-c.json` (generator in the repo: `gen_m08_c_vectors.mjs`).
//! Format: `maps[i].rows` = `[q, r, terrain, overlay, zloze|null, zlozeMinEra|null, river 0/1]`; `cases[]` with `fn`;
//! `diff` = list of `[row_index, terrain, overlay, zloze, minEra]` changes against the input; `rc` = number of
//! `rand()` calls (must match the web); floats as strings (bitwise compare).

use std::cell::Cell;
use std::collections::HashMap;
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::coverage::{
    count_deposits_on_water, ensure_deposit_grid_coverage, ensure_forest_grid_coverage,
    forest_grid_coverage_ratio, relocate_forest_horses, strip_deposits_from_water,
};
use civ_engine::domain::mapgen::deposits::DepositMeta;
use civ_engine::domain::mapgen::params::DensityTier;
use civ_engine::domain::mapgen::prims::{hex_key, is_water_terrain_local};
use civ_engine::domain::mapgen::relief::{fair_play_resource_cell_size, forest_coverage_cell_size};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, Nakladka, TerrainHex, TerrainScratch};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m08_c_vectors/web-coverage-c.json");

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
        other => panic!("unknown terrain {other}"),
    }
}

fn terrain_key(t: Terrain) -> &'static str {
    match t {
        Terrain::Sea => "morze",
        Terrain::ShallowSea => "plytkie_morze",
        Terrain::Grassland => "laka",
        Terrain::Plains => "rownina",
        Terrain::Desert => "pustynia",
        Terrain::Hills => "wzgorza",
        Terrain::Mountains => "gory",
        Terrain::Polar => "polarny",
    }
}

struct Scene {
    keys: Vec<String>,
    rec: HexRecord,
    meta: DepositMeta,
}

fn build_scene(map: &Value) -> Scene {
    let mut rec = HexRecord::new();
    let mut meta = DepositMeta::new();
    let mut keys = Vec::new();
    for row in map["rows"].as_array().unwrap() {
        let q = row[0].as_i64().unwrap();
        let r = row[1].as_i64().unwrap();
        let key = hex_key(q, r);
        let mut h = TerrainHex::new(q, r, terrain_of(row[2].as_str().unwrap()));
        h.overlay = Nakladka::from_key(row[3].as_str().unwrap()).expect("overlay");
        h.river_present = row[6].as_i64().unwrap() != 0;
        if h.river_present {
            h.river_edges = vec![0];
        }
        if let Some(z) = row[4].as_str() {
            meta.set_zloze(&key, z);
            h.has_deposit = !z.is_empty();
        }
        if let Some(me) = row[5].as_f64() {
            meta.set_min_era(&key, me);
        }
        rec.insert(key.clone(), h);
        keys.push(key);
    }
    Scene { keys, rec, meta }
}

fn snap_row(sc: &Scene, key: &str) -> Value {
    let h = sc.rec.get(key).unwrap();
    assert_eq!(
        h.has_deposit,
        sc.meta.has_zloze(key),
        "has_deposit invariant @ {key}"
    );
    json!([
        terrain_key(h.terrain),
        h.overlay.key(),
        sc.meta.zloze(key),
        sc.meta.min_era(key).map(|v| v.to_string()),
    ])
}

fn snapshot(sc: &Scene) -> Vec<Value> {
    sc.keys.iter().map(|k| snap_row(sc, k)).collect()
}

fn diff(before: &[Value], after: &[Value]) -> Value {
    let mut out = Vec::new();
    for (i, (b, a)) in before.iter().zip(after.iter()).enumerate() {
        if b != a {
            let mut row = vec![json!(i)];
            row.extend(a.as_array().unwrap().iter().cloned());
            out.push(Value::Array(row));
        }
    }
    Value::Array(out)
}

/// mulberry32 with a call counter (seed already `>>> 0` in the vectors).
fn counted(seed: f64) -> (impl FnMut() -> f64, Rc<Cell<u64>>) {
    let n = Rc::new(Cell::new(0_u64));
    let n2 = Rc::clone(&n);
    let mut st = (seed as u64 % 4_294_967_296) as u32;
    (
        move || {
            n2.set(n2.get() + 1);
            st = st.wrapping_add(0x6d2b_79f5);
            let mut t = st;
            t = (t ^ (t >> 15)).wrapping_mul(t | 1);
            t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
            f64::from(t ^ (t >> 14)) / 4_294_967_296.0
        },
        n,
    )
}

fn non_water_keys(sc: &Scene) -> Vec<String> {
    sc.keys
        .iter()
        .filter(|k| !is_water_terrain_local(sc.rec.get(k).unwrap().terrain))
        .cloned()
        .collect()
}

fn tier_of(v: &Value) -> DensityTier {
    DensityTier::from_key(v.as_str().unwrap()).expect("tier")
}

/// Same selection of the mass as the generator (`massOf` modes).
fn mass_for(sc: &Scene, mode: &str) -> Vec<String> {
    let land = non_water_keys(sc);
    match mode {
        "dups" => {
            let mut m = land.clone();
            m.extend(land.iter().take(30).cloned());
            let tail = land.len().saturating_sub(12);
            m.extend(land[tail..].iter().cloned());
            m
        }
        "dupsAll" => {
            let mut m = land.clone();
            m.extend(land);
            m
        }
        "empty" => Vec::new(),
        "half" => land
            .iter()
            .enumerate()
            .filter(|(i, _)| i % 2 == 0)
            .map(|(_, k)| k.clone())
            .collect(),
        _ => land,
    }
}

#[test]
fn coverage_matches_web_vectors() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(web["pin"], "07d2fbd72");
    let maps = web["maps"].as_array().unwrap();
    let cases = web["cases"].as_array().unwrap();
    let mut tally = std::collections::BTreeMap::<String, usize>::new();
    let mut nonzero_deposit = 0_usize;
    let mut nonzero_forest = 0_usize;
    let mut stuck_horses = 0_usize;

    for (n, c) in cases.iter().enumerate() {
        let f = c["fn"].as_str().unwrap();
        *tally.entry(f.to_string()).or_default() += 1;
        let ctx = format!("case #{n} fn={f} map={}", c["map"]);
        let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
        let before = snapshot(&sc);
        match f {
            "ensureDeposit" => {
                let (mut rand, rc) = counted(c["seed"].as_f64().unwrap());
                let fixed = ensure_deposit_grid_coverage(
                    &mut sc.rec,
                    &mut sc.meta,
                    tier_of(&c["tier"]),
                    &mut rand,
                )
                .expect("fair-play ids have rules");
                assert_eq!(Some(fixed), c["fixed"].as_i64(), "{ctx} fixed");
                assert_eq!(rc.get(), c["rc"].as_u64().unwrap(), "{ctx} rc");
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
                assert_eq!(
                    count_deposits_on_water(&sc.rec, &sc.meta),
                    c["waterJunk"].as_i64().unwrap(),
                    "{ctx} water"
                );
                if fixed > 0 {
                    nonzero_deposit += 1;
                }
            }
            "forestRatio" => {
                let mass: Vec<String> = match c["massKeys"].as_array() {
                    Some(a) => a.iter().map(|x| x.as_str().unwrap().to_string()).collect(),
                    None => mass_for(&sc, c["massOf"].as_str().unwrap()),
                };
                let got = forest_grid_coverage_ratio(&mass, &sc.rec, c["cellSize"].as_f64());
                let want: f64 = c["ratio"].as_str().unwrap().parse().unwrap();
                assert_eq!(got.to_bits(), want.to_bits(), "{ctx} mode={}", c["mode"]);
            }
            "ensureForest" => {
                let mut scratch: HashMap<String, TerrainScratch> = HashMap::new();
                for p in c["scratch"].as_array().unwrap() {
                    scratch.insert(
                        p[0].as_str().unwrap().to_string(),
                        TerrainScratch {
                            elev_continental: 0.0,
                            land_mask: 0.0,
                            mtn_noise: 0.0,
                            for_noise: p[1].as_f64().unwrap(),
                            des_noise: 0.0,
                        },
                    );
                }
                let tier = tier_of(&c["tier"]);
                let (mut rand, rc) = counted(c["seed"].as_f64().unwrap());
                let fixed = ensure_forest_grid_coverage(&mut sc.rec, &scratch, tier, &mut rand);
                assert_eq!(Some(fixed), c["fixed"].as_i64(), "{ctx} fixed");
                assert_eq!(rc.get(), c["rc"].as_u64().unwrap(), "{ctx} rc");
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
                let ratio = forest_grid_coverage_ratio(
                    &non_water_keys(&sc),
                    &sc.rec,
                    Some(forest_coverage_cell_size(tier)),
                );
                let want: f64 = c["ratioAfter"].as_str().unwrap().parse().unwrap();
                assert_eq!(ratio.to_bits(), want.to_bits(), "{ctx} ratioAfter");
                if fixed > 0 {
                    nonzero_forest += 1;
                }
            }
            "strip" => {
                assert_eq!(
                    count_deposits_on_water(&sc.rec, &sc.meta),
                    c["countBefore"].as_i64().unwrap(),
                    "{ctx} countBefore"
                );
                let removed = strip_deposits_from_water(&mut sc.rec, &mut sc.meta);
                assert_eq!(Some(removed), c["n"].as_i64(), "{ctx} n");
                assert_eq!(
                    count_deposits_on_water(&sc.rec, &sc.meta),
                    c["countAfter"].as_i64().unwrap(),
                    "{ctx} countAfter"
                );
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
            }
            "horses" => {
                let moved = relocate_forest_horses(&mut sc.rec, &mut sc.meta);
                assert_eq!(Some(moved), c["moved"].as_i64(), "{ctx} moved");
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
                let moved2 = relocate_forest_horses(&mut sc.rec, &mut sc.meta);
                assert_eq!(Some(moved2), c["moved2"].as_i64(), "{ctx} moved2");
                if c["moved"].as_i64() == Some(0) && !c["diff"].as_array().unwrap().is_empty() {
                    stuck_horses += 1;
                }
            }
            other => panic!("unknown fn {other}"),
        }
    }
    for f in [
        "ensureDeposit",
        "forestRatio",
        "ensureForest",
        "strip",
        "horses",
    ] {
        assert!(tally.get(f).copied().unwrap_or(0) > 0, "no cases for {f}");
    }
    // The vectors must actually exercise the functions (not only no-op paths).
    assert!(
        nonzero_deposit > 20,
        "too few non-trivial ensureDeposit cases"
    );
    assert!(
        nonzero_forest > 20,
        "too few non-trivial ensureForest cases"
    );
    let _ = stuck_horses;
}

#[test]
fn constants_match_web() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    let tiers = [DensityTier::Low, DensityTier::Medium, DensityTier::High];
    for (i, t) in tiers.iter().enumerate() {
        assert_eq!(
            fair_play_resource_cell_size(*t),
            web["consts"]["fairPlayCell"][i].as_f64().unwrap()
        );
        assert_eq!(
            forest_coverage_cell_size(*t),
            web["consts"]["forestCell"][i].as_f64().unwrap()
        );
    }
}

// ---- hand-built scenes (semantics straight from the web text) -------------------------------------------

fn flat(w: i64, h: i64, terrain: Terrain) -> Scene {
    let mut rec = HexRecord::new();
    let mut keys = Vec::new();
    for r in 0..h {
        for q in 0..w {
            let key = hex_key(q, r);
            rec.insert(key.clone(), TerrainHex::new(q, r, terrain));
            keys.push(key);
        }
    }
    Scene {
        keys,
        rec,
        meta: DepositMeta::new(),
    }
}

#[test]
fn horse_stays_when_no_free_plains_and_tie_goes_to_first_key() {
    // A forest horse on Grassland, no Plains anywhere: the horse stays (and the zloze is kept).
    let mut sc = flat(4, 1, Terrain::Grassland);
    sc.rec.get_mut("1,0").unwrap().overlay = Nakladka::Las;
    sc.meta.set_zloze("1,0", "konie");
    sc.rec.get_mut("1,0").unwrap().has_deposit = true;
    assert_eq!(relocate_forest_horses(&mut sc.rec, &mut sc.meta), 0);
    assert_eq!(sc.meta.zloze("1,0"), Some("konie"));
    assert_eq!(sc.rec.get("1,0").unwrap().overlay, Nakladka::Las);

    // Two equally distant free Plains hexes (0,0) and (2,0) from the horse at (1,0): numeric key order wins.
    let mut sc = flat(3, 1, Terrain::Plains);
    sc.rec.get_mut("1,0").unwrap().overlay = Nakladka::Las;
    sc.rec.get_mut("1,0").unwrap().has_deposit = true;
    sc.meta.set_zloze("1,0", "konie");
    assert_eq!(relocate_forest_horses(&mut sc.rec, &mut sc.meta), 1);
    assert_eq!(sc.rec.get("0,0").unwrap().overlay, Nakladka::ZlozeKonia);
    assert_eq!(sc.rec.get("2,0").unwrap().overlay, Nakladka::Brak);
    assert!(!sc.rec.get("1,0").unwrap().has_deposit);
    assert_eq!(sc.rec.get("1,0").unwrap().overlay, Nakladka::Las);
}

#[test]
fn strip_clears_water_only_and_counts_had() {
    let mut sc = flat(3, 1, Terrain::Sea);
    sc.rec.get_mut("0,0").unwrap().overlay = Nakladka::ZlozeGliny;
    sc.rec.get_mut("1,0").unwrap().has_deposit = true;
    sc.meta.set_zloze("1,0", "sol");
    sc.rec.get_mut("2,0").unwrap().terrain = Terrain::Plains;
    sc.rec.get_mut("2,0").unwrap().overlay = Nakladka::Las;
    assert_eq!(count_deposits_on_water(&sc.rec, &sc.meta), 2);
    assert_eq!(strip_deposits_from_water(&mut sc.rec, &mut sc.meta), 2);
    assert_eq!(count_deposits_on_water(&sc.rec, &sc.meta), 0);
    assert_eq!(sc.rec.get("2,0").unwrap().overlay, Nakladka::Las);
    assert_eq!(strip_deposits_from_water(&mut sc.rec, &mut sc.meta), 0);
}
