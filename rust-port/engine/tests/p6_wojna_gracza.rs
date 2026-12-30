//! D6-52: the player's `declare_war` command on the production path
//! (`PlayableGame::new` + `found_first_city(None)`), with no hand-inserted contacts in the game state:
//! the contact comes from the vision (`refresh_diplomatic_discovery`, web `updateDiplomaticDiscovery`).
//!
//! Wzorzec: web `playerDeclareWarOnOwner` (pin `07d2fbd72`, `gra/src/main.ts:13152-13186`).
//! The only artificial step is placing an AI unit on a neighbouring hex of the player's unit, so that the hex
//! falls into the player's view; the contact is computed anyway by `current_visible` + `computeDiplomaticContacts`.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{BridgeErrorCode, BridgeRefusal, CivEngineAdapter, EngineCommand, EnginePort};
use civ_engine::domain::ai_diplomacy_turn::pair_key;
use civ_engine::domain::ai_turn_profile::objective_power_by_owner;
use civ_engine::domain::credibility::{CredibilityEvent, CredibilityParams, CredibilityRegistry};
use civ_engine::domain::diplomacy::{
    apply_diplomatic_event_with_params, ActiveDeal, CivilizationPair, DiplomacyParams,
    DiplomaticEvent, TreatyKind,
};
use civ_engine::domain::diplomacy_aggressor::{aggressor_params, AggressorEngineState};
use civ_engine::domain::diplomacy_player_war::n2_values;
use civ_engine::domain::diplomacy_truce::PairMetaWeb;
use civ_engine::domain::eliminacja::{eliminate_owner, read_eliminated, KEY_ELIMINATED_OWNERS};
use civ_engine::domain::playable::{MovementPoints, PlayableFogSession};
use civ_engine::domain::player_war_session::{
    contacts_from_visibility, merge_discovered, merge_established, migrate_contacts_on_load,
    read_discovered, read_established, refresh_discovered, PlayerWarError, PlayerWarRefusal,
    KEY_CONTACT_ESTABLISHED, KEY_DISCOVERED_OWNERS,
};
use civ_engine::domain::turn_war_inputs::web_owner_id;
use civ_engine::domain::turn_war_pipeline::WarTurnInputs;
use civ_engine::domain::types::Difficulty;
use civ_engine::{
    PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind, PlayerId, PositionDto,
    StartGameParams, UnitId,
};
use serde_json::{json, Map, Value};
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
    state
        .players
        .iter()
        .find(|p| p.is_human)
        .expect("player")
        .id
}

fn ai_of(state: &PlayableState) -> PlayerId {
    state.players.iter().find(|p| !p.is_human).expect("AI").id
}

/// Places an AI unit on a passive neighbouring hex of the player's unit. The hex is in the player's view, so
/// the contact comes from `current_visible`, not from a manual save entry.
fn with_visible_ai_unit(state: PlayableState) -> PlayableState {
    let ai = ai_of(&state);
    with_visible_unit_of(state, ai)
}

/// Jak [`with_visible_ai_unit`] dla dowolnego wlasciciela AI (drugi rywal w scenariuszach z dwoma kontaktami).
fn with_visible_unit_of(mut state: PlayableState, ai: PlayerId) -> PlayableState {
    let human = human_of(&state);
    let own = state
        .units
        .iter()
        .find(|u| u.owner_id == human)
        .expect("player unit")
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

/// Objective power of one owner (web `objectivePowerForOwner`, the input of the military ratio).
fn objective_power(state: &PlayableState, owner: PlayerId) -> f64 {
    objective_power_by_owner(state)
        .expect("objective power")
        .get(&(owner.get() as i64))
        .copied()
        .unwrap_or(0.0)
}

/// Adds one AI warrior on the first free passable hex (no city, no unit). Only the objective power matters here.
fn add_ai_warrior(state: &mut PlayableState, owner: PlayerId) {
    let spot = state
        .map
        .tiles
        .iter()
        .find(|t| {
            t.passable
                && !state.units.iter().any(|u| u.position == t.position)
                && !state.cities.iter().any(|c| c.position == t.position)
        })
        .map(|t| t.position)
        .expect("free hex");
    let next_id = state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1;
    state.units.push(PlayableUnit {
        id: UnitId::new(next_id),
        owner_id: owner,
        kind: PlayableUnitKind::Warrior,
        position: spot,
        movement: MovementPoints::from(1_u8),
        movement_max: MovementPoints::from(1_u8),
        selected: false,
    });
}

fn pair_meta_rows(state: &PlayableState) -> Vec<Value> {
    match state.war.opaque.get("diplomacyPairMeta") {
        Some(Value::Array(rows)) => rows.clone(),
        _ => Vec::new(),
    }
}

#[test]
fn no_contact_refusal_without_state_change() {
    let mut game = founded_game();
    let before = game.state().clone();
    let human = human_of(game.state()).get();
    let ai = ai_of(game.state()).get();
    let err = game
        .declare_war(human, ai)
        .expect_err("no contact must refuse");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::NoContact));
    assert_eq!(game.state(), &before, "refusal does not change state");
}

#[test]
fn peace_treaty_refuses_without_state_change() {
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
    assert_eq!(game.state(), &before, "peace refusal does not change state");
    let refusal = bridge::BridgeError::from(err);
    assert_eq!(refusal.refusal, Some(BridgeRefusal::PeaceLocked));
}

#[test]
fn no_contact_refusal_machine_code_in_bridge() {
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
fn contact_from_vision_allows_declaration() {
    let founded = founded_game();
    let state = with_visible_ai_unit(founded.state().clone());
    let human = human_of(&state);
    let ai = ai_of(&state);
    let mut game = PlayableGame::from_state(state);

    let discovered = game
        .refresh_diplomatic_discovery()
        .expect("odswiezenie kontaktow");
    assert!(discovered, "AI enters the player's vision: new contact");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "contact saved permanently for the player seat"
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
        "war relation set after the declaration"
    );
    let rows = pair_meta_rows(state);
    assert!(
        rows.iter().any(|row| row
            .get(1)
            .and_then(|m| m.get("ostatniePrzewinienieWobecNas"))
            .is_some()),
        "krok (a): przewinienie zapisane w meta pary (klucz plaski, PairMetaWeb::extra)"
    );
    assert!(
        !state.capture_events.war_event_log.is_empty(),
        "karta wydarzenia wojny zapisana"
    );
}

#[test]
fn contacts_save_load_web_shape() {
    let mut opaque = Map::new();
    let a: BTreeSet<i64> = [2, 3].into_iter().collect();
    assert!(merge_discovered(&mut opaque, 1, &a).expect("dopisanie"));
    assert!(!merge_discovered(&mut opaque, 1, &a).expect("bez zmian"));
    let b: BTreeSet<i64> = [4].into_iter().collect();
    assert!(merge_discovered(&mut opaque, 1, &b).expect("suma"));
    // Save in WEB numbering (player = 0, AI rust 2,3,4 = web 1,2,3; web `[[humanId,[ownerIds]]]`, main.ts:37307).
    assert_eq!(
        opaque.get(KEY_DISCOVERED_OWNERS),
        Some(&serde_json::json!([[0, [1, 2, 3]]]))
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

/// Game after founding the capital, with the contact created in a REAL turn: an AI unit stands in the player's view,
/// a kontakt powstaje dopiero przy zakonczeniu tury (web `refreshFog` po koncu tury), nie przy wstawieniu.
fn game_with_contact_from_turn() -> (PlayableGame, PlayerId, PlayerId) {
    game_with_contact_from_turn_setup(|_, _, _| {})
}

/// Jak [`game_with_contact_from_turn`], z dodatkowa konfiguracja stanu przed pierwsza tura.
fn game_with_contact_from_turn_setup(
    setup: impl FnOnce(&mut PlayableState, PlayerId, PlayerId),
) -> (PlayableGame, PlayerId, PlayerId) {
    let mut state = with_visible_ai_unit(founded_game().state().clone());
    let human = human_of(&state);
    let ai = ai_of(&state);
    setup(&mut state, human, ai);
    // The AI contact is asserted after the turn (web `refreshFog` at the end of the turn). The test does not assume
    // that the save was empty before the turn: founding the capital may already have refreshed the contacts.
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("koniec tury");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "koniec tury odswieza kontakty (web refreshFog po turze)"
    );
    (game, human, ai)
}

/// True when the web-shape save `[[humanId,[ownerIds...]]]` under `key` lists `owner` for the player seat (web 0).
fn nested_save_lists_owner(opaque: &Map<String, Value>, key: &str, owner: i64) -> bool {
    opaque
        .get(key)
        .and_then(Value::as_array)
        .and_then(|rows| rows.iter().find(|row| row[0] == json!(0)))
        .and_then(|row| row[1].as_array())
        .is_some_and(|owners| owners.contains(&json!(owner)))
}

#[test]
fn nested_contact_save_survives_turn_and_war_phase_reads_it() {
    // Round 3 item 11: contacts are saved in the web shape `[[humanId,[ownerIds]]]` (main.ts:37305-37314) and must
    // survive `advance_turn`. The war phase of a turn takes its contacts from that nested save
    // (`WarTurnInputs::from_playable`, turn_war_pipeline.rs), so the contact saved in turn 1 must reach the war
    // phase of turn 2 and the declaration after it.
    let (mut game, human, ai) = game_with_contact_from_turn();
    let (web_ai, ai_i64, human_i64) = (
        web_owner_id(ai.get() as i64),
        ai.get() as i64,
        human.get() as i64,
    );
    assert!(
        nested_save_lists_owner(&game.state().war.opaque, KEY_DISCOVERED_OWNERS, web_ai),
        "discovered contacts are saved nested after turn 1"
    );
    assert!(
        nested_save_lists_owner(&game.state().war.opaque, KEY_CONTACT_ESTABLISHED, web_ai),
        "formal contacts are saved nested after turn 1"
    );

    let before_turn2 = game.state().clone();
    game.advance_turn().expect("turn 2");
    let opaque = &game.state().war.opaque;
    assert!(
        read_discovered(opaque, human_i64)
            .expect("sejw odkrytych")
            .contains(&ai_i64),
        "discovered contact survives the turn"
    );
    assert!(
        read_established(opaque, human_i64)
            .expect("sejw formalnych")
            .contains(&ai_i64),
        "formal contact survives the turn"
    );
    assert!(
        nested_save_lists_owner(opaque, KEY_DISCOVERED_OWNERS, web_ai),
        "the save stays in the nested web shape after the turn"
    );
    let war_phase_inputs =
        WarTurnInputs::from_playable(&before_turn2, &before_turn2.war).expect("war phase inputs");
    assert!(
        war_phase_inputs.contacts.contains(&ai_i64),
        "the war phase of turn 2 reads the contact from the nested save"
    );

    game.declare_war(human.get(), ai.get())
        .expect("declaration after the turn, contact from the nested save");
}

#[test]
fn bridge_declare_war_on_turn_contact() {
    // K1: komenda mostu (CivEngineAdapter::execute) na produkcyjnej sciezce, kontakt z tury.
    let (game, human, ai) = game_with_contact_from_turn();
    let mut adapter = CivEngineAdapter::from_game(game);
    adapter
        .execute(EngineCommand::DeclareWar {
            declarer: human.get(),
            target: ai.get(),
        })
        .expect("most przyjmuje wypowiedzenie z kontaktem");
    assert!(
        adapter
            .state()
            .war
            .brake_phase
            .at_war
            .contains(&pair_key(human.get() as i64, ai.get() as i64)),
        "bridge sets the war relation"
    );
}

#[test]
fn bridge_no_contact_refusal_keeps_state_via_adapter() {
    let founded = founded_game();
    let human = human_of(founded.state()).get();
    let ai = ai_of(founded.state()).get();
    let before = founded.state().clone();
    let mut adapter = CivEngineAdapter::from_game(founded);
    let err = adapter
        .execute(EngineCommand::DeclareWar {
            declarer: human,
            target: ai,
        })
        .expect_err("no contact");
    assert_eq!(err.refusal, Some(BridgeRefusal::NoContact));
    assert_eq!(
        adapter.state(),
        &before,
        "odmowa przez most bez zmiany stanu"
    );
}

#[test]
fn second_declaration_while_at_war_is_rejected_without_state_change() {
    // K5 (pair already at war). Web never reaches this call from the player path: `withPlayerWarConsent`
    // (main.ts:13266-13270) skips the declaration when `playerIsAtWarWith`. The bridge therefore rejects the
    // second command explicitly with its own refusal code, and the whole state stays identical, both within the
    // same turn and after the next turn (no new war card, no penalty, no aggressor flag change).
    let (mut game, human, ai) = game_with_contact_from_turn();
    game.declare_war(human.get(), ai.get())
        .expect("pierwsze wypowiedzenie");
    let after_first = game.state().clone();

    let err = game
        .declare_war(human.get(), ai.get())
        .expect_err("druga komenda w tej samej turze");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::AlreadyAtWar));
    assert_eq!(game.state(), &after_first, "ta sama tura: stan bez zmian");

    game.advance_turn().expect("tura po wypowiedzeniu");
    let after_turn = game.state().clone();
    let err = game
        .declare_war(human.get(), ai.get())
        .expect_err("second command in the next turn");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::AlreadyAtWar));
    assert_eq!(game.state(), &after_turn, "next turn: state unchanged");
    assert_eq!(
        game.state()
            .war
            .diplomacy
            .relation(human, ai)
            .map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "relacja pozostaje wojna"
    );
}

