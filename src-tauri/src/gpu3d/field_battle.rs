//! Field battle after a march with an attack (R-CLAUDE-D6-BITWA-OKNO-20261231;
//! web `openPlayerMapUnitAttackCore`, `main.ts:33404-33638` @07d2fbd72).
//!
//! The window with the choice is in `main`. Nothing is sent for it apart: the
//! battle is a part of the state, so the event of the march is enough:
//!
//! march of [`super::map_click::run_click`] -> `PlayableState::field_battle`
//! -> [`super::state_event::STATE_EVENT`] at the end of the glide ->
//! `frontend-v2/src/controller/fieldBattle.ts` -> `ResolveFieldBattle` or
//! `CancelFieldBattle` through `engine_command`, which reloads the 3D window.

use civ_engine::domain::playable::PlayableState;

/// A battle waits for the player: a click on the map does nothing
/// (`isPreBattleOpen()` in `isWorldMapUnitMode`, `main.ts:6735`). The engine
/// refuses the orders itself; this also keeps the city panel and the choices
/// of `main` from opening under the window.
#[must_use]
pub fn covers_map(state: &PlayableState) -> bool {
    state.field_battle.is_some()
}

#[cfg(test)]
mod tests {
    use std::sync::{Arc, Mutex};

    use civ_engine::domain::playable::PlayableGame;
    use serde_json::{json, Map, Value};

    use crate::bridge::{
        BridgeError, BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand,
    };
    use crate::gpu3d::camera::{CameraRig, WindowInput};
    use crate::gpu3d::city_panel::CityPanelClick;
    use crate::gpu3d::city_pick::{answer, CityPickGate, FromMain};
    use crate::gpu3d::map_click::{run_click, ClickEffect, MapClick};
    use crate::gpu3d::scene::SessionScene;
    use crate::gpu3d::{UI_WINDOW_LABEL, WINDOW_LABEL};

    type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

    const SCOUT: u64 = 1;
    const WARRIOR: u64 = 2;
    /// Unit of owner 30.
    const FOE: u64 = 3;
    /// The only city of the player, with no unit in it.
    const ROME: (i32, i32) = (126, 63);

    /// What the engine gives for the battle of [`with_battle`], and what
    /// `main` sends. `controller/fieldBattle.test.mjs` shows these values in
    /// the real `main.ts` and checks that it sends these commands.
    fn fixture() -> Value {
        serde_json::from_str(include_str!(
            "../../frontend-v2/src/controller/fixtures/field-battle.json"
        ))
        .expect("fixture")
    }

    fn try_send(engine: &SharedEngine, command: &Value) -> Result<BridgeResponse, BridgeError> {
        let command: EngineCommand = serde_json::from_value(command.clone()).expect("command");
        let mut engine = engine.lock().expect("lock");
        let answer = engine.handle(BridgeRequest::new("field-battle", command));
        answer.map(|dispatch| dispatch.response)
    }

    fn send(engine: &SharedEngine, command: &Value) -> BridgeResponse {
        try_send(engine, command).expect("accepted")
    }

    fn json_of(engine: &SharedEngine, command: &Value) -> Value {
        serde_json::to_value(send(engine, command)).expect("json")
    }

    fn state(engine: &SharedEngine) -> Value {
        json_of(engine, &json!({ "kind": "get_state" }))["result"]["state"].take()
    }

