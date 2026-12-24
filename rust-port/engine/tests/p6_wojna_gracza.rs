//! R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: komenda `declare_war` gracza na produkcyjnej sciezce
//! (`PlayableGame::new` + `found_first_city(None)`), bez recznie wstawionych kontaktow w stanie gry:
//! kontakt powstaje z widzenia (`refresh_diplomatic_discovery`, web `updateDiplomaticDiscovery`).
//!
//! Wzorzec: web `playerDeclareWarOnOwner` (pin `07d2fbd72`, `gra/src/main.ts:13152-13186`).
//! Jedyna sztuczna czynnosc to wstawienie jednostki AI na sasiednim heksie jednostki gracza, zeby heks
//! wpadl w widzenie gracza; kontakt i tak liczy `current_visible` + `computeDiplomaticContacts`.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{BridgeErrorCode, BridgeRefusal};
use civ_engine::domain::ai_diplomacy_turn::pair_key;
use civ_engine::domain::diplomacy_truce::PairMetaWeb;
use civ_engine::domain::playable::MovementPoints;
use civ_engine::domain::player_war_session::{
    merge_discovered, read_discovered, PlayerWarError, PlayerWarRefusal, KEY_DISCOVERED_OWNERS,
};
use civ_engine::{
    PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind, PlayerId, PositionDto,
    StartGameParams, UnitId,
};
use serde_json::{Map, Value};
use std::collections::BTreeSet;

const SEED: u32 = 11;

/// Gra po zalozeniu stolicy (produkcyjny start), bez zadnych sztucznych kontaktow.
fn founded_game() -> PlayableGame {
    let mut game = PlayableGame::new(StartGameParams {
        seed: SEED,
        ..StartGameParams::default()
    })
    .expect("scenariusz startowy");
    game.found_first_city(None).expect("zalozenie stolicy");
    game
}

fn human_of(state: &PlayableState) -> PlayerId {
    state.players.iter().find(|p| p.is_human).expect("gracz").id
}

fn ai_of(state: &PlayableState) -> PlayerId {
    state.players.iter().find(|p| !p.is_human).expect("AI").id
}

/// Wstawia jednostke AI na pasywnym sasiednim heksie jednostki gracza. Heks jest w widzeniu gracza, wiec
/// kontakt powstaje z `current_visible`, a nie z recznego wpisu do sejwu.
fn with_visible_ai_unit(mut state: PlayableState) -> PlayableState {
    let human = human_of(&state);
    let ai = ai_of(&state);
    let own = state
        .units
        .iter()
        .find(|u| u.owner_id == human)
        .expect("jednostka gracza")
        .position;
    let passable = |pos: PositionDto| {
        state
            .map
            .tiles
            .iter()
            .any(|t| t.position == pos && t.passable)
    };
    let candidates = [
        (own.x() as i32 + 1, own.y() as i32),
        (own.x() as i32 - 1, own.y() as i32),
        (own.x() as i32, own.y() as i32 + 1),
        (own.x() as i32, own.y() as i32 - 1),
    ];
    let spot = candidates
        .iter()
        .filter(|(q, r)| *q >= 0 && *r >= 0)
        .map(|(q, r)| PositionDto::new(*q as u16, *r as u16))
        .find(|pos| {
            passable(*pos)
                && !state.units.iter().any(|u| u.position == *pos)
                && !state.cities.iter().any(|c| c.position == *pos)
        })
        .expect("wolny sasiedni heks");
    let next_id = state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1;
    state.units.push(PlayableUnit {
        id: UnitId::new(next_id),
        owner_id: ai,
        kind: PlayableUnitKind::Warrior,
        position: spot,
        movement: MovementPoints::from(1_u8),
        movement_max: MovementPoints::from(1_u8),
        selected: false,
    });
    state
}

fn pair_meta_rows(state: &PlayableState) -> Vec<Value> {
    match state.war.opaque.get("diplomacyPairMeta") {
        Some(Value::Array(rows)) => rows.clone(),
        _ => Vec::new(),
    }
}

#[test]
fn bez_kontaktu_odmowa_bez_zmiany_stanu() {
    let mut game = founded_game();
    let before = game.state().clone();
    let human = human_of(game.state()).get();
    let ai = ai_of(game.state()).get();
    let err = game
        .declare_war(human, ai)
        .expect_err("brak kontaktu musi odmowic");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::NoContact));
    assert_eq!(game.state(), &before, "odmowa nie zmienia stanu");
}

