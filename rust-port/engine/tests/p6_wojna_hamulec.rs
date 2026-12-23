//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (runda 3): pomiar K4 i pelny zapis/odczyt sesji K5 dla wojny z hamulca.
//!
//! Sciezka produkcyjna: `PlayableGame::new(params)` + `found_first_city(None)` (wzor `tests/p6_sesja_ai_b.rs`).
//! Ta sciezka zaklada stolice gracza oraz miasta AI z planu klastra (przy ziarnie 42: 35 graczy w stanie,
//! 34 miasta poza graczem). `new_with_founded_start_city` NIE jest uzywana: to scenariusz testowy, ktory
//! pomija rywali i miasta AI, wiec nie nadaje sie do pomiaru wojen hamulca.
//!
//! Liczba deklaracji hamulca = pary w `brake_phase.at_war` (kazda deklaracja wpisuje pare). Liczba relacji War
//! = relacje o statusie `War` w `diplomacy.relations`. Zgodnosc: oba zbiory par sa rowne.

use std::collections::BTreeSet;

use civ_engine::domain::diplomacy::RelationStatus;
use civ_engine::{PlayableGame, StartGameParams};

type Para = (u64, u64);

fn wizard_params(seed: u32) -> StartGameParams {
    let mut params = StartGameParams {
        civ_id: "rzymianie".to_owned(),
        civ_name: "Rzymianie".to_owned(),
        seed,
        ..StartGameParams::default()
    };
    params.advanced.city_state_difficulty_override = Some("off".to_owned());
    params
}

/// Nowa gra przez produkcyjna sciezke: nowa sesja z kreatora + zalozenie pierwszego miasta gracza.
fn production_game(seed: u32) -> PlayableGame {
    let mut game = PlayableGame::new(wizard_params(seed)).expect("nowa gra");
    game.found_first_city(None).expect("pierwsze miasto gracza");
    game
}

fn ordered(a: u64, b: u64) -> Para {
    if a <= b {
        (a, b)
    } else {
        (b, a)
    }
}

/// Pary z deklaracji hamulca (`brake_phase.at_war`, klucze `(i64, i64)`).
fn declared_pairs(game: &PlayableGame) -> BTreeSet<Para> {
    game.state()
        .war
        .brake_phase
        .at_war
        .iter()
        .map(|&(a, b)| ordered(a as u64, b as u64))
        .collect()
}

/// Pary, ktore w `diplomacy.relations` maja status `War`.
fn war_relation_pairs(game: &PlayableGame) -> BTreeSet<Para> {
    game.state()
        .war
        .diplomacy
        .relations
        .iter()
        .filter(|(_, relation)| relation.status == RelationStatus::War)
        .map(|(pair, _)| ordered(pair.first.get(), pair.second.get()))
        .collect()
}

#[derive(Debug, PartialEq, Eq)]
struct Pomiar {
    deklaracje: BTreeSet<Para>,
    relacje_war: BTreeSet<Para>,
}

fn measure_after_turns(turns: u32) -> Pomiar {
    let mut game = production_game(42);
    for _ in 0..turns {
        game.advance_turn().expect("tura przechodzi");
    }
    Pomiar {
        deklaracje: declared_pairs(&game),
        relacje_war: war_relation_pairs(&game),
    }
}

/// K4: nowa gra, ziarno 42, 40 tur, produkcyjna sciezka. Co najmniej jedna wojna z hamulca; kazda para z
/// deklaracji ma relacje War i nie ma innych relacji War; dwa przebiegi daja identyczny stan.
#[test]
fn k4_deklaracje_hamulca_maja_relacje_war_produkcja_40_tur() {
    let first = measure_after_turns(40);
    let second = measure_after_turns(40);
    eprintln!(
        "POMIAR K4 ziarno=42 tury=40 deklaracje_hamulca={} relacje_war={} pary={:?}",
        first.deklaracje.len(),
        first.relacje_war.len(),
        first.deklaracje
    );
    assert!(
        !first.deklaracje.is_empty(),
        "co najmniej jedna wojna z hamulca w 40 turach"
    );
    assert_eq!(
        first.deklaracje, first.relacje_war,
        "zbior par z deklaracji hamulca = zbior relacji War"
    );
    assert_eq!(first, second, "dwa przebiegi daja identyczny stan");
}

/// K5: pelny zapis (`save_json`) i odczyt (`load_json`) sesji w trakcie wojny z hamulca. Kolejne tury po odczycie
/// daja ten sam stan co przebieg bez zapisu.
#[test]
fn k5_zapis_i_odczyt_sesji_w_trakcie_wojny_z_hamulca() {
    let mut game = production_game(42);
    for _ in 0..40 {
        game.advance_turn().expect("tura przechodzi");
        if !game.state().war.brake_phase.at_war.is_empty() {
            break;
        }
    }
    assert!(
        !declared_pairs(&game).is_empty(),
        "wojna z hamulca istnieje przed zapisem"
    );
    let text = game.save_json().expect("zapis sesji w trakcie wojny");
    let (mut restored, _report) = PlayableGame::load_json(&text).expect("odczyt sesji");
    assert_eq!(restored.state().turn, game.state().turn, "tura po odczycie");
    assert_eq!(
        restored.state().war,
        game.state().war,
        "stan wojny po odczycie rowny zapisowi"
    );
    assert_eq!(
        war_relation_pairs(&restored),
        war_relation_pairs(&game),
        "relacje War po odczycie"
    );
    for step in 1..=5 {
        game.advance_turn().expect("tura bez zapisu");
        restored.advance_turn().expect("tura po odczycie");
        assert_eq!(
            restored.state().turn,
            game.state().turn,
            "tura {step} po odczycie"
        );
        assert_eq!(
            restored.state().war,
            game.state().war,
            "stan wojny po turze {step} po odczycie"
        );
        assert_eq!(
            restored.state(),
            game.state(),
            "pelny stan sesji po turze {step} po odczycie"
        );
    }
    assert_eq!(
        war_relation_pairs(&restored),
        declared_pairs(&restored),
        "wojna z hamulca po odczycie nadal zgodna z relacjami"
    );
}
