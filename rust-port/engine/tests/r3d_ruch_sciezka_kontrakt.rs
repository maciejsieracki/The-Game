//! R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223: kontrakt sciezki ruchu na granicy
//! silnik -> most -> odbiorcy. Kazdy zapis `PlayerMoveRecord` powstaje tu z prawdziwej komendy
//! `EngineCommand::MoveUnit` przez `EngineBridge::handle`; test nigdy sam go nie tworzy.
//!
//! Web (pin `07d2fbd72`, `gra/src/main.ts`): `startAnimatedMove(u, movePath, ...)` (`:31373-31424`)
//! bierze start z `u.q, u.r` (`:31401-31415`), a `movePath` to heksy PO starcie, cel ostatni
//! (`:31541-31542`). Bez wykonanego odcinka (odrzucony rozkaz, brak punktow ruchu, przeszkoda) nie ma
//! animacji (`:31486-31529`), koniec tury idzie przez `applyMarchSegmentInstant` (`:31567`), a wczytanie
//! gry zeruje `anim` (`:9696-9698`).
//!
//! Pokryte gdzie indziej (nie powielane): zapis na poziomie `PlayableGame` -
//! `p4_1h_move_q6.rs`; reguly trasy i zatrzyman - tamze; koperta i warianty mostu -
//! `bridge_contract.rs`; slizg zetonu w oknie - `src-tauri/src/gpu3d/move_anim.rs`.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use std::collections::BTreeSet;

use bridge::{
    BridgeDispatch, BridgeError, BridgeErrorCode, BridgeRequest, BridgeResult, CivEngineAdapter,
    EngineBridge, EngineCommand, EngineState, StartGameParams,
};
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{MovementPoints, PlayerMoveRecord};
use civ_engine::{
    CityId, PlayableCity, PlayableGame, PlayableMap, PlayablePlayer, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind, PlayerId, PositionDto, UnitId,
};
use serde_json::Value;

const HUMAN: u64 = 1;
const ENEMY: u64 = 2;
const MOVER: u64 = 900;
const FOREIGN: u64 = 901;
const OWN: u64 = 902;

type Most = EngineBridge<CivEngineAdapter>;

fn pos(x: u16, y: u16) -> PositionDto {
    PositionDto::new(x, y)
}

fn unit(id: u64, owner: u64, position: PositionDto, movement: f64) -> PlayableUnit {
    PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position,
        movement: MovementPoints::new(movement),
        movement_max: MovementPoints::new(movement),
        selected: false,
    }
}

fn city(id: u64, owner: u64, position: PositionDto) -> PlayableCity {
    PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("Miasto {id}"),
        position,
        is_capital: owner == HUMAN,
        population: 1,
        culture: 0,
    }
}

/// Mapa `width x height` z samych rownin poza `water`; jednostka gracza `MOVER` na `(0, 0)`.
fn scenario(width: u16, height: u16, water: &[PositionDto], movement: f64) -> PlayableState {
    let mut state = CivEngineAdapter::with_fixture_map().state().clone();
    let mut tiles = Vec::new();
    for y in 0..height {
        for x in 0..width {
            let terrain = if water.contains(&pos(x, y)) {
                PlayableTerrain::Water
            } else {
                PlayableTerrain::Plains
            };
            tiles.push(PlayableTile {
                position: pos(x, y),
                terrain,
                forest: false,
                passable: terrain.is_passable(),
            });
        }
    }
    state.map = PlayableMap {
        width,
        height,
        tiles,
        improvements: Vec::new(),
        features: Default::default(),
    };
    // Wlasna stolica pod jednostka: bez miasta drugi koniec tury konczy gre przegrana.
    state.cities = vec![city(1, HUMAN, pos(0, 0))];
    state.units = vec![unit(MOVER, HUMAN, pos(0, 0), movement)];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.selected_unit_id = None;
    state.planned_marches.clear();
    state.economy = Default::default();
    state
}

fn bridge_of(state: PlayableState) -> Most {
    EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)))
}

fn send(bridge: &mut Most, command: EngineCommand) -> Result<BridgeDispatch, BridgeError> {
    bridge.handle(BridgeRequest::new("ruch-sciezka", command))
}

