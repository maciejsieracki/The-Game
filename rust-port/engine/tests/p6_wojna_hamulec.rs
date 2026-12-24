//! R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (runda 4): pomiar K4 i pelny zapis/odczyt sesji K5 dla wojny z hamulca.
//!
//! Sciezka produkcyjna: `PlayableGame::new(params)` + `found_first_city(None)` (wzor `tests/p6_sesja_ai_b.rs`).
//! Ta sciezka zaklada stolice gracza oraz miasta AI z planu klastra (przy ziarnie 42: 35 graczy w stanie,
//! 34 miasta poza graczem). `new_with_founded_start_city` NIE jest uzywana: to scenariusz testowy, ktory
//! pomija rywali i miasta AI, wiec nie nadaje sie do pomiaru wojen hamulca.
//!
//! Zrodlo zapisow wojny NIEZALEZNE od relacji: `set_war_start_meta` (brake_war_effects.rs) zapisuje `wojnaOdTury`
//! w `diplomacyPairMeta` w turze wypowiedzenia, a sync `at_war` z relacji tej wartosci nie zmienia. Zbior zapisow =
//! pary, ktorych `wojnaOdTury` zmienilo sie w danym `advance_turn`. Sojusznik dolaczony do wojny zapisuje
//! `wojnaOdTury` tak samo (`charge_ally_declaration`) i ma relacje War, wiec trafia do zbioru razem z hamulcem.
//! Kontrola: kazdy zapis musi miec relacje War w tej samej turze, a na koncu zbior zapisow = relacje War.

use std::collections::{BTreeMap, BTreeSet};

use civ_engine::domain::diplomacy::RelationStatus;
use civ_engine::domain::turn_war_dipl_steps::KEY_PAIR_META;
use civ_engine::{PlayableGame, StartGameParams};
use serde_json::Value;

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

/// `wojnaOdTury` per para z `diplomacyPairMeta` (klucz wiersza `"min-max"`, `write_pair_meta`).
fn wojna_od_tury(game: &PlayableGame) -> BTreeMap<Para, f64> {
    let rows: &[Value] = match game.state().war.opaque.get(KEY_PAIR_META) {
        Some(Value::Array(rows)) => rows,
        _ => &[],
    };
    let mut out = BTreeMap::new();
    for row in rows {
        let key = row.get(0).and_then(Value::as_str).expect("klucz pary");
        let (a, b) = key.split_once('-').expect("klucz pary typu min-max");
        let pair = ordered(a.parse().expect("id gracza"), b.parse().expect("id gracza"));
        if let Some(turn) = row
            .get(1)
            .and_then(|meta| meta.get("wojnaOdTury"))
            .and_then(Value::as_f64)
        {
            out.insert(pair, turn);
        }
    }
    out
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
    /// Pary, ktorym `wojnaOdTury` zmienilo sie w jakims `advance_turn` (zapis wypowiedzenia wojny).
    zapisy_wojny: BTreeSet<Para>,
    /// Zapisy, dla ktorych relacja nie byla `War` po tej samej turze: (tura, para).
    bez_relacji_war: Vec<(u32, Para)>,
    /// Pary w relacji `War` na koniec pomiaru.
    relacje_war: BTreeSet<Para>,
}

fn measure_after_turns(turns: u32) -> Pomiar {
    let mut game = production_game(42);
    let mut zapisy_wojny = BTreeSet::new();
    let mut bez_relacji_war = Vec::new();
    let mut poprzednio = wojna_od_tury(&game);
    for _ in 0..turns {
        game.advance_turn().expect("tura przechodzi");
        let teraz = wojna_od_tury(&game);
        let war_teraz = war_relation_pairs(&game);
        let tura = game.state().turn;
        for (pair, turn) in &teraz {
            if poprzednio.get(pair) != Some(turn) {
                zapisy_wojny.insert(*pair);
                if !war_teraz.contains(pair) {
                    bez_relacji_war.push((tura, *pair));
                }
            }
        }
        poprzednio = teraz;
    }
    Pomiar {
        zapisy_wojny,
        bez_relacji_war,
        relacje_war: war_relation_pairs(&game),
    }
}

/// K4: nowa gra, ziarno 42, 40 tur, produkcyjna sciezka. Co najmniej jeden zapis wojny z hamulca; kazdy zapis ma
/// relacje War w tej samej turze; zbior zapisow = zbior relacji War; dwa przebiegi daja identyczny stan.
///
/// Zakres asercji (runda 4, nit): rownosc `zapisy_wojny == relacje_war` na koncu zachodzi, gdy w 40 turach zadna
/// para wojny nie wrocila do pokoju. Zbior zapisow nie maleje, wiec pokoj w tym przebiegu zlamalby rownosc (asercja
/// wtedy padnie, a nie przejdzie po cichu). Dla ziarna 42 rownosc zachodzi (test zielony), wiec w tym przebiegu
/// pokoju nie bylo.
#[test]
fn k4_deklaracje_hamulca_maja_relacje_war_produkcja_40_tur() {
    let first = measure_after_turns(40);
    let second = measure_after_turns(40);
    eprintln!(
        "POMIAR K4 ziarno=42 tury=40 zapisy_wojny={} relacje_war={} pary={:?}",
        first.zapisy_wojny.len(),
        first.relacje_war.len(),
        first.zapisy_wojny
    );
    assert!(
        !first.zapisy_wojny.is_empty(),
        "co najmniej jeden zapis wojny (wojnaOdTury) w 40 turach"
    );
    assert!(
        first.bez_relacji_war.is_empty(),
        "kazdy zapis wojny ma relacje War w tej samej turze, brak: {:?}",
        first.bez_relacji_war
    );
    assert_eq!(
        first.zapisy_wojny, first.relacje_war,
        "zbior zapisow wojny = zbior relacji War"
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
        if !war_relation_pairs(&game).is_empty() {
            break;
        }
    }
    assert!(
        !wojna_od_tury(&game).is_empty(),
        "zapis wojny z hamulca (wojnaOdTury) przed zapisem"
    );
    assert!(
        !war_relation_pairs(&game).is_empty(),
        "relacja War przed zapisem"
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
    // Dziennik kart (`capture_events`, w tym karta wojny z hamulca) nie wchodzi do zapisu: `save_snapshot` i odczyt
    // zeruja go (jak web, gdzie `warEventLog` jest pamiecia sesji, nie czescia zapisu). Pelne porownanie stanu dotyczy
    // wiec stanu bez dziennika; sam dziennik po odczycie ma byc pusty.
    assert!(
        restored.state().capture_events.war_event_log.is_empty(),
        "dziennik kart pusty po odczycie"
    );
    let bez_dziennika = |state: &civ_engine::domain::playable::PlayableState| {
        let mut state = state.clone();
        state.capture_events = Default::default();
        state
    };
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
            bez_dziennika(restored.state()),
            bez_dziennika(game.state()),
            "pelny stan sesji (bez dziennika kart) po turze {step} po odczycie"
        );
    }
}
