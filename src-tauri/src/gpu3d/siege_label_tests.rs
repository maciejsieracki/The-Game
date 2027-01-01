//! The siege label of the web over a besieged city, through the list and the
//! picture of the window (R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231).

use std::sync::{Arc, Mutex, Weak};

use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_renderer::gpu::{wgpu, GpuContext, GpuError, RgbaImage, SharedBatch};
use civ_renderer::labels::{
    anchored_rect, layout_r5, r5_anchor_world, render_label, siege_label_position, AnchorTransform,
    ProjectionCamera,
};
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_view_model::RenderLayersDto;

use super::camera::{CameraRig, WindowInput};
use super::present::{read_back, WindowFrame, TEST_WINDOW_USAGES};
use super::runtime::{
    frame_billboards, render_target_size, test_reload_world, test_render, test_render_window,
    test_scene, test_scene_mut, test_world, World,
};
use super::scene::{world_camera, SessionScene};
use super::siege_labels::{set_language, title_of, SIEGE_LABEL_PREFIX};
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

/// Window of the tests: CSS size = target size (scale 1).
const SIZE: (u32, u32) = (1280, 800);

/// The border colour of the label, `#ff5252` (`main.ts:17586`).
const BORDER: [u8; 3] = [255, 82, 82];

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// The first city of the player, founded at the start.
fn game() -> PlayableGame {
    let params = StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    };
    PlayableGame::new_with_founded_start_city(params).expect("game")
}

struct Window {
    engine: SharedEngine,
    generation: u64,
    world: World,
    rig: CameraRig,
}

impl Window {
    /// The player chose Polish: the title of the web. Every test of the process
    /// stores the same choice, so the shared title does not change under one.
    fn new(game: PlayableGame) -> Self {
        set_language(Some("pl"));
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let params = StartGameParams::default();
        let request = BridgeRequest::new("new", EngineCommand::CreateSession { params });
        let answer = engine.lock().expect("lock").handle(request).expect("new");
        let generation = answer.response.session_generation.expect("generation");
        *engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(game);
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let (w, h) = scene.map_size();
        let mut rig = CameraRig::new(SIZE.0, SIZE.1);
        rig.set_map(w, h, generation);
        Self {
            engine,
            generation,
            world: test_world(scene),
            rig,
        }
    }

    /// The game with a new set of besieged cities, the frame reloaded.
    fn state(&mut self, edit: impl FnOnce(&mut civ_engine::domain::playable::PlayableState)) {
        {
            let mut bridge = self.engine.lock().expect("lock");
            let adapter = bridge.adapter_mut();
            let mut state = adapter.state().clone();
            edit(&mut state);
            *adapter = CivEngineAdapter::from_game(PlayableGame::from_state(state));
        }
        test_reload_world(
            &mut self.world,
            &mut self.rig,
            &self.engine,
            self.generation,
            1.0,
        );
    }

    fn frame(&self) -> &RenderLayersDto {
        test_scene(&self.world).last_frame().expect("frame")
    }

    /// The camera on city `i` of the frame from `dist`.
    fn look(&mut self, i: usize, dist: f64) {
        let hex = self.frame().cities[i].hex;
        assert!(self.rig.focus_hex(hex.q, hex.r, Some(dist)));
    }

    /// The quads of the frame the window draws over its cached list.
    fn drawn(&mut self) -> Vec<SharedBatch> {
        self.drawn_at(SIZE)
    }

    /// The same for a drawing buffer of `target` pixels.
    fn drawn_at(&mut self, target: (u32, u32)) -> Vec<SharedBatch> {
        let camera = self
            .rig
            .pick_camera()
            .unwrap_or_else(|| world_camera((1, 1), target.0, target.1));
        frame_billboards(test_scene_mut(&mut self.world), &self.rig, &camera, target)
            .expect("billboards")
    }

    fn labels(&mut self) -> Vec<SharedBatch> {
        self.labels_at(SIZE)
    }

