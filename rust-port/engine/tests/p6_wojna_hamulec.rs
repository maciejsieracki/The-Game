//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223: pomiar K4 (pelna nowa gra, ziarno 42, 40 tur) dla wojny z hamulca.
//!
//! Pomiar: nowa gra przez ustawienia kreatora (`StartGameParams`, `advanced.city_state_difficulty_override = "off"`)
//! i generator (`new_with_founded_start_city` zaklada pierwsze miasto gracza), a nie goła plansza.
//! Liczba deklaracji hamulca to proxy: liczba par w `brake_phase.at_war` (kazda deklaracja wpisuje pare).

use civ_engine::domain::diplomacy::RelationStatus;
use civ_engine::{PlayableGame, StartGameParams};

fn wizard_params() -> StartGameParams {
    let mut params = StartGameParams {
        civ_id: "rzymianie".to_owned(),
        civ_name: "Rzymianie".to_owned(),
        seed: 42,
        ..StartGameParams::default()
    };
    params.advanced.city_state_difficulty_override = Some("off".to_owned());
    params
}

/// Stan po `turns` turach pelnej nowej gry (ziarno 42): (pary w `at_war` hamulca, relacje o statusie War).
fn measure_after_turns(turns: u32) -> (usize, usize) {
    let mut game =
        PlayableGame::new_with_founded_start_city(wizard_params()).expect("nowa gra ziarno 42");
    for _ in 0..turns {
        game.advance_turn().expect("tura przechodzi");
    }
    let state = game.state();
    let brake_wars = state.war.brake_phase.at_war.len();
    let relation_wars = state
        .war
        .diplomacy
        .relations
        .values()
        .filter(|r| r.status == RelationStatus::War)
        .count();
    (brake_wars, relation_wars)
}

/// Pomiar K4 (dwa przebiegi, ta sama sciezka). Na obecnym stanie Rust: 0 deklaracji hamulca i 0 relacji War,
/// bo start Rust nie zaklada miast AI (29 graczy bez miast, `brake_phase.counters` puste przez 40 tur).
#[test]
fn pomiar_nowa_gra_ziarno_42_40_tur() {
    let first = measure_after_turns(40);
    let second = measure_after_turns(40);
    eprintln!(
        "POMIAR brake_phase.at_war={} relacje_war={} (przebieg 2: {:?})",
        first.0, first.1, second
    );
    assert_eq!(first, second, "dwa przebiegi daja ten sam stan");
}
