//! Build mode of the map window (R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224;
//! web `main.ts` @ `07d2fbd72`).
//!
//! `main` owns the build panel, so it tells the window which mode is on: the
//! field `buildMode` of [`super::map_ui::MapUi`] ->
//! [`super::scene::SessionScene::set_map_ui`]. The hex under the cursor is
//! known here. Without a mode the window draws nothing of this module.
//!
//! | mode | hexes shown | ghost under the cursor |
//! |---|---|---|
//! | [`BuildMode::Off`], [`BuildMode::Open`] | none | none |
//! | [`BuildMode::City`] | discs 0.35 | city: allowed 0.52 green, not allowed 0.32 red, none outside the start reveal |
//! | [`BuildMode::Wonder`], any key (`:5210-5214`) | discs 0.35 | none (only the HTML chip) |
//! | [`BuildMode::Improvement`] | discs 0.42 | 0.52 green on a shown hex, else none |
//! | same, a deposit mine | light blue layer INSTEAD of the discs | as above |
//!
//! - The hexes come with the engine frame (`refreshBuildHighlight`,
//!   `:16351-16396`): asked for on a change of the mode, never on a cursor move.
//! - The discs are part of the unit overlays; the mine layer
//!   (`refreshMineEligibleOverlay`, `:15555-15564`) and the ghost
//!   (`handleBuildModeHover`, `:15863-15915`) are drawn from here.
//! - A ghost is built when the hex or the thing to build changes. As in the web
//!   a new choice in the panel leaves the old ghost until the next cursor move,
//!   and so does the cursor leaving the canvas (`mouseleave`, `:15918-15922`,
//!   hides only the chip); leaving the map or the mode removes it.
//! - The city panel hides none of it by itself: opening it ends the build mode
//!   (`dismissMapOverlayModes`, `:7156`, `:7208`), so `main` sends both at once.

use std::sync::Mutex;

use civ_client::{
    in_build_mode, BuildMode as ClientBuildMode, ClientError, RenderClient, RenderSource,
};
use civ_engine::domain::auto_improvements::relief_preserving::preserves_hill_relief;
use civ_engine::domain::start_reveal::StartRevealContext;
use civ_engine::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use civ_engine::domain::turn_war_inputs::HUMAN_OWNER_ID;
use civ_renderer::core::bronze::ikona_id_to_bronze_civ;
use civ_renderer::gpu::{ghost_batches, overlay_group_batches, share, SharedBatch};
use civ_renderer::improvements::ghost::{city_ghost, improvement_ghost};
use civ_renderer::improvements::sync::{
    merged_improvement_layers, ExternalInputs, MapObjectsInput,
};
use civ_renderer::models::misc::OverlayGroup;
use civ_renderer::pick::hex::HexCoord;
use civ_view_model::RenderLayersDto;

use super::map_ui::BuildMode;
use crate::bridge::{CivEngineAdapter, EngineBridge};

/// Label prefix of the deposit mine layer.
pub const MINE_LABEL: &str = "mine-eligible";

impl BuildMode {
    /// `buildModeOpen && (foundCityMode || activeImprovementKey ||
    /// activeWonderId)` (`:32273`): the cursor places something.
    #[must_use]
    pub const fn places(&self) -> bool {
        !matches!(self, Self::Off {} | Self::Open {})
    }

    /// Gives the mode to the client, which asks the engine for a new frame.
    pub(super) fn apply<S: RenderSource>(
        &self,
        client: &mut RenderClient<S>,
    ) -> Result<(), ClientError<S::Error>> {
        let panel = ClientBuildMode {
            build_mode_open: true,
            found_city_mode: matches!(self, Self::City {}),
            wonder_active: matches!(self, Self::Wonder { .. }),
        };
        match self {
            Self::Off {} if in_build_mode(&client.ui().frame_ui) => client.exit_build_mode(),
            Self::Off {} => Ok(()),
            Self::Improvement { key } => {
                if !client.ui().frame_ui.build_mode_open {
                    client.set_build_mode(panel)?;
                }
                client.set_active_improvement_key(Some(key.clone()))
            }
            Self::Open {} | Self::City {} | Self::Wonder { .. } => {
                client.set_build_mode(panel)?;
                client.set_active_improvement_key(None)
            }
        }
    }
}

/// The ghost shown (`ghostGroup` / `ghostCityGroup`).
#[derive(Debug)]
struct Ghost {
    hex: HexCoord,
    /// The improvement, `None` = a city (`lastGhostKey`, `lastGhostCityKey`).
    key: Option<String>,
    /// Turn it was built in.
    turn: u32,
    batches: Vec<SharedBatch>,
}

/// The build mode of one [`super::scene::SessionScene`].
#[derive(Debug, Default)]
pub struct BuildView {
    mode: BuildMode,
    /// Cursor hex and frame of the last [`Self::hover`].
    seen: Option<(Option<HexCoord>, u64)>,
    ghost: Option<Ghost>,
    ghost_builds: u64,
    mine: Option<OverlayGroup>,
    mine_batches: Vec<SharedBatch>,
    mine_builds: u64,
}

impl BuildView {
    /// The mode in use.
    #[must_use]
    pub const fn mode(&self) -> &BuildMode {
        &self.mode
    }

    /// How many times a ghost and the mine layer were built (diagnostics).
    #[must_use]
    pub const fn builds(&self) -> (u64, u64) {
        (self.ghost_builds, self.mine_builds)
    }

    /// The mode after [`BuildMode::apply`]; closing removes the ghost at once
    /// (`clearBuildModeVisuals`, `:16399-16403`).
    pub(super) fn set_mode(&mut self, mode: BuildMode) {
        if mode == (BuildMode::Off {}) {
            self.ghost = None;
        }
        self.seen = None;
        self.mode = mode;
    }

