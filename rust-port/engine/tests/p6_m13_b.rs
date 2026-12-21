//! P6.M13-B - `mapgen::villages` wzgledem wektorow z URUCHOMIONEGO weba (pin `07d2fbd72`).
//! Temat wlasciciel: R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1 (realizacja R-CLAUDE-MAPGEN-M13-B-20261221).
//! Zakres: `gra/src/map/villages.ts` :1-214 (`expectedStartCityCount`, `villageHutsPerCityMultiplier`,
//! `targetVillageHutCount`, `placeVillages`).
//! Wektory: `p6_m13_b_vectors/web-villages.json` (generator w repo: `gen_m13b_vectors.mjs`). Format:
//! `maps[i].rows = [q, r, teren, owned]` (kolejnosc = kolejnosc wstawiania do `hexes`), `cases[]` =
//! `{map, seed, cities, camps, opts|null, rc, out}`; `rc` = liczba wywolan LCG (musi sie zgadzac z webem);
//! `fn[]` = przypadki funkcji liczbowych, wynik jako bity IEEE-754 (hex). Liczby nieskonczone/NaN jako teksty.

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::params::Difficulty;
use civ_engine::domain::mapgen::villages::{
    expected_start_city_count, place_villages, place_villages_counted, target_village_hut_count,
    village_huts_per_city, village_huts_per_city_multiplier, QrLike, VillageHex, VillageOpts,
    VillageSite, VILLAGE_LAND_HEX_PER_VILLAGE, VILLAGE_MIN_DIST_FROM_CITY, VILLAGE_MIN_SPACING,
};
use serde_json::Value;

const WEB: &str = include_str!("p6_m13_b_vectors/web-villages.json");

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

fn num(v: &Value) -> f64 {
    match v {
        Value::String(s) => match s.as_str() {
            "NaN" => f64::NAN,
            "Infinity" => f64::INFINITY,
            "-Infinity" => f64::NEG_INFINITY,
            other => panic!("nieznany tekst liczbowy {other}"),
        },
        other => other.as_f64().unwrap(),
    }
}

fn build(map: &Value) -> Vec<VillageHex> {
    map["rows"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| VillageHex {
            q: row[0].as_i64().unwrap(),
            r: row[1].as_i64().unwrap(),
            terrain: terrain_of(row[2].as_str().unwrap()),
            owned: row[3].as_i64().unwrap() == 1,
        })
        .collect()
}

fn sites(v: &Value) -> Vec<QrLike> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|p| VillageSite {
            q: p["q"].as_i64().unwrap(),
            r: p["r"].as_i64().unwrap(),
        })
        .collect()
}

fn opts_of(v: &Value) -> VillageOpts {
    let mut o = VillageOpts::default();
    if let Some(m) = v.as_object() {
        o.min_dist_from_city = m.get("minDistFromCity").map(num);
        o.spacing = m.get("spacing").map(num);
        o.target_count = m.get("targetCount").map(num);
        o.land_hex_per_village = m.get("landHexPerVillage").map(num);
    }
    o
}

fn diff_of(v: &Value) -> Option<Difficulty> {
    match v.as_str() {
        None => None,
        Some("easy") => Some(Difficulty::Easy),
        Some("normal") => Some(Difficulty::Normal),
        Some("hard") => Some(Difficulty::Hard),
        Some(o) => panic!("nieznana trudnosc {o}"),
    }
}

fn bits(x: f64) -> String {
    format!("{:016x}", x.to_bits())
}

#[test]
fn place_villages_matches_web_vectors() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(web["pin"], "07d2fbd72");
    let maps: Vec<Vec<VillageHex>> = web["maps"].as_array().unwrap().iter().map(build).collect();
    let cases = web["cases"].as_array().unwrap();
    assert!(cases.len() >= 400, "za malo przypadkow: {}", cases.len());
    let (mut nonempty, mut with_cities, mut with_camps, mut legacy) = (0, 0, 0, 0);
    for (ci, c) in cases.iter().enumerate() {
        let mi = c["map"].as_u64().unwrap() as usize;
        let seed = num(&c["seed"]);
        let cities = sites(&c["cities"]);
        let camps = sites(&c["camps"]);
        let opts = opts_of(&c["opts"]);
        let (got, rc) = place_villages_counted(&maps[mi], &cities, &camps, seed, opts);
        let want: Vec<VillageSite> = c["out"]
            .as_array()
            .unwrap()
            .iter()
            .map(|p| VillageSite {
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
            "przypadek {ci}: liczba wywolan LCG (mapa {mi}, ziarno {seed}, opcje {opts:?})"
        );
        // wrapper bez licznika daje ten sam wynik
        assert_eq!(
            place_villages(&maps[mi], &cities, &camps, seed, opts),
            want,
            "przypadek {ci}: wrapper"
        );
        if !want.is_empty() {
            nonempty += 1;
        }
        if !cities.is_empty() && !want.is_empty() {
            with_cities += 1;
        }
        if !camps.is_empty() && !want.is_empty() {
            with_camps += 1;
        }
        if opts.target_count.is_none() && opts.land_hex_per_village.is_some() {
            legacy += 1;
        }
    }
    assert!(nonempty > 300, "za malo niepustych wynikow: {nonempty}");
    assert!(
        with_cities > 200,
        "za malo przypadkow z miastami: {with_cities}"
    );
    assert!(
        with_camps > 200,
        "za malo przypadkow z obozami: {with_camps}"
    );
    assert!(legacy > 30, "za malo przypadkow legacy: {legacy}");
}

