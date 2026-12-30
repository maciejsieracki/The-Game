//! The interface state of `main` in the 3D window, up to the picture
//! (R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224).
//!
//! The engine sends no trade routes, worker fields and revolts of this game
//! yet, so [`EditedSource`] puts them into its frame before the client gets it;
//! from there on everything is the path of the window.

use std::cell::Cell;
use std::collections::BTreeSet;
use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

use civ_client::{RenderSource, SessionRenderFrame, SessionRenderMap};
use civ_engine::domain::render_frame::{RenderFramePayload, RenderMapPayload, RenderUiParams};
use civ_renderer::core::map_style::QualityTier;
use civ_renderer::gpu::{wgpu, GpuContext, GpuError, MeshBatch, RgbaImage};
use civ_renderer::pick::hex::HexCoord;
use civ_view_model as vm;
use serde_json::{json, Value};

use super::camera::{CameraRig, WindowInput};
use super::map_ui::BuildMode;
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::panel_window::{call_of, Call, LABEL as PANELS_LABEL};
use super::present::{WindowFrame, TEST_WINDOW_USAGES};
use super::runtime::{
    handle_cmd, test_close_scene, test_draw_is_fresh, test_move_anim, test_reload_world,
    test_render, test_scene, test_scene_mut, test_world, tick_frame, LoopStats, World,
};
use super::scene::{initial_zoom_flags, SessionScene};
use super::surface::SurfacePhase;
use super::{parse_input, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL, WINDOW_LABEL};
use crate::bridge::{BridgeError, BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use crate::EngineBridgeRenderSource;

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;
type Edit = fn(&mut vm::RenderLayersDto);

thread_local! {
    static EDIT: Cell<Option<Edit>> = const { Cell::new(None) };
}

fn edited(frame: &mut RenderFramePayload) {
    if let Some(edit) = EDIT.get() {
        edit(&mut frame.0);
    }
}

/// The source of the window; the frames of a test pass through [`EDIT`].
pub(super) struct EditedSource(EngineBridgeRenderSource);

impl EditedSource {
    pub(super) fn new(engine: SharedEngine, generation: u64) -> Self {
        Self(EngineBridgeRenderSource::new(engine, generation))
    }
}

impl RenderSource for EditedSource {
    type Error = BridgeError;

    fn render_map(&mut self) -> Result<RenderMapPayload, BridgeError> {
        self.0.render_map()
    }

    fn render_frame(
        &mut self,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, BridgeError> {
        let mut frame = self.0.render_frame(seat, ui)?;
        edited(&mut frame);
        Ok(frame)
    }

    fn render_map_for_session(
        &mut self,
        generation: u64,
    ) -> Result<Option<SessionRenderMap>, BridgeError> {
        self.0.render_map_for_session(generation)
    }

    fn render_frame_for_session(
        &mut self,
        generation: u64,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<Option<SessionRenderFrame>, BridgeError> {
        let mut frame = self.0.render_frame_for_session(generation, seat, ui)?;
        if let Some(frame) = &mut frame {
            edited(&mut frame.payload);
        }
        Ok(frame)
    }
}

const SIZE: (u32, u32) = (640, 400);
/// What the state of `main` switches, without the cities.
const LAYERS: [&str; 3] = ["territory:", "trade-route@", "worker:"];
const ROME: u64 = 1;

/// A route between the two first cities, two worked fields, a revolt in every
/// city.
fn busy(frame: &mut vm::RenderLayersDto) {
    let hex = |i: usize| frame.cities[i].hex;
    let (rome, ostia) = (hex(0), hex(1));
    frame.overlays.trade_routes = vec![vm::TradeRouteDto {
        from: rome,
        to: ostia,
        medium: vm::TradeMedium::Lad,
    }];
    let owner_id = frame.viewer.owner_id;
    let field = |dq| vm::WorkerFieldDto {
        hex: vm::HexCoord::new(rome.q + dq, rome.r),
        owner_id,
    };
    frame.overlays.worker_fields = vec![field(1), field(-1)];
    for city in &mut frame.cities {
        city.revolt = true;
    }
}

pub(super) fn send(engine: &SharedEngine, cmd: EngineCommand) -> crate::bridge::BridgeResponse {
    let mut engine = engine.lock().expect("engine lock");
    let answer = engine.handle(BridgeRequest::new("gpu3d-map-ui", cmd));
    answer.expect("command").response
}

/// A game after the first city.
pub(super) fn new_game(engine: &SharedEngine) -> u64 {
    let params = Default::default();
    send(engine, EngineCommand::CreateSession { params });
    let founded = send(engine, EngineCommand::FoundFirstCity { position: None });
    founded.session_generation.expect("generation")
}

/// The 3D window without its surface.
struct Window {
    engine: SharedEngine,
    handle: Gpu3dHandle,
    rx: Receiver<LoopCmd>,
    state: LoopState,
    rig: CameraRig,
    world: World,
    now: f64,
}

impl Window {
    fn new() -> Self {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = new_game(&engine);
        Self::open(engine, generation)
    }

    /// The same game with plains in place of its deserts (2 movement points).
    fn without_deserts() -> Self {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        new_game(&engine);
        let save = send(&engine, EngineCommand::SaveGame).save_game;
        let mut save: Value = serde_json::from_str(&save.expect("save")).expect("json");
        let tiles = save.pointer_mut("/playable/state/map/tiles");
        for tile in tiles.and_then(Value::as_array_mut).expect("tiles") {
            if tile["terrain"] == json!("Desert") {
                tile["terrain"] = json!("Plains");
            }
        }
        let save = save.to_string();
        let loaded = send(&engine, EngineCommand::LoadGame { save });
        Self::open(engine, loaded.session_generation.expect("generation"))
    }

    fn open(engine: SharedEngine, generation: u64) -> Self {
        EDIT.set(Some(busy));
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
        let mut rig = CameraRig::new(SIZE.0, SIZE.1);
        rig.set_map(scene.map_size().0, scene.map_size().1, generation);
        let (tx, rx) = mpsc::channel();
        let mut state = LoopState::new(SIZE.0, SIZE.1);
        state.frame_ready();
        let mut w = Self {
            engine,
            handle: Gpu3dHandle {
                tx: Mutex::new(tx),
                join: Mutex::new(None),
                stats: Arc::new(Mutex::new(LoopStats::default())),
                surface: Mutex::new(SurfaceSlot {
                    phase: SurfacePhase::default(),
                    start: None,
                }),
            },
            rx,
            state,
            rig,
            world: test_world(scene),
            now: 0.0,
        };
        w.look_at_rome();
        w
    }

    fn look_at_rome(&mut self) {
        let hex = self.scene().last_frame().expect("frame").cities[0].hex;
        self.rig.apply(&WindowInput::FocusHex {
            q: hex.q,
            r: hex.r,
            dist: Some(16.0),
        });
    }

    fn scene(&self) -> &SessionScene {
        test_scene(&self.world)
    }

    /// `main` sends a state for the session `generation`, as in `accept_input`.
    fn main_sends(&self, state: &Value, generation: u64) {
        let mut state = state.clone();
        state["sessionGeneration"] = json!(generation);
        let input = parse_input(UI_WINDOW_LABEL, state).expect("accepted");
        self.handle.send_input(input);
    }

    /// One iteration of the loop.
    fn frame(&mut self) -> FramePlan {
        self.now += 0.05;
        let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
        while let Ok(cmd) = self.rx.try_recv() {
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }
        tick_frame(state, world, rig, (0.05, self.now), true, &mut |e| {
            panic!("{e}")
        });
        let plan = state.plan();
        if let FramePlan::Reload { generation } = plan {
            test_reload_world(world, rig, &self.engine, generation, self.now);
        }
        state.frame_ready();
        assert!(test_draw_is_fresh(world), "the next frame is stale");
        plan
    }

    /// Everything a frame draws over the terrain.
    fn list(&mut self) -> Vec<MeshBatch> {
        let camera = self.rig.pick_camera().expect("camera");
        let scene = test_scene_mut(&mut self.world);
        let mut list = scene
            .object_batches(&initial_zoom_flags())
            .expect("objects");
        let (w, h) = SIZE;
        list.extend(scene.label_batches(&camera, w, h).expect("labels"));
        list.extend(scene.city_alert_batches(&camera, w, h).expect("alerts"));
        list
    }

    /// The [`LAYERS`] in the frame; the cities of its models, outlines and
    /// revolts, which are the same; the cities of its badges.
    fn drawn(&mut self) -> (Vec<&'static str>, BTreeSet<u64>, BTreeSet<u64>) {
        let list = self.list();
        let ids = |kind: &str| -> BTreeSet<u64> {
            let of = |b: &MeshBatch| {
                let rest = b.label.strip_prefix(kind)?;
                let id = rest.split(|c: char| !c.is_ascii_digit()).next()?;
                Some(id.parse().expect("city id"))
            };
            list.iter().filter_map(of).collect()
        };
        let cities = ids("city:");
        assert_eq!(cities, ids("outline:"));
        assert_eq!(cities, ids("revolt:"));
        let has = |p: &&str| list.iter().any(|b| b.label.starts_with(*p));
        let layers = LAYERS.into_iter().filter(has).collect();
        (layers, cities, ids("badge:"))
    }
}

/// The message of `main` with the web values, changed by `change`.
pub(super) fn state(change: &Value) -> Value {
    let mut state = json!({
        "kind": "mapUi", "sessionGeneration": 0, "borders": true, "tradeRoutes": true,
        "workers": true, "cityPanel": null, "buildMode": { "kind": "off" },
    });
    for (key, value) in change.as_object().expect("fields") {
        state[key] = value.clone();
    }
    state
}

struct Gpu {
    ctx: GpuContext,
    out: WindowFrame,
}

impl Gpu {
    fn new() -> Option<Self> {
        match GpuContext::new_headless() {
            Ok(ctx) => {
                let format = wgpu::TextureFormat::Rgba8Unorm;
                let out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
                Some(Self { ctx, out })
            }
            Err(e @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d map UI picture]: no GPU adapter ({e})");
                None
            }
            Err(e) => panic!("{e}"),
        }
    }

    /// The picture of the next frame ([`World`]'s own render).
    fn picture(&mut self, w: &mut Window) -> RgbaImage {
        test_render(&mut w.world, &self.ctx, SIZE, &mut self.out, &w.rig)
    }
}

fn changed_pixels(a: &RgbaImage, b: &RgbaImage) -> usize {
    let pairs = a.data.chunks_exact(4).zip(b.data.chunks_exact(4));
    pairs.filter(|(a, b)| a != b).count()
}

/// `testdata/map-ui.json`, shared with `main.cityPanel.test.mjs`, which does
/// `do` in the real `main.ts` and checks that it sends `sent`.
#[derive(serde::Deserialize)]
struct Fixture {
    steps: Vec<Step>,
}

#[derive(serde::Deserialize)]
struct Step {
    r#do: String,
    sent: Value,
    shown: Shown,
}

#[derive(serde::Deserialize)]
struct Shown {
    layers: Vec<String>,
    /// The only city on the map, without its badge; `null` = all of them.
    city: Option<u64>,
}

/// Every message changes the list and the picture; the same state gives the
/// same picture, so the map comes back as it was.
#[test]
fn the_state_of_main_changes_the_picture() {
    let fixture: Fixture =
        serde_json::from_str(include_str!("testdata/map-ui.json")).expect("fixture");
    let mut w = Window::new();
    let mut gpu = Gpu::new();
    let generation = w.scene().generation();
    let start = w.drawn();
    assert_eq!(start.0, LAYERS, "the web starts with everything on");
    assert!(start.1.len() > 2 && start.1 == start.2, "{start:?}");
    let camera = w.rig.focus_state();
    let mut pictures = Vec::new();
    if let Some(gpu) = &mut gpu {
        pictures.push((start.clone(), gpu.picture(&mut w)));
    }
    for (i, step) in fixture.steps.iter().enumerate() {
        let what = format!("step {i}, {}", step.r#do);
        w.main_sends(&step.sent, generation);
        assert_eq!(w.frame(), FramePlan::Redraw, "{what}");
        let (layers, cities, badges) = w.drawn();
        assert_eq!(layers, step.shown.layers, "{what}");
        let (want, want_badges) = match step.shown.city {
            Some(id) => (BTreeSet::from([id]), BTreeSet::new()),
            None => (start.1.clone(), start.2.clone()),
        };
        assert_eq!((&cities, &badges), (&want, &want_badges), "{what}");
        assert_eq!(w.rig.focus_state(), camera, "{what}");
        w.main_sends(&step.sent, generation);
        assert_eq!(w.frame(), FramePlan::Present, "{what}: the same again");
        let Some(gpu) = &mut gpu else { continue };
        let now = ((layers, cities, badges), gpu.picture(&mut w));
        if let Some(dir) = std::env::var_os("CIV_GPU3D_MAP_UI_DIR") {
            let name = format!("map-ui-{i}-{}.png", step.r#do);
            let path = std::path::Path::new(&dir).join(name);
            now.1.save_png(&path).expect("png");
        }
        for (shown, picture) in &pictures {
            let changed = changed_pixels(picture, &now.1);
            if *shown == now.0 {
                assert_eq!(changed, 0, "{what}: the same picture");
            } else {
                assert!(changed > 20, "{what}: {changed} px of {shown:?}");
            }
        }
        pictures.push(now);
    }
}

/// Only `main`, only whole states with known fields and values.
#[test]
fn other_windows_and_other_shapes_are_refused() {
    let good = state(&json!({}));
    assert!(parse_input(UI_WINDOW_LABEL, good.clone()).is_ok());
    // The page of the battle panels does not even reach the filter.
    assert_eq!(call_of(PANELS_LABEL, "gpu3d_input"), Call::Refused);
    for window in [WINDOW_LABEL, PANELS_LABEL, "other"] {
        assert!(parse_input(window, good.clone()).is_err(), "{window}");
    }
    for bad in [
        json!({ "fog": true }),
        json!({ "borders": 1 }),
        json!({ "tradeRoutes": null }),
        json!({ "workers": "on" }),
        json!({ "cityPanel": -1 }),
        json!({ "cityPanel": "1" }),
        json!({ "cityPanel": u64::MAX }),
        json!({ "sessionGeneration": -1 }),
        json!({ "buildMode": null }),
        json!({ "buildMode": { "kind": "road" } }),
        json!({ "buildMode": { "kind": "off", "key": "droga" } }),
        json!({ "buildMode": { "kind": "improvement" } }),
        json!({ "buildMode": { "kind": "wonder", "key": "" } }),
    ] {
        let refused = parse_input(UI_WINDOW_LABEL, state(&bad));
        assert!(refused.is_err(), "{bad}: {refused:?}");
    }
    for field in good.as_object().expect("fields").keys() {
        let mut part = good.clone();
        part.as_object_mut().expect("fields").remove(field);
        assert!(parse_input(UI_WINDOW_LABEL, part).is_err(), "no {field}");
    }
}

/// A new session starts from the web values; a state for it may come before
/// its scene, a late one of the old session changes nothing.
#[test]
fn a_state_belongs_to_its_session() {
    let mut w = Window::new();
    let old = w.scene().generation();
    let all = w.drawn();
    let bare = state(&json!({ "borders": false, "tradeRoutes": false, "cityPanel": 1 }));
    w.main_sends(&bare, old);
    w.frame();
    assert_ne!(w.drawn(), all);

    let next = new_game(&w.engine);
    assert!(next > old);
    w.handle.send(LoopCmd::SessionChanged { generation: next });
    w.main_sends(&bare, old);
    assert_eq!(w.frame(), FramePlan::Reload { generation: next });
    assert_eq!(w.drawn(), all, "a new game starts from the beginning");
    w.main_sends(&bare, old);
    assert_eq!(w.frame(), FramePlan::Present, "a late state");
    assert_eq!(w.drawn(), all);

    // Before the scene of its session: with an older picture, then with none.
    let last = new_game(&w.engine);
    w.main_sends(&state(&json!({ "borders": false })), last);
    assert_eq!(w.frame(), FramePlan::Present, "the session is not here yet");
    assert_eq!(w.drawn(), all);
    w.main_sends(&bare, next);
    w.handle.send(LoopCmd::SessionChanged { generation: last });
    w.frame();
    assert_eq!(w.drawn().0, LAYERS[1..], "it waited");
    test_close_scene(&mut w.world);
    w.main_sends(&state(&json!({ "tradeRoutes": false })), last);
    w.world_without_scene_takes_it();
    test_reload_world(&mut w.world, &mut w.rig, &w.engine, last, w.now);
    assert_eq!(w.drawn().0, ["territory:", "worker:"], "no scene before");
}

impl Window {
    fn world_without_scene_takes_it(&mut self) {
        let cmd = self.rx.try_recv().expect("the state");
        let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
        handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
    }
}

/// The engine is not asked; the selection, its range and route, the hovered
/// badge and the camera stay, also after the next state of the game.
#[test]
fn a_change_asks_no_engine_and_keeps_the_rest() {
    let mut w = Window::new();
    let generation = w.scene().generation();
    send(&w.engine, EngineCommand::SelectUnit { unit_id: 2 });
    w.handle.send(LoopCmd::SessionChanged { generation });
    w.frame();
    let unit = w.scene().last_frame().expect("frame").units[0].hex;
    let ostia = w.scene().last_frame().expect("frame").cities[1].id;
    let scene = test_scene_mut(&mut w.world);
    let to = HexCoord::new(unit.q + 2, unit.r - 1);
    scene.set_hover_hex(Some(to)).expect("hover");
    scene.set_hover_badge(Some(ostia)).expect("badge");
    w.main_sends(&state(&json!({ "borders": false })), generation);
    w.frame();
    let hovered = |w: &Window| -> Vec<String> {
        let chips = w.scene().badges().chips().iter();
        let hovered = chips.filter(|c| c.input.hover_expanded);
        hovered.map(|c| c.city_id.clone()).collect()
    };
    assert_eq!(hovered(&w), [ostia.to_string()]);
    let kept = |w: &mut Window| {
        let list: Vec<_> = w.list();
        let mine = |b: &&MeshBatch| {
            let kinds = ["unit:", "selection", "highlight", "route"];
            kinds.iter().any(|k| b.label.starts_with(k))
        };
        let mine: Vec<_> = list.iter().filter(mine).cloned().collect();
        assert!(mine.iter().any(|b| b.label.starts_with("route")));
        let scene = w.scene();
        (
            mine,
            scene.selected_unit(),
            scene.hover_hex(),
            w.rig.focus_state(),
        )
    };
    let before = kept(&mut w);
    assert_eq!((before.1, before.2), (Some(2), Some(to)));

    let engine = Arc::clone(&w.engine);
    let poison = std::thread::spawn(move || {
        let _lock = engine.lock().expect("engine lock");
        panic!("the engine answers no more");
    });
    assert!(poison.join().is_err() && w.scene().last_player_move().is_err());
    for change in [json!({ "cityPanel": 1 }), json!({ "tradeRoutes": false })] {
        w.main_sends(&state(&change), generation);
        assert_eq!(w.frame(), FramePlan::Redraw, "{change}");
        assert!(kept(&mut w) == before, "{change}");
    }
    assert_eq!(
        hovered(&w),
        [ostia.to_string()],
        "the panel is closed again"
    );
    w.engine.clear_poison();
    w.handle.send(LoopCmd::SessionChanged { generation });
    w.frame();
    assert_eq!(w.drawn().0, ["territory:", "worker:"], "the next state");

    // A new terrain quality builds the scene again.
    let quality = *w.scene().quality();
    let detail = match quality.map_detail_quality {
        QualityTier::Low => QualityTier::High,
        _ => QualityTier::Low,
    };
    let rebuilt = test_scene_mut(&mut w.world).set_quality(quality.render_quality, detail);
    assert_eq!(rebuilt, Ok(true));
    assert_eq!(w.drawn().0, ["territory:", "worker:"], "a new quality");
}

/// A change during a march does not move the figure.
#[test]
fn a_change_during_a_march_keeps_the_glide() {
    let positions = |change: bool| {
        let mut w = Window::without_deserts();
        let generation = w.scene().generation();
        send(&w.engine, EngineCommand::SelectUnit { unit_id: 2 });
        w.handle.send(LoopCmd::SessionChanged { generation });
        w.frame();
        let from = w.scene().last_frame().expect("frame").units[1].hex;
        let at = |n: i32| u16::try_from(n).expect("on the map");
        let destination =
            civ_engine::domain::types::PositionDto::new(at(from.q + 2), at(from.r - 1));
        send(
            &w.engine,
            EngineCommand::MoveUnit {
                unit_id: 2,
                destination,
                attack_unit_id: None,
            },
        );
        w.handle.send(LoopCmd::SessionChanged { generation });
        w.frame();
        assert!(test_move_anim(&w.world).is_some(), "a glide");
        let to = w.scene().last_frame().expect("frame").units[1].hex;
        assert_eq!((to.q, to.r), (from.q + 2, from.r - 1), "two hexes");
        let mut seen = Vec::new();
        for i in 0..200 {
            if change && i == 3 {
                w.main_sends(&state(&json!({ "borders": false })), generation);
            }
            w.frame();
            let units = w.scene().units().expect("units");
            let tokens = units.tokens().map(|t| t.position()).collect::<Vec<_>>();
            seen.push(tokens);
            if test_move_anim(&w.world).is_none() {
                return seen;
            }
        }
        panic!("the glide never ends");
    };
    let plain = positions(false);
    assert!(plain.len() > 5);
    assert_eq!(positions(true), plain);
}

/// The build mode of the ghosts (`build_ghost.rs`) follows `main`; a refresh of
/// the game and a new terrain quality keep it and the switches.
#[test]
fn the_window_keeps_the_build_mode() {
    let mut w = Window::new();
    let generation = w.scene().generation();
    assert_eq!(*w.scene().build_view().mode(), BuildMode::Off {});
    let key = |key: &str| key.to_owned();
    for (sent, want) in [
        (json!({ "kind": "open" }), BuildMode::Open {}),
        (json!({ "kind": "city" }), BuildMode::City {}),
        (
            json!({ "kind": "improvement", "key": "droga" }),
            BuildMode::Improvement { key: key("droga") },
        ),
        (
            json!({ "kind": "wonder", "key": "piramidy" }),
            BuildMode::Wonder {
                key: key("piramidy"),
            },
        ),
    ] {
        let sent = state(&json!({ "buildMode": sent, "borders": false }));
        w.main_sends(&sent, generation);
        assert_eq!(w.frame(), FramePlan::Redraw, "{want:?}");
        w.main_sends(&sent, generation);
        assert_eq!(w.frame(), FramePlan::Present, "{want:?} again");
        assert_eq!(*w.scene().build_view().mode(), want);
        w.handle.send(LoopCmd::SessionChanged { generation });
        w.frame();
        assert_eq!(*w.scene().build_view().mode(), want, "the next state");
        let quality = *w.scene().quality();
        let detail = match quality.map_detail_quality {
            QualityTier::Low => QualityTier::High,
            _ => QualityTier::Low,
        };
        let rebuilt = test_scene_mut(&mut w.world).set_quality(quality.render_quality, detail);
        assert_eq!(rebuilt, Ok(true));
        assert_eq!(*w.scene().build_view().mode(), want, "a new quality");
        assert_eq!(w.drawn().0, LAYERS[1..], "a new quality");
    }
    let next = new_game(&w.engine);
    w.handle.send(LoopCmd::SessionChanged { generation: next });
    w.frame();
    assert_eq!(
        *w.scene().build_view().mode(),
        BuildMode::Off {},
        "a new game"
    );
}

/// CPU time of one change on the default 168x120 map, without the picture:
/// `cargo test --release --features gpu3d --lib map_ui_cost -- --ignored
/// --nocapture`.
#[test]
#[ignore = "measurement"]
fn map_ui_cost_168x120() {
    let mut w = Window::new();
    assert_eq!(w.scene().map_size(), (168, 120));
    let generation = w.scene().generation();
    for (name, change) in [
        ("borders", json!({ "borders": false })),
        ("trade routes", json!({ "tradeRoutes": false })),
        ("city panel", json!({ "cityPanel": ROME })),
        ("equal state", json!({})),
    ] {
        let mut times = Vec::new();
        for i in 0..42 {
            let on = if i % 2 == 0 {
                change.clone()
            } else {
                json!({})
            };
            let on = state(&on);
            w.main_sends(&on, generation);
            let cmd = w.rx.try_recv().expect("the state");
            let started = std::time::Instant::now();
            let (world, rig, state) = (&mut w.world, &mut w.rig, &mut w.state);
            handle_cmd(state, world, rig, &w.engine, cmd, |e| panic!("{e}"));
            times.push(started.elapsed().as_secs_f64() * 1e3);
        }
        times.sort_by(f64::total_cmp);
        eprintln!(
            "{name}: median {:.2} ms, max {:.2} ms",
            times[21], times[41]
        );
    }
}