#[test]
fn barbarian_target_is_rejected_at_the_wire_and_by_the_engine() {
    // K5 (barbarian target). Web barbarians have owner id -1 (BARBARIAN_OWNER_ID, gra/src/game/barbarians.ts:51).
    // The bridge carries owner ids as u64, so the wire form rejects a -1 target before the engine runs. The engine
    // also rejects any target id that is not a player of PlayableState (barbarians are not stored there).
    let wire =
        serde_json::from_str::<EngineCommand>(r#"{"kind":"declare_war","declarer":1,"target":-1}"#);
    assert!(
        wire.is_err(),
        "cel -1 (barbarzynca) nie przechodzi przez most"
    );

    let mut game = founded_game();
    let human = human_of(game.state()).get();
    let before = game.state().clone();
    let err = game
        .declare_war(human, u64::from(u32::MAX))
        .expect_err("cel spoza listy wlascicieli");
    assert!(matches!(err, PlayerWarError::Rejected(_)), "{err:?}");
    assert_eq!(game.state(), &before, "odmowa bez zmiany stanu");
}

#[test]
fn ally_of_victim_refusing_breaks_alliance_in_game() {
    // K2 (b') in the game, through `PlayableGame::declare_war` (web `applyAllianceObligationsOnWar`, main.ts:23867,
    // then `finalizeAllianceObligationRefusals`, main.ts:23821-23857). The victim has a full alliance with a third AI.
    // In this scenario the ally does not join. The start is before turn 40, so the R1 gate (web
    // `interCivWarBlockedForAi`, main.ts:23739) skips the ally; the web still counts it as a refusal, because
    // `finalizeAllianceObligationRefusals` covers every obligated ally that did not join. The honour branch
    // (`aiHonorsAllianceWarObligation` returning false) is NOT exercised by this test. The port then
    // (1) keeps the ally out of the war (relation with the declarer is not war, no join card), (2) appends
    // the N4 credibility event `odmowa_obowiazku_sojuszu` for the ally, (3) writes `ostatniePrzewinienieWobecNas`
    // for the ally-victim pair, and (4) removes the broken alliance (`treatiesBrokenByRefusal`).
    let founded = founded_game();
    let human = human_of(founded.state());
    let ais: Vec<PlayerId> = founded
        .state()
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| p.id)
        .collect();
    assert!(ais.len() >= 2, "start scenario has at least two AI owners");
    let (victim, ally) = (ais[0], ais[1]);
    let mut state =
        with_visible_unit_of(with_visible_unit_of(founded.state().clone(), victim), ally);
    state.war.diplomacy.add_deal(ActiveDeal::new(
        TreatyKind::FullAlliance,
        victim,
        ally,
        1,
        None,
    ));
    let mut game = PlayableGame::from_state(state);
    game.advance_turn()
        .expect("end of turn with the contact to the victim");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(victim.get() as i64)),
        "the victim contact is created in a real turn"
    );
    assert_eq!(
        game.state().war.diplomacy.deals.len(),
        1,
        "sojusz przed wypowiedzeniem"
    );

    game.declare_war(human.get(), victim.get())
        .expect("declaration of war on the victim");

    assert_eq!(
        game.state()
            .war
            .diplomacy
            .relation(human, victim)
            .map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "relacja deklarujacy-ofiara jest wojna"
    );
    assert_ne!(
        game.state()
            .war
            .diplomacy
            .relation(ally, human)
            .map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "the ally refuses, so it does not join the war with the player"
    );
    let cred =
        CredibilityRegistry::from_meta(&game.state().war.opaque).expect("credibility registry");
    assert!(
        cred.events_of(ally.get() as i64)
            .iter()
            .any(|e| e.typ == CredibilityEvent::OdmowaObowiazkuSojuszu),
        "N4 odmowa obowiazku sojuszu zapisana dla sojusznika"
    );
    let pair_row = pair_meta_rows(game.state())
        .into_iter()
        .find(|row| row[0] == Value::String(pair_row_key(ally, victim)))
        .expect("wpis pary sojusznik-ofiara");
    assert_eq!(
        pair_row[1]["ostatniePrzewinienieWobecNas"]["typ"],
        json!("odmowa_obowiazku_sojuszu"),
        "ostatnie przewinienie pary sojusznik-ofiara"
    );
    assert!(
        game.state().war.diplomacy.deals.is_empty(),
        "sojusz zerwany przez odmowe (treatiesBrokenByRefusal)"
    );
}

