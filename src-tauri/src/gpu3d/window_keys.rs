//! Space, Escape, N, 1, 2, Enter, the arrows and Ctrl or Meta with S or L pressed
//! in the 3D window
//! (R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223).
//!
//! The web has one `keydown` listener for the whole page (`main.ts:43908-44040`
//! @07d2fbd72). Its port lives in the `main` window, with the panels, the army
//! cycle and the end of turn, so the 3D window only passes these keys on:
//!
//! `input.js` -> command `gpu3d_input` -> [`MapKey::route`] -> event
//! [`KEY_EVENT`] -> `frontend-v2/src/controller/mapWindowKeys.ts`.
//!
//! Ctrl or Meta with S or L are the quick save and the list of saves (web
//! `main.ts:44012-44024`, R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231). The
//! web listener asks about no battle and no march for them, so they always go
//! on. S pans the camera as well, like in the web (`camera.ts:222`): the page
//! sends it twice, like an arrow.
//!
//! 1, 2 and Enter answer the choice "city or unit?" that a click on the map
//! opened in `main` ([`super::city_pick`]), Space too; without it `main` drops
//! them. An arrow goes from tile to tile there and pans the map as well, so
//! the page sends it twice: as a camera key and as a [`MapKey`].
//!
//! While the city panel is open, left, right, comma and period change the city
//! (web `cityUxFrame.ts:131-146`) and Escape closes the panel
//! (`escapeOverlayStack.ts:59-66`), also under a battle. That stack of the web
//! asks about no battle for any overlay, so under one Escape always goes to
//! `main`, marked `overlayOnly` when no city panel is open: `main` closes its
//! top overlay and does nothing else with it
//! (R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230). The arrows are the copy
//! above; comma and period come as the payload of the cameras, which do not use
//! them, and go to `main` instead. On a layout where such a key is a key of a
//! camera or of the battle too (Dvorak), it comes twice like an arrow, the
//! second time with `panelOnly`.
//!
//! The event leaves the command handler, not the render thread: a key pressed
//! while a turn is ending reaches `main` before its end of turn is over and is
//! refused there. The render thread only reports what `main` cannot see (an
//! open battle, a unit on the move) in [`LoopStats`].

use serde::{Deserialize, Serialize};

use super::camera::{KeyEvent, WindowInput};
use super::runtime::LoopStats;
use super::WINDOW_LABEL;

/// Event for the `main` window; payload [`MapKey`].
pub const KEY_EVENT: &str = "map3d://key";

/// Event for the `main` window; payload `bool`: a battle covers the map. The
/// battle of the web keeps its camera keys from scrolling the page
/// (`preventDefault`, `battleScene.ts:10802-10834`). The key events of `main`
/// are its own and it has to decide at once, so it must know beforehand
/// (`frontend-v2/src/controller/cameraKeys.ts`).
pub const BATTLE_EVENT: &str = "map3d://battle";

/// Tells `main` when a battle opens and when the map is back, once each. The
/// render loop holds it: when the loop ends or panics, the battle ends too.
pub struct BattleSignal<F: Fn(bool)> {
    told: bool,
    emit: F,
}

impl<F: Fn(bool)> BattleSignal<F> {
    pub const fn new(emit: F) -> Self {
        Self { told: false, emit }
    }

    /// Once per frame, after the last thing that opens or closes a battle.
    pub fn tell(&mut self, open: bool) {
        if std::mem::replace(&mut self.told, open) != open {
            (self.emit)(open);
        }
    }
}

impl<F: Fn(bool)> Drop for BattleSignal<F> {
    fn drop(&mut self) {
        self.tell(false);
    }
}

/// The fields of the DOM `KeyboardEvent` read by the handlers of `main`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MapKey {
    key: String,
    code: String,
    repeat: bool,
    /// The modifiers, only with a save key.
    #[serde(
        default,
        rename = "ctrlKey",
        skip_serializing_if = "std::ops::Not::not"
    )]
    ctrl_key: bool,
    #[serde(
        default,
        rename = "metaKey",
        skip_serializing_if = "std::ops::Not::not"
    )]
    meta_key: bool,
    /// Comma or period: does nothing in `main` but change the city.
    #[serde(default, rename = "panelOnly", skip_serializing)]
    panel_only: bool,
    /// Escape under a battle without the city panel: only for an overlay of
    /// `main`, never for the map. Set by [`MapKey::route`].
    #[serde(
        default,
        rename = "overlayOnly",
        skip_serializing_if = "std::ops::Not::not"
    )]
    overlay_only: bool,
}

