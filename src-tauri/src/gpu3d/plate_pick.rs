//! City badges ("plakietki") under the cursor of the 3D window
//! (R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223; web pin `07d2fbd72`).
//!
//! The web treats a badge as a target of the **hover** only
//! (`cityRenderer.pickStatChipCityIdAt`, `cities.ts:692-715`, called from the
//! canvas `mousemove`, `main.ts:32260-32270`): the badge under the cursor is
//! repainted with its production details (`hoverExpanded`). A **click** never
//! asks for the badge: `mouseup` uses `pickMapTarget` (`main.ts:32384`,
//! `:2184-2191`: unit model, then terrain), so it goes to whatever is behind
//! the badge. [`map_target`] is that second pick.

use std::sync::{Arc, LazyLock};

use civ_renderer::cities::overlay::{CanvasTexture, TextureFilter};
use civ_renderer::cities::CityStatChips;
use civ_renderer::gpu::{BatchTopology, FaceSide, SharedBatch, SpriteDraw, STARS_LABEL};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::models::cities::renderer::CityRenderer;
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::ray_to_unit;
use civ_renderer::pick::three::{Mat4, Ray, Vec3};

use super::camera::CameraRig;
use super::scene::SessionScene;

/// The pixels do not matter for the hit: three's `Sprite.raycast` tests the
/// whole quad, transparent corners included.
static NO_PIXELS: LazyLock<CanvasTexture> = LazyLock::new(|| CanvasTexture {
    width: 1,
    height: 1,
    rgba: Arc::default(),
    premultiplied: Vec::new(),
    hash: 0,
    min_filter: TextureFilter::Linear,
    mag_filter: TextureFilter::Linear,
    generate_mipmaps: false,
    srgb: true,
    flip_y: true,
    version: 1,
});

/// Badges on hexes of one row and height are coplanar: their hit distances
/// differ only by rounding (web: which one wins is float noise). Such a tie
/// goes to the later badge, the one the frame draws on top.
const SAME_DEPTH: f64 = 1e-9;

/// Distance along `ray` to the camera-facing quad of `sprite` (three r169
/// `Sprite.raycast`), `None` = missed. `view` is `matrixWorldInverse`.
fn hit_distance(ray: &Ray, sprite: &SpriteDraw, view: &Mat4) -> Option<f64> {
    let origin = ray.origin.apply_matrix4(view);
    let through = ray.at(1.0).apply_matrix4(view);
    let dir = through.sub_vec(origin);
    let quad = sprite.view_corners(view);
    let t = (quad[0][2] - origin.z) / dir.z;
    if !t.is_finite() || t < 0.0 {
        return None;
    }
    let (x, y) = (origin.x + dir.x * t, origin.y + dir.y * t);
    // `rotation` is 0 for a badge: corners 0 and 2 span the rectangle.
    let inside = (quad[0][0]..=quad[2][0]).contains(&x) && (quad[0][1]..=quad[2][1]).contains(&y);
    inside.then(|| Vec3::new(x, y, quad[0][2]).distance_to(origin))
}

/// `pickStatChipCityIdAt(clientX, clientY)`: the city id of the nearest drawn
/// badge under the CSS-pixel point ([`SAME_DEPTH`]: the later one of equally
/// near badges), `None` when there is none.
#[must_use]
pub fn badge_city_at<'a>(
    chips: &'a CityStatChips,
    cities: &CityRenderer,
    camera: &PickCamera,
    rect: &ClientRect,
    client: (f64, f64),
) -> Option<&'a str> {
    let matrices = camera.matrices(rect.width, rect.height);
    let ray = matrices.ray_from_client(client.0, client.1, rect)?;
    let view = matrices.world.invert();
    let mut best: Option<(f64, &str)> = None;
    for chip in chips.chips().iter().filter(|c| c.sprite.visible) {
        let Some(group) = cities.city(&chip.city_id).filter(|g| g.visible()) else {
            continue;
        };
        let parent = Mat4 {
            e: group.model.local_matrix(civ_renderer::scene::ROOT).e,
        };
        let sprite = SpriteDraw::from_overlay("", &chip.sprite, &parent, &NO_PIXELS);
        if let Some(d) = hit_distance(&ray, &sprite, &view) {
            match best {
                Some((nearest, _)) if d > nearest + SAME_DEPTH => {}
                _ => best = Some((d, &chip.city_id)),
            }
        }
    }
    best.map(|(_, id)| id)
}

/// The hex of the unit model under the CSS-pixel point (first half of
/// `pickMapTarget`, `main.ts:2185-2189`).
#[must_use]
pub fn unit_hex_at(
    units: &MapUnitRenderer,
    camera: &PickCamera,
    rect: &ClientRect,
    client: (f64, f64),
) -> Option<HexCoord> {
    let ray = camera
        .matrices(rect.width, rect.height)
        .ray_from_client(client.0, client.1, rect)?;
    let models = units.pick_models();
    ray_to_unit(&ray, &models).map(|i| models[i].hex)
}