    fn labels_at(&mut self, target: (u32, u32)) -> Vec<SharedBatch> {
        let mut list = self.drawn_at(target);
        list.retain(|b| b.label.starts_with(SIEGE_LABEL_PREFIX));
        list
    }

    /// A window of DPI `dpi` with a client area of `css` CSS pixels; returns
    /// its physical size.
    fn resize(&mut self, css: (u32, u32), dpi: f64) -> (u32, u32) {
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let side = |px: u32| (f64::from(px) * dpi).round() as u32;
        let (width, height) = (side(css.0), side(css.1));
        self.rig.apply(&WindowInput::ScaleFactor { scale: dpi });
        self.rig.apply(&WindowInput::Resize { width, height });
        (width, height)
    }

    /// The border box (left, top, width, height) in CSS pixels where the web
    /// puts the label of city `i`, computed from the camera alone.
    fn web_box(&self, i: usize) -> (f64, f64, f64, f64) {
        let city = &self.frame().cities[i];
        let hex = HexCoord::new(city.hex.q, city.hex.r);
        let units = test_scene(&self.world).units().expect("units");
        let (x, z) = axial_to_world(hex, HEX_R);
        let anchor = r5_anchor_world(x, units.top_y_at(hex), z);
        let camera = self.rig.pick_camera().expect("camera");
        let css = self.rig.client_rect();
        let matrices = camera.matrices(css.width, css.height);
        let projection = ProjectionCamera::from_matrices(&matrices);
        let (left, top) = siege_label_position(anchor, &projection, css.width, css.height)
            .expect("in front of the camera");
        let layout = layout_r5(&city.name);
        let transform = AnchorTransform::CenterBottom;
        let (x, y, w, h) = anchored_rect(transform, left, top, layout.width, layout.height);
        (f64::from(x), f64::from(y), f64::from(w), f64::from(h))
    }
}

/// The city name of the web scenario the pictures are compared with.
fn rename(w: &mut Window, name: &str) {
    w.state(|s| s.cities[0].name = name.to_owned());
}

fn besiege(w: &mut Window, i: usize) {
    let id = w.frame().cities[i].id;
    w.state(|s| {
        let city = s.cities.iter().find(|c| c.id.get() == id.get());
        let city = city.expect("city").id;
        s.oblegane.insert(city);
    });
}

fn lift(w: &mut Window) {
    w.state(|s| s.oblegane.clear());
}

fn pixel(image: &RgbaImage, x: f64, y: f64) -> [u8; 3] {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let (x, y) = (x as usize, y as usize);
    let i = (y * image.width as usize + x) * 4;
    [image.data[i], image.data[i + 1], image.data[i + 2]]
}

fn near_colour(a: [u8; 3], b: [u8; 3]) -> bool {
    a.iter().zip(b).all(|(a, b)| a.abs_diff(b) <= 2)
}

/// Pixels in the middle of the left, right and top border of the web box.
fn border_points(rect: (f64, f64, f64, f64)) -> [(f64, f64); 3] {
    let (x, y, w, h) = (rect.0.round(), rect.1.round(), rect.2, rect.3);
    let mid_x = (x + w / 2.0).floor();
    let mid_y = (y + h / 2.0).floor();
    [(x, mid_y), ((rect.0 + w).round() - 1.0, mid_y), (mid_x, y)]
}

fn borders_drawn(image: &RgbaImage, rect: (f64, f64, f64, f64)) -> bool {
    border_points(rect)
        .iter()
        .all(|&(x, y)| near_colour(pixel(image, x, y), BORDER))
}

/// Pixels of the text colour `#ffe8e8` inside the web box.
fn text_pixels(image: &RgbaImage, rect: (f64, f64, f64, f64)) -> usize {
    let (x, y, w, h) = rect;
    let mut n = 0;
    let mut py = y.round() + 3.0;
    while py < y + h - 3.0 {
        let mut px = x.round() + 3.0;
        while px < x + w - 3.0 {
            let p = pixel(image, px, py);
            n += usize::from(p[0] > 230 && p[1] > 170 && p[2] > 170);
            px += 1.0;
        }
        py += 1.0;
    }
    n
}