#[test]
fn traktat_pokoju_odmawia_bez_zmiany_stanu() {
    // Web `isPeaceLockedBetween` -> `isPeaceTreatyLocked` (`peaceUntilTurn` w `diplomacyPairMeta`).
    let mut state = with_visible_ai_unit(founded_game().state().clone());
    let human = human_of(&state).get() as i64;
    let ai = ai_of(&state).get() as i64;
    let meta = PairMetaWeb {
        peace_until_turn: Some(1000.0),
        ..PairMetaWeb::default()
    };
    let (lo, hi) = (human.min(ai), human.max(ai));
    state.war.opaque.insert(
        "diplomacyPairMeta".to_owned(),
        serde_json::json!([[
            format!("{lo}-{hi}"),
            serde_json::to_value(&meta).expect("meta")
        ]]),
    );
    let before = state.clone();
    let mut game = PlayableGame::from_state(state);
    let err = game
        .declare_war(human as u64, ai as u64)
        .expect_err("traktat pokoju musi odmowic");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::PeaceLocked));
    assert_eq!(game.state(), &before, "odmowa pokoju nie zmienia stanu");
    let refusal = bridge::BridgeError::from(err);
    assert_eq!(refusal.refusal, Some(BridgeRefusal::PeaceLocked));
}

#[test]
fn odmowa_braku_kontaktu_ma_kod_maszynowy_w_moscie() {
    let err = bridge::BridgeError::from(PlayerWarError::Refused(PlayerWarRefusal::NoContact));
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    assert_eq!(err.refusal, Some(BridgeRefusal::NoContact));
    let json = serde_json::to_value(&err).expect("json");
    assert_eq!(json["refusal"], "no_contact");
    let peace = bridge::BridgeError::from(PlayerWarError::Refused(PlayerWarRefusal::PeaceLocked));
    assert_eq!(peace.refusal, Some(BridgeRefusal::PeaceLocked));
    let plain = bridge::BridgeError::engine_rejected("x");
    assert!(
        serde_json::to_value(&plain)
            .expect("json")
            .get("refusal")
            .is_none(),
        "bez odmowy pole nie pojawia sie w JSON"
    );
}

#[test]
fn deklarujacy_inny_niz_aktywny_fotel_jest_odrzucony_jawnie() {
    let mut game = founded_game();
    let before = game.state().clone();
    let human = human_of(game.state()).get();
    let ai = ai_of(game.state()).get();
    let err = game
        .declare_war(ai, human)
        .expect_err("web wola wylacznie ME()");
    assert!(matches!(err, PlayerWarError::Rejected(_)), "{err:?}");
    assert_eq!(game.state(), &before);
}

#[test]
fn nieznany_wlasciciel_jest_odrzucony_jawnie() {
    let mut game = founded_game();
    let human = human_of(game.state()).get();
    let err = game
        .declare_war(human, 9_999)
        .expect_err("nieistniejacy wlasciciel");
    assert!(matches!(err, PlayerWarError::Rejected(_)), "{err:?}");
}

#[test]
fn kontakt_z_widzenia_pozwala_wypowiedziec_wojne() {
    let founded = founded_game();
    let state = with_visible_ai_unit(founded.state().clone());
    let human = human_of(&state);
    let ai = ai_of(&state);
    let mut game = PlayableGame::from_state(state);

    let discovered = game
        .refresh_diplomatic_discovery()
        .expect("odswiezenie kontaktow");
    assert!(discovered, "AI wpada w widzenie gracza: nowy kontakt");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "kontakt zapisany trwale dla fotela gracza"
    );

    game.declare_war(human.get(), ai.get())
        .expect("z kontaktem wypowiedzenie przechodzi");

    let state = game.state();
    assert!(
        state
            .war
            .brake_phase
            .at_war
            .contains(&pair_key(human.get() as i64, ai.get() as i64)),
        "relacja wojny ustawiona po wypowiedzeniu"
    );
    let rows = pair_meta_rows(state);
    assert!(
        rows.iter().any(|row| row
            .get(1)
            .and_then(|m| m.get("extra"))
            .and_then(|e| e.get("ostatniePrzewinienieWobecNas"))
            .is_some()
            || row.to_string().contains("ostatniePrzewinienieWobecNas")),
        "krok (a): przewinienie zapisane w meta pary (bez odwetu)"
    );
    assert!(
        !state.capture_events.war_event_log.is_empty(),
        "karta wydarzenia wojny zapisana"
    );
}

#[test]
fn zapis_i_odczyt_kontaktow_w_ksztalcie_webu() {
    let mut opaque = Map::new();
    let a: BTreeSet<i64> = [2, 3].into_iter().collect();
    assert!(merge_discovered(&mut opaque, 1, &a).expect("dopisanie"));
    assert!(!merge_discovered(&mut opaque, 1, &a).expect("bez zmian"));
    let b: BTreeSet<i64> = [4].into_iter().collect();
    assert!(merge_discovered(&mut opaque, 1, &b).expect("suma"));
    assert_eq!(
        opaque.get(KEY_DISCOVERED_OWNERS),
        Some(&serde_json::json!([[1, [2, 3, 4]]]))
    );
    assert_eq!(
        read_discovered(&opaque, 1).expect("odczyt"),
        [2, 3, 4].into_iter().collect()
    );
    assert!(read_discovered(&opaque, 5).expect("inny fotel").is_empty());
    let zly = serde_json::json!("nie-tablica");
    let mut bad = Map::new();
    bad.insert(KEY_DISCOVERED_OWNERS.to_owned(), zly);
    assert!(
        read_discovered(&bad, 1).is_err(),
        "zly ksztalt nie jest cichym zerem"
    );
}
