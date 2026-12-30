//! The view frame on the minimap follows the camera of the 3D window through
//! the real loop (R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230): inputs go the
//! way the pages send them (`parse_input`, `Gpu3dHandle::take`, window resize),
//! a frame is `handle_cmd`, `tick_frame`, reload, and the events are the ones
//! `send_to_main` gives to `main`.
//!
//! `testdata/minimap-view.json` holds what the loop sent. The page test
//! `frontend-v2/src/main.minimapView.test.mjs` plays it on the real `main.ts`
//! and compares the frames with the web code of the pin. After a change of the
//! scenario write it again:
//! `CIV_MINIMAP_VIEW_WRITE=<file> cargo test --features gpu3d --lib minimap_view`.

use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

use civ_renderer::pick::hex::{axial_to_world, world_to_axial_hexutil, HexCoord, HEX_R};
use serde_json::{json, Value};

use super::camera::CameraRig;
use super::minimap_view::VIEWPORT_EVENT;
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::runtime::{
    handle_cmd, send_to_main, test_reload_world, test_scene, test_world, tick_frame, LoopStats,
    World,
};
use super::scene::SessionScene;
use super::surface::SurfacePhase;
use super::window_keys::MapKey;
use super::{parse_input, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL, WINDOW_LABEL};
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// Size of the 3D window at DPI 1.
const SIZE: (u32, u32) = (1280, 800);
/// Frame time of the test clock (seconds): one screen refresh.
const DT: f64 = 1.0 / 60.0;
/// The hex the player clicks on the minimap.
const CLICK: (i32, i32) = (30, 20);

fn new_session(engine: &SharedEngine) -> u64 {
    let mut engine = engine.lock().expect("engine lock");
    let command = EngineCommand::CreateSession {
        params: Default::default(),
    };
    let dispatch = engine.handle(BridgeRequest::new("minimap-view", command));
    let response = dispatch.expect("session").response;
    response.session_generation.expect("generation")
}

/// Six decimals are enough to tell two camera positions apart and stay equal
/// on every platform.
fn round(v: f64) -> f64 {
    (v * 1e6).round() / 1e6
}

/// The loop without its surface.
struct Window {
    engine: SharedEngine,
    handle: Gpu3dHandle,
    rx: Receiver<LoopCmd>,
    state: LoopState,
    rig: CameraRig,
    world: World,
    now: f64,
    /// The last view `main` heard of.
    last: Option<Value>,
}

impl Window {
    /// A new game in a window that has not drawn it yet.
    fn open() -> Self {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = new_session(&engine);
        let (tx, rx) = mpsc::channel();
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
        let handle = Gpu3dHandle {
            tx: Mutex::new(tx),
            join: Mutex::new(None),
            stats: Arc::new(Mutex::new(LoopStats::default())),
            surface: Mutex::new(SurfaceSlot {
                phase: SurfacePhase::default(),
                start: None,
            }),
        };
        handle.send(LoopCmd::SessionChanged { generation });
        Self {
            engine,
            handle,
            rx,
            state: LoopState::new(SIZE.0, SIZE.1),
            rig: CameraRig::new(SIZE.0, SIZE.1),
            world: test_world(scene),
            now: 0.0,
            last: None,
        }
    }

    /// One iteration of `thread_main`; the views it sends to `main`.
    fn frame(&mut self) -> Vec<Value> {
        self.now += DT;
        while let Ok(cmd) = self.rx.try_recv() {
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }
        let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
        tick_frame(state, world, rig, (DT, self.now), true, &mut |e| {
            panic!("{e}")
        });
        let sent = std::cell::RefCell::new(Vec::new());
        send_to_main(&mut self.world, &|event| {
            if event.name() == VIEWPORT_EVENT {
                sent.borrow_mut()
                    .push(serde_json::to_value(&event).expect("event"));
            }
            true
        });
        let sent = sent.into_inner();
        if let FramePlan::Reload { generation } = self.state.plan() {
            let (world, rig) = (&mut self.world, &mut self.rig);
            test_reload_world(world, rig, &self.engine, generation, self.now);
        }
        self.state.frame_ready();
        for view in &sent {
            assert_eq!(view["viewport"], self.seen_by_the_camera(), "{view}");
            assert_ne!(Some(view), self.last.as_ref(), "the same view twice");
            self.last = Some(view.clone());
        }
        sent
    }