impl MapKey {
    /// The key of one `gpu3d_input` call; `None` = not a key for `main`.
    /// `input.js` adds `code` and `repeat` only to Space, Escape, N, 1, 2,
    /// Enter and the second payload of an arrow or of a key of the city panel.
    #[must_use]
    pub fn from_payload(sender: &str, input: &serde_json::Value) -> Option<Self> {
        if sender != WINDOW_LABEL {
            return None;
        }
        if input["kind"] == "keyDown" {
            if let Ok(key) = Self::deserialize(input) {
                return Some(key);
            }
        }
        // Comma and period: a camera payload that no camera uses. One that is
        // also a key of a camera (Dvorak: `,` at `KeyW`, `w` at `Comma`) stays
        // with the render thread, which asks `city_panel_takes`; `main` has
        // its copy.
        let input = WindowInput::deserialize(input).ok()?;
        let KeyEvent { key, code, .. } = input
            .key_event()
            .filter(|e| e.switches_city() && !input.is_main_key())?;
        Some(Self {
            key: key.to_owned(),
            code: code.to_owned(),
            // Not in the payload; the panel does not read it.
            repeat: false,
            ctrl_key: false,
            meta_key: false,
            panel_only: true,
            overlay_only: false,
        })
    }

    /// Whether the open city panel takes this key: it changes the city, or
    /// Escape closes the panel.
    fn is_for_the_panel(&self) -> bool {
        self.key == "Escape"
            || KeyEvent {
                down: true,
                key: &self.key,
                code: &self.code,
            }
            .switches_city()
    }

    /// Quick save or the list of saves.
    fn is_save_key(&self) -> bool {
        (self.ctrl_key || self.meta_key)
            && (self.key.eq_ignore_ascii_case("s") || self.key.eq_ignore_ascii_case("l"))
    }

    /// Hands the key to `emit(event, key)` unless the web would ignore it: a
    /// battle covers the map (`isWorldMapUnitMode`, `main.ts:6733`), Space
    /// while a unit moves (`isAnimating`, `:43936`), or comma and period without
    /// the city panel. A save key always passes. A key of the open city panel
    /// passes: its listeners ask about no battle. Nor does the stack of Escape: under a battle it goes on
    /// marked `overlayOnly`, and `main` drops it when it has no overlay. An
    /// Escape that finds the panel closed after all comes back from `main`,
    /// and under a battle the render thread ignores it.
    ///
    /// # Errors
    ///
    /// The error of `emit`.
    pub fn route<E>(
        mut self,
        guards: &LoopStats,
        emit: impl FnOnce(&str, Self) -> Result<(), E>,
    ) -> Result<(), E> {
        let space = self.code == "Space" || self.key == " ";
        let for_panel = guards.city_panel_open && self.is_for_the_panel();
        self.overlay_only = !for_panel && guards.battle_open && self.key == "Escape";
        let stopped = !for_panel
            && !self.overlay_only
            && !self.is_save_key()
            && (guards.battle_open || (space && guards.gliding) || self.panel_only);
        if stopped {
            return Ok(());
        }
        emit(KEY_EVENT, self)
    }
}

#[cfg(test)]
mod tests {
    use std::sync::{mpsc, Arc, Mutex};

    use super::super::camera::WindowInput;
    use super::super::pacing::LoopCmd;
    use super::super::surface::SurfacePhase;
    use super::super::{parse_input, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL};
    use super::*;
    use serde_json::Value;

    /// One key of `testdata/map-keys.json`. The node test
    /// `mapWindowKeys.test.mjs` plays `dom` on the real `input.js`, checks that
    /// it sends `sent`, gives `event` to the real `main.ts` and checks `effect`
    /// and `back`.
    #[derive(Deserialize)]
    struct Step {
        /// Payload of `gpu3d_input` from the 3D window.
        sent: Value,
        /// Payload of [`KEY_EVENT`]; `None` = the key stays in the 3D window.
        event: Option<Value>,
        /// Payload of [`KEY_EVENT`] under a battle; `None` = the key stays in
        /// the 3D window.
        battle: Option<Value>,
        effect: Option<String>,
        /// Payload of `gpu3d_input` which `main` answers with.
        back: Option<Value>,
        /// An arrow: what the page sends after `sent`.
        copy: Option<Copy>,
    }

    /// The payload for `main` of a key which the render thread takes too.
    #[derive(Deserialize)]
    struct Copy {
        sent: Value,
        event: Value,
    }

    fn steps() -> Vec<Step> {
        serde_json::from_str(include_str!("testdata/map-keys.json")).expect("fixture")
    }

