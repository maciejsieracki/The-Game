//! Window size, DPI scale and zoom changes free the GPU resources of the old
//! size (topic `R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223`).
//!
//! The states of the window repeat in a cycle, so after the first cycle (it
//! fills the caches) every live-resource count of a state must EQUAL the count
//! of the same state in every later cycle; no tolerance.
//!
//! What is counted, and by whom (never by the code under test):
//! - objects: `Instance::generate_report`, the ids alive in wgpu-core;
//! - bytes: `Device::generate_allocator_report`, the allocations alive in the
//!   Vulkan memory allocator, split by label into textures and buffers. This
//!   also sees memory that wgpu keeps after the last handle is gone;
//! - `Device::get_internal_counters`: always 0 here, because the `wgpu`
//!   feature `counters` is off in this build. The values are compared as well,
//!   so they count as soon as somebody turns the feature on.
//!
//! Not measured: `Presenter` with a real swap chain (there is no window here);
//! [`Screen`] stands in for it.

use std::any::Any;
use std::sync::{Arc, Mutex, OnceLock};

use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_renderer::core::map_style::QualityTier;
use civ_renderer::gpu::{msaa_support, wgpu, GpuContext, RgbaImage};
use civ_view_model::{BattleSide, BattleViewDto};

use super::battle::tests::setup;
use super::camera::{CameraRig, WindowInput};
use super::present::{encode_copy, Blitter, PresentPath};
use super::runtime::{
    test_battle, test_open_battle, test_render_window, test_scene, test_scene_mut, test_world,
    World,
};
use super::scene::{zoom_flags_at, SessionScene};
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// [`super::present::Presenter`] with an offscreen texture for the swap chain.
pub(super) struct Screen {
    path: PresentPath,
    blitter: Blitter,
    texture: Option<wgpu::Texture>,
    window: wgpu::Texture,
    /// Presents by copy and by blit.
    presents: (u32, u32),
}

impl Screen {
    fn new(ctx: &GpuContext, path: PresentPath) -> Self {
        // The formats `choose_path` maps to the two paths.
        let format = match path {
            PresentPath::GpuCopy => wgpu::TextureFormat::Rgba8UnormSrgb,
            PresentPath::Readback => wgpu::TextureFormat::Bgra8UnormSrgb,
        };
        Self {
            path,
            blitter: Blitter::new(&ctx.device, format),
            texture: None,
            window: window_texture(ctx, format, (1, 1)),
            presents: (0, 0),
        }
    }

    pub(super) const fn path(&self) -> PresentPath {
        self.path
    }

    pub(super) fn size(&self) -> (u32, u32) {
        (self.window.width(), self.window.height())
    }

    pub(super) fn upload(&mut self, ctx: &GpuContext, image: &RgbaImage) {
        self.texture = None;
        self.blitter.upload(ctx, image);
    }

    pub(super) fn set_texture(&mut self, texture: wgpu::Texture) {
        self.texture = Some(texture);
    }

    fn present(&mut self, ctx: &GpuContext) {
        let mut encoder = ctx
            .device
            .create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        if let Some(src) = &self.texture {
            let (w, h) = self.size();
            encode_copy(&mut encoder, src, &self.window, w, h);
            self.presents.0 += 1;
        } else {
            assert!(self.blitter.has_frame(), "nothing to present");
            let view = self.window.create_view(&Default::default());
            self.blitter.encode(&mut encoder, &view);
            self.presents.1 += 1;
        }
        ctx.queue.submit([encoder.finish()]);
    }
}

impl Screen {
    fn resize(&mut self, ctx: &GpuContext, size: (u32, u32)) {
        if self.size() != size {
            self.window = window_texture(ctx, self.window.format(), size);
        }
    }
}

const WINDOW_LABEL: &str = "test window";

fn window_texture(
    ctx: &GpuContext,
    format: wgpu::TextureFormat,
    (width, height): (u32, u32),
) -> wgpu::Texture {
    ctx.device.create_texture(&wgpu::TextureDescriptor {
        label: Some(WINDOW_LABEL),
        size: wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_DST,
        view_formats: &[],
    })
}