fn select(bridge: &mut Most) {
    send(bridge, EngineCommand::SelectUnit { unit_id: MOVER }).expect("wybor jednostki");
}

fn move_unit(
    bridge: &mut Most,
    unit_id: u64,
    destination: PositionDto,
) -> Result<BridgeDispatch, BridgeError> {
    move_unit_attack(bridge, unit_id, destination, None)
}

fn move_unit_attack(
    bridge: &mut Most,
    unit_id: u64,
    destination: PositionDto,
    attack_unit_id: Option<u64>,
) -> Result<BridgeDispatch, BridgeError> {
    send(
        bridge,
        EngineCommand::MoveUnit {
            unit_id,
            destination,
            attack_unit_id,
        },
    )
}

fn record(bridge: &Most) -> Option<PlayerMoveRecord> {
    bridge.adapter().last_player_move().cloned()
}

fn state_of(dispatch: &BridgeDispatch) -> &EngineState {
    match &dispatch.response.result {
        BridgeResult::State { state } => state,
        other => panic!("oczekiwano State, jest {other:?}"),
    }
}

/// Pozycja jednostki w ODPOWIEDZI mostu (to widzi odbiorca), nie w adapterze.
fn position_in(dispatch: &BridgeDispatch, unit_id: u64) -> PositionDto {
    state_of(dispatch)
        .units
        .iter()
        .find(|u| u.id.get() == unit_id)
        .expect("jednostka w odpowiedzi")
        .position
}

/// Wszystkie sciezki kluczy JSON (elementy tablic jako `[]`).
fn key_paths(value: &Value, prefix: &str, out: &mut BTreeSet<String>) {
    match value {
        Value::Object(map) => {
            for (key, inner) in map {
                let path = if prefix.is_empty() {
                    key.clone()
                } else {
                    format!("{prefix}.{key}")
                };
                key_paths(inner, &path, out);
                out.insert(path);
            }
        }
        Value::Array(items) => {
            for inner in items {
                key_paths(inner, &format!("{prefix}[]"), out);
            }
        }
        _ => {}
    }
}

fn keys(value: &Value) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    key_paths(value, "", &mut out);
    out
}

/// Jak `bridge_of` z zaznaczonym `MOVER`, ale przez zapis i wczytanie: most nadaje numer sesji
/// (`sessionGeneration`), wiec odpowiedzi maja ta sama koperte co w prawdziwej grze.
fn session_of(state: PlayableState) -> Most {
    let mut bridge = bridge_of(state);
    let save = send(&mut bridge, EngineCommand::SaveGame)
        .expect("zapis gry")
        .response
        .save_game
        .expect("tekst zapisu");
    send(&mut bridge, EngineCommand::LoadGame { save }).expect("wczytanie");
    select(&mut bridge);
    bridge
}

/// Zestaw pol odpowiedzi `MoveUnit` = `RESPONSE_KEYS` + `extra` (pola pomijane, gdy puste). Zdarzenie
/// `StateChanged` niesie ten sam stan i nic ponad koperte.
fn assert_response_keys(opis: &str, moved: &BridgeDispatch, extra: &[&str]) {
    let response = serde_json::to_value(&moved.response).expect("json odpowiedzi");
    assert_response_keys_value(opis, &response, extra);
    assert_event_envelope(opis, moved, &response);
}

/// Koperta zdarzenia `StateChanged` i zgodnosc jej stanu z odpowiedzia.
fn assert_event_envelope(opis: &str, moved: &BridgeDispatch, response: &Value) {
    assert_eq!(moved.events.len(), 1, "{opis}");
    let event = serde_json::to_value(&moved.events[0]).expect("json zdarzenia");
    assert_eq!(
        event
            .as_object()
            .expect("obiekt")
            .keys()
            .map(String::as_str)
            .collect::<BTreeSet<_>>(),
        BTreeSet::from([
            "contractVersion",
            "kind",
            "requestId",
            "sessionGeneration",
            "state"
        ]),
        "{opis}"
    );
    assert_eq!(event["state"], response["result"]["state"], "{opis}");
}