#[test]
fn ally_of_victim_joins_war_with_player_in_game() {
    // K2 (b') in the game, the other branch: web `joinAllyToWar` (main.ts:23797) through `PlayableGame::declare_war`.
    // The victim's ally honours the obligation (web `aiHonorsAllianceWarObligation`: military ratio >= 0.55, no
    // active war, trust of the ally towards the requesting party, the victim, >= 20; the scenario sets 60).
    // Expected: (1) the ally joins the war with the declarer, so the relation ally-player is war; (2) the card
    // `war-{turn}-{ally}-{player}` (web `recordWarDeclarationEvent(ally, player)`, main.ts:23817) names the ally as
    // the declarer; (3) the ally gets the P5 credibility event `PomocSojusznikowiRealna` (P5) and no N4 refusal;
    // (4) the second side, the victim, is at war with the player; (5) the victim-ally alliance survives, because
    // nobody refused; (6) the ally's pact with the player breaks with the AI penalty `zlamana_obietnica_ai`
    // (web `breakTreatiesOnWar(ally, player, isMe(ally) = false)`, main.ts:23797-23803 and 23688-23702).
    let founded = founded_game();
    let human = human_of(founded.state());
    let ais: Vec<PlayerId> = founded
        .state()
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| p.id)
        .collect();
    assert!(ais.len() >= 2, "start scenario has at least two AI owners");
    let (victim, ally) = (ais[0], ais[1]);
    let mut state =
        with_visible_unit_of(with_visible_unit_of(founded.state().clone(), victim), ally);
    state.war.diplomacy.add_deal(ActiveDeal::new(
        TreatyKind::FullAlliance,
        victim,
        ally,
        1,
        None,
    ));
    // Pact between the ally and the player: web `breakTreatiesOnWar(ally, must = player, false)` breaks it on the join,
    // with the AI penalty (`zlamana_obietnica_ai`). Relation at peace with trust 20 before the declaration.
    state.war.diplomacy.set_relation(
        CivilizationPair::new(human, ally),
        civ_engine::domain::diplomacy::Relation::new(
            20.0,
            0.0,
            civ_engine::domain::diplomacy::RelationStatus::Peace,
        ),
    );
    state
        .war
        .diplomacy
        .add_deal(ActiveDeal::new(TreatyKind::Nap, human, ally, 1, None));
    // Web `interCivWarBlockedForAi` (main.ts:23739) gates every AI join until turn 40 (R1, `isInterCivWarOpenAtTurn`):
    // the join is only reachable from turn 40, so the scenario starts there.
    state.turn = 40;
    // Honour inputs (web `buildAllianceWarObligationCtx`, main.ts:23775+): `requestingAlly` is the victim here
    // (`must == attacker`, so the requesting party is the victim), and the trust towards it must reach 20.
    state.war.diplomacy.ensure_relation(ally, victim).trust = 60.0;
    // Military ratio = power(ally) / power(must), and `must` is the declarer (the player). Raise the ally's
    // objective power to at least the player's, which clears both honour thresholds (0.55 and peaceful 0.75).
    let human_power = objective_power(&state, human);
    let mut added = 0;
    while objective_power(&state, ally) < human_power {
        assert!(added < 30, "ally power cannot reach the player's power");
        add_ai_warrior(&mut state, ally);
        added += 1;
    }
    let mut game = PlayableGame::from_state(state);
    game.advance_turn()
        .expect("end of turn with the contact to the victim");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(victim.get() as i64)),
        "the victim contact is created in a real turn"
    );
    assert!(
        objective_power(game.state(), ally) >= 0.75 * objective_power(game.state(), human),
        "honour input: military ratio of the ally reaches the peaceful threshold (0.75)"
    );

    let przed_pakt = game
        .state()
        .war
        .diplomacy
        .relation(ally, human)
        .cloned()
        .expect("relation of the ally-player pact before the declaration");
    game.declare_war(human.get(), victim.get())
        .expect("declaration of war on the victim");

    let st = game.state();
    let (web_ally, web_human) = (
        web_owner_id(ally.get() as i64),
        web_owner_id(human.get() as i64),
    );
    assert_eq!(
        st.war.diplomacy.relation(human, ally).map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "(1) the ally joins the war with the player (relation in both directions)"
    );
    assert_eq!(
        st.war.diplomacy.relation(ally, human).map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
    );
    let card_id = format!("war-{}-{}-{}", st.turn, web_ally, web_human);
    let card = st
        .capture_events
        .war_event_log
        .iter()
        .find(|e| e.id == card_id)
        .unwrap_or_else(|| panic!("(2) join card {card_id} missing"));
    assert_eq!(card.title, format!("owner{web_ally} wypowiedziało wojnę")); // i18n-allow: web card text (game data, main.ts:10753)
    assert_eq!(
        st.capture_events
            .war_event_log
            .iter()
            .filter(|e| e.id == card_id)
            .count(),
        1,
        "card recorded once"
    );
    let cred = CredibilityRegistry::from_meta(&st.war.opaque).expect("credibility registry");
    assert!(
        cred.events_of(ally.get() as i64)
            .iter()
            .any(|e| e.typ == CredibilityEvent::PomocSojusznikowiRealna),
        "(3) P5 help-ally credibility event recorded for the joining ally"
    );
    assert!(
        !cred
            .events_of(ally.get() as i64)
            .iter()
            .any(|e| e.typ == CredibilityEvent::OdmowaObowiazkuSojuszu),
        "(3) no N4 refusal for the ally that joined"
    );
    assert_eq!(
        st.war.diplomacy.relation(human, victim).map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "(4) the second side, the victim, is at war with the player"
    );
    assert!(
        st.war.diplomacy.deals.iter().any(|d| {
            d.kind == TreatyKind::FullAlliance && d.parties == CivilizationPair::new(victim, ally)
        }),
        "(5) the victim-ally alliance survives (nobody refused)"
    );
    assert!(
        !pair_meta_rows(st)
            .iter()
            .any(|row| row[0] == Value::String(pair_row_key(ally, victim))
                && row[1].get("ostatniePrzewinienieWobecNas").is_some()),
        "no offence meta for the ally-victim pair"
    );
    // (6) web breakTreatiesOnWar(ally, player, false): the pact breaks, then the penalty `zlamana_obietnica_ai`
    // (BrokenPromiseByAi, no credibility argument) and the war (DeclareWar), in that order (main.ts:23688-23702).
    assert!(
        !st.war.diplomacy.deals.iter().any(|d| {
            d.kind == TreatyKind::Nap && d.parties == CivilizationPair::new(human, ally)
        }),
        "(6) the ally-player pact is broken by the war"
    );
    let po_pakt = st
        .war
        .diplomacy
        .relation(ally, human)
        .cloned()
        .expect("relation of the ally-player pair after the join");
    let po_kara = civ_engine::domain::diplomacy::apply_diplomatic_event(
        &przed_pakt,
        DiplomaticEvent::BrokenPromiseByAi,
    );
    let oczekiwana = civ_engine::domain::diplomacy::apply_diplomatic_event(
        &po_kara,
        DiplomaticEvent::DeclareWar,
    );
    assert_eq!(
        po_pakt.trust, oczekiwana.trust,
        "(6) penalty zlamana_obietnica_ai (BrokenPromiseByAi) on the ally-player pair, then the war"
    );
    assert!(
        po_pakt.trust < przed_pakt.trust,
        "(6) the AI penalty lowers the trust of the ally-player pair"
    );
}

#[test]
fn step_a_b_d_effects_in_game_state() {
    // (a) N2 za zlamanie paktu NAP (ZlamaniePaktuNap), (b) zerwanie umowy, (d) flaga agresora, licznik
    // "bez wojny" obu stron (P4, last_war_turn). Skutki czytane z zapisanego sejwu wojny.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        state
            .war
            .diplomacy
            .add_deal(ActiveDeal::new(TreatyKind::Nap, human, ai, 1, None));
    });
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie");
    let state = game.state();
    let cred = CredibilityRegistry::from_meta(&state.war.opaque).expect("rejestr");
    assert!(
        cred.events_of(human.get() as i64)
            .iter()
            .any(|e| e.typ == CredibilityEvent::ZlamaniePaktuNap),
        "step (a)/(b): N2 penalty for NAP breach in the player credibility register"
    );
    assert!(
        state
            .war
            .diplomacy
            .deals
            .iter()
            .all(|d| d.kind != TreatyKind::Nap),
        "krok (b): umowa NAP pary zerwana"
    );
    assert!(
        state.war.opaque.contains_key("aggressorFlagUntilByOwner"),
        "krok (d): flaga agresora zapisana"
    );
    assert!(
        cred.last_war_turn
            .iter()
            .any(|(o, _)| *o == human.get() as i64)
            && cred
                .last_war_turn
                .iter()
                .any(|(o, _)| *o == ai.get() as i64),
        "P4: licznik bez wojny zerowany dla obu stron"
    );
}

#[test]
fn save_load_during_war_same_next_turns() {
    // K4 (round-trip sejwu z kontaktami przez save_json/load_json) + K6(b) (5 tur po wczytaniu).
    let (mut game, human, ai) = game_with_contact_from_turn();
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie");
    let text = game.save_json().expect("zapis");
    assert!(
        text.contains(KEY_DISCOVERED_OWNERS),
        "sejw zawiera kontakty w kluczu webu"
    );
    let (mut loaded, _) = PlayableGame::load_json(&text).expect("odczyt");
    assert_eq!(
        read_discovered(&loaded.state().war.opaque, human.get() as i64).expect("sejw"),
        read_discovered(&game.state().war.opaque, human.get() as i64).expect("sejw"),
        "kontakty po wczytaniu jak przed zapisem"
    );
    for tura in 1..=5 {
        game.advance_turn().expect("tura przed zapisem");
        loaded.advance_turn().expect("tura po wczytaniu");
        let roznice = pola_roznice(loaded.state(), game.state());
        assert!(
            roznice.is_empty(),
            "tura {tura} po wczytaniu rozni sie od ciaglosci gry w polach: {roznice:?}"
        );
    }
}

/// Web `pruneTributeNegotiationsBetween` (`main.ts:24481`): usuwa tylko trybuty miedzy para (obie strony).
#[test]
fn tribute_prune_between_pair_as_web() {
    use civ_engine::domain::negotiation_prune::{prune_tribute_between, KEY_NEGOTIATION_TABLE};
    let mut opaque = Map::new();
    opaque.insert(
        KEY_NEGOTIATION_TABLE.to_owned(),
        json!([
            {"id": "a", "proposerOwnerId": 0, "responderOwnerId": 1, "actionId": "trybut_zadanie", "expiresTurn": 9},
            {"id": "b", "proposerOwnerId": 1, "responderOwnerId": 0, "actionId": "trybut_oferta", "expiresTurn": 9},
            {"id": "c", "proposerOwnerId": 0, "responderOwnerId": 1, "actionId": "nap", "expiresTurn": 9},
            {"id": "d", "proposerOwnerId": 0, "responderOwnerId": 2, "actionId": "trybut_zadanie", "expiresTurn": 9}
        ]),
    );
    // Web numbering: the player is 0 (the table holds web ids).
    let removed = prune_tribute_between(&mut opaque, 0, 1).expect("prune");
    assert_eq!(removed, 2, "trybuty 0-1 w obu kierunkach");
    let ids: Vec<&str> = opaque[KEY_NEGOTIATION_TABLE]
        .as_array()
        .expect("tablica")
        .iter()
        .map(|e| e["id"].as_str().expect("id"))
        .collect();
    assert_eq!(
        ids,
        vec!["c", "d"],
        "nap pary i trybut z innym wlascicielem zostaja"
    );
}

#[test]
fn tribute_prune_bad_table_shape_is_error() {
    use civ_engine::domain::negotiation_prune::{prune_tribute_between, KEY_NEGOTIATION_TABLE};
    let mut opaque = Map::new();
    opaque.insert(KEY_NEGOTIATION_TABLE.to_owned(), json!("zle"));
    assert!(prune_tribute_between(&mut opaque, 0, 1).is_err());
    let mut none = Map::new();
    assert_eq!(prune_tribute_between(&mut none, 0, 1).expect("none"), 0);
}

/// Web `pruneInvalidNegotiations` + `negotiationStillValid` (`diplomacy-proposals.ts:2669`): wygasniecie i
/// war (peace actions) removes the entry; the order is kept.
#[test]
fn invalid_negotiations_prune_as_web() {
    use civ_engine::domain::negotiation_prune::{
        prune_invalid, NegotiationWorld, KEY_NEGOTIATION_TABLE,
    };
    let mut opaque = Map::new();
    opaque.insert(
        KEY_NEGOTIATION_TABLE.to_owned(),
        json!([
            {"id": "wygasla", "proposerOwnerId": 0, "responderOwnerId": 1, "actionId": "handel", "expiresTurn": 4},
            {"id": "wojna_nap", "proposerOwnerId": 0, "responderOwnerId": 2, "actionId": "nap", "expiresTurn": 9},
            {"id": "wojna_grozba", "proposerOwnerId": 0, "responderOwnerId": 3, "actionId": "ultimatum", "expiresTurn": 9},
            {"id": "wazna", "proposerOwnerId": 1, "responderOwnerId": 2, "actionId": "handel", "expiresTurn": 9}
        ]),
    );
    // Web numbering throughout: the player is 0, and the closures receive the entries' web ids.
    let at_war = |a: i64, b: i64| (a == 0 && b == 2) || (a == 2 && b == 0);
    let no_city_state = |_: i64| false;
    let no_eliminated = |_: i64| false;
    let world = NegotiationWorld {
        turn: 5.0,
        is_eliminated: &no_eliminated,
        is_at_war: &at_war,
        is_city_state: &no_city_state,
    };
    let pruned = prune_invalid(&mut opaque, &world).expect("prune");
    let reasons: Vec<(usize, &str)> = pruned.iter().map(|p| (p.index, p.reason)).collect();
    assert_eq!(
        reasons,
        vec![
            (0, "Propozycja wygasła — brak odpowiedzi w terminie"),
            (1, "Wybuchła wojna — warunki straciły aktualność"),
        ]
    );
    let ids: Vec<&str> = opaque[KEY_NEGOTIATION_TABLE]
        .as_array()
        .expect("tablica")
        .iter()
        .map(|e| e["id"].as_str().expect("id"))
        .collect();
    assert_eq!(
        ids,
        vec!["wojna_grozba", "wazna"],
        "ultimatum nie jest na liscie wojny pokojowej"
    );
}