/// Labels of every texture the window creates (the rest are buffers).
const TEXTURE_LABELS: [&str; 7] = [
    WINDOW_LABEL,
    "gpu3d frame",
    "mesh color target",
    "mesh color msaa",
    "mesh depth",
    "mesh map",
    "sun shadow map",
];

const OBJECTS: [&str; 7] = [
    "buffers",
    "textures",
    "views",
    "bind groups",
    "pipelines",
    "shaders",
    "samplers",
];

/// Without `hal.textures`: the Vulkan backend of wgpu-hal 30.0.2 subtracts in
/// `destroy_texture` (`vulkan/device.rs:1251`) but never adds in
/// `create_texture`, so that count only falls below 0.
const COUNTERS: [&str; 8] = [
    "hal buffers",
    "hal views",
    "hal bind groups",
    "hal pipelines",
    "hal shaders",
    "hal samplers",
    "hal buffer bytes",
    "hal texture bytes",
];

/// Allocations of one kind.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
struct Memory {
    count: usize,
    /// Without the alignment padding ([`padding`]).
    bytes: u64,
}

/// Memory alignment of llvmpipe.
const CPU_ALIGNMENT: u64 = 64;

/// Padding before an allocation whose chunk starts at `offset`. The allocator
/// counts it in the reported size (gpu-allocator 0.28.0,
/// `free_list_allocator/mod.rs:210-211`) and picks free chunks in the random
/// order of a `HashSet` (`:188`), so the raw sizes differ by a few bytes from
/// run to run. The alignment of a hardware GPU is not known here, so there the
/// bytes are printed but not compared ([`Live::differences`]).
const fn padding(offset: u64) -> u64 {
    offset.next_multiple_of(CPU_ALIGNMENT) - offset
}

/// Live GPU resources of one device.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Live {
    objects: [usize; OBJECTS.len()],
    /// `[buffers, textures]` in GPU memory; `None` = the backend has no
    /// allocator report (GL).
    memory: Option<[Memory; 2]>,
    counters: [isize; COUNTERS.len()],
}

impl Live {
    /// Names of the counts that differ from `base`, with both values.
    fn differences(&self, base: &Self, exact_bytes: bool) -> Vec<String> {
        let mut out = Vec::new();
        for (i, name) in OBJECTS.iter().enumerate() {
            if self.objects[i] != base.objects[i] {
                out.push(format!("{name} {} -> {}", base.objects[i], self.objects[i]));
            }
        }
        if let (Some(a), Some(b)) = (base.memory, self.memory) {
            for (i, name) in ["buffer", "texture"].iter().enumerate() {
                if a[i].count != b[i].count {
                    out.push(format!(
                        "{name} allocations {} -> {}",
                        a[i].count, b[i].count
                    ));
                }
                if exact_bytes && a[i].bytes != b[i].bytes {
                    out.push(format!("{name} bytes {} -> {}", a[i].bytes, b[i].bytes));
                }
            }
        }
        for (i, name) in COUNTERS.iter().enumerate() {
            let (a, b) = (base.counters[i], self.counters[i]);
            if a != b {
                out.push(format!("{name} {a} -> {b}"));
            }
        }
        out
    }
}

/// A GPU context whose instance is kept for the report.
struct Gpu {
    instance: wgpu::Instance,
    ctx: GpuContext,
}

