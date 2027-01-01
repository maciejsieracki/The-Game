//! The march sounds through the real route of the window (topic D2-96): a click is a `gpu3d_input` payload in
//! `handle_cmd`, a frame is `tick_frame` with the reload the loop plans, and what `main` gets is what
//! `send_to_main` sends.

use std::sync::{Arc, Mutex, OnceLock};

use civ_engine::domain::playable::PlayableState;
use serde_json::{json, Value};

use super::camera::{CameraRig, WindowInput};
use super::march_audio::{MarchAudioEvent, UnitsSeen, MARCH_AUDIO_EVENT};
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::plate_pick::map_target;
use super::runtime::{
    handle_cmd, send_arrived, send_to_main, test_draw_is_fresh, test_move_anim, test_reload_world,
    test_scene, test_world, tick_frame, LastEvents, World,
};
use super::scene::SessionScene;
use super::state_event::{MainEvent, ARRIVED_EVENT, PRESS_EVENT, STATE_EVENT};
use super::{parse_input, WINDOW_LABEL};
use crate::bridge::{BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

const SIZE: (u32, u32) = (800, 500);
const SCOUT: u64 = 1;
const WARRIOR: u64 = 2;
/// A unit of the AI owner 2 that moves at every end of a turn of the default game.
const AI_UNIT: u64 = 9;
/// Seconds of one iteration of the loop.
const DT: f64 = 0.02;

fn send(engine: &SharedEngine, cmd: EngineCommand) -> BridgeResponse {
    let mut engine = engine.lock().expect("engine lock");
    let dispatch = engine.handle(BridgeRequest::new("march-sound-test", cmd));
    dispatch.expect("command").response
}

fn new_engine() -> SharedEngine {
    Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())))
}

