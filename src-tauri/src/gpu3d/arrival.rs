//! `main` hears of a march when the figure has arrived
//! (R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224).
//!
//! In the web a march order leaves `u.q` / `u.r` alone: the stack stands on
//! its old hex, on the minimap and in the army list too, until the last frame
//! of the animation (`renderLoop`, `main.ts:44084-44196` @07d2fbd72: position,
//! movement, fog of the whole path, then `refreshFog` and `refreshD1bHud`).
//! The engine of the port moves the stack at once, so the event of such an
//! order ([`MainEvent::state_changed`]) waits here until the glide of the
//! window ([`super::move_anim`]) is over.
//!
//! The event is never lost and waits for a reason only: a glide in flight, or
//! a reload that this very iteration of the loop runs and that starts one.
//! [`Arrival::release`] asks for the reason in every iteration, so whatever
//! ends the march without an arrival (a reload after a command of `main`, an
//! end of turn, a loaded game, no glide at all, an error of the scene, a
//! battle over the map, a window without an area) sends the event with it.
//! A glide too slow to end ([`LIMIT_FACTOR`], [`LIMIT_SPARE_S`]) does too, and
//! so does the end of the loop, a panic included ([`super::runtime::LastEvents`]).
//!
//! After the event of the order `main` hears which unit has arrived
//! ([`UnitArrived`]), once for a march. Not after a march that a battle over
//! the map or the end of the loop has cut: no army follows it.

use civ_renderer::map_units::move_anim::ANIM_SEG_DUR;

use super::state_event::{MainEvent, UnitArrived};

/// The event waits at most this many times the length of the animation...
const LIMIT_FACTOR: f64 = 3.0;
/// ...plus this many seconds. A frame moves the figure by at most 0.1 s
/// (`main.ts:44060`), so below about 3 frames per second `main` is told first.
const LIMIT_SPARE_S: f64 = 1.0;

/// The orders `main` has not heard of yet.
#[derive(Debug, Default)]
pub struct Arrival {
    /// Session of the march and the number of its events: the march and the
    /// orders given on the way, whose state already has the new position.
    waiting: Option<(u64, usize)>,
    /// End of the wait, seconds of the loop clock; set by the first frame of
    /// the glide, so a slow reload does not use it up.
    limit: Option<f64>,
    /// The unit on its way.
    marching: Option<UnitArrived>,
    /// The unit whose march is over and of which `main` has not heard yet.
    arrived: Option<UnitArrived>,
}

impl Arrival {
    /// The engine has accepted an order of the window in `generation`; `moved`
    /// = it moved a stack. What `main` hears of now goes to `to_main`.
    pub fn order(&mut self, generation: u64, moved: bool, to_main: &mut Vec<MainEvent>) {
        if moved {
            // The map takes no such order during a march: the last one is over.
            to_main.extend(self.take());
            self.waiting = Some((generation, 1));
            return;
        }
        match &mut self.waiting {
            Some((marching, events)) if *marching == generation => *events += 1,
            _ => to_main.push(MainEvent::state_changed(generation)),
        }
    }

    /// Whether events of a march of the session `generation` still wait.
    #[must_use]
    pub fn waits_for(&self, generation: u64) -> bool {
        matches!(self.waiting, Some((marching, _)) if marching == generation)
    }

    /// The unit of the march just ordered; `None` = its end leads to nothing.
    pub fn set_marching(&mut self, unit: Option<UnitArrived>) {
        self.marching = unit;
    }

    /// The unit whose march is over, once.
    pub fn take_arrived(&mut self) -> Option<UnitArrived> {
        self.arrived.take()
    }

    /// One iteration of the loop at `now` (seconds): the events whose march is
    /// over. `glide` = hexes of the glide in flight, `loading` = the frame of
    /// the march is loaded later in this iteration.
    pub fn release(
        &mut self,
        glide: Option<usize>,
        loading: bool,
        now: f64,
        to_main: &mut Vec<MainEvent>,
    ) {
        let over = match glide {
            Some(hexes) => {
                #[allow(clippy::cast_precision_loss)]
                let length = hexes as f64 * ANIM_SEG_DUR;
                let end = now + LIMIT_FACTOR * length + LIMIT_SPARE_S;
                now >= *self.limit.get_or_insert(end)
            }
            None => !loading,
        };
        if over {
            self.arrived = self.marching.take().or(self.arrived);
            self.end(to_main);
        }
    }