impl Gpu {
    /// `None` = no adapter (test skipped); with `REQUIRE_GPU=1` a failure.
    fn new(test: &str) -> Option<Self> {
        let instance =
            wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let options = wgpu::RequestAdapterOptions::default();
        let adapter = match pollster::block_on(instance.request_adapter(&options)) {
            Ok(adapter) => adapter,
            Err(err) => {
                assert!(
                    std::env::var("REQUIRE_GPU").as_deref() != Ok("1"),
                    "GPU adapter required: {err}"
                );
                report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
                return None;
            }
        };
        let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor {
            required_limits: wgpu::Limits::downlevel_defaults().using_resolution(adapter.limits()),
            // Small memory blocks. The window uses the default hint; with its
            // big blocks the search for a free chunk makes a battle frame up
            // to 5 times slower in a debug build.
            memory_hints: wgpu::MemoryHints::MemoryUsage,
            ..Default::default()
        }))
        .expect("device");
        let ctx = GpuContext {
            adapter_info: adapter.get_info(),
            device,
            queue,
            msaa_max: msaa_support(&adapter),
            msaa_samples: 1,
        };
        Some(Self { instance, ctx })
    }

    fn is_cpu(&self) -> bool {
        self.ctx.adapter_info.device_type == wgpu::DeviceType::Cpu
    }

    /// Freed resources go away only after the GPU finished with them: submits
    /// the pending uploads and waits before counting.
    fn live(&self) -> Live {
        let device = &self.ctx.device;
        self.ctx.queue.submit([]);
        for _ in 0..2 {
            device
                .poll(wgpu::PollType::wait_indefinitely())
                .expect("poll");
        }
        let hub = self.instance.generate_report().expect("wgpu-core").hub;
        let memory = device.generate_allocator_report().map(|r| {
            let mut out = [Memory::default(); 2];
            for a in &r.allocations {
                let kind = usize::from(TEXTURE_LABELS.contains(&a.name.as_str()));
                out[kind].count += 1;
                let padding = if self.is_cpu() { padding(a.offset) } else { 0 };
                out[kind].bytes += a.size - padding;
            }
            out
        });
        let hal = device.get_internal_counters().hal;
        Live {
            objects: [
                hub.buffers.num_kept_from_user,
                hub.textures.num_kept_from_user,
                hub.texture_views.num_kept_from_user,
                hub.bind_groups.num_kept_from_user,
                hub.render_pipelines.num_kept_from_user,
                hub.shader_modules.num_kept_from_user,
                hub.samplers.num_kept_from_user,
            ],
            memory,
            counters: [
                hal.buffers.read(),
                hal.texture_views.read(),
                hal.bind_groups.read(),
                hal.render_pipelines.read(),
                hal.shader_modules.read(),
                hal.samplers.read(),
                hal.buffer_memory.read(),
                hal.texture_memory.read(),
            ],
        }
    }
}

/// One state of the window.
#[derive(Debug, Clone, Copy)]
struct Step {
    /// Physical pixels.
    window: (u32, u32),
    scale: f64,
    /// Camera distance as a part of its range (0 = nearest).
    zoom: f64,
}

const fn step(width: u32, height: u32, scale: f64, zoom: f64) -> Step {
    Step {
        window: (width, height),
        scale,
        zoom,
    }
}

const CYCLES: usize = 4;

/// Window sizes at one DPI and zoom.
const SIZES: [Step; 5] = [
    step(320, 180, 1.0, 0.1),
    step(200, 200, 1.0, 0.1),
    step(241, 133, 1.0, 0.1),
    step(96, 160, 1.0, 0.1),
    step(400, 225, 1.0, 0.1),
];

/// DPI scales and zooms (all five LOD levels) of one window.
const SCALES: [Step; 5] = [
    step(300, 180, 1.0, 0.1),
    step(300, 180, 1.5, 0.95),
    step(300, 180, 2.0, 0.3),
    step(300, 180, 3.0, 0.75),
    step(300, 180, 2.0, 0.55),
];

/// Sizes, DPI scales and zooms together, for the battle: one battle frame
/// uploads about 10 800 meshes again and takes a second here.
const MIXED: [Step; 5] = [
    step(320, 180, 1.0, 0.1),
    step(200, 200, 1.5, 0.3),
    step(241, 133, 2.0, 0.55),
    step(96, 160, 1.0, 0.95),
    step(400, 225, 1.5, 0.1),
];

/// A resource kept on purpose after every change (does the test see it?).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Leak {
    Nothing,
    Buffer,
    Texture,
    View,
}

impl Leak {
    fn keep(self, ctx: &GpuContext, screen: &Screen) -> Box<dyn Any> {
        match self {
            Self::Nothing => Box::new(()),
            Self::Buffer => Box::new(ctx.device.create_buffer(&wgpu::BufferDescriptor {
                label: Some("kept buffer"),
                size: 256,
                usage: wgpu::BufferUsages::COPY_DST,
                mapped_at_creation: false,
            })),
            Self::Texture => {
                let format = wgpu::TextureFormat::Rgba8Unorm;
                Box::new(window_texture(ctx, format, screen.size()))
            }
            Self::View => Box::new(screen.window.create_view(&Default::default())),
        }
    }
}