    /// What one `gpu3d_input` call does: the event for `main` and the inputs
    /// of the render thread.
    pub(super) fn call(
        sender: &str,
        sent: &Value,
        guards: &LoopStats,
    ) -> (Option<(String, Value)>, Vec<WindowInput>) {
        let (tx, rx) = mpsc::channel();
        let handle = Gpu3dHandle {
            tx: Mutex::new(tx),
            join: Mutex::new(None),
            stats: Arc::new(Mutex::new(guards.clone())),
            surface: Mutex::new(SurfaceSlot {
                phase: SurfacePhase::default(),
                start: None,
            }),
        };
        let input = parse_input(sender, sent.clone()).expect("accepted");
        let key = MapKey::from_payload(sender, sent);
        // A key for `main` pressed under a battle is a gesture of its audio as well.
        let gesture = key.is_some() && guards.battle_open;
        let mut gestures = 0;
        let mut event = None;
        handle
            .take(key, input, |name, key| {
                event = Some((name.to_owned(), serde_json::to_value(key)?));
                Ok::<_, serde_json::Error>(())
            })
            .expect("emit");
        let inputs = rx.try_iter().filter_map(|cmd| match cmd {
            LoopCmd::Input(input) => Some(input),
            LoopCmd::Gesture => {
                gestures += 1;
                None
            }
            other => panic!("{other:?}"),
        });
        let inputs = inputs.collect();
        assert_eq!(gestures, usize::from(gesture), "{sent}");
        (event, inputs)
    }

    /// Each key goes to one place: the event for `main` or the render thread.
    #[test]
    fn map_window_keys_reach_main_as_in_the_fixture() {
        let free = LoopStats::default();
        for step in steps() {
            let sent = &step.sent;
            let (event, inputs) = call(WINDOW_LABEL, sent, &free);
            assert_eq!(inputs.len(), usize::from(step.event.is_none()), "{sent}");
            let want = step.event.map(|e| (KEY_EVENT.to_owned(), e));
            assert_eq!(event, want, "{sent}");
            // What `main` sends goes to the render thread, never back to `main`.
            if let Some(back) = &step.back {
                let escape = WindowInput::KeyDown {
                    key: "Escape".to_owned(),
                };
                assert_eq!(call(UI_WINDOW_LABEL, back, &free), (None, vec![escape]));
            }
            assert_eq!(MapKey::from_payload(UI_WINDOW_LABEL, sent), None);
            assert_eq!(
                step.copy.is_some(),
                sent["key"].to_string().contains("Arrow")
            );
            if let Some(Copy { sent, event }) = step.copy {
                let want = Some((KEY_EVENT.to_owned(), event));
                assert_eq!(call(WINDOW_LABEL, &sent, &free), (want, vec![]), "{sent}");
                let battle = LoopStats {
                    battle_open: true,
                    ..Default::default()
                };
                assert_eq!(call(WINDOW_LABEL, &sent, &battle), (None, vec![]), "{sent}");
            }
        }
    }

    /// Escape goes on for an overlay of `main` only (web
    /// `escapeOverlayStack.ts:59-66`), every other key stops.
    #[test]
    fn a_battle_stops_every_key_but_escape_and_a_glide_only_space() {
        let battle = LoopStats {
            battle_open: true,
            ..Default::default()
        };
        let glide = LoopStats {
            gliding: true,
            ..Default::default()
        };
        let mut seen = std::collections::BTreeSet::new();
        for step in steps().iter().filter(|s| s.event.is_some()) {
            let sent = &step.sent;
            let want = step.battle.clone().map(|e| (KEY_EVENT.to_owned(), e));
            assert_eq!(want.is_some(), sent["key"] == "Escape", "{sent}");
            assert_eq!(call(WINDOW_LABEL, sent, &battle), (want, vec![]), "{sent}");
            let (event, inputs) = call(WINDOW_LABEL, sent, &glide);
            assert_eq!(event.is_none(), sent["key"] == " ", "{sent}");
            assert!(inputs.is_empty(), "{sent}");
            seen.extend(step.effect.clone());
        }
        assert_eq!(Vec::from_iter(seen), ["endTurn", "escape", "space"]);
    }

