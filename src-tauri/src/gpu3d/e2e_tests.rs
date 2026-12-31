//! One pass through the 3D window loop, from a new game to the next turn
//! (topic `R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223`).
//!
//! The state changes only through the bridge commands the UI sends; every
//! accepted command that emits an event reaches the loop as
//! `LoopCmd::SessionChanged` through [`Gpu3dHandle::send`], like in
//! `engine_command` (`lib.rs`). [`Window::frame`] is one iteration of
//! `runtime::thread_main` with a fixed clock and an offscreen target.
//!
//! Not reachable without a native surface: `World::render` (its `Presenter`
//! owns a swap chain). The frame is drawn by the same renderer call from the
//! same scene; `test_draw_is_fresh` ties the draw list the window caches to
//! that scene. City badges are left out (`label_batches` needs `&mut` scene).

use std::collections::HashMap;
use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

use civ_engine::domain::playable::{
    default_city_states_count, default_civ_types_count, StartGameParams,
};
use civ_engine::domain::types::PositionDto;
use civ_renderer::gpu::{
    read_texture_rgba8, render_batches_persistent_target, wgpu, GpuContext, GpuError,
    GpuFrameCache, RgbaImage, SceneLights,
};
use civ_renderer::map_units::move_anim::Waypoint;
use civ_renderer::pick::hex::HexCoord;
use civ_view_model::RenderLayersDto;

use super::camera::CameraRig;
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::runtime::{
    route_cmd, test_draw_is_fresh, test_map_input, test_move_anim, test_reload, test_scene,
    test_world, tick_camera, tick_move, LoopStats, World,
};
use super::scene::{zoom_flags_at, SessionScene};
use super::surface::SurfacePhase;
use super::{Gpu3dHandle, SurfaceSlot};
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// Window size of the test (physical pixels, DPI 1).
const SIZE: (u32, u32) = (480, 300);
/// Frame time of the test clock (seconds), below the 0.1 s cap of the glide.
const DT: f64 = 0.05;

/// The UI side: sends a command and notifies the window like
/// `engine_command` does. Returns the session generation.
fn command(engine: &SharedEngine, handle: &Gpu3dHandle, command: EngineCommand) -> u64 {
    let name = format!("{command:?}");
    let dispatch = engine
        .lock()
        .expect("engine lock")
        .handle(BridgeRequest::new("gpu3d-e2e", command))
        .unwrap_or_else(|e| panic!("{name}: {e:?}"));
    let generation = dispatch.response.session_generation.expect("generation");
    if !dispatch.events.is_empty() {
        handle.send(LoopCmd::SessionChanged { generation });
    }
    generation
}

/// `CreateSession` of the wizard defaults with the map size `map_size`.
fn new_game(engine: &SharedEngine, handle: &Gpu3dHandle, map_size: &str) -> u64 {
    let params = StartGameParams {
        map_size: map_size.to_owned(),
        civ_types_count: default_civ_types_count(map_size, "kamien"),
        city_states_count: default_city_states_count(map_size),
        ..Default::default()
    };
    command(engine, handle, EngineCommand::CreateSession { params })
}

fn engine_turn(engine: &SharedEngine) -> u32 {
    let engine = engine.lock().expect("engine lock");
    engine.adapter().state().turn
}

/// Hex of the unit in the engine state.
fn engine_hex(engine: &SharedEngine, id: u64) -> HexCoord {
    let engine = engine.lock().expect("engine lock");
    let state = engine.adapter().state();
    let unit = state.units.iter().find(|u| u.id.get() == id);
    let p = unit.expect("unit in the engine").position;
    HexCoord::new(i32::from(p.x()), i32::from(p.y()))
}

fn hex(h: civ_view_model::HexCoord) -> HexCoord {
    HexCoord::new(h.q, h.r)
}

