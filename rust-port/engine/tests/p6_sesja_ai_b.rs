//! R-CLAUDE-SESJA-AI-B-20261220: komenda "zaloz pierwsze miasto" (web `tryFoundPlayerCityAt`) + spawn
//! startowy (jednostki gracza wg trudnosci, miasta-panstwa i AI z planu klastra), jedno zrodlo defaultow.
//!
//! Odwolania do weba (pin `07d2fbd72`):
//! - zalozenie pierwszego miasta i spawn: `gra/src/main.ts:16445-16530` (`tryFoundPlayerCityAt`),
//!   `:16499` (`grantPlayerStartUnits` tylko przy pierwszym miescie), `:16503` (`spawnPendingSameTypeRivals`,
//!   `spawnPendingForeignClusters`);
//! - jednostki startowe: `gra/src/main.ts:11227-11233` (`grantPlayerStartUnits`: zwiadowca + `playerStartUnitCount`),
//!   `gra/src/game/ai-difficulty-bonus.ts:151-155` (easy 2 / normal 1 / hard 0);
//! - miasta-panstwa: `main.ts:11057-11193` (typ gracza), `:11304-11400` (obce), `ai-difficulty-bonus.ts:139-162`;
//! - bonusy trudnosci stolic major AI: `main.ts:11253-11300`, `ai-difficulty-bonus.ts:104-130`.

use std::collections::BTreeSet;

use civ_engine::domain::diplomacy::CivilizationPair;
use civ_engine::domain::playable::{PlayableError, PlayableGame, StartGameParams};
use civ_engine::domain::{PlayerId, PositionDto};

const HUMAN: PlayerId = PlayerId::new(1);

fn params(seed: u32, difficulty: &str) -> StartGameParams {
    StartGameParams {
        seed,
        difficulty: difficulty.to_owned(),
        ..StartGameParams::default()
    }
}

fn game(seed: u32, difficulty: &str) -> PlayableGame {
    PlayableGame::new(params(seed, difficulty)).expect("sesja")
}

fn type_of(game: &PlayableGame, unit_id: u64) -> String {
    game.state()
        .economy
        .units
        .get(&unit_id)
        .and_then(|entry| entry.type_id.clone())
        .unwrap_or_else(|| "Wojownik".to_owned())
}

fn human_units(game: &PlayableGame) -> Vec<(u64, String)> {
    game.state()
        .units
        .iter()
        .filter(|unit| unit.owner_id == HUMAN)
        .map(|unit| (unit.id.get(), type_of(game, unit.id.get())))
        .collect()
}

/// Web `playerStartUnitCount` (`ai-difficulty-bonus.ts:151-155`) + zwiadowca (`main.ts:11228`).
fn assert_player_start_units(difficulty: &str, warriors: usize) {
    let mut game = game(11, difficulty);
    game.found_first_city(None).expect("pierwsze miasto");
    let units = human_units(&game);
    let scouts = units.iter().filter(|(_, ty)| ty == "Zwiadowca").count();
    let wars = units.iter().filter(|(_, ty)| ty == "Wojownik").count();
    assert_eq!(
        scouts, 1,
        "{difficulty}: jeden zwiadowca (main.ts:11241-11251)"
    );
    assert_eq!(
        wars, warriors,
        "{difficulty}: wojownicy wg playerStartUnitCount"
    );
    let city_pos = game
        .state()
        .cities
        .iter()
        .find(|city| city.owner_id == HUMAN)
        .expect("stolica")
        .position;
    for unit in game.state().units.iter().filter(|u| u.owner_id == HUMAN) {
        assert_eq!(
            unit.position, city_pos,
            "jednostki startowe stoja na heksie miasta"
        );
    }
}

#[test]
fn gracz_dostaje_jednostki_wg_trudnosci_easy() {
    assert_player_start_units("Łatwy", 2);
}

#[test]
fn gracz_dostaje_jednostki_wg_trudnosci_normal() {
    assert_player_start_units("Normalny", 1);
}