    /// A command of the UI, as `engine_command` sends it; the generation.
    fn command(&self, command: EngineCommand) -> u64 {
        let mut engine = self.engine.lock().expect("engine lock");
        let dispatch = engine.handle(BridgeRequest::new("minimap-view", command));
        let response = dispatch.expect("command").response;
        response.session_generation.expect("generation")
    }

    /// `frames` iterations; the views in the order `main` gets them.
    fn run(&mut self, frames: usize) -> Vec<Value> {
        (0..frames).flat_map(|_| self.frame()).collect()
    }

    /// The web rectangle rebuilt from the projection the window draws with:
    /// the ray through the middle of the screen gives the target, the ray
    /// through the middle of the right edge the half width of the frame.
    fn seen_by_the_camera(&self) -> Value {
        let camera = self.rig.pick_camera().expect("camera");
        let rect = self.rig.client_rect();
        let matrices = camera.matrices(rect.width, rect.height);
        let ground = |nx: f64| {
            let ray = matrices.ray_from_ndc(nx, 0.0);
            let t = -ray.origin.y / ray.direction.y;
            let (o, d) = (ray.origin, ray.direction);
            (o.x + t * d.x, o.z + t * d.z)
        };
        let (cx, cz) = ground(0.0);
        let half_w = ground(1.0).0 - cx;
        // `dist * tan(fov / 2)`, without the aspect.
        let half_h = half_w * rect.height / rect.width;
        let tl = world_to_axial_hexutil(cx - half_w, cz - half_h, HEX_R);
        let br = world_to_axial_hexutil(cx + half_w, cz + half_h, HEX_R);
        let (w, h) = test_scene(&self.world).map_size();
        let (w, h) = (i32::try_from(w).expect("w"), i32::try_from(h).expect("h"));
        let (x0, x1) = (tl.q.min(br.q).max(0), tl.q.max(br.q).min(w - 1));
        let (y0, y1) = (tl.r.min(br.r).max(0), tl.r.max(br.r).min(h - 1));
        if x1 <= x0 || y1 <= y0 {
            return Value::Null;
        }
        json!({ "x": x0, "y": y0, "w": x1 - x0 + 1, "h": y1 - y0 + 1 })
    }

    /// The page of `sender` sends `payload` through the command `gpu3d_input`.
    fn page(&self, sender: &str, payload: &Value) {
        let key = MapKey::from_payload(sender, payload);
        let input = parse_input(sender, payload.clone()).expect("payload");
        let to_main = |_: &str, key| Err(format!("{key:?} went to main"));
        self.handle.take(key, input, to_main).expect("taken");
    }

    fn map(&self, payload: &Value) {
        self.page(WINDOW_LABEL, payload);
    }

    /// `controller/cameraFocus.ts` of `main`.
    fn main(&self, payload: &Value) {
        self.page(UI_WINDOW_LABEL, payload);
    }

    /// A window resize, as `mod.rs` hands it to the loop.
    fn resize(&self, width: u32, height: u32) {
        self.handle.send(LoopCmd::Resize { width, height });
    }

    fn target(&self) -> (f64, f64, f64) {
        let focus = self.rig.focus_state().expect("focus");
        (focus.x, focus.z, focus.dist)
    }

    /// The step `name` of the JSON: the camera and the window after it, and
    /// the views sent during it.
    fn step(&self, name: &str, events: Vec<Value>) -> Value {
        let (x, z, dist) = self.target();
        let rect = self.rig.client_rect();
        json!({
            "name": name,
            "canvas": [rect.width, rect.height],
            "camera": { "x": round(x), "z": round(z), "dist": round(dist) },
            "events": events,
        })
    }
}

fn wheel(window: &Window, notches: i32) {
    let delta_y = if notches > 0 { 100.0 } else { -100.0 };
    for _ in 0..notches.abs() {
        window.map(&json!({ "kind": "wheel", "x": 640.0, "y": 400.0, "deltaY": delta_y }));
    }
}

