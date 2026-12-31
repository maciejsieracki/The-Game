//! What stops the hover, the drag and the edge-pan of the 3D map
//! (R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230; web `isWorldMapUnitMode`
//! and `cameraControllerOpts`, `main.ts:6733-6753`, `:2201-2219` @07d2fbd72).
//!
//! Every input goes through the command (`parse_input`) into one iteration of
//! the loop (`handle_cmd`, `tick_frame`, reload). The camera payloads of the
//! city panel are `testdata/city-panel.json` and the answers of "city or
//! unit?" are `testdata/city-pick.json`; the node tests of the frontend check
//! that the real `main.ts` sends exactly these.

use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex, OnceLock};

use serde_json::{json, Value};

use super::battle::tests::setup as battle_setup;
use super::camera::CameraRig;
use super::city_pick::{answer, FromMain};
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::runtime::{
    handle_cmd, test_draw_is_fresh, test_open_battle, test_reload_world, test_scene,
    test_scene_mut, test_to_main, test_world, tick_frame, LoopStats, World,
};
use super::scene::SessionScene;
use super::surface::SurfacePhase;
use super::window_keys::MapKey;
use super::{parse_input, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL, WINDOW_LABEL};
use crate::bridge::{BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// CSS size of the window.
const CSS: (f64, f64) = (800.0, 500.0);
/// One frame of the web (60 fps).
const DT: f64 = 1.0 / 60.0;
const WARRIOR: u64 = 2;
const ROME: (i32, i32) = (126, 63);
/// A point in the left edge-pan zone (32 CSS px), at the middle row.
const EDGE: (f64, f64) = (4.0, 250.0);
const MIDDLE: (f64, f64) = (400.0, 250.0);

fn send(engine: &SharedEngine, cmd: EngineCommand) -> BridgeResponse {
    let mut engine = engine.lock().expect("engine lock");
    let dispatch = engine.handle(BridgeRequest::new("gpu3d-block-test", cmd));
    dispatch.expect("command").response
}

fn new_engine() -> SharedEngine {
    Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())))
}

/// The default game after the first city: scout and warrior in Rome.
fn save() -> String {
    static SAVE: OnceLock<String> = OnceLock::new();
    let save = SAVE.get_or_init(|| {
        let engine = new_engine();
        let params = Default::default();
        send(&engine, EngineCommand::CreateSession { params });
        send(&engine, EngineCommand::FoundFirstCity { position: None });
        let save = send(&engine, EngineCommand::SaveGame).save_game;
        save.expect("save")
    });
    save.clone()
}

/// The camera payloads of the panel: what `main` sends to open and to close it.
fn city_panel() -> (Vec<Value>, Vec<Value>) {
    let text = include_str!("testdata/city-panel.json");
    let cases: Value = serde_json::from_str(text).expect("fixture");
    let list = |name: &str| cases[0][name].as_array().expect("payloads").clone();
    (list("inputs"), list("closed"))
}

/// An answer of `main` to "city or unit?" (`testdata/city-pick.json`).
fn city_pick_answer(name: &str, id: u64) -> Value {
    let text = include_str!("testdata/city-pick.json");
    let fixture: Value = serde_json::from_str(text).expect("fixture");
    let mut payload = fixture[name].clone();
    payload["id"] = json!(id);
    payload
}

/// The 3D window without its surface.
struct Window {
    engine: SharedEngine,
    handle: Gpu3dHandle,
    rx: Receiver<LoopCmd>,
    state: LoopState,
    rig: CameraRig,
    world: World,
    dpr: f64,
    generation: u64,
    now: f64,
}