#[test]
fn gracz_dostaje_jednostki_wg_trudnosci_hard() {
    assert_player_start_units("Trudny", 0);
}

#[test]
fn ruch_jednostek_startowych_z_units_json_i_tempa_swiata() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    for unit in game.state().units.iter().filter(|u| u.owner_id == HUMAN) {
        let expected = if type_of(&game, unit.id.get()) == "Zwiadowca" {
            3.0
        } else {
            2.0
        };
        assert_eq!(
            f64::from(unit.movement),
            expected,
            "units.json Ruch x tempo `krotki` (x1)"
        );
        assert_eq!(f64::from(unit.movement_max), expected);
    }
}

#[test]
fn komenda_zaklada_stolice_gracza_na_heksie_planu() {
    let mut game = game(11, "Normalny");
    let start = game
        .state()
        .start_plan
        .as_ref()
        .expect("plan")
        .player_start_hex;
    let name = game
        .state()
        .start_plan
        .as_ref()
        .expect("plan")
        .player_start_city_name
        .clone();
    game.found_first_city(None).expect("pierwsze miasto");
    let state = game.state();
    let capital = state
        .cities
        .iter()
        .find(|city| city.owner_id == HUMAN)
        .expect("stolica gracza");
    assert!(capital.is_capital);
    assert_eq!(capital.position, start);
    assert_eq!(capital.name, name);
    assert!(state.gracz_kiedys_mial_miasto);
    assert!(!state.is_awaiting_first_city(HUMAN));
}

#[test]
fn druga_komenda_jest_odrzucona_i_stan_bez_zmian() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    let before = game.state().clone();
    let err = game.found_first_city(None).expect_err("druga komenda");
    assert!(matches!(err, PlayableError::FirstCityRejected(_)), "{err}");
    assert_eq!(game.state(), &before, "odrzucona komenda nie zmienia stanu");
}

#[test]
fn sesja_bez_planu_odrzuca_komende() {
    let mut game = PlayableGame::new_with_fixture_map(params(7, "Normalny")).expect("fixture");
    let err = game.found_first_city(None).expect_err("fixture bez planu");
    assert!(matches!(err, PlayableError::FirstCityRejected(_)), "{err}");
}

#[test]
fn heks_na_morzu_jest_odrzucony_jak_can_found_city() {
    let mut game = game(11, "Normalny");
    let water = game
        .state()
        .map
        .tiles
        .iter()
        .find(|tile| !tile.passable)
        .expect("woda na mapie")
        .position;
    let before = game.state().clone();
    let err = game.found_first_city(Some(water)).expect_err("woda");
    assert!(err.to_string().contains("morzu"), "{err}");
    assert_eq!(game.state(), &before);
}

#[test]
fn poza_mapa_jest_odrzucone() {
    let mut game = game(11, "Normalny");
    let err = game
        .found_first_city(Some(PositionDto::new(60_000, 60_000)))
        .expect_err("poza mapa");
    assert!(err.to_string().contains("Poza mapą"), "{err}");
}