/// Zestaw kluczy odpowiedzi (bez koperty zdarzenia), zob. [`assert_response_keys`].
fn assert_response_keys_value(opis: &str, response: &Value, extra: &[&str]) {
    let expected: BTreeSet<String> = RESPONSE_KEYS
        .split_whitespace()
        .chain(extra.iter().copied())
        .map(str::to_owned)
        .collect();
    let actual = keys(response);
    assert_eq!(
        actual.difference(&expected).collect::<Vec<_>>(),
        Vec::<&String>::new(),
        "{opis}: nowe pola w JSON odpowiedzi"
    );
    assert_eq!(
        expected.difference(&actual).collect::<Vec<_>>(),
        Vec::<&String>::new(),
        "{opis}: brakujace pola w JSON odpowiedzi"
    );
}

// --- 1. Zapis wykonanego ruchu -----------------------------------------------------------------

#[test]
fn move_unit_przez_most_zapisuje_start_i_caly_wykonany_odcinek() {
    // Woda na (1, 0) wymusza jedyna najkrotsza trase z zalamaniem (heksy osiowe):
    // (0,0) -> (0,1) -> (1,1) -> (2,0). Prosta interpolacja start-cel dalaby inny wynik.
    let mut bridge = bridge_of(scenario(3, 2, &[pos(1, 0)], 3.0));
    assert_eq!(record(&bridge), None, "nowa sesja nie ma zapisu");
    select(&mut bridge);
    let moved = move_unit(&mut bridge, MOVER, pos(2, 0)).expect("rozkaz");
    let rec = record(&bridge).expect("zapis odcinka");
    assert_eq!(
        (rec.seq, rec.unit_id, rec.from, rec.path.as_slice()),
        (
            1,
            MOVER,
            pos(0, 0),
            [pos(0, 1), pos(1, 1), pos(2, 0)].as_slice()
        )
    );
    assert_eq!(position_in(&moved, MOVER), pos(2, 0));
}

#[test]
fn odcinek_konczy_sie_na_wykonanym_heksie_a_seq_rosnie_z_kazdym_ruchem() {
    // Cel 5 heksow dalej, 2 punkty ruchu: `movePath` to odcinek tej tury, nie caly plan marszu.
    let mut bridge = bridge_of(scenario(6, 1, &[], 2.0));
    let mut start = pos(0, 0);
    for (seq, path) in [
        (1, vec![pos(1, 0), pos(2, 0)]),
        (2, vec![pos(3, 0), pos(4, 0)]),
        (3, vec![pos(5, 0)]),
    ] {
        select(&mut bridge);
        let moved = move_unit(&mut bridge, MOVER, pos(5, 0)).expect("rozkaz");
        let rec = record(&bridge).expect("zapis odcinka");
        assert_eq!((rec.seq, rec.from, &rec.path), (seq, start, &path));
        assert_eq!(rec.path.last(), Some(&position_in(&moved, MOVER)));
        start = position_in(&moved, MOVER);
        send(&mut bridge, EngineCommand::AdvanceTurn).expect("koniec tury");
    }
}