    /// Escape passes always, marked for the overlays under a battle without the
    /// panel; the copy of a panel key (Dvorak) passes only for the panel, also
    /// on the map, and shows nothing of its mark to `main`.
    #[test]
    fn escape_passes_and_the_copies_for_the_open_panel_only() {
        let guards = |city_panel_open, battle_open| LoopStats {
            city_panel_open,
            battle_open,
            ..Default::default()
        };
        let escape = serde_json::json!({ "key": "Escape", "code": "Escape", "repeat": true });
        let copy = serde_json::json!({ "key": "w", "code": "Comma", "repeat": true });
        for (event, mark) in [(escape, false), (copy, true)] {
            let mut sent = event.clone();
            sent["kind"] = "keyDown".into();
            if mark {
                sent["panelOnly"] = true.into();
            }
            for (panel, battle) in [(true, true), (true, false), (false, true), (false, false)] {
                let passes = panel || !mark;
                let mut told = event.clone();
                if !mark && battle && !panel {
                    told["overlayOnly"] = true.into();
                }
                let want = passes.then(|| (KEY_EVENT.to_owned(), told));
                let got = call(WINDOW_LABEL, &sent, &guards(panel, battle));
                assert_eq!(got, (want, vec![]), "{sent} {panel} {battle}");
            }
        }
    }

    /// The mark is set by the routing alone, never taken from the page.
    #[test]
    fn the_page_cannot_mark_a_key_for_the_overlays() {
        let sent = serde_json::json!(
            { "kind": "keyDown", "key": "Escape", "code": "Escape", "repeat": false, "overlayOnly": true }
        );
        let event = serde_json::json!({ "key": "Escape", "code": "Escape", "repeat": false });
        let want = Some((KEY_EVENT.to_owned(), event));
        assert_eq!(
            call(WINDOW_LABEL, &sent, &LoopStats::default()),
            (want, vec![])
        );
    }

    /// Comma and period go to `main` only for the open panel, and a key with
    /// another job keeps it (web `main.ts:44027`: N by `key`).
    #[test]
    fn comma_and_period_are_keys_of_the_open_panel_only() {
        let panel = LoopStats {
            city_panel_open: true,
            ..Default::default()
        };
        let closed = LoopStats::default();
        for kind in ["codeDown", "codeUp"] {
            for (key, code) in [(",", "Comma"), (".", "Period"), ("б", "Comma")] {
                let sent = serde_json::json!({ "kind": kind, "key": key, "code": code });
                let event = serde_json::json!({ "key": key, "code": code, "repeat": false });
                let down = kind == "codeDown";
                let want = down.then(|| (KEY_EVENT.to_owned(), event));
                let (to_main, inputs) = call(WINDOW_LABEL, &sent, &panel);
                assert_eq!((to_main, inputs.len()), (want, usize::from(!down)));
                let (to_main, inputs) = call(WINDOW_LABEL, &sent, &closed);
                assert_eq!((to_main, inputs.len()), (None, usize::from(!down)));
            }
        }
        let n =
            serde_json::json!({ "kind": "keyDown", "key": "n", "code": "Period", "repeat": false });
        assert!(call(WINDOW_LABEL, &n, &closed).0.is_some());
        assert_eq!(MapKey::from_payload(UI_WINDOW_LABEL, &n), None);
        // The dot of the numpad has the `key` of the panel.
        let dot = serde_json::json!({ "kind": "codeDown", "key": ".", "code": "NumpadDecimal" });
        assert!(call(WINDOW_LABEL, &dot, &panel).0.is_some());
    }

    /// One key of `testdata/save-keys.json`. The node test
    /// `main.saveKeys.test.mjs` plays `dom` on the real `input.js`, checks
    /// `sent` and `prevented`, gives `event` to the real `main.ts` and checks
    /// `effect`.
    #[derive(Deserialize)]
    struct SaveStep {
        sent: Vec<Value>,
        /// Payload of [`KEY_EVENT`]; `None` = nothing goes to `main`.
        event: Option<Value>,
    }

    /// Ctrl or Meta with S or L go to `main` once each, in every state of the
    /// loop, and S keeps panning the camera (web `main.ts:44012-44024`).
    #[test]
    fn save_keys_reach_main_in_every_state() {
        let steps: Vec<SaveStep> =
            serde_json::from_str(include_str!("testdata/save-keys.json")).expect("fixture");
        for (battle_open, gliding, city_panel_open) in
            (0..8).map(|n| (n & 1 != 0, n & 2 != 0, n & 4 != 0))
        {
            let guards = LoopStats {
                battle_open,
                gliding,
                city_panel_open,
                ..Default::default()
            };
            for step in &steps {
                let (mut events, mut inputs) = (Vec::new(), 0);
                for sent in &step.sent {
                    let (event, to_loop) = call(WINDOW_LABEL, sent, &guards);
                    events.extend(event);
                    inputs += to_loop.len();
                    assert_eq!(MapKey::from_payload(UI_WINDOW_LABEL, sent), None);
                }
                let want = Vec::from_iter(step.event.clone().map(|e| (KEY_EVENT.to_owned(), e)));
                assert_eq!(events, want, "{:?} {guards:?}", step.sent);
                assert_eq!(inputs, step.sent.len() - want.len(), "{:?}", step.sent);
            }
        }
    }