/// A second city of another owner, far from the first one and unseen; both
/// cities besieged when `both`, else only the second one.
fn far_city(w: &mut Window, both: bool) {
    w.state(|s| {
        let mut other = s.cities[0].clone();
        other.id = civ_engine::domain::CityId::new(9_001);
        other.name = "Far".to_owned();
        other.owner_id = civ_engine::domain::PlayerId::new(2);
        let p = other.position;
        let tile = s.map.tiles.iter().map(|t| t.position).max_by_key(|t| {
            let dx = i64::from(t.x()) - i64::from(p.x());
            let dy = i64::from(t.y()) - i64::from(p.y());
            dx * dx + dy * dy
        });
        other.position = tile.expect("tile");
        s.cities.push(other);
        s.oblegane.insert(s.cities[1].id);
        if both {
            s.oblegane.insert(s.cities[0].id);
        }
    });
}

/// The list the window draws has one label per besieged city, none without
/// a siege, the label comes and goes with the state.
#[test]
fn window_list_has_the_siege_label_while_the_city_is_besieged() {
    let mut w = Window::new(game());
    w.look(0, 12.0);
    assert!(w.labels().is_empty(), "no siege, no label");
    besiege(&mut w, 0);
    let id = w.frame().cities[0].id;
    let labels = w.labels();
    assert_eq!(labels.len(), 1, "one besieged city");
    assert_eq!(labels[0].label, format!("{SIEGE_LABEL_PREFIX}{id}"));
    // The stored choice reaches the drawn list: the canvas of the web.
    let web = render_label(&layout_r5(&w.frame().cities[0].name), 1.0, 1.0);
    let texture = labels[0].texture.as_ref().expect("canvas");
    assert!(*texture.rgba == web.to_straight(), "the canvas of the web");
    // Over every other batch of the frame, not depth tested.
    let all = w.drawn();
    let top = all.iter().map(|b| (b.group_order, b.render_order)).max();
    assert_eq!(top, Some((labels[0].group_order, labels[0].render_order)));
    assert!(!labels[0].material.depth_test && !labels[0].material.depth_write);
    // A still camera: the same batch.
    assert!(Arc::ptr_eq(&labels[0], &w.labels()[0]), "label made again");
    lift(&mut w);
    assert!(w.labels().is_empty(), "the siege is over");
}

/// The web takes every besieged city, under the fog too
/// (`refreshSiegeHtmlLabels`, `main.ts:17565-17568`, no fog test).
#[test]
fn window_list_has_the_label_of_a_besieged_city_under_the_fog_as_the_web() {
    let mut w = Window::new(game());
    far_city(&mut w, false);
    assert!(
        !w.frame().cities[1].fog_visible,
        "the city is under the fog"
    );
    w.look(1, 12.0);
    let id = w.frame().cities[1].id;
    let labels = w.labels();
    assert_eq!(labels.len(), 1);
    assert_eq!(labels[0].label, format!("{SIEGE_LABEL_PREFIX}{id}"));
}

/// Canvases of `seen` still held by anything.
fn held(seen: &[Weak<Vec<u8>>]) -> usize {
    let mut alive: Vec<_> = seen.iter().filter_map(Weak::upgrade).collect();
    alive.sort_by_key(Arc::as_ptr);
    alive.dedup_by_key(|rgba| Arc::as_ptr(rgba));
    alive.len()
}

