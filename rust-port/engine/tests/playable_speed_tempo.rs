//! USTAW-SZYBKOSC-A: `params.speed` kreatora -> `tempo_gry` stanu gracza nowej sesji (web `main.ts:44488-44498`).
//! Koszty badan z `research-costs.json` (wartosci z webu, pin 07d2fbd72), nie z recznie wpisanych liczb.

use civ_engine::data::buildings_tech::{TechFile, Technologia};
use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::player::{tempo_gry_from_speed, PlayerRules};
use civ_engine::domain::Difficulty;

const TECH_JSON: &str = include_str!("../data/tech.json");

fn first_tech() -> Technologia {
    let file: TechFile = serde_json::from_str(TECH_JSON).expect("tech.json");
    file.technologie.into_iter().next().expect("tech")
}

fn game(speed: &str) -> PlayableGame {
    PlayableGame::new(StartGameParams {
        speed: speed.to_owned(),
        ..StartGameParams::default()
    })
    .expect("sesja")
}

#[test]
fn mapa_etykiet_jak_web_tempo_map() {
    assert_eq!(tempo_gry_from_speed("Szybka"), "szybka");
    assert_eq!(tempo_gry_from_speed("Normalna"), "standardowa");
    assert_eq!(tempo_gry_from_speed("Standardowa"), "standardowa");
    assert_eq!(tempo_gry_from_speed("Długa"), "dluga");
    assert_eq!(tempo_gry_from_speed("szybka"), "szybka");
    assert_eq!(tempo_gry_from_speed("dluga"), "dluga");
    assert_eq!(tempo_gry_from_speed("cokolwiek"), "standardowa");
    assert_eq!(tempo_gry_from_speed(""), "standardowa");
}

#[test]
fn nowa_sesja_ustawia_tempo_gry_z_params_speed() {
    for (speed, tempo) in [
        ("Szybka", "szybka"),
        ("Normalna", "standardowa"),
        ("Długa", "dluga"),
    ] {
        let st = game(speed).human_player_state().expect("stan gracza");
        assert_eq!(st.tempo_gry, tempo, "speed={speed}");
    }
}

#[test]
fn koszt_badania_wg_research_costs_dla_trzech_tempow() {
    let rules = PlayerRules::load().expect("rules");
    let tech = first_tech();
    let cost = |speed: &str| {
        let st = game(speed).human_player_state().unwrap();
        rules
            .scaled_research_cost(&tech, &st.tempo_gry, Difficulty::Normal)
            .expect("koszt")
    };
    let (szybka, normalna, dluga) = (cost("Szybka"), cost("Normalna"), cost("Długa"));
    // Web TEMPO_GRY: szybka 1.0, standardowa 2.0, dluga 4.0 (mnozniki wzgledem kosztu bazowego tabeli).
    assert_eq!(normalna, szybka * 2);
    assert_eq!(dluga, szybka * 4);
    // Normalna = tempo domyslne stanu poczatkowego (bez zmian wzgledem dotychczasowego zachowania).
    let domyslny = rules.create_player_state();
    assert_eq!(domyslny.tempo_gry, "standardowa");
    assert_eq!(
        normalna,
        rules
            .scaled_research_cost(&tech, &domyslny.tempo_gry, Difficulty::Normal)
            .unwrap()
    );
}

#[test]
fn tempo_nie_zmienia_pozostalych_pol_stanu_poczatkowego() {
    let rules = PlayerRules::load().expect("rules");
    let base = rules.create_player_state();
    let mut szybka = rules.create_player_state_for_speed("Szybka");
    assert_eq!(szybka.tempo_gry, "szybka");
    szybka.tempo_gry = base.tempo_gry.clone();
    assert_eq!(szybka, base);
}