impl Window {
    fn open(engine: SharedEngine, generation: u64, dpr: f64) -> Self {
        let (tx, rx) = mpsc::channel();
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let size = ((CSS.0 * dpr) as u32, (CSS.1 * dpr) as u32);
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
        let mut rig = CameraRig::new(size.0, size.1);
        rig.apply(&super::camera::WindowInput::ScaleFactor { scale: dpr });
        let (w, h) = scene.map_size();
        rig.set_map(w, h, generation);
        rig.set_founding(scene.awaiting_first_city().expect("engine"));
        let mut state = LoopState::new(size.0, size.1);
        state.frame_ready();
        let stats = LoopStats::default();
        let mut world = test_world(scene);
        test_to_main(&mut world, &stats.city_pick);
        let handle = Gpu3dHandle {
            tx: Mutex::new(tx),
            join: Mutex::new(None),
            stats: Arc::new(Mutex::new(stats)),
            surface: Mutex::new(SurfaceSlot {
                phase: SurfacePhase::default(),
                start: None,
            }),
        };
        Self {
            engine,
            handle,
            rx,
            state,
            rig,
            world,
            dpr,
            generation,
            now: 0.0,
        }
    }

    /// The game of [`save`], shown.
    fn game_at(dpr: f64) -> Self {
        let engine = new_engine();
        let answer = send(&engine, EngineCommand::LoadGame { save: save() });
        let generation = answer.session_generation.expect("generation");
        let mut w = Self::open(engine, generation, dpr);
        w.look_at(ROME, 14.0);
        w
    }

    fn game() -> Self {
        Self::game_at(1.0)
    }

    /// Puts hex `(q, r)` under the middle of the window.
    fn look_at(&mut self, (q, r): (i32, i32), dist: f64) {
        self.main(&json!({ "kind": "focusHex", "q": q, "r": r, "dist": dist }));
        self.frame();
    }

    /// The page of the 3D window sends `payload`.
    fn page(&self, payload: &Value) {
        let key = MapKey::from_payload(WINDOW_LABEL, payload);
        let input = parse_input(WINDOW_LABEL, payload.clone()).expect("payload");
        let to_main = |_: &str, key| Err(format!("{key:?} went to main"));
        self.handle.take(key, input, to_main).expect("taken");
    }

    /// `main` sends `payload` to the camera or to the map.
    fn main(&self, payload: &Value) {
        let input = parse_input(UI_WINDOW_LABEL, payload.clone()).expect("payload");
        self.handle.send_input(input);
    }

    fn main_all(&mut self, payloads: &[Value]) {
        for payload in payloads {
            self.main(payload);
        }
        self.frame();
    }

    /// `main` answers the choice "city or unit?" (the command handler).
    fn answer(&self, payload: &Value) {
        let from_main = FromMain::from_payload(UI_WINDOW_LABEL, payload).expect("answer");
        let _ = answer(&self.handle.stats().city_pick, from_main);
    }

    /// The interface state of `main` with the build mode `mode`, taken in the
    /// next iteration of the loop.
    fn build_mode(&mut self, mode: Value) {
        self.main(&json!({
            "kind": "mapUi", "sessionGeneration": self.generation, "borders": true,
            "tradeRoutes": true, "workers": true, "cityPanel": null, "buildMode": mode,
        }));
    }

    /// One iteration of the loop.
    fn frame(&mut self) -> FramePlan {
        self.now += DT;
        while let Ok(cmd) = self.rx.try_recv() {
            let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }
        let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
        tick_frame(state, world, rig, (DT, self.now), true, &mut |e| {
            panic!("{e}")
        });
        let plan = self.state.plan();
        if let FramePlan::Reload { generation } = plan {
            self.generation = generation;
            let (world, rig) = (&mut self.world, &mut self.rig);
            test_reload_world(world, rig, &self.engine, generation, self.now);
        }
        self.state.frame_ready();
        assert!(test_draw_is_fresh(&self.world), "the next frame is stale");
        plan
    }

    /// The cursor goes to the CSS point `p`.
    fn cursor(&mut self, p: (f64, f64)) {
        let (x, y) = (p.0 * self.dpr, p.1 * self.dpr);
        self.page(&json!({ "kind": "mouseMove", "x": x, "y": y }));
        self.frame();
    }

    fn leave(&mut self) {
        self.page(&json!({ "kind": "cursorLeft" }));
        self.frame();
    }