    /// `handleBuildModeHover` (`:15863-15915`) for the hex under the cursor
    /// (`None` = off the map) on frame number `applied`; `true` when the ghost
    /// changed. The same hex on the same frame does nothing.
    pub(super) fn hover(
        &mut self,
        hex: Option<HexCoord>,
        (frame, applied): (&RenderLayersDto, u64),
        objects: &MapObjectsInput,
        engine: &Mutex<EngineBridge<CivEngineAdapter>>,
    ) -> Result<bool, String> {
        if !self.mode.places() || self.seen == Some((hex, applied)) {
            return Ok(false);
        }
        let shown = |h: HexCoord| {
            let hexes = &frame.overlays.build_highlight.hexes;
            hexes.iter().any(|s| (s.q, s.r) == (h.q, h.r))
        };
        let same = |ghost: &Option<Ghost>, h: HexCoord, key: Option<&str>| {
            ghost
                .as_ref()
                .is_some_and(|g| g.hex == h && g.key.as_deref() == key)
        };
        let had = self.ghost.is_some();
        let input = hex.and_then(|h| objects.hex((h.q, h.r)).map(|input| (h, input)));
        let ghost = match (&self.mode, input) {
            (BuildMode::City {}, Some((h, input))) => {
                let engine = engine.lock().map_err(|_| "engine lock poisoned")?;
                match city_of(engine.adapter(), h)? {
                    None => None,
                    // `newKey === lastGhostCityKey` (`:15848`): also when the
                    // hex has become free or taken since.
                    Some(_) if same(&self.ghost, h, None) => {
                        self.seen = Some((hex, applied));
                        return Ok(false);
                    }
                    Some((era, civ)) => {
                        let ok = shown(h);
                        let g = city_ghost(era, civ, h, input.terrain, ok);
                        let name = format!("city-{}@{},{}", if ok { "ok" } else { "no" }, h.q, h.r);
                        Some((h, None, ghost_batches(&g, &name)))
                    }
                }
            }
            (BuildMode::Improvement { key }, Some((h, input))) => {
                // `newKey === lastGhostKey` (`:15820`). An improvement ordered
                // here this turn is not in the list any more, but can be taken
                // back: the web keeps its ghost until the cursor leaves.
                let turn = self.ghost.as_ref().map(|g| g.turn);
                if same(&self.ghost, h, Some(key)) && (shown(h) || turn == Some(frame.turn)) {
                    self.seen = Some((hex, applied));
                    return Ok(false);
                }
                shown(h).then(|| {
                    let mut layers = merged_improvement_layers(input);
                    if !layers.contains(key) {
                        layers.push(key.clone());
                    }
                    let relief = preserves_hill_relief(&layers).then_some((h.q, h.r));
                    // `improvement_ghost` reads only the relief rule.
                    let rules = ExternalInputs {
                        show_resource_deposit_overlay: false,
                        lama_deposit_visible: false,
                        zloze_hidden: Default::default(),
                        deposit_overlay_suppressed: Default::default(),
                        preserves_hill_relief: relief.into_iter().collect(),
                    };
                    let g = improvement_ghost(input, key, objects.seed, &rules);
                    let batches = ghost_batches(&g, &format!("{key}@{},{}", h.q, h.r));
                    (h, Some(key.clone()), batches)
                })
            }
            _ => None,
        };
        self.seen = Some((hex, applied));
        self.ghost_builds += u64::from(ghost.is_some());
        self.ghost = ghost.map(|(hex, key, batches)| Ghost {
            hex,
            key,
            turn: frame.turn,
            batches: share(batches),
        });
        Ok(had || self.ghost.is_some())
    }

    /// The mine layer `mine` of the last frame, converted when it changed, and
    /// the ghost: the same batches in every frame until one of them changes.
    pub(super) fn batches(&mut self, mine: Option<&OverlayGroup>) -> Vec<SharedBatch> {
        if self.mine.as_ref() != mine {
            self.mine_batches =
                mine.map_or_else(Vec::new, |g| share(overlay_group_batches(g, MINE_LABEL)));
            self.mine_builds += u64::from(mine.is_some());
            self.mine = mine.cloned();
        }
        let ghost = self.ghost.iter().flat_map(|g| &g.batches);
        self.mine_batches.iter().chain(ghost).cloned().collect()
    }
}

