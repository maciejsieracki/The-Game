//! The graphics card goes away while the 3D window runs
//! (R-CLAUDE-R3D-D2-AWARIA-GPU-20261225): driver reset, sleep, out of memory.
//!
//! Web (@07d2fbd72): three.js marks its context lost, skips every `render`
//! until the browser restores it, uploads its data again and the game goes on;
//! only the meshes without a CPU copy are rebuilt (`main.ts:15995-16010`).
//! Here the render thread does the same with a new device ([`recover`]):
//! everything the player sees is kept on the CPU (scene, selection, camera,
//! battle), so only the GPU side is made again. No engine command is sent.
//!
//! The browser decides when to give up; the port has no such judge, so the
//! attempts are counted ([`Attempts`]). When they are used up the thread ends
//! with the reason and the game goes on in 2D for this session.

use std::any::Any;
use std::collections::VecDeque;
use std::sync::mpsc::{Receiver, RecvTimeoutError};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};

use civ_renderer::gpu::{wgpu, GpuContext};

use super::pacing::{LoopCmd, LoopState};
use super::runtime::World;
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

/// Pause before each attempt to open the GPU again. A driver reset takes a
/// few seconds; together the attempts wait less than 8 s.
const PAUSES: [Duration; 6] = [
    Duration::ZERO,
    Duration::from_millis(250),
    Duration::from_millis(500),
    Duration::from_secs(1),
    Duration::from_secs(2),
    Duration::from_secs(4),
];

/// A GPU that worked this long gets all attempts again. A shorter life counts
/// as the same failure, so a card that breaks at every frame ends in 2D.
const STABLE: Duration = Duration::from_secs(60);

/// Attempts left to open the GPU again.
#[derive(Debug, Default)]
pub struct Attempts {
    used: usize,
    /// When the last attempt succeeded.
    opened: Option<Instant>,
}

impl Attempts {
    /// A failure at `now`: a GPU that worked long enough starts a new count.
    fn failed(&mut self, now: Instant) {
        let opened = self.opened.take();
        if opened.is_some_and(|at| now.duration_since(at) >= STABLE) {
            self.used = 0;
        }
    }

    /// The pause before the next attempt; `None` = no attempt left.
    fn next(&mut self) -> Option<Duration> {
        let pause = PAUSES.get(self.used).copied();
        self.used += usize::from(pause.is_some());
        pause
    }

    /// The first GPU, or a new one, works since `now`.
    pub fn opened(&mut self, now: Instant) {
        self.opened = Some(now);
    }
}

/// Knows that one device is gone. Without it wgpu panics on every error that
/// is not a lost device (out of memory) and says nothing about a lost one.
#[derive(Debug, Clone, Default)]
pub struct DeviceWatch(Arc<Mutex<Option<String>>>);

impl DeviceWatch {
    /// Listens to `device`.
    #[must_use]
    pub fn new(device: &wgpu::Device) -> Self {
        let watch = Self::default();
        let lost = watch.clone();
        device.set_device_lost_callback(move |reason, message| {
            // The cause of every other error, also when it is told later.
            *lost.slot() = Some(one_line(&format!("device lost ({reason:?}) {message}")));
        });
        let error = watch.clone();
        device.on_uncaptured_error(Arc::new(move |e: wgpu::Error| {
            error.slot().get_or_insert(one_line(&e.to_string()));
        }));
        watch
    }

    fn slot(&self) -> MutexGuard<'_, Option<String>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Why `device` cannot be used any more; `None` = it works. The poll lets
    /// wgpu report a loss that no other call has reported yet.
    #[must_use]
    pub fn lost(&self, device: &wgpu::Device) -> Option<String> {
        let _ = device.poll(wgpu::PollType::Poll);
        self.slot().clone()
    }

    /// The check after each frame: why the loop needs a new GPU, because of
    /// `device` or of its `surface` (`Presenter::lost`).
    #[must_use]
    pub fn failure(&self, device: &wgpu::Device, surface: Option<&str>) -> Option<String> {
        self.lost(device).or_else(|| surface.map(str::to_owned))
    }
}