    fn focus(&self) -> (f64, f64, f64) {
        let f = self.rig.focus_state().expect("focus");
        (f.x, f.z, f.dist)
    }

    /// How far the map has moved in `n` frames without any input.
    fn drift(&mut self, n: u32) -> (f64, f64) {
        let (x, z, _) = self.focus();
        for _ in 0..n {
            self.frame();
        }
        let (x2, z2, _) = self.focus();
        (x2 - x, z2 - z)
    }

    /// Whether the edge-pan moves the map with the cursor at the left edge;
    /// the cursor goes back to the middle and the view to `ROME`.
    fn edge_pans(&mut self) -> bool {
        self.cursor(EDGE);
        let moved = self.drift(3) != (0.0, 0.0);
        self.cursor(MIDDLE);
        self.look_at(ROME, 14.0);
        assert_eq!(
            self.drift(1),
            (0.0, 0.0),
            "the middle of the window is still"
        );
        moved
    }

    /// The city whose badge is expanded.
    fn expanded(&self) -> Option<String> {
        let chips = test_scene(&self.world).badges().chips();
        let mut on = chips.iter().filter(|c| c.input.hover_expanded);
        on.next().map(|c| c.city_id.clone())
    }

    /// A CSS point on a drawn city badge around Rome.
    fn badge_point(&mut self) -> (f64, f64) {
        let dist = self.focus().2;
        let scene = test_scene_mut(&mut self.world);
        scene.set_badge_zoom_lod(dist).expect("lod");
        let camera = self.rig.pick_camera().expect("camera");
        let (w, h) = (CSS.0 * self.dpr, CSS.1 * self.dpr);
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        scene
            .label_batches(&camera, w as u32, h as u32)
            .expect("labels");
        let rect = self.rig.client_rect();
        let scene = test_scene(&self.world);
        for y in (60..440).step_by(4) {
            for x in (60..740).step_by(4) {
                let p = (f64::from(x), f64::from(y));
                if scene
                    .badge_city_at(&camera, &rect, p)
                    .expect("pick")
                    .is_some()
                {
                    return p;
                }
            }
        }
        panic!("no badge in the view");
    }

    /// Selects the warrior and finds a CSS point whose hex gets a route
    /// preview.
    fn route_point(&mut self) -> (f64, f64) {
        send(&self.engine, EngineCommand::SelectUnit { unit_id: WARRIOR });
        self.handle.send(LoopCmd::SessionChanged {
            generation: self.generation,
        });
        self.frame();
        for x in [480.0, 520.0, 320.0, 280.0, 600.0, 200.0] {
            for y in [250.0, 200.0, 300.0] {
                self.cursor((x, y));
                if self.has_route() {
                    return (x, y);
                }
            }
        }
        panic!("no route preview");
    }

    fn has_route(&self) -> bool {
        test_scene(&self.world).hover_hex().is_some()
    }

    /// A key held for one frame.
    fn key_pans(&mut self) -> bool {
        self.page(&json!({ "kind": "keyDown", "key": "d" }));
        let moved = self.drift(1) != (0.0, 0.0);
        self.page(&json!({ "kind": "keyUp", "key": "d" }));
        self.frame();
        self.look_at(ROME, 14.0);
        moved
    }

    fn wheel_zooms(&mut self) -> bool {
        let before = self.focus().2;
        self.page(&json!({ "kind": "wheel", "x": 400, "y": 250, "deltaY": 100 }));
        self.frame();
        let zoomed = self.focus().2 != before;
        self.look_at(ROME, 14.0);
        zoomed
    }

    /// A drag of the left button from the middle of the window.
    fn drag_pans(&mut self) -> bool {
        let before = (self.focus().0, self.focus().1);
        let d = self.dpr;
        self.page(&json!({ "kind": "mouseDown", "button": 0, "x": 400.0 * d, "y": 250.0 * d }));
        for x in [460.0, 540.0] {
            self.page(&json!({ "kind": "mouseMove", "x": x * d, "y": 250.0 * d }));
        }
        self.page(&json!({ "kind": "mouseUp" }));
        self.frame();
        let moved = (self.focus().0, self.focus().1) != before;
        self.look_at(ROME, 14.0);
        moved
    }

