//! D4 limity kreatora nowej gry (pozycja 28 ZADANIA-DZIALOW: LIMITY-KREATORA).
//!
//! Testy silnika: dane `data/new-game-limits.json` zgodne z `agregat-pomiar.csv`, tabela limitow
//! liczona przez silnik zgodna z tabela z generatora, zapas 0,90 dla wszystkich oferowanych par
//! (Malenki i Mały, kontynenty i wyspy, udzial lądu 20..80), menu poza pomiarem bez zmian,
//! obnizanie wartosci ponad limit. Regula: `src/domain/mapgen/new_game_limits.rs`.

use std::collections::BTreeMap;

use civ_engine::domain::map_generator::WorldType;
use civ_engine::domain::mapgen::new_game_limits as limits;
use civ_engine::domain::mapgen::params;

const CSV: &str = include_str!("p6_d4_civ_capacity_data/agregat-pomiar.csv");
const LIMITS_JSON: &str = include_str!("../data/new-game-limits.json");

/// Prog z decyzji wlasciciela (2026-12-24, „zapas”): niezalezny od stalej silnika, zeby mutacja progu w silniku byla widoczna.
const PROG_ZAPAS_DECYZJA: f64 = 0.90;
const MEASURED_SIZES: [&str; 2] = ["Malenki", "Mały"];
const MEASURED_WORLDS: [(WorldType, &str); 2] = [
    (WorldType::Continents, "kontynenty"),
    (WorldType::Islands, "wyspy"),
];

type Cell = (String, String, i64, i64, i64);

/// Komorki pomiaru z CSV (gen = 2, Malenki i Mały): klucz (rozmiar, typ, udzial, k, c) -> share_fits.
fn csv_cells() -> BTreeMap<Cell, f64> {
    let mut lines = CSV.lines();
    let header: Vec<&str> = lines.next().expect("CSV ma naglowek").split(',').collect();
    let col = |name: &str| header.iter().position(|h| *h == name).expect("kolumna CSV");
    let (size, typ, land, k, c, gen, share) = (
        col("size"),
        col("typ"),
        col("land"),
        col("k_req"),
        col("c_req"),
        col("gen"),
        col("share_fits"),
    );
    let mut cells = BTreeMap::new();
    for line in lines {
        let f: Vec<&str> = line.split(',').collect();
        if f[gen] != "2" || !MEASURED_SIZES.contains(&f[size]) {
            continue;
        }
        let key = (
            f[size].to_owned(),
            f[typ].to_owned(),
            f[land].parse().expect("land"),
            f[k].parse().expect("k_req"),
            f[c].parse().expect("c_req"),
        );
        let value: f64 = f[share].parse().expect("share_fits");
        assert!(
            cells.insert(key.clone(), value).is_none(),
            "powtorzony wiersz pomiaru: {key:?}"
        );
    }
    cells
}

fn land_values() -> Vec<i64> {
    (20..=80).step_by(10).collect()
}

fn ints(opts: &[String]) -> Vec<i64> {
    opts.iter()
        .map(|o| o.parse().expect("liczba w menu"))
        .collect()
}

#[test]
fn d4_limity_pomiar_w_json_jest_zgodny_z_csv() {
    let csv = csv_cells();
    let json: serde_json::Value = serde_json::from_str(LIMITS_JSON).expect("json");
    let mut from_json = BTreeMap::new();
    for row in json["pomiar"].as_array().expect("pomiar") {
        let key = (
            row["rozmiar"].as_str().unwrap().to_owned(),
            row["typ"].as_str().unwrap().to_owned(),
            row["udzial"].as_i64().unwrap(),
            row["k"].as_i64().unwrap(),
            row["c"].as_i64().unwrap(),
        );
        from_json.insert(key, row["share"].as_f64().unwrap());
    }
    assert_eq!(
        csv.len(),
        1008,
        "pomiar: 2 rozmiary x 2 typy x 7 udzialow x 36 par"
    );
    assert_eq!(
        from_json, csv,
        "data/new-game-limits.json rozjechal sie z agregat-pomiar.csv"
    );
    assert_eq!(
        limits::pomiar().len(),
        csv.len(),
        "silnik czyta pelny pomiar"
    );
}