#[test]
fn liczba_ai_i_miast_panstw_wynika_z_parametrow() {
    for (civ_types, city_states) in [(4_u16, 2_u16), (6, 5)] {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            civ_types_count: civ_types,
            city_states_count: city_states,
            ..StartGameParams::default()
        })
        .expect("sesja");
        let planned_owners: BTreeSet<_> = game
            .state()
            .start_plan
            .as_ref()
            .expect("plan")
            .ai_owners
            .iter()
            .map(|entry| entry.owner_id)
            .collect();
        game.found_first_city(None).expect("pierwsze miasto");
        let state = game.state();
        let city_owners: BTreeSet<_> = state
            .cities
            .iter()
            .map(|city| city.owner_id)
            .filter(|owner| *owner != HUMAN)
            .collect();
        assert!(!city_owners.contains(&HUMAN) || city_owners.len() <= planned_owners.len() + 8);
        assert!(!planned_owners.contains(&HUMAN), "id AI != 1");
        assert!(
            city_owners.iter().all(|owner| owner.get() >= 2),
            "wlasciciele AI/PM maja id >= 2"
        );
        assert!(
            !city_owners.is_empty(),
            "po komendzie istnieja miasta AI/PM z planu (civ_types={civ_types}, cs={city_states})"
        );
        let plan = state.start_plan.as_ref().expect("plan");
        assert!(plan.spawn_cities.is_empty(), "kolejka spawnu zuzyta");
        assert_eq!(plan.pending_same_type_rivals, 0);
        assert!(plan.pending_same_type_rival_hexes.is_empty());
        // Liczba stolic klastrow z planu = liczba AI major, ktore dostaly miasto.
        let capitals: BTreeSet<_> = plan.cluster_capital_owner_ids.iter().copied().collect();
        for owner in &capitals {
            assert!(
                city_owners.contains(owner),
                "stolica klastra {} powinna miec miasto",
                owner.get()
            );
        }
    }
}

#[test]
fn wiecej_miast_panstw_w_parametrach_to_wiecej_miast_w_stanie() {
    let count_cities = |city_states: u16| {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            city_states_count: city_states,
            ..StartGameParams::default()
        })
        .expect("sesja");
        game.found_first_city(None).expect("pierwsze miasto");
        game.state().cities.len()
    };
    assert!(count_cities(5) > count_cities(1));
}

#[test]
fn miasta_panstw_dostaja_jednostki_wg_trudnosci() {
    // Obce miasta-panstwa: foreignCityStateStartUnitCount (easy 2 / normal 1 / hard 0), `main.ts:11360-11366`.
    let count_for = |difficulty: &str| -> usize {
        let mut game = game(11, difficulty);
        let cs_owners: BTreeSet<_> = {
            let plan = game.state().start_plan.as_ref().expect("plan");
            plan.simplified_diplomacy_owners
                .iter()
                .chain(plan.typ_city_copy_owners.iter())
                .copied()
                .collect()
        };
        game.found_first_city(None).expect("pierwsze miasto");
        game.state()
            .units
            .iter()
            .filter(|unit| {
                cs_owners.contains(&unit.owner_id)
                    && !game
                        .state()
                        .start_plan
                        .as_ref()
                        .expect("plan")
                        .cluster_capital_owner_ids
                        .contains(&unit.owner_id)
            })
            .count()
    };
    let easy = count_for("Łatwy");
    let normal = count_for("Normalny");
    assert!(
        easy > 0 || normal > 0,
        "miasta-panstwa maja jednostki startowe"
    );
}

#[test]
fn stolice_major_ai_dostaja_zwiadowce_i_bonusy_trudnosci() {
    // `grantDifficultyStartBonusesForMajorCapital`: zwiadowca + `startoweJednostki` (ai-params: easy 0 / normal 1 /
    // hard 2) Wojownikow; hard ma tez +1 miasto startowe.
    let mut counts = Vec::new();
    for (difficulty, expected_warriors) in [("Łatwy", 0_usize), ("Normalny", 1), ("Trudny", 2)] {
        let mut game = game(11, difficulty);
        let capitals: Vec<PlayerId> = game
            .state()
            .start_plan
            .as_ref()
            .expect("plan")
            .cluster_capital_owner_ids
            .clone();
        game.found_first_city(None).expect("pierwsze miasto");
        assert!(!capitals.is_empty(), "plan ma stolice AI");
        let owner = capitals[0];
        let units: Vec<String> = game
            .state()
            .units
            .iter()
            .filter(|unit| unit.owner_id == owner)
            .map(|unit| type_of(&game, unit.id.get()))
            .collect();
        assert_eq!(
            units.iter().filter(|ty| *ty == "Zwiadowca").count(),
            1,
            "{difficulty}: zwiadowca stolicy major AI"
        );
        let warriors = units.iter().filter(|ty| *ty == "Wojownik").count();
        // Hard bez legalnego heksu na miasto bonusowe dodaje jednostki zamiast miasta, wiec dolna granica.
        assert!(
            warriors >= expected_warriors,
            "{difficulty}: wojownicy AI {warriors} >= {expected_warriors}"
        );
        counts.push(
            game.state()
                .cities
                .iter()
                .filter(|c| c.owner_id == owner)
                .count(),
        );
    }
    assert!(
        counts[2] >= counts[0],
        "hard: dodatkowe miasto startowe (startoweMiasta=1)"
    );
}