    /// The panel opens as `main` does it: camera saved and moved to the city.
    fn open_panel(&mut self) {
        let (inputs, _) = city_panel();
        self.main_all(&inputs);
        assert!(self.rig.city_panel_open());
    }

    fn close_panel(&mut self) {
        let (_, closed) = city_panel();
        self.main_all(&closed);
        assert!(!self.rig.city_panel_open());
    }

    /// A click on Rome with its two units: "city or unit?" opens.
    fn open_city_pick(&mut self) -> u64 {
        self.look_at(ROME, 9.0);
        let (x, y) = (MIDDLE.0 * self.dpr, MIDDLE.1 * self.dpr);
        self.page(&json!({ "kind": "mouseDown", "button": 0, "x": x, "y": y }));
        self.page(&json!({ "kind": "mouseRelease", "button": 0, "x": x, "y": y }));
        self.frame();
        let gate = self.handle.stats().city_pick;
        assert!(gate.is_open(), "the choice is open");
        let events = test_to_main(&mut self.world, &gate);
        let mut ids = events.iter().filter_map(|e| {
            let v = serde_json::to_value(e).expect("event");
            v["pick"]["id"].as_u64()
        });
        let id = ids.next_back().expect("the question");
        self.answer(&city_pick_answer("shown", id));
        id
    }

    fn close_city_pick(&mut self, id: u64) {
        self.answer(&city_pick_answer("closed", id));
        assert!(!self.handle.stats().city_pick.is_open());
    }

    fn open_battle(&mut self) {
        let battle = battle_setup(civ_view_model::BattleSide::Atk);
        test_open_battle(&mut self.world, &battle);
    }

    /// A reload of the session without a battle in its frame closes it.
    fn end_battle(&mut self) {
        self.handle.send(LoopCmd::SessionChanged {
            generation: self.generation,
        });
        self.frame();
    }
}

/// The edge-pan of the free map moves like `camera.ts:249-273`: per frame
/// `keyPanSpeed (0.3) * dist / 30 * (32 - mx) / 32`, none in the middle and
/// none without the cursor.
#[test]
fn the_free_map_pans_at_the_screen_edge_like_the_web() {
    for dpr in [1.0, 1.5] {
        let mut w = Window::game_at(dpr);
        let dist = w.focus().2;
        let speed = 0.3 * dist / 30.0 * (32.0 - 4.0) / 32.0;
        w.cursor(EDGE);
        let (dx, dz) = w.drift(5);
        assert!((dx + 5.0 * speed).abs() < 1e-9, "@{dpr}: {dx} vs {speed}");
        assert_eq!(dz, 0.0, "@{dpr}");
        assert_eq!(w.frame(), FramePlan::Redraw, "a moving map is drawn @{dpr}");
        w.leave();
        assert_eq!(w.drift(3), (0.0, 0.0), "no cursor @{dpr}");
        w.cursor(MIDDLE);
        assert_eq!(w.drift(3), (0.0, 0.0), "the middle @{dpr}");
        w.cursor((400.0, 497.0));
        let (dx, dz) = w.drift(3);
        assert_eq!(dx, 0.0);
        assert!(dz > 0.0, "the bottom edge pans south @{dpr}: {dz}");
    }
}