/// The unit id of a veteran-stars batch label (`stars:<id>/<node>` or
/// `stars:<id>#<n>`, see `sign_list`); `None` for any other label.
fn stars_unit_id(label: &str) -> Option<u64> {
    let rest = label.strip_prefix(STARS_LABEL)?;
    let end = rest.find(['/', '#'])?;
    rest[..end].parse().ok()
}

/// The hit of `ray` on one triangle `[a, b, c]` of a batch with `side`, with
/// the culling of three r169 `Mesh.raycast` (`checkIntersection`): `Front`
/// culls back faces, `Back` tests the reversed winding with culling, `Double`
/// culls nothing.
fn triangle_hit(ray: &Ray, [a, b, c]: [Vec3; 3], side: FaceSide) -> Option<Vec3> {
    match side {
        FaceSide::Front => ray.intersect_triangle(a, b, c, true),
        FaceSide::Back => ray.intersect_triangle(c, b, a, true),
        FaceSide::Double => ray.intersect_triangle(a, b, c, false),
    }
}

/// The unit id of the nearest veteran-stars triangle that `ray` hits, over
/// every instance of every stars batch of `batches` (the window list). A tie
/// within [`SAME_DEPTH`] goes to the later batch, like the badges.
fn stars_hit(batches: &[SharedBatch], ray: &Ray) -> Option<u64> {
    let mut best: Option<(f64, u64)> = None;
    for batch in batches {
        let Some(id) = stars_unit_id(&batch.label) else {
            continue;
        };
        if batch.topology != BatchTopology::Triangles {
            continue;
        }
        let worlds: Vec<Mat4> = if batch.matrices.is_empty() {
            vec![Mat4::IDENTITY]
        } else {
            batch.matrices.iter().map(Mat4::from_f32).collect()
        };
        let vertex = |i: u32, world: &Mat4| {
            let i = usize::try_from(i).expect("index") * 3;
            Vec3::new(
                f64::from(batch.positions[i]),
                f64::from(batch.positions[i + 1]),
                f64::from(batch.positions[i + 2]),
            )
            .apply_matrix4(world)
        };
        for world in &worlds {
            for tri in batch.indices.as_chunks::<3>().0 {
                let [i, j, k] = *tri;
                let corners = [vertex(i, world), vertex(j, world), vertex(k, world)];
                let Some(hit) = triangle_hit(ray, corners, batch.material.side) else {
                    continue;
                };
                let d = hit.distance_to(ray.origin);
                match best {
                    Some((nearest, _)) if d > nearest + SAME_DEPTH => {}
                    _ => best = Some((d, id)),
                }
            }
        }
    }
    best.map(|(_, id)| id)
}

/// The unit whose veteran stars are under the CSS-pixel point, the hover
/// target of `UnitRenderer.pickVeteranBadgeUnitIdAt` (`units.ts:5952-5980`):
/// the stars are the triangles of `batches` (sign batches of the visible
/// tokens); the caller leaves the small-part LOD out (the web raycaster ignores
/// `visible`).
#[must_use]
pub fn veteran_stars_unit_at(
    batches: &[SharedBatch],
    camera: &PickCamera,
    rect: &ClientRect,
    client: (f64, f64),
) -> Option<u64> {
    let ray = camera
        .matrices(rect.width, rect.height)
        .ray_from_client(client.0, client.1, rect)?;
    stars_hit(batches, &ray)
}

/// `pickMapTarget(clientX, clientY)` (`main.ts:2184-2191`): the hex of the
/// unit model under the point, else the terrain hex. Badges are no target.
///
/// # Errors
///
/// When the scene was not built.
pub fn map_target(
    scene: &SessionScene,
    camera: &PickCamera,
    rect: &ClientRect,
    x: f64,
    y: f64,
) -> Result<Option<HexCoord>, String> {
    match scene
        .units()
        .and_then(|u| unit_hex_at(u, camera, rect, (x, y)))
    {
        Some(hex) => Ok(Some(hex)),
        None => scene.pick_hex(camera, rect, x, y),
    }
}