/// Krok (b') web `applyAllianceObligationsOnWar` przed (c) (`main.ts:13170-13171`): przez `after_treaties` sojusznik
/// wlaczony w obowiazki widzi relacje SPRZED wypowiedzenia. Test na module krokow (produkcyjna funkcja).
#[test]
fn hak_b_prim_przed_relacja_c() {
    use civ_engine::domain::credibility::CredibilityRegistry as Cred;
    use civ_engine::domain::diplomacy::RelationStatus;
    use civ_engine::domain::diplomacy_aggressor::AggressorEngineState;
    use civ_engine::domain::diplomacy_player_war::declare_war_by_player;
    use civ_engine::domain::diplomacy_truce_flow::TruceDiplomacy;
    use civ_engine::domain::types::Difficulty;
    let (game, human, ai) = game_with_contact_from_turn();
    let mut td = TruceDiplomacy::new();
    td.diplomacy = game.state().war.diplomacy.clone();
    td.turn = 9.0;
    let mut cred = Cred::default();
    let mut agg = AggressorEngineState::default();
    let mut status_in_hook = None;
    let outcome = declare_war_by_player(
        &mut td,
        &mut cred,
        &mut agg,
        Difficulty::Normal,
        human,
        ai,
        false,
        9.0,
        |td, _| -> Result<(), std::convert::Infallible> {
            status_in_hook = Some(td.relation(human, ai).status);
            Ok(())
        },
    )
    .expect("no error");
    assert!(matches!(
        outcome,
        civ_engine::domain::diplomacy_player_war::PlayerWarOutcome::Declared { .. }
    ));
    assert_eq!(
        status_in_hook,
        Some(RelationStatus::Neutral),
        "krok (b') widzi relacje sprzed wypowiedzenia"
    );
    assert_eq!(
        td.relation(human, ai).status,
        RelationStatus::War,
        "po (c) wojna"
    );
}

/// Nazwy pol najwyzszego poziomu, ktore roznia sie miedzy dwoma stanami (diagnostyka round-trip).
fn pola_roznice(a: &PlayableState, b: &PlayableState) -> Vec<String> {
    let va = serde_json::to_value(a).expect("stan jako JSON");
    let vb = serde_json::to_value(b).expect("stan jako JSON");
    let klucze: BTreeSet<String> = va
        .as_object()
        .into_iter()
        .chain(vb.as_object())
        .flat_map(|m| m.keys().cloned())
        .collect();
    klucze
        .into_iter()
        // `captureEvents` = dziennik zdarzen sesji: NIE jest zapisywany (web nie zapisuje dziennika,
        // `from_save_snapshot` czysci go, zob. playable.rs), wiec po wczytaniu jest pusty. Poza tym polem
        // the next turns must be identical.
        .filter(|k| k != "captureEvents" && va.get(k) != vb.get(k))
        .collect()
}

/// K6(a): after the declaration of war, a siege of the owner's city passes the `NotAtWar` gate
/// (`siege_battle_apply.rs`, `withPlayerWarConsent` -> `siegeAllowedBetween`). Przed wojna ta sama komenda
/// is rejected explicitly. An AI city placed next to the player's unit (scenario edit, like the AI unit).
#[test]
fn assault_on_owner_city_after_declaration() {
    use civ_engine::domain::diplomacy_siege_war_gate::hex_distance;
    // Wolne heksy o dystansie 1 od `center` (dystans jak w `siege_battle_apply`, `hex_distance` na (x, y)).
    fn wolne_obok(
        state: &PlayableState,
        center: PositionDto,
        poza: &[PositionDto],
    ) -> Option<PositionDto> {
        let (cx, cy) = (i64::from(center.x()), i64::from(center.y()));
        (-1..=1)
            .flat_map(|dx| (-1..=1).map(move |dy| (dx, dy)))
            .map(|(dx, dy)| (cx + dx, cy + dy))
            .filter(|&(qx, qy)| qx >= 0 && qy >= 0 && hex_distance(cx, cy, qx, qy) == 1)
            .map(|(qx, qy)| PositionDto::new(qx as u16, qy as u16))
            .find(|pos| {
                !poza.contains(pos)
                    && state
                        .map
                        .tiles
                        .iter()
                        .any(|t| t.position == *pos && t.passable)
                    && !state.units.iter().any(|u| u.position == *pos)
                    && !state.cities.iter().any(|c| c.position == *pos)
            })
    }
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        // An AI city next to the player's unit, and next to the city a player warrior as the siege anchor
        // (`AnchorCannotAttack` rejects the civilian). The anchor stands on a hex at distance 1 from the city.
        let settler = state
            .units
            .iter()
            .find(|u| u.owner_id == human)
            .expect("player unit")
            .position;
        let spot = wolne_obok(state, settler, &[]).expect("free hex next to the unit");
        let zaczep = wolne_obok(state, spot, &[spot]).expect("wolny heks zaczepu");
        let next_unit = state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1;
        state.units.push(PlayableUnit {
            id: UnitId::new(next_unit),
            owner_id: human,
            kind: PlayableUnitKind::Warrior,
            position: zaczep,
            movement: MovementPoints::from(1_u8),
            movement_max: MovementPoints::from(1_u8),
            selected: false,
        });
        let mut city = state.cities[0].clone();
        city.id = civ_engine::CityId::new(990_001);
        city.owner_id = ai;
        city.position = spot;
        city.name = "Enemy city".to_owned();
        city.is_capital = false;
        state.cities.push(city);
        // City wall (`siege_battle_adapter::collect_siege_rosters`: `ma_mur` from `buildings_by_city`).
        state
            .stores
            .buildings_by_city
            .insert(990_001, vec!["mury".to_owned()]);
        // A defender in the city (without a defender the siege ends in capture with no battle, `NoDefendersWallIntact`).
        let next_ai_unit = state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1;
        state.units.push(PlayableUnit {
            id: UnitId::new(next_ai_unit),
            owner_id: ai,
            kind: PlayableUnitKind::Warrior,
            position: spot,
            movement: MovementPoints::from(1_u8),
            movement_max: MovementPoints::from(1_u8),
            selected: false,
        });
    });
    // A city placed by the scenario (id 990001), not an arbitrary AI city from the map.
    let city_id = game
        .state()
        .cities
        .iter()
        .find(|c| c.id.get() == 990_001 && c.owner_id == ai)
        .expect("AI city placed by the scenario")
        .id
        .get();
    let attacker_id = game
        .state()
        .units
        .iter()
        .filter(|u| u.owner_id == human)
        .max_by_key(|u| u.id.get())
        .expect("player target (added by the scenario, highest id)")
        .id
        .get();
    let before = game.start_siege_storm(city_id, attacker_id);
    assert!(
        matches!(
            before,
            Err(civ_engine::domain::siege_battle_apply::SiegeBattleError::NotAtWar { .. })
        ),
        "przed wojna szturm odrzucony jawnie: {before:?}"
    );
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie");
    let after = game.start_siege_storm(city_id, attacker_id);
    assert!(
        after.is_ok(),
        "po wojnie szturm przechodzi bramke: {after:?}"
    );
}

/// #13: zly ksztalt sejwu kontaktow (stara plaska tablica bez producenta) to blad wczytania kroku wojny,
/// nie pusta lista (dokumentacja `player_war_session::read_discovered`: "Zly ksztalt = blad (bez cichego zera)").
#[test]
fn zly_ksztalt_kontaktow_w_wojnie_jest_bledem() {
    use civ_engine::domain::turn_war_inputs::WarInputsError;
    use civ_engine::domain::turn_war_pipeline::WarTurnInputs;
    use civ_engine::domain::war_turn_state::WarTurnState;
    let game = PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenariusz");
    let mut war = WarTurnState::default();
    // Bad row shape (not [humanId, ownerIds]); the flat `[2, 3]` is valid since r2 (main seat, web 0).
    war.opaque
        .insert(KEY_DISCOVERED_OWNERS.to_owned(), json!([[2, 3, 4]]));
    let err = WarTurnInputs::from_playable(game.state(), &war).expect_err("zly ksztalt");
    assert!(matches!(err, WarInputsError::BadContacts(_)), "{err:?}");
}

/// Gra z kontaktami z dwoma AI, powstalymi w prawdziwej turze (jak [`game_with_contact_from_turn`]).
fn game_with_two_contacts_from_turn() -> (PlayableGame, PlayerId, PlayerId, PlayerId) {
    let founded = founded_game();
    let human = human_of(founded.state());
    let ais: Vec<PlayerId> = founded
        .state()
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| p.id)
        .collect();
    assert!(ais.len() >= 2, "start scenario has at least two AI owners");
    let state = with_visible_unit_of(
        with_visible_unit_of(founded.state().clone(), ais[0]),
        ais[1],
    );
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("koniec tury");
    let seen = read_discovered(&game.state().war.opaque, human.get() as i64).expect("sejw");
    assert!(
        seen.contains(&(ais[0].get() as i64)) && seen.contains(&(ais[1].get() as i64)),
        "koniec tury daje kontakty z obydwoma AI"
    );
    (game, human, ais[0], ais[1])
}

/// Klucz pary jak web `pairKey` (min-max) w `diplomacyPairMeta`.
fn pair_row_key(a: PlayerId, b: PlayerId) -> String {
    let (lo, hi) = (a.get().min(b.get()), a.get().max(b.get()));
    format!("{lo}-{hi}")
}

/// Sets the pair's `truceUntilTurn` in the save (web key `diplomacyPairMeta`, shape `[key, meta]`).
fn set_truce_until(state: &mut PlayableState, a: PlayerId, b: PlayerId, until: f64) {
    let mut rows = pair_meta_rows(state);
    rows.push(json!([pair_row_key(a, b), {"truceUntilTurn": until}]));
    state
        .war
        .opaque
        .insert("diplomacyPairMeta".to_owned(), Value::Array(rows));
}

/// Usuwa klucz z kazdego obiektu JSON (symulacja sejwu sprzed pola).
fn remove_key_from_save(value: &mut Value, key: &str) {
    match value {
        Value::Object(map) => {
            map.remove(key);
            for child in map.values_mut() {
                remove_key_from_save(child, key);
            }
        }
        Value::Array(items) => items.iter_mut().for_each(|i| remove_key_from_save(i, key)),
        _ => {}
    }
}

