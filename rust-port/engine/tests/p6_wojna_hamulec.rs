//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223: pomiar K4 (nowa gra, ziarno 42, 40 tur) dla wojny z hamulca.
//!
//! Testy skutkow wojny (relacja War, traktaty, wojnaOdTury, przyczyna hamulec, pokoj, brak podwojnej
//! deklaracji) sa w `src/domain/playable.rs` (`brake_war_advance_tests`), bo id przez `advance_turn`
//! wymagaja prywatnego stanu `PlayableGame`.
//!
//! Pomiar: `advance_turn` nie zwraca raportu fazy, wiec liczba deklaracji hamulca jest proxy:
//! liczba par w `brake_phase.at_war` (kazda deklaracja wpisuje pare do tego zbioru).

use civ_engine::domain::diplomacy::RelationStatus;
use civ_engine::{PlayableGame, StartGameParams};

/// Stan po `turns` turach nowej gry (ziarno 42): (pary w `at_war` hamulca, relacje o statusie War).
fn measure_after_turns(turns: u32) -> (usize, usize) {
    let mut game = PlayableGame::new(StartGameParams {
        civ_id: "rzymianie".to_owned(),
        civ_name: "Rzymianie".to_owned(),
        seed: 42,
        ..StartGameParams::default()
    })
    .expect("nowa gra ziarno 42");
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