/// The badge part of the canvas `mousemove` (`main.ts:32260-32266`; `point` in
/// physical window pixels) and `mouseleave` (`:32346-32349`; `None`). Returns
/// `true` when a badge changed and the frame must be redrawn.
///
/// # Errors
///
/// When a badge cannot be laid out or the scene was not built.
pub fn hover_badge(
    scene: Option<&mut SessionScene>,
    rig: &CameraRig,
    point: Option<(f64, f64)>,
) -> Result<bool, String> {
    let Some(scene) = scene else {
        return Ok(false);
    };
    let city = match (point, rig.pick_camera()) {
        (Some((x, y)), Some(camera)) => {
            scene.badge_city_at(&camera, &rig.client_rect(), rig.css_point(x, y))?
        }
        _ => None,
    };
    scene.set_hover_badge(city)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
    use crate::gpu3d::camera::WindowInput;
    use crate::gpu3d::pacing::{FramePlan, LoopState};
    use crate::gpu3d::runtime::{
        test_map_input, test_open_battle, test_scene, test_scene_mut, test_world, World,
    };
    use civ_renderer::gpu::{
        project_to_pixel, unit_batches, GpuContext, GpuError, MeshBatch, SharedBatch,
    };
    use civ_view_model::{CityBadgeDto, CityId};
    use std::sync::{Arc, Mutex};

    type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

    /// Cities of the save put on other hexes: (index, q, r).
    type Moved = &'static [(usize, u16, u16)];

    const W: u32 = 1280;
    const H: u32 = 800;
    const RZYM: &str = "1";
    const OSTIA: &str = "2";
    const POMPEJE: &str = "4";

    /// The map window over a default session after the first city. The badge
    /// geometry of the tests is read from the batches a frame draws.
    struct Window {
        engine: SharedEngine,
        world: World,
        rig: CameraRig,
        state: LoopState,
    }

    fn send(engine: &SharedEngine, cmd: EngineCommand) -> crate::bridge::BridgeResponse {
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new("gpu3d-badges", cmd))
            .expect("command")
            .response
    }

    fn quad_corner(b: &MeshBatch, i: usize) -> [f64; 3] {
        let m = b.matrices[0];
        [0, 1, 2].map(|k| f64::from(b.positions[i * 3 + k]) + f64::from(m[12 + k]))
    }

    impl Window {
        /// The default session, with the cities of `moved` moved.
        fn new(scale: f64, moved: Moved) -> Self {
            let engine: SharedEngine =
                Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
            let create = EngineCommand::CreateSession {
                params: Default::default(),
            };
            let mut generation = send(&engine, create).session_generation;
            send(&engine, EngineCommand::FoundFirstCity { position: None });
            if !moved.is_empty() {
                let save = send(&engine, EngineCommand::SaveGame)
                    .save_game
                    .expect("save");
                let mut json: serde_json::Value = serde_json::from_str(&save).expect("json");
                for list in ["/state/cities", "/playable/state/cities"] {
                    let cities = json.pointer_mut(list).expect("cities");
                    for &(index, x, y) in moved {
                        cities[index]["position"] = serde_json::json!({ "x": x, "y": y });
                    }
                }
                let load = EngineCommand::LoadGame {
                    save: json.to_string(),
                };
                generation = send(&engine, load).session_generation;
            }
            let generation = generation.expect("generation");
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
            let (mw, mh) = scene.map_size();
            let mut rig = CameraRig::new(W, H);
            rig.apply(&WindowInput::ScaleFactor { scale });
            rig.set_map(mw, mh, generation);
            Self {
                engine,
                world: test_world(scene),
                rig,
                state: LoopState::new(W, H),
            }
        }

        fn scene(&self) -> &SessionScene {
            test_scene(&self.world)
        }

        fn hex_of(&self, city: &str) -> HexCoord {
            let cities = &self.scene().last_frame().expect("frame").cities;
            let c = cities.iter().find(|c| c.id.to_string() == city);
            let h = c.expect("city").hex;
            HexCoord::new(h.q, h.r)
        }

        fn look_at(&mut self, city: &str, dist: f64) {
            let h = self.hex_of(city);
            self.rig.apply(&WindowInput::FocusHex {
                q: h.q,
                r: h.r,
                dist: Some(dist),
            });
            let dist = self.rig.focus_state().expect("focus").dist;
            test_scene_mut(&mut self.world)
                .set_badge_zoom_lod(dist)
                .expect("lod");
        }

        fn camera(&self) -> PickCamera {
            self.rig.pick_camera().expect("camera")
        }

        /// The badge batches of the next frame (`World::render`).
        fn badges(&mut self) -> Vec<SharedBatch> {
            let camera = self.camera();
            test_scene_mut(&mut self.world)
                .label_batches(&camera, W, H)
                .expect("labels")
        }

        /// Which of two badges the renderer draws later (over the other).
        fn drawn_last(&mut self, a: &str, b: &str) -> String {
            let view_proj = self.rig.view_proj().expect("camera");
            let badges = self.badges();
            let order = civ_renderer::gpu::draw::draw_order(&badges, &view_proj);
            let mut ids = order
                .iter()
                .rev()
                .map(|&i| &badges[i].label["badge:".len()..]);
            ids.find(|id| *id == a || *id == b)
                .expect("badge")
                .to_owned()
        }

        /// `[left, top, right, bottom]` in physical pixels of the drawn badge.
        fn badge_px(&mut self, city: &str) -> [f64; 4] {
            let camera = self.camera();
            let label = format!("badge:{city}");
            let batches = self.badges();
            let b = batches
                .iter()
                .find(|b| b.label == label)
                .expect("drawn badge");
            let mut r = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
            for i in 0..4 {
                let [x, y, z] = quad_corner(b, i);
                let p = project_to_pixel(Vec3::new(x, y, z), &camera, W, H).expect("on screen");
                r = [
                    r[0].min(p[0]),
                    r[1].min(p[1]),
                    r[2].max(p[0]),
                    r[3].max(p[1]),
                ];
            }
            r
        }

        fn input(&mut self, input: &WindowInput) {
            self.state.frame_ready();
            self.rig.apply(input);
            test_map_input(
                &mut self.world,
                &self.engine,
                &self.rig,
                &mut self.state,
                input,
            );
        }

        /// Moves the cursor and returns the city whose badge is expanded.
        fn hover(&mut self, x: f64, y: f64) -> Option<String> {
            self.input(&WindowInput::MouseMove { x, y });
            self.expanded()
        }

        fn expanded(&self) -> Option<String> {
            let on: Vec<&str> = self
                .scene()
                .badges()
                .chips()
                .iter()
                .filter(|c| c.input.hover_expanded)
                .map(|c| c.city_id.as_str())
                .collect();
            assert!(on.len() <= 1, "more than one badge expanded: {on:?}");
            on.first().map(|s| (*s).to_owned())
        }

        /// The terrain hex under a physical pixel, badges and units ignored.
        fn terrain_at(&self, x: f64, y: f64) -> Option<HexCoord> {
            let (cx, cy) = self.rig.css_point(x, y);
            self.scene()
                .pick_hex(&self.camera(), &self.rig.client_rect(), cx, cy)
                .expect("pick")
        }

        fn select_unit_away_from(&mut self, city: &str) {
            let unit = self.scene().last_frame().expect("frame").units[0].id.get();
            assert_ne!(self.hex_of(city), self.hex_of(RZYM));
            send(&self.engine, EngineCommand::SelectUnit { unit_id: unit });
            test_scene_mut(&mut self.world).refresh().expect("refresh");
        }
    }

    fn producing(b: &mut CityBadgeDto) {
        b.prod_active = true;
        b.prod_item_name = Some("Koszary legionowe".into());
        b.prod_category_label = Some("Budynek".into());
    }

    /// Centre and both sides of every edge of the drawn badge, two zooms and
    /// two display scales; leaving the badge or the window collapses it.
    #[test]
    fn hover_hits_exactly_the_drawn_badge_at_every_zoom_and_scale() {
        for scale in [1.0, 1.5] {
            let mut w = Window::new(scale, &[]);
            let mut widths = Vec::new();
            for dist in [7.0, 26.0] {
                w.look_at(OSTIA, dist);
                let [l, t, r, b] = w.badge_px(OSTIA);
                let (cx, cy) = ((l + r) / 2.0, (t + b) / 2.0);
                eprintln!("scale {scale} dist {dist}: badge px {l:.1} {t:.1} {r:.1} {b:.1}");
                widths.push(r - l);
                let ostia = Some(OSTIA.to_owned());
                assert_eq!(w.hover(cx, cy), ostia, "centre");
                assert_eq!(w.state.plan(), FramePlan::Redraw, "badge repainted");
                w.input(&WindowInput::MouseMove { x: cx + 1.0, y: cy });
                assert_eq!(w.state.plan(), FramePlan::Present, "same badge: no redraw");
                for (name, inside, outside) in [
                    ("left", (l + 0.7, cy), (l - 0.7, cy)),
                    ("right", (r - 0.7, cy), (r + 0.7, cy)),
                    ("top", (cx, t + 0.7), (cx, t - 0.7)),
                    ("bottom", (cx, b - 0.7), (cx, b + 0.7)),
                ] {
                    assert_eq!(w.hover(inside.0, inside.1), ostia, "inside {name}");
                    assert_eq!(w.hover(outside.0, outside.1), None, "outside {name}");
                    assert_eq!(w.state.plan(), FramePlan::Redraw, "badge collapsed");
                }
                assert_eq!(w.hover(cx, cy), ostia);
                w.input(&WindowInput::CursorLeft);
                assert_eq!(w.expanded(), None, "mouseleave");
                assert_eq!(w.state.plan(), FramePlan::Redraw);
            }
            assert!(widths[0] > 2.0 * widths[1], "zoom scales the hit area");
        }
    }

    /// R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224: under the city panel no
    /// badge is drawn and none takes the cursor (`isWorldMapUnitMode`,
    /// `main.ts:6734`, `:32261`); the hex behind it does.
    #[test]
    fn a_badge_hidden_by_the_city_panel_is_no_target() {
        let mut w = Window::new(1.0, &[]);
        w.select_unit_away_from(OSTIA);
        w.look_at(OSTIA, 10.0);
        let [l, t, r, b] = w.badge_px(OSTIA);
        let (x, y) = ((l + r) / 2.0, (t + b) / 2.0);
        let generation = w.scene().generation();
        let panel = |city: serde_json::Value| {
            let ui = serde_json::json!({
                "kind": "mapUi", "sessionGeneration": generation, "borders": true,
                "tradeRoutes": true, "workers": true, "cityPanel": city,
                "buildMode": { "kind": "off" },
            });
            crate::gpu3d::parse_input(crate::gpu3d::UI_WINDOW_LABEL, ui).expect("state")
        };
        assert_eq!(w.hover(x, y).as_deref(), Some(OSTIA));
        w.input(&panel(1.into()));
        assert!(!w.badges().iter().any(|b| b.label.starts_with("badge:")));
        assert_eq!(w.hover(x + 1.0, y), None);
        let (camera, rect) = (w.camera(), w.rig.client_rect());
        let behind = map_target(w.scene(), &camera, &rect, x + 1.0, y).expect("pick");
        assert!(behind.is_some() && w.scene().hover_hex() == behind);
        w.input(&panel(serde_json::Value::Null));
        assert_eq!(w.expanded(), None, "until the cursor moves");
        assert_eq!(w.hover(x, y).as_deref(), Some(OSTIA));
    }

    /// A badge wider and higher than its hex: over the neighbour hex the
    /// badge of the city is expanded, while the map target (route preview,
    /// the hex of a web click) is the hex behind the badge.
    #[test]
    fn badge_beyond_its_hex_expands_the_city_and_keeps_the_map_target_behind() {
        let mut w = Window::new(1.5, &[]);
        w.select_unit_away_from(OSTIA);
        w.look_at(OSTIA, 10.0);
        let [l, t, r, b] = w.badge_px(OSTIA);
        let city = w.hex_of(OSTIA);
        let mut beyond = 0;
        for (x, y) in [(l + 2.0, t + 2.0), (r - 2.0, t + 2.0), (l + 2.0, b - 2.0)] {
            let behind = w.terrain_at(x, y).expect("map under the badge");
            beyond += usize::from(behind != city);
            assert_eq!(w.hover(x, y).as_deref(), Some(OSTIA));
            assert_eq!(w.scene().hover_hex(), Some(behind), "badge is no target");
        }
        assert!(beyond >= 2, "badge reaches over neighbour hexes: {beyond}");
    }

    /// Two overlapping badges: the one the frame draws last (on top) wins, in
    /// front, behind and on the same depth; outside the overlap each answers
    /// for itself.
    #[test]
    fn overlapping_badges_give_the_one_on_top() {
        // (moved cities, left badge, right badge); hexes 122,64 and 123,64
        // have different heights, 126,63 and 127,63 the same one.
        let cases: [(Moved, &str, &str); 3] = [
            (&[(1, 122, 64), (3, 123, 64)], OSTIA, POMPEJE),
            (&[(1, 123, 64), (3, 122, 64)], POMPEJE, OSTIA),
            (&[(3, 127, 63)], RZYM, POMPEJE),
        ];
        let mut tops = Vec::new();
        for (moved, left, right) in cases {
            let mut w = Window::new(1.0, moved);
            for dist in [8.0, 20.0] {
                w.look_at(left, dist);
                let (a, b) = (w.badge_px(left), w.badge_px(right));
                let (x0, x1) = (b[0], a[2]);
                let cy = (a[1].max(b[1]) + a[3].min(b[3])) / 2.0;
                assert!(a[0] < x0 && x0 + 4.0 < x1 && x1 < b[2], "{a:?} {b:?}");
                assert!(a[1].max(b[1]) + 4.0 < a[3].min(b[3]), "{a:?} {b:?}");
                for fx in [0.1, 0.5, 0.9] {
                    let top = w.drawn_last(left, right);
                    let hit = w.hover(x0 + (x1 - x0) * fx, cy);
                    assert_eq!(hit, Some(top.clone()), "{moved:?} {dist} at {fx}");
                    tops.push(top == left);
                }
                assert_eq!(w.hover(a[0] + 2.0, cy).as_deref(), Some(left));
                assert_eq!(w.hover(b[2] - 2.0, cy).as_deref(), Some(right));
            }
        }
        eprintln!("left badge on top: {tops:?}");
        assert!(tops.contains(&true) && tops.contains(&false));
    }

    /// Every pixel a rendered frame paints for a badge expands that city.
    #[test]
    fn every_painted_badge_pixel_is_a_hit() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(e @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [gpu3d badge pixels]: no GPU adapter ({e})");
                return;
            }
            Err(e) => panic!("{e}"),
        };
        let mut w = Window::new(1.5, &[]);
        w.look_at(OSTIA, 12.0);
        let camera = w.camera();
        let mut badges = w.badges();
        badges.retain(|b| b.label == format!("badge:{OSTIA}"));
        let frame = |objects: &[SharedBatch]| {
            w.scene()
                .render(&ctx, W, H, objects, &camera)
                .expect("frame")
        };
        let (with, without) = (frame(&badges), frame(&[]));
        let mut painted = Vec::new();
        for y in 0..H {
            for x in 0..W {
                if with.pixel(x, y) != without.pixel(x, y) {
                    painted.push((x, y));
                }
            }
        }
        eprintln!("badge pixels: {}", painted.len());
        assert!(painted.len() > 1000, "badge painted");
        for &(x, y) in painted.iter().step_by(37) {
            let hit = w.hover(f64::from(x) + 0.5, f64::from(y) + 0.5);
            assert_eq!(hit.as_deref(), Some(OSTIA), "painted pixel {x},{y}");
        }
    }

    /// The effect of the hover on the drawn frame: with a production item the
    /// badge under the cursor (and only that one) grows by the item name; the
    /// hover survives a state refresh. A fog-hidden city has no badge.
    #[test]
    fn hovered_badge_shows_its_production_until_the_cursor_leaves() {
        let mut w = Window::new(1.0, &[]);
        let hidden: Vec<CityId> = {
            let frame = w.scene().last_frame().expect("frame");
            let fogged = frame.cities.iter().filter(|c| !c.fog_visible);
            fogged.map(|c| c.id).collect()
        };
        assert!(!hidden.is_empty());
        let scene = test_scene_mut(&mut w.world);
        scene.test_badge = Some(producing);
        scene.refresh().expect("refresh");
        w.look_at(OSTIA, 12.0);
        let texture = |w: &mut Window, id: &str| {
            let label = format!("badge:{id}");
            let drawn = w.badges().into_iter().find(|b| b.label == label);
            let t = drawn.expect("badge").texture.clone().expect("canvas");
            (t.width, t.height)
        };
        let plain = w.badge_px(OSTIA);
        let (plain_tex, other_tex) = (texture(&mut w, OSTIA), texture(&mut w, POMPEJE));
        let (cx, cy) = ((plain[0] + plain[2]) / 2.0, (plain[1] + plain[3]) / 2.0);
        assert_eq!(w.hover(cx, cy).as_deref(), Some(OSTIA));
        let open = w.badge_px(OSTIA);
        let open_tex = texture(&mut w, OSTIA);
        eprintln!("canvas {plain_tex:?} -> {open_tex:?}, px {plain:?} -> {open:?}");
        assert!(open_tex.1 > plain_tex.1, "detail row painted");
        assert_eq!(texture(&mut w, POMPEJE), other_tex, "only the hovered one");
        test_scene_mut(&mut w.world).refresh().expect("refresh");
        assert_eq!(w.badge_px(OSTIA), open, "refresh keeps the hover");
        // The world height is fixed (0.52), so the taller canvas is drawn
        // narrower and the next move tests the new quad, as on the web.
        assert!(open[2] + 4.0 < plain[2]);
        assert_eq!(w.hover(open[2] - 1.0, cy).as_deref(), Some(OSTIA));
        assert_eq!(w.hover(open[2] + 1.0, cy), None);
        assert_eq!(w.hover(cx, cy).as_deref(), Some(OSTIA));
        w.input(&WindowInput::CursorLeft);
        assert_eq!(w.badge_px(OSTIA), plain);
        let drawn = w.badges();
        for id in hidden {
            assert!(!drawn.iter().any(|b| b.label == format!("badge:{id}")));
        }
    }

    /// `statTexCache`: a hover keeps the painted canvas of the other state (no
    /// repaint on the way back); the next state sync frees every canvas no
    /// badge shows (`pruneUnusedStatChipTextures`, `cities.ts:626-637`).
    #[test]
    fn hover_textures_are_kept_until_the_next_sync_frees_them() {
        let mut w = Window::new(1.0, &[]);
        let scene = test_scene_mut(&mut w.world);
        scene.test_badge = Some(producing);
        scene.refresh().expect("refresh");
        w.look_at(OSTIA, 12.0);
        let [l, t, r, b] = w.badge_px(OSTIA);
        let (cx, cy) = ((l + r) / 2.0, (t + b) / 2.0);
        let drawn = w.badges().len();
        let plain = w.scene().badge_texture_keys();
        assert_eq!(plain.len(), drawn, "one canvas per drawn badge");
        assert_eq!(w.hover(cx, cy).as_deref(), Some(OSTIA));
        w.badges();
        let both = w.scene().badge_texture_keys();
        assert_eq!(both.len(), drawn + 1, "expanded canvas added");
        assert!(plain.iter().all(|k| both.contains(k)), "plain one kept");
        w.input(&WindowInput::CursorLeft);
        w.badges();
        assert_eq!(w.scene().badge_texture_keys(), both, "leaving keeps both");
        test_scene_mut(&mut w.world).refresh().expect("refresh");
        assert_eq!(w.scene().badge_texture_keys(), plain, "sync frees it");
    }

    /// A battle over the map (`isWorldMapUnitMode() === false`): the first
    /// cursor event drops the hover and no badge is picked.
    #[test]
    fn no_badge_is_hovered_under_a_battle() {
        let mut w = Window::new(1.0, &[]);
        w.look_at(OSTIA, 12.0);
        let [l, t, r, b] = w.badge_px(OSTIA);
        let (cx, cy) = ((l + r) / 2.0, (t + b) / 2.0);
        assert_eq!(w.hover(cx, cy).as_deref(), Some(OSTIA));
        let (cols, rows) = (
            civ_renderer::battle::field::BF_COLS,
            civ_renderer::battle::field::BF_ROWS,
        );
        let tiles = vec![0; usize::try_from(cols * rows).expect("grid")];
        let battle = serde_json::from_value(serde_json::json!({ "setup": {
            "grid": { "cols": cols, "rows": rows, "tiles": tiles },
            "desertPalette": false, "siege": false, "siegeCiv": "", "deploy": null,
            "playerSide": civ_view_model::BattleSide::Atk, "units": [],
            "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
        }}));
        test_open_battle(&mut w.world, &battle.expect("battle"));
        assert_eq!(w.hover(cx, cy), None);
    }

    /// A new `mapDetailQuality` rebuilds the scene (web `buildScene`); the
    /// badge under the still cursor stays expanded (`statChipHoverCityId`).
    #[test]
    fn hover_survives_a_quality_rebuild() {
        use civ_renderer::core::map_style::QualityTier;
        let mut w = Window::new(1.0, &[]);
        w.look_at(OSTIA, 12.0);
        let [l, t, r, b] = w.badge_px(OSTIA);
        let hit = w.hover((l + r) / 2.0, (t + b) / 2.0);
        assert_eq!(hit.as_deref(), Some(OSTIA));
        let (render, detail) = {
            let q = w.scene().quality();
            (q.render_quality, q.map_detail_quality)
        };
        let other = [QualityTier::Low, QualityTier::High]
            .into_iter()
            .find(|q| *q != detail)
            .expect("another tier");
        let scene = test_scene_mut(&mut w.world);
        assert_eq!(scene.set_quality(render, other), Ok(true));
        assert_eq!(w.expanded().as_deref(), Some(OSTIA));
    }

    /// `pickMapTarget`: a unit model standing in a city wins over the terrain
    /// behind it. The point is the middle of a drawn unit triangle.
    #[test]
    fn unit_model_wins_over_the_hex_behind_it() {
        let mut w = Window::new(1.5, &[]);
        w.select_unit_away_from(OSTIA);
        w.look_at(OSTIA, 8.0);
        let city = w.hex_of(OSTIA);
        let camera = w.camera();
        let units = w.scene().units().expect("units");
        let token = units
            .tokens()
            .find(|t| t.hex == city)
            .expect("unit in Ostia");
        let label = format!("unit:{}#", token.id);
        let mut found = None;
        for b in unit_batches(units)
            .iter()
            .filter(|b| b.label.starts_with(&label))
        {
            let world = Mat4::from_f32(&b.matrices[0]);
            for tri in b.indices.as_chunks::<3>().0 {
                let mut mid = Vec3::new(0.0, 0.0, 0.0);
                for &i in tri {
                    let i = usize::try_from(i).expect("index") * 3;
                    let v = Vec3::new(
                        b.positions[i].into(),
                        b.positions[i + 1].into(),
                        b.positions[i + 2].into(),
                    );
                    mid = mid.add_vec(v.apply_matrix4(&world).scale(1.0 / 3.0));
                }
                let Some([x, y]) = project_to_pixel(mid, &camera, W, H) else {
                    continue;
                };
                if w.terrain_at(x, y) != Some(city) {
                    found = Some((x, y));
                }
            }
        }
        let (x, y) = found.expect("a part of the unit over another hex");
        let behind = w.terrain_at(x, y);
        w.hover(x, y);
        eprintln!("unit over {behind:?}, target {:?}", w.scene().hover_hex());
        assert_eq!(w.scene().hover_hex(), Some(city));
    }
}