#[test]
fn numeric_functions_match_web_bits() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    let fns = web["fn"].as_array().unwrap();
    assert!(
        fns.len() >= 500,
        "za malo przypadkow funkcji: {}",
        fns.len()
    );
    for (i, c) in fns.iter().enumerate() {
        let want = c["out"].as_str().unwrap();
        let got = match c["f"].as_str().unwrap() {
            "expected" => expected_start_city_count(num(&c["a"]), num(&c["b"])),
            "mult" => village_huts_per_city_multiplier(diff_of(&c["d"])),
            "target" => target_village_hut_count(num(&c["a"]), diff_of(&c["d"])),
            other => panic!("nieznana funkcja {other}"),
        };
        // NaN: web zawsze zwraca kanoniczne NaN (0x7ff8...), Rust moze miec inny ladunek - porownanie klasy
        if f64::from_bits(u64::from_str_radix(want, 16).unwrap()).is_nan() {
            assert!(got.is_nan(), "fn {i}: {c} -> {got}");
        } else {
            assert_eq!(bits(got), want, "fn {i}: {c}");
        }
    }
}

#[test]
fn constants_match_web() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    let k = &web["consts"];
    assert_eq!(
        VILLAGE_LAND_HEX_PER_VILLAGE,
        k["landHexPerVillage"].as_f64().unwrap()
    );
    assert_eq!(
        VILLAGE_MIN_DIST_FROM_CITY,
        k["minDistFromCity"].as_f64().unwrap()
    );
    assert_eq!(VILLAGE_MIN_SPACING, k["minSpacing"].as_f64().unwrap());
    assert_eq!(
        village_huts_per_city(Difficulty::Hard),
        k["hutsPerCity"]["hard"].as_f64().unwrap()
    );
    assert_eq!(
        village_huts_per_city(Difficulty::Normal),
        k["hutsPerCity"]["normal"].as_f64().unwrap()
    );
    assert_eq!(
        village_huts_per_city(Difficulty::Easy),
        k["hutsPerCity"]["easy"].as_f64().unwrap()
    );
}

#[test]
fn invariants_hold_for_default_options() {
    let web: Value = serde_json::from_str(WEB).unwrap();
    for (mi, m) in web["maps"].as_array().unwrap().iter().enumerate() {
        let hexes = build(m);
        let cities = [VillageSite { q: 1, r: 1 }, VillageSite { q: 4, r: 0 }];
        let camps = [VillageSite { q: 2, r: 5 }];
        let a = place_villages(&hexes, &cities, &camps, 1234.0, VillageOpts::default());
        let b = place_villages(&hexes, &cities, &camps, 1234.0, VillageOpts::default());
        assert_eq!(a, b, "mapa {mi}: niedeterministyczne");
        for (i, p) in a.iter().enumerate() {
            let h = hexes.iter().find(|h| h.q == p.q && h.r == p.r).unwrap();
            assert!(!h.owned, "mapa {mi}: wioska na cudzym heksie {p:?}");
            assert!(
                matches!(
                    h.terrain,
                    Terrain::Grassland | Terrain::Plains | Terrain::Hills
                ),
                "mapa {mi}: zly teren {p:?}"
            );
            for c in cities.iter().chain(camps.iter()).chain(a[..i].iter()) {
                let d = civ_engine::domain::mapgen::prims::hex_distance_axial(p.q, p.r, c.q, c.r);
                assert!(d >= 3, "mapa {mi}: za blisko {p:?} - {c:?}");
            }
        }
    }
}

#[test]
fn edge_cases() {
    let none: [VillageHex; 0] = [];
    assert_eq!(
        place_villages_counted(&none, &[], &[], 7.0, VillageOpts::default()),
        (vec![], 0)
    );
    // jeden kandydat: bez losowan
    let one = [VillageHex {
        q: 3,
        r: -2,
        terrain: Terrain::Plains,
        owned: false,
    }];
    assert_eq!(
        place_villages_counted(&one, &[], &[], 7.0, VillageOpts::default()),
        (vec![VillageSite { q: 3, r: -2 }], 0)
    );
    // target 0 -> pusto, ale tasowanie nadal wykonane (1 kandydat -> 0 wywolan; 2 -> 1)
    let two = [
        one[0],
        VillageHex {
            q: 9,
            r: 9,
            ..one[0]
        },
    ];
    let o = VillageOpts {
        target_count: Some(0.0),
        ..VillageOpts::default()
    };
    assert_eq!(place_villages_counted(&two, &[], &[], 7.0, o), (vec![], 1));
    assert_eq!(expected_start_city_count(0.0, 0.0), 1.0);
    assert_eq!(target_village_hut_count(10.0, None), 20.0);
}