#[test]
fn marsz_na_wroga_zapisuje_wykonany_odcinek_i_zwieksza_seq() {
    // Wrog na celu (5,0), 2 punkty ruchu. Web: `attackUnitId` podane w rozkazie albo wykryte z obcej
    // jednostki na celu (`main.ts:31243-31247`); marsz idzie tym samym `startAnimatedMove`.
    // Wrog ma ruch 0, zeby faza AI nie zabrala go z celu miedzy odcinkami.
    // R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: war with the enemy (web `withPlayerWarConsent`, `main.ts:33397`). The second
    // segment ends at the target, so it opens a field battle (the attack plan is cleared, `tryLaunchMarchAttack`);
    // the window is closed by the `cancel_field_battle` command (web `onCancel`) before the end of the turn.
    for attack in [Some(FOREIGN), None] {
        let mut state = scenario(6, 1, &[], 2.0);
        state.units.push(unit(FOREIGN, ENEMY, pos(5, 0), 0.0));
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
        let mut bridge = bridge_of(state);
        let mut start = pos(0, 0);
        for (seq, path) in [
            (1, vec![pos(1, 0), pos(2, 0)]),
            (2, vec![pos(3, 0), pos(4, 0)]),
        ] {
            select(&mut bridge);
            let moved = move_unit_attack(&mut bridge, MOVER, pos(5, 0), attack).expect("rozkaz");
            if seq == 1 {
                // Without this the scenario could silently become an ordinary march.
                assert_eq!(
                    state_of(&moved).planned_marches[0].attack_unit_id,
                    Some(UnitId::new(FOREIGN)),
                    "{attack:?}"
                );
            } else {
                assert!(state_of(&moved).field_battle.is_some(), "{attack:?}");
                assert!(state_of(&moved).planned_marches.is_empty(), "{attack:?}");
            }
            let rec = record(&bridge).expect("zapis odcinka");
            assert_eq!(
                (rec.seq, rec.unit_id, rec.from, &rec.path),
                (seq, MOVER, start, &path),
                "{attack:?}"
            );
            let end = position_in(&moved, MOVER);
            assert_eq!(rec.path.last(), Some(&end), "{attack:?}");
            if state_of(&moved).field_battle.is_some() {
                send(&mut bridge, EngineCommand::CancelFieldBattle).expect("zamkniecie okna");
            }
            start = end;
            send(&mut bridge, EngineCommand::AdvanceTurn).expect("koniec tury");
        }
    }
}

#[test]
fn przyjety_rozkaz_zatrzymany_na_pierwszym_heksie_nie_tworzy_zapisu() {
    // Budzet 1 starcza tylko na heks z wlasna jednostka (przejscie bez postoju): `Ok`, plan zostaje,
    // ale nikt sie nie ruszyl - web wraca przed `startAnimatedMove` (`main.ts:31512-31515`).
    let mut state = scenario(4, 1, &[], 1.0);
    state.units.push(unit(OWN, HUMAN, pos(1, 0), 1.0));
    let mut bridge = bridge_of(state);
    select(&mut bridge);
    let stopped = move_unit(&mut bridge, MOVER, pos(3, 0)).expect("rozkaz przyjety");
    assert_eq!(position_in(&stopped, MOVER), pos(0, 0));
    assert_eq!(state_of(&stopped).planned_marches.len(), 1);
    assert_eq!(record(&bridge), None);
}

// --- 2. Ruch odrzucony, niewykonany, inne komendy, koniec tury ----------------------------------

#[test]
fn odrzucony_i_niewykonany_rozkaz_nie_tworzy_zapisu_ani_nie_zuzywa_seq() {
    // Korytarz: (4,0) obce miasto, (6,0) woda; `FOREIGN` na (5,0).
    let mut state = scenario(8, 1, &[pos(6, 0)], 2.0);
    state.units.push(unit(FOREIGN, ENEMY, pos(5, 0), 1.0));
    state.cities.push(city(70, ENEMY, pos(4, 0)));
    let mut bridge = bridge_of(state);

    let odrzucone = |bridge: &mut Most, oczekiwany: Option<&PlayerMoveRecord>| {
        for (opis, unit_id, cel) in [
            ("nieznana jednostka", 12_345, pos(1, 0)),
            ("obca jednostka", FOREIGN, pos(3, 0)),
            ("brak trasy", MOVER, pos(7, 0)),
            ("obce miasto", MOVER, pos(4, 0)),
        ] {
            let error = move_unit(bridge, unit_id, cel).expect_err(opis);
            assert_eq!(error.code, BridgeErrorCode::EngineRejected, "{opis}");
            assert_eq!(record(bridge).as_ref(), oczekiwany, "{opis}");
        }
    };

    let error = move_unit(&mut bridge, MOVER, pos(1, 0)).expect_err("jednostka niezaznaczona");
    assert_eq!(error.code, BridgeErrorCode::EngineRejected);
    assert_eq!(record(&bridge), None);
    select(&mut bridge);
    odrzucone(&mut bridge, None);

    move_unit(&mut bridge, MOVER, pos(2, 0)).expect("ruch 1");
    let first = record(&bridge).expect("zapis 1");
    assert_eq!(first.seq, 1, "odrzucone rozkazy nie zuzywaja numerow");
    odrzucone(&mut bridge, Some(&first));

    // Brak punktow ruchu: rozkaz `Ok` (zostaje plan marszu), jednostka stoi, zapis bez zmian
    // (web `:31294`, `:31490-31493`).
    let planned = move_unit(&mut bridge, MOVER, pos(3, 0)).expect("sam plan");
    assert_eq!(position_in(&planned, MOVER), pos(2, 0));
    assert_eq!(state_of(&planned).planned_marches.len(), 1);
    assert_eq!(record(&bridge), Some(first));

    send(&mut bridge, EngineCommand::AdvanceTurn).expect("koniec tury");
    select(&mut bridge);
    move_unit(&mut bridge, MOVER, pos(3, 0)).expect("ruch 2");
    assert_eq!(record(&bridge).expect("zapis 2").seq, 2);
}