    fn new_engine() -> SharedEngine {
        Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())))
    }

    /// The default game after the first city, at war with owner 30, after the
    /// march of the warrior on the enemy unit; and its generation.
    fn with_battle() -> (SharedEngine, u64) {
        let first = new_engine();
        send(&first, &json!({ "kind": "create_session" }));
        send(&first, &json!({ "kind": "found_first_city" }));
        let save = send(&first, &json!({ "kind": "save_game" })).save_game;
        let mut save: Value = serde_json::from_str(&save.expect("save")).expect("json");
        let hexes = [(SCOUT, 129), (WARRIOR, 129), (FOE, 131)];
        for list in ["/state/units", "/playable/state/units"] {
            let units = save.pointer_mut(list).and_then(Value::as_array_mut);
            for unit in units.expect("units") {
                for (id, x) in hexes {
                    if unit["id"] == json!(id) {
                        unit["position"] = json!({ "x": x, "y": 60 });
                    }
                }
            }
        }
        let relation = "/state/war/rustDiplomacyState/relations/1_30/status";
        *save.pointer_mut(relation).expect("relation") = json!("wojna");

        let engine = new_engine();
        let load = json!({ "kind": "load_game", "save": save.to_string() });
        let generation = send(&engine, &load).session_generation.expect("generation");
        let select = json!({ "kind": "select_unit", "unit_id": WARRIOR });
        send(&engine, &select);
        let march = json!({
            "kind": "move_unit", "unit_id": WARRIOR,
            "destination": { "x": 131, "y": 60 }, "attack_unit_id": FOE,
        });
        send(&engine, &march);
        (engine, generation)
    }

    /// The part of the frame that the window reads.
    fn frame(engine: &SharedEngine, generation: u64) -> Value {
        let scene = SessionScene::load(Arc::clone(engine), generation).expect("scene");
        let frame = serde_json::to_value(scene.last_frame().expect("frame")).expect("json");
        json!({ "viewer": frame["viewer"], "owners": frame["owners"], "units": frame["units"] })
    }

    /// A left click on Rome in the 3D window.
    fn click_rome(engine: &SharedEngine, generation: u64) -> ClickEffect {
        let scene = SessionScene::load(Arc::clone(engine), generation).expect("scene");
        let mut rig = CameraRig::new(800, 500);
        let (w, h) = scene.map_size();
        rig.set_map(w, h, generation);
        let ((q, r), dist) = (ROME, Some(9.0));
        rig.apply(&WindowInput::FocusHex { q, r, dist });
        let click = MapClick {
            x: 400.0,
            y: 250.0,
            drag: false,
        };
        run_click(&scene, engine, &rig, click, 1, &mut None).expect("click")
    }

    /// `fixtures/field-battle.json` is what the engine gives today. With
    /// `CIV_FIELD_BATTLE_WRITE` = a path, the present values are left there.
    #[test]
    fn the_fixture_of_the_window_comes_from_the_engine() {
        let (engine, generation) = with_battle();
        let before = state(&engine);
        let window = &before["fieldBattle"];
        let mut cards = Map::new();
        for id in [WARRIOR, FOE] {
            let card = json_of(&engine, &json!({ "kind": "get_unit_card", "unit_id": id }));
            let power = json!({ "kind": "get_field_power", "unit_ids": [id] });
            let power = json_of(&engine, &power);
            let both = json!({ "unitCard": card["unitCard"], "fieldPower": power["fieldPower"] });
            cards.insert(id.to_string(), both);
        }
        let frame_before = frame(&engine, generation);
        let resolve = json!({ "kind": "resolve_field_battle" });
        let outcome = json_of(&engine, &resolve)["fieldBattle"].take();
        let after = state(&engine);
        let now = json!({
            "state": {
                "turn": before["turn"], "units": before["units"], "ownerLabels": before["ownerLabels"],
                "cities": before["cities"], "fieldBattle": window,
            },
            "frame": frame_before,
            "cards": cards,
            "shown": { "kind": "fieldBattleShown" },
            "resolve": resolve,
            "cancel": { "kind": "cancel_field_battle" },
            "outcome": outcome,
            "after": {
                "units": after["units"], "fieldBattlesResolved": after["fieldBattlesResolved"],
                "frame": frame(&engine, generation),
            },
        });
        if let Some(path) = std::env::var_os("CIV_FIELD_BATTLE_WRITE") {
            std::fs::write(path, serde_json::to_string(&now).expect("json")).expect("write");
        }
        assert!(window["preBattleSzanseAtkPct"].is_u64(), "{window}");
        assert_eq!(after.get("fieldBattle"), None, "the battle is over");
        assert_eq!(now, fixture());
    }

    /// While the battle waits, the map of the 3D window gives nothing: no
    /// panel of the city opens under the window of `main`. After either answer
    /// the same click works and the engine takes orders again.
    #[test]
    fn the_map_waits_for_the_answer_and_works_after_it() {
        let select = json!({ "kind": "select_unit", "unit_id": SCOUT });
        for answer in ["resolve", "cancel"] {
            // The warrior stays selected, so a click on Rome is a march, which
            // the engine refuses. Without a selection only the map itself
            // keeps the panel closed (like the choice of a walled city, which
            // is no order either).
            let (engine, generation) = with_battle();
            let mut game = engine.lock().expect("lock").adapter().state().clone();
            game.selected_unit_id = None;
            *engine.lock().expect("lock").adapter_mut() =
                CivEngineAdapter::from_game(PlayableGame::from_state(game));
            let before = state(&engine);
            assert_eq!(
                click_rome(&engine, generation),
                ClickEffect::None,
                "{answer}"
            );
            assert!(try_send(&engine, &select).is_err(), "{answer}");
            assert!(state(&engine) == before, "{answer}: the state changed");

            send(&engine, &fixture()[answer]);
            send(&engine, &select);
            send(&engine, &json!({ "kind": "clear_selection" }));
            let open = ClickEffect::CityPanel(CityPanelClick::Open {
                session_generation: generation,
                city_id: 1,
            });
            assert_eq!(click_rome(&engine, generation), open, "{answer}");
            send(&engine, &json!({ "kind": "advance_turn" }));
        }
    }

    /// `main` tells that the window is on the screen and comes to the front.
    #[test]
    fn the_window_brings_main_to_the_front() {
        let shown = &fixture()["shown"];
        assert_eq!(FromMain::from_payload(WINDOW_LABEL, shown), None);
        let from_main = FromMain::from_payload(UI_WINDOW_LABEL, shown).expect("answer");
        let gate = CityPickGate::default();
        assert_eq!(answer(&gate, from_main), Some(UI_WINDOW_LABEL));
    }
}