fn command(engine: &SharedEngine, command: EngineCommand) -> u64 {
    let name = format!("{command:?}");
    let dispatch = engine
        .lock()
        .expect("engine lock")
        .handle(BridgeRequest::new("gpu3d-leak", command))
        .unwrap_or_else(|e| panic!("{name}: {e:?}"));
    dispatch.response.session_generation.expect("generation")
}

/// The generated map of a session.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Map {
    /// The default 168 x 120 map: 15 s to generate in a debug build.
    Standard,
    /// The smallest map of the new-game wizard (76 x 52), for a test that
    /// never draws the map: 1 s.
    Smallest,
}

/// A game after the first city, with a player unit selected (one engine per
/// map for all tests of this file: it is only read).
fn game(map: Map) -> (SharedEngine, u64) {
    static GAMES: [OnceLock<(SharedEngine, u64)>; 2] = [const { OnceLock::new() }; 2];
    let (engine, generation) = GAMES[map as usize].get_or_init(|| {
        let mut params = StartGameParams::default();
        if map == Map::Smallest {
            params.map_size = "Malenki".to_owned();
        }
        let game = PlayableGame::new(params.clone()).expect("game");
        let adapter = CivEngineAdapter::from_game(game);
        let engine: SharedEngine = Arc::new(Mutex::new(EngineBridge::new(adapter)));
        let generation = command(&engine, EngineCommand::CreateSession { params });
        command(&engine, EngineCommand::FoundFirstCity { position: None });
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
        // A misspelt label silently gives another size.
        let size = match map {
            Map::Standard => (168, 120),
            Map::Smallest => (76, 52),
        };
        assert_eq!(scene.map_size(), size, "{map:?}");
        let frame = scene.last_frame().expect("frame");
        let me = frame.viewer.owner_id;
        let mut units = frame.units.iter();
        let unit = units.find(|u| u.owner_id == me && u.ruch_left > 0.0);
        let unit_id = unit.expect("a player unit that can move").id.get();
        command(&engine, EngineCommand::SelectUnit { unit_id });
        (engine, generation)
    });
    (Arc::clone(engine), *generation)
}

/// A battle with one unit on each side.
fn battle() -> BattleViewDto {
    let mut dto = setup(BattleSide::Atk);
    let unit = |id: u32, side: &str, col: i32| {
        serde_json::from_value(serde_json::json!({
            "id": id, "side": side, "category": "INFANTRY", "modelName": "Legionista",
            "ownerColor": 0x00c0_3020, "col": col, "row": 70, "facing": 1,
            "onWallWalkway": false, "hp": 87.5, "maxHp": 100.0, "morale": 60.0,
            "moraleMax": 100.0, "ammoLeft": null, "ammoMax": null
        }))
        .expect("battle unit")
    };
    dto.setup.units = vec![unit(11, "atk", 20), unit(12, "def", 24)];
    dto
}

/// The window loop of a game without its surface.
struct Window {
    gpu: Gpu,
    world: World,
    rig: CameraRig,
    screen: Screen,
    in_battle: bool,
    city: (i32, i32),
    /// Drawing-buffer sizes seen.
    targets: std::collections::BTreeSet<(u32, u32)>,
}

impl Window {
    fn new(test: &str, path: PresentPath, quality: QualityTier, map: Map) -> Option<Self> {
        let mut gpu = Gpu::new(test)?;
        let (engine, generation) = game(map);
        let mut scene = SessionScene::load(engine, generation).expect("scene");
        let detail = scene.quality().map_detail_quality;
        scene.set_quality(quality, detail).expect("quality");
        let world = test_world(scene);
        let scene = test_scene(&world);
        assert!(scene.selected_unit().is_some());
        let frame = scene.last_frame().expect("frame");
        let me = frame.viewer.owner_id;
        let city = frame.cities.iter().find(|c| c.owner_id == me);
        let hex = city.expect("the first city").hex;
        let (w, h) = scene.map_size();
        let mut rig = CameraRig::new(SIZES[0].window.0, SIZES[0].window.1);
        rig.set_map_focus(w, h, generation, scene.start_focus());
        gpu.ctx.set_antialias(scene.quality().antialias());
        let screen = Screen::new(&gpu.ctx, path);
        Some(Self {
            gpu,
            world,
            rig,
            screen,
            in_battle: false,
            city: (hex.q, hex.r),
            targets: Default::default(),
        })
    }