/// At a pixel ratio unlike the DPI nearly every window width gives another
/// device scale: only the canvases of the last frame stay, one per besieged
/// city.
#[test]
fn resizing_the_window_keeps_one_canvas_per_besieged_city() {
    let mut w = Window::new(game());
    far_city(&mut w, true);
    w.look(0, 12.0);
    let mut seen = Vec::new();
    let mut scales = std::collections::HashSet::new();
    let mut target = SIZE;
    for dpi in [1.0, 1.5] {
        for width in 1200..1260 {
            let physical = w.resize((width, 800), dpi);
            target = render_target_size(physical, dpi, 0.75);
            scales.insert((f64::from(target.0) / w.rig.client_rect().width).to_bits());
            let labels = w.labels_at(target);
            assert_eq!(labels.len(), 2, "both cities");
            seen.extend(labels.iter().map(|b| {
                let texture = b.texture.as_ref().expect("canvas");
                Arc::downgrade(&texture.rgba)
            }));
        }
    }
    assert!(scales.len() > 40, "the resizes give other scales");
    assert_eq!(held(&seen), 2, "one canvas per besieged city");
    // The camera stands still: the canvas of a lifted siege is freed too.
    w.state(|s| {
        let far = s.cities[1].id;
        s.oblegane.remove(&far);
    });
    let labels = w.labels_at(target);
    assert_eq!(labels.len(), 1);
    let texture = labels[0].texture.as_ref().expect("canvas");
    seen.push(Arc::downgrade(&texture.rgba));
    drop(labels);
    assert_eq!(held(&seen), 1, "one besieged city left");
    lift(&mut w);
    assert!(w.labels_at(target).is_empty());
    assert_eq!(held(&seen), 0, "no siege, no canvas");
}

/// A pixel of the border colour where `rect` (target pixels) has its left,
/// right and top border, `k` target pixels per CSS pixel. The border is 2 CSS
/// px wide; its edge pixels are blended with the box.
fn edges_drawn(image: &RgbaImage, rect: (f64, f64, f64, f64), k: f64) -> bool {
    let (x, y, w, h) = rect;
    let (mid_x, mid_y, bw) = (x + w / 2.0, y + h / 2.0, 2.0 * k);
    let border = |px: f64, py: f64| {
        let p = pixel(image, px, py);
        p.iter().zip(BORDER).all(|(a, b)| a.abs_diff(b) <= 40)
    };
    let span = |from: f64| (0..).map(move |i| from.floor() + f64::from(i));
    let band = |from: f64, to: f64| span(from).take_while(move |v| *v <= to);
    band(x - 1.0, x + bw).any(|px| border(px, mid_y))
        && band(x + w - bw - 1.0, x + w).any(|px| border(px, mid_y))
        && band(y - 1.0, y + bw).any(|py| border(mid_x, py))
}

/// The redraw of the window ([`World::draw_window`]) with a drawing buffer
/// unlike the CSS size: DPI 2, and the farthest zoom whose pixel ratio is
/// 0.75. The label is the web box (CSS px) times buffer / CSS.
#[test]
fn window_redraw_places_the_label_by_css_pixels_at_any_pixel_ratio() {
    let ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            eprintln!("SKIPPED [gpu3d siege label redraw]: no GPU adapter ({err})");
            return;
        }
        Err(other) => panic!("unexpected GPU error: {other}"),
    };
    let format = wgpu::TextureFormat::Rgba8Unorm;
    let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
    let mut w = Window::new(game());
    rename(&mut w, "Testpolis");
    besiege(&mut w, 0);
    let (near, far) = w.rig.controller().expect("camera").dist_limits();
    let cases = [
        ("far-dpi1", 1.0, far, Some((960, 600))),
        ("near-dpi2", 2.0, near.max(12.0), None),
        ("far-dpi2", 2.0, far, Some((960, 600))),
    ];
    for (name, dpi, dist, want) in cases {
        let window = w.resize(SIZE, dpi);
        w.look(0, dist);
        let target =
            test_render_window(&mut w.world, &ctx, (window, &mut out), &w.rig).expect("redraw");
        assert_ne!(target, SIZE, "{name}: buffer unlike the CSS size");
        if let Some(want) = want {
            assert_eq!(target, want, "{name}: pixel ratio 0.75");
        }
        let texture = out.texture().expect("a frame");
        let image = read_back(&ctx, texture).expect("readback");
        if let Some(dir) = std::env::var_os("CIV_GPU3D_SIEGE_LABEL_DIR") {
            let path = std::path::Path::new(&dir).join(format!("{name}.png"));
            image.save_png(&path).expect("png");
        }
        let k = f64::from(target.0) / w.rig.client_rect().width;
        let (x, y, width, height) = w.web_box(0);
        let rect = (x * k, y * k, width * k, height * k);
        eprintln!("{name}: buffer {target:?}, box {rect:?}");
        assert!(edges_drawn(&image, rect, k), "{name}: no label at {rect:?}");
        assert!(text_pixels(&image, rect) > 20, "{name}: no text");
    }
}