#[test]
fn elimination_removes_contact_and_refuses_war() {
    // Finding r1-1/K3/K4: web `eliminateOwner` (main.ts:35396-35398) kasuje wlasciciela z trwalych kontaktow
    // of all seats; `declare_war` after elimination = no contact (web pre_contact), no state change.
    let (game, human, ai, _other) = game_with_two_contacts_from_turn();
    let mut state = game.state().clone();
    assert!(
        read_established(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "przed eliminacja AI jest formalnym kontaktem (inaczej test nic nie dowodzi)"
    );
    let wynik = eliminate_owner(&mut state, &mut Vec::new(), ai.get() as i64).expect("eliminacja");
    assert!(!wynik.pominieta);
    assert_eq!(
        read_eliminated(&state.war.opaque).expect("trwaly zbior"),
        vec![ai.get() as i64],
        "wyeliminowany zapisany w trwalym zbiorze (ksztalt webu)"
    );
    assert!(
        !read_discovered(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "elimination removes the owner from the player persistent contacts"
    );
    assert!(
        !read_established(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "eliminacja usuwa wlasciciela tez z formalnych kontaktow (web main.ts:35396 diplomaticContactEstablishedByHuman)"
    );
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("tura po eliminacji");
    assert!(
        !read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "odswiezenie kontaktow nie przywraca wyeliminowanego (web if !eliminatedOwners.has)"
    );
    let before = game.state().clone();
    let err = game
        .declare_war(human.get(), ai.get())
        .expect_err("no contact after elimination");
    assert_eq!(err, PlayerWarError::Refused(PlayerWarRefusal::NoContact));
    assert_eq!(game.state(), &before, "odmowa bez zmiany stanu");
}

#[test]
fn eliminated_set_survives_save() {
    let (game, _human, ai, _other) = game_with_two_contacts_from_turn();
    let mut state = game.state().clone();
    eliminate_owner(&mut state, &mut Vec::new(), ai.get() as i64).expect("eliminacja");
    // The save holds WEB numbering (player = 0): the AI is web id `ai - 1`, not the Rust id.
    assert_eq!(
        state.war.opaque.get(KEY_ELIMINATED_OWNERS),
        Some(&json!([web_owner_id(ai.get() as i64)])),
        "persistent set in web numbering (player = 0)"
    );
    let text = PlayableGame::from_state(state).save_json().expect("zapis");
    assert!(text.contains(KEY_ELIMINATED_OWNERS), "zapis w kluczu webu");
    let (loaded, _) = PlayableGame::load_json(&text).expect("odczyt");
    assert_eq!(
        read_eliminated(&loaded.state().war.opaque).expect("zbior"),
        vec![ai.get() as i64],
        "zbior wyeliminowanych po wczytaniu"
    );
}

#[test]
fn eliminated_negotiation_entry_removed_on_declaration() {
    // Web pruneInvalidNegotiations (main.ts:20315) z negotiationStillValid (diplomacy-proposals.ts:2669):
    // wpis z wyeliminowana strona wygasa; wpis zywej pary zostaje. Prune idzie w declare_war (main.ts:13181).
    let (mut game, human, ai_elim, ai_zywy) = game_with_two_contacts_from_turn();
    let mut state = game.state().clone();
    eliminate_owner(&mut state, &mut Vec::new(), ai_elim.get() as i64).expect("eliminacja");
    // The table holds web ids (player = 0), so the fixture is written in web numbering.
    let (web_human, web_elim, web_zywy) = (
        web_owner_id(human.get() as i64),
        web_owner_id(ai_elim.get() as i64),
        web_owner_id(ai_zywy.get() as i64),
    );
    state.war.opaque.insert(
        "negotiationTable".to_owned(),
        json!([
            {"id": "e_elim", "proposerOwnerId": web_elim, "responderOwnerId": web_human,
             "actionId": "ultimatum", "expiresTurn": 99.0},
            {"id": "e_zywy", "proposerOwnerId": web_human, "responderOwnerId": web_zywy,
             "actionId": "ultimatum", "expiresTurn": 99.0}
        ]),
    );
    game = PlayableGame::from_state(state);
    game.declare_war(human.get(), ai_zywy.get())
        .expect("wypowiedzenie wobec zywego rywala");
    let ids: Vec<&str> = game.state().war.opaque["negotiationTable"]
        .as_array()
        .expect("tabela")
        .iter()
        .map(|e| e["id"].as_str().expect("id"))
        .collect();
    assert_eq!(
        ids,
        vec!["e_zywy"],
        "wpis z wyeliminowanym wygasl, zywy zostal"
    );
}

#[test]
fn negotiation_entries_use_web_numbering_at_declaration() {
    // Web pruneTributeNegotiationsBetween(ME, owner) (main.ts:13179) and pruneInvalidNegotiations (main.ts:13181)
    // read the table in WEB ids (player = 0). Entries are written in web numbering, as the save holds them.
    // The pair player-AI is at war after the declaration, so the peace-type entry `nap` expires; the tribute
    // entry between the pair is removed first; the ultimatum entry is not on the peace list and stays.
    let (mut game, human, ai) = game_with_contact_from_turn();
    let (web_human, web_ai) = (
        web_owner_id(human.get() as i64),
        web_owner_id(ai.get() as i64),
    );
    let mut state = game.state().clone();
    state.war.opaque.insert(
        "negotiationTable".to_owned(),
        json!([
            {"id": "trybut_pary", "proposerOwnerId": web_human, "responderOwnerId": web_ai,
             "actionId": "trybut_zadanie", "expiresTurn": 99.0},
            {"id": "nap_wojna", "proposerOwnerId": web_ai, "responderOwnerId": web_human,
             "actionId": "nap", "expiresTurn": 99.0},
            {"id": "ultimatum_zostaje", "proposerOwnerId": web_human, "responderOwnerId": web_ai,
             "actionId": "ultimatum", "expiresTurn": 99.0}
        ]),
    );
    game = PlayableGame::from_state(state);
    game.declare_war(human.get(), ai.get())
        .expect("declaration with contact");
    let ids: Vec<&str> = game.state().war.opaque["negotiationTable"]
        .as_array()
        .expect("tabela")
        .iter()
        .map(|e| e["id"].as_str().expect("id"))
        .collect();
    assert_eq!(
        ids,
        vec!["ultimatum_zostaje"],
        "tribute removed by the pair prune, nap expired by the war, ultimatum kept"
    );
}

#[test]
fn empty_saved_discovered_array_counts_as_missing_on_load() {
    // Web main.ts:46834 `savedDiscoveredRaw.length`: an empty array is the same as a missing key, so the formal
    // contacts are copied into the discovered set. Web ids: player 0, AI 2 (= Rust 3).
    let mut opaque = Map::new();
    opaque.insert(KEY_DISCOVERED_OWNERS.to_owned(), json!([]));
    opaque.insert(KEY_CONTACT_ESTABLISHED.to_owned(), json!([[0, [2]]]));
    migrate_contacts_on_load(&mut opaque).expect("migration");
    assert_eq!(
        read_discovered(&opaque, 1).expect("sejw"),
        BTreeSet::from([3_i64]),
        "formal contacts copied into the discovered set"
    );
}

#[test]
fn saved_discovered_skips_eliminated_owner_on_load() {
    // Web main.ts:46840: saved discovered owners skip the eliminated ones (`!eliminatedOwners.has(aid)`).
    // Web ids: player 0; AI 1 (= Rust 2) survives; AI 2 (= Rust 3) is eliminated.
    let mut opaque = Map::new();
    opaque.insert(KEY_ELIMINATED_OWNERS.to_owned(), json!([2]));
    opaque.insert(KEY_DISCOVERED_OWNERS.to_owned(), json!([[0, [2, 1]]]));
    migrate_contacts_on_load(&mut opaque).expect("migration");
    assert_eq!(
        read_discovered(&opaque, 1).expect("sejw"),
        BTreeSet::from([2_i64]),
        "eliminated owner dropped from the saved discovered set"
    );
    assert_eq!(
        read_established(&opaque, 1).expect("sejw"),
        BTreeSet::from([2_i64]),
        "auto-contact follows the filtered discovered set"
    );
}

#[test]
fn founding_city_refreshes_contacts_as_web() {
    // K4: web `tryFoundPlayerCityAt` (main.ts:16504-16508) -> refreshFog -> updateDiplomaticDiscovery.
    // After founding, the persistent contacts = owners seen from the player's field (without a turn call).
    let mut game = PlayableGame::new(StartGameParams {
        seed: SEED,
        ..StartGameParams::default()
    })
    .expect("scenariusz startowy");
    assert!(
        read_discovered(&game.state().war.opaque, 0)
            .expect("sejw")
            .is_empty(),
        "before founding a city the contacts save is empty"
    );
    game.found_first_city(None).expect("founding a city");
    let human = human_of(game.state());
    let widziani = contacts_from_visibility(game.state(), game.fog_session(), human);
    assert!(
        !widziani.is_empty(),
        "scenariusz: po zalozeniu widac wlasciciela"
    );
    assert_eq!(
        read_discovered(&game.state().war.opaque, human.get() as i64).expect("sejw"),
        widziani,
        "founding a city refreshes contacts from vision at once (web refreshFog)"
    );
}

#[test]
fn old_save_without_discovered_rebuilds_from_formal() {
    // K4/A6: a missing `diplomaticallyDiscoveredOwners` key is NOT an error. Web (main.ts:46859-46867) when the key is missing
    // tego klucza przepisuje formalne kontakty `diplomaticContactEstablished` do odkrytych. Stary sejw z obu
    // kluczami (bez odkrytych) odtwarza wiec odkrytych z formalnych; bez obu kluczy zbior jest pusty.
    let (game, human, ai) = game_with_contact_from_turn();
    let mut value: Value = serde_json::from_str(&game.save_json().expect("zapis")).expect("json");
    remove_key_from_save(&mut value, KEY_DISCOVERED_OWNERS);
    let (loaded, _) = PlayableGame::load_json(&value.to_string()).expect("odczyt starego sejwu");
    assert!(
        read_discovered(&loaded.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "no discovered key in save: rebuilt from formal contacts (web main.ts:46859-46867)"
    );
    let mut value2: Value = serde_json::from_str(&game.save_json().expect("zapis")).expect("json");
    remove_key_from_save(&mut value2, KEY_DISCOVERED_OWNERS);
    remove_key_from_save(&mut value2, KEY_CONTACT_ESTABLISHED);
    let (bez_obu, _) =
        PlayableGame::load_json(&value2.to_string()).expect("odczyt sejwu bez kontaktow");
    // Web odswieza kontakty po wczytaniu (`refreshFog`, main.ts:46152-46153) PRZED migawka: widoczne AI staje sie
    // odkryte, ale nie formalne. Konflikt tego odswiezenia z `p4_save_load_bridge` opisany w raporcie r2.
    assert!(
        read_discovered(&bez_obu.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "wczytanie odswieza odkrycie z widzenia (web refreshFog po wczytaniu, main.ts:46152)"
    );
    assert!(
        read_established(&bez_obu.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .is_empty(),
        "odswiezenie przed migawka po wczytaniu nie tworzy formalnych kontaktow"
    );
}

#[test]
fn n2_values_as_web_diplomacy_json() {
    // K2: wartosci N2 z web gra/data/diplomacy.json (pin 07d2fbd72): NAP -18, sojusz -25, okno odwetu 10.
    let n2 = n2_values();
    assert_eq!(n2.nap, -18.0, "wiarygodnoscN2ZlamaniePaktuNap");
    assert_eq!(n2.sojusz, -25.0, "wiarygodnoscN2ZlamaniePaktuSojusz");
    assert_eq!(n2.odwet_okno_tur, 10.0, "wiarygodnoscOdwetOknoTur");
}

#[test]
fn alliance_breach_penalized_with_n2_alliance() {
    // K2 (web chargeWarDeclarationCredibility, main.ts:12176-12225): sojusz pary -> ZlamaniePaktuSojusz z N2 sojuszu.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        state.war.diplomacy.add_deal(ActiveDeal::new(
            TreatyKind::FullAlliance,
            human,
            ai,
            1,
            None,
        ));
    });
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie");
    let cred = CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr");
    let kary: Vec<(CredibilityEvent, f64)> = cred
        .events_of(human.get() as i64)
        .iter()
        .map(|e| (e.typ, e.original_value))
        .collect();
    assert!(
        kary.contains(&(CredibilityEvent::ZlamaniePaktuSojusz, n2_values().sojusz)),
        "kara za sojusz z wartoscia N2 sojuszu: {kary:?}"
    );
    assert!(
        !kary
            .iter()
            .any(|(t, _)| *t == CredibilityEvent::ZlamaniePaktuNap),
        "without NAP and truce there is no NAP penalty: {kary:?}"
    );
}

#[test]
fn truce_breach_penalized_with_nap_marks_cause() {
    // K2: web isTruceWindowBreach (main.ts:12176+) -> kara ZlamaniePaktuNap z N2 NAP; zerwanie rozejmu jest
    // przyczyna wypowiedzenia (main.ts:13177, przyczynaWypowiedzenia zlamanieRozejmu -> bez_powodu, diplomacy.ts:1899).
    // Web NIE zapisuje nazwy przyczyny: `aggressorFlagUntilByOwner` to wylacznie `ownerId -> tura konca` (diplomacy.ts:1912),
    // set only for bez_powodu (czyDajeFlageAgresora, diplomacy.ts:1882). Proof of the cause = the player's flag entry
    // z tura konca `turn + trwaTur`.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        set_truce_until(state, human, ai, 50.0);
    });
    let turn = f64::from(game.state().turn);
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie w rozejmie");
    let cred = CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr");
    assert!(
        cred.events_of(human.get() as i64).iter().any(|e| {
            e.typ == CredibilityEvent::ZlamaniePaktuNap && e.original_value == n2_values().nap
        }),
        "zerwanie rozejmu = kara NAP z wartoscia N2 NAP"
    );
    let meta = pair_meta_rows(game.state());
    let row = meta
        .iter()
        .find(|r| r[0] == Value::String(pair_row_key(human, ai)))
        .expect("wpis pary");
    assert!(
        row[1].get("truceUntilTurn").is_none_or(Value::is_null),
        "wypowiedzenie czysci truceUntilTurn (web setDiploPairMeta undefined)"
    );
    let flagi = &game.state().war.opaque["aggressorFlagUntilByOwner"];
    let klucz = human.get().to_string();
    let koniec = flagi.get(klucz.as_str()).and_then(Value::as_f64);
    assert_eq!(
        koniec,
        Some(turn + aggressor_params().flaga_agresora.trwa_tur),
        "truce breach without casus belli = cause bez_powodu = player aggressor flag up to turn+duration: {flagi}"
    );
}