    /// The loop work of one window state: camera events, swap chain, the
    /// frame, then two presents (the second one repeats an unchanged frame).
    fn show(&mut self, step: Step) {
        let (width, height) = step.window;
        self.rig
            .apply(&WindowInput::ScaleFactor { scale: step.scale });
        self.rig.apply(&WindowInput::Resize { width, height });
        let (near, far) = self.rig.controller().expect("camera").dist_limits();
        self.rig.apply(&WindowInput::FocusHex {
            q: self.city.0,
            r: self.city.1,
            dist: Some(near + (far - near) * step.zoom),
        });
        self.screen.resize(&self.gpu.ctx, step.window);
        if self.in_battle {
            // The zoom level stays as it was when the battle opened, so the
            // battle is opened again at the zoom of this step.
            test_battle(&mut self.world).sync(None).expect("close");
            let zoom = zoom_flags_at(near + (far - near) * step.zoom, near, far);
            test_scene_mut(&mut self.world).set_zoom_flags(&zoom);
            test_open_battle(&mut self.world, &battle());
        }
        let target = self.frame();
        self.targets.insert(target);
    }

    fn frame(&mut self) -> (u32, u32) {
        let ctx = &self.gpu.ctx;
        let target = test_render_window(&mut self.world, ctx, &mut self.screen, &self.rig)
            .unwrap_or_else(|e| panic!("render: {e}"));
        self.screen.present(ctx);
        self.screen.present(ctx);
        target
    }

    /// Goes through `steps` [`CYCLES`] times and compares the live resources
    /// of every state with cycle 2.
    fn cycles(&mut self, name: &str, steps: &[Step], leak: Leak) -> Result<(), String> {
        let scope = self
            .gpu
            .ctx
            .device
            .push_error_scope(wgpu::ErrorFilter::Validation);
        report(&format!(
            "{name}: {} {:?}, then allocations and bytes of [buffers, textures], hal counters {}",
            self.gpu.ctx.adapter_info.name,
            OBJECTS,
            if self.gpu.live().counters == [0; COUNTERS.len()] {
                "UNAVAILABLE (all 0: wgpu feature `counters` is off)"
            } else {
                "available"
            }
        ));
        self.targets.clear();
        let mut kept = Vec::new();
        let mut seen: Vec<Live> = Vec::new();
        let n = steps.len();
        for i in 0..CYCLES * n {
            let state = steps[i % n];
            self.show(state);
            kept.push(leak.keep(&self.gpu.ctx, &self.screen));
            let live = self.gpu.live();
            report(&format!(
                "{name} c{} {:?} x{} z{}: {:?} {:?} {:?}",
                i / n + 1,
                state.window,
                state.scale,
                state.zoom,
                live.objects,
                live.memory.map(|m| m.map(|m| (m.count, m.bytes))),
                live.counters
            ));
            // What the window itself holds; without a map drawn before it a
            // battle keeps no buffer (and nothing keeps a view), so those two
            // counts are checked at the end.
            let [buffers, textures, _, _, pipelines, ..] = live.objects;
            assert!(textures >= 2 && pipelines > 0, "{name}: {live:?}");
            assert!(buffers > 0 || self.in_battle, "{name}: {live:?}");
            if i >= 2 * n {
                let diff = live.differences(&seen[n + i % n], self.gpu.is_cpu());
                if !diff.is_empty() {
                    return Err(format!("{name}, change {i}: {}", diff.join(", ")));
                }
            }
            seen.push(live);
        }
        let error = pollster::block_on(scope.pop());
        assert!(error.is_none(), "{name}: wgpu validation error: {error:?}");
        assert!(self.targets.len() >= 4, "{name}: {:?}", self.targets);
        // A count that is always 0 would prove nothing: one more buffer and
        // one more view are seen on this very device.
        let before = self.gpu.live().objects;
        let ctx = &self.gpu.ctx;
        let one = [Leak::Buffer, Leak::View].map(|l| l.keep(ctx, &self.screen));
        let after = self.gpu.live().objects;
        assert_eq!((after[0], after[2]), (before[0] + 1, before[2] + 1));
        drop(one);
        assert_eq!(self.gpu.live().objects, before, "{name}");
        Ok(())
    }
}