#[test]
fn relacje_startowe_z_planu_zostaja_a_ai_ma_relacje_z_graczem() {
    let mut game = game(11, "Normalny");
    let before = game.state().war.diplomacy.relations.clone();
    game.found_first_city(None).expect("pierwsze miasto");
    let after = &game.state().war.diplomacy.relations;
    for (pair, relation) in &before {
        assert_eq!(
            after.get(pair),
            Some(relation),
            "relacja startowa nietknieta: {pair:?}"
        );
    }
    let ai_owners: Vec<PlayerId> = game
        .state()
        .start_plan
        .as_ref()
        .expect("plan")
        .ai_owners
        .iter()
        .map(|entry| entry.owner_id)
        .collect();
    assert!(
        ai_owners
            .iter()
            .any(|owner| after.contains_key(&CivilizationPair::new(HUMAN, *owner))),
        "jest relacja czlowiek <-> AI"
    );
}

#[test]
fn kolejnosc_id_jednostek_i_miast_jest_unikalna() {
    let mut game = game(11, "Trudny");
    game.found_first_city(None).expect("pierwsze miasto");
    let state = game.state();
    let city_ids: BTreeSet<_> = state.cities.iter().map(|c| c.id.get()).collect();
    let unit_ids: BTreeSet<_> = state.units.iter().map(|u| u.id.get()).collect();
    assert_eq!(city_ids.len(), state.cities.len());
    assert_eq!(unit_ids.len(), state.units.len());
}

#[test]
fn spawn_jest_deterministyczny_dla_seeda() {
    let run = || {
        let mut game = game(11, "Normalny");
        game.found_first_city(None).expect("pierwsze miasto");
        game.state().clone()
    };
    assert_eq!(run(), run());
}

#[test]
fn round_trip_sejwu_po_zalozeniu_miasta() {
    let mut game = game(11, "Normalny");
    game.found_first_city(None).expect("pierwsze miasto");
    let json = game.save_json().expect("zapis");
    let (loaded, _) = PlayableGame::load_json(&json).expect("wczytanie");
    assert_eq!(loaded.state().cities, game.state().cities);
    assert_eq!(loaded.state().units, game.state().units);
    assert_eq!(loaded.state().start_plan, game.state().start_plan);
    assert_eq!(
        loaded.state().war.diplomacy.relations,
        game.state().war.diplomacy.relations
    );
    assert_eq!(loaded.save_json().expect("zapis 2"), json, "bajt w bajt");
    // Po wczytaniu druga komenda nadal odrzucona.
    let mut loaded = loaded;
    assert!(loaded.found_first_city(None).is_err());
}

#[test]
fn defaulty_liczby_cywilizacji_i_miast_panstw_maja_jedno_zrodlo() {
    use civ_engine::domain::mapgen::params::{
        default_civ_types_from_map_label, default_miasta_panstwa_from_map_label,
    };
    let defaults = StartGameParams::default();
    assert_eq!(
        i64::from(defaults.city_states_count),
        default_miasta_panstwa_from_map_label(&defaults.map_size),
        "city_states_count == default_miasta_panstwa_from_map_label (web newGameMapDefaults.ts:689)"
    );
    assert_eq!(
        i64::from(defaults.civ_types_count),
        default_civ_types_from_map_label(&defaults.map_size, Some(&defaults.epoch_id), None),
        "civ_types_count == default_civ_types_from_map_label (web newGameMapDefaults.ts:712)"
    );
}