/// Under the city panel no badge or route preview under the cursor and no
/// edge-pan; wheel, keys and drag of the map work, as outside the panel of the
/// web. After the close everything is back.
#[test]
fn the_city_panel_stops_hover_and_edge_pan_only() {
    let mut w = Window::game();
    let badge = w.badge_point();
    w.cursor(badge);
    assert!(w.expanded().is_some(), "a badge under the cursor");
    w.cursor(MIDDLE);
    let route = w.route_point();
    assert!(w.has_route());
    assert!(w.edge_pans(), "before the panel");

    w.open_panel();
    assert!(!w.edge_pans(), "edge-pan under the panel");
    w.cursor(route);
    assert!(!w.has_route(), "route preview under the panel");
    w.look_at(ROME, 14.0);
    let badge = w.badge_point();
    w.cursor(badge);
    assert_eq!(w.expanded(), None, "badge hover under the panel");
    assert!(w.wheel_zooms(), "the wheel is only blocked over the panel");
    assert!(w.key_pans());
    assert!(w.drag_pans());

    w.close_panel();
    w.cursor(MIDDLE);
    assert!(w.edge_pans(), "after the panel");
    w.look_at(ROME, 14.0);
    let badge = w.badge_point();
    w.cursor(badge);
    assert!(w.expanded().is_some(), "badge hover back");
    let route = w.route_point();
    w.cursor(route);
    assert!(w.has_route(), "route preview back");
}

/// Under "city or unit?" no edge-pan; the keys pan as in the web. The close
/// answer of `main` brings it back, a click on the map (the backdrop) too.
#[test]
fn the_choice_city_or_unit_stops_edge_pan_only() {
    let mut w = Window::game();
    let id = w.open_city_pick();
    w.look_at(ROME, 14.0);
    assert!(!w.edge_pans(), "edge-pan under the choice");
    assert!(w.key_pans(), "the keys pan");
    assert!(!w.wheel_zooms(), "the backdrop takes the wheel");
    assert!(!w.drag_pans(), "and the press");
    w.cursor(EDGE);
    assert_eq!(w.drift(2), (0.0, 0.0), "the cursor waits at the edge");
    w.close_city_pick(id);
    assert_ne!(w.drift(2), (0.0, 0.0), "the pan resumes without an input");
    w.cursor(MIDDLE);
    w.look_at(ROME, 14.0);
    assert!(w.edge_pans(), "after the close");
    assert!(w.wheel_zooms() && w.drag_pans());

    w.open_city_pick();
    w.page(&json!({ "kind": "mouseDown", "button": 0, "x": 400, "y": 250 }));
    w.page(&json!({ "kind": "mouseRelease", "button": 0, "x": 400, "y": 250 }));
    w.frame();
    w.look_at(ROME, 14.0);
    assert!(w.edge_pans(), "after the click on the backdrop");
}

/// A battle stops the edge-pan of the map of the world and ends the choice
/// "city or unit?"; its end brings the edge-pan back.
#[test]
fn a_battle_stops_edge_pan_and_ends_the_choice() {
    let mut w = Window::game();
    w.open_battle();
    w.cursor(EDGE);
    assert_eq!(w.drift(3), (0.0, 0.0), "under the battle");
    w.end_battle();
    assert!(w.edge_pans(), "after the battle");

    w.open_city_pick();
    w.open_battle();
    w.frame();
    assert!(!w.handle.stats().city_pick.is_open(), "the battle ends it");
    w.end_battle();
    assert!(w.edge_pans(), "after both");
}

/// Several windows at once, closed in any order: the map stays blocked until
/// the last one is gone.
#[test]
fn blockade_ends_with_the_last_window_in_any_order() {
    type Step = fn(&mut Window, &mut u64);
    let panel: (&str, Step, Step) = ("panel", |w, _| w.open_panel(), |w, _| w.close_panel());
    let pick: (&str, Step, Step) = (
        "choice",
        |w, id| *id = w.open_city_pick(),
        |w, id| w.close_city_pick(*id),
    );
    let battle: (&str, Step, Step) = ("battle", |w, _| w.open_battle(), |w, _| w.end_battle());
    // The choice opens by a click on the map, so before the other windows. A
    // battle ends it (`a_battle_stops_edge_pan_and_ends_the_choice`).
    for (first, second) in [(pick, panel), (panel, battle)] {
        for close_first_first in [true, false] {
            let mut w = Window::game();
            let mut id = 0;
            (first.1)(&mut w, &mut id);
            (second.1)(&mut w, &mut id);
            let order = if close_first_first {
                [first, second]
            } else {
                [second, first]
            };
            (order[0].2)(&mut w, &mut id);
            let what = format!("{} {} closed {}", first.0, second.0, order[0].0);
            w.cursor(EDGE);
            assert_eq!(w.drift(3), (0.0, 0.0), "one window left: {what}");
            (order[1].2)(&mut w, &mut id);
            w.cursor(MIDDLE);
            w.look_at(ROME, 14.0);
            assert!(w.edge_pans(), "none left: {what}");
        }
    }
}