#[test]
fn inne_komendy_i_koniec_tury_nie_zmieniaja_zapisu() {
    let mut bridge = bridge_of(scenario(6, 1, &[], 2.0));
    // Przed pierwszym ruchem koniec tury tez niczego nie zapisuje.
    send(&mut bridge, EngineCommand::AdvanceTurn).expect("koniec tury");
    assert_eq!(record(&bridge), None);
    select(&mut bridge);
    move_unit(&mut bridge, MOVER, pos(5, 0)).expect("marsz wieloturowy");
    let rec = record(&bridge);
    assert!(rec.is_some());

    for command in [
        EngineCommand::GetState,
        EngineCommand::GetFieldPower {
            unit_ids: vec![MOVER],
        },
        EngineCommand::GetTileYield { q: 0, r: 0 },
        EngineCommand::GetRenderLayers { seat: None },
        EngineCommand::SaveGame,
        EngineCommand::AddPlayer {
            id: 3,
            name: "Trzeci".to_owned(),
        },
        // Dwa konce tury z aktywnym planem marszu: w drugim jednostka nie jest juz „ruszona w tej
        // turze". Web konczy marsz bez animacji (`applyMarchSegmentInstant`), wiec bez zapisu.
        EngineCommand::AdvanceTurn,
        EngineCommand::AdvanceTurn,
        EngineCommand::CancelPlannedMarch {
            unit_id: MOVER,
            force: true,
        },
        EngineCommand::SelectUnit { unit_id: MOVER },
        EngineCommand::ClearSelection,
    ] {
        let opis = format!("{command:?}");
        send(&mut bridge, command).unwrap_or_else(|e| panic!("{opis}: {e:?}"));
        assert_eq!(record(&bridge), rec, "{opis}");
    }
}

#[test]
fn nowa_i_wczytana_sesja_zaczynaja_bez_zapisu_a_odrzucone_wczytanie_go_nie_rusza() {
    // Web: wczytanie zeruje `anim` (`main.ts:9696-9698`); numeracja portu rusza od nowa.
    let mut bridge = bridge_of(scenario(6, 1, &[], 2.0));
    select(&mut bridge);
    move_unit(&mut bridge, MOVER, pos(2, 0)).expect("ruch");
    let rec = record(&bridge);
    assert!(rec.is_some());
    let save = send(&mut bridge, EngineCommand::SaveGame)
        .expect("zapis gry")
        .response
        .save_game
        .expect("tekst zapisu");

    send(
        &mut bridge,
        EngineCommand::LoadGame {
            save: "{}".to_owned(),
        },
    )
    .expect_err("zly zapis");
    assert_eq!(record(&bridge), rec);

    let loaded = send(&mut bridge, EngineCommand::LoadGame { save }).expect("wczytanie");
    assert_eq!(position_in(&loaded, MOVER), pos(2, 0));
    assert_eq!(record(&bridge), None, "po wczytaniu");
    send(&mut bridge, EngineCommand::AdvanceTurn).expect("koniec tury");
    select(&mut bridge);
    move_unit(&mut bridge, MOVER, pos(3, 0)).expect("ruch po wczytaniu");
    assert_eq!(record(&bridge).expect("zapis").seq, 1);

    send(
        &mut bridge,
        EngineCommand::CreateSession {
            params: StartGameParams::default(),
        },
    )
    .expect("nowa gra");
    assert_eq!(record(&bridge), None, "po nowej grze");
}