    /// The loop is over, no figure arrives any more.
    pub fn end(&mut self, to_main: &mut Vec<MainEvent>) {
        to_main.extend(self.take());
    }

    fn take(&mut self) -> impl Iterator<Item = MainEvent> {
        self.limit = None;
        self.marching = None;
        let (generation, events) = self.waiting.take().unwrap_or_default();
        (0..events).map(move |_| MainEvent::state_changed(generation))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Frames of `dt` seconds with a glide of `hexes`: the time from the first
    /// of them to the event.
    fn waits(arrival: &mut Arrival, hexes: usize, dt: f64, start: f64) -> f64 {
        let mut told = Vec::new();
        for frame in 0..100_000_u32 {
            let now = start + f64::from(frame) * dt;
            arrival.release(Some(hexes), false, now, &mut told);
            if !told.is_empty() {
                assert_eq!(told, [MainEvent::state_changed(7)]);
                return now - start;
            }
        }
        panic!("the event waits for ever");
    }

    /// The limit follows the length of the march and starts anew with each.
    #[test]
    fn the_wait_for_a_glide_has_a_limit() {
        let mut arrival = Arrival::default();
        for (start, hexes, limit) in [(0.0, 1, 1.42), (50.0, 5, 3.1), (60.0, 0, 1.0)] {
            let mut told = Vec::new();
            arrival.order(7, true, &mut told);
            // A reload of ten seconds is not a part of it.
            arrival.release(None, true, start, &mut told);
            assert_eq!(told, []);
            let waited = waits(&mut arrival, hexes, 0.01, start + 10.0);
            assert!((waited - limit).abs() < 0.011, "{hexes} hexes: {waited}");
            // The glide goes on: nothing is told twice.
            arrival.release(Some(hexes), false, start + 40.0, &mut told);
            arrival.release(None, false, start + 41.0, &mut told);
            assert_eq!(told, []);
        }
    }

    /// Orders of the march's session wait with it, others do not.
    #[test]
    fn orders_on_the_way_wait_for_the_same_session_only() {
        let (mut arrival, mut told) = (Arrival::default(), Vec::new());
        arrival.order(7, false, &mut told);
        assert_eq!(told, [MainEvent::state_changed(7)], "no march");
        arrival.order(7, true, &mut told);
        arrival.order(7, false, &mut told);
        assert_eq!(told.len(), 1);
        arrival.order(8, false, &mut told);
        assert_eq!(told[1..], [MainEvent::state_changed(8)], "another game");
        // A new march: the last one is over, whatever the loop has seen of it.
        arrival.order(8, true, &mut told);
        assert_eq!(told[2..], [7, 7].map(MainEvent::state_changed));
        arrival.release(None, false, 0.0, &mut told);
        assert_eq!(told[4..], [MainEvent::state_changed(8)]);
    }
}

/// Marches ordered with the mouse on the real engine, window loop and frame
/// clock: what `main` hears of the unit and where the camera stands.
#[cfg(test)]
mod march_tests {
    use std::sync::{Arc, Mutex, OnceLock};

    use civ_engine::domain::playable::PlayableState;
    use serde_json::{json, Value};

    use super::super::camera::{CameraRig, WindowInput};
    use super::super::pacing::{FramePlan, LoopCmd, LoopState};
    use super::super::plate_pick::map_target;
    use super::super::runtime::{
        handle_cmd, send_arrived, test_move_anim, test_open_battle, test_reload_world, test_scene,
        test_to_main, test_world, tick_frame, World,
    };
    use super::super::scene::SessionScene;
    use super::super::state_event::{MainEvent, ARRIVED_EVENT, STATE_EVENT};
    use super::super::{parse_input, UI_WINDOW_LABEL, WINDOW_LABEL};
    use crate::bridge::{
        BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand,
    };

    type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

    const SIZE: (u32, u32) = (800, 500);