#[test]
fn casus_belli_sets_cause_in_aggressor_flag() {
    // K2 (web zarejestrujCasusBelli + przyczynaWypowiedzenia, main.ts:13177): aktywny casus belli pary daje
    // przyczyne casus_belli (diplomacy.ts:1899-1910). Przyczyna casus_belli NIE nadaje flagi agresora
    // (czyDajeFlageAgresora, diplomacy.ts:1882), a web nie zapisuje nazwy przyczyny w sejwie. Dowod: casus belli
    // active BEFORE the declaration and no player aggressor-flag entry AFTER it.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        let mut agresor = AggressorEngineState::from_save_meta(&Value::Object(Map::new()));
        agresor.zarejestruj_casus_belli(human.get() as f64, ai.get() as f64, 1.0);
        if let Value::Object(map) = agresor.to_save_meta() {
            for (klucz, wartosc) in map {
                state.war.opaque.insert(klucz, wartosc);
            }
        }
    });
    let turn = f64::from(game.state().turn);
    let przed =
        AggressorEngineState::from_save_meta(&Value::Object(game.state().war.opaque.clone()));
    assert!(
        przed.ma_casus_belli_aktywne(human.get() as f64, ai.get() as f64, turn),
        "casus belli musi byc aktywne przed wypowiedzeniem (inaczej test nie dowodzi przyczyny)"
    );
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie z casus belli");
    let flagi = game.state().war.opaque.get("aggressorFlagUntilByOwner");
    let klucz = human.get().to_string();
    assert!(
        flagi.and_then(|f| f.get(klucz.as_str())).is_none(),
        "aktywny casus belli = przyczyna casus_belli, bez flagi agresora: {flagi:?}"
    );
}

#[test]
fn formal_contact_created_on_discovery_in_turn() {
    // A1 (producent): web `checkNewDiplomaticContacts` -> `establishDiplomaticContact` (main.ts:22597-22609) dopisuje
    // formalny kontakt do `diplomaticContactEstablished` (zapis main.ts:37311) przy pierwszym odkryciu po migawce.
    // Port: the TRACKED refresh (end of turn) writes both sets. Producer mutation (no formal write)
    // czerwieni ten test.
    let (game, human, ai) = game_with_contact_from_turn();
    let formalne = read_established(&game.state().war.opaque, human.get() as i64).expect("sejw");
    assert!(
        formalne.contains(&(ai.get() as i64)),
        "odkrycie po migawce = formalny kontakt (web establishDiplomaticContact)"
    );
    // Save in web numbering [[humanWebId,[ownerWebId, ...]]]: player seat = 0, AI = web id (rust - 1).
    let web_ai = civ_engine::domain::turn_war_inputs::web_owner_id(ai.get() as i64);
    let zapis = game
        .state()
        .war
        .opaque
        .get(KEY_CONTACT_ESTABLISHED)
        .cloned()
        .expect("klucz formalnych kontaktow po turze");
    let row = zapis
        .as_array()
        .and_then(|rows| rows.iter().find(|r| r[0] == json!(0)))
        .and_then(|r| r[1].as_array().cloned())
        .expect("row of the player seat (web 0)");
    assert!(
        row.contains(&json!(web_ai)),
        "zapis formalnego kontaktu zawiera AI w numeracji webowej: {zapis}"
    );
}

#[test]
fn discovery_before_snapshot_gives_no_formal_contact() {
    // A2 (web main.ts:11008-11009 i 46152-46153): odswiezenie PRZED migawka (nowa gra, wczytanie) odkrywa kontakt,
    // ale NIE tworzy formalnego: `checkNewDiplomaticContacts` wraca wczesnie, dopoki `tracking` nie jest gotowe.
    // Founding a city is a TRACKED refresh (web too), so we remove the contacts it gives: the state matches
    // migawce startu (widzenie AI bez zadnych kontaktow w sejwie), na ktorej testujemy `init_diplomatic_discovery`.
    let mut state = with_visible_ai_unit(founded_game().state().clone());
    state.war.opaque.remove(KEY_DISCOVERED_OWNERS);
    state.war.opaque.remove(KEY_CONTACT_ESTABLISHED);
    let human = human_of(&state);
    let ai = ai_of(&state);
    let mut game = PlayableGame::from_state(state);
    game.init_diplomatic_discovery().expect("migawka startu");
    assert!(
        read_discovered(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "odkryty przed migawka trafia do odkrytych"
    );
    assert!(
        read_established(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .is_empty(),
        "odkrycie przed migawka nie jest formalnym kontaktem"
    );
    game.refresh_diplomatic_discovery()
        .expect("odswiezenie po migawce");
    assert!(
        read_established(&game.state().war.opaque, human.get() as i64)
            .expect("sejw")
            .is_empty(),
        "kontakt znany w migawce nie jest nowo widziany (web snapshot)"
    );
}

#[test]
fn flat_contact_save_is_main_seat_and_migrates() {
    // A6 (web main.ts:46828-46843 flat shape = main seat web 0; main.ts:46859-46867 migration when the key is missing
    // odkrytych; auto-kontakt przy kazdym wczytaniu).
    // Plaski zapis zawiera id WEBOWE (AI 2,3 web = 3,4 rust), jak web `[ownerId, ...]` (main.ts:46828-46843).
    let mut plaski = Map::new();
    plaski.insert(KEY_DISCOVERED_OWNERS.to_owned(), json!([2, 3]));
    assert_eq!(
        read_discovered(&plaski, 1).expect("plaski"),
        [3, 4].into_iter().collect::<BTreeSet<i64>>()
    );
    assert!(read_discovered(&plaski, 5).expect("inny fotel").is_empty());

    let mut formalne_tylko = Map::new();
    formalne_tylko.insert(KEY_CONTACT_ESTABLISHED.to_owned(), json!([[0, [1]]]));
    migrate_contacts_on_load(&mut formalne_tylko).expect("migracja");
    assert_eq!(
        formalne_tylko.get(KEY_DISCOVERED_OWNERS),
        Some(&json!([[0, [1]]])),
        "no discovered = rewritten from formal"
    );

    let mut odkryte_tylko = Map::new();
    odkryte_tylko.insert(KEY_DISCOVERED_OWNERS.to_owned(), json!([[0, [1, 2]]]));
    migrate_contacts_on_load(&mut odkryte_tylko).expect("migracja");
    assert_eq!(
        read_established(&odkryte_tylko, 1).expect("formalne"),
        [2, 3].into_iter().collect::<BTreeSet<i64>>(),
        "auto-kontakt: kazdy odkryty staje sie formalnym"
    );
}

/// Records an AI offence against the player in the retaliation window (web `ostatniePrzewinienieWobecNas`, pair entry).
fn ai_offence_toward_player(state: &mut PlayableState, human: PlayerId, ai: PlayerId, typ: &str) {
    let turn = f64::from(state.turn);
    let mut rows = pair_meta_rows(state);
    rows.push(json!([
        pair_row_key(human, ai),
        {"ostatniePrzewinienieWobecNas": {
            "turn": turn - 1.0,
            "typ": typ,
            "byOwnerId": ai.get() as f64,
            "againstOwnerId": human.get() as f64,
        }}
    ]));
    state
        .war
        .opaque
        .insert("diplomacyPairMeta".to_owned(), Value::Array(rows));
}

#[test]
fn retaliation_skips_n2_penalty_keeps_offence() {
    // K2 (web chargeWarDeclarationCredibility: skipN2 = isCredibilityRetaliation, main.ts:12161-12167;
    // credibilityEventOpensOdwet, main.ts:12148-12153): the AI broke the NAP pact with the player in the retaliation window, so
    // the player's declaration does not charge N2 and does not overwrite `ostatniePrzewinienieWobecNas` (the offence record
    // tylko gdy `!skipN2`, web main.ts:13200 i bliskie). Kontrola bez odwetu: `nap_breach_without_retaliation_uses_n2_nap`.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        state
            .war
            .diplomacy
            .add_deal(ActiveDeal::new(TreatyKind::Nap, human, ai, 1, None));
        ai_offence_toward_player(state, human, ai, "zlamanie_paktu_nap");
    });
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie w oknie odwetu");
    let cred = CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr");
    assert!(
        !cred
            .events_of(human.get() as i64)
            .iter()
            .any(|e| e.typ == CredibilityEvent::ZlamaniePaktuNap),
        "retaliation: no NAP penalty for the player (skipN2)"
    );
    let meta = pair_meta_rows(game.state());
    let row = meta
        .iter()
        .find(|r| r[0] == Value::String(pair_row_key(human, ai)))
        .expect("wpis pary");
    assert_eq!(
        row[1]["ostatniePrzewinienieWobecNas"]["typ"],
        json!("zlamanie_paktu_nap"),
        "odwet nie nadpisuje przewinienia AI"
    );
}