#[test]
fn d4_limity_tabela_liczona_przez_silnik_zgadza_sie_z_generatorem() {
    let json: serde_json::Value = serde_json::from_str(LIMITS_JSON).expect("json");
    let rows = json["tabela"].as_array().expect("tabela");
    assert_eq!(rows.len(), 28, "2 rozmiary x 2 typy x 7 udzialow");
    for row in rows {
        let size = row["rozmiar"].as_str().unwrap();
        let world = if row["typ"] == "kontynenty" {
            WorldType::Continents
        } else {
            WorldType::Islands
        };
        let land = row["udzial"].as_i64().unwrap();
        let expected_civ = row["civ_max"].as_i64();
        assert_eq!(
            limits::civ_types_max(size, world, land),
            expected_civ,
            "civ_max {size} {world:?} {land}"
        );
        for (k, cs) in row["cs_max"].as_object().unwrap() {
            let k: i64 = k.parse().unwrap();
            assert_eq!(
                limits::city_states_max(size, world, land, k),
                cs.as_i64(),
                "cs_max {size} {world:?} {land} k={k}"
            );
        }
    }
}

#[test]
fn d4_limity_kazda_oferowana_para_ma_zapas_w_pomiarze() {
    let cells = csv_cells();
    let mut checked = 0;
    for size in MEASURED_SIZES {
        for (world, typ) in MEASURED_WORLDS {
            for land in land_values() {
                let civ_cap = limits::civ_types_max(size, world, land);
                let civ_menu = params::civ_types_menu_for_map_label_capped(
                    size,
                    Some("kamien"),
                    None,
                    civ_cap,
                );
                for k in ints(&civ_menu.opts) {
                    let cs_cap = limits::city_states_max(size, world, land, k);
                    let cs_menu = params::miasta_panstwa_menu_for_map_label_capped(size, cs_cap);
                    for c in ints(&cs_menu.opts) {
                        let key = (size.to_owned(), typ.to_owned(), land, k, c);
                        let share = cells.get(&key).unwrap_or_else(|| {
                            panic!(
                                "oferowana para bez pomiaru (regula 4 nie jest pokryta): {key:?}"
                            )
                        });
                        assert!(
                            *share >= PROG_ZAPAS_DECYZJA,
                            "oferowana para poza zapasem: {key:?} share={share}"
                        );
                        checked += 1;
                    }
                }
            }
        }
    }
    assert!(checked > 0, "przejrzano pary");
}

#[test]
fn d4_limity_najmniejsza_para_zawsze_w_zapasie() {
    let cells = csv_cells();
    for size in MEASURED_SIZES {
        let civ_min = *limits::reference_civ_opts(size).first().unwrap();
        let cs_min = *limits::reference_city_states_opts(size).first().unwrap();
        for (_, typ) in MEASURED_WORLDS {
            for land in land_values() {
                let share = cells[&(size.to_owned(), typ.to_owned(), land, civ_min, cs_min)];
                assert!(
                    share >= PROG_ZAPAS_DECYZJA,
                    "najmniejsza para poza zapasem: {size} {typ} {land} share={share}"
                );
            }
        }
    }
}