    /// Only `main` may say that the list of saves is about to be drawn; that
    /// brings `main` to the front.
    #[test]
    fn the_load_list_brings_main_forward() {
        use super::super::city_pick::{answer, CityPickGate, FromMain};
        let sent = serde_json::json!({ "kind": "loadListShown" });
        assert_eq!(FromMain::from_payload(WINDOW_LABEL, &sent), None);
        let from_main = FromMain::from_payload(UI_WINDOW_LABEL, &sent).expect("answer");
        assert_eq!(
            answer(&CityPickGate::default(), from_main),
            Some(UI_WINDOW_LABEL)
        );
    }

    /// The battle guard is for the game keys only: the camera keys go on to the
    /// render thread, where they move the battle camera
    /// ([`super::super::battle_camera`]).
    #[test]
    fn a_battle_leaves_the_camera_keys_to_the_render_thread() {
        let battle = LoopStats {
            battle_open: true,
            ..Default::default()
        };
        let arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
        for key in ["w", "a", "s", "d", "+", "-"].into_iter().chain(arrows) {
            let key = key.to_owned();
            for (kind, input) in [
                ("keyDown", WindowInput::KeyDown { key: key.clone() }),
                ("keyUp", WindowInput::KeyUp { key: key.clone() }),
            ] {
                let sent = serde_json::json!({ "kind": kind, "key": key });
                assert_eq!(
                    call(WINDOW_LABEL, &sent, &battle),
                    (None, vec![input]),
                    "{sent}"
                );
            }
        }
    }
}

/// The keys `main` gets for `sent` of a step of `testdata/battle-city-keys.json`:
/// its `event`, plus the Escape of the 3D window in a battle without the city
/// panel. The web stack of Escape takes it for any overlay
/// (`escapeOverlayStack.ts:59-66`); the fixture has no overlay but the panel.
#[cfg(test)]
pub(super) fn keys_for_main(
    event: Option<&serde_json::Value>,
    sent: &[serde_json::Value],
    panel: bool,
    battle: bool,
) -> Vec<serde_json::Value> {
    let mut want = Vec::from_iter(event.cloned());
    let escape = sent
        .iter()
        .find(|sent| sent["kind"] == "keyDown" && sent["key"] == "Escape");
    if let Some(sent) = escape.filter(|_| battle && !panel && want.is_empty()) {
        let mut key = sent.clone();
        key.as_object_mut().expect("payload").remove("kind");
        key["overlayOnly"] = true.into();
        want.push(key);
    }
    want
}

/// The signal [`BATTLE_EVENT`] over a real storm, in the steps of the loop.
#[cfg(test)]
mod battle_signal_tests {
    use std::cell::RefCell;
    use std::rc::Rc;
    use std::sync::{Arc, Mutex};

    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::{
        PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState,
        PlayableTerrain, PlayableUnit, PlayableUnitKind,
    };
    use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
    use serde_json::Value;

    use super::super::camera::CameraRig;
    use super::super::pacing::{FramePlan, LoopCmd, LoopState};
    use super::super::runtime::{
        handle_cmd, test_battle, test_reload_world, test_siege, test_to_main, test_world,
        tick_frame, World,
    };
    use super::super::runtime::{publish_guards, LoopStats};
    use super::super::scene::SessionScene;
    use super::super::siege_end::SiegeEndDesk;
    use super::super::siege_lead::SiegeInbox;
    use super::super::{UI_WINDOW_LABEL, WINDOW_LABEL};
    use super::tests::call;
    use super::{keys_for_main, BattleSignal};
    use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
    use crate::handle_request;

    const HUMAN: u64 = 1;
    const ENEMY: u64 = 101;
    const CITY: u64 = 900;
    const ANCHOR: u64 = 7001;
    const START: EngineCommand = EngineCommand::StartSiegeStorm {
        city_id: CITY,
        unit_id: ANCHOR,
    };