fn hex_distance(a: HexCoord, b: HexCoord) -> i32 {
    let (dq, dr) = (b.q - a.q, b.r - a.r);
    (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
}

/// Distance on the map plane.
fn ground_distance(a: Waypoint, b: Waypoint) -> f64 {
    (a.0 - b.0).hypot(a.2 - b.2)
}

/// The window without its surface.
struct Window {
    engine: SharedEngine,
    rx: Receiver<LoopCmd>,
    state: LoopState,
    rig: CameraRig,
    world: World,
    ctx: GpuContext,
    cache: GpuFrameCache,
    now: f64,
}

impl Window {
    /// One iteration of the loop; the image when the plan asked for a render.
    fn frame(&mut self) -> (FramePlan, Option<RgbaImage>) {
        self.now += DT;
        while let Ok(cmd) = self.rx.try_recv() {
            let input = match &cmd {
                LoopCmd::Input(input) => Some(input.clone()),
                _ => None,
            };
            route_cmd(&mut self.state, &mut self.rig, cmd, false);
            if let Some(input) = input {
                test_map_input(
                    &mut self.world,
                    &self.engine,
                    &self.rig,
                    &mut self.state,
                    &input,
                );
            }
        }
        tick_camera(&mut self.state, &mut self.rig, DT, true);
        tick_move(&mut self.state, &mut self.world, self.now, |e| {
            panic!("move glide: {e}")
        });
        let plan = self.state.plan();
        if let FramePlan::Reload { generation } = plan {
            test_reload(&mut self.world, &self.engine, generation, self.now).expect("reload");
            let scene = test_scene(&self.world);
            self.ctx.set_antialias(scene.quality().antialias());
            let (w, h) = scene.map_size();
            self.rig
                .set_map_focus(w, h, generation, scene.start_focus());
        }
        if !matches!(plan, FramePlan::Reload { .. } | FramePlan::Redraw) {
            return (plan, None);
        }
        let image = self.render();
        self.state.frame_ready();
        (plan, Some(image))
    }

    /// The next frame, which must show a state change.
    fn reload_frame(&mut self, what: &str) -> RgbaImage {
        let (plan, image) = self.frame();
        assert!(
            matches!(plan, FramePlan::Reload { .. }),
            "{what}: the window did not reload ({plan:?})"
        );
        image.unwrap_or_else(|| panic!("{what}: no image"))
    }

    /// The picture of the current state. Fails on a wgpu validation error, a
    /// stale draw list and an empty picture.
    fn render(&mut self) -> RgbaImage {
        assert!(
            test_draw_is_fresh(&self.world),
            "the cached draw list differs from the scene"
        );
        let mut cache = std::mem::take(&mut self.cache);
        let image = self.draw(&mut cache, None);
        self.cache = cache;
        // Pictures of the run for a look by eye (not checked).
        if let Some(dir) = std::env::var_os("CIV_GPU3D_E2E_DIR") {
            let name = format!("e2e-{:05.2}.png", self.now);
            let path = std::path::Path::new(&dir).join(name);
            image.save_png(&path).expect("png");
        }
        assert_picture(&image);
        image
    }

    /// The world part of `World::render` into an offscreen texture, without
    /// the objects whose label starts with `skip`.
    fn draw(&self, cache: &mut GpuFrameCache, skip: Option<&str>) -> RgbaImage {
        let (w, h) = self.state.size();
        let scene = test_scene(&self.world);
        let camera = self.rig.pick_camera().expect("camera bound to the map");
        let focus = self.rig.focus_state().expect("focus");
        let limits = self.rig.controller().expect("controller").dist_limits();
        let zoom = zoom_flags_at(focus.dist, limits.0, limits.1);
        let mut objects = scene.object_batches(&zoom).expect("objects");
        objects.extend(scene.city_alert_batches(&camera, w, h).expect("alerts"));
        objects.extend(scene.route_label_batches(&camera, w, h).expect("route"));
        if let Some(skip) = skip {
            objects.retain(|b| !b.label.starts_with(skip));
        }
        let (batches, clear) = scene.world_batches(&objects).expect("world");
        let effects = scene.frame_effects().expect("effects");
        let scope = self
            .ctx
            .device
            .push_error_scope(wgpu::ErrorFilter::Validation);
        let texture = render_batches_persistent_target(
            &self.ctx,
            w,
            h,
            &batches,
            &camera,
            &SceneLights::web_roblox(),
            clear,
            &effects,
            cache,
        )
        .expect("render");
        let image = read_texture_rgba8(&self.ctx, &texture, w, h).expect("readback");
        let error = pollster::block_on(scope.pop());
        assert!(error.is_none(), "wgpu validation error: {error:?}");
        image
    }

    /// `image`, the picture of the current state, shows the objects labelled
    /// `label…` at the world point `at`: the same frame seen by the same
    /// camera without them looks different there. Without such objects in the
    /// draw list both pictures are the same, so one clearly different pixel
    /// is enough (a city model partly covered by units is a few pixels).
    fn assert_drawn(&self, image: &RgbaImage, label: &str, at: Waypoint) {
        let without = self.draw(&mut GpuFrameCache::new(), Some(label));
        let at = self.pixel_of(at);
        let changed = changed_pixels(image, &without);
        let count = changed.iter().filter(|p| near(**p, at)).count();
        eprintln!("e2e: {label} covers {count} px of {}", changed.len());
        assert!(count > 0, "{label} is not drawn at its place");
    }

    /// The model standing for the unit (not only its plate) is in `image`:
    /// one model is shown per stack, so it can be of a companion of `id`.
    fn assert_unit_drawn(&self, image: &RgbaImage, id: u64) {
        let units = test_scene(&self.world).units().expect("units");
        let at = self.token(id);
        let on_hex = self.unit_hex(id);
        let shown = self
            .dto()
            .units
            .iter()
            .filter(|u| hex(u.hex) == on_hex)
            .map(|u| u.id.to_string())
            .find(|u| units.token(u).is_some_and(|t| t.visible()))
            .expect("a visible model of the stack");
        let token = units.token(&shown).expect("token");
        assert_eq!(token.position(), at, "the shown model is with the unit");
        self.assert_drawn(image, &format!("unit:{shown}#"), at);
    }

    /// The model and the hex outline of the player's city are in `image`.
    fn assert_city_drawn(&self, image: &RgbaImage) {
        let dto = self.dto();
        let me = dto.viewer.owner_id;
        let city = dto.cities.iter().find(|c| c.owner_id == me);
        let city = city.expect("a player city in the window frame");
        let id = civ_renderer::view::city_id_string(city.id);
        let at = self.placement(hex(city.hex));
        self.assert_drawn(image, &format!("city:{id}#"), at);
        self.assert_drawn(image, &format!("outline:{id}#"), at);
    }

    fn dto(&self) -> &RenderLayersDto {
        test_scene(&self.world).last_frame().expect("frame")
    }

    /// Hex of the unit in the frame the window shows.
    fn unit_hex(&self, id: u64) -> HexCoord {
        let unit = self.dto().units.iter().find(|u| u.id.get() == id);
        hex(unit.expect("unit in the window frame").hex)
    }

    /// World position of the unit model.
    fn token(&self, id: u64) -> Waypoint {
        let units = test_scene(&self.world).units().expect("units");
        units.token(&id.to_string()).expect("token").position()
    }

    /// World position of a unit model standing on `hex`.
    fn placement(&self, hex: HexCoord) -> Waypoint {
        let units = test_scene(&self.world).units().expect("units");
        units.token_placement(hex)
    }

    fn gliding(&self) -> bool {
        test_move_anim(&self.world).is_some()
    }

    /// Pixel of a world point (outside the window = panic).
    fn pixel_of(&self, p: Waypoint) -> (f64, f64) {
        let m = self.rig.view_proj().expect("view").map(f64::from);
        let row = |i: usize| m[i] * p.0 + m[i + 4] * p.1 + m[i + 8] * p.2 + m[i + 12];
        let (x, y) = (row(0) / row(3), row(1) / row(3));
        assert!(
            row(3) > 0.0 && x.abs() < 1.0 && y.abs() < 1.0,
            "{p:?} is outside the window ({x:.2}, {y:.2})"
        );
        let (w, h) = self.state.size();
        (
            (x + 1.0) * 0.5 * f64::from(w),
            (1.0 - y) * 0.5 * f64::from(h),
        )
    }

    /// Selects the player unit with the most movement left. Returns it with
    /// its hex, the farthest hex the window shows as reachable and the frame.
    fn select_unit(&mut self, handle: &Gpu3dHandle) -> (u64, HexCoord, HexCoord, RgbaImage) {
        let me = self.dto().viewer.owner_id;
        let unit = self
            .dto()
            .units
            .iter()
            .filter(|u| u.owner_id == me && u.ruch_left > 0.0)
            .max_by(|a, b| a.ruch_left.total_cmp(&b.ruch_left))
            .expect("a player unit that can move");
        let (id, from) = (unit.id.get(), hex(unit.hex));
        command(
            &self.engine,
            handle,
            EngineCommand::SelectUnit { unit_id: id },
        );
        let image = self.reload_frame("select");
        assert_eq!(test_scene(&self.world).selected_unit(), Some(id));
        assert!(!self.gliding(), "a selection starts no glide");
        let overlays = &self.dto().overlays;
        let ring = overlays.selection.as_ref().expect("selection ring");
        assert_eq!(hex(ring.hex), from, "the ring is on the unit");
        let to = overlays
            .reachable
            .iter()
            .copied()
            .map(hex)
            .max_by_key(|h| hex_distance(from, *h))
            .expect("reachable hexes");
        assert_ne!(to, from, "the unit has somewhere to go");
        (id, from, to, image)
    }

    fn order_move(&self, handle: &Gpu3dHandle, id: u64, to: HexCoord) {
        let axis = |v: i32| u16::try_from(v).expect("hex on the map");
        command(
            &self.engine,
            handle,
            EngineCommand::MoveUnit {
                unit_id: id,
                destination: PositionDto::new(axis(to.q), axis(to.r)),
                attack_unit_id: None,
            },
        );
        assert_eq!(engine_hex(&self.engine, id), to, "the engine moved it");
    }
}

/// Not a blank and not a nearly uniform picture.
fn assert_picture(image: &RgbaImage) {
    let mut colours: HashMap<&[u8], usize> = HashMap::new();
    for px in image.data.as_chunks::<4>().0 {
        *colours.entry(px).or_default() += 1;
    }
    let pixels = image.data.len() / 4;
    let most = colours.values().copied().max().unwrap_or(0);
    assert!(
        colours.len() > 200 && most * 10 < pixels * 9,
        "blank frame: {} colours, {most} of {pixels} px alike",
        colours.len()
    );
}

/// Pixels closer than a quarter of the window height.
fn near(p: (f64, f64), q: (f64, f64)) -> bool {
    (p.0 - q.0).hypot(p.1 - q.1) < f64::from(SIZE.1) * 0.25
}

/// Pixels that differ clearly between two frames.
fn changed_pixels(a: &RgbaImage, b: &RgbaImage) -> Vec<(f64, f64)> {
    assert_eq!((a.width, a.height), (b.width, b.height));
    let differs = |(p, q): (&[u8; 4], &[u8; 4])| p.iter().zip(q).any(|(x, y)| x.abs_diff(*y) > 24);
    a.data
        .as_chunks::<4>()
        .0
        .iter()
        .zip(b.data.as_chunks::<4>().0.iter())
        .enumerate()
        .filter(|(_, pair)| differs(*pair))
        .map(|(i, _)| {
            let i = u32::try_from(i).expect("pixel index");
            (f64::from(i % a.width), f64::from(i / a.width))
        })
        .collect()
}

/// One line on the real stderr. libtest captures `eprintln!` of a passing
/// test, so the adapter name and the skip reason would not reach the log
/// (same as `report` in renderer tests/gpu_probe.rs).
fn report(line: &str) {
    use std::io::Write as _;
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write e2e report to stderr");
}

#[test]
fn new_game_move_end_turn_frames() {
    // No adapter (GpuError::NoAdapter only): SKIPPED, the test passes, unless
    // REQUIRE_GPU=1, which makes it a failure (CI sets it). Other GPU errors
    // are failures in any case, like in the renderer tests.
    let ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(GpuError::NoAdapter(err)) if std::env::var("REQUIRE_GPU").as_deref() != Ok("1") => {
            report(&format!(
                "SKIPPED [new_game_move_end_turn_frames]: no GPU adapter ({err})"
            ));
            return;
        }
        Err(err) => panic!(
            "GPU adapter required, {err:?}: install Mesa lavapipe (mesa-vulkan-drivers) or unset REQUIRE_GPU"
        ),
    };
    report(&format!("e2e: {}", ctx.describe()));
    let engine: SharedEngine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
    let (tx, rx) = mpsc::channel();
    let handle = Gpu3dHandle {
        tx: Mutex::new(tx),
        join: Mutex::new(None),
        stats: Arc::new(Mutex::new(LoopStats::default())),
        surface: Mutex::new(SurfaceSlot {
            phase: SurfacePhase::default(),
            start: None,
        }),
    };

    // The window already shows a game; the player starts a new one.
    let old = new_game(&engine, &handle, "Malenki");
    let mut win = Window {
        world: test_world(SessionScene::load(Arc::clone(&engine), old).expect("old game")),
        engine: Arc::clone(&engine),
        rx,
        state: LoopState::new(SIZE.0, SIZE.1),
        rig: CameraRig::new(SIZE.0, SIZE.1),
        ctx,
        cache: GpuFrameCache::new(),
        now: 0.0,
    };
    win.reload_frame("old game");
    let old_size = test_scene(&win.world).map_size();

    // 1. New game.
    let generation = new_game(&engine, &handle, "Standardowy");
    assert_ne!(generation, old);
    let new_image = win.reload_frame("new game");
    assert_eq!(test_scene(&win.world).generation(), generation);
    assert_ne!(test_scene(&win.world).map_size(), old_size, "the old map");
    let me = win.dto().viewer.owner_id;
    assert!(win.dto().units.iter().all(|u| u.owner_id != me));
    command(
        &engine,
        &handle,
        EngineCommand::FoundFirstCity { position: None },
    );
    let city_image = win.reload_frame("first city");
    assert!(
        city_image != new_image,
        "the picture did not change after the first city"
    );
    win.assert_city_drawn(&city_image);
    let turn = engine_turn(&engine);
    assert_eq!(win.dto().turn, turn);

    // 2. Selection: the unit still stands on its start hex.
    let (id, from, to, selected) = win.select_unit(&handle);
    let (start, dest) = (win.placement(from), win.placement(to));
    assert_eq!(win.unit_hex(id), from);
    assert_eq!(win.token(id), start, "before the move");
    win.assert_unit_drawn(&selected, id);
    let (a, b) = (win.pixel_of(start), win.pixel_of(dest));
    let marked = changed_pixels(&city_image, &selected);
    let marked = marked.iter().filter(|p| near(**p, a)).count();
    assert!(marked > 20, "the selection is not drawn ({marked} px)");
    assert_eq!(win.frame().0, FramePlan::Present, "idle before the move");

    // 3. Move: from the start hex, between the hexes, to the destination.
    win.order_move(&handle, id, to);
    let first = win.reload_frame("move");
    assert_eq!(win.unit_hex(id), to);
    assert!(win.gliding(), "the move is animated");
    assert_eq!(win.token(id), start, "the glide starts on the start hex");
    let mut between = Vec::new();
    let mut left = ground_distance(start, dest);
    let last = loop {
        let (plan, image) = win.frame();
        assert_eq!(plan, FramePlan::Redraw, "a glide frame must be drawn");
        let image = image.expect("glide image");
        if !win.gliding() {
            break image;
        }
        let token = win.token(id);
        let now_left = ground_distance(token, dest);
        assert!(now_left <= left, "the unit moves away from the destination");
        left = now_left;
        if ground_distance(token, start) > 1e-6 && now_left > 1e-6 {
            win.assert_unit_drawn(&image, id);
            between.push(image);
        }
        assert!(win.now < 5.0, "the glide never ends");
    };
    assert_eq!(win.token(id), dest, "the glide ends on the destination");
    assert_eq!(win.token(id), win.placement(engine_hex(&engine, id)));
    assert!(!between.is_empty(), "no frame between the hexes");
    win.assert_unit_drawn(&last, id);
    // Only the unit moved: the picture changes around both ends of the way
    // and nowhere far from it.
    let changed = changed_pixels(&first, &last);
    eprintln!(
        "e2e: unit {id} {from:?} -> {to:?}, {marked} px marked, {} frames between, {} px changed",
        between.len(),
        changed.len()
    );
    assert!(changed.iter().filter(|p| near(**p, a)).count() > 20);
    assert!(changed.iter().filter(|p| near(**p, b)).count() > 20);
    let far = changed.iter().filter(|p| !near(**p, a) && !near(**p, b));
    assert_eq!(far.count(), 0, "the glide changed the map far from the way");
    for image in &between {
        assert!(!changed_pixels(&first, image).is_empty(), "stuck at start");
        assert!(
            !changed_pixels(image, &last).is_empty(),
            "jumped to the end"
        );
    }
    assert_eq!(win.frame().0, FramePlan::Present, "idle after the glide");

    // 4. End of turn after the glide.
    command(&engine, &handle, EngineCommand::AdvanceTurn);
    let next = win.reload_frame("end of turn");
    assert_eq!(engine_turn(&engine), turn + 1);
    assert_eq!(win.dto().turn, turn + 1, "the window shows the new turn");
    assert!(!win.gliding());
    assert_eq!(win.unit_hex(id), engine_hex(&engine, id));
    win.assert_unit_drawn(&next, id);
    win.assert_city_drawn(&next);

    // 5. End of turn while the unit still glides: nothing hangs.
    let (id, _, to, _) = win.select_unit(&handle);
    win.order_move(&handle, id, to);
    win.reload_frame("second move");
    win.frame();
    assert!(win.gliding(), "in the middle of the second move");
    assert_ne!(win.token(id), win.placement(to));
    command(&engine, &handle, EngineCommand::AdvanceTurn);
    let next = win.reload_frame("end of turn during the glide");
    assert_eq!(engine_turn(&engine), turn + 2);
    assert_eq!(win.dto().turn, turn + 2, "the window shows the new turn");
    win.assert_unit_drawn(&next, id);
    win.assert_city_drawn(&next);
    for _ in 0..5 {
        assert!(!win.gliding(), "a glide survived the end of the turn");
        assert_eq!(win.unit_hex(id), engine_hex(&engine, id));
        assert_eq!(win.token(id), win.placement(engine_hex(&engine, id)));
        assert_eq!(win.frame().0, FramePlan::Present, "idle after the turn");
    }
}