#[cfg(test)]
mod stars_tests {
    use super::*;
    use civ_renderer::gpu::{BatchMaterial, MeshBatch};
    use std::sync::Arc;

    /// A one-triangle batch `label` with the corners `tri` in local space,
    /// moved by `at` (its only instance), culled by `side`.
    fn star(label: &str, tri: [[f32; 3]; 3], at: [f32; 3], side: FaceSide) -> SharedBatch {
        let mut m = [0.0f32; 16];
        m[0] = 1.0;
        m[5] = 1.0;
        m[10] = 1.0;
        m[15] = 1.0;
        m[12] = at[0];
        m[13] = at[1];
        m[14] = at[2];
        let mut material = BatchMaterial::lambert_flat();
        material.side = side;
        Arc::new(MeshBatch {
            label: label.to_owned(),
            positions: tri.concat(),
            vertex_colors: Vec::new(),
            normals: Vec::new(),
            uvs: Vec::new(),
            indices: vec![0, 1, 2],
            topology: BatchTopology::Triangles,
            texture: None,
            matrices: vec![m],
            colors: vec![[1.0; 3]],
            material,
            render_order: 0,
            group_order: 0,
            sort_center: None,
            sort_point: None,
        })
    }

    /// Counter-clockwise seen from above: its normal is +z.
    const UP: [[f32; 3]; 3] = [[-1.0, -1.0, 0.0], [1.0, -1.0, 0.0], [0.0, 1.0, 0.0]];