/// The default game after the first city, with `units` on other hexes; its deserts (2 movement points) are plains.
fn save_with(units: &[(u64, (i32, i32))]) -> String {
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
        let all = save.pointer_mut(list).and_then(Value::as_array_mut);
        for unit in all.expect("units") {
            for (id, (x, y)) in units {
                if unit["id"] == json!(id) {
                    unit["position"] = json!({ "x": x, "y": y });
                }
            }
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
    fn with(units: &[(u64, (i32, i32))]) -> Self {
        let engine = new_engine();
        let save = save_with(units);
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

    fn input(&mut self, payload: Value) {
        self.cmd(LoopCmd::Input(
            parse_input(WINDOW_LABEL, payload).expect("payload"),
        ));
    }

    /// A command of `main` (`engine_command`, then `notify_state_changed`).
    fn main(&mut self, cmd: EngineCommand) {
        let answer = send(&self.engine, cmd);
        let generation = answer.session_generation.expect("generation");
        self.cmd(LoopCmd::SessionChanged { generation });
    }

    /// One iteration of the loop: the march sounds `main` hears in it.
    fn frame(&mut self) -> Vec<Value> {
        march_sounds(&self.events())
    }

    /// One iteration of the loop: everything `main` hears in it.
    fn events(&mut self) -> Vec<MainEvent> {
        self.now += DT;
        let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
        tick_frame(state, world, rig, (DT, self.now), true, &mut |e| {
            panic!("{e}")
        });
        let told = std::cell::RefCell::new(Vec::new());
        let to_main = |event: MainEvent| {
            told.borrow_mut().push(event);
            true
        };
        send_to_main(world, &to_main);
        send_arrived(world, &to_main);
        if let FramePlan::Reload { generation } = state.plan() {
            test_reload_world(world, rig, &self.engine, generation, self.now);
            send_to_main(world, &to_main);
        }
        state.frame_ready();
        told.into_inner()
    }

    /// A payload of the right button over the middle of the map window.
    fn right(&mut self, kind: &str) {
        let (x, y) = (f64::from(SIZE.0) / 2.0, f64::from(SIZE.1) / 2.0);
        self.input(json!({ "kind": kind, "button": 2, "x": x, "y": y }));
    }

    /// Selects like the UI does, and shows it.
    fn select(&mut self, unit_id: u64) {
        self.main(EngineCommand::SelectUnit { unit_id });
        assert_eq!(self.frame(), [] as [Value; 0], "selecting is silent");
        assert_eq!(test_scene(&self.world).selected_unit(), Some(unit_id));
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
            self.input(mouse);
        }
    }

    fn gliding(&self) -> bool {
        test_move_anim(&self.world).is_some()
    }

    /// Frames until the glide is over: the sounds of each, and whether it still glides after it.
    fn frames_of_the_glide(&mut self) -> Vec<(Vec<Value>, bool)> {
        let mut frames = Vec::new();
        for _ in 0..200 {
            let sounds = self.frame();
            frames.push((sounds, self.gliding()));
            if !self.gliding() {
                return frames;
            }
        }
        panic!("the glide never ends");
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
}

/// The march sounds of `events`, as the payloads of `main`.
fn march_sounds(events: &[MainEvent]) -> Vec<Value> {
    let march = events.iter().filter(|e| e.name() == MARCH_AUDIO_EVENT);
    march
        .map(|e| serde_json::to_value(e).expect("event"))
        .collect()
}

fn start(voices: u64) -> Value {
    json!({ "kind": "start", "voices": voices })
}

fn stop() -> Value {
    json!({ "kind": "stop" })
}

fn accent() -> Value {
    json!({ "kind": "accent", "voices": 1 })
}

const A: (i32, i32) = (128, 60);
const B: (i32, i32) = (130, 60);

/// `startMarch(stack.length)` with the move order, `stopMarch()` with the last frame of the glide; the units of
/// the stack are the voices.
#[test]
fn a_march_of_the_window_starts_with_the_stack_and_stops_at_the_end_of_the_glide() {
    for (units, voices) in [(vec![(WARRIOR, A)], 1), (vec![(SCOUT, A), (WARRIOR, A)], 2)] {
        let mut w = Window::with(&units);
        w.select(WARRIOR);
        w.click(B);
        let frames = w.frames_of_the_glide();
        assert_eq!(w.unit_at(WARRIOR), B, "voices {voices}");
        let heard: Vec<Value> = frames.iter().flat_map(|(s, _)| s.clone()).collect();
        assert_eq!(heard, [start(voices), stop()], "voices {voices}");
        let (first, last) = (&frames[0], frames.last().expect("frames"));
        assert_eq!(first.0, [start(voices)], "the march starts with the order");
        assert!(first.1, "the figure is on its way when the march starts");
        assert_eq!(last.0, [stop()], "the march ends with the figure");
        assert!(frames.len() > 3, "the march lasts: {}", frames.len());
        // Nothing follows.
        for _ in 0..5 {
            assert_eq!(w.frame(), [] as [Value; 0]);
        }
    }
}

/// The end of the turn (`main.ts:43665`), a loaded game (`resetStuckInteractiveState`, `:9699`) and another
/// selection drop the glide: the march stops at once, once.
#[test]
fn a_cut_glide_silences_the_march_once() {
    for cut in ["end turn", "load", "select"] {
        let mut w = Window::with(&[(SCOUT, (126, 63)), (WARRIOR, A)]);
        w.select(WARRIOR);
        w.click(B);
        assert_eq!(w.frame(), [start(1)], "{cut}");
        w.frame();
        assert!(w.gliding(), "{cut}");
        match cut {
            "end turn" => w.main(EngineCommand::AdvanceTurn),
            "load" => {
                let save = send(&w.engine, EngineCommand::SaveGame).save_game;
                w.main(EngineCommand::LoadGame {
                    save: save.expect("save"),
                });
            }
            _ => w.main(EngineCommand::SelectUnit { unit_id: SCOUT }),
        }
        let mut heard = w.frame();
        assert!(!w.gliding(), "{cut}");
        for _ in 0..10 {
            heard.extend(w.frame());
        }
        let stops = heard.iter().filter(|s| **s == stop()).count();
        assert_eq!(stops, 1, "{cut}: {heard:?}");
        assert!(
            !heard.iter().any(|s| s["kind"] == "start"),
            "{cut}: {heard:?}"
        );
    }
}

/// The loop ends during a march (`LastEvents`): `main` is told to be quiet.
#[test]
fn the_end_of_the_loop_silences_the_march() {
    let mut w = Window::with(&[(WARRIOR, A)]);
    w.select(WARRIOR);
    w.click(B);
    assert_eq!(w.frame(), [start(1)]);
    let heard = std::cell::RefCell::new(Vec::new());
    let to_main = |event: MainEvent| {
        heard.borrow_mut().push(event);
        true
    };
    drop(LastEvents::new(&mut w.world, &to_main));
    assert_eq!(march_sounds(&heard.borrow()), [stop()]);
}

/// `playMarchAccent(1)` for a move of another owner, only where the player sees the destination
/// (`aiVisNow`, `main.ts:42544`).
#[test]
fn only_a_seen_march_of_another_owner_is_accented() {
    // The AI unit starts next to the capital of the player; the other AI units of the game are far away.
    let near = (128, 61);
    let mut w = Window::with(&[(AI_UNIT, near)]);
    let before: Vec<(i32, i32)> = [AI_UNIT, 17, 25, 33].map(|id| w.unit_at(id)).to_vec();
    w.main(EngineCommand::AdvanceTurn);
    let heard = w.frame();
    let after: Vec<(i32, i32)> = [AI_UNIT, 17, 25, 33].map(|id| w.unit_at(id)).to_vec();
    assert!(
        before.iter().zip(&after).all(|(a, b)| a != b),
        "all four AI units moved: {before:?} -> {after:?}"
    );
    assert_eq!(heard, [accent()], "one seen move: {before:?} -> {after:?}");

    // The same turn in which the near unit is gone: the far moves are silent.
    let mut far = Window::with(&[]);
    let before = far.unit_at(AI_UNIT);
    far.main(EngineCommand::AdvanceTurn);
    assert_eq!(far.frame(), [] as [Value; 0], "unseen moves");
    assert_ne!(far.unit_at(AI_UNIT), before, "the unit moved anyway");

    // A refresh without a new turn (a selection) accents nothing.
    far.main(EngineCommand::SelectUnit { unit_id: WARRIOR });
    assert_eq!(far.frame(), [] as [Value; 0]);
}

#[test]
fn the_end_of_a_turn_marches_only_the_units_of_others_that_were_there() {
    let mut state = {
        let engine = new_engine();
        let params = Default::default();
        send(&engine, EngineCommand::CreateSession { params });
        send(&engine, EngineCommand::FoundFirstCity { position: None });
        let state = engine.lock().expect("engine").adapter().state().clone();
        state
    };
    let viewer = 1;
    let before = UnitsSeen::of(5, viewer, &state);
    assert_eq!(before.marched_to(&before), [], "same turn");
    let step = |state: &mut PlayableState, id: u64, x: u16, y: u16| {
        let unit = state.units.iter_mut().find(|u| u.id.get() == id);
        unit.expect("unit").position = civ_engine::domain::PositionDto::new(x, y);
    };
    state.turn += 1;
    // The own unit moves (no accent, it had its own glide), a foreign one moves too.
    step(&mut state, SCOUT, 127, 63);
    step(&mut state, AI_UNIT, 55, 55);
    let later = UnitsSeen::of(5, viewer, &state);
    assert_eq!(before.marched_to(&later), [(55, 55)]);
    // Another session (a loaded game) marches nothing.
    assert_eq!(before.marched_to(&UnitsSeen::of(6, viewer, &state)), []);
    // A unit that takes the hex of a unit of another owner has fought, not marched.
    step(&mut state, AI_UNIT, 121, 64);
    let fought = UnitsSeen::of(5, viewer, &state);
    assert_eq!(before.marched_to(&fought), []);
    // A unit that is new this turn did not march.
    let mut copy = state.units[0].clone();
    copy.id = civ_engine::domain::UnitId::new(900);
    copy.owner_id = state
        .units
        .iter()
        .find(|u| u.id.get() == AI_UNIT)
        .expect("ai")
        .owner_id;
    state.units.push(copy);
    assert_eq!(before.marched_to(&UnitsSeen::of(5, viewer, &state)), []);
}

#[test]
fn the_events_have_the_names_and_shapes_the_front_reads() {
    assert_eq!(MARCH_AUDIO_EVENT, "map3d://march-audio");
    let value = |e| serde_json::to_value(MainEvent::MarchAudio(e)).expect("json");
    assert_eq!(value(MarchAudioEvent::Start { voices: 3 }), start(3));
    assert_eq!(value(MarchAudioEvent::Stop), stop());
    assert_eq!(value(MarchAudioEvent::Accent { voices: 1 }), accent());
}

/// What one iteration of the loop shows and what `main` hears in it.
#[derive(Debug, PartialEq)]
struct Step {
    /// All events but the press of a button (the web closes the side lists on any `pointerdown`).
    told: Vec<(&'static str, Value)>,
    /// World positions of the tokens of the marching stack.
    tokens: Vec<Option<(f64, f64, f64)>>,
    gliding: bool,
}

impl Window {
    fn step(&mut self) -> Step {
        let told = self.events();
        let told = told.iter().filter(|e| e.name() != PRESS_EVENT);
        // The generations of the two runs differ: only that field is left out of the comparison.
        let payload = |e: &MainEvent| {
            let mut payload = serde_json::to_value(e).expect("event");
            if let Some(generation) = payload.get_mut("sessionGeneration") {
                assert_eq!(*generation, json!(test_scene(&self.world).generation()));
                *generation = Value::Null;
            }
            payload
        };
        let told = told.map(|e| (e.name(), payload(e))).collect();
        let units = test_scene(&self.world).units().expect("units");
        let tokens = [SCOUT, WARRIOR]
            .iter()
            .map(|id| units.token(&id.to_string()).map(|t| t.position()))
            .collect();
        Step {
            told,
            tokens,
            gliding: self.gliding(),
        }
    }

    /// The selection ring, the reachable range and the route of the frame.
    fn selection_overlays(&self) -> usize {
        use civ_renderer::gpu::{self, HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL};
        let units = test_scene(&self.world).units().expect("units");
        let batches = gpu::unit_overlay_batches(units);
        let labels = [HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL];
        batches
            .iter()
            .filter(|b| labels.iter().any(|l| b.label.starts_with(l)))
            .count()
    }
}

/// How the player drops the selection while the march of the stack is on.
#[derive(Clone, Copy, Debug)]
enum Drop {
    /// Web `mouseup` of button 2 (`main.ts:32354-32357`), as `mouseDown` and `mouseRelease`.
    Right,
    /// The release as `pointerup` of `input.js` (another button is held).
    RightButtonUp,
    /// `keydown` of Escape sent by `main` (`main.ts:43910-43927`).
    Escape,
}

/// A march of the stack from `A` to `B`; `drop` = the input and the frame before which it comes (0 = in the
/// same iteration of the loop as the order, before the frame of the march is loaded).
fn watched_march(drop: Option<(Drop, usize)>) -> (Vec<Step>, Window) {
    let mut w = Window::with(&[(SCOUT, A), (WARRIOR, A)]);
    w.select(WARRIOR);
    w.click(B);
    let mut steps = Vec::new();
    for frame in 0..200 {
        match drop.filter(|&(_, at)| at == frame) {
            Some((Drop::Right, _)) => {
                w.right("mouseDown");
                w.right("mouseRelease");
            }
            Some((Drop::RightButtonUp, _)) => w.right("buttonUp"),
            Some((Drop::Escape, _)) => w.input(json!({ "kind": "keyDown", "key": "Escape" })),
            None => {}
        }
        steps.push(w.step());
        assert!(test_draw_is_fresh(&w.world), "stale draw list");
        if !steps.last().expect("step").gliding {
            break;
        }
    }
    // Nothing of the march comes later.
    for _ in 0..5 {
        steps.push(w.step());
    }
    (steps, w)
}

fn told_names(steps: &[Step]) -> Vec<&'static str> {
    let told = steps.iter().flat_map(|s| s.told.iter().map(|(n, _)| *n));
    told.filter(|n| [STATE_EVENT, ARRIVED_EVENT, MARCH_AUDIO_EVENT].contains(n))
        .collect()
}

/// A right click while the figure is on its way only drops the selection (web `mouseup` of button 2,
/// `main.ts:32354-32357`, has no `isAnimating` guard; `:7138-7144`): the glide and the march sound go on and
/// `main` hears what it hears without the click, frame by frame. The same holds for a click that comes before
/// the window has loaded the frame of the march.
#[test]
fn a_right_click_on_the_way_drops_the_selection_and_keeps_the_march() {
    let (control, plain) = watched_march(None);
    assert_eq!(plain.read(|s| s.selected_unit_id), Some(WARRIOR), "control");
    let on_the_way = control.iter().filter(|s| s.gliding).count();
    assert!(on_the_way > 8, "a long enough march: {on_the_way} frames");
    assert_eq!(
        told_names(&control),
        [
            MARCH_AUDIO_EVENT,
            MARCH_AUDIO_EVENT,
            STATE_EVENT,
            ARRIVED_EVENT
        ],
        "start, stop, then the order with the arrival"
    );

    for drop in [
        (Drop::Right, on_the_way / 2),
        (Drop::RightButtonUp, on_the_way / 2),
        (Drop::Right, 0),
    ] {
        let (steps, w) = watched_march(Some(drop));
        assert_eq!(w.read(|s| s.selected_unit_id), None, "{drop:?}");
        assert_eq!(test_scene(&w.world).selected_unit(), None, "{drop:?}");
        assert_eq!(w.selection_overlays(), 0, "{drop:?}");
        assert_eq!(w.unit_at(WARRIOR), B, "{drop:?}");
        assert_eq!(steps.len(), control.len(), "{drop:?}: same length");
        for (frame, (got, want)) in steps.iter().zip(&control).enumerate() {
            assert_eq!(got, want, "{drop:?}: frame {frame}");
        }
    }
}

/// Escape on the way (`main.ts:43925`, also without an `isAnimating` guard) keeps the glide and the sound too,
/// also before the frame of the march is loaded. `main` hears the order of the selection with the arrival.
#[test]
fn escape_on_the_way_keeps_the_march() {
    let (control, _) = watched_march(None);
    let sounds = |steps: &[Step]| -> Vec<Vec<Value>> {
        let of = |s: &Step| {
            let told = s.told.iter().filter(|(n, _)| *n == MARCH_AUDIO_EVENT);
            told.map(|(_, v)| v.clone()).collect()
        };
        steps.iter().map(of).collect()
    };
    for at in [0, 5] {
        let (steps, w) = watched_march(Some((Drop::Escape, at)));
        assert_eq!(w.read(|s| s.selected_unit_id), None, "{at}");
        assert_eq!(w.selection_overlays(), 0, "{at}");
        assert_eq!(sounds(&steps), sounds(&control), "{at}");
        assert_eq!(
            steps
                .iter()
                .map(|s| (&s.tokens, s.gliding))
                .collect::<Vec<_>>(),
            control
                .iter()
                .map(|s| (&s.tokens, s.gliding))
                .collect::<Vec<_>>(),
            "{at}"
        );
        assert_eq!(
            told_names(&steps),
            [
                MARCH_AUDIO_EVENT,
                MARCH_AUDIO_EVENT,
                STATE_EVENT,
                STATE_EVENT,
                ARRIVED_EVENT
            ],
            "{at}"
        );
    }
}