    fn send(engine: &SharedEngine, cmd: EngineCommand) -> BridgeResponse {
        let mut engine = engine.lock().expect("engine lock");
        let dispatch = engine.handle(BridgeRequest::new("march-test", cmd));
        dispatch.expect("command").response
    }

    fn new_engine() -> SharedEngine {
        Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())))
    }

    /// The default game after the first city, with the own units `armies`:
    /// id, hex, moves left. The game starts with the units 1 and 2; a further
    /// one is a copy of unit 2. Its deserts (2 movement points) are made
    /// plains: the marches of the fixture count hexes, not the generated
    /// terrain.
    fn save_with(armies: &[(u64, (i32, i32), u8)]) -> String {
        static SAVE: OnceLock<Value> = OnceLock::new();
        let mut save = SAVE
            .get_or_init(|| {
                let engine = new_engine();
                let params = Default::default();
                send(&engine, EngineCommand::CreateSession { params });
                send(&engine, EngineCommand::FoundFirstCity { position: None });
                let save = send(&engine, EngineCommand::SaveGame).save_game;
                serde_json::from_str(&save.expect("save")).expect("json")
            })
            .clone();
        let tiles = save.pointer_mut("/playable/state/map/tiles");
        for tile in tiles.and_then(Value::as_array_mut).expect("tiles") {
            if tile["terrain"] == json!("Desert") {
                tile["terrain"] = json!("Plains");
            }
        }
        for list in ["/state/units", "/playable/state/units"] {
            let units = save.pointer_mut(list).and_then(Value::as_array_mut);
            let units = units.expect("units");
            for (id, (x, y), movement) in armies {
                let find = |units: &[Value], id: u64| units.iter().position(|u| u["id"] == id);
                if find(units, *id).is_none() {
                    let mut copy = units[find(units, 2).expect("unit 2")].clone();
                    copy["id"] = json!(id);
                    units.push(copy);
                }
                let at = find(units, *id).expect("unit");
                units[at]["position"] = json!({ "x": x, "y": y });
                if units[at].get("movement").is_some() {
                    units[at]["movement"] = json!(movement);
                }
            }
        }
        let civs = save.pointer_mut("/state/civilizations");
        let civs = civs.and_then(Value::as_array_mut).expect("civs");
        let me = civs.iter_mut().find(|c| c["id"] == 1).expect("me");
        let known = me["unit_ids"].as_array_mut().expect("unit ids");
        for (id, ..) in armies {
            if !known.iter().any(|k| k == id) {
                known.push(json!(id));
            }
        }
        save.to_string()
    }

    /// The 3D window without its surface.
    struct Window {
        engine: SharedEngine,
        state: LoopState,
        rig: CameraRig,
        world: World,
        now: f64,
    }

    impl Window {
        fn with(armies: &[(u64, (i32, i32), u8)]) -> Self {
            let engine = new_engine();
            let save = save_with(armies);
            let loaded = send(&engine, EngineCommand::LoadGame { save });
            let generation = loaded.session_generation.expect("generation");
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
            let mut rig = CameraRig::new(SIZE.0, SIZE.1);
            let (w, h) = scene.map_size();
            rig.set_map(w, h, generation);
            let mut state = LoopState::new(SIZE.0, SIZE.1);
            state.frame_ready();
            Self {
                engine,
                state,
                rig,
                world: test_world(scene),
                now: 0.0,
            }
        }

        fn cmd(&mut self, cmd: LoopCmd) {
            let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }

        /// A payload of `gpu3d_input` from the window `label`.
        fn input(&mut self, label: &str, payload: Value) {
            self.cmd(LoopCmd::Input(
                parse_input(label, payload).expect("payload"),
            ));
        }

        /// The interface state of the map, as `mapUiState.ts` sends it.
        fn map_ui(&mut self, session: u64, city_panel: &Value, build_mode: &Value) {
            self.input(
                UI_WINDOW_LABEL,
                json!({
                    "kind": "mapUi", "sessionGeneration": session,
                    "borders": true, "tradeRoutes": true, "workers": true,
                    "cityPanel": city_panel, "buildMode": build_mode,
                }),
            );
        }

        /// A command of `main` (`engine_command`, then `notify_state_changed`).
        fn main(&mut self, cmd: EngineCommand) {
            let answer = send(&self.engine, cmd);
            let generation = answer.session_generation.expect("generation");
            self.cmd(LoopCmd::SessionChanged { generation });
        }

        /// One iteration of the loop, 20 ms long; the events for `main`.
        fn frame(&mut self) -> Vec<(&'static str, Value)> {
            self.now += 0.02;
            let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
            tick_frame(state, world, rig, (0.02, self.now), true, &mut |e| {
                panic!("{e}")
            });
            let mut told = test_to_main(world, &Default::default());
            let arrived = std::cell::RefCell::new(Vec::new());
            send_arrived(world, &|event| {
                arrived.borrow_mut().push(event);
                true
            });
            told.extend(arrived.into_inner());
            if let FramePlan::Reload { generation } = state.plan() {
                test_reload_world(world, rig, &self.engine, generation, self.now);
            }
            state.frame_ready();
            let payload = |e: &MainEvent| serde_json::to_value(e).expect("event");
            told.iter().map(|e| (e.name(), payload(e))).collect()
        }

        fn read<T>(&self, f: impl FnOnce(&PlayableState) -> T) -> T {
            f(self.engine.lock().expect("engine lock").adapter().state())
        }

        fn unit_at(&self, id: u64) -> (i32, i32) {
            self.read(|s| {
                let unit = s.units.iter().find(|u| u.id.get() == id);
                let at = unit.expect("unit").position;
                (at.x().into(), at.y().into())
            })
        }

        /// The player clicks on `hex`.
        fn click(&mut self, (q, r): (i32, i32)) {
            let middle = (f64::from(SIZE.0) / 2.0, f64::from(SIZE.1) / 2.0);
            let hit = [9.0, 7.0, 12.0, 16.0, 22.0].into_iter().any(|dist| {
                let dist = Some(dist);
                self.rig.apply(&WindowInput::FocusHex { q, r, dist });
                let camera = self.rig.pick_camera().expect("camera");
                let rect = self.rig.client_rect();
                let scene = test_scene(&self.world);
                let hex = map_target(scene, &camera, &rect, middle.0, middle.1).expect("pick");
                hex.map(|h| (h.q, h.r)) == Some((q, r))
            });
            assert!(hit, "{q},{r} is not under the cursor");
            for kind in ["mouseDown", "mouseRelease"] {
                let mouse = json!({ "kind": kind, "button": 0, "x": middle.0, "y": middle.1 });
                self.input(WINDOW_LABEL, mouse);
            }
        }

        fn dist(&self) -> f64 {
            self.rig.focus_state().expect("camera").dist
        }

        /// The camera looks at the middle of `hex`: a focus on it moves nothing.
        fn looks_at(&mut self, (q, r): (i32, i32)) -> bool {
            !self.rig.focus_hex(q, r, None)
        }
    }

    /// The part of the state which the fake engine of the node test serves.
    fn served(state: &PlayableState) -> Value {
        let units = state.units.iter().filter(|u| u.owner_id.get() == 1);
        let mut part = serde_json::to_value(state).expect("state");
        let planned = part["plannedMarches"].take();
        json!({
            "turn": state.turn,
            "selectedUnitId": state.selected_unit_id,
            "units": units.map(|u| json!({
                "id": u.id.get(), "movement": u.movement,
                "hex": [i32::from(u.position.x()), i32::from(u.position.y())],
            })).collect::<Vec<_>>(),
            "plannedMarches": if planned.is_null() { json!([]) } else { planned },
        })
    }

    #[derive(serde::Deserialize, Clone, Copy, PartialEq)]
    #[serde(rename_all = "camelCase")]
    enum Cut {
        /// The player deselects; the figure goes on.
        Escape,
        /// The player deselects with the right button on the map; as [`Cut::Escape`], but the state event of
        /// the march covers the new selection.
        Dismiss,
        /// `main` selects another unit; the figure jumps to the end of its way.
        Select(u64),
        EndTurn,
        /// The same game is loaded again.
        Load,
        /// A battle covers the map.
        Battle,
        /// `main` turns the build mode on. The web does not ask for it in
        /// `isWorldMapUnitMode` (`main.ts:6733-6750`), so the march leads to
        /// the next army and the mode stays on.
        BuildMode,
        /// `main` opens the city panel, which drops the selection
        /// (`openCityPanelForPlayer`, `main.ts:7211`).
        CityPanel,
    }

    /// `testdata/next-army.json`. The node test `main.nextArmy.test.mjs`
    /// serves `from` and `to` as the states of the engine and gives `events`
    /// to the real `main.ts`, which has to do `then`.
    #[derive(serde::Deserialize)]
    struct March {
        name: String,
        armies: Vec<(u64, (i32, i32), u8)>,
        select: u64,
        hex: (i32, i32),
        /// What happens after the second frame of the march.
        cut: Option<Cut>,
        from: Value,
        to: Value,
        /// Names and payloads, all of one iteration of the loop.
        events: Vec<(String, Value)>,
        then: Then,
    }

    #[derive(serde::Deserialize, PartialEq)]
    #[serde(rename_all = "camelCase")]
    enum Then {
        /// The next army is selected and the camera flies to it.
        Next(u64, (i32, i32)),
        /// No army has moves left: the selection goes.
        Clear,
        Nothing,
    }

    fn battle() -> civ_view_model::BattleViewDto {
        use civ_renderer::battle::field::{BF_COLS, BF_ROWS};
        let tiles = vec![0; usize::try_from(BF_COLS * BF_ROWS).expect("grid")];
        let battle = serde_json::from_value(json!({ "setup": {
            "grid": { "cols": BF_COLS, "rows": BF_ROWS, "tiles": tiles },
            "desertPalette": false, "siege": false, "siegeCiv": "", "deploy": null,
            "playerSide": civ_view_model::BattleSide::Atk, "units": [],
            "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
        }}));
        battle.expect("battle")
    }

    /// `main` hears of the arrival with the last frame of the march, once and
    /// after the state event; what it then does moves the camera to the next
    /// army with the distance kept.
    #[test]
    fn a_finished_march_names_its_unit_once() {
        let marches: Vec<March> =
            serde_json::from_str(include_str!("testdata/next-army.json")).expect("fixture");
        assert!(marches.iter().any(|m| m.armies.len() > 3));
        for march in marches {
            let name = &march.name;
            let mut w = Window::with(&march.armies);
            let unit_id = march.select;
            w.main(EngineCommand::SelectUnit { unit_id });
            let mut quiet = [w.frame(), w.frame()].concat();
            assert_eq!(w.read(served), march.from, "{name}");
            let session = test_scene(&w.world).generation();
            let start = w.unit_at(unit_id);
            w.click(march.hex);
            let dist = w.dist();
            let mut told = Vec::new();
            for frame in 0..200 {
                told = w.frame();
                told.retain(|(event, _)| [STATE_EVENT, ARRIVED_EVENT].contains(event));
                if frame == 0 {
                    assert!(w.looks_at(start), "{name}: the start of the march");
                    assert_eq!(w.dist(), dist, "{name}: zoom");
                    assert!(test_move_anim(&w.world).is_some(), "{name}: a glide");
                }
                if !told.is_empty() {
                    break;
                }
                match march.cut.filter(|_| frame == 1) {
                    None => {}
                    Some(Cut::Escape) => {
                        w.input(
                            UI_WINDOW_LABEL,
                            json!({ "kind": "keyDown", "key": "Escape" }),
                        );
                    }
                    Some(Cut::Select(unit_id)) => w.main(EngineCommand::SelectUnit { unit_id }),
                    Some(Cut::EndTurn) => w.main(EngineCommand::AdvanceTurn),
                    Some(Cut::Load) => w.main(EngineCommand::LoadGame {
                        save: save_with(&march.armies),
                    }),
                    Some(Cut::Battle) => test_open_battle(&mut w.world, &battle()),
                    Some(Cut::BuildMode) => {
                        let droga = json!({ "kind": "improvement", "key": "droga" });
                        w.map_ui(session, &Value::Null, &droga);
                    }
                    Some(Cut::Dismiss) => {
                        for kind in ["mouseDown", "mouseRelease"] {
                            let x = f64::from(SIZE.0) / 2.0;
                            let y = f64::from(SIZE.1) / 2.0;
                            let mouse = json!({ "kind": kind, "button": 2, "x": x, "y": y });
                            w.input(WINDOW_LABEL, mouse);
                        }
                    }
                    // The order of `cityPanelMount.ts`.
                    Some(Cut::CityPanel) => {
                        for input in [
                            json!({ "kind": "keyDown", "key": "Escape" }),
                            json!({ "kind": "saveFocus" }),
                            json!({ "kind": "focusHex", "q": 126, "r": 63, "dist": 14 }),
                        ] {
                            w.input(UI_WINDOW_LABEL, input);
                        }
                        w.map_ui(session, &json!(1), &json!({ "kind": "off" }));
                    }
                }
            }
            let mut events = march.events;
            for (_, payload) in &mut events {
                payload["sessionGeneration"] = json!(session);
            }
            let told: Vec<_> = told.into_iter().map(|(n, p)| (n.to_owned(), p)).collect();
            assert_eq!(told, events, "{name}");
            if march.cut != Some(Cut::Battle) {
                assert!(test_move_anim(&w.world).is_none(), "{name}: on the way");
            }
            assert_eq!(w.read(served), march.to, "{name}");
            let building = test_scene(&w.world).build_view().mode().places();
            assert_eq!(building, march.cut == Some(Cut::BuildMode), "{name}");
            quiet.extend([w.frame(), w.frame(), w.frame()].concat());
            assert_eq!(quiet, [], "{name}: before and later");

            let Then::Next(unit_id, (q, r)) = march.then else {
                continue;
            };
            assert_eq!(w.unit_at(unit_id), (q, r), "{name}");
            let dist = w.dist();
            w.main(EngineCommand::SelectUnit { unit_id });
            w.input(
                UI_WINDOW_LABEL,
                json!({ "kind": "focusHex", "q": q, "r": r }),
            );
            assert_eq!(w.frame(), [], "{name}: a selection of main");
            assert_eq!(test_scene(&w.world).selected_unit(), Some(unit_id));
            assert!(test_move_anim(&w.world).is_none(), "{name}: no march");
            assert!(w.looks_at((q, r)), "{name}: the next army");
            assert_eq!(w.dist(), dist, "{name}: zoom");
        }
    }

    /// D2-24: the camera jumps to the start of a march for a new number of
    /// the engine record only, whatever the frames before and after show.
    #[test]
    fn the_camera_follows_the_number_of_the_march() {
        let armies = [(1, (128, 60), 3), (2, (124, 60), 2)];
        let ordered = |to: (i32, i32)| {
            let mut w = Window::with(&armies);
            w.main(EngineCommand::SelectUnit { unit_id: 1 });
            w.frame();
            w.click(to);
            w
        };
        // The turn ends before the window has loaded the frame of the march:
        // the web has moved the camera with the order (`:31541`).
        let mut w = ordered((130, 60));
        w.main(EngineCommand::AdvanceTurn);
        w.frame();
        assert!(w.looks_at((128, 60)));

        // Refreshes without a new order: an arrival, the end of a turn with a
        // march for more turns, selections of both units.
        let mut w = ordered((136, 60));
        w.frame();
        assert!(w.looks_at((128, 60)));
        let away = json!({ "kind": "focusHex", "q": 110, "r": 40 });
        w.input(UI_WINDOW_LABEL, away);
        while test_move_anim(&w.world).is_some() {
            w.frame();
        }
        w.main(EngineCommand::AdvanceTurn);
        w.frame();
        for unit_id in [1, 2, 1] {
            w.main(EngineCommand::SelectUnit { unit_id });
            w.frame();
            assert!(w.looks_at((110, 40)));
        }
        let escape = json!({ "kind": "keyDown", "key": "Escape" });
        w.input(UI_WINDOW_LABEL, escape);
        w.frame();
        assert_eq!(test_scene(&w.world).selected_unit(), None);
        assert!(w.looks_at((110, 40)));

        // Another session comes before the window has loaded the march.
        let mut w = ordered((130, 60));
        let save = save_with(&armies);
        w.main(EngineCommand::LoadGame { save });
        w.frame();
        assert!(!w.looks_at((128, 60)));
    }
}