/// wgpu writes an error as a tree of lines; the log gets one line.
fn one_line(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The device, what it draws to and the watch of the device.
pub struct Gpu<P> {
    // The order matters: the output (swap chain) is freed before the device.
    pub out: P,
    pub ctx: GpuContext,
    pub watch: DeviceWatch,
}

/// The clocks of the loop: its start and its last frame.
#[derive(Debug, Clone, Copy)]
pub struct Clock {
    pub started: Instant,
    pub last_tick: Instant,
}

impl Clock {
    #[must_use]
    pub fn new(now: Instant) -> Self {
        Self {
            started: now,
            last_tick: now,
        }
    }

    /// The time `gap` did not happen: battle and glide go on where they were.
    fn skip(&mut self, gap: Duration) {
        self.started += gap;
        self.last_tick += gap;
    }
}

/// How the attempts ended.
pub enum Recovered<P> {
    /// The window draws again.
    Ready(Box<Gpu<P>>),
    /// The game was closed meanwhile.
    Closed,
    /// No attempt left: the reason.
    GaveUp(String),
}

/// Opens the GPU again after the failure `why` and gives it to `world`. The
/// caller has dropped the old one. Commands that come meanwhile wait in
/// `backlog`; the battle, the glide and the engine stand still. `open` makes a
/// new device with its output.
pub(super) fn recover<P>(
    why: &str,
    (world, state, clock): (&mut World, &mut LoopState, &mut Clock),
    attempts: &mut Attempts,
    (rx, backlog): (&Receiver<LoopCmd>, &mut VecDeque<LoopCmd>),
    mut open: impl FnMut((u32, u32)) -> Result<Gpu<P>, String>,
) -> Recovered<P> {
    let since = Instant::now();
    attempts.failed(since);
    world.drop_gpu();
    let mut last = why.to_owned();
    let mut tried = 0;
    while let Some(pause) = attempts.next() {
        if !wait(pause, rx, backlog) {
            return Recovered::Closed;
        }
        tried += 1;
        let size = latest_size(state.size(), backlog);
        match open(size) {
            Ok(mut gpu) => {
                world.sync_antialias(&mut gpu.ctx);
                state.camera_changed();
                let now = Instant::now();
                let gap = now.duration_since(since);
                clock.skip(gap);
                attempts.opened(now);
                super::runtime::log_line(&format!(
                    "3D view back after {} ms, attempt {tried}: {why}",
                    gap.as_millis()
                ));
                return Recovered::Ready(Box::new(gpu));
            }
            Err(e) => last = e,
        }
    }
    Recovered::GaveUp(format!("{why}; {tried} attempts failed: {last}"))
}

/// Waits for `pause`, keeping the commands; `false` = the game is closed.
fn wait(pause: Duration, rx: &Receiver<LoopCmd>, backlog: &mut VecDeque<LoopCmd>) -> bool {
    let until = Instant::now() + pause;
    loop {
        match rx.recv_timeout(until.saturating_duration_since(Instant::now())) {
            Ok(LoopCmd::Shutdown) | Err(RecvTimeoutError::Disconnected) => return false,
            Ok(cmd) => backlog.push_back(cmd),
            Err(RecvTimeoutError::Timeout) => return true,
        }
    }
}

/// The window size after the waiting commands.
fn latest_size(size: (u32, u32), backlog: &VecDeque<LoopCmd>) -> (u32, u32) {
    let resized = backlog.iter().rev().find_map(|cmd| match cmd {
        LoopCmd::Resize { width, height } => Some((*width, *height)),
        _ => None,
    });
    resized.unwrap_or(size)
}

/// Closes the siege battle nobody runs after the thread has failed, like
/// `SiegeLead::give_up`: it is aborted, a finished one gets its result.
/// Returns the session that has changed.
pub(super) fn end_siege(engine: &Mutex<EngineBridge<CivEngineAdapter>>) -> Option<u64> {
    let mut engine = engine.lock().ok()?;
    [
        EngineCommand::AbortSiegeBattle,
        EngineCommand::FinishSiegeBattle,
    ]
    .into_iter()
    .find_map(|command| {
        let request = BridgeRequest::new("gpu3d-failure", command);
        engine.handle(request).ok()?.response.session_generation
    })
}

/// The message of a panic.
#[must_use]
pub fn panic_text(panic: &(dyn Any + Send)) -> String {
    let text = panic
        .downcast_ref::<String>()
        .map(String::as_str)
        .or_else(|| panic.downcast_ref::<&str>().copied());
    format!("render thread panicked: {}", text.unwrap_or("unknown"))
}

#[cfg(test)]
mod tests {
    use std::sync::mpsc;

    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::{
        PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState,
        PlayableUnit, PlayableUnitKind, StartGameParams,
    };
    use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
    use civ_renderer::core::map_style::QualityTier;
    use civ_renderer::gpu::{GpuError, RgbaImage};

    use super::super::camera::{CameraRig, WindowInput};
    use super::super::pacing::FramePlan;
    use super::super::present::{test_displayed, test_window, WindowFrame, TEST_WINDOW_USAGES};
    use super::super::runtime::{
        handle_cmd, test_battle, test_reload_world, test_render_window, test_scene, test_scene_mut,
        test_siege, test_world, tick_frame, LastEvents,
    };
    use super::super::scene::SessionScene;
    use super::super::siege_end::{SiegeEndDesk, ToMain};
    use super::super::siege_lead::SiegeInbox;
    use super::super::state_event::MainEvent;
    use super::*;
    use crate::handle_request;

    type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

    const SIZE: (u32, u32) = (320, 200);
    const HUMAN: u64 = 1;
    const ENEMY: u64 = 101;
    const CITY: u64 = 900;
    const ANCHOR: u64 = 7001;
    /// Not a format of the frame: the blit pipeline is made again too.
    const FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Bgra8UnormSrgb;

    /// What stands for the swap chain.
    struct Output {
        frame: WindowFrame,
        window: wgpu::Texture,
    }

    /// `None` = no adapter (test skipped); with `REQUIRE_GPU=1` a failure.
    fn open_headless(size: (u32, u32)) -> Option<Gpu<Output>> {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(GpuError::NoAdapter(e)) if std::env::var("REQUIRE_GPU").as_deref() != Ok("1") => {
                eprintln!("SKIPPED [gpu3d recovery]: no GPU adapter ({e})");
                return None;
            }
            Err(e) => panic!("GPU adapter required: {e:?}"),
        };
        let watch = DeviceWatch::new(&ctx.device);
        let out = Output {
            frame: WindowFrame::new(&ctx.device, FORMAT, TEST_WINDOW_USAGES),
            window: test_window(&ctx, FORMAT, size),
        };
        Some(Gpu { out, ctx, watch })
    }

    /// The player besieges a city of 101; unit [`ANCHOR`] is selected.
    fn besieged() -> PlayableGame {
        let params = StartGameParams::default();
        let game = PlayableGame::new_with_fixture_map(params).expect("start");
        let mut st: PlayableState = game.state().clone();
        st.units.clear();
        st.economy.units.clear();
        st.players.push(PlayablePlayer {
            id: PlayerId::new(ENEMY),
            name: "rival".into(),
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
            name: "Fort".into(),
            position: PositionDto::new(4, 3),
            is_capital: true,
            population: 3,
            culture: 0,
        });
        st.stores
            .buildings_by_city
            .insert(CITY, vec!["palisada".to_owned()]);
        st.oblegane.insert(CityId::new(CITY));
        let units = [
            (ANCHOR, HUMAN, 5, "Wojownik"),
            (7002, HUMAN, 5, "Wojownik"),
            (7003, HUMAN, 5, "Katapulta"),
            (8001, ENEMY, 4, "Wojownik"),
            (8002, ENEMY, 4, "Wojownik"),
        ];
        for (id, owner, q, kind) in units {
            st.units.push(PlayableUnit {
                id: UnitId::new(id),
                owner_id: PlayerId::new(owner),
                kind: PlayableUnitKind::Warrior,
                position: PositionDto::new(q, 3),
                movement: 1u8.into(),
                movement_max: 1u8.into(),
                selected: false,
            });
            let unit = PlayableReplaceUnit {
                type_id: Some(kind.to_owned()),
                ..PlayableReplaceUnit::default()
            };
            st.economy.units.insert(id, unit);
        }
        st.selected_unit_id = Some(ANCHOR);
        PlayableGame::from_state(st)
    }

    /// The window loop without a surface.
    struct Loop {
        engine: SharedEngine,
        inbox: SiegeInbox,
        world: World,
        rig: CameraRig,
        state: LoopState,
        now: f64,
        gpu: Option<Gpu<Output>>,
        attempts: Attempts,
        clock: Clock,
    }

    impl Loop {
        fn new() -> Option<Self> {
            let gpu = open_headless(SIZE)?;
            let mut bridge = EngineBridge::new(CivEngineAdapter::default());
            let params = StartGameParams::default();
            let new = BridgeRequest::new("new", EngineCommand::CreateSession { params });
            let created = bridge.handle(new).expect("new game").response;
            let generation = created.session_generation.expect("generation");
            *bridge.adapter_mut() = CivEngineAdapter::from_game(besieged());
            let engine = Arc::new(Mutex::new(bridge));
            let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
            let detail = scene.quality().map_detail_quality;
            // The quality with MSAA: a new device starts without it.
            scene.set_quality(QualityTier::High, detail).expect("tier");
            assert!(scene.quality().antialias());
            let mut rig = CameraRig::new(SIZE.0, SIZE.1);
            let (w, h) = scene.map_size();
            rig.set_map(w, h, generation);
            let mut world = test_world(scene);
            let inbox = SiegeInbox::default();
            test_siege(&mut world, &engine, &inbox, &SiegeEndDesk::default());
            let mut gpu = gpu;
            world.sync_antialias(&mut gpu.ctx);
            Some(Self {
                engine,
                inbox,
                world,
                rig,
                state: LoopState::new(SIZE.0, SIZE.1),
                now: 0.0,
                gpu: Some(gpu),
                attempts: Attempts::default(),
                clock: Clock::new(Instant::now()),
            })
        }

        fn input(&mut self, input: WindowInput) {
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            let cmd = LoopCmd::Input(input);
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }

        fn frame(&mut self, ms: f64) {
            self.now += ms / 1000.0;
            let times = (ms / 1000.0, self.now);
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            tick_frame(state, world, rig, times, true, &mut |e| panic!("{e}"));
            if let FramePlan::Reload { generation } = self.state.plan() {
                let (world, rig) = (&mut self.world, &mut self.rig);
                test_reload_world(world, rig, &self.engine, generation, self.now);
            }
        }

        /// Draws and presents like the loop.
        fn draw(&mut self) {
            let gpu = self.gpu.as_mut().expect("GPU");
            let target = (SIZE, &mut gpu.out.frame);
            let _ = test_render_window(&mut self.world, &gpu.ctx, target, &self.rig);
            gpu.out.frame.draw(&gpu.ctx, &gpu.out.window);
        }

        fn picture(&mut self) -> RgbaImage {
            self.draw();
            let gpu = self.gpu.as_ref().expect("GPU");
            assert_eq!(gpu.watch.failure(&gpu.ctx.device, None), None);
            test_displayed(&gpu.ctx, &gpu.out.window)
        }

        /// Destroys the real device in the middle of the game. Drawing on it
        /// neither panics nor passes unnoticed.
        fn lose(&mut self) -> String {
            let gpu = self.gpu.as_ref().expect("GPU");
            gpu.ctx.device.destroy();
            self.draw();
            let gpu = self.gpu.as_ref().expect("GPU");
            let why = gpu.watch.failure(&gpu.ctx.device, None);
            let why = why.expect("loss noticed");
            assert_eq!(why, "device lost (Destroyed)");
            let both = gpu.watch.failure(&gpu.ctx.device, Some("surface lost"));
            assert_eq!(both.as_ref(), Some(&why), "the device is the cause");
            why
        }

        fn recover(&mut self, why: &str) {
            drop(self.gpu.take());
            let (_tx, rx) = mpsc::channel();
            let mut failures = 1;
            let recovered = recover(
                why,
                (&mut self.world, &mut self.state, &mut self.clock),
                &mut self.attempts,
                (&rx, &mut VecDeque::new()),
                |size| {
                    // The driver is not back at once.
                    if failures > 0 {
                        failures -= 1;
                        return Err("no adapter".to_owned());
                    }
                    open_headless(size).ok_or_else(|| "no adapter".to_owned())
                },
            );
            let Recovered::Ready(gpu) = recovered else {
                panic!("not recovered");
            };
            self.gpu = Some(*gpu);
        }

        fn game(&self) -> PlayableState {
            let engine = self.engine.lock().expect("engine");
            engine.adapter().state().clone()
        }

        fn answers(&self) -> usize {
            self.inbox.seen.lock().expect("seen").len()
        }

        fn start_battle(&mut self) {
            let storm = EngineCommand::StartSiegeStorm {
                city_id: CITY,
                unit_id: ANCHOR,
            };
            let inbox = &self.inbox;
            let request = BridgeRequest::new("ui", storm);
            handle_request(&self.engine, request, |skip, answer| {
                inbox.accept(skip, answer);
            })
            .expect("storm");
        }
    }

    fn assert_a_picture(image: &RgbaImage) {
        let first = &image.data[..4];
        let other = image
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .filter(|p| *p != first)
            .count();
        assert!(other > 1000, "an empty picture proves nothing");
    }

    #[test]
    fn map_comes_back_on_a_new_device() {
        let Some(mut w) = Loop::new() else { return };
        let unit = test_scene(&w.world).selected_unit();
        assert!(unit.is_some());
        // Not the start view.
        w.input(WindowInput::KeyDown { key: "d".into() });
        w.frame(200.0);
        w.input(WindowInput::KeyUp { key: "d".into() });
        w.input(WindowInput::MouseMove { x: 170.0, y: 95.0 });
        let before = w.picture();
        assert_a_picture(&before);
        let kept = |w: &Loop| {
            let scene = test_scene(&w.world);
            let camera = w.rig.focus_state().expect("camera");
            (scene.selected_unit(), scene.hover_hex(), camera, w.game())
        };
        let state = kept(&w);
        let samples = w.gpu.as_ref().expect("GPU").ctx.msaa_samples;

        for _ in 0..2 {
            let why = w.lose();
            w.recover(&why);
            assert_eq!(w.state.plan(), FramePlan::Redraw);
            assert!(kept(&w) == state, "camera, selection, hover or game");
            assert_eq!(w.gpu.as_ref().expect("GPU").ctx.msaa_samples, samples);
            assert!(w.picture() == before, "the picture differs");
        }
        // The map still takes orders.
        test_scene_mut(&mut w.world).refresh().expect("refresh");
    }

    #[test]
    fn battle_comes_back_on_a_new_device_where_it_was() {
        let Some(mut w) = Loop::new() else { return };
        w.start_battle();
        for _ in 0..60 {
            w.frame(33.0);
        }
        let kept = |w: &mut Loop| {
            let a = test_battle(&mut w.world).active().expect("battle");
            let scene = &a.scene;
            let units = scene.atk.iter().chain(&scene.def);
            let units: Vec<_> = units.map(|u| (u.col, u.row, u.removed)).collect();
            let clock = (a.engine_now, a.clock.v_now(), a.clock.v_last_wall());
            (units, clock, a.playback.queued(), w.game(), w.answers())
        };
        let state = kept(&mut w);
        assert!(state.1 .0.expect("run by the engine") > 0.0);
        let before = w.picture();
        assert_a_picture(&before);

        let frame_clock = w.clock;
        let why = w.lose();
        let lost_at = Instant::now();
        w.recover(&why);
        let gap = lost_at.elapsed();
        assert!(kept(&mut w) == state, "the battle moved or a command");
        assert!(w.picture() == before, "the picture differs");
        // The next frame counts none of the time without a card.
        let skipped = w.clock.last_tick - frame_clock.last_tick;
        assert!(skipped >= Duration::from_millis(250) && skipped <= gap);
        assert_eq!(w.clock.started - frame_clock.started, skipped);
        w.frame(16.0);
        let now = kept(&mut w).1 .0.expect("run by the engine");
        let step = now - state.1 .0.expect("run by the engine");
        assert!(step > 0.0 && step <= 200.0, "one frame, not {step} ms");
    }

    #[test]
    fn errors_of_the_device_do_not_panic_and_end_it() {
        let Some(gpu) = open_headless(SIZE) else {
            return;
        };
        assert_eq!(gpu.watch.lost(&gpu.ctx.device), None);
        let surface = gpu.watch.failure(&gpu.ctx.device, Some("surface lost"));
        assert_eq!(surface.as_deref(), Some("surface lost"));
        let side = gpu.ctx.device.limits().max_texture_dimension_2d + 1;
        drop(test_window(&gpu.ctx, FORMAT, (side, 1)));
        let why = gpu.watch.lost(&gpu.ctx.device).expect("noticed");
        assert!(!why.contains('\n'), "{why}");
        drop(test_window(&gpu.ctx, FORMAT, (1, side)));
        let first = gpu.watch.lost(&gpu.ctx.device);
        assert_eq!(first, Some(why), "the first reason is kept");
    }

    /// A loop without a picture for the tests of the attempts.
    fn bare() -> (World, LoopState, Clock) {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let params = StartGameParams::default();
        let new = BridgeRequest::new("new", EngineCommand::CreateSession { params });
        let created = bridge.handle(new).expect("new game").response;
        *bridge.adapter_mut() = CivEngineAdapter::from_game(besieged());
        let engine = Arc::new(Mutex::new(bridge));
        let generation = created.session_generation.expect("generation");
        let scene = SessionScene::load(engine, generation).expect("load");
        let clock = Clock::new(Instant::now());
        (test_world(scene), LoopState::new(SIZE.0, SIZE.1), clock)
    }

    #[test]
    fn attempts_end_also_when_the_new_device_dies_at_once() {
        let mut now = Instant::now();
        let mut attempts = Attempts::default();
        let mut opened = 0;
        loop {
            attempts.failed(now);
            let Some(pause) = attempts.next() else { break };
            opened += 1;
            assert!(opened <= PAUSES.len(), "a loop without end");
            now += pause;
            attempts.opened(now);
            now += Duration::from_secs(1);
        }
        assert_eq!(opened, PAUSES.len());
        assert!(PAUSES.iter().sum::<Duration>() < Duration::from_secs(8));
        // A card that worked for a minute gets all attempts again.
        attempts.opened(now);
        attempts.failed(now + STABLE);
        assert_eq!(attempts.next(), Some(PAUSES[0]));
    }

    #[test]
    fn a_card_that_stays_away_ends_the_attempts() {
        let (mut world, mut state, mut clock) = bare();
        let (_tx, rx) = mpsc::channel();
        let mut tried = 0;
        let since = Instant::now();
        let recovered = recover::<()>(
            "device lost",
            (&mut world, &mut state, &mut clock),
            &mut Attempts::default(),
            (&rx, &mut VecDeque::new()),
            |_| {
                tried += 1;
                Err("no adapter".to_owned())
            },
        );
        let Recovered::GaveUp(why) = recovered else {
            panic!("no end");
        };
        assert_eq!(why, "device lost; 6 attempts failed: no adapter");
        assert_eq!(tried, PAUSES.len());
        assert!(since.elapsed() < Duration::from_secs(20));
    }

    #[test]
    fn commands_wait_and_closing_the_game_ends_the_attempts() {
        let (mut world, mut state, mut clock) = bare();
        let (tx, rx) = mpsc::channel();
        let resize = LoopCmd::Resize {
            width: 640,
            height: 360,
        };
        let key = LoopCmd::Input(WindowInput::KeyDown { key: "d".into() });
        tx.send(resize.clone()).expect("send");
        tx.send(key.clone()).expect("send");
        let mut backlog = VecDeque::new();
        let mut sizes = Vec::new();
        let recovered = recover::<()>(
            "device lost",
            (&mut world, &mut state, &mut clock),
            &mut Attempts::default(),
            (&rx, &mut backlog),
            |size| {
                sizes.push(size);
                if sizes.len() == 2 {
                    tx.send(LoopCmd::Shutdown).expect("send");
                }
                Err("no adapter".to_owned())
            },
        );
        assert!(matches!(recovered, Recovered::Closed));
        assert_eq!(sizes, [(640, 360); 2], "the last size, no attempt more");
        assert_eq!(backlog, [resize, key]);
    }

    /// The thread is gone in the middle of a battle: nobody would end it.
    #[test]
    fn a_failure_closes_the_battle_and_tells_main() {
        let Some(mut w) = Loop::new() else { return };
        let before = w.game();
        w.start_battle();
        for _ in 0..10 {
            w.frame(33.0);
        }
        let sent = Mutex::new(Vec::new());
        let to_main = |event| {
            sent.lock().expect("sent").push(event);
            true
        };
        let last = LastEvents::of_loop(&mut w.world, &w.engine, &to_main);
        assert_eq!(last.give_up("no card".into()), Err("no card".to_owned()));
        assert!(!test_battle(&mut w.world).is_open());
        assert_eq!(end_siege(&w.engine), None, "the engine keeps the battle");
        assert!(w.game() == before, "an aborted battle changes nothing");
        let sent = sent.into_inner().expect("sent");
        let changed = |e: &MainEvent| matches!(e, MainEvent::State(_));
        assert_eq!(sent.iter().filter(|e| changed(e)).count(), 1);
        assert!(sent.contains(&MainEvent::BattlePanels(None)));
        let open = |e: &MainEvent| matches!(e, MainEvent::SiegeEnd(ToMain::Open { .. }));
        assert!(!sent.iter().any(open));
    }

    /// `thread_main` needs a surface, so no test runs it: that it uses the
    /// parts tested above is read from its source.
    #[test]
    fn the_render_loop_uses_the_recovery() {
        let source = include_str!("runtime.rs").replace("\r\n", "\n");
        let body = |head: &str| {
            let from = source.split(head).nth(1).expect("function");
            let body = from.split("\n}\n").next().expect("body");
            body.split_whitespace().collect::<Vec<_>>().join(" ")
        };
        let run = body("\nfn thread_main(");
        for part in [
            "let mut world = LastEvents::of_loop(&mut world, &engine, &to_main);",
            "'frames: loop { if let Some(why) = failure.take() {",
            "let recovered = recovery::recover( &why,",
            "Recovered::GaveUp(why) => return world.give_up(why),",
            // The arrival of a unit follows the state event of its march.
            "send_to_main(&mut world, &to_main); \
             send_arrived(&mut world, &to_main); clock.last_tick = now;",
            "failure = watch.failure(&ctx.device, presenter.lost()); \
             if failure.is_some() { continue; }",
            "if let Some(line) = outcome.skip_line(s.frames_skipped)",
        ] {
            assert_eq!(run.matches(part).count(), 1, "{part}");
        }
        // Set only by opening the first GPU and by the check of the frame.
        assert_eq!(run.matches("failure = ").count(), 1);
        assert_eq!(run.matches("failure) = match open_gpu(").count(), 1);
        let spawn = body("\npub fn spawn(");
        assert!(spawn.contains("run_guarded(&stats, on_failed, || thread_main(args))"));
    }
}