    /// A ray from above at `(x, y)` pointing down.
    fn down(x: f64, y: f64) -> Ray {
        Ray {
            origin: Vec3::new(x, y, 10.0),
            direction: Vec3::new(0.0, 0.0, -1.0),
        }
    }

    #[test]
    fn the_label_carries_the_unit_id_of_the_stars_only() {
        assert_eq!(stars_unit_id("stars:42/1"), Some(42));
        assert_eq!(stars_unit_id("stars:7#3"), Some(7));
        assert_eq!(stars_unit_id("barracks:7/1"), None);
        assert_eq!(stars_unit_id("stars:x/1"), None);
    }

    #[test]
    fn a_star_is_hit_where_it_is_drawn_and_nowhere_else() {
        let list = [star("stars:42/1", UP, [0.0; 3], FaceSide::Front)];
        assert_eq!(stars_hit(&list, &down(0.0, 0.0)), Some(42));
        assert_eq!(stars_hit(&list, &down(5.0, 5.0)), None);
    }

    #[test]
    fn the_instance_matrix_moves_the_hit() {
        let list = [star("stars:42/1", UP, [5.0, 0.0, 0.0], FaceSide::Front)];
        assert_eq!(stars_hit(&list, &down(0.0, 0.0)), None);
        assert_eq!(stars_hit(&list, &down(5.0, 0.0)), Some(42));
    }

