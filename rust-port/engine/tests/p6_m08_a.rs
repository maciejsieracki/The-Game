//! P6.M08-A - `mapgen::deposits` wzgledem wektorow z URUCHOMIONEGO weba (pin `07d2fbd72`).
//! Temat wlasciciel: R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 (realizacja R-CLAUDE-MAPGEN-M08-A-20261221).
//! Zakres: gen-helpers.ts :12080-:12474 (zloza, wymuszanie w komorce, wskaznik pokrycia).
//! Wektory: `p6_m08_vectors/web-deposits-a.json` (generator w repo: `gen_m08_vectors.mjs`; 3 ziarna, mapy 9x9-kafli
//! "small", prostokaty 30x22 / 26x20 (w tym o losowej kolejnosci wstawiania) i 168x120). Format: `maps[i].rows`
//! = `[q, r, teren, nakladka, zloze|null, zlozeMinEra|null, rzeka 0/1]`; `cases[]` z polem `fn`;
//! `diff` = lista `[indeks_wiersza, teren, nakladka, zloze, minEra]` zmian wzgledem stanu wejsciowego.
//! `rc` = liczba wywolan `rand()` (musi sie zgadzac z webem). Floaty jako napisy (porownanie bitowe).

use std::cell::Cell;
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::deposits::{
    apply_deposit_to_hex, cell_carries_deposit_type, cell_has_forest, deposit_grid_coverage_ratio,
    deposit_rule_by_id, deposit_rules, force_deposit_in_cell, hex_can_accept_deposit,
    hex_carries_deposit_type, nakladka_blocks_deposit_spawn, pick_deposit_bootstrap_hex,
    pick_deposit_force_hex, place_deposits_counted, prepare_terrain_for_deposit, DepositId,
    DepositMeta, DepositRule, FAIR_PLAY_DEPOSIT_IDS,
};
use civ_engine::domain::mapgen::landsea::{is_coastal_land_hex, is_water_terrain_local};
use civ_engine::domain::mapgen::prims::hex_key;
use civ_engine::domain::mapgen::relief::land_hexes_by_coverage_cell;
use civ_engine::domain::mapgen::terrain_class::{HexRecord, Nakladka, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m08_vectors/web-deposits-a.json");

const DEP_IDS: [&str; 10] = [
    "miedz", "zelazo", "glina", "konie", "wegiel", "owce", "bydlo", "sol", "zloto", "cyna",
];

fn id_of(s: &str) -> DepositId {
    match s {
        "miedz" => DepositId::Miedz,
        "zelazo" => DepositId::Zelazo,
        "glina" => DepositId::Glina,
        "konie" => DepositId::Konie,
        "wegiel" => DepositId::Wegiel,
        "owce" => DepositId::Owce,
        "bydlo" => DepositId::Bydlo,
        "sol" => DepositId::Sol,
        "zloto" => DepositId::Zloto,
        "cyna" => DepositId::Cyna,
        other => panic!("nieznane id zloza {other}"),
    }
}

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
        h.overlay = Nakladka::from_key(row[3].as_str().unwrap()).expect("nakladka");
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
    // inwariant: has_deposit <=> truthy zloze
    assert_eq!(
        h.has_deposit,
        sc.meta.has_zloze(key),
        "inwariant has_deposit @ {key}"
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

fn cell_of(v: &Value) -> Vec<(i64, i64)> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|p| (p[0].as_i64().unwrap(), p[1].as_i64().unwrap()))
        .collect()
}

/// mulberry32 z licznikiem wywolan (seed w tescie `>>> 0`).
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

fn synth_rule(id: &str) -> DepositRule {
    let id = id_of(id);
    match deposit_rule_by_id(id) {
        Ok(r) => *r,
        Err(_) => DepositRule {
            id,
            nakladka: None,
            allowed_on: |_| true,
            requires_coastal_land: false,
            rarity: 0.0,
        },
    }
}

fn bit(b: bool) -> char {
    if b {
        '1'
    } else {
        '0'
    }
}

