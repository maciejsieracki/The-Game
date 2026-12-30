//! Wzorzec odpowiedzi `GetDiploList` dla frontu (`src-tauri/frontend-v2/src/diploList.fixture.mjs`): prawdziwy silnik i most,
//! stan domyślnej nowej gry z dopisanymi kontaktami, relacjami, traktatami, miastami i jednostkami (gra jeszcze ich
//! nie tworzy sama). Uruchomienie i Cargo.toml: raport 10-operator-r1.md.
#![allow(dead_code)]
#[path = "<worktree>/rust-port/engine/src/bridge.rs"]
mod bridge;
use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::domain::diplomacy::{ActiveDeal, CivilizationPair, Relation, RelationStatus as Status, TreatyKind};
use civ_engine::domain::playable::{PlayableGame, PlayableState};
use civ_engine::domain::PlayerId;
use civ_engine::StartGameParams;
use serde_json::{json, Value};

fn pair(a: u64, b: u64) -> CivilizationPair {
    CivilizationPair::new(PlayerId::new(a), PlayerId::new(b))
}
fn relation(state: &mut PlayableState, a: u64, b: u64, trust: f64, status: Status) {
    state.war.diplomacy.set_relation(pair(a, b), Relation::new(trust, 50.0, status));
}
fn deal(state: &mut PlayableState, kind: TreatyKind, a: u64, b: u64) {
    let deal = ActiveDeal::new(kind, PlayerId::new(a), PlayerId::new(b), 1, None);
    state.war.diplomacy.add_deal(deal);
}
/// Discovered owners of seat 1 (web human 0), written in the web shape `[[humanId, [ownerIds]]]` with web
/// numbering (web = Rust id - 1), as the save holds them. A flat array would be read as web numbering.
fn contacts(state: &mut PlayableState, ids: &[u64]) {
    let web: Vec<u64> = ids.iter().map(|&id| id - 1).collect();
    state.war.opaque.insert("diplomaticallyDiscoveredOwners".to_owned(), json!([[0, web]]));
}
fn city(state: &mut PlayableState, id: u64, owner: u64, name: &str, at: (i32, i32), capital: bool, population: u32) {
    let city = json!({"id": id, "ownerId": owner, "name": name, "position": {"x": at.0, "y": at.1},
        "isCapital": capital, "population": population});
    state.cities.push(serde_json::from_value(city).expect("city"));
}
fn unit(state: &mut PlayableState, id: u64, owner: u64, at: (i32, i32)) {
    let unit = json!({"id": id, "ownerId": owner, "kind": "Warrior", "position": {"x": at.0, "y": at.1},
        "movement": 2, "movementMax": 2, "selected": false});
    state.units.push(serde_json::from_value(unit).expect("unit"));
}
/// Odpowiedź mostu; ze stanu zostają miasta (front czyta z niego tylko je).
fn answer(name: &str, state: &PlayableState) -> Value {
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state.clone())));
    let dispatch = bridge.handle(BridgeRequest::new("diplo", EngineCommand::GetDiploList)).expect("get_diplo_list");
    let response = serde_json::to_value(&dispatch.response).expect("json");
    json!({"name": name, "cities": response["result"]["state"]["cities"], "diploList": response["diploList"]})
}

fn main() {
    let mut state = PlayableGame::new(StartGameParams::default()).expect("start").state().clone();
    let mut steps = vec![answer("nobody is known", &state)];

    contacts(&mut state, &[2, 3, 4, 9, 16, 23]);
    city(&mut state, 1, 1, "Rzym", (126, 63), true, 3);
    city(&mut state, 2, 2, "Ateny", (57, 54), true, 5);
    city(&mut state, 3, 2, "Efez", (59, 54), false, 2);
    city(&mut state, 4, 9, "Cusco", (41, 34), true, 4);
    for (id, at) in [(11, (57, 55)), (12, (58, 54)), (13, (59, 55))] {
        unit(&mut state, id, 2, at);
    }
    relation(&mut state, 1, 2, 12.0, Status::War);
    for enemy in [3, 9, 16, 23, 10] {
        relation(&mut state, 2, enemy, 10.0, Status::War); // 10 is not known to the player
    }
    relation(&mut state, 1, 3, 90.0, Status::Peace);
    relation(&mut state, 1, 9, 44.6, Status::Peace);
    deal(&mut state, TreatyKind::FullAlliance, 1, 3);
    deal(&mut state, TreatyKind::TradeRoute, 1, 3);
    deal(&mut state, TreatyKind::Nap, 1, 9);
    deal(&mut state, TreatyKind::Exchange, 9, 16);
    steps.push(answer("six known states, one war", &state));

    state.turn += 1;
    contacts(&mut state, &[2, 3, 4, 9, 16, 23, 24]);
    relation(&mut state, 1, 2, 30.0, Status::Peace);
    relation(&mut state, 1, 9, 20.0, Status::War);
    relation(&mut state, 1, 16, 5.0, Status::War);
    state.cities[1].population = 6;
    steps.push(answer("a new state is known, two wars", &state));
    println!("{}", serde_json::to_string(&steps).expect("json"));
}