// --- 3. JSON odpowiedzi mostu ------------------------------------------------------------------

#[test]
fn json_po_move_unit_ma_dokladnie_dotychczasowy_zestaw_pol() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = send(
        &mut bridge,
        EngineCommand::CreateSession {
            params: StartGameParams::default(),
        },
    )
    .expect("nowa gra");
    let start = state_of(&created).units[0].clone();
    send(
        &mut bridge,
        EngineCommand::SelectUnit {
            unit_id: start.id.get(),
        },
    )
    .expect("wybor");
    let cel = pos(start.position.x() + 1, start.position.y());
    let moved = move_unit(&mut bridge, start.id.get(), cel).expect("ruch");
    assert_eq!(record(&bridge).expect("ruch wykonany").path, vec![cel]);

    assert_response_keys("ruch do celu", &moved, &[]);
}

#[test]
fn json_po_niedokonczonym_marszu_i_marszu_na_wroga_ma_dokladny_zestaw_pol() {
    const PLAN: [&str; 4] = [
        "result.state.plannedMarches",
        "result.state.plannedMarches[].destQ",
        "result.state.plannedMarches[].destR",
        "result.state.plannedMarches[].unitId",
    ];

    // Marsz wieloturowy: cel dalej niz budzet, plan zostaje.
    let mut bridge = session_of(scenario(6, 1, &[], 2.0));
    let moved = move_unit(&mut bridge, MOVER, pos(5, 0)).expect("marsz wieloturowy");
    assert_eq!(position_in(&moved, MOVER), pos(2, 0));
    assert_response_keys("marsz wieloturowy", &moved, &PLAN);

    // Marsz na wroga: dodatkowo cel ataku w planie i w mapie `marchAttackTargets` (klucz = id).
    let mut state = scenario(6, 1, &[], 2.0);
    state.units.push(unit(FOREIGN, ENEMY, pos(5, 0), 1.0));
    let mut bridge = session_of(state);
    let moved =
        move_unit_attack(&mut bridge, MOVER, pos(5, 0), Some(FOREIGN)).expect("marsz na wroga");
    assert_eq!(position_in(&moved, MOVER), pos(2, 0));
    let target = format!("result.state.marchAttackTargets.{MOVER}");
    let mut extra = PLAN.to_vec();
    extra.extend([
        "result.state.plannedMarches[].attackUnitId",
        "result.state.marchAttackTargets",
        target.as_str(),
    ]);
    // D6-52: a move refreshes contacts (web `refreshFog` after a move, K4).
    // The enemy is in view, so the contact goes to the save and `state.war` stops being the default: it appears
    // in the response. This exact contact is pinned; the rest of the key set is as before the change.
    let mut response = serde_json::to_value(&moved.response).expect("json odpowiedzi");
    assert_event_envelope("marsz na wroga", &moved, &response);
    let war = response["result"]["state"]
        .as_object_mut()
        .expect("stan w odpowiedzi")
        .remove("war")
        .expect("kontakt po ruchu: state.war w odpowiedzi");
    // `WarTurnState::opaque` is flattened in JSON (web keys at the `war` level).
    assert_eq!(
        war["diplomaticallyDiscoveredOwners"],
        // WEB numbering in the save (player = 0, enemy = web id = rust - 1), see `player_war_session` (r2, A3).
        serde_json::json!([[
            civ_engine::domain::turn_war_inputs::web_owner_id(HUMAN as i64),
            [civ_engine::domain::turn_war_inputs::web_owner_id(
                ENEMY as i64
            )]
        ]]),
        "player contact with the enemy after the move"
    );
    assert_response_keys_value("marsz na wroga", &response, &extra);

    // Rozkaz przyjety, marsz zatrzymany bez ruchu: dochodzi powod zatrzymania (klucze = id).
    let mut state = scenario(4, 1, &[], 1.0);
    state.units.push(unit(OWN, HUMAN, pos(1, 0), 1.0));
    let mut bridge = session_of(state);
    let moved = move_unit(&mut bridge, MOVER, pos(3, 0)).expect("marsz zatrzymany");
    assert_eq!(position_in(&moved, MOVER), pos(0, 0));
    let detail = format!("result.state.marchStopDetail.{MOVER}");
    let notified = format!("result.state.marchStopNotified.{MOVER}");
    let mut extra = PLAN.to_vec();
    extra.extend([
        "result.state.marchStopDetail",
        detail.as_str(),
        "result.state.marchStopNotified",
        notified.as_str(),
    ]);
    assert_response_keys("marsz zatrzymany", &moved, &extra);
}