#[test]
fn nap_breach_without_retaliation_uses_n2_nap() {
    // Kontrola do `retaliation_skips_n2_penalty_keeps_offence`: ten sam pakt NAP bez przewinienia AI
    // daje kare ZlamaniePaktuNap z wartoscia N2 NAP (web skipN2 = false).
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        state
            .war
            .diplomacy
            .add_deal(ActiveDeal::new(TreatyKind::Nap, human, ai, 1, None));
    });
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie bez odwetu");
    let cred = CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr");
    assert!(
        cred.events_of(human.get() as i64).iter().any(|e| {
            e.typ == CredibilityEvent::ZlamaniePaktuNap && e.original_value == n2_values().nap
        }),
        "bez odwetu: kara NAP z wartoscia N2 NAP"
    );
}

#[test]
fn declaration_breaks_pair_treaties_and_sets_war() {
    // K2 (b) (web breakTreatiesOnWar(ME, owner, breakerIsPlayer=true), main.ts:23688-23702): umowy pary
    // sa zrywane przy wypowiedzeniu, a relacja pary przechodzi w `wojna` (c). Kara `zlamana_obietnica` jest
    // a relation change (BrokenPromiseByPlayer), not a credibility-register entry; penalty assertions below.
    let (mut game, human, ai) = game_with_contact_from_turn_setup(|state, human, ai| {
        // Zaufanie 20 (ponizej `WAR_RELATION_SCORE_CAP` = 29, diplomacy.rs:15): po wojnie kara nie jest obcinana.
        state.war.diplomacy.set_relation(
            civ_engine::domain::diplomacy::CivilizationPair::new(human, ai),
            civ_engine::domain::diplomacy::Relation::new(
                20.0,
                0.0,
                civ_engine::domain::diplomacy::RelationStatus::Peace,
            ),
        );
        state
            .war
            .diplomacy
            .add_deal(ActiveDeal::new(TreatyKind::Nap, human, ai, 1, None));
    });
    let przed = game
        .state()
        .war
        .diplomacy
        .relation(human, ai)
        .cloned()
        .expect("relacja pary przed wypowiedzeniem");
    game.declare_war(human.get(), ai.get())
        .expect("wypowiedzenie z paktem");
    // Penalty zlamana_obietnica (web breakTreatiesOnWar with breakerIsPlayer=true, main.ts:23694-23700, tempo
    // credibility, main.ts:12313-12319). The player credibility used by step (b) is the register AFTER step (a)
    // (`charge_war_declaration_credibility`, diplomacy_player_war.rs:330-332); steps (b)-(d) do not
    // add credibility events, so reading the register after the declaration gives the same value.
    let turn = f64::from(game.state().turn);
    let wiarygodnosc = CredibilityRegistry::from_meta(&game.state().war.opaque)
        .expect("rejestr")
        .total_of(
            human.get() as i64,
            turn,
            Difficulty::Normal,
            CredibilityParams::load(),
        );
    let oczekiwana = apply_diplomatic_event_with_params(
        &przed,
        DiplomaticEvent::BrokenPromiseByPlayer,
        DiplomacyParams::default(),
        Some(wiarygodnosc),
    );
    let po = game
        .state()
        .war
        .diplomacy
        .relation(human, ai)
        .cloned()
        .expect("relacja pary po wypowiedzeniu");
    assert_eq!(
        po.trust, oczekiwana.trust,
        "zlamana_obietnica penalty (BrokenPromiseByPlayer) with the player credibility"
    );
    assert!(po.trust < przed.trust, "kara zmniejsza zaufanie pary");
    // Control without a treaty (same fixture, no pact): no penalty event, trust unchanged.
    let (mut kontrola, human_k, ai_k) = game_with_contact_from_turn_setup(|state, human, ai| {
        state.war.diplomacy.set_relation(
            civ_engine::domain::diplomacy::CivilizationPair::new(human, ai),
            civ_engine::domain::diplomacy::Relation::new(
                20.0,
                0.0,
                civ_engine::domain::diplomacy::RelationStatus::Peace,
            ),
        );
    });
    let przed_k = kontrola
        .state()
        .war
        .diplomacy
        .relation(human_k, ai_k)
        .cloned()
        .expect("relacja kontroli przed");
    kontrola
        .declare_war(human_k.get(), ai_k.get())
        .expect("wypowiedzenie bez umowy");
    let po_k = kontrola
        .state()
        .war
        .diplomacy
        .relation(human_k, ai_k)
        .cloned()
        .expect("relacja kontroli po");
    // Kontrola: bez paktu wynik to sam `DeclareWar` (bez zdarzenia kary), zaufanie zostaje 20.
    let bez_kary = apply_diplomatic_event_with_params(
        &przed_k,
        DiplomaticEvent::DeclareWar,
        DiplomacyParams::default(),
        None,
    );
    assert_eq!(
        po_k.trust, bez_kary.trust,
        "without a treaty there is no trust penalty"
    );
    assert!(
        po.trust < po_k.trust,
        "kara zlamanej obietnicy obniza zaufanie wzgledem kontroli"
    );
    let zostale = game
        .state()
        .war
        .diplomacy
        .deals
        .iter()
        .filter(|d| d.parties == civ_engine::domain::diplomacy::CivilizationPair::new(human, ai))
        .count();
    assert_eq!(zostale, 0, "wypowiedzenie zrywa wszystkie umowy pary");
    assert_eq!(
        game.state()
            .war
            .diplomacy
            .relation(human, ai)
            .map(|r| r.status),
        Some(civ_engine::domain::diplomacy::RelationStatus::War),
        "para po wypowiedzeniu w wojnie (web wojna_wypowiedziana)"
    );
}

/// Walkable free hex at Manhattan distance >= `min` from the units and cities of `seat` (test-only).
fn wolny_heks_daleko_od(state: &PlayableState, seat: PlayerId, min: i32) -> PositionDto {
    let own: Vec<(i32, i32)> = state
        .units
        .iter()
        .filter(|u| u.owner_id == seat)
        .map(|u| (u.position.x() as i32, u.position.y() as i32))
        .chain(
            state
                .cities
                .iter()
                .filter(|c| c.owner_id == seat)
                .map(|c| (c.position.x() as i32, c.position.y() as i32)),
        )
        .collect();
    state
        .map
        .tiles
        .iter()
        .filter(|t| t.passable)
        .map(|t| t.position)
        .find(|p| {
            let (x, y) = (p.x() as i32, p.y() as i32);
            own.iter()
                .all(|(ox, oy)| (x - ox).abs() + (y - oy).abs() >= min)
                && !state.units.iter().any(|u| u.position == *p)
                && !state.cities.iter().any(|c| c.position == *p)
        })
        .expect("free hex out of the seat range")
}

/// Walkable free neighbour of hex `pos` (test-only).
fn sasiad_wolny(state: &PlayableState, pos: PositionDto) -> PositionDto {
    [(1, 0), (-1, 0), (0, 1), (0, -1)]
        .iter()
        .map(|(dx, dy)| (pos.x() as i32 + dx, pos.y() as i32 + dy))
        .filter(|(x, y)| *x >= 0 && *y >= 0)
        .map(|(x, y)| PositionDto::new(x as u16, y as u16))
        .find(|p| {
            state
                .map
                .tiles
                .iter()
                .any(|t| t.position == *p && t.passable)
                && !state.units.iter().any(|u| u.position == *p)
                && !state.cities.iter().any(|c| c.position == *p)
        })
        .expect("wolny sasiad")
}

/// Adds a Warrior unit owned by `owner` at `pos` (test-only).
fn add_unit(state: &mut PlayableState, owner: PlayerId, pos: PositionDto) {
    let next_id = state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1;
    state.units.push(PlayableUnit {
        id: UnitId::new(next_id),
        owner_id: owner,
        kind: PlayableUnitKind::Warrior,
        position: pos,
        movement: MovementPoints::from(1_u8),
        movement_max: MovementPoints::from(1_u8),
        selected: false,
    });
}