#[test]
fn d4_limity_poza_pomiarem_menu_jak_dzis() {
    for size in ["Standardowy", "Duży", "Ogromny"] {
        for world in [WorldType::Continents, WorldType::Islands] {
            assert_eq!(limits::civ_types_max(size, world, 20), None, "{size}");
            assert_eq!(limits::city_states_max(size, world, 20, 8), None, "{size}");
        }
    }
    for world in [WorldType::Pangea, WorldType::Earth] {
        assert_eq!(limits::civ_types_max("Malenki", world, 20), None);
        assert_eq!(limits::city_states_max("Malenki", world, 20, 8), None);
        assert_eq!(limits::measured_scope("Malenki", world), None);
    }
    let standard =
        params::civ_types_menu_for_map_label_capped("Standardowy", Some("kamien"), None, None);
    assert_eq!(standard.opts, vec!["4", "5", "7"]);
    let standard_cs = params::miasta_panstwa_menu_for_map_label_capped("Standardowy", None);
    assert_eq!(standard_cs.opts, vec!["5", "6", "7"]);
    let duzy = params::civ_types_menu_for_map_label_capped("Duży", Some("kamien"), None, None);
    assert_eq!(duzy.opts, vec!["5", "6", "8"]);
    let ogromny =
        params::civ_types_menu_for_map_label_capped("Ogromny", Some("kamien"), None, None);
    assert_eq!(ogromny.opts, vec!["6", "7", "8"]);
    assert_eq!(
        params::civ_types_menu_for_map_label("Standardowy", Some("kamien"), None),
        standard,
        "bez limitu menu jak web"
    );
}

#[test]
fn d4_limity_wartosc_ponad_limitem_schodzi_do_najwyzszej_dozwolonej() {
    // Malenki kontynenty 20%: cywilizacje do 4 (menu 2, 3), wybor 5 -> 3, domyslna 3 zostaje.
    let civ = params::civ_types_menu_for_map_label_capped("Malenki", Some("kamien"), None, Some(4));
    assert_eq!(civ.opts, vec!["2", "3"]);
    assert_eq!(civ.domyslny, 1);
    assert_eq!(params::value_under_cap(5, &[2, 3], Some(4)), 3);
    assert_eq!(params::value_under_cap(3, &[2, 3], Some(4)), 3);
    // Mały wyspy 20%: menu 3, 4, 6 -> limit 5 usuwa 6, domyslna 4 zostaje.
    let civ_mały =
        params::civ_types_menu_for_map_label_capped("Mały", Some("kamien"), None, Some(5));
    assert_eq!(civ_mały.opts, vec!["3", "4"]);
    assert_eq!(civ_mały.domyslny, 1);
    // Malenki kontynenty 20%, cywilizacje 5: miasta-panstwa do 2 -> zostaje najmniejsza (3),
    // domyslna 4 schodzi do 3.
    assert_eq!(
        limits::city_states_max("Malenki", WorldType::Continents, 20, 5),
        Some(2)
    );
    let cs = params::miasta_panstwa_menu_for_map_label_capped("Malenki", Some(2));
    assert_eq!(cs.opts, vec!["3"]);
    assert_eq!(cs.domyslny, 0);
    assert_eq!(
        cs.descs,
        vec![params::miasta_panstwa_menu_for_map_label("Malenki").descs[1].clone()]
    );
    assert_eq!(params::value_under_cap(4, &[3], Some(2)), 3);
}

#[test]
fn d4_limity_udzial_lądu_schodzi_do_zmierzonej_wartosci() {
    assert_eq!(limits::snap_land_percent(5), 20);
    assert_eq!(limits::snap_land_percent(25), 20);
    assert_eq!(limits::snap_land_percent(79), 70);
    assert_eq!(limits::snap_land_percent(95), 80);
    assert_eq!(
        limits::civ_types_max("Malenki", WorldType::Continents, 25),
        limits::civ_types_max("Malenki", WorldType::Continents, 20)
    );
}

#[test]
fn d4_limity_epoka_braz_ma_te_same_limity() {
    // Menu braz dla Malenki: 3, 4, 6 -> limit 4 (z tabeli kamien) daje 3, 4.
    let braz = params::civ_types_menu_for_map_label_capped("Malenki", Some("braz"), None, Some(4));
    assert_eq!(braz.opts, vec!["3", "4"]);
    assert_eq!(
        limits::civ_types_max("Malenki", WorldType::Continents, 20),
        Some(4)
    );
}