/// Pelny zestaw pol JSON odpowiedzi `MoveUnit` (sciezki kluczy, elementy tablic jako `[]`).
/// Swiadoma zmiana kontraktu mostu = zmiana tej listy razem z typami frontu.
const RESPONSE_KEYS: &str = "
    contractVersion
    requestId
    result
    result.kind
    result.state
    result.state.cities
    result.state.cities[].culture
    result.state.cities[].id
    result.state.cities[].isCapital
    result.state.cities[].name
    result.state.cities[].ownerId
    result.state.cities[].population
    result.state.cities[].position
    result.state.cities[].position.x
    result.state.cities[].position.y
    result.state.lastAdvancedPhases
    result.state.map
    result.state.map.height
    result.state.map.tileCount
    result.state.map.width
    result.state.movedByPlayerThisTurn
    result.state.params
    result.state.params.advanced
    result.state.params.advanced.barbariansLevel
    result.state.params.advanced.battleAlwaysManual
    result.state.params.advanced.buildingCostPace
    result.state.params.advanced.cityLimitBase
    result.state.params.advanced.cityStateDifficultyOverride
    result.state.params.advanced.kosztJednostekPace
    result.state.params.advanced.landFractionCustom
    result.state.params.advanced.landFractionPercent
    result.state.params.advanced.ruchSwiataPace
    result.state.params.advanced.victoryMode
    result.state.params.advanced.wzrostLudnosciPace
    result.state.params.cityStatesCount
    result.state.params.civId
    result.state.params.civName
    result.state.params.civTypesCount
    result.state.params.difficulty
    result.state.params.epoch
    result.state.params.epochId
    result.state.params.landFractionPercent
    result.state.params.mapDetailQuality
    result.state.params.mapDetailQualityLabel
    result.state.params.mapQuality
    result.state.params.mapQualityLabel
    result.state.params.mapSize
    result.state.params.renderQuality
    result.state.params.renderQualityLabel
    result.state.params.rivals
    result.state.params.seed
    result.state.params.selectedAiCivIds
    result.state.params.speed
    result.state.params.typSwiata
    result.state.params.unsupportedFeatures
    result.state.params.villageRewardsEnabled
    result.state.params.worldDensity
    result.state.params.worldDensity.desert
    result.state.params.worldDensity.forest
    result.state.params.worldDensity.relief
    result.state.params.worldDensity.resources
    result.state.params.worldDensity.rivers
    result.state.params.worldDensityLabels
    result.state.params.worldDensityLabels.desert
    result.state.params.worldDensityLabels.forest
    result.state.params.worldDensityLabels.relief
    result.state.params.worldDensityLabels.resources
    result.state.params.worldDensityLabels.rivers
    result.state.params.worldType
    result.state.phase
    result.state.players
    result.state.players[].civilization
    result.state.players[].id
    result.state.players[].isHuman
    result.state.players[].name
    result.state.selectedUnitId
    result.state.sessionId
    result.state.stateVersion
    result.state.status
    result.state.turn
    result.state.units
    result.state.units[].id
    result.state.units[].kind
    result.state.units[].movement
    result.state.units[].movementMax
    result.state.units[].ownerId
    result.state.units[].position
    result.state.units[].position.x
    result.state.units[].position.y
    result.state.units[].selected
    sessionGeneration
";