    #[test]
    fn the_face_side_decides_whether_the_back_is_hit() {
        let turned = [UP[0], UP[2], UP[1]];
        let front = [star("stars:1/1", turned, [0.0; 3], FaceSide::Front)];
        assert_eq!(stars_hit(&front, &down(0.0, 0.0)), None);
        let back = [star("stars:1/1", turned, [0.0; 3], FaceSide::Back)];
        assert_eq!(stars_hit(&back, &down(0.0, 0.0)), Some(1));
        let double = [star("stars:1/1", turned, [0.0; 3], FaceSide::Double)];
        assert_eq!(stars_hit(&double, &down(0.0, 0.0)), Some(1));
    }

    #[test]
    fn the_nearest_star_wins_and_a_tie_goes_to_the_later_batch() {
        let far = star("stars:1/1", UP, [0.0, 0.0, -5.0], FaceSide::Front);
        let near = star("stars:2/1", UP, [0.0; 3], FaceSide::Front);
        let same = star("stars:3/1", UP, [0.0; 3], FaceSide::Front);
        assert_eq!(stars_hit(&[far, near.clone()], &down(0.0, 0.0)), Some(2));
        assert_eq!(stars_hit(&[near, same], &down(0.0, 0.0)), Some(3));
    }

    #[test]
    fn other_batches_are_no_star() {
        let list = [star("barracks:42/1", UP, [0.0; 3], FaceSide::Front)];
        assert_eq!(stars_hit(&list, &down(0.0, 0.0)), None);
    }
}