#[test]
#[allow(clippy::too_many_lines)]
fn the_minimap_view_follows_the_camera_of_the_window() {
    let mut window = Window::open();
    let mut steps = Vec::new();

    // A new game: one view of its start camera.
    let events = window.run(3);
    assert_eq!(events.len(), 1, "start: {events:?}");
    let first_session = events[0]["sessionGeneration"].as_u64().expect("session");
    steps.push(window.step("start", events));
    let (width, height) = test_scene(&window.world).map_size();
    println!("map {width}x{height}, start camera {:?}", window.target());

    // Nothing moves: nothing is sent.
    let events = window.run(120);
    assert_eq!(events, Vec::<Value>::new(), "a still camera sends nothing");
    steps.push(window.step("idle", events));

    // The first city is founded in `main`: from now on the map can be dragged.
    // A refresh of the same game keeps the camera, so nothing is sent.
    let command = EngineCommand::FoundFirstCity { position: None };
    let generation = window.command(command);
    window.handle.send(LoopCmd::SessionChanged { generation });
    assert_eq!(window.run(3), Vec::<Value>::new(), "founding moves nothing");

    // Three more distances, by the wheel of the 3D window.
    let mut distances = vec![window.target().2];
    for (name, notches) in [("zoom-far", 4), ("zoom-farther", 4), ("zoom-farthest", 4)] {
        wheel(&window, notches);
        let events = window.run(2);
        assert_eq!(events.len(), 1, "{name}: {events:?}");
        distances.push(window.target().2);
        steps.push(window.step(name, events));
    }
    assert!(distances.windows(2).all(|d| d[0] < d[1]), "{distances:?}");
    wheel(&window, -10);
    let events = window.run(2);
    steps.push(window.step("zoom-back", events));

    // A held arrow pans every frame; only a new rectangle is sent.
    window.map(&json!({ "kind": "keyDown", "key": "ArrowRight" }));
    let mut events = Vec::new();
    let (mut moved, mut frames) = (0, 0);
    for _ in 0..60 {
        let before = window.target();
        events.extend(window.frame());
        moved += usize::from(window.target() != before);
        frames += 1;
    }
    window.map(&json!({ "kind": "keyUp", "key": "ArrowRight" }));
    events.extend(window.run(3));
    println!(
        "keys: {frames} frames, camera moved in {moved}, {} views",
        events.len()
    );
    assert_eq!(moved, frames, "the arrow pans every frame");
    assert!(
        !events.is_empty() && events.len() < moved,
        "{} views",
        events.len()
    );
    assert_eq!(window.run(30), Vec::<Value>::new(), "released: silence");
    steps.push(window.step("keys", events));

    // A drag of the map in the 3D window, without a click in `main`.
    window.map(&json!({ "kind": "mouseDown", "button": 0, "x": 640.0, "y": 400.0 }));
    let mut events = Vec::new();
    for i in 1..=30 {
        let (x, y) = (640.0 - 12.0 * f64::from(i), 400.0 - 8.0 * f64::from(i));
        window.map(&json!({ "kind": "mouseMove", "x": x, "y": y }));
        events.extend(window.frame());
    }
    window.map(&json!({ "kind": "mouseUp" }));
    events.extend(window.run(2));
    println!("drag: 30 moves, {} views", events.len());
    assert!(
        !events.is_empty() && events.len() < 30,
        "{} views",
        events.len()
    );
    steps.push(window.step("drag", events));

    // Both ends of the map: the frame stops at the edge.
    let last = (
        i32::try_from(width).expect("width") - 1,
        i32::try_from(height).expect("height") - 1,
    );
    wheel(&window, -4);
    window.run(2);
    window.main(&json!({ "kind": "focusHex", "q": 0, "r": 0 }));
    let events = window.run(2);
    assert_eq!(
        (&events[0]["viewport"]["x"], &events[0]["viewport"]["y"]),
        (&json!(0), &json!(0))
    );
    steps.push(window.step("edge-start", events));
    window.main(&json!({ "kind": "focusHex", "q": last.0, "r": last.1 }));
    let events = window.run(2);
    let view = &events[0]["viewport"];
    let reach = |a: &str, b: &str| view[a].as_i64().expect(a) + view[b].as_i64().expect(b) - 1;
    assert_eq!(
        (reach("x", "w"), reach("y", "h")),
        (last.0.into(), last.1.into()),
        "{view}"
    );
    steps.push(window.step("edge-end", events));
    // Far past the map the web draws no frame.
    window.main(&json!({ "kind": "focusHex", "q": -200, "r": -200 }));
    let events = window.run(2);
    assert_eq!(events[0]["viewport"], Value::Null);
    steps.push(window.step("off-map", events));

    // A click on the minimap: the web target of the hex, the distance kept.
    let dist = window.target().2;
    let click = json!({ "kind": "focusHex", "q": CLICK.0, "r": CLICK.1 });
    window.main(&click);
    let events = window.run(2);
    assert_eq!(events.len(), 1, "click: {events:?}");
    let (x, z) = axial_to_world(HexCoord::new(CLICK.0, CLICK.1), HEX_R);
    assert_eq!(window.target(), (x, z, dist));
    steps.push(window.step("click", events));

    // A resize changes the aspect of the camera; a new DPI alone does not.
    window.resize(720, 1000);
    let events = window.run(2);
    assert_eq!(events.len(), 1, "resize: {events:?}");
    assert_eq!(window.target(), (x, z, dist));
    steps.push(window.step("resize-tall", events));
    window.map(&json!({ "kind": "scaleFactor", "scale": 2.0 }));
    let events = window.run(3);
    assert_eq!(events, Vec::<Value>::new(), "the same aspect");
    steps.push(window.step("dpi", events));
    window.resize(SIZE.0, SIZE.1);
    let events = window.run(2);
    assert_eq!(events.len(), 1, "resize back: {events:?}");
    steps.push(window.step("resize-back", events));
    // A minimised window keeps the last view, also when it is back.
    window.resize(0, 0);
    assert_eq!(window.run(3), Vec::<Value>::new());
    window.resize(SIZE.0, SIZE.1);
    assert_eq!(window.run(3), Vec::<Value>::new());

    // The city panel moves the camera and gives it back.
    window.main(&json!({ "kind": "saveFocus" }));
    window.main(&json!({ "kind": "focusHex", "q": 10, "r": 10, "dist": 22.0 }));
    let events = window.run(2);
    assert_eq!(events.len(), 1, "city: {events:?}");
    steps.push(window.step("city-open", events));
    window.main(&json!({ "kind": "restoreFocus" }));
    let events = window.run(2);
    assert_eq!(events.len(), 1, "city closed: {events:?}");
    steps.push(window.step("city-closed", events));

    // Another game: its view comes even when the rectangle could be the same.
    let generation = new_session(&window.engine);
    assert_ne!(generation, first_session);
    window.handle.send(LoopCmd::SessionChanged { generation });
    let events = window.run(3);
    assert_eq!(events.len(), 1, "new game: {events:?}");
    assert_eq!(events[0]["sessionGeneration"], json!(generation));
    steps.push(window.step("new-game", events));

    // The engine numbers its games across the whole process: here 1 and 2.
    for step in &mut steps {
        for event in step["events"].as_array_mut().expect("events") {
            let game = 1 + u64::from(event["sessionGeneration"] != json!(first_session));
            event["sessionGeneration"] = json!(game);
        }
    }
    let doc = json!({
        "map": [width, height],
        "click": { "hex": [CLICK.0, CLICK.1], "sent": click },
        "steps": steps,
    });
    let text = format!("{}\n", serde_json::to_string_pretty(&doc).expect("json"));
    let committed = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("src/gpu3d/testdata/minimap-view.json");
    if let Some(path) = std::env::var_os("CIV_MINIMAP_VIEW_WRITE") {
        std::fs::write(path, &text).expect("write");
        return;
    }
    let committed = std::fs::read_to_string(committed).expect("testdata/minimap-view.json");
    let committed: Value = serde_json::from_str(&committed).expect("json");
    assert_eq!(committed, doc, "write testdata/minimap-view.json again");
}
