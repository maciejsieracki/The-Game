//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: zgodnosc zasiegu miasta z webem (`cityRangeForPopulation`,
//! `gra/src/game/okolica.ts:46` @ pin `07d2fbd72`; `CITY_RANGE_MIN` = `zasieg_okolicy_baza` = 5.0,
//! `CITY_RANGE_CAP` = `zasieg_okolicy_max` = 15.0 z `gra/data/miasto-params.json`).
//!
//! Oczekiwane liczby to WYJSCIE KODU WEBA: funkcja z `okolica.ts` (AST, transpilacja, wykonanie w Node). Generator jest
//! w repo: `node rust-port/engine/tests/city_panel_gen_web_vectors.mjs` (JSON na stdout, pole `cases`). Tabela
//! `WEB_RANGE` jest przepisana z tego wyjscia; zadna liczba nie zostala wpisana recznie.
//! Tabela obejmuje populacje 0, 1, 4, 5, 10, 15, wartosci powyzej limitu, ulamki i ujemne.

use civ_engine::domain::terrain::city_range_for_population;

/// (populacja, zasieg z webu). Wektory z `city_panel_gen_web_vectors.mjs`, pin `07d2fbd72`.
const WEB_RANGE: &[(f64, f64)] = &[
    (0.0, 0.0),
    (1.0, 5.0),
    (2.0, 5.0),
    (4.0, 5.0),
    (5.0, 5.0),
    (6.0, 6.0),
    (9.0, 9.0),
    (10.0, 10.0),
    (11.0, 11.0),
    (14.0, 14.0),
    (15.0, 15.0),
    (16.0, 15.0),
    (20.0, 15.0),
    (40.0, 15.0),
    (3.7, 5.0),
    (4.999, 5.0),
    (-1.0, 0.0),
    (-0.5, 0.0),
];

#[test]
fn city_range_matches_the_web_function_on_every_vector() {
    for &(population, web) in WEB_RANGE {
        assert_eq!(
            city_range_for_population(population),
            web,
            "cityRangeForPopulation({population}) differs from the web"
        );
    }
}

#[test]
fn city_range_floor_and_cap_are_the_web_constants() {
    assert_eq!(city_range_for_population(1.0), 5.0);
    assert_eq!(city_range_for_population(4.0), 5.0);
    assert_eq!(city_range_for_population(15.0), 15.0);
    assert_eq!(city_range_for_population(40.0), 15.0);
    assert_eq!(
        city_range_for_population(0.0),
        0.0,
        "no population, no range"
    );
}