/// One line on the real stderr (libtest captures `eprintln!`).
fn report(line: &str) {
    use std::io::Write as _;
    writeln!(std::io::stderr().lock(), "leak: {line}").expect("stderr");
}

const PATHS: [PresentPath; 2] = [PresentPath::GpuCopy, PresentPath::Readback];

/// The world map: 20 sizes and 20 DPI / zoom changes on both frame paths.
#[test]
fn map_window_changes_free_gpu_resources() {
    for path in PATHS {
        // `High` = MSAA targets too.
        let Some(mut win) = Window::new("map leak", path, QualityTier::High, Map::Standard) else {
            return;
        };
        for (what, steps) in [("sizes", &SIZES), ("scales", &SCALES)] {
            let name = format!("map {path:?} {what}");
            assert_eq!(win.cycles(&name, steps, Leak::Nothing), Ok(()));
        }
        let (copies, blits) = win.screen.presents;
        assert!(blits > 0, "{path:?}");
        assert_eq!(copies > 0, path == PresentPath::GpuCopy, "{path:?}");
    }
}

/// The same 20 changes with a battle open; `map` = the map was drawn before
/// the battle opened, so its resources stay in memory under it. Otherwise only
/// the battle is drawn, and the size of the map does not matter.
fn battle_changes(path: PresentPath, map: bool) {
    let size = if map { Map::Standard } else { Map::Smallest };
    let Some(mut win) = Window::new("battle leak", path, QualityTier::High, size) else {
        return;
    };
    if map {
        win.show(MIXED[0]);
    }
    win.screen.presents = (0, 0);
    win.in_battle = true;
    let name = format!("battle {path:?} map={map}");
    assert_eq!(win.cycles(&name, &MIXED, Leak::Nothing), Ok(()));
    let (copies, blits) = win.screen.presents;
    assert!(blits > 0, "{name}");
    assert_eq!(copies > 0, path == PresentPath::GpuCopy, "{name}");
}

/// Both frame paths: the copy needs a drawing buffer of the window size, the
/// smaller ones of [`MIXED`] are read back and blitted.
///
/// Nearly all of its time is the 20 battle frames, 1.3 s each on llvmpipe.
#[test]
fn battle_window_changes_free_gpu_resources() {
    battle_changes(PresentPath::GpuCopy, false);
}

/// With the map in memory a battle frame takes several seconds in a debug
/// build (the search for free memory chunks): 163 s for both paths.
#[test]
#[ignore = "slow, run on demand"]
fn battle_over_a_drawn_map_changes_free_gpu_resources() {
    for path in PATHS {
        battle_changes(path, true);
    }
}

/// One small resource kept per change is reported, by its own counts.
#[test]
fn one_kept_resource_per_change_is_a_leak() {
    let test = "leak detection";
    let path = PresentPath::GpuCopy;
    let Some(mut win) = Window::new(test, path, QualityTier::Medium, Map::Standard) else {
        return;
    };
    for (leak, count, memory) in [
        (Leak::Buffer, "buffers", "buffer"),
        (Leak::Texture, "textures", "texture"),
        // A view keeps its texture alive.
        (Leak::View, "views", "texture"),
    ] {
        let name = format!("kept {leak:?}");
        let err = win.cycles(&name, &SIZES, leak).expect_err("leak not seen");
        report(&err);
        assert!(err.contains(&format!(" {count} ")), "{err}");
        if win.gpu.live().memory.is_some() {
            assert!(err.contains(&format!("{memory} allocations")), "{err}");
        }
        if win.gpu.is_cpu() {
            assert!(err.contains(&format!("{memory} bytes")), "{err}");
        }
    }
}