#[test]
fn explored_field_creates_no_contact() {
    // A5 (web `computeDiplomaticContacts` counts VISIBLE hexes, `diplomacy-layers.ts:253-266`; D-START-3A: explored
    // kept false contacts). Port: `contacts_from_visibility` reads `current_visible`, not `explored`.
    let mut state = founded_game().state().clone();
    let human = human_of(&state);
    let ai = ai_of(&state);
    let daleko = wolny_heks_daleko_od(&state, human, 6);
    add_unit(&mut state, ai, daleko);
    let mut fog = PlayableFogSession::for_new_game(&state);
    let mut odkryte = std::collections::BTreeMap::new();
    odkryte.insert(
        human,
        BTreeSet::from([(daleko.x() as i32, daleko.y() as i32)]),
    );
    fog.restore_explored_by_human(odkryte);
    assert!(
        !contacts_from_visibility(&state, &fog, human).contains(&(ai.get() as i64)),
        "heks tylko odkryty nie jest widoczny"
    );
    refresh_discovered(&mut state, &fog, true).expect("odswiezenie");
    assert!(
        !read_discovered(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "explored field adds no contact to discovered"
    );
    assert!(
        !read_established(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "pole explored nie daje formalnego kontaktu"
    );
}

#[test]
fn contact_persists_after_losing_vision() {
    // A5 (web `diplomaticallyDiscoveredOwners` is a persistent set: `updateDiplomaticDiscovery` only adds, `main.ts:22528-22533`;
    // `diplomaticContactEstablished` also never disappears without elimination).
    let mut state = with_visible_ai_unit(founded_game().state().clone());
    let human = human_of(&state);
    let ai = ai_of(&state);
    let fog = PlayableFogSession::for_new_game(&state);
    refresh_discovered(&mut state, &fog, true).expect("kontakt z widzenia");
    assert!(read_discovered(&state.war.opaque, human.get() as i64)
        .expect("sejw")
        .contains(&(ai.get() as i64)));
    // The AI unit leaves the view (move or death): remove it and check that the contact stays.
    state.units.retain(|u| u.owner_id != ai);
    assert!(
        !contacts_from_visibility(&state, &fog, human).contains(&(ai.get() as i64)),
        "AI poza widzeniem"
    );
    refresh_discovered(&mut state, &fog, true).expect("odswiezenie po utracie widzenia");
    assert!(
        read_discovered(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "odkryty kontakt trwa po utracie widzenia"
    );
    assert!(
        read_established(&state.war.opaque, human.get() as i64)
            .expect("sejw")
            .contains(&(ai.get() as i64)),
        "formalny kontakt trwa po utracie widzenia"
    );
}

#[test]
fn two_seats_separate_contacts_web_shape_save() {
    // K4 (web: discovered set per human seat, `diplomaticallyDiscoveredOwnersByHuman`, main.ts:10024; save
    // `[[humanId,[ownerIds]]]`, main.ts:37305-37314). Seat B (a former AI) is a human seat here.
    let mut state = founded_game().state().clone();
    let human = human_of(&state);
    let seat_b = ai_of(&state);
    let rival = state
        .players
        .iter()
        .find(|p| !p.is_human && p.id != seat_b)
        .expect("drugi AI")
        .id;
    state
        .players
        .iter_mut()
        .find(|p| p.id == seat_b)
        .expect("fotel B")
        .is_human = true;
    let daleko = wolny_heks_daleko_od(&state, human, 6);
    add_unit(&mut state, seat_b, daleko);
    let adjacent = sasiad_wolny(&state, daleko);
    add_unit(&mut state, rival, adjacent);
    let fog = PlayableFogSession::for_new_game(&state);
    refresh_discovered(&mut state, &fog, true).expect("odswiezenie dwoch foteli");
    let rival_id = rival.get() as i64;
    assert!(
        !read_discovered(&state.war.opaque, human.get() as i64)
            .expect("player seat")
            .contains(&rival_id),
        "player seat does not see the rival from afar"
    );
    assert!(
        read_discovered(&state.war.opaque, seat_b.get() as i64)
            .expect("fotel B")
            .contains(&rival_id),
        "seat B sees the rival next to its unit"
    );
    // Save in web numbering: player seat = 0, seat B = web id (rust - 1). Seat B's row contains the rival,
    // the player's row does not contain it.
    let rows = state
        .war
        .opaque
        .get(KEY_DISCOVERED_OWNERS)
        .expect("klucz zapisany")
        .clone();
    let web_b = json!(civ_engine::domain::turn_war_inputs::web_owner_id(
        seat_b.get() as i64
    ));
    let web_rival = json!(civ_engine::domain::turn_war_inputs::web_owner_id(rival_id));
    let mut found_b = false;
    for row in rows.as_array().expect("array of rows") {
        let ids = row[1].as_array().expect("list of owners");
        if row[0] == json!(0) {
            assert!(
                !ids.contains(&web_rival),
                "player seat without the rival: {rows}"
            );
        }
        if row[0] == web_b {
            found_b = true;
            assert!(ids.contains(&web_rival), "fotel B widzi rywala: {rows}");
        }
    }
    assert!(found_b, "row of seat B saved: {rows}");
}

#[test]
fn target_human_seat_rejected_without_state_change() {
    // K5 (playable.rs `declare_war`: the owner is a player seat -> explicit refusal). Web `playerDeclareWarOnOwner`
    // receives ownerId from the list of AI owners (calls at main.ts:13278, 20502, 25248), so this path does not occur in the game.
    let mut state = with_visible_ai_unit(founded_game().state().clone());
    let human = human_of(&state);
    let seat_b = ai_of(&state);
    state
        .players
        .iter_mut()
        .find(|p| p.id == seat_b)
        .expect("fotel B")
        .is_human = true;
    let before = state.clone();
    let mut game = PlayableGame::from_state(state);
    let err = game
        .declare_war(human.get(), seat_b.get())
        .expect_err("cel bedacy fotelem czlowieka");
    assert!(matches!(err, PlayerWarError::Rejected(_)), "{err:?}");
    assert_eq!(game.state(), &before, "refusal does not change state");
}

#[test]
fn peace_treaty_machine_code_in_bridge_and_adapter() {
    // K3: the peace refusal has its own machine code `peace_locked` (additive). The bridge test covered only
    // `no_contact`; here: conversion, JSON and the same refusal through the production adapter, state unchanged.
    let err = bridge::BridgeError::from(PlayerWarError::Refused(PlayerWarRefusal::PeaceLocked));
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    assert_eq!(err.refusal, Some(BridgeRefusal::PeaceLocked));
    assert_eq!(
        serde_json::to_value(&err).expect("json")["refusal"],
        "peace_locked"
    );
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
        json!([[
            format!("{lo}-{hi}"),
            serde_json::to_value(&meta).expect("meta")
        ]]),
    );
    let before = state.clone();
    let mut adapter = CivEngineAdapter::from_game(PlayableGame::from_state(state));
    let err = adapter
        .execute(EngineCommand::DeclareWar {
            declarer: human as u64,
            target: ai as u64,
        })
        .expect_err("most odrzuca pokoj");
    assert_eq!(err.refusal, Some(BridgeRefusal::PeaceLocked));
    assert_eq!(
        adapter.state(),
        &before,
        "peace refusal does not change state"
    );
}

/// AI plan in the home-defence scene (`ai_turn_core/overlays.rs`: `has_contact` in `HomeWarInput`): the player unit
/// stands on a neighbouring hex of an AI city (AI territory), AI at war with the player. `kontakt = false`: both contact sets
/// without the AI; `kontakt = true`: discovered and formal contact. Returns (AI commands towards the player unit: attack or move
/// onto its hex; all AI commands) in the first production turn (`advance_turn`, AI phase).
fn ai_plan_toward_player_unit_near_city(kontakt: bool) -> (usize, usize) {
    let mut state = founded_game().state().clone();
    let human = human_of(&state);
    let ai = ai_of(&state);
    let ai_city = state
        .cities
        .iter()
        .find(|c| c.owner_id == ai)
        .expect("AI city in the scenario")
        .position;
    state.war.diplomacy.set_relation(
        civ_engine::domain::diplomacy::CivilizationPair::new(human, ai),
        civ_engine::domain::diplomacy::Relation::new(
            0.0,
            0.0,
            civ_engine::domain::diplomacy::RelationStatus::War,
        ),
    );
    let adjacent = sasiad_wolny(&state, ai_city);
    add_unit(&mut state, human, adjacent);
    let player_unit = state.units.last().expect("player unit").id.get();
    if kontakt {
        let owners = BTreeSet::from([ai.get() as i64]);
        merge_discovered(&mut state.war.opaque, human.get() as i64, &owners).expect("odkryty");
        merge_established(&mut state.war.opaque, human.get() as i64, &owners).expect("formalny");
    }
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("tura produkcyjna");
    let planned: Vec<civ_engine::domain::ai_turn::AiCommand> = game
        .last_ai_phase()
        .owners
        .iter()
        .flat_map(|owner| owner.planned.clone())
        .collect();
    let (q, r) = (adjacent.x() as i32, adjacent.y() as i32);
    let toward_player = planned
        .iter()
        .filter(|command| match command {
            civ_engine::domain::ai_turn::AiCommand::Attack { target_unit_id, .. } => {
                *target_unit_id == player_unit
            }
            civ_engine::domain::ai_turn::AiCommand::Move { to_q, to_r, .. } => {
                (*to_q, *to_r) == (q, r)
            }
            _ => false,
        })
        .count();
    (toward_player, planned.len())
}

#[test]
fn ai_turn_measure_toward_player_with_and_without_contact() {
    // A4 (web `aiHasContactWith` = `tradeContactBetween`, main.ts:41009 and :10049): a human target needs a contact.
    // Measurement K8 on the same scene with and without contact, on the `advance_turn` path (AI phase).
    // The test name is kept for the report; the assertion records the measured zero difference, see below.
    let (bez, bez_wszystkie) = ai_plan_toward_player_unit_near_city(false);
    let (z, z_wszystkie) = ai_plan_toward_player_unit_near_city(true);
    eprintln!(
        "A4 MEASUREMENT (turn 1, home-defence scene): without contact: commands toward the player={bez}, AI commands={bez_wszystkie}; \
         with contact: commands toward the player={z}, AI commands={z_wszystkie}"
    );
    // Measured (K8): in this scene contact does not change the plan towards the player's unit. The `has_contact`
    // gate works only in the home-defence and city-recapture overlays (overlays.rs:125, 182, 197, 223, 311; web
    // ai.ts:3555-3598, 3682), which this scene does not trigger. The turn path has no AI trade with the player
    // (`human_contact_allows` has one consumer: `has_contact`). A full proof of the gate needs an overlay scene;
    // Per the round 2 ruling (A) the turn-1 measurement (zero difference, asserted below) is the required measurement.
    assert_eq!(
        bez, z,
        "pomiar: scena bez nakladki obrony domowej nie zalezy od kontaktu (zmierzone r2)"
    );
}