/// Era and style of the city ghost on `hex`, `None` outside the start reveal
/// (`isInStartReveal`, `:12886-12895`). Both are of `player`, the main seat
/// (`player.era`, `playerBronzeCiv`, `:15708-15710`, `:15854`).
fn city_of(
    adapter: &CivEngineAdapter,
    hex: HexCoord,
) -> Result<Option<(f64, civ_renderer::core::bronze::BronzeCiv)>, String> {
    let state = adapter.state();
    let fog = adapter.fog_session();
    let start = fog.player_start_hex_by_owner.get(&fog.active_seat);
    let reveal = StartRevealContext {
        awaiting_first_city: state.is_awaiting_first_city(fog.active_seat),
        player_start_hex: start.map(|&(q, r)| (f64::from(q), f64::from(r))),
        start_reveal_radius: fog.start_reveal_radius,
    };
    if !reveal.is_in_start_reveal(f64::from(hex.q), f64::from(hex.r)) {
        return Ok(None);
    }
    let facts = owner_era_facts(state);
    let start_era = game_start_era(&state.params.epoch_id);
    let (era, _) = empire_epoch_for_owner(HUMAN_OWNER_ID, &facts, start_era)
        .map_err(|e| format!("player era: {e}"))?;
    let is_main = |id: u64| i64::try_from(id) == Ok(HUMAN_OWNER_ID);
    let player = state.players.iter().find(|p| is_main(p.id.get()));
    let civ = player.map_or("", |p| p.civilization.as_str());
    Ok(Some((era, ikona_id_to_bronze_civ(civ))))
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use civ_engine::domain::improvement_build::get_improvement_meta;
    use civ_engine::domain::road_network::compute_road_mask;
    use civ_engine::{PlayableGame, StartGameParams};
    use civ_renderer::gpu::{
        wgpu, GpuContext, GpuError, MeshBatch, RgbaImage, SiegeBatchCache, GHOST_LABEL,
        HIGHLIGHT_LABEL,
    };
    use civ_renderer::pick::terrain::Terrain;
    use civ_renderer::terrain::color::Color;
    use civ_view_model::{BuildHighlightKind, FogState};
    use serde_json::{json, Value};

    use super::super::camera::{CameraRig, WindowInput};
    use super::super::map_ui_tests::state;
    use super::super::pacing::{FramePlan, LoopCmd, LoopState};
    use super::super::present::{WindowFrame, TEST_WINDOW_USAGES};
    use super::super::runtime::{
        handle_cmd, pulse_plan, test_draw_is_fresh, test_draw_list, test_open_battle,
        test_reload_world, test_render, test_scene, test_scene_mut, test_world, tick_frame, World,
    };
    use super::super::scene::SessionScene;
    use super::super::{parse_input, UI_WINDOW_LABEL, WINDOW_LABEL};
    use super::*;
    use crate::bridge::{BridgeRequest, EngineCommand};

    const SIZE: (u32, u32) = (640, 400);
    const HUMAN: u64 = 1;
    /// Improvements whose technology the test player knows.
    const KEYS: [&str; 5] = ["farma", "droga", "kamieniolom", "kopalnia_miedzi", "tartak"];

    type Hex = (i32, i32);

    /// The player's first city with technologies and work for [`KEYS`].
    fn game() -> PlayableGame {
        let params = StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        };
        let mut state = PlayableGame::new_with_founded_start_city(params)
            .expect("game")
            .state()
            .clone();
        let techs = KEYS.iter().filter_map(|k| get_improvement_meta(k)?.tech_id);
        let stores = &mut state.stores;
        stores
            .researched_techs_by_owner
            .insert(HUMAN, techs.collect());
        state.economy.praca_pool_by_owner.insert(HUMAN, 1e6);
        PlayableGame::from_state(state)
    }

    /// [`game`] with copper hills next to the city.
    fn game_with_copper() -> PlayableGame {
        use civ_engine::domain::playable::{PlayableHexFeatures, PlayableTerrain};
        let mut state = game().state().clone();
        let city = state.cities[0].position;
        let map = &mut state.map;
        for dx in [1, 2] {
            let (x, y) = (city.x() + dx, city.y());
            let position = civ_engine::domain::types::PositionDto::new(x, y);
            let tile = map.tiles.iter_mut().find(|t| t.position == position);
            tile.expect("tile").terrain = PlayableTerrain::Hills;
            let hexes = &mut map.features.hexes;
            hexes.retain(|h| h.position != position);
            hexes.push(PlayableHexFeatures {
                position,
                river: false,
                river_edges: Vec::new(),
                village: false,
                village_population: 0,
                deposit: Some("miedz".to_owned()),
                deposit_min_era: None,
                overlay_deposit: None,
            });
        }
        PlayableGame::from_state(state)
    }

    /// The window without its surface: one [`Window::frame`] = one iteration
    /// of `thread_main`.
    struct Window {
        engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
        generation: u64,
        world: World,
        rig: CameraRig,
        state: LoopState,
        now: f64,
    }

    impl Window {
        fn new(game: Option<PlayableGame>) -> Self {
            let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
            let params = StartGameParams::default();
            let request = BridgeRequest::new("new", EngineCommand::CreateSession { params });
            let answer = engine.lock().expect("lock").handle(request).expect("new");
            let generation = answer.response.session_generation.expect("generation");
            if let Some(game) = game {
                *engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(game);
            }
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
            let (w, h) = scene.map_size();
            let mut rig = CameraRig::new(SIZE.0, SIZE.1);
            rig.set_map(w, h, generation);
            let world = test_world(scene);
            let mut state = LoopState::new(SIZE.0, SIZE.1);
            state.frame_ready();
            let mut w = Self {
                engine,
                generation,
                world,
                rig,
                state,
                now: 1.0,
            };
            w.frame();
            w
        }

        fn frame(&mut self) -> FramePlan {
            self.now += 0.016;
            let report = &mut |e: String| panic!("{e}");
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            tick_frame(state, world, rig, (0.016, self.now), true, report);
            let plan = pulse_plan(self.state.plan(), &self.world);
            if let FramePlan::Reload { generation } = plan {
                let (world, rig) = (&mut self.world, &mut self.rig);
                test_reload_world(world, rig, &self.engine, generation, self.now);
            }
            if plan != FramePlan::Present {
                self.state.frame_ready();
            }
            assert!(test_draw_is_fresh(&self.world), "stale draw list");
            plan
        }

        fn cmd(&mut self, cmd: LoopCmd) {
            let (state, world, rig) = (&mut self.state, &mut self.world, &mut self.rig);
            handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
        }

        /// `main` sends its build panel through `gpu3d_input`, a frame shows it.
        fn mode(&mut self, mode: Value) {
            self.put(self.generation, mode);
            self.frame();
        }

        fn put(&mut self, generation: u64, mode: Value) {
            self.main_sends(generation, state(&json!({ "buildMode": mode })));
        }

        /// The message `sent` of `main` about the game `generation`.
        fn main_sends(&mut self, generation: u64, mut sent: Value) {
            sent["sessionGeneration"] = json!(generation);
            assert!(parse_input(WINDOW_LABEL, sent.clone()).is_err());
            let input = parse_input(UI_WINDOW_LABEL, sent).expect("a map state");
            self.cmd(LoopCmd::Input(input));
        }

        /// A command of the UI, then the frame that shows its result.
        fn send(&mut self, command: EngineCommand) {
            let request = BridgeRequest::new("ui", command);
            let answer = self.engine.lock().expect("lock").handle(request);
            answer.expect("command");
            let generation = self.generation;
            self.cmd(LoopCmd::SessionChanged { generation });
            self.frame();
        }

        fn scene(&self) -> &SessionScene {
            test_scene(&self.world)
        }

        fn dto(&self) -> &RenderLayersDto {
            self.scene().last_frame().expect("frame")
        }

        /// The cursor moves to window point `(x, y)`.
        fn mouse(&mut self, x: f64, y: f64) {
            self.cmd(LoopCmd::Input(WindowInput::MouseMove { x, y }));
        }

        /// The cursor on `(q, r)`: the camera looks at it, the cursor is in
        /// the middle of the window.
        fn on(&mut self, (q, r): Hex) {
            let dist = Some(9.0);
            self.cmd(LoopCmd::Input(WindowInput::FocusHex { q, r, dist }));
            let (x, y) = (f64::from(SIZE.0) / 2.0, f64::from(SIZE.1) / 2.0);
            assert_eq!(self.pick(x, y), Some(HexCoord::new(q, r)), "aim");
            self.mouse(x, y);
        }

        fn pick(&self, x: f64, y: f64) -> Option<HexCoord> {
            let camera = self.rig.pick_camera().expect("camera");
            let picked = self
                .scene()
                .pick_hex(&camera, &self.rig.client_rect(), x, y);
            picked.expect("pick")
        }

        /// The cursor off the map: the camera looks at the corner hex.
        fn off(&mut self) {
            let (q, r, dist) = (0, 0, Some(30.0));
            self.cmd(LoopCmd::Input(WindowInput::FocusHex { q, r, dist }));
            assert_eq!(self.pick(3.0, 3.0), None, "off the map");
            self.mouse(3.0, 3.0);
        }

        /// What the window draws for the build mode: opacity of the discs,
        /// their hexes, the mine layer, the ghost.
        fn drawn(&mut self) -> Drawn {
            let discs = test_draw_list(&self.world).iter();
            let discs: Vec<_> = discs
                .filter(|b| b.label.starts_with(HIGHLIGHT_LABEL))
                .cloned()
                .collect();
            let marks = test_scene_mut(&mut self.world).build_mode_batches();
            let (mine, ghost): (Vec<_>, Vec<_>) = marks
                .into_iter()
                .partition(|b| b.label.starts_with(MINE_LABEL));
            Drawn { discs, mine, ghost }
        }

        fn shown(&self) -> Vec<Hex> {
            let hexes = &self.dto().overlays.build_highlight.hexes;
            hexes.iter().map(|h| (h.q, h.r)).collect()
        }

        /// The camera reaches `hex` and the cursor there picks it.
        fn aims(&mut self, (q, r): Hex) -> bool {
            let dist = Some(9.0);
            self.cmd(LoopCmd::Input(WindowInput::FocusHex { q, r, dist }));
            let (x, y) = (f64::from(SIZE.0) / 2.0, f64::from(SIZE.1) / 2.0);
            self.pick(x, y) == Some(HexCoord::new(q, r))
        }

        /// A visible hex not shown by the mode, on land.
        fn forbidden(&mut self) -> Hex {
            let shown = self.shown();
            let hexes = self.visible_land();
            let mut hexes = hexes.into_iter().filter(|h| !shown.contains(h));
            hexes.find(|h| self.aims(*h)).expect("forbidden hex")
        }

        fn allowed(&mut self) -> Hex {
            let mut shown = self.shown().into_iter();
            shown.find(|h| self.aims(*h)).expect("a hex to build on")
        }

        fn visible_land(&self) -> Vec<Hex> {
            let input = self.input();
            let fog = &self.dto().fog.state;
            let sea = |t| matches!(t, Terrain::Morze | Terrain::PlytkieMorze);
            input
                .hexes
                .iter()
                .zip(fog)
                .filter(|(h, f)| **f == FogState::Visible && !sea(h.terrain))
                .map(|(h, _)| h.key())
                .collect()
        }

        fn input(&self) -> &MapObjectsInput {
            self.scene().map_objects_input().expect("objects")
        }

        fn builds(&self) -> (u64, u64) {
            self.scene().build_view().builds()
        }
    }

    struct Drawn {
        discs: Vec<SharedBatch>,
        mine: Vec<SharedBatch>,
        ghost: Vec<SharedBatch>,
    }

    impl Drawn {
        fn is_empty(&self) -> bool {
            self.discs.is_empty() && self.mine.is_empty() && self.ghost.is_empty()
        }

        /// One disc of `opacity` on each hex of `hexes`.
        fn assert_discs(&self, hexes: &[Hex], opacity: f32) {
            assert!(!hexes.is_empty(), "hexes of the mode");
            assert!(self.mine.is_empty(), "discs without the mine layer");
            let at = |b: &SharedBatch| (b.matrices[0][12], b.matrices[0][14]);
            let mut got: Vec<_> = self.discs.iter().map(at).collect();
            let mut want: Vec<_> = hexes.iter().map(|h| centre(*h)).collect();
            got.sort_by(|a, b| a.partial_cmp(b).expect("finite"));
            want.sort_by(|a, b| a.partial_cmp(b).expect("finite"));
            assert_eq!(got, want);
            for b in &self.discs {
                assert_eq!(b.material.opacity, opacity);
            }
        }

        /// The ghost `name@q,r` in the look of `applyGhostMaterial(g, valid)`
        /// (`main.ts:15712-15725`); `None` = no ghost.
        fn assert_ghost(&self, ghost: Option<(&str, Hex, bool)>) {
            let Some((name, (q, r), valid)) = ghost else {
                assert!(self.ghost.is_empty(), "no ghost: {}", self.ghost[0].label);
                return;
            };
            let prefix = format!("{GHOST_LABEL}{name}@{q},{r}#");
            assert!(!self.ghost.is_empty(), "ghost {prefix}");
            let (opacity, tint) = if valid {
                (0.52, 0x22_4422)
            } else {
                (0.32, 0x55_2222)
            };
            for b in &self.ghost {
                assert!(b.label.starts_with(&prefix), "{} is {prefix}", b.label);
                assert_eq!(b.material.opacity, opacity);
                assert!(b.material.transparent && !b.material.depth_write);
                assert_eq!(b.material.emissive, Color::from_hex(tint).to_f32());
            }
        }
    }

    /// The batches of `b` ARE those of `a`, not copies of them.
    fn assert_same(a: &[SharedBatch], b: &[SharedBatch]) {
        assert_eq!(a.len(), b.len());
        for (a, b) in a.iter().zip(b) {
            assert!(Arc::ptr_eq(a, b), "{} copied", b.label);
        }
    }

    #[allow(clippy::cast_possible_truncation)]
    fn centre((q, r): Hex) -> (f32, f32) {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        (x as f32, z as f32)
    }

    fn improvement(key: &str) -> Value {
        json!({ "kind": "improvement", "key": key })
    }

    /// `main` leaves the build mode (`exitBuildMode`).
    fn off() -> Value {
        json!({ "kind": "off" })
    }

    fn found_city() -> Value {
        json!({ "kind": "city" })
    }

    /// The table of the module docs before the first city: city × (allowed,
    /// outside the start reveal, off the map).
    #[test]
    fn city_mode_shows_discs_and_a_city_ghost() {
        let mut w = Window::new(None);
        assert!(w.drawn().is_empty(), "no mode, no marks");
        w.mode(found_city());
        let kind = w.dto().overlays.build_highlight.kind;
        assert_eq!(kind, BuildHighlightKind::FoundCity);
        let shown = w.shown();
        let ok = w.allowed();
        w.on(ok);
        let drawn = w.drawn();
        drawn.assert_discs(&shown, 0.35);
        drawn.assert_ghost(Some(("city-ok", ok, true)));

        let start = w.scene().start_focus().expect("start hex");
        let radius = |(q, r): Hex| {
            let (dq, dr) = (q - start.0, r - start.1);
            (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
        };
        let reveal = {
            let engine = w.engine.lock().expect("lock");
            engine.adapter().fog_session().start_reveal_radius
        };
        let all: Vec<Hex> = w.input().hexes.iter().map(|h| h.key()).collect();
        let inside = |h: &Hex| f64::from(radius(*h)) <= reveal;
        let mut far = all.iter().filter(|h| !inside(h));
        let hidden = *far.find(|h| w.aims(**h)).expect("outside the reveal");
        w.on(hidden);
        w.drawn().assert_ghost(None);
        w.on(ok);
        w.off();
        let drawn = w.drawn();
        drawn.assert_ghost(None);
        drawn.assert_discs(&shown, 0.35);

        // The first city ends the mode (`tryFound...` -> `exitBuildMode`).
        w.on(ok);
        let (x, y) = (ok.0.try_into().expect("q"), ok.1.try_into().expect("r"));
        let position = Some(civ_engine::domain::types::PositionDto::new(x, y));
        w.send(EngineCommand::FoundFirstCity { position });
        w.mode(off());
        assert!(w.drawn().is_empty());
    }

    /// Improvement and wonder × (allowed, not allowed, off the map), and the city
    /// that is not allowed.
    #[test]
    fn improvement_mode_shows_its_hexes_and_a_ghost_only_on_them() {
        let mut w = Window::new(Some(game()));
        w.mode(json!({ "kind": "open" }));
        let city = (w.dto().cities[0].hex.q, w.dto().cities[0].hex.r);
        w.on(city);
        assert!(w.drawn().is_empty(), "a panel without a choice");

        w.mode(improvement("farma"));
        let shown = w.shown();
        let ok = w.allowed();
        w.on(ok);
        let drawn = w.drawn();
        drawn.assert_discs(&shown, 0.42);
        drawn.assert_ghost(Some(("farma", ok, true)));
        let bad = w.forbidden();
        w.on(bad);
        w.drawn().assert_ghost(None);
        w.on(ok);
        w.off();
        w.drawn().assert_ghost(None);

        // In a game with cities nothing is outside the start reveal: the hex of
        // the city itself takes no second one.
        w.mode(found_city());
        assert!(!w.shown().contains(&city));
        w.on(city);
        w.drawn().assert_ghost(Some(("city-no", city, false)));

        w.mode(json!({ "kind": "wonder", "key": "piramidy" }));
        let kind = w.dto().overlays.build_highlight.kind;
        assert_eq!(kind, BuildHighlightKind::Wonder);
        let shown = w.shown();
        let ok = w.allowed();
        w.on(ok);
        let drawn = w.drawn();
        drawn.assert_discs(&shown, 0.35);
        drawn.assert_ghost(None);
    }

    /// A deposit mine: the light blue layer on its hexes and not one disc.
    #[test]
    fn mine_mode_replaces_the_discs_with_the_layer() {
        let mut w = Window::new(Some(game_with_copper()));
        w.mode(improvement("kopalnia_miedzi"));
        let kind = w.dto().overlays.build_highlight.kind;
        assert_eq!(kind, BuildHighlightKind::Mine);
        let ok = w.allowed();
        w.on(ok);
        let drawn = w.drawn();
        assert!(drawn.discs.is_empty(), "the layer replaces the discs");
        assert!(!drawn.mine.is_empty(), "the mine layer");
        let tint = drawn.mine.iter().find(|b| b.material.opacity == 0.36);
        // The hexes of the layer = the hexes of the frame: its vertices lie
        // around their centres.
        let tint = tint.expect("tint 0.30 x 1.2");
        let m = &tint.matrices[0];
        let near = |h: Hex| {
            let (x, z) = centre(h);
            let mut points = tint.positions.as_chunks::<3>().0.iter();
            points.any(|p| (p[0] + m[12] - x).hypot(p[2] + m[14] - z) < 0.5)
        };
        let shown = w.shown();
        let all: Vec<Hex> = w.input().hexes.iter().map(|h| h.key()).collect();
        for h in all {
            assert_eq!(near(h), shown.contains(&h), "{h:?}");
        }
        drawn.assert_ghost(Some(("kopalnia_miedzi", ok, true)));
        // The next frames draw the very same batches.
        w.frame();
        let next = w.drawn();
        assert_same(&drawn.mine, &next.mine);
        assert_same(&drawn.ghost, &next.ghost);
        let bad = w.forbidden();
        w.on(bad);
        let mine = drawn.mine;
        let drawn = w.drawn();
        drawn.assert_ghost(None);
        assert_same(&mine, &drawn.mine);
        // Another hex or choice makes a new ghost; the layer waits for a choice.
        w.on(ok);
        let again = w.drawn();
        assert_same(&mine, &again.mine);
        again.assert_ghost(Some(("kopalnia_miedzi", ok, true)));
        let old = |b: &SharedBatch| next.ghost.iter().any(|a| Arc::ptr_eq(a, b));
        assert!(!again.ghost.iter().any(old), "a new ghost");
        assert!(
            !drawn.mine.is_empty(),
            "the layer does not follow the cursor"
        );
        assert_eq!(w.builds().1, 1, "one layer for one choice");
        w.off();
        assert!(!w.drawn().mine.is_empty());
        w.mode(improvement("farma"));
        let shown = w.shown();
        w.drawn().assert_discs(&shown, 0.42);
        assert_eq!(w.builds().1, 1);
    }

    /// The road ghost reaches its real neighbours (`computeRoadMask`).
    #[test]
    fn road_ghost_joins_the_neighbour_roads() {
        let mut w = Window::new(Some(game()));
        let build = |(q, r): Hex| EngineCommand::BuildImprovement {
            key: "droga".to_owned(),
            q,
            r,
        };
        for _ in 0..2 {
            w.mode(improvement("droga"));
            let at = w.allowed();
            w.send(build(at));
        }
        let roads: Vec<Hex> = {
            let has = |h: &&civ_renderer::improvements::sync::HexObjectsInput| {
                merged_improvement_layers(h).iter().any(|k| k == "droga")
            };
            w.input()
                .hexes
                .iter()
                .filter(has)
                .map(|h| h.key())
                .collect()
        };
        assert!(roads.len() >= 2, "roads on the map: {roads:?}");
        let mask = |(q, r): Hex| compute_road_mask(q, r, |a, b| roads.contains(&(a, b)));
        let mut shown = w.shown();
        shown.sort_by_key(|h| std::cmp::Reverse(mask(*h).count_ones()));
        let at = *shown.iter().find(|h| w.aims(**h)).expect("next road");
        assert_ne!(mask(at), 0, "a neighbour road");
        w.on(at);
        let drawn = w.drawn();
        drawn.assert_ghost(Some(("droga", at, true)));
        let ghost_of = |road_mask: u8| {
            let mut hex = w.input().hex(at).expect("hex").clone();
            hex.road_mask = road_mask;
            let rules = ExternalInputs {
                show_resource_deposit_overlay: true,
                lama_deposit_visible: true,
                zloze_hidden: Default::default(),
                deposit_overlay_suppressed: Default::default(),
                preserves_hill_relief: Default::default(),
            };
            let g = improvement_ghost(&hex, "droga", w.input().seed, &rules);
            ghost_batches(&g, &format!("droga@{},{}", at.0, at.1))
        };
        assert_eq!(drawn.ghost, share(ghost_of(mask(at))));
        assert_ne!(drawn.ghost, share(ghost_of(0)), "the arms are drawn");
    }

    /// Criterion 3: when the marks go away, and how often they are built.
    #[test]
    fn marks_end_with_the_mode_and_are_built_only_on_a_change() {
        let mut w = Window::new(Some(game()));
        let frames = |w: &Window| w.scene().applied_frames();
        w.mode(improvement("farma"));
        let (ok, bad) = (w.allowed(), w.forbidden());
        let start = frames(&w);
        w.on(ok);
        for i in 0..20 {
            w.mouse(320.0 + f64::from(i % 3), 200.0);
            w.frame();
            let _ = w.drawn();
        }
        assert_eq!(w.builds(), (1, 0), "one ghost for one hex");
        w.on(bad);
        w.on(ok);
        assert_eq!(w.builds(), (2, 0));
        assert_eq!(frames(&w), start, "the cursor asks the engine for nothing");
        w.mode(improvement("farma"));
        assert_eq!(frames(&w), start, "the same mode again");
        assert_eq!(w.frame(), FramePlan::Present, "nothing to draw");

        // As in the web: the cursor leaving the window keeps the ghost.
        w.cmd(LoopCmd::Input(WindowInput::CursorLeft));
        w.drawn().assert_ghost(Some(("farma", ok, true)));

        // A new choice: other hexes at once, the ghost with the next move.
        w.mode(improvement("droga"));
        assert_eq!(frames(&w), start + 1, "one frame for one choice");
        let shown = w.shown();
        let drawn = w.drawn();
        drawn.assert_discs(&shown, 0.42);
        drawn.assert_ghost(Some(("farma", ok, true)));
        let bad = w.forbidden();
        w.on(bad);
        w.drawn().assert_ghost(None);

        // The game changes under the cursor: an improvement built on the hex
        // leaves the list, its ghost stays until the cursor or the turn goes.
        w.mode(improvement("farma"));
        w.on(ok);
        let (q, r) = ok;
        let key = "farma".to_owned();
        w.send(EngineCommand::BuildImprovement { key, q, r });
        assert!(!w.shown().contains(&ok));
        w.on(ok);
        w.drawn().assert_ghost(Some(("farma", ok, true)));
        w.on(bad);
        w.on(ok);
        w.drawn().assert_ghost(None);

        let ok = w.allowed();
        w.on(ok);
        w.mode(off());
        assert!(w.drawn().is_empty(), "exitBuildMode");
        w.on(ok);
        assert!(w.drawn().is_empty(), "no ghost without a mode");
    }

    /// A mode sent for another game is not shown; a new game starts without.
    #[test]
    fn mode_belongs_to_one_game() {
        let mut w = Window::new(Some(game()));
        w.mode(improvement("farma"));
        let ok = w.allowed();
        w.on(ok);
        assert!(!w.drawn().is_empty());
        w.frame();
        let params = StartGameParams::default();
        let next = params.clone();
        let request = BridgeRequest::new("next", EngineCommand::CreateSession { params: next });
        let answer = w.engine.lock().expect("lock").handle(request);
        let generation = answer.expect("new").response.session_generation;
        let generation = generation.expect("generation");
        w.cmd(LoopCmd::SessionChanged { generation });
        assert_eq!(w.frame(), FramePlan::Reload { generation });
        assert_eq!(w.scene().build_view().mode(), &BuildMode::default());
        assert!(w.drawn().is_empty(), "a new game has no mode");

        // Sent before the window has the new game: it waits for it.
        let old = std::mem::replace(&mut w.generation, generation);
        w.mode(improvement("farma"));
        let request = BridgeRequest::new("next", EngineCommand::CreateSession { params });
        let answer = w.engine.lock().expect("lock").handle(request);
        let generation = answer.expect("new").response.session_generation;
        let generation = generation.expect("generation");
        assert_eq!(w.frame(), FramePlan::Present);
        w.put(generation, found_city());
        assert_eq!(w.frame(), FramePlan::Present);
        assert_eq!(w.scene().build_view().mode(), &improvement_mode("farma"));
        w.cmd(LoopCmd::SessionChanged { generation });
        assert_eq!(w.frame(), FramePlan::Reload { generation });
        assert_eq!(w.scene().build_view().mode(), &BuildMode::City {});
        assert!(!w.drawn().discs.is_empty());
        for old in [old, w.generation] {
            w.put(old, off());
            assert_eq!(w.frame(), FramePlan::Present, "a replaced game");
            assert_eq!(w.scene().build_view().mode(), &BuildMode::City {});
        }
    }

    fn improvement_mode(key: &str) -> BuildMode {
        BuildMode::Improvement {
            key: key.to_owned(),
        }
    }

    /// A new `mapDetailQuality` rebuilds the scene: the mode and ghost stay.
    #[test]
    fn mode_survives_a_new_terrain_quality() {
        use civ_renderer::core::map_style::QualityTier;
        let mut w = Window::new(Some(game()));
        w.mode(improvement("farma"));
        let ok = w.allowed();
        w.on(ok);
        let (shown, before) = (w.shown(), w.drawn());
        let scene = test_scene_mut(&mut w.world);
        let other = match scene.quality().map_detail_quality {
            QualityTier::High => QualityTier::Low,
            _ => QualityTier::High,
        };
        let render = scene.quality().render_quality;
        assert_eq!(scene.set_quality(render, other), Ok(true));
        assert_eq!(w.shown(), shown);
        assert_eq!(w.drawn().ghost, before.ghost);
        assert!(!before.ghost.is_empty());
    }

    #[test]
    fn messages_of_main() {
        let parse = |mode: Value| {
            let sent = state(&json!({ "buildMode": mode }));
            match parse_input(UI_WINDOW_LABEL, sent) {
                Ok(WindowInput::MapUi(ui)) => Some(ui.build_mode),
                _ => None,
            }
        };
        let key = "piramidy".to_owned();
        assert_eq!(parse(off()), Some(BuildMode::Off {}));
        assert_eq!(parse(json!({ "kind": "open" })), Some(BuildMode::Open {}));
        assert_eq!(parse(found_city()), Some(BuildMode::City {}));
        let wonder = json!({ "kind": "wonder", "key": key });
        assert_eq!(parse(wonder), Some(BuildMode::Wonder { key }));
        assert_eq!(parse(improvement("droga")), Some(improvement_mode("droga")));
        assert_eq!(parse(json!({ "kind": "other" })), None);
        // The message of its own that this one replaced is unknown.
        let old = json!({ "kind": "buildMode", "sessionGeneration": 3, "mode": "open" });
        assert!(parse_input(UI_WINDOW_LABEL, old).is_err());
        let other = json!({ "kind": "cityPickShown", "id": 1 });
        assert!(parse_input(UI_WINDOW_LABEL, other).is_err());
    }

    fn headless(what: &str) -> Option<(GpuContext, WindowFrame)> {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                eprintln!("SKIPPED [{what}]: no GPU adapter ({err})");
                return None;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let format = wgpu::TextureFormat::Rgba8Unorm;
        let out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
        Some((ctx, out))
    }

    fn picture(w: &mut Window, gpu: &mut (GpuContext, WindowFrame), name: &str) -> RgbaImage {
        let image = test_render(&mut w.world, &gpu.0, (1280, 800), &mut gpu.1, &w.rig);
        if let Some(dir) = std::env::var_os("CIV_GPU3D_BUILD_DIR") {
            let path = std::path::Path::new(&dir).join(format!("{name}.png"));
            image.save_png(&path).expect("png");
        }
        image
    }

    fn changed(a: &RgbaImage, b: &RgbaImage) -> usize {
        let pairs = a
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(b.data.as_chunks::<4>().0.iter());
        pairs.filter(|(a, b)| a != b).count()
    }

    /// `World::render` draws the marks, none of them under a battle, and
    /// without a mode the picture is the one before.
    #[test]
    fn window_picture_shows_the_build_mode() {
        let Some(mut gpu) = headless("build mode picture") else {
            return;
        };
        let mut w = Window::new(Some(game_with_copper()));
        w.mode(improvement("kopalnia_miedzi"));
        let mine = w.allowed();
        w.mode(off());
        w.on(mine);
        let before = picture(&mut w, &mut gpu, "tryb-brak");
        w.mode(improvement("kopalnia_miedzi"));
        let layer = picture(&mut w, &mut gpu, "kopalnia-warstwa");
        assert!(changed(&before, &layer) > 2000, "the mine layer is drawn");
        w.on(mine);
        let ghost = picture(&mut w, &mut gpu, "kopalnia-duch");
        // On a hill the mine stands on the far slope: little of it shows.
        assert!(changed(&layer, &ghost) > 50, "the ghost is drawn");
        w.mode(off());
        let after = picture(&mut w, &mut gpu, "tryb-koniec");
        assert_eq!(changed(&before, &after), 0, "as before the mode");

        w.mode(improvement("farma"));
        let farm = w.allowed();
        w.on(farm);
        let ghost = picture(&mut w, &mut gpu, "farma-duch");
        w.off();
        assert!(w.aims(farm));
        let discs = picture(&mut w, &mut gpu, "farma-krazki");
        assert!(changed(&discs, &ghost) > 300, "the farm ghost is drawn");
        w.on(farm);

        let battle = super::super::battle::tests::setup(civ_view_model::BattleSide::Atk);
        test_open_battle(&mut w.world, &battle);
        let with_mode = picture(&mut w, &mut gpu, "bitwa-tryb");
        let mut plain = Window::new(Some(game_with_copper()));
        test_open_battle(&mut plain.world, &battle);
        let without = picture(&mut plain, &mut gpu, "bitwa");
        assert_eq!(changed(&with_mode, &without), 0, "no marks in a battle");
    }

    /// `build` of `testdata/map-ui.json`; `mapUiState.test.mjs` checks that the
    /// code of `main` sends `sent` for `do`.
    #[derive(serde::Deserialize)]
    struct Fixture {
        build: Vec<Step>,
    }

    #[derive(serde::Deserialize)]
    struct Step {
        r#do: Value,
        sent: Value,
        /// Start of the ghost's label; `null` = no ghost.
        ghost: Option<String>,
        /// Opacity of the discs; `null` = none.
        discs: Option<f32>,
    }

    /// The whole way: the message of `main`, the mode, the ghost under the
    /// cursor, the picture. Opening the city panel ends the mode for good.
    #[test]
    fn the_messages_of_main_reach_the_picture() {
        let fixture: Fixture =
            serde_json::from_str(include_str!("testdata/map-ui.json")).expect("fixture");
        let mut gpu = headless("messages of main");
        let mut w = Window::new(Some(game()));
        // One hex for every step, free for the farm.
        w.mode(improvement("farma"));
        let hex = w.allowed();
        w.mode(off());
        w.on(hex);
        let mut shoot = |w: &mut Window, name: &str| {
            let gpu = gpu.as_mut()?;
            Some(picture(w, gpu, name))
        };
        let mut plain = shoot(&mut w, "main-start");
        for (i, step) in fixture.build.iter().enumerate() {
            let what = format!("step {i}, {}", step.r#do);
            w.main_sends(w.generation, step.sent.clone());
            assert_eq!(w.frame(), FramePlan::Redraw, "{what}");
            // The cursor moves on the hex: a choice shows its ghost then.
            w.on(hex);
            w.frame();
            let drawn = w.drawn();
            assert!(drawn.mine.is_empty(), "{what}");
            match step.discs {
                Some(opacity) => drawn.assert_discs(&w.shown(), opacity),
                None => assert!(drawn.discs.is_empty(), "{what}"),
            }
            let labels: Vec<_> = drawn.ghost.iter().map(|b| b.label.as_str()).collect();
            assert_eq!(
                labels.is_empty(),
                step.ghost.is_none(),
                "{what}: {labels:?}"
            );
            let kind = format!("{GHOST_LABEL}{}", step.ghost.as_deref().unwrap_or(""));
            assert!(labels.iter().all(|l| l.starts_with(&kind)), "{labels:?}");
            let image = shoot(&mut w, &format!("main-{i}"));
            if let (Some(plain), Some(image)) = (&plain, &image) {
                let marks = step.discs.is_some();
                let panel = !step.sent["cityPanel"].is_null();
                let pixels = changed(plain, image);
                assert_eq!(pixels > 0, marks || panel, "{what}: {pixels} px");
            }
            if step.ghost.is_some() {
                // The ghost alone: the same discs, the cursor off the map.
                w.off();
                assert!(w.aims(hex));
                w.frame();
                w.drawn().assert_ghost(None);
                let without = shoot(&mut w, &format!("main-{i}-discs"));
                if let (Some(without), Some(image)) = (&without, &image) {
                    let pixels = changed(without, image);
                    assert!(pixels > 300, "{what}: the ghost, {pixels} px");
                }
            }
            if step.r#do == json!("close") {
                plain = image;
            }
        }
    }

    #[test]
    fn window_picture_shows_the_city_ghosts() {
        let Some(mut gpu) = headless("city ghost picture") else {
            return;
        };
        let mut w = Window::new(None);
        w.mode(found_city());
        let ok = w.allowed();
        w.on(ok);
        let green = picture(&mut w, &mut gpu, "miasto-wolno");
        w.off();
        w.on(ok);
        let (x, y) = (320.0, 200.0);
        assert_eq!(w.pick(x, y), Some(HexCoord::new(ok.0, ok.1)));
        w.mode(off());
        let none = picture(&mut w, &mut gpu, "miasto-brak");
        assert!(changed(&green, &none) > 300);
        let mut w = Window::new(Some(game()));
        w.mode(found_city());
        let bad = w.forbidden();
        w.on(bad);
        let _ = picture(&mut w, &mut gpu, "miasto-nie-wolno");
    }

    fn besieged() -> Window {
        let mut state = game().state().clone();
        let id = state.cities[0].id;
        state.oblegane.insert(id);
        Window::new(Some(PlayableGame::from_state(state)))
    }

    fn siege_marks(w: &Window) -> Vec<SharedBatch> {
        let camera = w.rig.pick_camera().expect("camera");
        let alerts = w.scene().city_alert_batches(&camera, SIZE.0, SIZE.1);
        let mut alerts = alerts.expect("alerts");
        alerts.retain(|b| b.label.starts_with("siege:"));
        alerts
    }

    /// Criterion 1: `pulse(now)` of `siegeMarker.ts:232-239` in the window, at
    /// the seconds of the loop clock.
    #[test]
    fn siege_marker_pulses_with_the_loop_clock() {
        let mut w = besieged();
        let city = w.dto().cities[0].hex;
        w.aims((city.q, city.r));
        w.frame();
        let web = |sec: f64| {
            let ring = 0.78 + 0.22 * (sec * 3.2).sin();
            (ring, 0.82 + 0.18 * (sec * 2.4).sin())
        };
        let look = |w: &Window| {
            let marks = siege_marks(w);
            let ring = marks.iter().find(|b| b.render_order == 82).expect("ring");
            let m = ring.matrices[0].map(f64::from);
            let len = |c: usize| (m[c].powi(2) + m[c + 1].powi(2) + m[c + 2].powi(2)).sqrt();
            assert!((len(0) - len(4)).abs() < 1e-6 && (len(8) - 1.0).abs() < 1e-6);
            let glyph = marks.iter().find(|b| b.render_order == 90).expect("sprite");
            (len(0), f64::from(glyph.material.opacity))
        };
        let mut seen = Vec::new();
        for sec in [1.4, 2.0] {
            w.now = sec - 0.016;
            assert_eq!(w.frame(), FramePlan::Redraw, "every frame is drawn");
            let (ring, opacity) = look(&w);
            let (want_ring, want_opacity) = web(sec);
            assert!((ring - want_ring).abs() < 1e-6, "{ring} {want_ring}");
            assert!((opacity - want_opacity).abs() < 1e-6);
            seen.push((ring, opacity));
            // The other batches and the order equal the renderer's own marker.
            let scene = w.scene();
            let mut own = scene.siege_markers().expect("sieges").clone();
            own.pulse(sec);
            let camera = w.rig.pick_camera().expect("camera");
            let own = SiegeBatchCache::new().batches(&own, &camera, SIZE.0, SIZE.1);
            let own = own.expect("batches");
            let marks = siege_marks(&w);
            assert_eq!(own.len(), marks.len());
            for (a, b) in own.into_iter().zip(marks) {
                let far = |(a, b): (&f32, &f32)| (a - b).abs() > 1e-6;
                assert!(!a.matrices[0].iter().zip(&b.matrices[0]).any(far));
                let matrices = b.matrices.clone();
                let a = MeshBatch::clone(&a);
                assert_eq!(MeshBatch { matrices, ..a }, *b);
            }
        }
        assert!((seen[0].0 - seen[1].0).abs() > 0.05, "two looks: {seen:?}");
        assert_eq!(w.scene().siege_rebuilds(), 1, "the marker data are kept");
    }

    /// The city panel hides no siege marker and stops no pulse: nothing in
    /// `refreshSiegeMarkers` (`main.ts:17493`) or its pulse (`:44270`) asks
    /// about the panel.
    #[test]
    fn siege_marker_pulses_under_the_city_panel() {
        let mut w = besieged();
        let city = w.dto().cities[0].hex;
        w.aims((city.q, city.r));
        w.frame();
        let look = |w: &mut Window| {
            w.now = 1.984;
            assert_eq!(w.frame(), FramePlan::Redraw);
            siege_marks(w)
        };
        let before = look(&mut w);
        assert!(!before.is_empty());
        for panel in [w.dto().cities[0].id.get(), 999] {
            w.main_sends(w.generation, state(&json!({ "cityPanel": panel })));
            assert_eq!(look(&mut w), before, "panel of {panel}");
            assert_eq!(w.frame(), FramePlan::Redraw, "it still moves");
            assert_ne!(siege_marks(&w), before);
        }
    }

    /// Without a besieged city the window draws no more frames than before,
    /// and none for the map under a battle.
    #[test]
    fn no_pulse_without_a_siege_or_under_a_battle() {
        let mut w = Window::new(Some(game()));
        for _ in 0..5 {
            assert_eq!(w.frame(), FramePlan::Present);
        }
        assert_eq!(w.builds(), (0, 0));
        let mut w = besieged();
        assert_eq!(w.frame(), FramePlan::Redraw);
        let mut state = game().state().clone();
        state.oblegane.clear();
        *w.engine.lock().expect("lock").adapter_mut() =
            CivEngineAdapter::from_game(PlayableGame::from_state(state));
        let generation = w.generation;
        w.cmd(LoopCmd::SessionChanged { generation });
        w.frame();
        assert_eq!(w.frame(), FramePlan::Present, "the siege is over");
        assert!(siege_marks(&w).is_empty());

        // Under a battle a siege asks for no frame of its own.
        let battle = super::super::battle::tests::setup(civ_view_model::BattleSide::Atk);
        let plans = |mut w: Window| {
            test_open_battle(&mut w.world, &battle);
            (0..40).map(|_| w.frame()).collect::<Vec<_>>()
        };
        let plain = plans(w);
        assert!(plain.contains(&FramePlan::Present), "{plain:?}");
        assert_eq!(plans(besieged()), plain);

        // The loop of the render thread needs a surface: no test runs it.
        let thread = include_str!("runtime.rs");
        assert!(thread.contains("let plan = pulse_plan(state.plan(), &world);"));
    }

    #[test]
    fn window_picture_shows_the_siege_pulse() {
        let Some(mut gpu) = headless("siege pulse picture") else {
            return;
        };
        let mut w = besieged();
        let city = w.dto().cities[0].hex;
        w.aims((city.q, city.r));
        let mut at = |sec: f64, name: &str| {
            w.now = sec - 0.016;
            w.frame();
            picture(&mut w, &mut gpu, name)
        };
        let small = at(1.4, "oblezenie-1.4s");
        let large = at(2.5, "oblezenie-2.5s");
        assert!(changed(&small, &large) > 1000, "the ring moves");
        assert_eq!(changed(&small, &at(1.4, "oblezenie-1.4s")), 0);
    }
}