/// The rule of the titles of the 3D windows: the stored choice; without one the
/// system language, EN when unknown (no test reports one). The system branch is
/// covered by the tests of `settings::window_title`. The Polish title is the web one.
#[test]
fn the_title_follows_the_language_rule_of_the_window_titles() {
    for stored in [None, Some("pl"), Some("en"), Some("de")] {
        let window = crate::settings::window_title(stored, "siege-label-title");
        assert_eq!(title_of(stored), window, "{stored:?}");
    }
    let web = civ_renderer::labels::style::R5_TITLE;
    assert_eq!(format!(" {}", title_of(Some("pl"))), web);
    assert_eq!(title_of(Some("en")), "UNDER SIEGE");
    assert_eq!(title_of(None), "UNDER SIEGE");
    let w = Window::new(game());
    let scene = test_scene(&w.world);
    let camera = world_camera(scene.map_size(), SIZE.0, SIZE.1);
    let css = (f64::from(SIZE.0), f64::from(SIZE.1));
    let mut lifted = Window::new(game());
    besiege(&mut lifted, 0);
    let scene = test_scene(&lifted.world);
    let of = |stored| {
        let list = scene.siege_label_batches(&camera, css, SIZE, &title_of(stored));
        let list = list.expect("labels");
        let texture = list[0].texture.clone().expect("canvas");
        (texture.width, texture.rgba)
    };
    let (pl, en) = (of(Some("pl")), of(Some("en")));
    assert_ne!(pl.1, en.1, "another title");
    let web_canvas = render_label(&layout_r5(&lifted.frame().cities[0].name), 1.0, 1.0);
    assert_eq!(pl.0, web_canvas.width);
    assert!(*pl.1 == web_canvas.to_straight(), "the canvas of the web");
}

/// The picture of [`World::render`]: the label box where the web puts it,
/// near and far, gone with the siege.
#[test]
fn window_picture_shows_the_siege_label_near_and_far() {
    let ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            eprintln!("SKIPPED [gpu3d siege label picture]: no GPU adapter ({err})");
            return;
        }
        Err(other) => panic!("unexpected GPU error: {other}"),
    };
    let format = wgpu::TextureFormat::Rgba8Unorm;
    let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
    let mut w = Window::new(game());
    rename(&mut w, "Testpolis");
    besiege(&mut w, 0);
    let mut shot = |w: &mut Window, name: &str| {
        let image = test_render(&mut w.world, &ctx, SIZE, &mut out, &w.rig);
        if let Some(dir) = std::env::var_os("CIV_GPU3D_SIEGE_LABEL_DIR") {
            let path = std::path::Path::new(&dir).join(format!("{name}.png"));
            image.save_png(&path).expect("png");
        }
        image
    };
    for (name, dist) in [("near", 12.0), ("far", 40.0)] {
        w.look(0, dist);
        let rect = w.web_box(0);
        let image = shot(&mut w, name);
        eprintln!("{name}: web box {rect:?}");
        assert!(borders_drawn(&image, rect), "{name}: no label at {rect:?}");
        assert!(text_pixels(&image, rect) > 40, "{name}: no text");
    }
    lift(&mut w);
    let image = shot(&mut w, "lifted");
    let rect = w.web_box(0);
    assert!(
        !borders_drawn(&image, rect),
        "the label stays after the siege"
    );
}