    /// The player besieges a walled city of 101.
    fn siege() -> PlayableGame {
        let start = PlayableGame::new_with_fixture_map(Default::default()).expect("start");
        let mut st: PlayableState = start.state().clone();
        for t in &mut st.map.tiles {
            t.terrain = PlayableTerrain::Hills;
            t.passable = true;
        }
        st.units.clear();
        st.economy.units.clear();
        st.players.push(PlayablePlayer {
            id: PlayerId::new(ENEMY),
            name: "wrog".into(),
            civilization: "rzymianie".into(),
            is_human: false,
        });
        st.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
            Relation::new(50.0, 50.0, RelationStatus::War),
        );
        st.cities.push(PlayableCity {
            id: CityId::new(CITY),
            owner_id: PlayerId::new(ENEMY),
            name: "Twierdza".into(),
            position: PositionDto::new(4, 3),
            is_capital: true,
            population: 3,
            culture: 0,
        });
        let walls = std::iter::once("palisada".to_owned()).collect();
        st.stores.buildings_by_city.insert(CITY, walls);
        st.oblegane.insert(CityId::new(CITY));
        for (id, owner, q, ty) in [
            (ANCHOR, HUMAN, 5, "Wojownik"),
            (7002, HUMAN, 5, "Katapulta"),
            (8001, ENEMY, 4, "Wojownik"),
        ] {
            st.units.push(PlayableUnit {
                id: UnitId::new(id),
                owner_id: PlayerId::new(owner),
                kind: PlayableUnitKind::Warrior,
                position: PositionDto::new(q, 3),
                movement: 1u8.into(),
                movement_max: 1u8.into(),
                selected: false,
            });
            let type_id = Some(ty.to_owned());
            let unit = PlayableReplaceUnit {
                type_id,
                ..Default::default()
            };
            st.economy.units.insert(id, unit);
        }
        st.selected_unit_id = Some(ANCHOR);
        PlayableGame::from_state(st)
    }

    /// One [`Loop::frame`] = one iteration of `thread_main`.
    struct Loop {
        engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
        inbox: SiegeInbox,
        world: World,
        rig: CameraRig,
        state: LoopState,
        now: f64,
        signal: BattleSignal<Box<dyn Fn(bool)>>,
        /// What `main` was told.
        told: Rc<RefCell<Vec<bool>>>,
    }

    impl Loop {
        fn new() -> Self {
            let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
            let params = Default::default();
            let new = BridgeRequest::new("new", EngineCommand::CreateSession { params });
            let new = engine.lock().expect("lock").handle(new).expect("session");
            let generation = new.response.session_generation.expect("generation");
            *engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(siege());
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
            let mut rig = CameraRig::new(480, 300);
            let (w, h) = scene.map_size();
            rig.set_map(w, h, generation);
            let mut world = test_world(scene);
            let inbox = SiegeInbox::default();
            test_siege(&mut world, &engine, &inbox, &SiegeEndDesk::default());
            let mut state = LoopState::new(480, 300);
            state.frame_ready();
            let told = Rc::new(RefCell::new(Vec::new()));
            let main = Rc::clone(&told);
            Self {
                engine,
                inbox,
                world,
                rig,
                state,
                now: 0.0,
                signal: BattleSignal::new(Box::new(move |open| main.borrow_mut().push(open))),
                told,
            }
        }

        /// A command of `main`, like `engine_command`.
        fn ui(&mut self, command: EngineCommand) -> Option<String> {
            let inbox = &self.inbox;
            let request = BridgeRequest::new("ui", command);
            let answer = handle_request(&self.engine, request, |skip, r| inbox.accept(skip, r));
            let answer = answer.expect("command of the UI");
            if !answer.events.is_empty() {
                let generation = answer.response.session_generation.expect("generation");
                let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
                let cmd = LoopCmd::SessionChanged { generation };
                handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
            }
            answer.response.save_game
        }

        fn frame(&mut self) {
            self.tick(0.1);
        }

        fn tick(&mut self, dt: f64) {
            self.now += dt;
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            tick_frame(state, world, rig, (dt, self.now), true, &mut |e| {
                panic!("{e}")
            });
            test_to_main(world, &Default::default());
            if let FramePlan::Reload { generation } = state.plan() {
                test_reload_world(world, rig, &self.engine, generation, self.now);
            }
            state.frame_ready();
            self.signal.tell(test_battle(&mut self.world).is_open());
        }

        fn storm(&mut self) {
            self.ui(START);
            self.frame();
        }

        fn told(&self) -> Vec<bool> {
            self.told.borrow().clone()
        }

        /// `gpu3d_input` calls of the window `sender`: the keys `main` gets.
        fn page(&mut self, sender: &str, sent: &[Value]) -> Vec<Value> {
            let mut to_main = Vec::new();
            for sent in sent {
                let mut guards = LoopStats::default();
                publish_guards(&self.world, &self.rig, &mut guards);
                let (event, inputs) = call(sender, sent, &guards);
                to_main.extend(event.map(|(_, key)| key));
                for input in inputs {
                    let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
                    let cmd = LoopCmd::Input(input);
                    handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
                }
            }
            to_main
        }

        fn selected(&self) -> Option<u64> {
            let engine = self.engine.lock().expect("lock");
            engine.adapter().state().selected_unit_id
        }

        /// Speed, bars and pause of the battle; `None` = no battle.
        fn look(&mut self) -> Option<(usize, bool, bool)> {
            let a = test_battle(&mut self.world).active()?;
            Some((a.clock.speed_idx(), a.bars_visible, a.clock.paused()))
        }
    }

    /// Payloads of `sent` of one step of `testdata/save-keys.json`: Ctrl+S is
    /// step 0, Ctrl+L step 5.
    fn save_keys(step: usize) -> Vec<Value> {
        let steps: Value =
            serde_json::from_str(include_str!("testdata/save-keys.json")).expect("fixture");
        steps[step]["sent"].as_array().expect("sent").clone()
    }

    /// Over a real storm the loop publishes a battle, and the save keys still
    /// reach `main`: the web listener asks about no battle for them.
    #[test]
    fn save_keys_pass_a_real_storm() {
        let mut l = Loop::new();
        l.storm();
        assert_eq!(l.told(), [true]);
        let before = l.look();
        for (step, key) in [(0, "s"), (5, "l")] {
            let to_main = l.page(WINDOW_LABEL, &save_keys(step));
            assert_eq!(to_main.len(), 1, "{key}: {to_main:?}");
            assert_eq!(
                (&to_main[0]["key"], &to_main[0]["ctrlKey"]),
                (&key.into(), &true.into())
            );
        }
        assert_eq!(l.look(), before, "no battle key");
    }

    /// The keys from the 3D window, then what `main` does with them
    /// (`main.saveKeys.test.mjs`) on the real engine and the real slot files:
    /// Ctrl+S writes the slot `autosave`, Ctrl+L loads it.
    #[test]
    fn a_quick_save_key_and_a_load_round_trip_through_the_real_slot_files() {
        use crate::save_slots::{load_save, slots_dto, store_last_played, store_save};

        let dir = std::env::temp_dir().join(format!("civ-save-keys-{}", std::process::id()));
        std::fs::remove_dir_all(&dir).ok();
        let mut l = Loop::new();
        let turn = |l: &Loop| l.engine.lock().expect("lock").adapter().state().turn;
        let saved_turn = turn(&l);

        assert_eq!(l.page(WINDOW_LABEL, &save_keys(0))[0]["key"], "s");
        let text = l.ui(EngineCommand::SaveGame).expect("save");
        store_save(
            &dir,
            "autosave",
            &text,
            "Quick save",
            "2026-12-31T12:00:00.000Z",
        )
        .expect("write_save");
        store_last_played(&dir, "autosave").expect("set_last_played");

        l.ui(EngineCommand::AdvanceTurn);
        assert_ne!(turn(&l), saved_turn);

        assert_eq!(l.page(WINDOW_LABEL, &save_keys(5))[0]["key"], "l");
        let listed = slots_dto(&dir).expect("list_saves");
        assert_eq!(listed.last_played.as_deref(), Some("autosave"));
        assert_eq!(listed.slots.len(), 1);
        assert_eq!(listed.slots[0].meta.label, "Quick save");
        let content = load_save(&dir, "autosave").expect("read_save");
        assert_eq!(content, text);
        l.ui(EngineCommand::LoadGame { save: content });
        assert_eq!(turn(&l), saved_turn);
        std::fs::remove_dir_all(&dir).ok();
    }

    /// One scene of `testdata/battle-city-keys.json`, see `battle_camera.rs`.
    #[derive(serde::Deserialize)]
    struct Scene {
        name: String,
        focus: String,
        steps: Vec<Step>,
    }

    #[derive(Default, serde::Deserialize)]
    #[serde(default)]
    struct Step {
        on: String,
        sent: Vec<Value>,
        event: Option<Value>,
        follows: Vec<Value>,
        closes: bool,
        drops: bool,
        acts: Vec<String>,
    }

    /// The keys of the fixture over a real storm with a selected unit: Escape
    /// closes the panel and leaves the battle, its speed and the selection.
    /// `main.cityPanel.test.mjs` plays `event` on the real `main.ts` and checks
    /// `closes` and `follows`; `closes`, `drops` and `acts` come from the
    /// listeners of the web (`gen-battle-city-keys.cjs`). An Escape in a battle
    /// that the panel does not take has no `event` there: it goes to `main`
    /// marked for the other overlays, which the fixture does not have.
    #[test]
    fn panel_keys_over_a_storm_like_the_web() {
        let scenes: Vec<Scene> =
            serde_json::from_str(include_str!("testdata/battle-city-keys.json")).expect("fixture");
        let (mut closed, mut dropped, mut speeds, mut marked) = (0, 0, 0, 0);
        // The storm ends only by itself.
        let whole = |s: &&Scene| s.steps.iter().all(|step| step.on != "peace");
        for scene in scenes.iter().filter(whole) {
            let mut l = Loop::new();
            l.frame();
            let mut battle = false;
            for (i, step) in scene.steps.iter().enumerate() {
                let what = format!("{}, step {i}: {:?}", scene.name, step.sent);
                match step.on.as_str() {
                    "battle" => {
                        l.storm();
                        battle = true;
                    }
                    "open" | "close" => {
                        assert!(l.page(UI_WINDOW_LABEL, &step.sent).is_empty());
                        assert_eq!(l.rig.city_panel_open(), step.on == "open", "{what}");
                    }
                    _ => {
                        if l.selected().is_none() {
                            l.ui(EngineCommand::SelectUnit { unit_id: ANCHOR });
                            l.tick(0.001);
                        }
                        let (panel, before) = (l.rig.city_panel_open(), l.look());
                        let to_main = l.page(&scene.focus, &step.sent);
                        let want = keys_for_main(step.event.as_ref(), &step.sent, panel, battle);
                        marked += usize::from(want.len() > usize::from(step.event.is_some()));
                        assert_eq!(to_main, want, "{what}");
                        assert!(l.page(UI_WINDOW_LABEL, &step.follows).is_empty());
                        // Too short for the storm to end.
                        l.tick(0.001);
                        assert_eq!(l.rig.city_panel_open(), panel && !step.closes, "{what}");
                        assert_eq!(l.selected().is_none(), step.drops, "{what}");
                        let acts = |name: &str| step.acts.iter().any(|act| act == name);
                        let want = before.map(|(speed, bars, paused)| {
                            let speed = speed + usize::from(acts("speed"));
                            (speed, bars != acts("bars"), paused != acts("pause"))
                        });
                        assert_eq!(l.look(), want, "{what}");
                        closed += usize::from(battle && step.closes);
                        dropped += usize::from(step.drops);
                        speeds += usize::from(acts("speed"));
                    }
                }
                assert_eq!(test_battle(&mut l.world).is_open(), battle, "{what}");
            }
        }
        // Both windows.
        assert_eq!((closed, dropped, speeds), (6, 4, 10));
        assert!(marked > 0, "no Escape for the overlays");
        assert!(scenes.iter().any(|s| s.focus == WINDOW_LABEL));
    }

    #[test]
    fn the_signal_goes_out_with_the_end_of_the_battle() {
        let mut l = Loop::new();
        l.frame();
        assert!(l.told().is_empty(), "no battle, no signal");
        l.storm();
        assert_eq!(l.told(), [true]);
        for _ in 0..20 {
            l.frame();
        }
        l.ui(EngineCommand::SkipSiegeBattle);
        l.frame();
        // The listeners of the web battle live until `dispose()`, also under
        // the end screen.
        assert_eq!(l.told(), [true], "the field is still there");
        for _ in 0..200 {
            l.frame();
        }
        assert_eq!(l.told(), [true, false], "the map is back");
    }

    #[test]
    fn a_new_and_a_loaded_game_take_the_signal_away() {
        for load in [false, true] {
            let mut l = Loop::new();
            let save = l.ui(EngineCommand::SaveGame).expect("save");
            l.storm();
            l.frame();
            assert_eq!(l.told(), [true]);
            l.ui(if load {
                EngineCommand::LoadGame { save }
            } else {
                let params = Default::default();
                EngineCommand::CreateSession { params }
            });
            for _ in 0..3 {
                l.frame();
            }
            assert_eq!(l.told(), [true, false], "load: {load}");
        }
    }

    #[test]
    fn the_end_of_the_loop_takes_the_signal_away() {
        let mut l = Loop::new();
        l.storm();
        let told = Rc::clone(&l.told);
        drop(l);
        assert_eq!(*told.borrow(), [true, false]);
    }
}