fn counts_json(c: &[(&'static str, i64)]) -> Value {
    Value::Array(c.iter().map(|(k, v)| json!([k, v])).collect())
}

fn non_water_keys(sc: &Scene) -> Vec<String> {
    sc.keys
        .iter()
        .filter(|k| !is_water_terrain_local(sc.rec.get(k).unwrap().terrain))
        .cloned()
        .collect()
}

#[test]
fn deposits_match_web_vectors() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(web["pin"], "07d2fbd72");
    let maps = web["maps"].as_array().unwrap();
    let cases = web["cases"].as_array().unwrap();
    let mut tally = std::collections::BTreeMap::<String, usize>::new();

    for (n, c) in cases.iter().enumerate() {
        let f = c["fn"].as_str().unwrap();
        *tally.entry(f.to_string()).or_default() += 1;
        let ctx = format!("case #{n} fn={f} map={}", c["map"]);
        match f {
            "placeDeposits" => {
                let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                let before = snapshot(&sc);
                let seed = c["seed"].as_f64().unwrap();
                let rm = c["rm"].as_f64().unwrap();
                let bm = c["bm"].as_f64().unwrap();
                let rules: Vec<DepositRule> = match c["rules"].as_array() {
                    None => deposit_rules().to_vec(),
                    Some(ov) => ov
                        .iter()
                        .map(|p| {
                            let mut r = *deposit_rule_by_id(id_of(p[0].as_str().unwrap())).unwrap();
                            r.rarity = p[1].as_f64().unwrap();
                            r
                        })
                        .collect(),
                };
                let (counts, rc) =
                    place_deposits_counted(&mut sc.rec, &mut sc.meta, seed, &rules, rm, bm);
                assert_eq!(counts_json(&counts), c["counts"], "{ctx} counts");
                assert_eq!(rc, c["rc"].as_u64().unwrap(), "{ctx} rc");
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
            }
            "predicates" => {
                let sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                let rule_ids: Vec<&str> = c["ruleIds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|x| x.as_str().unwrap())
                    .collect();
                for (i, id) in rule_ids.iter().enumerate() {
                    let rule = deposit_rule_by_id(id_of(id)).unwrap();
                    let allowed: String = sc
                        .keys
                        .iter()
                        .map(|k| bit((rule.allowed_on)(sc.rec.get(k).unwrap())))
                        .collect();
                    assert_eq!(
                        allowed,
                        c["allowed"][i].as_str().unwrap(),
                        "{ctx} allowed {id}"
                    );
                    let acc: String = sc
                        .keys
                        .iter()
                        .map(|k| {
                            bit(hex_can_accept_deposit(
                                sc.rec.get(k).unwrap(),
                                &sc.meta,
                                k,
                                rule,
                            ))
                        })
                        .collect();
                    assert_eq!(
                        acc,
                        c["canAccept"][i].as_str().unwrap(),
                        "{ctx} canAccept {id}"
                    );
                }
                let coastal: String = sc
                    .keys
                    .iter()
                    .map(|k| {
                        let h = sc.rec.get(k).unwrap();
                        bit(is_coastal_land_hex(&sc.rec, h.q, h.r))
                    })
                    .collect();
                assert_eq!(coastal, c["coastal"].as_str().unwrap(), "{ctx} coastal");
                for (i, id) in DEP_IDS.iter().enumerate() {
                    let s: String = sc
                        .keys
                        .iter()
                        .map(|k| {
                            match hex_carries_deposit_type(
                                sc.rec.get(k).unwrap(),
                                &sc.meta,
                                k,
                                id_of(id),
                            ) {
                                Ok(b) => bit(b),
                                Err(_) => 'E',
                            }
                        })
                        .collect();
                    assert_eq!(s, c["carries"][i].as_str().unwrap(), "{ctx} carries {id}");
                }
                let overlays = [
                    "brak",
                    "las",
                    "zloze_gliny",
                    "zloze_rudy",
                    "zloze_konia",
                    "zloze_owiec",
                    "zloze_bydla",
                    "zloze_lamy",
                ];
                let blocks: String = overlays
                    .iter()
                    .map(|o| {
                        bit(nakladka_blocks_deposit_spawn(
                            Nakladka::from_key(o).unwrap(),
                        ))
                    })
                    .collect();
                assert_eq!(blocks, c["blocks"].as_str().unwrap(), "{ctx} blocks");
            }
            "cellCarries" => {
                let sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                let cell = cell_of(&c["cell"]);
                for (i, id) in DEP_IDS.iter().enumerate() {
                    let got = match cell_carries_deposit_type(&cell, &sc.rec, &sc.meta, id_of(id)) {
                        Ok(b) => bit(b).to_string(),
                        Err(_) => "E".to_string(),
                    };
                    assert_eq!(got, c["res"][i].as_str().unwrap(), "{ctx} carries {id}");
                }
                assert_eq!(
                    cell_has_forest(&cell, &sc.rec),
                    c["forest"].as_bool().unwrap(),
                    "{ctx} forest"
                );
            }
            "prepareTerrain" => {
                let q = c["q"].as_i64().unwrap();
                let r = c["r"].as_i64().unwrap();
                let key = hex_key(q, r);
                for (i, id) in DEP_IDS.iter().enumerate() {
                    let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                    let expect = &c["out"][i];
                    if sc.rec.get(&key).is_none() {
                        assert!(expect.is_null(), "{ctx} brak heksa {id}");
                        continue;
                    }
                    let rule = synth_rule(id);
                    let h = sc.rec.get_mut(&key).unwrap();
                    prepare_terrain_for_deposit(h, &mut sc.meta, &key, &rule);
                    assert_eq!(&snap_row(&sc, &key), expect, "{ctx} prepare {id}");
                }
            }
            "bootstrap" | "force" | "inCell" => {
                let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                let before = snapshot(&sc);
                let cell = cell_of(&c["cell"]);
                let id = c["id"].as_str().unwrap();
                let (mut rand, rc) = counted(c["seed"].as_f64().unwrap());
                let result: Value = match f {
                    "bootstrap" => {
                        let rule = synth_rule(id);
                        match pick_deposit_bootstrap_hex(
                            &cell,
                            &mut sc.rec,
                            &mut sc.meta,
                            &rule,
                            &mut rand,
                        ) {
                            Some((q, r)) => json!([q, r]),
                            None => Value::Null,
                        }
                    }
                    "force" => {
                        let rule = synth_rule(id);
                        match pick_deposit_force_hex(&cell, &sc.rec, &sc.meta, &rule, &mut rand) {
                            Some((q, r)) => json!([q, r]),
                            None => Value::Null,
                        }
                    }
                    _ => match force_deposit_in_cell(
                        &cell,
                        &mut sc.rec,
                        &mut sc.meta,
                        id_of(id),
                        &mut rand,
                    ) {
                        Ok(b) => json!(b),
                        Err(_) => json!("E"),
                    },
                };
                assert_eq!(result, c["result"], "{ctx} id={id} result");
                assert_eq!(rc.get(), c["rc"].as_u64().unwrap(), "{ctx} id={id} rc");
                assert_eq!(
                    diff(&before, &snapshot(&sc)),
                    c["diff"],
                    "{ctx} id={id} diff"
                );
            }
            "forceAllCells" => {
                let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                let before = snapshot(&sc);
                let cell_size = c["cellSize"].as_f64().unwrap();
                let mass = non_water_keys(&sc);
                let cells = land_hexes_by_coverage_cell(&mass, cell_size);
                let (mut rand, rc) = counted(c["seed"].as_f64().unwrap());
                let mut trace = Vec::new();
                for (_, land) in &cells {
                    for id in FAIR_PLAY_DEPOSIT_IDS {
                        let ok =
                            force_deposit_in_cell(land, &mut sc.rec, &mut sc.meta, id, &mut rand)
                                .unwrap();
                        trace.push(json!(i64::from(ok)));
                    }
                }
                assert_eq!(Value::Array(trace), c["trace"], "{ctx} trace");
                assert_eq!(rc.get(), c["rc"].as_u64().unwrap(), "{ctx} rc");
                assert_eq!(diff(&before, &snapshot(&sc)), c["diff"], "{ctx} diff");
                let ratio = deposit_grid_coverage_ratio(
                    &mass,
                    &sc.rec,
                    &sc.meta,
                    cell_size,
                    &FAIR_PLAY_DEPOSIT_IDS,
                )
                .unwrap();
                let want: f64 = c["ratio"].as_str().unwrap().parse().unwrap();
                assert_eq!(ratio.to_bits(), want.to_bits(), "{ctx} ratio");
            }
            "ratio" => {
                let mut sc = build_scene(&maps[c["map"].as_u64().unwrap() as usize]);
                if let Some(ps) = c["placeSeed"].as_f64() {
                    let rm = c["placeRm"].as_f64().unwrap();
                    let bm = c["placeBm"].as_f64().unwrap();
                    place_deposits_counted(&mut sc.rec, &mut sc.meta, ps, deposit_rules(), rm, bm);
                }
                let mass: Vec<String> = match c["massKeys"].as_array() {
                    Some(a) => a.iter().map(|x| x.as_str().unwrap().to_string()).collect(),
                    None => non_water_keys(&sc),
                };
                let required: Vec<DepositId> = match c["required"].as_array() {
                    Some(a) => a.iter().map(|x| id_of(x.as_str().unwrap())).collect(),
                    None => FAIR_PLAY_DEPOSIT_IDS.to_vec(),
                };
                let got = deposit_grid_coverage_ratio(
                    &mass,
                    &sc.rec,
                    &sc.meta,
                    c["cellSize"].as_f64().unwrap(),
                    &required,
                );
                let want = c["ratio"].as_str().unwrap();
                if want == "E" {
                    assert!(got.is_err(), "{ctx} mode={} oczekiwany blad", c["mode"]);
                } else {
                    let w: f64 = want.parse().unwrap();
                    assert_eq!(
                        got.unwrap().to_bits(),
                        w.to_bits(),
                        "{ctx} mode={}",
                        c["mode"]
                    );
                }
            }
            other => panic!("nieznany fn {other}"),
        }
    }
    // pokrycie: kazda funkcja z wektorow wystepuje
    for f in [
        "placeDeposits",
        "predicates",
        "cellCarries",
        "prepareTerrain",
        "bootstrap",
        "force",
        "inCell",
        "forceAllCells",
        "ratio",
    ] {
        assert!(
            tally.get(f).copied().unwrap_or(0) > 0,
            "brak przypadkow {f}"
        );
    }
}

#[test]
fn rules_constants_match_web() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    let fair: Vec<&str> = web["consts"]["fairPlay"]
        .as_array()
        .unwrap()
        .iter()
        .map(|x| x.as_str().unwrap())
        .collect();
    let ours: Vec<&str> = FAIR_PLAY_DEPOSIT_IDS.iter().map(|i| i.key()).collect();
    assert_eq!(ours, fair);
    let rules = deposit_rules();
    let want = web["consts"]["rarities"].as_array().unwrap();
    assert_eq!(rules.len(), want.len());
    for (r, w) in rules.iter().zip(want) {
        assert_eq!(r.id.key(), w[0].as_str().unwrap());
        let wr: f64 = w[1].as_str().unwrap().parse().unwrap();
        assert_eq!(r.rarity.to_bits(), wr.to_bits(), "rarity {}", r.id.key());
        assert_eq!(
            r.requires_coastal_land,
            w[2].as_bool().unwrap(),
            "coastal {}",
            r.id.key()
        );
        assert_eq!(
            r.nakladka.map(|n| n.key()),
            w[3].as_str(),
            "nakladka {}",
            r.id.key()
        );
    }
}

#[test]
fn missing_rule_error_text_and_owce_bydlo() {
    for id in [DepositId::Owce, DepositId::Bydlo] {
        let err = deposit_rule_by_id(id).unwrap_err();
        assert_eq!(err.to_string(), format!("Brak reguły złoża: {}", id.key()));
    }
    // apply na lesie zawsze ustawia `zloze` (las zostaje), na zwyklym heksie z nakladka reguly - nakladke
    let glina = deposit_rule_by_id(DepositId::Glina).unwrap();
    let miedz = deposit_rule_by_id(DepositId::Miedz).unwrap();
    let mut meta = DepositMeta::new();
    let mut forest = TerrainHex::new(0, 0, Terrain::Grassland);
    forest.overlay = Nakladka::Las;
    apply_deposit_to_hex(&mut forest, &mut meta, "0,0", glina);
    assert_eq!(forest.overlay, Nakladka::Las);
    assert_eq!(meta.zloze("0,0"), Some("glina"));
    assert!(forest.has_deposit);
    let mut plain = TerrainHex::new(1, 0, Terrain::Hills);
    apply_deposit_to_hex(&mut plain, &mut meta, "1,0", glina);
    assert_eq!(plain.overlay, Nakladka::ZlozeGliny);
    assert!(!plain.has_deposit);
    let mut hills = TerrainHex::new(2, 0, Terrain::Hills);
    apply_deposit_to_hex(&mut hills, &mut meta, "2,0", miedz);
    assert_eq!(meta.zloze("2,0"), Some("miedz"));
    assert_eq!(meta.min_era("2,0"), Some(2.0));
}