/// A loaded or new game starts without any blockade, also when the panel was
/// open or the battle was on the screen.
#[test]
fn a_loaded_or_new_game_is_not_blocked() {
    type Open = fn(&mut Window) -> Option<u64>;
    let cases: [(&str, Open); 3] = [
        ("panel", |w| {
            w.open_panel();
            None
        }),
        ("choice", |w| Some(w.open_city_pick())),
        ("battle", |w| {
            w.open_battle();
            None
        }),
    ];
    for (name, open) in cases {
        for new_game in [false, true] {
            let mut w = Window::game();
            let id = open(&mut w);
            let command = if new_game {
                EngineCommand::CreateSession {
                    params: Default::default(),
                }
            } else {
                EngineCommand::LoadGame { save: save() }
            };
            let generation = send(&w.engine, command).session_generation;
            let generation = generation.expect("generation");
            w.handle.send(LoopCmd::SessionChanged { generation });
            // `main` closes its choice on a load and on a new game
            // (`cityPick.close(false)` in `main.ts`).
            if let Some(id) = id {
                w.close_city_pick(id);
            }
            assert!(matches!(w.frame(), FramePlan::Reload { .. }));
            if new_game {
                let r = send(&w.engine, EngineCommand::FoundFirstCity { position: None });
                let generation = r.session_generation.expect("generation");
                w.handle.send(LoopCmd::SessionChanged { generation });
                w.frame();
            }
            w.look_at(ROME, 14.0);
            assert!(!w.rig.city_panel_open(), "{name}");
            assert!(w.edge_pans(), "{name}, new game {new_game}");
        }
    }
}

/// Placing on the map (`blockPointerAt`): no drag and no edge-pan, the wheel
/// works; an open build panel with nothing chosen blocks nothing.
#[test]
fn placing_stops_drag_and_edge_pan_but_not_the_wheel() {
    let mut w = Window::game();
    for (mode, blocked) in [
        (json!({ "kind": "open" }), false),
        (json!({ "kind": "improvement", "key": "farma" }), true),
        (json!({ "kind": "city" }), true),
        (json!({ "kind": "wonder", "key": "stonehenge" }), true),
        (json!({ "kind": "off" }), false),
    ] {
        w.build_mode(mode.clone());
        // The mode and the press in one iteration of the loop.
        assert_eq!(!w.drag_pans(), blocked, "drag at once: {mode}");
        assert_eq!(!w.edge_pans(), blocked, "edge-pan: {mode}");
        assert_eq!(!w.drag_pans(), blocked, "drag: {mode}");
        assert!(w.wheel_zooms(), "wheel: {mode}");
        assert!(w.key_pans(), "keys: {mode}");
    }
    // The mode alone stops a pan under way, without another input.
    w.cursor(EDGE);
    w.build_mode(json!({ "kind": "improvement", "key": "farma" }));
    w.frame();
    assert_eq!(w.drift(2), (0.0, 0.0), "the mode stops the pan");
    w.build_mode(json!({ "kind": "off" }));
    w.frame();
    assert_ne!(w.drift(2), (0.0, 0.0), "and its end starts it again");

    // The first city of a new game is placed too.
    let engine = new_engine();
    let params = Default::default();
    let answer = send(&engine, EngineCommand::CreateSession { params });
    let generation = answer.session_generation.expect("generation");
    let mut w = Window::open(engine, generation, 1.0);
    w.look_at(ROME, 14.0);
    assert!(!w.edge_pans(), "the first city");
    assert!(w.wheel_zooms());
}
