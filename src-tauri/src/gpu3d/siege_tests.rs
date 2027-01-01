//! The whole way of a siege battle through the window loop
//! (R-CLAUDE-R3D-D2-BITWA-F-20261223): the UI side sends only
//! `StartSiegeStorm`, through the function `engine_command` runs, and the loop
//! ([`handle_cmd`], [`tick_frame`], reload) does the rest.

use std::collections::BTreeSet;
use std::slice::from_ref;
use std::sync::{Arc, Mutex};

use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto};
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableAiOwner, PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit,
    PlayableSiegeMachineKind, PlayableStartPlan, PlayableState, PlayableTerrain, PlayableUnit,
    PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::siege_battle_apply::SiegeUnitHpDto;
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_renderer::battle::field::BattleCamera;
use civ_renderer::gpu::{wgpu, GpuContext, RgbaImage};
use civ_view_model::battle::{BattleActionDto, BattleActionKindDto, BattleFrameDto};
use serde_json::{json, Value};

use super::battle::ActiveBattle;
use super::battle_camera::canvas_of;
use super::battle_layer::{card, unit_at, HOVER_TOOLTIP_MS};
use super::battle_panels::{for_page, BattlePanels, Panels, SiegeHud};
use super::camera::{CameraRig, WindowInput};
use super::city_attack::CITY_ATTACK_EVENT;
use super::city_pick::{answer, CityPickGate, FromMain, ToMain};
use super::map_ui_tests::{new_game, send, state as map_ui};
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::panel_window::{
    call_of, Call, FromPage, PanelInput, LABEL, STATE_EVENT as PANELS_EVENT,
};
use super::present::{WindowFrame, TEST_WINDOW_USAGES};
use super::runtime::{
    handle_cmd, publish_guards, send_arrived, test_battle, test_move_anim, test_reload_world,
    test_render, test_render_window, test_scene, test_scene_mut, test_siege, test_to_main,
    test_world, tick_frame, LastEvents, LoopStats, World,
};
use super::scene::{initial_zoom_flags, SessionScene};
use super::siege_end::{self, SiegeEndDesk};
use super::siege_lead::SiegeInbox;
use super::state_event::{MainEvent, ARRIVED_EVENT, STATE_EVENT};
use super::window_keys::MapKey;
use super::{parse_input, UI_WINDOW_LABEL, WINDOW_LABEL};
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, WallMs};
use crate::handle_request;

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

const HUMAN: u64 = 1;
const ENEMY: u64 = 101;
const CITY: u64 = 900;
const ANCHOR: u64 = 7001;
const START: EngineCommand = EngineCommand::StartSiegeStorm {
    city_id: CITY,
    unit_id: ANCHOR,
};

/// The player besieges the hill city of 101 (the battles of
/// `rust-port/client/tests/r3d_bitwa_dto_playback.rs`).
fn besieged(built: &[&str], machine: bool, atk: &[&str], def: &[&str]) -> PlayableGame {
    let mut st: PlayableState = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    for t in &mut st.map.tiles {
        t.terrain = PlayableTerrain::Hills;
        t.forest = false;
        t.passable = true;
    }
    st.params.seed = 155;
    st.units.clear();
    st.economy.units.clear();
    st.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "wrog".into(),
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
        name: "Twierdza".into(),
        position: PositionDto::new(4, 3),
        is_capital: true,
        population: 3,
        culture: 0,
    });
    let built = built.iter().map(|b| (*b).to_owned()).collect();
    st.stores.buildings_by_city.insert(CITY, built);
    st.oblegane.insert(CityId::new(CITY));
    if machine {
        st.siege_machines_ready
            .insert(CityId::new(CITY), vec![PlayableSiegeMachineKind::Taran]);
    }
    let attackers = (ANCHOR..).zip(atk).map(|(id, t)| (id, HUMAN, 5, *t));
    let defenders = (8001..).zip(def).map(|(id, t)| (id, ENEMY, 4, *t));
    for (id, owner, q, ty) in attackers.chain(defenders) {
        st.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(owner),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(q, 3),
            movement: 1u8.into(),
            movement_max: 1u8.into(),
            selected: false,
        });
        st.economy.units.insert(
            id,
            PlayableReplaceUnit {
                type_id: Some(ty.to_owned()),
                ..PlayableReplaceUnit::default()
            },
        );
    }
    st.selected_unit_id = Some(ANCHOR);
    PlayableGame::from_state(st)
}

fn ram_and_towers() -> PlayableGame {
    let (w, l) = ("Wojownik", "Łucznik");
    let atk = [w, w, w, "Konnica", l, l];
    besieged(&["mury", "baszta"], true, &atk, &["Włócznik", w, l, l, l])
}

fn catapult() -> PlayableGame {
    let (w, l) = ("Wojownik", "Łucznik");
    let atk = [w, w, l, l, l, "Katapulta"];
    besieged(&["palisada"], false, &atk, &[w, l])
}

/// The battle alone, in the engine, in 16 ms steps: its actions and the game
/// after it.
fn engine_alone(game: PlayableGame) -> (Vec<BattleActionDto>, PlayableState) {
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
    let mut send = |cmd| {
        let d = bridge.handle(BridgeRequest::new("alone", cmd)).expect("ok");
        d.response.siege_battle.expect("siegeBattle")
    };
    let mut answer = send(START);
    let mut actions = answer.actions.clone();
    while answer.phase == SiegeBattlePhaseDto::Running {
        answer = send(EngineCommand::StepSiegeBattle {
            wall_ms: WallMs(16.0),
        });
        actions.extend(answer.actions.clone());
    }
    actions.extend(send(EngineCommand::FinishSiegeBattle).actions);
    (actions, bridge.adapter().state().clone())
}

/// What `main` does with the end screen.
#[derive(Debug, Clone, Copy, PartialEq)]
enum MainWindow {
    /// It does not show this game: the result waits only for the last damage
    /// labels.
    Refuses,
    /// It shows the screen until [`Window::close_screen`].
    Shows,
    /// It answers nothing.
    Silent,
}

/// The window without its surface: one [`Window::frame`] = one iteration of
/// `thread_main`.
struct Window {
    engine: SharedEngine,
    inbox: SiegeInbox,
    generation: u64,
    world: World,
    rig: CameraRig,
    state: LoopState,
    now: f64,
    /// Answers already checked.
    checked: usize,
    errors: Vec<String>,
    /// Events sent to `main`.
    told: Vec<MainEvent>,
    /// Names of all the events, in the order of the loop.
    names: Vec<&'static str>,
    /// The choice "city or unit?".
    gate: CityPickGate,
    main: MainWindow,
    desk: SiegeEndDesk,
    /// Events of the end screen.
    screen: Vec<siege_end::ToMain>,
    /// Windows brought to the front by the answers of `main`.
    raised: Vec<&'static str>,
    /// What the window with the panels was told, `None` = no panels.
    boards: Vec<Option<Panels>>,
    /// The side panels in it, each change once.
    panels: Vec<Option<SiegeHud>>,
}

fn new_session(engine: &SharedEngine) -> u64 {
    let params = StartGameParams::default();
    let request = BridgeRequest::new("new", EngineCommand::CreateSession { params });
    let d = engine.lock().expect("lock").handle(request).expect("new");
    d.response.session_generation.expect("generation")
}

impl Window {
    fn new(game: PlayableGame) -> Self {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = new_session(&engine);
        *engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(game);
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let mut rig = CameraRig::new(480, 300);
        let (w, h) = scene.map_size();
        rig.set_map(w, h, generation);
        let mut world = test_world(scene);
        let inbox = SiegeInbox::default();
        let desk = SiegeEndDesk::default();
        test_siege(&mut world, &engine, &inbox, &desk);
        let mut state = LoopState::new(480, 300);
        state.frame_ready();
        Self {
            engine,
            inbox,
            generation,
            world,
            rig,
            state,
            now: 0.0,
            checked: 0,
            errors: Vec::new(),
            told: Vec::new(),
            names: Vec::new(),
            gate: CityPickGate::default(),
            main: MainWindow::Refuses,
            desk,
            screen: Vec::new(),
            raised: Vec::new(),
            boards: Vec::new(),
            panels: Vec::new(),
        }
    }

    /// A command of the UI, like `engine_command`.
    fn ui(&mut self, command: EngineCommand) {
        let request = BridgeRequest::new("ui", command);
        let inbox = &self.inbox;
        let d = handle_request(&self.engine, request, |skip, response| {
            inbox.accept(skip, response);
        })
        .expect("command of the UI");
        if !d.events.is_empty() {
            let generation = d.response.session_generation.expect("generation");
            self.cmd(LoopCmd::SessionChanged { generation });
        }
    }

    fn cmd(&mut self, cmd: LoopCmd) {
        let errors = &mut self.errors;
        handle_cmd(
            &mut self.state,
            &mut self.world,
            &mut self.rig,
            &self.engine,
            cmd,
            |e| errors.push(e),
        );
        self.send_to_main();
    }

    /// Like `thread_main` after a command and after `tick_frame`.
    fn send_to_main(&mut self) {
        for event in test_to_main(&mut self.world, &self.gate) {
            self.names.push(event.name());
            // The sounds of the battle are not a change of the game: `told` keeps the others only.
            if let MainEvent::BattleAudio(_) = event {
                continue;
            }
            if let MainEvent::BattlePanels(panels) = event {
                // Panels lie only over an open battle.
                assert!(panels.is_none() || test_battle(&mut self.world).is_open());
                let panels = panels.map(|p| *p);
                assert_ne!(self.boards.last(), Some(&panels), "nothing new");
                let siege = panels.as_ref().and_then(|p| p.siege.clone());
                self.boards.push(panels);
                if self.panels.last() != Some(&siege) {
                    self.panels.push(siege);
                }
                continue;
            }
            let MainEvent::SiegeEnd(event) = event else {
                self.told.push(event);
                continue;
            };
            let id = match &event {
                siege_end::ToMain::Open { end } => Some(end.id),
                siege_end::ToMain::Ask { id } => Some(*id),
                siege_end::ToMain::Close { .. } => None,
            };
            self.screen.push(event);
            let kind = match self.main {
                MainWindow::Refuses => "siegeEndRefused",
                MainWindow::Shows => "siegeEndShown",
                MainWindow::Silent => continue,
            };
            if let Some(id) = id {
                self.main_answers(&json!({ "kind": kind, "id": id }));
            }
        }
    }

    /// `main` sends `payload` about the end screen, like `accept_input`.
    fn main_answers(&mut self, payload: &Value) {
        let from_map = siege_end::FromMain::from_payload(WINDOW_LABEL, payload);
        assert_eq!(from_map, None, "only main answers");
        let from_main = siege_end::FromMain::from_payload(UI_WINDOW_LABEL, payload);
        let label = siege_end::answer(&self.desk, from_main.expect("an answer"));
        self.raised.extend(label);
    }

    /// The end screen sent last.
    fn end_screen(&self) -> &siege_end::SiegeEnd {
        let open = self.screen.iter().rev().find_map(|e| match e {
            siege_end::ToMain::Open { end } => Some(end),
            _ => None,
        });
        open.expect("no end screen")
    }

    /// "Powrót na mapę".
    fn close_screen(&mut self) {
        let id = self.end_screen().id;
        self.main_answers(&json!({ "kind": "siegeEndClosed", "id": id, "focusMap": true }));
    }

    /// Results applied by the engine.
    fn applied(&self) -> usize {
        let applied = |a: &&SiegeBattlePayload| a.phase == SiegeBattlePhaseDto::Applied;
        self.answers().iter().filter(applied).count()
    }

    /// Frames until the fight ends; the scene is checked in each.
    fn play_to_the_end(&mut self) {
        while !self.last_frame().finished {
            assert!(self.now < 3600.0, "battle without end");
            self.frame(100.0);
            self.check_scene();
        }
    }

    /// `main` was told `times` times that the game of this window changed.
    fn assert_told(&self, times: usize) {
        let event = MainEvent::state_changed(self.generation);
        assert_eq!(self.told, vec![event; times]);
    }

    /// A payload of `input.js`.
    fn input(&mut self, payload: Value) {
        self.input_from(WINDOW_LABEL, payload);
    }

    /// A payload of the window `sender`.
    fn input_from(&mut self, sender: &str, payload: Value) {
        let input = parse_input(sender, payload).expect("accepted");
        self.cmd(LoopCmd::Input(input));
    }

    fn battle_key(&mut self, key: &str) {
        self.input(json!({ "kind": "battleKey", "key": key, "code": "" }));
    }

    /// One iteration, `ms` after the last one.
    fn frame(&mut self, ms: f64) -> FramePlan {
        self.now += ms / 1000.0;
        let errors = &mut self.errors;
        tick_frame(
            &mut self.state,
            &mut self.world,
            &mut self.rig,
            (ms / 1000.0, self.now),
            true,
            &mut |e| errors.push(e),
        );
        self.send_to_main();
        let arrived = std::cell::RefCell::new(None);
        send_arrived(&mut self.world, &|event| {
            arrived.replace(Some(event));
            true
        });
        let arrived = arrived.into_inner();
        self.names.extend(arrived.as_ref().map(MainEvent::name));
        self.told.extend(arrived);
        let plan = self.state.plan();
        if let FramePlan::Reload { generation } = plan {
            let (world, rig) = (&mut self.world, &mut self.rig);
            test_reload_world(world, rig, &self.engine, generation, self.now);
        }
        if plan != FramePlan::Present {
            self.state.frame_ready();
        }
        plan
    }

    fn open(&mut self) -> bool {
        test_battle(&mut self.world).is_open()
    }

    fn active(&mut self) -> &ActiveBattle {
        test_battle(&mut self.world).active().expect("battle")
    }

    fn active_camera(&mut self) -> Option<BattleCamera> {
        test_battle(&mut self.world).camera().copied()
    }

    fn engine_in_battle(&self) -> bool {
        // The map commands are refused while the engine has a battle.
        let mut game = self.engine.lock().expect("lock");
        let probe = EngineCommand::AbortSiegeBattle;
        game.handle(BridgeRequest::new("probe", probe)).is_ok()
    }

    fn answers(&self) -> Vec<SiegeBattlePayload> {
        self.answers_from(0)
    }

    fn answers_from(&self, first: usize) -> Vec<SiegeBattlePayload> {
        let seen = self.inbox.seen.lock().expect("seen");
        seen[first..].iter().map(|a| a.battle.clone()).collect()
    }

    fn last_frame(&self) -> BattleFrameDto {
        let seen = self.inbox.seen.lock().expect("seen");
        let frame = seen.iter().rev().find_map(|a| a.battle.frame.clone());
        frame.expect("a frame")
    }

    /// The scene stands where the last engine frame stands, when a new one
    /// came. Like `assert_matches` of `r3d_bitwa_dto_playback.rs`.
    fn check_scene(&mut self) {
        let seen = self.inbox.seen.lock().expect("seen").len();
        if seen == self.checked || !self.open() {
            return;
        }
        self.checked = seen;
        let f = self.last_frame();
        let at = f.v_now;
        let a = self.active();
        assert_eq!(a.engine_now, Some(at));
        assert_eq!(a.playback.queued(), 0, "@{at}");
        assert_eq!(a.playback.finished(), f.finished, "@{at}");
        assert_eq!(a.playback.gate_open(), f.wall.gate_open, "@{at}");
        let placed: Vec<_> = a.scene.atk.iter().chain(&a.scene.def).collect();
        assert_eq!(placed.len(), f.units.len());
        for (p, u) in placed.iter().zip(&f.units) {
            assert_eq!(p.spawn.id, u.id.to_string());
            assert_eq!((p.col, p.row), (u.col, u.row), "{} @{at}", u.id);
            assert_eq!(p.on_wall_walkway, u.on_wall_walkway, "{} @{at}", u.id);
            assert_eq!(p.removed, u.removed || u.dead, "{} @{at}", u.id);
            if !p.removed {
                assert_eq!(a.playback.hp(u.id), Some(u.hp), "{} @{at}", u.id);
            }
        }
    }

    /// Frames until the battle closes; the scene is checked in each.
    fn play_out(&mut self) {
        // The window does not run at an even 60 Hz.
        let steps = [16.7, 16.6, 16.7, 33.4, 7.0, 6.9, 250.0];
        for i in 0.. {
            assert!(i < 50_000, "battle without end");
            self.frame(steps[i % steps.len()]);
            if !self.open() {
                return;
            }
            self.check_scene();
        }
    }

    /// The map after the battle: no battle anywhere, the shown frame is the
    /// state of the engine and the map camera moves again.
    fn assert_map_is_back(&mut self) {
        let panels = self.panels.last().and_then(Option::as_ref);
        assert_eq!(panels, None, "panels over the map");
        let board = self.boards.last().and_then(Option::as_ref);
        assert_eq!(board, None, "minimap over the map");
        assert!(!self.open());
        assert!(!self.engine_in_battle(), "the engine keeps the battle");
        let shown = test_scene(&self.world).last_frame().expect("frame");
        let mut shown: Vec<_> = shown.units.iter().map(|u| u.id.get()).collect();
        shown.sort_unstable();
        let engine = self.engine.lock().expect("lock");
        let units = &engine.adapter().state().units;
        let mine = units.iter().filter(|u| u.owner_id.get() == HUMAN);
        for id in mine.map(|u| u.id.get()) {
            assert!(shown.contains(&id), "unit {id} is not on the map");
        }
        let known = |id: &u64| units.iter().any(|u| u.id.get() == *id);
        assert!(shown.iter().all(known), "a dead unit on the map");
        drop(engine);
        let before = self.rig.focus_state().expect("camera");
        self.input(json!({ "kind": "keyDown", "key": "d" }));
        self.frame(16.0);
        self.input(json!({ "kind": "keyUp", "key": "d" }));
        assert_ne!(self.rig.focus_state().expect("camera"), before);
    }
}

/// Renders the window like `thread_main`.
struct Screen {
    ctx: GpuContext,
    out: WindowFrame,
}

impl Screen {
    fn new() -> Option<Self> {
        match GpuContext::new_headless() {
            Ok(ctx) => {
                let format = wgpu::TextureFormat::Rgba8Unorm;
                let out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
                Some(Self { ctx, out })
            }
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("siege battle picture", &err);
                None
            }
        }
    }

    /// One redraw of `thread_main`: the size of the texture that goes to the
    /// screen.
    fn drawn_size(&mut self, w: &mut Window) -> (u32, u32) {
        let out = (w.state.size(), &mut self.out);
        test_render_window(&mut w.world, &self.ctx, out, &w.rig).expect("render");
        let texture = self.out.texture().expect("a frame");
        (texture.width(), texture.height())
    }

    fn picture(&mut self, w: &mut Window, name: &str) -> RgbaImage {
        let size = w.state.size();
        let image = test_render(&mut w.world, &self.ctx, size, &mut self.out, &w.rig);
        if let Some(dir) = std::env::var_os("CIV_GPU3D_E2E_DIR") {
            let path = std::path::Path::new(&dir).join(format!("siege-{name}.png"));
            image.save_png(&path).expect("png");
        }
        image
    }
}

fn has(actions: &[BattleActionDto], f: impl Fn(&BattleActionKindDto) -> bool) -> bool {
    actions.iter().any(|a| f(&a.action))
}

/// The main test: one `StartSiegeStorm`, the loop does everything else.
fn storm_to_the_map(name: &str, game: PlayableGame) -> Vec<BattleActionDto> {
    let (alone, after) = engine_alone(game.clone());
    let mut w = Window::new(game);
    w.main = MainWindow::Shows;
    let mut screen = Screen::new();
    assert!(!w.open());
    let map_camera = w.rig.focus_state();
    w.ui(START);
    w.frame(16.0);
    assert!(w.open(), "the window did not open the battle");
    w.check_scene();
    // The camera goes down to the middle of the wall while the battle waits.
    w.battle_key("p");
    for _ in 0..11 {
        w.input(json!({ "kind": "keyDown", "key": "+" }));
    }
    for _ in 0..90 {
        w.frame(16.7);
    }
    w.battle_key("p");
    let start = screen
        .as_mut()
        .map(|s| s.picture(&mut w, &format!("{name}-start")));

    if let (Some(screen), Some(start)) = (screen.as_mut(), &start) {
        let again = screen.picture(&mut w, &format!("{name}-start"));
        assert!(again.data == start.data, "the picture changes by itself");
    }

    // Half of the battle, with a refresh of the map in the middle.
    let half = alone[alone.len() / 2].t0;
    while w.last_frame().v_now < half {
        assert!(w.now < 3600.0, "the battle stands still");
        w.frame(16.7);
        w.check_scene();
    }
    let generation = w.generation;
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert!(w.open(), "a refresh of the map closed the battle");
    w.check_scene();
    if let (Some(screen), Some(start)) = (screen.as_mut(), &start) {
        let middle = screen.picture(&mut w, &format!("{name}-middle"));
        let pixels = |i: &RgbaImage| i.data.as_chunks::<4>().0.to_vec();
        let (a, b) = (pixels(start), pixels(&middle));
        let changed = a.iter().zip(&b).filter(|(a, b)| a != b).count();
        eprintln!("{name}: {changed} px of {} changed", a.len());
        assert!(changed > 400, "the battle picture stands still");
    }

    // Steps, pause, camera and refresh tell `main` nothing, the result once.
    w.play_to_the_end();
    w.assert_told(0);
    // The field stays as long as the player reads the end screen.
    for _ in 0..600 {
        w.frame(100.0);
        assert!(w.open(), "the battle closed itself");
        assert_eq!((w.applied(), w.told.len()), (0, 0));
    }
    assert_eq!(w.raised, [UI_WINDOW_LABEL]);
    w.close_screen();
    w.play_out();
    w.assert_told(1);
    assert_eq!(w.raised, [UI_WINDOW_LABEL, WINDOW_LABEL]);
    assert_eq!(w.errors, Vec::<String>::new());
    assert_eq!(w.rig.focus_state(), map_camera, "the map camera moved");
    if let (Some(screen), Some(start)) = (screen.as_mut(), &start) {
        let map = screen.picture(&mut w, &format!("{name}-map"));
        assert!(map.data != start.data, "the battle stays on the screen");
    }

    // Every action came once and in order; the result was applied once.
    let answers = w.answers();
    let got: Vec<_> = answers.iter().flat_map(|a| a.actions.clone()).collect();
    assert_eq!(got.len(), alone.len());
    assert!(got == alone, "other actions than the engine alone");
    let applied = |a: &&SiegeBattlePayload| a.phase == SiegeBattlePhaseDto::Applied;
    assert_eq!(answers.iter().filter(applied).count(), 1);
    assert!(w.engine.lock().expect("lock").adapter().state() == &after);
    w.assert_map_is_back();
    w.assert_told(1);
    got
}

#[test]
fn storm_with_a_ram_and_towers_runs_from_the_start_to_the_map() {
    let actions = storm_to_the_map("ram", ram_and_towers());
    // A tower shot needs the shooter of the start answer.
    assert!(has(&actions, |k| matches!(
        k,
        BattleActionKindDto::TowerShot { .. }
    )));
    assert!(has(&actions, |k| matches!(
        k,
        BattleActionKindDto::Ram { .. }
    )));
}

#[test]
fn storm_with_a_catapult_runs_from_the_start_to_the_map() {
    let actions = storm_to_the_map("catapult", catapult());
    assert!(has(&actions, |k| matches!(
        k,
        BattleActionKindDto::Boulder { .. }
    )));
}

/// `renderer.setPixelRatio(window.devicePixelRatio)` in the constructor of the
/// battle (`battleScene.ts:3414` @ `07d2fbd72`) and only `setSize` after it
/// (`_syncRendererSize`, `:9296-9307`): the map under the battle does not
/// matter, a new scale of the screen waits for the next battle.
#[test]
fn a_storm_over_a_distant_map_is_drawn_at_the_scale_of_the_screen() {
    let Some(mut screen) = Screen::new() else {
        return;
    };
    let mut w = Window::new(ram_and_towers());
    w.main = MainWindow::Shows;
    let page = |w: &mut Window, (width, height): (u32, u32), scale: f64| {
        w.cmd(LoopCmd::Input(WindowInput::ScaleFactor { scale }));
        w.cmd(LoopCmd::Resize { width, height });
    };
    page(&mut w, (480, 300), 1.5);
    let far = w.rig.controller().expect("camera").dist_limits().1;
    let at = json!({ "kind": "focusHex", "q": 5, "r": 5, "dist": far });
    w.input_from(UI_WINDOW_LABEL, at);
    let mut seen = Vec::new();
    let mut check = |w: &mut Window, what: &'static str, want: (u32, u32)| {
        seen.push((what, screen.drawn_size(w), want));
    };
    w.frame(16.0);
    // 320 x 200 CSS px times `Math.max(0.75, 2 * 0.35)` (`zoomLod.ts:117-120`).
    check(&mut w, "map before", (240, 150));
    w.ui(START);
    w.frame(16.0);
    assert!(w.open());
    check(&mut w, "first frame of the battle", (480, 300));
    for _ in 0..30 {
        w.frame(16.7);
    }
    check(&mut w, "battle", (480, 300));
    page(&mut w, (450, 360), 1.5);
    assert_eq!(w.frame(16.7), FramePlan::Redraw);
    check(&mut w, "battle, other size", (450, 360));
    // 225 x 180 CSS px, still times 1.5.
    page(&mut w, (450, 360), 2.0);
    assert_eq!(w.frame(16.7), FramePlan::Redraw);
    check(&mut w, "battle, other scale", (337, 270));
    page(&mut w, (480, 300), 1.5);
    w.ui(EngineCommand::SkipSiegeBattle);
    for _ in 0..40 {
        w.frame(100.0);
    }
    assert!(w.open() && w.last_frame().finished);
    check(&mut w, "end screen", (480, 300));
    w.close_screen();
    w.play_out();
    check(&mut w, "map after", (240, 150));
    // The next battle takes the scale the screen has when it opens.
    page(&mut w, (480, 300), 2.0);
    let next = super::battle::tests::setup(civ_view_model::BattleSide::Atk);
    test_battle(&mut w.world).sync(Some(&next)).expect("battle");
    w.frame(16.7);
    // It opened at scale 2, though nothing was drawn yet.
    page(&mut w, (160, 100), 1.0);
    check(&mut w, "next battle", (320, 200));
    for (what, got, want) in &seen {
        eprintln!("| {what} | {got:?} | {want:?} |");
    }
    assert_eq!(w.errors, Vec::<String>::new());
    assert!(seen.iter().all(|(_, got, want)| got == want), "{seen:?}");
}

/// `SkipSiegeBattle` of the UI in the middle, also while paused.
#[test]
fn skip_of_the_ui_ends_at_the_frame_of_the_engine() {
    for (game, frames, pause) in [
        (ram_and_towers(), 0, false),
        (ram_and_towers(), 1500, true),
        (catapult(), 300, false),
    ] {
        let mut w = Window::new(game);
        w.ui(START);
        for _ in 0..=frames {
            w.frame(16.7);
        }
        if pause {
            w.battle_key("p");
        }
        w.ui(EngineCommand::SkipSiegeBattle);
        w.frame(16.7);
        assert!(w.last_frame().finished);
        w.check_scene();
        assert!(w.open(), "the end is not shown");
        // 2 s of wall time, like the last damage labels.
        for _ in 0..19 {
            w.frame(100.0);
            assert!(w.open());
        }
        w.assert_told(0);
        w.frame(100.0);
        assert_eq!(w.errors, Vec::<String>::new());
        w.assert_map_is_back();
        w.assert_told(1);
    }
}

/// The UI thread skips while the window is about to step: the window waits for
/// the engine, then for the answer of the skip, and sends no step after the end.
#[test]
fn a_skip_of_another_thread_does_not_meet_a_step() {
    for frames in [10, 200, 600] {
        let mut w = Window::new(catapult());
        w.ui(START);
        for _ in 0..frames {
            w.frame(16.7);
        }
        let (engine, inbox) = (Arc::clone(&w.engine), w.inbox.clone());
        let ui = std::thread::spawn(move || {
            let skip = BridgeRequest::new("ui", EngineCommand::SkipSiegeBattle);
            handle_request(&engine, skip, |skip, r| inbox.accept(skip, r)).expect("skip");
        });
        while !ui.is_finished() {
            w.frame(16.7);
        }
        ui.join().expect("ui thread");
        for _ in 0..22 {
            w.frame(100.0);
        }
        assert_eq!(w.errors, Vec::<String>::new());
        w.assert_map_is_back();
    }
}

/// Aborted by the UI: the map comes back without a result.
#[test]
fn abort_of_the_ui_closes_the_battle() {
    let mut w = Window::new(catapult());
    let before = w.engine.lock().expect("lock").adapter().state().clone();
    w.ui(START);
    for _ in 0..50 {
        w.frame(16.7);
    }
    assert!(w.open());
    w.ui(EngineCommand::AbortSiegeBattle);
    w.frame(16.7);
    assert_eq!(w.errors, Vec::<String>::new());
    assert!(w.engine.lock().expect("lock").adapter().state() == &before);
    w.assert_map_is_back();
    w.assert_told(0);
}

/// The result applied by the UI first is not applied again by the window, and
/// `main`, which refreshes itself after its own command, is not told.
#[test]
fn finish_of_the_ui_is_not_repeated() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    assert!(w.open());
    w.ui(EngineCommand::FinishSiegeBattle);
    w.frame(100.0);
    for _ in 0..40 {
        w.frame(100.0);
    }
    assert_eq!(w.answers().len(), 3, "a command of the window");
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
    w.assert_told(0);
}

/// A new game during a battle: the old battle closes without a word, the
/// battle of the new session is not touched.
#[test]
fn a_new_session_closes_the_battle_of_the_old_one() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.frame(16.7);
    w.frame(16.7);
    assert!(w.open());
    let generation = new_session(&w.engine);
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert!(!w.open());

    // Again, now with a storm right after the new game.
    let generation = new_session(&w.engine);
    *w.engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(catapult());
    w.cmd(LoopCmd::SessionChanged { generation });
    w.ui(START);
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert!(w.open());
    w.play_out();
    assert_eq!(w.errors, Vec::<String>::new());
}

/// The same in a pause: no command goes to the engine, so only the
/// `SessionChanged` of the new game can close the old battle.
#[test]
fn a_new_session_closes_a_paused_battle() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.frame(16.7);
    w.battle_key("p");
    w.frame(16.7);
    assert!(w.open());
    // In the middle of a drag of the field.
    w.input(json!({ "kind": "mouseDown", "button": 0, "x": 240, "y": 150 }));
    w.input(json!({ "kind": "mouseMove", "x": 200, "y": 150 }));
    let generation = new_session(&w.engine);
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert!(!w.open());
    let map = w.rig.focus_state();
    for x in [100, 50, 10] {
        w.input(json!({ "kind": "mouseMove", "x": x, "y": 150 }));
    }
    w.frame(16.7);
    assert_eq!(w.rig.focus_state(), map, "the drag went on on the new map");
    w.input(json!({ "kind": "mouseRelease", "button": 0, "x": 10, "y": 150 }));
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_told(0);
    w.assert_map_is_back();
}

/// `engine_command` unlocks the engine before it sends `SessionChanged`: a
/// window frame in between (a step, the result, an answer of the UI) meets the
/// new session. The old battle closes without a word, a command or a reload of
/// the old session.
#[test]
fn a_frame_before_the_session_change_closes_the_old_battle_quietly() {
    #[derive(Debug, Clone, Copy, PartialEq)]
    enum Meets {
        Step,
        Finish,
        AbortAnswer,
    }
    for meets in [Meets::Step, Meets::Finish, Meets::AbortAnswer] {
        let mut w = Window::new(catapult());
        w.ui(START);
        w.frame(16.7);
        w.frame(16.7);
        match meets {
            Meets::Step => {}
            Meets::Finish => {
                w.ui(EngineCommand::SkipSiegeBattle);
                w.frame(16.7);
                for _ in 0..19 {
                    w.frame(100.0);
                }
            }
            Meets::AbortAnswer => w.ui(EngineCommand::AbortSiegeBattle),
        }
        if meets != Meets::Step {
            // The refresh of the command above is not the point here.
            w.state.plan();
            w.state.frame_ready();
        }
        assert!(w.open(), "{meets:?}");
        let answers = w.answers().len();
        let generation = new_session(&w.engine);
        let before = w.engine.lock().expect("lock").adapter().state().clone();
        // A reload of the old session fails in `Window::frame`.
        assert_eq!(w.frame(100.0), FramePlan::Redraw, "{meets:?}");
        assert!(!w.open(), "{meets:?}");
        for _ in 0..3 {
            let plan = w.frame(16.7);
            assert!(!matches!(plan, FramePlan::Reload { .. }), "{meets:?}");
        }
        w.cmd(LoopCmd::SessionChanged { generation });
        assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
        assert_eq!(w.errors, Vec::<String>::new(), "{meets:?}");
        assert_eq!(w.answers().len(), answers, "{meets:?}");
        w.assert_told(0);
        assert!(w.engine.lock().expect("lock").adapter().state() == &before);
        w.assert_map_is_back();
    }
}

/// The start of a storm is read only after the `SessionChanged` of a newer
/// game: the old battle does not stay on the screen.
#[test]
fn an_unread_start_of_the_old_session_does_not_stay() {
    let mut w = Window::new(catapult());
    w.ui(START);
    let generation = new_session(&w.engine);
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert_eq!(w.frame(16.7), FramePlan::Redraw);
    assert!(!w.open());
    w.frame(16.7);
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// The battle vanished from the engine: one line in the log, then the map.
#[test]
fn an_engine_error_is_reported_once_and_gives_the_map_back() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.frame(16.7);
    w.frame(16.7);
    assert!(w.engine_in_battle(), "the probe aborts the battle");
    for _ in 0..100 {
        w.frame(16.7);
    }
    assert_eq!(w.errors.len(), 1, "{:?}", w.errors);
    w.assert_map_is_back();
}

/// A battle the window cannot show is not left in the engine.
#[test]
fn a_battle_that_cannot_open_is_aborted_in_the_engine() {
    for missing in [false, true] {
        let mut w = Window::new(catapult());
        let request = BridgeRequest::new("ui", START);
        let inbox = w.inbox.clone();
        handle_request(&w.engine, request, |skip, response| {
            let mut bad = response.clone();
            let battle = bad.siege_battle.as_mut().expect("battle");
            let setup = battle.setup.as_mut().expect("setup");
            setup.grid.tiles.clear();
            if missing {
                // The next answer waits already.
                battle.setup.as_mut().expect("setup").siege_civ.clear();
                inbox.accept(skip, &bad);
                bad.siege_battle.as_mut().expect("battle").setup = None;
            }
            inbox.accept(skip, &bad);
        })
        .expect("start");
        w.frame(16.7);
        w.frame(16.7);
        assert_eq!(w.errors.len(), 1, "{:?}", w.errors);
        w.assert_map_is_back();
        // Aborted: the game is as before the storm.
        w.assert_told(0);
    }
}

/// The battle ended (skip of the UI) before the window failed to open it: it
/// cannot be aborted, so the window applies the result and tells `main` once.
#[test]
fn a_finished_battle_that_cannot_open_is_applied_and_told() {
    let mut w = Window::new(catapult());
    let inbox = w.inbox.clone();
    let start = BridgeRequest::new("ui", START);
    handle_request(&w.engine, start, |skip, response| {
        let mut bad = response.clone();
        let battle = bad.siege_battle.as_mut().expect("battle");
        battle.setup.as_mut().expect("setup").grid.tiles.clear();
        inbox.accept(skip, &bad);
    })
    .expect("start");
    w.ui(EngineCommand::SkipSiegeBattle);
    for _ in 0..3 {
        w.frame(16.7);
    }
    assert_eq!(w.errors.len(), 1, "{:?}", w.errors);
    let (_, after) = engine_alone(catapult());
    assert!(w.engine.lock().expect("lock").adapter().state() == &after);
    w.assert_told(1);
    w.assert_map_is_back();
}

/// Actions the scene cannot show: one line in the log, the battle goes on to
/// its result.
#[test]
fn a_playback_error_is_reported_once_and_the_battle_goes_on() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.frame(16.7);
    for _ in 0..3 {
        let step = EngineCommand::StepSiegeBattle {
            wall_ms: WallMs(16.0),
        };
        let inbox = w.inbox.clone();
        handle_request(&w.engine, BridgeRequest::new("ui", step), |skip, r| {
            let mut bad = r.clone();
            let battle = bad.siege_battle.as_mut().expect("battle");
            let t0 = battle.frame.as_ref().expect("frame").v_now;
            for _ in 0..2 {
                battle.actions.push(BattleActionDto {
                    t0,
                    action: BattleActionKindDto::Kill {
                        id: civ_view_model::ids::UnitId::try_new(999_999).expect("id"),
                    },
                });
            }
            inbox.accept(skip, &bad);
        })
        .expect("step");
        w.frame(16.7);
    }
    w.play_out();
    assert_eq!(w.errors.len(), 1, "{:?}", w.errors);
    let (_, after) = engine_alone(catapult());
    assert!(w.engine.lock().expect("lock").adapter().state() == &after);
    w.assert_map_is_back();
}

/// P stops the clock and the commands to the engine, not the camera.
#[test]
fn pause_stops_the_battle_but_not_its_camera() {
    let mut w = Window::new(catapult());
    w.ui(START);
    for _ in 0..200 {
        w.frame(16.7);
    }
    w.battle_key("p");
    let (at, answers) = (w.last_frame().v_now, w.answers().len());
    let cam = w.active().scene.field.camera;
    w.input(json!({ "kind": "keyDown", "key": "d" }));
    for _ in 0..100 {
        w.frame(100.0);
    }
    assert_eq!(w.answers().len(), answers, "a step in the pause");
    assert_eq!(w.active().engine_now, Some(at));
    assert!(w.active().scene.field.camera.target.x > cam.target.x);
    // The time of the pause does not come back.
    w.battle_key("p");
    w.frame(16.7);
    w.frame(16.7);
    let gone = w.last_frame().v_now - at;
    assert!(gone > 0.0 && gone <= 48.0, "{gone}");
    w.check_scene();

    // A pause after the end does not keep the battle.
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    w.battle_key("p");
    for _ in 0..21 {
        w.frame(100.0);
    }
    w.assert_map_is_back();
}

/// V: the engine and the playback take the next speed, 512x wraps to 1x.
#[test]
fn speed_key_changes_the_engine_and_the_playback() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.0);
    let speeds = [2.0, 4.0, 8.0, 16.0, 32.0, 64.0];
    for mul in speeds {
        w.battle_key("v");
        w.frame(16.0);
        let last = w.answers().iter().rev().find_map(|a| a.speed_mul);
        assert_eq!(last, Some(mul));
        assert_eq!(w.active().clock.speed_mul(), mul);
        assert_eq!(w.active().playback.opts().frame_ms, 16.0 * mul);
        let before = w.last_frame().v_now;
        for _ in 0..4 {
            w.frame(16.001);
            w.check_scene();
        }
        let gone = w.last_frame().v_now - before;
        assert!((gone - 64.0 * mul).abs() <= 16.0 * mul, "{mul}: {gone}");
    }
    // Four quick presses in one frame: 64x -> 128, 256, 512, 1x.
    for _ in 0..4 {
        w.battle_key("v");
    }
    w.frame(16.0);
    assert_eq!(w.active().clock.speed_mul(), 1.0);
    w.assert_told(0);
    // The rest at 16x has no playback error either.
    for _ in 0..4 {
        w.battle_key("v");
    }
    w.play_out();
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// Whether the bars of the units on the field have the rotation of
/// `lookAt(eye)`: +Z at the eye, +X level, +Y up. Written from the definition,
/// without the code that turns them. Returns the bars off the field.
fn bars_face_the_camera(w: &mut Window, what: &str) -> Vec<(String, [f64; 4])> {
    let a = w.active();
    let eye = a.scene.field.camera.position;
    let nodes = &a.scene.field.field.scene.nodes;
    let mut off = Vec::new();
    for u in a.scene.atk.iter().chain(&a.scene.def) {
        let bars = &nodes[u.bars.group];
        let (p, q) = (bars.position, bars.quaternion);
        if u.removed {
            off.push((u.spawn.id.clone(), [q.x, q.y, q.z, q.w]));
            continue;
        }
        let to_eye = [eye.x - p.x, eye.y - p.y, eye.z - p.z];
        let len = to_eye.iter().map(|c| c * c).sum::<f64>().sqrt();
        let forward = [
            2.0 * (q.x * q.z + q.w * q.y),
            2.0 * (q.y * q.z - q.w * q.x),
            1.0 - 2.0 * (q.x * q.x + q.y * q.y),
        ];
        for (f, e) in forward.iter().zip(to_eye) {
            assert!((f - e / len).abs() < 1e-9, "{what}: unit {}", u.spawn.id);
        }
        let right_y = 2.0 * (q.x * q.y + q.w * q.z);
        let up_y = 1.0 - 2.0 * (q.x * q.x + q.z * q.z);
        assert!(right_y.abs() < 1e-9 && up_y > 0.0, "{what}: tilted");
    }
    off
}

/// A whole storm with the camera moving all the time: walks, lunges, climbs,
/// deaths, a pause, a refresh of the map, the skip and the end screen. In every
/// frame to draw the bars face the camera of that frame; the bars of a dead unit
/// keep their last rotation (`if (!ru.dead)`, `battleScene.ts:9289`). The start,
/// the skip and the field under the end screen are drawn to a texture, the other
/// frames up to the scene given to the GPU (`BattleOverlay::drawn`).
#[test]
fn bars_face_the_camera_through_a_whole_storm() {
    let Some(mut screen) = Screen::new() else {
        return;
    };
    let mut w = Window::new(ram_and_towers());
    w.main = MainWindow::Shows;
    // The camera moves in steps of a fixed picture height: the size is free.
    w.cmd(LoopCmd::Resize {
        width: 48,
        height: 30,
    });
    w.ui(START);
    w.frame(16.0);
    screen.picture(&mut w, "bars");
    bars_face_the_camera(&mut w, "start");
    for _ in 0..4 {
        w.battle_key("v");
    }
    let mut gone: Vec<(String, [f64; 4])> = Vec::new();
    let keys = ["d", "s", "+", "a", "w", "-"];
    for i in 0..240 {
        let key = keys[(i / 5) % keys.len()];
        let kind = if i % 5 == 4 { "keyUp" } else { "keyDown" };
        w.input(json!({ "kind": kind, "key": key }));
        match i {
            100 | 120 => w.battle_key("p"),
            150 => w.cmd(LoopCmd::SessionChanged {
                generation: w.generation,
            }),
            _ => {}
        }
        if w.frame(16.7) == FramePlan::Present {
            continue;
        }
        assert!(test_battle(&mut w.world).drawn().is_some());
        let now = bars_face_the_camera(&mut w, &format!("frame {i}"));
        for old in &gone {
            assert!(now.contains(old), "frame {i}: a dead unit turned its bars");
        }
        gone = now;
        if w.last_frame().finished {
            break;
        }
    }
    let walking = w.last_frame();
    assert!(!walking.finished, "too fast for the skip");
    w.ui(EngineCommand::SkipSiegeBattle);
    assert_ne!(w.frame(16.7), FramePlan::Present);
    assert!(w.last_frame().finished);
    screen.picture(&mut w, "bars");
    let dead = bars_face_the_camera(&mut w, "after the skip");
    assert!(!dead.is_empty(), "nobody fell");
    // The field under the end screen.
    w.input(json!({ "kind": "keyDown", "key": "d" }));
    assert_eq!(w.frame(16.7), FramePlan::Redraw);
    screen.picture(&mut w, "bars");
    assert_eq!(bars_face_the_camera(&mut w, "end screen"), dead);
    assert_eq!(w.errors, Vec::<String>::new());
}

/// CPU time of turning the bars of one drawn frame, in the biggest battle of
/// the tests (`--ignored --nocapture`).
#[test]
#[ignore = "measurement"]
fn perf_bars_to_the_camera() {
    for (name, game) in panel_storms().into_iter().chain([("catapult", catapult())]) {
        let mut w = Window::new(game);
        w.ui(START);
        w.frame(16.0);
        let units = w.active().scene.atk.len() + w.active().scene.def.len();
        let n = 2000;
        let t = std::time::Instant::now();
        for _ in 0..n {
            std::hint::black_box(test_battle(&mut w.world).drawn());
        }
        let us = t.elapsed().as_secs_f64() * 1e6 / f64::from(n);
        println!("bars {name}: {units} units, {us:.1} us per frame (CPU)");
    }
}

/// H hides and shows the bars; a removed unit never gets its bars back.
#[test]
fn bars_key_toggles_the_bars_of_the_units_on_the_field() {
    let mut w = Window::new(catapult());
    w.ui(START);
    while !w.last_frame().units.iter().any(|u| u.removed || u.dead) {
        assert!(w.now < 3600.0, "the battle stands still");
        w.frame(100.0);
    }
    let shown = |w: &mut Window| -> (usize, usize) {
        let a = w.active();
        let units: Vec<_> = a.scene.atk.iter().chain(&a.scene.def).collect();
        let nodes = &a.scene.field.field.scene.nodes;
        let visible = units.iter().filter(|u| nodes[u.bars.group].visible);
        (visible.count(), units.iter().filter(|u| !u.removed).count())
    };
    let (visible, alive) = shown(&mut w);
    assert_eq!(visible, alive);
    w.battle_key("p");
    w.frame(16.0);
    w.battle_key("h");
    assert_eq!(w.frame(16.0), FramePlan::Redraw, "H in a pause");
    assert_eq!(shown(&mut w), (0, alive));
    w.battle_key("h");
    assert_eq!(shown(&mut w), (alive, alive));
}

/// A storm starts while the choice "city or unit?" (D2-43) is open, or with
/// the click that opens it still on its way: the battle closes the choice in
/// both windows, takes its own keys and clicks, and leaves none behind.
#[test]
fn a_storm_closes_the_choice_city_or_unit() {
    const HOME: (i32, i32) = (8, 3);
    for storm_first in [false, true] {
        let mut st = catapult().state().clone();
        st.selected_unit_id = None;
        let mut home = st.cities[0].clone();
        home.id = CityId::new(901);
        home.owner_id = PlayerId::new(HUMAN);
        home.position = PositionDto::new(8, 3);
        st.cities.push(home);
        let mut guard = st.units[0].clone();
        guard.id = UnitId::new(7900);
        guard.position = PositionDto::new(8, 3);
        st.units.push(guard);
        let economy = st.economy.units[&ANCHOR].clone();
        st.economy.units.insert(7900, economy);
        let mut w = Window::new(PlayableGame::from_state(st));
        w.main = MainWindow::Shows;

        let gate = w.gate.clone();
        let click = |w: &mut Window| {
            for kind in ["mouseDown", "mouseRelease"] {
                w.input(json!({ "kind": kind, "button": 0, "x": 240, "y": 150 }));
            }
        };
        // Each press on the map comes first, once (D2-47).
        let press = MainEvent::map_pressed(w.generation);
        let opened = |events: &[MainEvent]| match events {
            [first, MainEvent::CityPick(ToMain::Open { pick }), ..] if *first == press => {
                (pick.id, pick.city_id, pick.unit_ids.clone())
            }
            _ => panic!("no choice: {events:?}"),
        };
        let (q, r, dist) = (HOME.0, HOME.1, Some(9.0));
        w.rig.apply(&WindowInput::FocusHex { q, r, dist });

        if storm_first {
            w.ui(START);
            click(&mut w);
        } else {
            click(&mut w);
            w.frame(16.0);
            assert!(gate.is_open());
            w.ui(START);
        }
        assert!(gate.is_open() && !w.open());
        w.frame(16.0);
        assert!(w.open() && !gate.is_open(), "the choice covers the battle");
        let events = std::mem::take(&mut w.told);
        let (id, city, units) = opened(&events);
        assert_eq!((id, city, units), (1, 901, vec![7900]));
        let close = MainEvent::CityPick(ToMain::Close { id });
        assert_eq!(events[2..], [close]);
        // Late answers of `main` move no window over the battle.
        let focus_map = true;
        for late in [FromMain::Shown { id }, FromMain::Closed { id, focus_map }] {
            assert_eq!(answer(&gate, late), None);
        }

        // The keys of the choice stay in the window, those of the battle act.
        let mut guards = LoopStats::default();
        w.world.publish_key_guards(&mut guards);
        for (key, code) in [("1", "Digit1"), ("2", "Digit2"), ("Escape", "Escape")] {
            let sent = json!({ "kind": "keyDown", "key": key, "code": code, "repeat": false });
            let map_key = MapKey::from_payload(WINDOW_LABEL, &sent).expect("a key for main");
            let mut told = None;
            let to_main = |_: &str, key| {
                told = Some(serde_json::to_value(key)?);
                Ok::<_, serde_json::Error>(())
            };
            map_key.route(&guards, to_main).expect("routed");
            // Escape alone leaves the window, for an overlay of `main`
            // (`escapeOverlayStack.ts:59-66`).
            let want = (key == "Escape").then(|| overlay_escape(false));
            assert_eq!(told, want, "{key}");
            w.input(sent);
        }
        for key in ["v", "h", "p"] {
            w.battle_key(key);
        }
        w.frame(16.0);
        let a = w.active();
        let look = (a.clock.speed_idx(), a.bars_visible, a.clock.paused());
        assert_eq!(look, (1, false, true));
        w.battle_key("p");
        // A click in the battle neither asks nor cancels.
        click(&mut w);
        w.frame(16.0);
        assert!(w.open());
        assert_eq!(w.told, []);

        w.play_to_the_end();
        w.frame(16.0);
        w.close_screen();
        w.play_out();
        assert_eq!(w.errors, Vec::<String>::new());
        assert!(!gate.is_open());
        // Only the result of the battle.
        let result = MainEvent::state_changed(w.generation);
        assert_eq!(std::mem::take(&mut w.told), [result]);
        // The map takes the next click as if nothing had been open.
        w.rig.apply(&WindowInput::FocusHex { q, r, dist });
        click(&mut w);
        assert_eq!(opened(&w.told).0, 2);
        assert_eq!(w.told.len(), 2);
        click(&mut w);
        let close = MainEvent::CityPick(ToMain::Close { id: 2 });
        assert_eq!(w.told[2..], [press, close]);
        w.assert_map_is_back();
    }
}

/// A press on the map closes the side lists of `main` (D2-47): so does one
/// between the start of the storm and the opening of the battle, and the first
/// one after the battle; a press on the battle does not, in none of its phases.
#[test]
fn only_a_press_on_the_map_is_told_around_a_battle() {
    // An own unit away from the battle, free to be selected; without an own
    // city the click would found one.
    let mut st = catapult().state().clone();
    st.selected_unit_id = None;
    let mut home = st.cities[0].clone();
    home.id = CityId::new(901);
    home.owner_id = PlayerId::new(HUMAN);
    home.position = PositionDto::new(7, 1);
    st.cities.push(home);
    let mut guard = st.units[0].clone();
    guard.id = UnitId::new(7900);
    guard.position = PositionDto::new(7, 3);
    st.units.push(guard);
    let economy = st.economy.units[&ANCHOR].clone();
    st.economy.units.insert(7900, economy);
    let game = PlayableGame::from_state(st);

    let aim = |w: &mut Window| {
        let (q, r, dist) = (7, 3, Some(9.0));
        w.rig.apply(&WindowInput::FocusHex { q, r, dist });
    };
    let mouse = |w: &mut Window, kind: &str, button: u8| {
        w.input(json!({ "kind": kind, "button": button, "x": 240, "y": 150 }));
    };
    // What the click of one button tells `main`.
    let click = |w: &mut Window, button: u8| {
        assert_eq!(w.told, []);
        mouse(w, "mouseDown", button);
        mouse(w, "mouseRelease", button);
        std::mem::take(&mut w.told)
    };
    let quiet = |w: &mut Window, phase: &str| {
        assert!(w.open(), "{phase}");
        for button in [0, 1, 2] {
            assert_eq!(click(w, button), [], "{phase}: button {button}");
        }
    };

    // The same click with no storm at all: the press, then the selection.
    let mut plain = Window::new(game.clone());
    aim(&mut plain);
    let press = MainEvent::map_pressed(plain.generation);
    let selected = MainEvent::state_changed(plain.generation);
    assert_eq!(click(&mut plain, 0), [press, selected]);

    let mut w = Window::new(game);
    aim(&mut w);
    let press = MainEvent::map_pressed(w.generation);
    let changed = MainEvent::state_changed(w.generation);
    w.ui(START);
    assert!(!w.open());
    // The engine takes no order any more, the map is still on the screen.
    for button in [0, 1, 2] {
        assert_eq!(click(&mut w, button), from_ref(&press), "button {button}");
    }
    // Pressed on the map, released on the battle: told once.
    mouse(&mut w, "mouseDown", 0);
    w.frame(16.0);
    assert!(w.open());
    mouse(&mut w, "mouseRelease", 0);
    assert_eq!(std::mem::take(&mut w.told), from_ref(&press));

    quiet(&mut w, "first frame");
    for _ in 0..100 {
        w.frame(16.7);
    }
    quiet(&mut w, "running");
    w.battle_key("p");
    w.frame(16.7);
    quiet(&mut w, "paused");
    w.battle_key("p");
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    assert!(w.last_frame().finished);
    quiet(&mut w, "finished, still shown");
    // Pressed on the battle, released on the map: nothing.
    mouse(&mut w, "mouseDown", 0);
    for _ in 0..21 {
        w.frame(100.0);
    }
    assert!(!w.open());
    assert_eq!(
        std::mem::take(&mut w.told),
        from_ref(&changed),
        "the result"
    );
    aim(&mut w);
    mouse(&mut w, "mouseRelease", 0);
    // The first click after the battle is a plain one.
    assert_eq!(click(&mut w, 0), [press, changed]);
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// The mouse in the storm the engine runs: every button drags the field and the
/// wheel zooms while it runs and in a pause, at any speed. The end screen
/// covers the page in the web, so after the fight there is no new gesture; a
/// drag that has begun goes on until its release.
#[test]
fn the_mouse_moves_the_camera_of_a_running_storm() {
    let mut w = Window::new(catapult());
    w.main = MainWindow::Shows;
    let map = w.rig.focus_state();
    w.ui(START);
    w.frame(16.7);
    let camera = |w: &mut Window| *test_battle(&mut w.world).camera().expect("battle");
    let mouse = |w: &mut Window, kind: &str, button: u8, x: f64| {
        w.input(json!({ "kind": kind, "button": button, "x": x, "y": 150.0 }));
    };
    let to = |w: &mut Window, x: f64| w.input(json!({ "kind": "mouseMove", "x": x, "y": 150.0 }));
    let wheel = |w: &mut Window, delta: f64| {
        w.input(json!({ "kind": "wheel", "x": 240.0, "y": 150.0, "deltaY": delta }));
    };
    // `:12286-12288`: `dx * camDist * 1.2 / clientHeight`.
    let drags = |w: &mut Window, phase: &str| {
        for button in [0, 1, 2] {
            let before = camera(w);
            mouse(w, "mouseDown", button, 240.0);
            to(w, 230.0);
            let moved = camera(w).target.x - before.target.x;
            let web = 10.0 * before.dist * 1.2 / 300.0;
            assert!(
                (moved - web).abs() < 1e-9,
                "{phase} {button}: {moved} {web}"
            );
            assert_eq!(w.frame(16.7), FramePlan::Redraw, "{phase} {button}");
            to(w, 240.0);
            mouse(w, "mouseRelease", button, 240.0);
        }
        let before = camera(w).dist_target;
        wheel(w, -100.0);
        let web = before * (-0.12_f64).exp();
        assert!((camera(w).dist_target - web).abs() < 1e-9, "{phase}");
        for _ in 0..60 {
            w.frame(16.7);
        }
        assert!((camera(w).dist - web).abs() < 1e-9, "{phase}: zoomed");
    };
    drags(&mut w, "running");
    w.battle_key("v");
    drags(&mut w, "faster");
    w.battle_key("p");
    w.frame(16.7);
    drags(&mut w, "paused");
    w.battle_key("p");

    mouse(&mut w, "mouseDown", 0, 240.0);
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    w.frame(16.7);
    assert!(w.last_frame().finished);
    let before = camera(&mut w);
    to(&mut w, 230.0);
    let dragged = camera(&mut w);
    assert!(dragged.target.x > before.target.x, "the drag goes on");
    mouse(&mut w, "mouseRelease", 0, 230.0);
    for button in [0, 1, 2] {
        mouse(&mut w, "mouseDown", button, 240.0);
        to(&mut w, 100.0);
        mouse(&mut w, "mouseRelease", button, 100.0);
        wheel(&mut w, 100.0);
        w.frame(16.7);
        assert_eq!(camera(&mut w), dragged, "under the end screen");
    }
    // The screen is closed with a button down: the map does not move.
    mouse(&mut w, "mouseDown", 0, 240.0);
    w.close_screen();
    w.frame(16.7);
    w.frame(16.7);
    assert!(!w.open());
    to(&mut w, 100.0);
    to(&mut w, 50.0);
    w.frame(16.7);
    assert_eq!(w.rig.focus_state(), map);
    mouse(&mut w, "mouseRelease", 0, 50.0);
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// The storms of `testdata/siege-end.json`: won, lost and a draw at the round
/// cap (no machine, the wall stands).
fn end_scenes() -> [(&'static str, PlayableGame); 3] {
    let (w, l) = ("Wojownik", "Łucznik");
    [
        ("victory", ram_and_towers()),
        ("defeat", besieged(&["mury"], false, &[w], &[w, w, l, l])),
        ("draw", besieged(&["mury"], false, &[w, w], &[w])),
    ]
    .map(|(name, game)| {
        // The city of a known civilization: the label comes from the engine.
        let mut st = game.state().clone();
        let mut plan = PlayableStartPlan::from_cluster_plan(PositionDto::new(8, 3), None);
        plan.ai_owners.push(PlayableAiOwner {
            owner_id: PlayerId::new(ENEMY),
            civ_id: "grecy".into(),
            display_name: "Grecy".into(),
        });
        st.start_plan = Some(plan);
        st.refresh_owner_labels();
        (name, PlayableGame::from_state(st))
    })
}

/// The end screen of three real storms, the event for `main` and its answers.
/// The node test `siegeEnd.test.mjs` shows the same events on the real
/// `main.ts` and sends the same answers. `CIV_SIEGE_END_WRITE=1` writes the
/// fixture anew.
#[test]
fn the_end_screen_carries_the_result_of_the_engine() {
    let mut events = Vec::new();
    for (name, game) in end_scenes() {
        let mut w = Window::new(game.clone());
        w.main = MainWindow::Shows;
        w.ui(START);
        if name == "defeat" {
            w.play_to_the_end();
        } else {
            w.ui(EngineCommand::SkipSiegeBattle);
        }
        w.frame(16.0);
        w.frame(16.0);
        let end = w.end_screen().clone();
        assert_eq!((end.id, end.session_generation), (1, w.generation));
        w.assert_told(0);

        // Twice at once: one result.
        w.close_screen();
        w.close_screen();
        w.frame(16.0);
        // And once more when the map is already back.
        w.close_screen();
        w.frame(16.0);
        assert_eq!(w.applied(), 1, "{name}");
        // Only the first answer moves a window: not over what the player does.
        assert_eq!(w.raised, [UI_WINDOW_LABEL, WINDOW_LABEL], "{name}");
        w.assert_map_is_back();
        w.assert_told(1);
        assert_eq!(w.errors, Vec::<String>::new());

        // The screen said what the engine then put on the map.
        let answers = w.answers();
        let result = answers.iter().find_map(|a| a.result.clone());
        let result = result.expect("result");
        assert_eq!((end.winner, end.round_no), (result.winner, result.round_no));
        let sides = [(&end.atk, &end.stats.atk), (&end.def, &end.stats.def)];
        let rows = sides.iter().flat_map(|(side, _)| &side.units);
        let last = w.last_frame();
        let mut on_map = 0;
        for ((unit, row), now) in answers[0].units.iter().zip(rows).zip(&last.units) {
            let of_unit = |u: &&SiegeUnitHpDto| u.unit_id.to_string() == unit.unit_id;
            let Some(hp) = result.hp.iter().find(of_unit) else {
                continue;
            };
            on_map += 1;
            if row.fate == siege_end::Fate::Destroyed {
                // Fled from the field: "Zniszczone" in the web too
                // (`_removeUnitFromScene` sets `dead`), but back on the map.
                assert!(now.routed && now.removed, "{name}: {}", unit.unit_id);
            } else {
                assert_eq!((hp.hp + 0.5).floor(), row.hp_after, "{name}");
            }
        }
        assert_eq!(on_map, result.hp.len(), "{name}");
        for (side, stats) in sides {
            assert_eq!(side.units.len(), stats.total as usize);
            let fell = |u: &&siege_end::UnitRow| u.fate != siege_end::Fate::Survived;
            assert_eq!(side.units.iter().filter(fell).count(), stats.lost as usize);
        }

        let mut open = serde_json::to_value(&w.screen[0]).expect("json");
        open["end"]["sessionGeneration"] = json!(1);
        events.push(json!({ "name": name, "open": open }));
    }
    let got = json!({
        "event": siege_end::SIEGE_END_EVENT,
        "scenes": events,
        "ask": siege_end::ToMain::Ask { id: 1 },
        "close": siege_end::ToMain::Close { id: 1 },
        "shown": { "kind": "siegeEndShown", "id": 1 },
        "closed": { "kind": "siegeEndClosed", "id": 1, "focusMap": true },
        "refused": { "kind": "siegeEndRefused", "id": 1 },
    });
    if std::env::var_os("CIV_SIEGE_END_WRITE").is_some() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/src/gpu3d/testdata/siege-end.json"
        );
        let text = serde_json::to_string_pretty(&got).expect("json");
        std::fs::write(path, text + "\n").expect("write");
        return;
    }
    let want: Value =
        serde_json::from_str(include_str!("testdata/siege-end.json")).expect("fixture");
    assert_eq!(got, want);
    for kind in ["shown", "closed", "refused"] {
        assert!(siege_end::FromMain::from_payload(UI_WINDOW_LABEL, &want[kind]).is_some());
    }
    for bad in [
        json!({ "kind": "siegeEndClosed", "id": 1 }),
        json!({ "kind": "siegeEndShown" }),
    ] {
        assert_eq!(
            siege_end::FromMain::from_payload(UI_WINDOW_LABEL, &bad),
            None
        );
    }
}

/// The end of a fight with the screen on its way to `main`.
fn ended(main: MainWindow) -> Window {
    let mut w = Window::new(catapult());
    w.main = main;
    w.ui(START);
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.0);
    assert!(w.open());
    w
}

/// Frames of 100 ms until the battle closes.
fn frames_left(w: &mut Window) -> usize {
    for i in 1..1000 {
        w.frame(100.0);
        if !w.open() {
            return i;
        }
    }
    panic!("the battle was left");
}

/// The battle is never left: a `main` that says nothing gets
/// [`siege_end::SILENCE_MS`], one that cannot show the screen the time of the
/// last damage labels.
#[test]
fn the_window_ends_the_battle_when_main_does_not_show_the_end() {
    // No answer at all.
    let mut w = ended(MainWindow::Silent);
    assert_eq!(frames_left(&mut w), 50);
    let asked = |w: &Window| {
        let ask = |e: &&siege_end::ToMain| matches!(e, siege_end::ToMain::Ask { .. });
        w.screen.iter().filter(ask).count()
    };
    assert!(asked(&w) >= 4);
    // A slow `main` takes the screen away and moves no window any more.
    assert_eq!(w.screen.last(), Some(&siege_end::ToMain::Close { id: 1 }));
    w.main_answers(&json!({ "kind": "siegeEndShown", "id": 1 }));
    w.close_screen();
    w.frame(100.0);
    assert_eq!(w.raised, Vec::<&str>::new());
    assert_eq!((w.applied(), w.errors.len()), (1, 0));
    w.assert_told(1);

    // The page of `main` went away while the screen was there.
    let mut w = ended(MainWindow::Shows);
    for _ in 0..300 {
        w.frame(100.0);
        assert!(w.open());
    }
    w.main = MainWindow::Silent;
    let left = frames_left(&mut w);
    // The last answer is up to a question old.
    assert!((40..=51).contains(&left), "{left}");
    w.assert_told(1);

    // It is back and knows nothing about the battle: the next question ends it.
    let mut w = ended(MainWindow::Shows);
    for _ in 0..300 {
        w.frame(100.0);
    }
    w.main = MainWindow::Refuses;
    let left = frames_left(&mut w);
    assert!(left <= 11, "{left}");
    w.assert_told(1);

    // It refuses at once, and an event that cannot be sent.
    let mut w = ended(MainWindow::Refuses);
    assert_eq!(frames_left(&mut w), 20);
    let mut w = Window::new(catapult());
    w.ui(START);
    w.ui(EngineCommand::SkipSiegeBattle);
    let mut frames = 0;
    while frames == 0 || w.open() {
        frames += 1;
        assert!(frames < 30, "the battle waits for an event that was lost");
        let mut errors = Vec::new();
        w.now += 0.1;
        let time = (0.1, w.now);
        let report = &mut |e| errors.push(e);
        tick_frame(&mut w.state, &mut w.world, &mut w.rig, time, true, report);
        super::runtime::send_to_main(&mut w.world, &|_| false);
        assert_eq!(errors, Vec::<String>::new());
    }
    assert_eq!(w.applied(), 1);
}

/// A new game under the end screen: the screen goes away, nothing is applied
/// and a late "Powrót na mapę" does nothing to the new session.
#[test]
fn a_new_session_takes_the_end_screen_away() {
    let mut w = ended(MainWindow::Shows);
    let generation = new_session(&w.engine);
    let before = w.engine.lock().expect("lock").adapter().state().clone();
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
    assert!(!w.open());
    assert_eq!(w.screen.last(), Some(&siege_end::ToMain::Close { id: 1 }));
    w.close_screen();
    for _ in 0..80 {
        w.frame(100.0);
    }
    assert_eq!(w.applied(), 0);
    assert_eq!(w.raised, [UI_WINDOW_LABEL]);
    w.assert_told(0);
    assert_eq!(w.errors, Vec::<String>::new());
    assert!(w.engine.lock().expect("lock").adapter().state() == &before);

    // Closed just before the window hears of the new game.
    let mut w = ended(MainWindow::Shows);
    w.close_screen();
    new_session(&w.engine);
    let before = w.engine.lock().expect("lock").adapter().state().clone();
    w.frame(16.7);
    assert!(!w.open());
    assert_eq!((w.applied(), w.errors.len()), (0, 0));
    w.assert_told(0);
    assert!(w.engine.lock().expect("lock").adapter().state() == &before);
}

/// The next storm has its own screen; an answer about the last one is late.
#[test]
fn the_end_screen_of_the_next_storm_is_a_new_one() {
    let mut w = ended(MainWindow::Shows);
    w.close_screen();
    w.frame(16.0);
    assert!(!w.open());
    *w.engine.lock().expect("lock").adapter_mut() = CivEngineAdapter::from_game(catapult());
    w.ui(START);
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.0);
    assert_eq!(w.end_screen().id, 2);
    let old = json!({ "kind": "siegeEndClosed", "id": 1, "focusMap": true });
    w.main_answers(&old);
    w.frame(100.0);
    assert!(w.open());
    // In the 2D view the window of the map stays where it is.
    w.main_answers(&json!({ "kind": "siegeEndClosed", "id": 2, "focusMap": false }));
    w.frame(100.0);
    assert!(!w.open());
    assert_eq!(w.raised, [UI_WINDOW_LABEL, WINDOW_LABEL, UI_WINDOW_LABEL]);
    assert_eq!((w.applied(), w.errors.len()), (2, 0));
}

/// The payloads of `input.js` (fixture checked by `map3dInput.test.mjs`): only
/// V, H and P act in a battle, no key acts on the map.
#[test]
fn battle_keys_do_what_the_fixture_says() {
    let keys: Vec<Value> =
        serde_json::from_str(include_str!("testdata/battle-keys.json")).expect("fixture");
    let mut w = Window::new(catapult());
    let look = |w: &mut Window| {
        let a = w.active();
        (a.clock.speed_idx(), a.bars_visible, a.clock.paused())
    };
    for key in keys.iter().filter(|k| !k["effect"].is_null()) {
        w.input(key["sent"].clone());
        assert_eq!(w.frame(16.0), FramePlan::Present, "on the map: {key}");
    }
    w.ui(START);
    w.frame(16.0);
    for key in &keys {
        let (idx, bars, paused) = look(&mut w);
        w.input(key["sent"].clone());
        w.frame(16.0);
        let want = match key["effect"].as_str() {
            Some("speed") => (idx + 1, bars, paused),
            Some("bars") => (idx, !bars, paused),
            Some("pause") => (idx, bars, !paused),
            _ => (idx, bars, paused),
        };
        assert_eq!(look(&mut w), want, "{key}");
    }
    assert!(w.open());
    assert_eq!(w.errors, Vec::<String>::new());
    let selected = w
        .engine
        .lock()
        .expect("lock")
        .adapter()
        .state()
        .selected_unit_id;
    assert_eq!(selected, Some(ANCHOR), "Escape reached the map");
}

/// The battle keys of `testdata/key-layouts.json` (see `battle_camera.rs`),
/// pressed in the 3D window and in `main`.
#[test]
fn keyboard_layouts_work_the_battle_keys_like_the_web() {
    let layouts: Vec<Value> =
        serde_json::from_str(include_str!("testdata/key-layouts.json")).expect("fixture");
    let look = |w: &mut Window| {
        let a = w.active();
        (a.clock.speed_idx(), a.bars_visible, a.clock.paused())
    };
    for (sender, payloads) in [(WINDOW_LABEL, "sent"), (UI_WINDOW_LABEL, "main")] {
        let mut w = Window::new(catapult());
        w.ui(START);
        w.frame(16.0);
        let mut acted = 0;
        for step in layouts
            .iter()
            .flat_map(|l| l["steps"].as_array().expect("steps"))
        {
            let (idx, bars, paused) = look(&mut w);
            for sent in step[payloads].as_array().expect("payloads") {
                if MapKey::from_payload(sender, sent).is_none() {
                    w.input_from(sender, sent.clone());
                }
            }
            w.frame(16.0);
            let acts = |name: &str| {
                let acts = step["acts"].as_array();
                acts.is_some_and(|a| a.iter().any(|x| x == name))
            };
            let speed = idx + usize::from(acts("speed"));
            let want = (speed, bars != acts("bars"), paused != acts("pause"));
            assert_eq!(look(&mut w), want, "{sender}: {step}");
            acted += usize::from(look(&mut w) != (idx, bars, paused));
        }
        assert_eq!(acted, 8, "{sender}");
        assert_eq!(w.errors, Vec::<String>::new());
    }
}

/// Cost of the battle (`--ignored --nocapture`): the time the window holds the
/// engine lock for one step and the time of one frame.
#[test]
#[ignore = "measurement"]
fn perf_siege_step_and_frame() {
    fn median(mut v: Vec<f64>) -> (f64, f64) {
        v.sort_by(f64::total_cmp);
        (v[v.len() / 2], v[v.len() - 1])
    }
    let ms = |t: std::time::Instant| t.elapsed().as_secs_f64() * 1000.0;
    for (name, presses) in [("1x", 0), ("16x", 4), ("512x", 9)] {
        let mut w = Window::new(ram_and_towers());
        let mut screen = Screen::new();
        w.ui(START);
        w.frame(16.0);
        for _ in 0..presses {
            w.battle_key("v");
        }
        let (mut ticks, mut frames) = (Vec::new(), Vec::new());
        while w.open() && !w.last_frame().finished && ticks.len() < 400 {
            let t = std::time::Instant::now();
            w.frame(16.7);
            ticks.push(ms(t));
            if let Some(screen) = screen.as_mut().filter(|_| ticks.len() % 100 == 1) {
                let t = std::time::Instant::now();
                screen.picture(&mut w, "perf");
                frames.push(ms(t));
            }
        }
        let n = ticks.len();
        println!("tick {name}: median/max {:.2?} ms (n={n})", median(ticks));
        if let Some(screen) = &screen {
            let f = median(frames);
            println!("render {name} {}: {f:.1?} ms", screen.ctx.describe());
        }
    }
    // The lock alone, on the state of a standard map.
    let params: StartGameParams = StartGameParams {
        map_size: "Standardowy".to_owned(),
        ..Default::default()
    };
    let big = PlayableGame::new(params).expect("standard map");
    let size = big.state().map.tiles.len();
    let t = std::time::Instant::now();
    for _ in 0..50 {
        std::hint::black_box(big.state().clone());
    }
    println!("copy of a state with {size} tiles: {:.2} ms", ms(t) / 50.0);
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(ram_and_towers()));
    bridge
        .handle(BridgeRequest::new("p", START))
        .expect("start");
    let mut steps = Vec::new();
    for _ in 0..2000 {
        let wall_ms = WallMs(16.0);
        let t = std::time::Instant::now();
        let cmd = EngineCommand::StepSiegeBattle { wall_ms };
        bridge.handle(BridgeRequest::new("p", cmd)).expect("step");
        steps.push(ms(t));
    }
    println!("engine step 1x: median/max {:.3?} ms", median(steps));
}

/// `testdata/city-attack.json`. The node test `cityAttack.test.mjs` gives
/// `event` to the real `main.ts`, checks that its storm button sends `command`
/// and that every refusal is explained to the player.
#[derive(serde::Deserialize)]
struct AttackFixture {
    event: Value,
    shown: Value,
    command: Value,
    refusals: Vec<Refusal>,
}

/// The answer of the engine to `command` in another state of the game.
#[derive(Debug, PartialEq, serde::Deserialize)]
struct Refusal {
    name: String,
    error: Value,
}

fn attack_fixture() -> AttackFixture {
    serde_json::from_str(include_str!("testdata/city-attack.json")).expect("fixture")
}

/// The game of the attack tests, not besieged yet, changed by `change`.
fn walled(change: impl FnOnce(&mut PlayableState)) -> PlayableGame {
    let mut st = catapult().state().clone();
    st.oblegane.clear();
    change(&mut st);
    PlayableGame::from_state(st)
}

fn set_type(st: &mut PlayableState, id: u64, ty: &str) {
    st.economy.units.get_mut(&id).expect("unit").type_id = Some(ty.to_owned());
}

fn unit_mut(st: &mut PlayableState, id: u64) -> &mut PlayableUnit {
    let unit = st.units.iter_mut().find(|u| u.id.get() == id);
    unit.expect("unit")
}

fn relation(st: &mut PlayableState, status: RelationStatus) {
    let pair = CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY));
    let relation = Relation::new(50.0, 50.0, status);
    st.war.diplomacy.set_relation(pair, relation);
}

impl Window {
    /// A left click of the page on the walled city; what it asked `main`.
    fn click_city(&mut self) -> Vec<Value> {
        let (q, r, dist) = (4, 3, Some(9.0));
        self.rig.apply(&WindowInput::FocusHex { q, r, dist });
        for kind in ["mouseDown", "mouseRelease"] {
            self.input(json!({ "kind": kind, "button": 0, "x": 240, "y": 150 }));
        }
        let told = std::mem::take(&mut self.told);
        let asked = told.iter().filter(|e| e.name() == CITY_ATTACK_EVENT);
        asked
            .map(|e| serde_json::to_value(e).expect("event"))
            .collect()
    }

    fn game(&self) -> PlayableState {
        let engine = self.engine.lock().expect("lock");
        engine.adapter().state().clone()
    }
}

/// From the click of the page on the city to the map after the battle: the
/// click asks `main`, the command `main` answers with opens the battle.
#[test]
fn a_click_on_a_walled_city_asks_and_the_answer_of_main_starts_the_storm() {
    let AttackFixture {
        mut event,
        shown,
        command,
        ..
    } = attack_fixture();
    let mut w = Window::new(walled(|_| {}));
    let before = w.game();
    event["sessionGeneration"] = json!(w.generation);
    assert_eq!(w.click_city(), [event]);
    w.frame(16.0);
    assert!(before == w.game(), "the click changed the game");
    assert!(
        !w.open() && !w.engine_in_battle(),
        "the click began a battle"
    );

    // `main` comes to the front with the choice; the map takes clicks under it.
    assert!(FromMain::from_payload(WINDOW_LABEL, &shown).is_none());
    let shown = FromMain::from_payload(UI_WINDOW_LABEL, &shown).expect("answer");
    assert_eq!(answer(&w.gate, shown), Some(UI_WINDOW_LABEL));
    assert_eq!(w.click_city().len(), 1, "a second click asks again");

    w.ui(serde_json::from_value(command).expect("command"));
    w.frame(16.0);
    assert!(w.open(), "the window did not open the battle");
    assert_eq!(w.click_city(), [] as [Value; 0], "a click in the battle");
    w.play_out();
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_told(1);
    w.assert_map_is_back();
}

/// The whole way of the player: the click on the city, the storm button of
/// `main`, the battle, the end screen, back to the map. `siegeEnd.test.mjs`
/// goes the same way on the real `main.ts` with the same fixtures.
#[test]
fn from_the_click_on_the_city_to_the_map_through_the_end_screen() {
    let AttackFixture { event, command, .. } = attack_fixture();
    // The won storm of `testdata/siege-end.json`, not besieged yet.
    let [(name, game), ..] = end_scenes();
    let mut st = game.state().clone();
    st.oblegane.clear();
    let mut w = Window::new(PlayableGame::from_state(st));
    w.main = MainWindow::Shows;
    let asked = w.click_city();
    assert_eq!(asked.len(), 1);
    for key in ["cityId", "attacker"] {
        assert_eq!(asked[0][key], event[key], "{key}");
    }
    w.ui(serde_json::from_value(command).expect("command"));
    w.frame(16.0);
    assert!(w.open());
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.0);
    w.frame(16.0);

    // The event the front shows.
    let mut end = serde_json::to_value(&w.screen).expect("json");
    end[0]["end"]["sessionGeneration"] = json!(1);
    let fixture: Value =
        serde_json::from_str(include_str!("testdata/siege-end.json")).expect("fixture");
    assert_eq!(fixture["scenes"][0]["name"], name);
    assert_eq!(end, json!([fixture["scenes"][0]["open"]]));

    // Under the screen the map takes nothing: no press for the lists of
    // `main`, no question about the city.
    for _ in 0..100 {
        assert_eq!(w.click_city(), [] as [Value; 0]);
        w.frame(100.0);
        assert!(w.open());
    }
    w.input(json!({ "kind": "mouseDown", "button": 0, "x": 240, "y": 150 }));
    w.input(json!({ "kind": "mouseRelease", "button": 0, "x": 240, "y": 150 }));
    w.assert_told(0);
    assert_eq!(w.applied(), 0);

    w.close_screen();
    w.close_screen();
    for _ in 0..30 {
        w.frame(100.0);
    }
    assert_eq!(w.applied(), 1);
    w.assert_told(1);
    assert_eq!(w.raised, [UI_WINDOW_LABEL, WINDOW_LABEL]);
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// `resolveEnemyCityClick` and the gates behind it, in both directions.
#[test]
fn the_choice_opens_when_the_web_opens_it() {
    type Change = fn(&mut PlayableState);
    const SECOND: u64 = ANCHOR + 1;
    fn tired(st: &mut PlayableState, ids: std::ops::Range<u64>) {
        for id in ids {
            unit_mut(st, id).movement = 0u8.into();
        }
    }
    fn besieged_by_a_third_player(st: &mut PlayableState) {
        st.oblegane.insert(CityId::new(CITY));
        st.players.push(PlayablePlayer {
            id: PlayerId::new(102),
            name: "trzeci".into(),
            civilization: "grecy".into(),
            is_human: false,
        });
        let mut unit = st.units[0].clone();
        unit.id = UnitId::new(9000);
        unit.owner_id = PlayerId::new(102);
        unit.position = PositionDto::new(3, 3);
        st.units.insert(0, unit);
        let economy = st.economy.units[&ANCHOR].clone();
        st.economy.units.insert(9000, economy);
    }
    let cases: [(&str, Change, Option<u64>); 16] = [
        ("an army at the wall", |_| {}, Some(ANCHOR)),
        (
            "palisade, walls and fort",
            |st| {
                let built = vec!["fort".to_owned()];
                st.stores.buildings_by_city.insert(CITY, built);
            },
            Some(ANCHOR),
        ),
        (
            "no wall",
            |st| {
                st.stores
                    .buildings_by_city
                    .insert(CITY, vec!["garnizon".to_owned()]);
            },
            None,
        ),
        ("peace", |st| relation(st, RelationStatus::Neutral), None),
        (
            "nothing selected, an army",
            |st| st.selected_unit_id = None,
            None,
        ),
        (
            "nothing selected, one unit",
            |st| {
                st.selected_unit_id = None;
                st.units
                    .retain(|u| u.owner_id.get() != HUMAN || u.id.get() == ANCHOR);
            },
            Some(ANCHOR),
        ),
        (
            "a foreign unit selected",
            |st| st.selected_unit_id = Some(8001),
            None,
        ),
        (
            "another unit of the army",
            |st| st.selected_unit_id = Some(SECOND),
            Some(SECOND),
        ),
        (
            "a scout leads an army",
            |st| set_type(st, ANCHOR, "Zwiadowca"),
            Some(SECOND),
        ),
        (
            "a scout alone",
            |st| {
                set_type(st, ANCHOR, "Zwiadowca");
                st.units
                    .retain(|u| u.owner_id.get() != HUMAN || u.id.get() == ANCHOR);
            },
            None,
        ),
        ("no movement left", |st| tired(st, ANCHOR..ANCHOR + 6), None),
        (
            "only another unit can attack",
            |st| {
                tired(st, ANCHOR..SECOND);
                tired(st, SECOND + 1..ANCHOR + 6);
            },
            Some(SECOND),
        ),
        (
            "several others can attack",
            |st| tired(st, ANCHOR..SECOND),
            None,
        ),
        (
            "two hexes away",
            |st| {
                for id in ANCHOR..ANCHOR + 6 {
                    unit_mut(st, id).position = PositionDto::new(6, 3);
                }
            },
            None,
        ),
        // `siege_panel`: the first besieger, also without movement.
        (
            "the own siege",
            |st| {
                st.oblegane.insert(CityId::new(CITY));
                tired(st, ANCHOR..ANCHOR + 6);
                st.selected_unit_id = Some(SECOND);
            },
            Some(ANCHOR),
        ),
        (
            "the siege of a third player",
            besieged_by_a_third_player,
            None,
        ),
    ];
    for (name, change, attacker) in cases {
        let mut w = Window::new(walled(change));
        let before = w.game();
        let asked = w.click_city();
        let asked: Vec<_> = asked.iter().map(|e| e["attacker"]["id"].as_u64()).collect();
        let wanted: Vec<_> = attacker.map(Some).into_iter().collect();
        assert_eq!(asked, wanted, "{name}");
        if let Some(unit_id) = attacker {
            assert!(before == w.game(), "{name}: the click changed the game");
            // The engine takes the unit of the choice.
            let city_id = CITY;
            w.ui(EngineCommand::StartSiegeStorm { city_id, unit_id });
        }
        assert_eq!(w.engine_in_battle(), attacker.is_some(), "{name}");
    }
}

/// What the engine answers when the game has changed under the open choice.
#[test]
fn refused_storms_answer_what_the_fixture_says() {
    type Change = fn(&mut PlayableState);
    fn no_defenders(st: &mut PlayableState) {
        st.units.retain(|u| u.owner_id.get() == HUMAN);
    }
    let cases: [(&str, Change); 7] = [
        ("peace", |st| relation(st, RelationStatus::Neutral)),
        ("the unit has moved", |st| {
            unit_mut(st, ANCHOR).position = PositionDto::new(7, 3)
        }),
        ("the unit has no movement", |st| {
            unit_mut(st, ANCHOR).movement = 0u8.into()
        }),
        ("the unit is gone", |st| {
            st.units.retain(|u| u.id.get() != ANCHOR)
        }),
        ("the wall is gone", |st| {
            st.stores.buildings_by_city.clear();
        }),
        ("no defenders", |st| {
            no_defenders(st);
            set_type(st, ANCHOR + 5, "Wojownik");
        }),
        ("the city is the player's", |st| {
            let city = st.cities.iter_mut().find(|c| c.id.get() == CITY);
            city.expect("city").owner_id = PlayerId::new(HUMAN);
        }),
    ];
    let fixture = attack_fixture();
    let mut got = Vec::new();
    for (name, change) in cases {
        let w = Window::new(walled(change));
        let before = w.game();
        let command = serde_json::from_value(fixture.command.clone()).expect("command");
        let request = BridgeRequest::new("ui", command);
        let error = handle_request(&w.engine, request, |_, _| {}).expect_err(name);
        assert!(before == w.game() && !w.engine_in_battle(), "{name}");
        let error = serde_json::to_value(error).expect("error");
        let name = name.to_owned();
        got.push(Refusal { name, error });
    }
    assert_eq!(got, fixture.refusals);
}

/// Pin `main.ts:36830-36834`: no defenders, and the attacking catapult passes the capture gate, so the city
/// is taken without a battle and the machines ready in the city are spent.
#[test]
fn no_defenders_with_a_catapult_takes_the_city_without_battle() {
    let w = Window::new(walled(|st| {
        st.units.retain(|u| u.owner_id.get() == HUMAN);
        st.siege_machines_ready
            .insert(CityId::new(CITY), vec![PlayableSiegeMachineKind::Taran]);
    }));
    let fixture = attack_fixture();
    let command = serde_json::from_value(fixture.command).expect("command");
    let request = BridgeRequest::new("ui", command);
    handle_request(&w.engine, request, |_, _| {}).expect("taken without a battle");
    assert!(!w.engine_in_battle(), "no battle");
    let after = w.game();
    let city = after.cities.iter().find(|c| c.id.get() == CITY);
    assert_eq!(city.expect("city").owner_id, PlayerId::new(HUMAN));
    assert!(!after.siege_machines_ready.contains_key(&CityId::new(CITY)));
}

// ---- The side panels "wall" and "forces" (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224) ----

/// `testdata/battle-panels.json`: real storms and what `_updateSiegeHud` of the
/// web pin counts for them (`gen-battle-panels.cjs`). The node test
/// `src/battlePanels/page.test.mjs` draws the same states next to the web.
fn panel_storms() -> [(&'static str, PlayableGame); 2] {
    let (w, l, k) = ("Wojownik", "Łucznik", "Katapulta");
    [
        ("ram", ram_and_towers()),
        (
            "both",
            besieged(&["mury"], true, &[w, k, "Konnica", k], &[w, k, l]),
        ),
    ]
}

/// The kinds of actions the web panels depend on.
fn moves_the_panels(action: &BattleActionKindDto) -> bool {
    use BattleActionKindDto as A;
    matches!(
        action,
        A::Turn { .. }
            | A::Kill { .. }
            | A::Leave { .. }
            | A::WallDamage { .. }
            | A::WallBreach { .. }
            | A::GateDamage { .. }
            | A::GateBreach {}
    )
}

/// The storm as the web would see it: units, wall and actions per answer.
fn panel_scene(name: &str, answers: &[SiegeBattlePayload]) -> Value {
    let start = &answers[0];
    let setup = start.setup.as_ref().expect("setup");
    let units = setup.units.iter().map(|u| {
        let class = siege_end::setup_unit(u).expect("class");
        json!({ "id": u.id, "side": u.side, "Jednostka": class.jednostka, "Typ": class.typ })
    });
    let frame = start.frame.as_ref().expect("frame");
    let rows = frame.wall.tile_hp.iter().map(|t| {
        assert_eq!(t.hp, 640.0, "a whole wall");
        t.row
    });
    let steps = answers.iter().filter(|a| {
        let running = a.phase == SiegeBattlePhaseDto::Running;
        running && a.frame.as_ref().is_some_and(|f| !f.finished)
    });
    let steps = steps.filter_map(|a| {
        let actions = a.actions.iter().map(|a| &a.action);
        let actions: Vec<_> = actions.filter(|a| moves_the_panels(a)).collect();
        (!actions.is_empty()).then_some(actions)
    });
    whole_numbers(json!({
        "name": name,
        "cityName": "Twierdza",
        "units": units.collect::<Vec<_>>(),
        "wallRows": rows.collect::<Vec<_>>(),
        "steps": steps.collect::<Vec<_>>(),
    }))
}

/// `386.0` as `386`, like JavaScript writes it.
fn whole_numbers(value: Value) -> Value {
    match value {
        Value::Array(list) => list.into_iter().map(whole_numbers).collect(),
        Value::Object(map) => {
            let map = map.into_iter().map(|(k, v)| (k, whole_numbers(v)));
            Value::Object(map.collect())
        }
        Value::Number(n) => match n.as_f64().filter(|_| n.is_f64()) {
            #[allow(clippy::cast_possible_truncation)]
            Some(x) if x.fract() == 0.0 => json!(x as i64),
            _ => Value::Number(n),
        },
        other => other,
    }
}

/// Two real storms through the window loop: the panels get the states the
/// web counts, once each, and go away with the end of the fight.
/// `CIV_BATTLE_PANELS_WRITE=<file>` writes the input of `gen-battle-panels.cjs`.
#[test]
fn the_panels_show_what_the_web_counts() {
    let fixture: Value =
        serde_json::from_str(include_str!("testdata/battle-panels.json")).expect("json");
    let mut played = Vec::new();
    for (i, (name, game)) in panel_storms().into_iter().enumerate() {
        let mut w = Window::new(game);
        assert_eq!(w.panels, [], "{name}: before the battle");
        w.ui(START);
        w.play_to_the_end();
        assert_eq!(
            w.panels.last(),
            Some(&None),
            "{name}: the end screen covers them"
        );
        let shown = w.panels[..w.panels.len() - 1].iter();
        let shown: Vec<Value> = shown.map(|p| json!(p.as_ref().expect("no gap"))).collect();
        w.play_out();
        assert_eq!(w.panels.len(), shown.len() + 1, "{name}: after the end");
        assert_eq!(w.errors, Vec::<String>::new());

        let mut scene = panel_scene(name, &w.answers());
        let web = &fixture["scenes"][i]["web"];
        if std::env::var_os("CIV_BATTLE_PANELS_WRITE").is_none() {
            assert_eq!(&json!(shown), web, "{name}");
            scene["web"] = web.clone();
            assert!(scene == fixture["scenes"][i], "{name}: another storm");
        }
        played.push(scene);
    }
    if let Some(file) = std::env::var_os("CIV_BATTLE_PANELS_WRITE") {
        std::fs::write(file, json!({ "scenes": played }).to_string()).expect("write");
    }
}

/// The actions say the same as the frame of the engine: nobody is counted
/// twice and nothing changes the wall behind the back of the panels.
#[test]
fn the_panels_agree_with_the_frame_at_each_hit() {
    for (name, game) in panel_storms().into_iter().chain([("catapult", catapult())]) {
        let mut w = Window::new(game);
        w.ui(START);
        let mut hits = 0;
        while !w.last_frame().finished {
            let told = w.panels.len();
            w.frame(16.0);
            let Some(Some(hud)) = w.panels.get(told).cloned() else {
                continue;
            };
            if told == 0 {
                continue; // Counted before the units are placed.
            }
            hits += 1;
            let frame = w.last_frame();
            let setup = w.answers()[0].setup.clone().expect("setup");
            let alive = |side| {
                let of = |id| setup.units.iter().find(|u| u.id == id).expect("unit").side;
                let on = frame.units.iter().filter(|u| !u.dead && !u.removed);
                on.filter(|u| of(u.id) == side).count()
            };
            use civ_view_model::battle::BattleSide::{Atk, Def};
            let forces = [hud.catapults, hud.rams, hud.infantry].map(|n| n.expect("known"));
            // A unit may fall after the hit in the same step.
            assert!(forces.iter().sum::<usize>() >= alive(Atk), "{name}");
            assert!(hud.garrison >= alive(Def), "{name}");
            assert_eq!(hud.gate_open, frame.wall.gate_open, "{name}");
            let sum: f64 = frame.wall.tile_hp.iter().map(|t| t.hp).sum();
            let rows = frame.wall.tile_hp.len();
            #[allow(clippy::cast_precision_loss, clippy::cast_possible_truncation)]
            let pct = (sum / (rows as f64 * 640.0) * 100.0).round() as i64;
            assert!((hud.wall_integrity_pct - pct).abs() <= 3, "{name}: {pct}");
        }
        assert!(hits > 2, "{name}: {hits} hits");
    }
}

/// Keys leave the panels alone; skip, abort and a new game take them away.
#[test]
fn the_panels_live_as_long_as_the_fight() {
    let begin = || {
        let mut w = Window::new(ram_and_towers());
        w.ui(START);
        for _ in 0..3 {
            w.frame(16.7);
        }
        assert!(matches!(w.panels[..], [Some(_)]), "{:?}", w.panels);
        w
    };
    let mut w = begin();
    for key in ["v", "p", "h", "p"] {
        w.battle_key(key);
        w.frame(16.7);
        w.frame(16.7);
    }
    assert_eq!(w.panels.len(), 1, "a key moved the panels");
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    assert!(w.open(), "the field stays under the end screen");
    assert_eq!(w.panels.last(), Some(&None));

    let mut w = begin();
    w.ui(EngineCommand::AbortSiegeBattle);
    w.frame(16.7);
    assert_eq!(w.panels.last(), Some(&None));
    w.ui(START);
    w.frame(16.7);
    assert!(matches!(w.panels[..], [Some(_), None, Some(_)]));

    let mut w = begin();
    let generation = new_session(&w.engine);
    w.cmd(LoopCmd::SessionChanged { generation });
    w.frame(16.7);
    assert_eq!(w.panels.last(), Some(&None));
}

/// The loop ends during a battle: the panels do not stay on the screen.
#[test]
fn the_end_of_the_loop_takes_the_panels_away() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.7);
    let sent = Mutex::new(Vec::new());
    let to_main = |event: MainEvent| {
        sent.lock().expect("sent").push(event);
        true
    };
    drop(LastEvents::new(&mut w.world, &to_main));
    assert_eq!(
        sent.into_inner().expect("sent"),
        [MainEvent::BattlePanels(None)]
    );
}

// ---- The map under a battle (R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224) ----

/// The city of [`besieged`] that nobody storms.
const OTHER_CITY: u64 = 1;

impl Window {
    /// `main` sends the interface state of the map for `generation`.
    fn main_state(&mut self, generation: u64, change: &Value) {
        let mut state = map_ui(change);
        state["sessionGeneration"] = json!(generation);
        self.input_from(UI_WINDOW_LABEL, state);
    }

    /// The map as the scene draws it: whether it has borders, its cities, the
    /// cities with a badge.
    fn on_map(&mut self) -> (bool, Vec<u64>, Vec<u64>) {
        let camera = self.rig.pick_camera().expect("camera");
        let (width, height) = self.state.size();
        let scene = test_scene_mut(&mut self.world);
        let mut list = scene.object_batches(&initial_zoom_flags()).expect("map");
        let labels = scene.label_batches(&camera, width, height);
        list.extend(labels.expect("labels"));
        let ids = |kind: &str| -> Vec<u64> {
            let rest = list.iter().filter_map(|b| b.label.strip_prefix(kind));
            let id = rest.filter_map(|r| r.split(|c: char| !c.is_ascii_digit()).next());
            let ids: BTreeSet<u64> = id.map(|id| id.parse().expect("city id")).collect();
            ids.into_iter().collect()
        };
        let borders = list.iter().any(|b| b.label.starts_with("territory:"));
        (borders, ids("city:"), ids("badge:"))
    }
}

/// The city panel is opened, changes its city and stays open over a storm: the
/// map follows `main`, the battle does not notice, and after it the map is the
/// one of the panel until the panel closes.
#[test]
fn the_city_panel_over_a_storm_changes_only_the_map_under_it() {
    let mut w = Window::new(catapult());
    let generation = w.generation;
    let both = vec![OTHER_CITY, CITY];
    assert_eq!(w.on_map(), (true, both.clone(), both.clone()));
    w.main_state(generation, &json!({ "borders": false }));
    w.ui(START);
    w.battle_key("p");
    for _ in 0..3 {
        w.frame(16.7);
    }
    w.battle_key("p");
    w.frame(0.0);
    assert!(w.open() && w.active().clock.paused());
    let mut screen = Screen::new();
    let field = screen.as_mut().map(|s| s.picture(&mut w, "panel-field"));
    let camera = w.active_camera();

    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "saveFocus" }));
    let panel = |city: u64| json!({ "borders": false, "cityPanel": city });
    w.main_state(generation, &panel(OTHER_CITY));
    assert_eq!(w.frame(0.0), FramePlan::Redraw);
    assert_eq!(w.on_map(), (true, vec![OTHER_CITY], vec![]));
    // The arrow of the panel, pressed in the 3D window; `main` answers.
    for kind in ["codeDown", "codeUp"] {
        w.input(json!({ "kind": kind, "key": "ArrowLeft", "code": "ArrowLeft" }));
        w.frame(0.0);
    }
    w.main_state(generation, &panel(CITY));
    w.frame(0.0);
    assert_eq!(w.on_map(), (true, vec![CITY], vec![]));
    assert_eq!(w.active_camera(), camera, "the arrow moved the battle");
    if let (Some(screen), Some(field)) = (screen.as_mut(), &field) {
        let now = screen.picture(&mut w, "panel-open");
        assert!(now.data == field.data, "the battle shows the panel");
    }
    // A refresh of the game in the middle of the battle.
    w.cmd(LoopCmd::SessionChanged { generation });
    assert_eq!(w.frame(0.0), FramePlan::Reload { generation });
    assert!(w.open());
    assert_eq!(w.on_map(), (true, vec![CITY], vec![]));

    w.battle_key("p");
    w.play_out();
    w.frame(16.7);
    assert!(w.rig.city_panel_open());
    assert_eq!(w.on_map(), (true, vec![CITY], vec![]), "after the battle");
    w.main_state(generation, &json!({ "borders": false }));
    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "restoreFocus" }));
    w.frame(16.7);
    assert_eq!(w.on_map(), (false, both.clone(), both));
    assert_eq!(w.errors, Vec::<String>::new());
    w.assert_map_is_back();
}

/// A new game and a loaded one during a storm with the city panel open: the
/// battle, its panels, the city panel and the switches of the old game are
/// gone; what `main` has already sent for the new game counts.
#[test]
fn another_game_during_a_storm_starts_with_its_own_map() {
    let save = {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        new_game(&engine);
        let saved = send(&engine, EngineCommand::SaveGame).save_game;
        saved.expect("save")
    };
    for (load, early) in [(false, false), (false, true), (true, false), (true, true)] {
        let what = format!("load {load}, early state {early}");
        let mut w = Window::new(catapult());
        let old = w.generation;
        w.ui(START);
        w.frame(16.7);
        w.frame(16.7);
        w.input_from(UI_WINDOW_LABEL, json!({ "kind": "saveFocus" }));
        let bare = json!({ "borders": false, "tradeRoutes": false, "cityPanel": OTHER_CITY });
        w.main_state(old, &bare);
        w.frame(16.7);
        assert!(w.open() && w.rig.city_panel_open(), "{what}");
        assert_eq!(w.on_map(), (true, vec![OTHER_CITY], vec![]), "{what}");

        let generation = if load {
            let save = save.clone();
            let loaded = send(&w.engine, EngineCommand::LoadGame { save });
            loaded.session_generation.expect("generation")
        } else {
            new_game(&w.engine)
        };
        assert!(generation > old, "{what}");
        if early {
            w.main_state(generation, &json!({ "borders": false }));
        }
        // The last word of the panel of the old game.
        w.main_state(old, &bare);
        w.cmd(LoopCmd::SessionChanged { generation });
        assert_eq!(w.frame(16.7), FramePlan::Reload { generation }, "{what}");
        assert!(!w.open() && !w.rig.city_panel_open(), "{what}");
        assert_eq!(w.panels.last(), Some(&None), "{what}");
        let (borders, cities, badges) = w.on_map();
        assert_eq!(borders, !early, "{what}");
        assert!(cities.len() > 1 && cities == badges, "{what}: {cities:?}");
        assert!(!cities.contains(&CITY), "{what}");
        w.main_state(old, &bare);
        w.frame(16.7);
        assert_eq!(
            w.on_map(),
            (borders, cities, badges),
            "{what}: a late state"
        );
        assert_eq!(w.errors, Vec::<String>::new(), "{what}");
        w.assert_map_is_back();
    }
}

/// Cost of the panels in one window frame (`--ignored --nocapture`): reading
/// the field, and the message for the page when something has changed.
#[test]
#[ignore = "measurement"]
fn perf_battle_panels() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    let mut panels = BattlePanels::default();
    let (mut quiet, mut changed) = (Vec::new(), Vec::new());
    let (mut seen, mut bytes) = (0, 0);
    let mut before: Option<Value> = None;
    while !w.last_frame().finished {
        w.frame(16.7);
        let answers = w.answers_from(seen);
        seen += answers.len();
        let canvas = canvas_of(&w.rig.client_rect());
        let active = w.active();
        let t = std::time::Instant::now();
        for answer in &answers {
            panels.note(answer, || Some("Twierdza".to_owned()));
        }
        panels.look(Some(active), &canvas);
        let change = panels.take_change();
        let page = change.map(|p| p.as_ref().map(for_page));
        let us = t.elapsed().as_secs_f64() * 1e6;
        if let Some(Some(page)) = page {
            changed.push(us);
            let old = before.replace(page.clone());
            let new = page.as_object().expect("object").iter();
            let new = new.filter(|(k, v)| old.as_ref().is_none_or(|old| old[*k] != **v));
            bytes += new
                .map(|(k, v)| k.len() + v.to_string().len())
                .sum::<usize>();
        } else {
            quiet.push(us);
        }
    }
    println!("panels: {} B in {} messages", bytes, changed.len());
    for (name, mut v) in [("without a change", quiet), ("with a change", changed)] {
        v.sort_by(f64::total_cmp);
        let n = v.len();
        let (mid, high) = (v[n / 2], v[n * 99 / 100]);
        println!("panels {name}: median {mid:.2} us, p99 {high:.2} us (n={n})");
    }
}

// ---- The panel "Tempo + minimap" (R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224) ----

/// `testdata/battle-minimap.json`: what the web pin draws and does
/// (`gen-battle-minimap.cjs`). The node test `page.minimap.test.mjs` plays the
/// same on the real page.
fn minimap_fixture() -> Value {
    serde_json::from_str(include_str!("testdata/battle-minimap.json")).expect("json")
}

impl Window {
    /// The panels as the page has them now.
    fn board(&self) -> Value {
        for_page(self.boards.last().and_then(Option::as_ref).expect("panels"))
    }

    /// The page sends `input` of the battle `battle`.
    fn page(&self, battle: &Value, input: &Value) -> Result<(), String> {
        let sent = json!({ "kind": "input", "battle": battle, "input": input });
        let from: FromPage = serde_json::from_value(sent).map_err(|e| e.to_string())?;
        let FromPage::Input { battle, input } = from else {
            panic!("another message");
        };
        self.inbox.panels().accept(battle, input)
    }
}

/// Real storms: at each moment the minimap has the tiles, the units and the
/// frame of the web, with the camera anywhere.
/// `CIV_BATTLE_MINIMAP_WRITE=<file>` writes the input of the generator.
#[test]
fn the_minimap_shows_what_the_web_draws() {
    let write = std::env::var_os("CIV_BATTLE_MINIMAP_WRITE");
    // Read back from the text as the same number.
    let short = |v: f64| (v * 1e6).round() / 1e6;
    let fixture = minimap_fixture();
    let mut storms = Vec::new();
    for (n, (name, game)) in panel_storms().into_iter().enumerate() {
        let mut w = Window::new(game);
        w.ui(START);
        w.frame(16.7);
        let start = w.board()["field"].clone();
        let start = start["terrain"].as_str().expect("tiles").to_owned();
        let setup = w.answers()[0].setup.clone().expect("setup");
        let siege = w.active().scene.field.siege.as_ref().expect("siege");
        let cells = [siege.wall_col, siege.gate_col, siege.gate_row];
        let (mut moments, mut opened, mut read) = (Vec::new(), 0, 0);
        for i in 0.. {
            w.frame(100.0);
            if w.last_frame().finished {
                break;
            }
            let fallen = w.answers_from(read);
            let fell = |a: &BattleActionDto| {
                matches!(
                    a.action,
                    BattleActionKindDto::WallBreach { .. } | BattleActionKindDto::GateBreach {}
                )
            };
            if i % 60 != 0 && !fallen.iter().flat_map(|a| &a.actions).any(fell) {
                continue;
            }
            read += fallen.len();
            // The camera goes over the field: drags, zoom, clicks on the map.
            let x = 240.0 + f64::from(i % 7) * 30.0 - 90.0;
            w.input(json!({ "kind": "mouseDown", "button": 0, "x": 240.0, "y": 150.0 }));
            w.input(json!({ "kind": "mouseMove", "x": x, "y": x - 100.0 }));
            w.input(json!({ "kind": "mouseRelease", "button": 0, "x": x, "y": x - 100.0 }));
            let delta = if i % 2 == 0 { -260.0 } else { 200.0 };
            w.input(json!({ "kind": "wheel", "x": x, "y": 150.0, "deltaY": delta }));
            w.frame(0.0);
            let fallen = fallen.iter().flat_map(|a| &a.actions).map(|a| &a.action);
            let (mut walls, mut gate) = (Vec::new(), false);
            for action in fallen {
                match action {
                    BattleActionKindDto::WallBreach { row } => walls.push(*row),
                    BattleActionKindDto::GateBreach {} => gate = true,
                    _ => {}
                }
            }
            let units = w.last_frame().units;
            let units = units
                .iter()
                .map(|u| json!([u.col, u.row, u.dead || u.removed]));
            let units: Vec<_> = units.collect();
            let camera = w.active().scene.field.camera;
            let place = [camera.target.x, camera.target.z, camera.dist].map(short);
            let board = w.board();
            let now = board["field"]["terrain"].as_str().expect("tiles");
            assert_eq!(now.len(), start.len());
            let changed = now.bytes().zip(start.bytes()).enumerate();
            let changed: Vec<_> = changed
                .filter_map(|(at, (a, b))| (a != b).then_some(at))
                .collect();
            opened = opened.max(changed.len());
            let mut moment = whole_numbers(json!({
                "walls": walls, "gate": gate, "units": units,
                "camera": place,
            }));
            if write.is_none() {
                let web = &fixture["storms"][n]["moments"][moments.len()]["web"];
                let got = json!({
                    "opened": changed, "units": board["units"], "viewport": board["viewport"],
                });
                assert_eq!(&got, web, "{name} @{i}");
                moment["web"] = web.clone();
            }
            moments.push(moment);
        }
        assert!(opened > 0 && moments.len() > 5, "{name}: {opened}");
        assert_eq!(w.errors, Vec::<String>::new());
        let units = setup.units.iter();
        let units = units.map(|u| json!({ "id": u.id, "side": u.side }));
        let storm = json!({
            "name": name, "terrain": start, "playerSide": setup.player_side,
            "wallCol": cells[0], "gateCol": cells[1], "gateRow": cells[2],
            "units": units.collect::<Vec<_>>(), "moments": moments,
        });
        if write.is_none() {
            assert!(storm == fixture["storms"][n], "{name}: another storm");
        }
        storms.push(storm);
    }
    if let Some(file) = write {
        std::fs::write(file, json!({ "storms": storms }).to_string()).expect("write");
    }
}

/// Clicks, drags and buttons of the panel, mixed with the keys and the wheel of
/// the 3D window: after each frame the camera, the frame on the minimap, the
/// pause and the speed are those of the web.
#[test]
fn clicks_and_drags_of_the_page_work_like_in_the_web() {
    let fixture = minimap_fixture();
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.7);
    let size = w.state.size();
    assert_eq!(
        fixture["window"],
        json!({ "width": size.0, "height": size.1 })
    );
    let battle = w.board()["battle"].clone();
    let steps = fixture["gestures"].as_array().expect("gestures");
    let mut last = Value::Null;
    for step in steps {
        let name = &step["name"];
        for event in step["events"].as_array().expect("events") {
            match event["on"].as_str().expect("on") {
                "key" => w.battle_key(event["key"].as_str().expect("key")),
                "keydown" => w.input(json!({ "kind": "keyDown", "key": event["key"] })),
                "keyup" => w.input(json!({ "kind": "keyUp", "key": event["key"] })),
                "wheel" => {
                    let delta = &event["deltaY"];
                    w.input(json!({ "kind": "wheel", "x": 9.0, "y": 9.0, "deltaY": delta }));
                }
                _ => {}
            }
            for sent in event["sent"].as_array().expect("sent") {
                w.page(&battle, sent).expect("accepted");
            }
        }
        let boards = w.boards.len();
        let plan = w.frame(16.7);
        let web = &step["web"];
        let camera = w.active().scene.field.camera;
        for (got, want) in [
            (camera.target.x, &web["x"]),
            (camera.target.z, &web["z"]),
            (camera.dist, &web["dist"]),
        ] {
            let want = want.as_f64().expect("number");
            assert!((got - want).abs() < 1e-9, "{name}: {got} {want}");
        }
        let place = json!([web["x"], web["z"], web["dist"]]);
        if place != last {
            assert_eq!(plan, FramePlan::Redraw, "{name}: no new picture");
        }
        last = place;
        assert!(w.boards.len() <= boards + 1, "{name}: twice in a frame");
        let board = w.board();
        assert_eq!(board["viewport"], web["viewport"], "{name}");
        assert_eq!(
            whole_numbers(board["tempo"].clone()),
            web["tempo"],
            "{name}"
        );
        // One state: the clock of the scene and of the engine.
        let clock = w.active().clock;
        assert_eq!(json!(clock.paused()), web["tempo"]["paused"], "{name}");
        let engine = w.answers().iter().rev().find_map(|a| a.speed_idx);
        let engine = json!(engine.unwrap_or(0));
        assert_eq!(engine, web["tempo"]["speedIdx"], "{name}");
    }
    assert!(steps.len() > 40);
    assert_eq!(w.errors, Vec::<String>::new());
}

/// The page can use only the panels of the battle on the screen, and only in
/// its field.
#[test]
fn inputs_of_the_page_end_with_the_fight() {
    let pause = json!({ "do": "pause" });
    let mut w = Window::new(ram_and_towers());
    assert!(w.page(&json!(1), &pause).is_err(), "no battle");
    w.ui(START);
    w.frame(16.7);
    let first = w.board()["battle"].clone();
    for (col, row) in [(68, 0), (0, 156), (u32::MAX, 0)] {
        let go = json!({ "do": "go", "col": col, "row": row });
        assert!(w.page(&first, &go).is_err(), "({col}, {row})");
    }
    assert!(w
        .page(&json!(first.as_u64().expect("id") + 1), &pause)
        .is_err());
    assert_eq!(w.inbox.panels().take(), []);
    // A drag without its press moves nothing.
    let camera = w.active().scene.field.camera;
    let drag = json!({ "do": "drag", "dx": 0.5, "dy": 0.5 });
    w.page(&first, &drag).expect("accepted");
    w.frame(16.7);
    assert_eq!(w.active().scene.field.camera, camera);

    // An input on its way when the fight ends is dropped.
    w.page(&first, &pause).expect("accepted");
    w.page(&first, &json!({ "do": "faster" }))
        .expect("accepted");
    w.ui(EngineCommand::SkipSiegeBattle);
    w.frame(16.7);
    assert_eq!(w.boards.last(), Some(&None), "under the end screen");
    let clock = w.active().clock;
    assert_eq!((clock.paused(), clock.speed_idx()), (false, 0));
    assert!(w.page(&first, &pause).is_err(), "after the fight");
    for _ in 0..21 {
        w.frame(100.0);
    }
    assert!(w.page(&first, &pause).is_err(), "on the map");
    w.assert_map_is_back();

    // The next battle, and a new game in the middle of it.
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.7);
    let first = w.board()["battle"].clone();
    w.ui(EngineCommand::AbortSiegeBattle);
    w.ui(START);
    w.frame(16.7);
    let second = w.board()["battle"].clone();
    assert_ne!(first, second);
    assert!(w.page(&first, &pause).is_err(), "the last battle");
    w.page(&second, &pause).expect("this battle");
    let generation = new_session(&w.engine);
    w.cmd(LoopCmd::SessionChanged { generation });
    assert!(w.page(&second, &pause).is_err(), "a new game");
    w.frame(16.7);
    assert_eq!(w.boards.last(), Some(&None));
    assert_eq!(w.inbox.panels().take(), Vec::<PanelInput>::new());
}

/// A press on the panels of a storm reaches `main` once, as a gesture of the battle audio.
#[test]
fn a_press_on_the_panels_is_a_gesture_of_the_battle_audio() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.7);
    let battle = w.board()["battle"].clone();
    let audio = |w: &Window| {
        let of = |n: &&&str| **n == super::battle_audio::BATTLE_AUDIO_EVENT;
        w.names.iter().filter(of).count()
    };
    let before = audio(&w);
    w.frame(16.7);
    assert_eq!(audio(&w), before, "no sound is due in these frames");
    w.page(&battle, &json!({ "do": "gesture" }))
        .expect("accepted");
    w.frame(16.7);
    assert_eq!(audio(&w), before + 1);
    w.frame(16.7);
    assert_eq!(audio(&w), before + 1, "once per press");
}

// ---- The minimap of a battle and a march on the map (D2-52B with D2-25) ----

/// A storm that opens over a unit on its way: `main` hears of the state and
/// never of an arrival, so no other army is selected under the battle, and the
/// page with the minimap gets what it gets without the march. Without a storm
/// the same march is told once, after its state.
#[test]
fn a_storm_over_a_march_keeps_the_minimap_and_tells_no_arrival() {
    const SCOUT: u64 = 7900;
    let play = |march: bool, storm: bool| {
        // Without an own city the click would found one.
        let mut st = catapult().state().clone();
        let mut home = st.cities[0].clone();
        home.id = CityId::new(901);
        home.owner_id = PlayerId::new(HUMAN);
        home.position = PositionDto::new(7, 1);
        st.cities.push(home);
        let mut scout = st.units[0].clone();
        scout.id = UnitId::new(SCOUT);
        scout.position = PositionDto::new(8, 3);
        scout.movement = 4u8.into();
        scout.movement_max = 4u8.into();
        st.units.push(scout);
        let economy = st.economy.units[&ANCHOR].clone();
        st.economy.units.insert(SCOUT, economy);
        st.selected_unit_id = Some(SCOUT);
        let mut w = Window::new(PlayableGame::from_state(st));
        w.frame(16.7);
        if march {
            let (q, r, dist) = (7, 3, Some(9.0));
            w.rig.apply(&WindowInput::FocusHex { q, r, dist });
            for kind in ["mouseDown", "mouseRelease"] {
                w.input(json!({ "kind": kind, "button": 0, "x": 240, "y": 150 }));
            }
        }
        for _ in 0..2 {
            w.frame(16.7);
        }
        assert_eq!(test_move_anim(&w.world).is_some(), march, "a glide");
        assert_eq!(w.told.len(), usize::from(march), "only the press");
        w.told.clear();
        w.names.clear();
        if storm {
            w.ui(START);
            w.frame(16.7);
            assert!(w.open());
            let told: &[_] = if march {
                &[PANELS_EVENT, STATE_EVENT]
            } else {
                &[PANELS_EVENT]
            };
            assert_eq!(w.names, told, "the first frame of the battle");
            w.play_out();
        }
        for _ in 0..60 {
            w.frame(16.7);
        }
        assert_eq!(w.errors, Vec::<String>::new());
        w
    };

    let marched = play(true, false);
    assert_eq!(marched.names, [STATE_EVENT, ARRIVED_EVENT]);
    let arrived = serde_json::to_value(&marched.told[1]).expect("event");
    assert_eq!(arrived["unitId"], SCOUT);

    let (alone, over) = (play(false, true), play(true, true));
    // The end of the way and the result of the battle.
    over.assert_told(2);
    alone.assert_told(1);
    assert!(alone.boards.len() > 5, "the minimap has not moved");
    assert!(alone.boards == over.boards, "another minimap over a march");
}

// ---- The minimap of a battle and the interface state of the map (D2-52B with D2-56) ----

/// The same storm twice, once with the city panel opened, changed, refreshed
/// and closed over it while the player drags the minimap: the page gets the
/// same states and the camera ends in the same place.
#[test]
fn the_city_panel_over_a_storm_does_not_change_the_minimap() {
    let play = |panel: bool| {
        let mut w = Window::new(catapult());
        let generation = w.generation;
        w.ui(START);
        w.frame(16.7);
        let battle = w.board()["battle"].clone();
        let mut cameras = Vec::new();
        for i in 0..60 {
            let page = match i {
                5 => Some(json!({ "do": "go", "col": 20, "row": 40 })),
                10 => Some(json!({ "do": "grab" })),
                11..=40 => Some(json!({ "do": "drag", "dx": 0.1, "dy": f64::from(i) * -0.01 })),
                45 => Some(json!({ "do": "faster" })),
                50 | 55 => Some(json!({ "do": "pause" })),
                _ => None,
            };
            if let Some(input) = page {
                w.page(&battle, &input).expect("accepted");
            }
            let open = |city: u64| json!({ "borders": false, "cityPanel": city });
            let arrow =
                |kind: &str| json!({ "kind": kind, "key": "ArrowLeft", "code": "ArrowLeft" });
            match i {
                _ if !panel => {}
                8 => {
                    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "saveFocus" }));
                    w.main_state(generation, &open(OTHER_CITY));
                    assert!(w.rig.city_panel_open());
                    assert_eq!(w.on_map().1, [OTHER_CITY]);
                }
                // The arrow changes the city; the battle does not get it.
                20 => w.input(arrow("codeDown")),
                22 => {
                    w.input(arrow("codeUp"));
                    w.main_state(generation, &open(CITY));
                    assert_eq!(w.on_map().1, [CITY]);
                }
                30 => w.cmd(LoopCmd::SessionChanged { generation }),
                52 => {
                    w.main_state(generation, &json!({ "tradeRoutes": false }));
                    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "restoreFocus" }));
                    assert!(!w.rig.city_panel_open());
                }
                _ => {}
            }
            w.frame(16.7);
            cameras.push(w.active_camera());
        }
        assert_eq!(w.errors, Vec::<String>::new());
        (w.boards, cameras)
    };
    let (alone, with_panel) = (play(false), play(true));
    let views = alone.0.iter().flatten().map(|b| b.viewport);
    let mut views: Vec<_> = views.collect();
    views.dedup();
    assert!(views.len() > 5, "the minimap has not moved: {views:?}");
    assert!(alone.0 == with_panel.0, "another minimap under the panel");
    assert!(alone.1 == with_panel.1, "another camera under the panel");
}

impl Window {
    /// A `gpu3d_input` call of the 3D window with the key guards of this
    /// moment (`Gpu3dHandle::take`): the key `main` gets, or `None`.
    fn key_on_map(&mut self, sent: &Value) -> Option<Value> {
        let mut guards = LoopStats::default();
        publish_guards(&self.world, &self.rig, &mut guards);
        let Some(key) = MapKey::from_payload(WINDOW_LABEL, sent) else {
            self.input(sent.clone());
            return None;
        };
        let mut told = None;
        key.route(&guards, |_, key| {
            told = Some(serde_json::to_value(key)?);
            Ok::<_, serde_json::Error>(())
        })
        .expect("emit");
        told
    }
}

/// Escape and the city keys over a storm with the city panel open (D2-65,
/// D2-66), during a drag of the minimap and in a pause: `main` closes the panel
/// or changes its city, the minimap, the camera and the speed do not notice.
#[test]
fn escape_of_the_city_panel_over_a_storm_does_not_change_the_minimap() {
    let play = |panel: bool| {
        let mut w = Window::new(catapult());
        let generation = w.generation;
        w.ui(START);
        w.frame(16.7);
        let battle = w.board()["battle"].clone();
        let escape =
            json!({ "kind": "keyDown", "key": "Escape", "code": "Escape", "repeat": false });
        let mut cameras = Vec::new();
        for i in 0..60 {
            let page = match i {
                5 => Some(json!({ "do": "faster" })),
                10 => Some(json!({ "do": "grab" })),
                11..=30 => Some(json!({ "do": "drag", "dx": 0.1, "dy": f64::from(i) * -0.01 })),
                45 => Some(json!({ "do": "pause" })),
                _ => None,
            };
            if let Some(input) = page {
                w.page(&battle, &input).expect("accepted");
            }
            let city = |id: u64| json!({ "borders": false, "cityPanel": id });
            match i {
                _ if !panel => {}
                8 | 40 => {
                    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "saveFocus" }));
                    w.main_state(generation, &city(CITY));
                    assert!(w.rig.city_panel_open());
                }
                // The comma changes the city, the battle does not get it.
                15 => {
                    let comma = json!({ "kind": "codeDown", "key": ",", "code": "Comma" });
                    let told = w.key_on_map(&comma).expect("for the panel");
                    assert_eq!(told["key"], ",");
                    w.main_state(generation, &city(OTHER_CITY));
                    assert_eq!(w.on_map().1, [OTHER_CITY]);
                }
                // Escape in the drag, and once more in the pause.
                20 | 50 => {
                    let told = w.key_on_map(&escape).expect("for the panel");
                    assert_eq!(told["key"], "Escape");
                    // The answer of `main`: the panel is closed.
                    w.main_state(generation, &json!({ "tradeRoutes": false }));
                    w.input_from(UI_WINDOW_LABEL, json!({ "kind": "restoreFocus" }));
                    assert!(!w.rig.city_panel_open());
                }
                // Without the panel it goes on for the other overlays only
                // (`escapeOverlayStack.ts:59-66`); one that found the panel
                // closed after all comes back from `main`.
                25 | 55 => {
                    assert_eq!(w.key_on_map(&escape), Some(overlay_escape(false)));
                    let back = json!({ "kind": "keyDown", "key": "Escape" });
                    w.input_from(UI_WINDOW_LABEL, back);
                }
                _ => {}
            }
            w.frame(16.7);
            cameras.push(w.active_camera());
        }
        assert_eq!(w.errors, Vec::<String>::new());
        let selected = w
            .engine
            .lock()
            .expect("lock")
            .adapter()
            .state()
            .selected_unit_id;
        assert_eq!(selected, Some(ANCHOR), "Escape reached the map");
        let tempo = w.board()["tempo"].clone();
        assert_eq!(
            (&tempo["paused"], &tempo["speedIdx"]),
            (&json!(true), &json!(1))
        );
        (w.boards, cameras)
    };
    let (alone, with_panel) = (play(false), play(true));
    assert_ne!(alone.1[9], alone.1[30], "no drag");
    assert!(alone.0 == with_panel.0, "another minimap after Escape");
    assert!(alone.1 == with_panel.1, "another camera after Escape");
}

/// What `main` gets for Escape of the 3D window over a battle without the city
/// panel.
fn overlay_escape(repeat: bool) -> Value {
    json!({ "key": "Escape", "code": "Escape", "repeat": repeat, "overlayOnly": true })
}

/// Escape over a storm without the city panel
/// (R-CLAUDE-R3D-D2-BITWA-ESC-NAKLADKI-20261230): `main` gets it for its
/// overlays only, also held, and the battle, its minimap and camera and the
/// selection do not notice. After the battle it goes as on the map again.
#[test]
fn escape_over_a_storm_is_only_for_the_overlays_of_main() {
    let escape = |repeat: bool| json!({ "kind": "keyDown", "key": "Escape", "code": "Escape", "repeat": repeat });
    let play = |pressed: bool| {
        let mut w = Window::new(catapult());
        w.ui(START);
        w.frame(16.7);
        let battle = w.board()["battle"].clone();
        let mut cameras = Vec::new();
        for i in 0..40 {
            let page = match i {
                10 => Some(json!({ "do": "grab" })),
                11..=20 => Some(json!({ "do": "drag", "dx": 0.1, "dy": f64::from(i) * -0.01 })),
                30 => Some(json!({ "do": "pause" })),
                _ => None,
            };
            if let Some(input) = page {
                w.page(&battle, &input).expect("accepted");
            }
            // During the fight, in the drag and in the pause.
            if pressed && matches!(i, 5 | 15 | 35) {
                for repeat in [false, true] {
                    assert_eq!(w.key_on_map(&escape(repeat)), Some(overlay_escape(repeat)));
                }
                assert_eq!(
                    w.key_on_map(&json!({ "kind": "keyUp", "key": "Escape" })),
                    None
                );
            }
            w.frame(16.7);
            cameras.push(w.active_camera());
        }
        assert_eq!(w.errors, Vec::<String>::new());
        let selected = w
            .engine
            .lock()
            .expect("lock")
            .adapter()
            .state()
            .selected_unit_id;
        assert_eq!(selected, Some(ANCHOR), "Escape reached the map");
        let tempo = w.board()["tempo"].clone();
        assert_eq!(
            (&tempo["paused"], &tempo["speedIdx"]),
            (&json!(true), &json!(0))
        );
        (w, cameras)
    };
    let ((alone, without), (mut pressed, with)) = (play(false), play(true));
    assert_ne!(without[9], without[25], "no drag");
    assert!(
        alone.boards == pressed.boards,
        "another minimap after Escape"
    );
    assert!(without == with, "another camera after Escape");

    // Unpause, so that the storm can end.
    let battle = pressed.board()["battle"].clone();
    pressed
        .page(&battle, &json!({ "do": "pause" }))
        .expect("accepted");
    pressed.play_to_the_end();
    pressed.frame(16.0);
    pressed.close_screen();
    pressed.play_out();
    let on_the_map = json!({ "key": "Escape", "code": "Escape", "repeat": false });
    assert_eq!(pressed.key_on_map(&escape(false)), Some(on_the_map));
}

/// The page of the panels has inputs of its own now, but the interface state
/// of the map still comes only from `main`: neither its command nor
/// `gpu3d_input` takes it from there, in any shape.
#[test]
fn the_page_of_the_panels_cannot_change_the_map() {
    let mut w = Window::new(catapult());
    w.ui(START);
    w.frame(16.7);
    let battle = w.board()["battle"].clone();
    let mut state = map_ui(&json!({ "borders": false, "cityPanel": OTHER_CITY }));
    state["sessionGeneration"] = json!(w.generation);
    let before = w.on_map();

    // `gpu3d_input`: stopped before the command and once more in it.
    assert_eq!(call_of(LABEL, "gpu3d_input"), Call::Refused);
    let error = parse_input(LABEL, state.clone()).expect_err("from the page");
    assert!(error.contains("rejected"), "{error}");
    // `battle_panels`: the state alone, as an input and next to a real one.
    let (mut as_do, mut mixed) = (state.clone(), state.clone());
    as_do["do"] = json!("mapUi");
    mixed["do"] = json!("pause");
    assert!(serde_json::from_value::<FromPage>(state.clone()).is_err());
    for input in [state.clone(), as_do, mixed] {
        assert!(w.page(&battle, &input).is_err(), "{input}");
    }
    assert_eq!(w.inbox.panels().take(), []);
    w.frame(16.7);
    assert_eq!(w.on_map(), before);
    assert!(!w.rig.city_panel_open());
    assert!(!w.active().clock.paused());

    // The same state from `main` changes the map.
    w.input_from(UI_WINDOW_LABEL, state);
    assert_eq!(w.on_map().1, [OTHER_CITY]);
    assert_ne!(w.on_map(), before);
}

/// A new game and a loaded one while the player drags the minimap: the rest of
/// the drag moves neither the map nor the storm of the new game.
#[test]
fn another_game_during_a_drag_of_the_minimap_ends_the_drag() {
    let grab = json!({ "do": "grab" });
    let drag = |dx: f64| json!({ "do": "drag", "dx": dx, "dy": 0.2 });
    let go = json!({ "do": "go", "col": 3, "row": 4 });
    for load in [false, true] {
        let mut w = Window::new(catapult());
        let save = send(&w.engine, EngineCommand::SaveGame).save_game;
        let old = w.generation;
        w.ui(START);
        w.frame(16.7);
        let first = w.board()["battle"].clone();
        let opened = w.active_camera();
        w.page(&first, &grab).expect("accepted");
        w.page(&first, &drag(0.1)).expect("accepted");
        w.frame(16.7);
        assert_ne!(w.active_camera(), opened, "load {load}: no drag");

        let generation = if load {
            let save = save.expect("save");
            let loaded = send(&w.engine, EngineCommand::LoadGame { save });
            loaded.session_generation.expect("generation")
        } else {
            let generation = new_game(&w.engine);
            let game = CivEngineAdapter::from_game(catapult());
            *w.engine.lock().expect("lock").adapter_mut() = game;
            generation
        };
        assert!(generation > old, "load {load}");
        // The window has not heard of the new game yet.
        w.page(&first, &drag(0.3)).expect("on its way");
        w.cmd(LoopCmd::SessionChanged { generation });
        for input in [&drag(0.4), &go, &grab] {
            assert!(w.page(&first, input).is_err(), "load {load}: {input}");
        }
        assert_eq!(w.frame(16.7), FramePlan::Reload { generation });
        assert!(!w.open(), "load {load}");
        assert_eq!(w.boards.last(), Some(&None), "load {load}");
        assert_eq!(w.inbox.panels().take(), []);
        let map = w.rig.focus_state().expect("camera");
        w.frame(16.7);
        let still = w.rig.focus_state().expect("camera");
        assert_eq!(still, map, "load {load}: the drag moves the map");

        // The storm of the new game, with the button still held.
        w.ui(START);
        w.frame(16.7);
        let second = w.board()["battle"].clone();
        assert_ne!(first, second, "load {load}");
        assert_eq!(w.active_camera(), opened, "load {load}: another start");
        assert!(w.page(&first, &drag(0.5)).is_err(), "load {load}");
        w.page(&second, &drag(0.5)).expect("accepted");
        w.frame(16.7);
        assert_eq!(w.active_camera(), opened, "load {load}: the old press");
        w.page(&second, &grab).expect("accepted");
        w.page(&second, &drag(0.1)).expect("accepted");
        w.frame(16.7);
        assert_ne!(w.active_camera(), opened, "load {load}: a new press");
        assert_eq!(w.errors, Vec::<String>::new(), "load {load}");
    }
}

// ---- The layer over the field: pause, numbers, card (R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225) ----

/// `testdata/battle-layer.json`: what the scene of the web pin finds under the
/// cursor, writes on its labels and shows on its cards for the moments of real
/// storms (`gen-battle-layer.mjs`). The node test `page.layer.test.mjs` draws the
/// same on the real page.
fn layer_fixture() -> Value {
    serde_json::from_str(include_str!("testdata/battle-layer.json")).expect("json")
}

impl Window {
    /// The camera over `(col, row)` at about `dist`, without time for the battle.
    fn camera_over(&mut self, col: i32, row: i32, dist: f64) {
        let battle = self.board()["battle"].clone();
        let go = json!({ "do": "go", "col": col, "row": row });
        self.page(&battle, &go).expect("accepted");
        let now = self.active().scene.field.camera.dist;
        let step = if now > dist { -100.0 } else { 100.0 };
        for _ in 0..30 {
            let camera = self.active().scene.field.camera;
            if (camera.dist_target - dist).abs() < dist * 0.1 {
                break;
            }
            self.input(json!({ "kind": "wheel", "x": 9.0, "y": 9.0, "deltaY": step }));
        }
        for _ in 0..40 {
            self.frame(0.0);
        }
    }

    fn move_to(&mut self, (x, y): (f64, f64)) {
        self.input(json!({ "kind": "mouseMove", "x": x, "y": y }));
    }
}

/// Everything the web scene needs to stand where the port stands.
fn layer_moment(w: &mut Window, at: usize) -> Value {
    let canvas = canvas_of(&w.rig.client_rect());
    let frame = w.last_frame();
    let board = w.board();
    let active = w.active();
    let camera = active.scene.field.camera;
    let nodes = &active.scene.field.field.scene.nodes;
    let placed: Vec<_> = active.scene.atk.iter().chain(&active.scene.def).collect();
    let view = |x: f64, y: f64, z: f64| {
        let mut view = civ_renderer::battle::view::BattleView::new(camera, (0.0, 0.0));
        view.update_matrix_world();
        view.world_to_screen(civ_renderer::pick::three::Vec3 { x, y, z }, &canvas)
    };
    let mut cursors: Vec<(f64, f64)> = Vec::new();
    for (i, unit) in placed.iter().enumerate() {
        let at = nodes[unit.group].position;
        let Some((x, y)) = view(at.x, at.y + 0.3, at.z) else {
            continue;
        };
        let on =
            (0.0..canvas.client_width).contains(&x) && (0.0..canvas.client_height).contains(&y);
        if on && !unit.removed && cursors.len() < 24 {
            #[allow(clippy::cast_precision_loss)]
            let off = (i % 5) as f64 * 3.0 - 6.0;
            cursors.push((x.round(), y.round()));
            cursors.push(((x + off).round(), (y - 5.0).round()));
        }
    }
    for (x, y) in [(3.0, 3.0), (240.0, 150.0), (120.0, 220.0), (470.0, 290.0)] {
        cursors.push((x, y));
    }
    let ids: Vec<_> = cursors
        .iter()
        .map(|&p| unit_at(active, &frame, &canvas, p).map(|i| placed[i].spawn.id.clone()))
        .collect();
    let units: Vec<_> = placed
        .iter()
        .zip(&frame.units)
        .map(|(p, u)| {
            let node = &nodes[p.group];
            let at = node.position;
            json!({
                "id": p.spawn.id, "q": u.col, "r": u.row, "gone": u.dead || u.removed, "routed": u.routed,
                "wall": u.on_wall_walkway, "hp": u.hp, "morale": u.morale, "ammo": u.ammo_left,
                "at": [at.x, at.y, at.z], "yaw": node.rotation.y,
            })
        })
        .collect();
    let unit = at % placed.len();
    json!({
        "camera": [camera.target.x, camera.target.z, camera.dist],
        "tiles": active.scene.field.grid.tiles.iter().map(ToString::to_string).collect::<String>(),
        "units": units,
        "cursors": cursors,
        "found": ids,
        "wallNow": active.clock.v_last_wall(),
        "labels": board["labels"], "view": board["camera"],
        "card": { "unit": placed[unit].spawn.id, "port": card(active, &frame, unit) },
    })
}

/// A card for every kind of tile under a unit of each class.
fn layer_sweep(w: &mut Window) -> Vec<Value> {
    let frame = w.last_frame();
    let ids: Vec<String> = {
        let scene = &w.active().scene;
        let units = scene.atk.iter().chain(&scene.def);
        units.map(|u| u.spawn.id.clone()).collect()
    };
    let mut seen = BTreeSet::new();
    let mut sweep = Vec::new();
    for (i, id) in ids.iter().enumerate() {
        let name = card(w.active(), &frame, i).expect("card").name;
        if !seen.insert((name, frame.units[i].on_wall_walkway)) {
            continue;
        }
        let (col, row) = (frame.units[i].col, frame.units[i].row);
        // Kinds of `BTerrain`; 8 = plains beside a ford.
        for kind in 0..=8_u8 {
            let active = test_battle(&mut w.world).test_active_mut();
            let before = active.scene.field.grid.tiles.clone();
            let index = |c: i32, r: i32| usize::try_from(r * 68 + c).expect("tile");
            for (dc, dr) in [(0, -1), (1, 0), (0, 1), (-1, 0)] {
                active.scene.field.grid.tiles[index(col + dc, row + dr)] = 0;
            }
            active.scene.field.grid.tiles[index(col, row)] = kind % 8;
            if kind == 8 {
                active.scene.field.grid.tiles[index(col, row + 1)] = 4;
            }
            let card = card(active, &frame, i);
            active.scene.field.grid.tiles = before;
            sweep.push(whole_numbers(
                json!({ "unit": id, "kind": kind, "port": card }),
            ));
        }
    }
    sweep
}

/// Real storms: at each moment the port finds the same unit under the cursor as
/// the web, also in a walk and after a move of the camera, and gives the page the
/// values of the web card. `CIV_BATTLE_LAYER_WRITE=<file>` writes the input of the
/// generator.
#[test]
fn the_unit_under_the_cursor_is_the_one_of_the_web() {
    let write = std::env::var_os("CIV_BATTLE_LAYER_WRITE");
    let fixture = if write.is_some() {
        Value::Null
    } else {
        layer_fixture()
    };
    let mut storms = Vec::new();
    let (mut found, mut walking, mut routed) = (0, 0, 0);
    for (n, (name, game)) in panel_storms().into_iter().enumerate() {
        let mut w = Window::new(game);
        w.ui(START);
        w.frame(16.7);
        let start = w.answers()[0].clone();
        let mut sweep = layer_sweep(&mut w);
        let mut moments = Vec::new();
        // Moments of each kind: any, many labels, a unit flees, units walk, the
        // enemy loses HP.
        let (mut quota, mut next) = ([4, 3, 4, 4, 3], 0);
        for i in 0_i32.. {
            w.frame(100.0);
            let frame = w.last_frame();
            if frame.finished {
                break;
            }
            let labels = w.board()["labels"]["list"]
                .as_array()
                .expect("list")
                .clone();
            let flees = frame.units.iter().any(|u| u.routed && !u.removed);
            let walks = w.active().playback.moves_in_flight() > 1;
            let enemy = labels.iter().any(|l| l["kind"] == "enemy");
            let kinds = [i % 40 == 0, labels.len() > 4, flees, walks, enemy];
            let Some(kind) = (0..5).find(|&k| kinds[k] && quota[k] > 0 && i >= next) else {
                continue;
            };
            quota[kind] -= 1;
            next = i + 5;
            let alive = frame.units.iter().filter(|u| !u.dead && !u.removed);
            let alive: Vec<_> = alive.collect();
            let over = alive[moments.len() * 5 % alive.len()];
            let over = alive.iter().find(|u| u.routed).unwrap_or(&over);
            let dist = [16.0, 34.0, 60.0][moments.len() % 3];
            w.camera_over(over.col, over.row, dist);
            let moment = whole_numbers(layer_moment(&mut w, moments.len()));
            for (cursor, id) in moment["cursors"]
                .as_array()
                .expect("cursors")
                .iter()
                .zip(moment["found"].as_array().expect("found"))
            {
                let Some(id) = id.as_str() else { continue };
                found += 1;
                let units = moment["units"].as_array().expect("units");
                let unit = units.iter().find(|u| u["id"] == id).expect("unit");
                let at = unit["at"][0].as_f64().expect("x");
                walking += usize::from(at.fract() != 0.0);
                routed += usize::from(unit["routed"] == true);
                assert_eq!(unit["gone"], false, "{name} @{i}: {cursor}");
            }
            if write.is_none() {
                let web = &fixture["storms"][n]["moments"][moments.len()];
                assert_eq!(
                    moment["cursors"], web["cursors"],
                    "{name} @{i}: another storm"
                );
                assert_eq!(moment["found"], web["web"]["found"], "{name} @{i}");
                assert_eq!(moment["card"]["port"], web["card"]["port"], "{name} @{i}");
            }
            moments.push(moment);
        }
        assert!(moments.len() > 5, "{name}: {}", moments.len());
        assert_eq!(w.errors, Vec::<String>::new());
        if write.is_none() {
            for (got, web) in sweep
                .iter_mut()
                .zip(fixture["storms"][n]["sweep"].as_array().expect("sweep"))
            {
                got["web"] = web["web"].clone();
                assert_eq!(got, web, "{name}");
            }
        }
        storms.push(
            json!({ "name": name, "setup": start.setup, "sweep": sweep, "moments": moments }),
        );
    }
    if let Some(file) = write {
        std::fs::write(file, json!({ "storms": storms }).to_string()).expect("write");
    }
    assert!(
        found > 60 && walking > 5 && routed > 0,
        "{found} {walking} {routed}"
    );
}

/// Every blow and every hit of the wall in whole storms, at several speeds:
/// one number with the loss, the colour and the place of the web, in the frame of
/// the blow, for 2 s of the wall clock; none after the fight.
#[test]
fn every_blow_has_its_number_for_two_seconds() {
    use BattleActionKindDto as A;
    for (name, game, speed) in [
        ("ram", ram_and_towers(), 0),
        ("ram", ram_and_towers(), 3),
        ("catapult", catapult(), 1),
    ] {
        let mut w = Window::new(game);
        w.ui(START);
        w.frame(16.7);
        for _ in 0..speed {
            w.battle_key("v");
        }
        w.frame(16.7);
        assert_eq!(w.active().clock.speed_idx(), speed);
        let setup = w.answers()[0].setup.clone().expect("setup");
        let side = |id: civ_view_model::UnitId| {
            setup.units.iter().find(|u| u.id == id).expect("unit").side
        };
        let mut read = w.answers().len();
        let mut before = w.last_frame();
        // The labels that must be there: id, death.
        let mut alive: Vec<(Value, f64)> = Vec::new();
        let (mut blows, mut walls, mut fallen, mut most) = (0, 0, 0, 0);
        for i in 0.. {
            if matches!(i % 50, 20 | 45) {
                w.battle_key("p");
            }
            w.frame(50.0);
            let frame = w.last_frame();
            if frame.finished {
                break;
            }
            let now = w.active().clock.v_last_wall();
            alive.retain(|(_, death)| *death > now);
            let board = w.board();
            let list = board["labels"]["list"].as_array().expect("list").clone();
            let (old, new) = list.split_at(alive.len());
            let ids: Vec<_> = old.iter().map(|l| l["id"].clone()).collect();
            let want: Vec<_> = alive.iter().map(|(id, _)| id.clone()).collect();
            assert_eq!(ids, want, "{name} @{i}: a label too long or too short");
            assert_eq!(board["camera"].is_null(), list.is_empty(), "{name} @{i}");

            let answers = w.answers_from(read);
            read += answers.len();
            let actions = answers.iter().flat_map(|a| &a.actions).map(|a| &a.action);
            let mut want = Vec::new();
            for action in actions {
                match action {
                    A::Damage { target, dmg } => {
                        blows += 1;
                        let kind = if side(*target) == setup.player_side {
                            "own"
                        } else {
                            "enemy"
                        };
                        let at = |f: &BattleFrameDto| {
                            let u = f.units.iter().find(|u| u.id == *target).expect("unit");
                            (f64::from(u.col), f64::from(u.row))
                        };
                        want.push((kind, Some(*dmg), vec![at(&before), at(&frame)]));
                    }
                    A::WallDamage { row, dmg, .. } => {
                        walls += 1;
                        want.push(("wall", Some(*dmg), vec![(40.0, f64::from(*row))]));
                    }
                    A::WallBreach { row } => {
                        fallen += 1;
                        want.push(("wallFallen", None, vec![(40.0, f64::from(*row))]));
                    }
                    _ => {}
                }
            }
            assert_eq!(new.len(), want.len(), "{name} @{i}: {new:?}");
            for label in new {
                let loss = label["loss"]
                    .as_str()
                    .map(|l| -l.parse::<f64>().expect("a number"));
                let at: Vec<f64> = serde_json::from_value(label["at"].clone()).expect("place");
                let found = want.iter().position(|(kind, dmg, cells)| {
                    label["kind"] == *kind && loss == *dmg && cells.contains(&(at[0], at[2]))
                });
                let found = found.unwrap_or_else(|| panic!("{name} @{i}: {label} {want:?}"));
                want.remove(found);
                let wall = label["kind"].as_str().expect("kind").starts_with("wall");
                let grid = &w.active().scene.field.grid;
                #[allow(clippy::cast_possible_truncation)]
                let top = civ_renderer::battle::field::tile_top_y(grid, at[0] as i32, at[2] as i32);
                // `:7827`; `HPBAR_Y + 0.20` over the tile.
                let y = if wall { 3.2 } else { top + 0.72 + 0.20 };
                assert!((at[1] - y).abs() < 1e-12, "{name} @{i}: {label}");
                let start = label["start"].as_f64().expect("start");
                assert_eq!(start, now, "{name} @{i}: age 0 in the frame of the blow");
                alive.push((label["id"].clone(), start + 2000.0));
            }
            most = most.max(alive.len());
            before = frame;
        }
        assert!(
            blows > 10 && most > 1,
            "{name}: {blows} blows, {most} at once"
        );
        assert_eq!(name == "catapult", walls > 0, "{name}: {walls}");
        assert!(name != "catapult" || fallen > 0, "{name}");
        assert_eq!(w.boards.last(), Some(&None), "{name}: over the end screen");
        assert_eq!(w.errors, Vec::<String>::new());
    }
}

/// The board of a paused battle: nothing is sent while nothing changes, one
/// message in a frame when the camera moves under the numbers, no camera without
/// them.
#[test]
fn the_page_hears_of_the_layer_only_when_it_changes() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    while w
        .boards
        .last()
        .is_none_or(|b| b.as_ref().is_none_or(|b| b.labels.list.len() < 2))
    {
        w.frame(100.0);
    }
    w.camera_over(33, 77, 30.0);
    // The zoom comes to rest.
    while w.frame(0.0) != FramePlan::Present {}
    w.battle_key("p");
    let told = w.boards.len();
    w.frame(16.0);
    assert_eq!(w.boards.len(), told + 1, "the pause");
    assert_eq!(w.board()["tempo"]["paused"], true, "in the same frame");
    let labels = w.board()["labels"].clone();
    w.frame(16.0);
    assert_eq!(
        w.boards.len(),
        told + 1,
        "the page moves the numbers itself"
    );
    let camera = w.board()["camera"].clone();
    w.input(json!({ "kind": "keyDown", "key": "a" }));
    for i in 2..7 {
        w.frame(16.0);
        assert_eq!(w.boards.len(), told + i, "one message in a frame");
        assert_eq!(w.board()["labels"], labels, "the labels as they were");
    }
    assert_ne!(w.board()["camera"], camera);
    w.input(json!({ "kind": "keyUp", "key": "a" }));
    for _ in 0..130 {
        w.frame(16.0);
    }
    assert_eq!(
        w.board()["labels"]["list"],
        json!([]),
        "they fade in a pause too"
    );
    assert_eq!(w.board()["camera"], Value::Null);
    let quiet = w.boards.len();
    for _ in 0..20 {
        w.frame(16.0);
    }
    assert_eq!(w.boards.len(), quiet);
    w.battle_key("p");
    w.frame(16.0);
    assert_eq!(w.board()["tempo"]["paused"], false);
}

impl Window {
    /// The canvas point of the model of the unit `i`.
    fn point_of(&mut self, i: usize) -> (f64, f64) {
        let canvas = canvas_of(&self.rig.client_rect());
        let scene = &self.active().scene;
        let unit = scene.atk.iter().chain(&scene.def).nth(i).expect("unit");
        let at = scene.field.field.scene.nodes[unit.group].position;
        let mut view = civ_renderer::battle::view::BattleView::new(scene.field.camera, (0.0, 0.0));
        view.update_matrix_world();
        let at = civ_renderer::pick::three::Vec3 {
            x: at.x,
            y: at.y + 0.2,
            z: at.z,
        };
        view.world_to_screen(at, &canvas).expect("canvas")
    }

    /// Name on the open card and its corner.
    fn card(&self) -> Option<(String, Value)> {
        let board = self.board();
        let name = board["card"]["name"].as_str()?.to_owned();
        Some((name, board["cursor"].clone()))
    }
}

/// The card of the web from the first move to the end of the battle
/// (`_onCanvasHoverMove`, `:12130-12165`).
#[test]
fn the_card_opens_follows_and_closes_like_in_the_web() {
    let start = || {
        let mut w = Window::new(ram_and_towers());
        w.ui(START);
        w.frame(16.0);
        w.battle_key("p");
        w.camera_over(12, 77, 30.0);
        w
    };
    let mut w = start();
    let (one, two) = (w.point_of(1), w.point_of(3));
    let names: Vec<_> = {
        let units = w.answers()[0].setup.clone().expect("setup").units;
        units.iter().map(|u| u.model_name.clone()).collect()
    };
    assert_ne!(names[1], names[3]);
    let near = (one.0 + 1.0, one.1);
    let frames = |w: &mut Window, ms: f64| {
        for _ in 0..(ms / 10.0) as usize {
            w.frame(10.0);
        }
    };
    // The timer runs from the first move, on through the next ones.
    w.move_to(one);
    w.frame(10.0);
    frames(&mut w, HOVER_TOOLTIP_MS - 100.0);
    w.move_to(near);
    frames(&mut w, 90.0);
    assert_eq!(w.card(), None, "too early");
    frames(&mut w, 10.0);
    let at = |(x, y): (f64, f64)| json!([x, y]);
    assert_eq!(
        w.card(),
        Some((names[1].clone(), at(one))),
        "where the cursor came to it"
    );
    w.move_to(near);
    w.frame(10.0);
    assert_eq!(w.card(), Some((names[1].clone(), at(near))), "it follows");
    // Another unit: closed at once, open after its own 300 ms.
    w.move_to(two);
    w.frame(10.0);
    assert_eq!(w.card(), None);
    frames(&mut w, 300.0);
    assert_eq!(w.card().expect("card").0, names[3]);
    // The empty field, the edge of the window or a panel, a drag.
    for away in [
        json!({ "kind": "mouseMove", "x": 3.0, "y": 3.0 }),
        json!({ "kind": "cursorLeft" }),
    ] {
        w.move_to(two);
        frames(&mut w, 320.0);
        assert!(w.card().is_some(), "{away}");
        w.input(away.clone());
        w.frame(10.0);
        assert_eq!(w.card(), None, "{away}");
        frames(&mut w, 400.0);
        assert_eq!(w.card(), None, "{away}: the timer goes on");
    }
    w.move_to(two);
    frames(&mut w, 320.0);
    let press = |kind: &str| json!({ "kind": kind, "button": 2, "x": two.0, "y": two.1 });
    w.input(press("mouseDown"));
    w.frame(10.0);
    assert!(w.card().is_some(), "a press alone does not close it");
    let camera = w.active().scene.field.camera.target;
    w.move_to((two.0 + 4.0, two.1));
    w.frame(10.0);
    assert_eq!(w.card(), None, "a drag");
    assert_ne!(
        w.active().scene.field.camera.target,
        camera,
        "the field moves under it"
    );
    w.move_to(two);
    w.input(press("mouseRelease"));
    frames(&mut w, 400.0);
    assert_eq!(w.card(), None, "a drag opens none");

    // The unit walks away or the camera does: the card stays till the next move.
    let mut w = start();
    let at = w.point_of(1);
    w.move_to(at);
    frames(&mut w, 320.0);
    let card = w.card();
    assert!(card.is_some());
    w.battle_key("p");
    frames(&mut w, 2000.0);
    assert_eq!(w.card(), card);
    w.move_to(at);
    w.frame(10.0);
    assert_ne!(w.card(), card, "the unit is not there any more");

    // The end of the fight and another game.
    for new_game in [false, true] {
        let mut w = start();
        let at = w.point_of(1);
        w.move_to(at);
        frames(&mut w, 320.0);
        assert!(w.card().is_some());
        if new_game {
            let generation = new_session(&w.engine);
            w.cmd(LoopCmd::SessionChanged { generation });
        } else {
            w.ui(EngineCommand::SkipSiegeBattle);
        }
        w.frame(10.0);
        assert_eq!(w.boards.last(), Some(&None));
        assert_eq!(w.errors, Vec::<String>::new());
    }
}

/// The window changes its size and DPI in a battle: the card is still that of
/// the unit under the cursor.
#[test]
fn the_card_names_the_unit_under_the_cursor_after_a_resize() {
    let mut w = Window::new(ram_and_towers());
    w.ui(START);
    w.frame(16.0);
    w.battle_key("p");
    w.camera_over(12, 77, 30.0);
    let units = w.answers()[0].setup.clone().expect("setup").units;
    let sizes = [(480, 300, 1.0), (1280, 400, 1.0), (600, 720, 1.0)];
    let sizes = sizes.into_iter().chain([(600, 720, 2.0), (480, 300, 1.0)]);
    let mut before = None;
    for (width, height, scale) in sizes {
        w.cmd(LoopCmd::Resize { width, height });
        w.cmd(LoopCmd::Input(WindowInput::ScaleFactor { scale }));
        w.frame(10.0);
        let canvas = canvas_of(&w.rig.client_rect());
        for i in [1, 3] {
            let size = format!("unit {i}, {width} x {height} at {scale}");
            let at = w.point_of(i);
            let frame = w.last_frame();
            // The old size would find something else there.
            if let Some(old) = &before {
                assert_ne!(unit_at(w.active(), &frame, old, at), Some(i), "{size}");
            }
            // The window tells the cursor in physical pixels.
            w.move_to((at.0 * scale, at.1 * scale));
            for _ in 0..32 {
                w.frame(10.0);
            }
            let name = units[i].model_name.clone();
            assert_eq!(w.card(), Some((name, json!([at.0, at.1]))), "{size}");
            w.move_to((3.0, 3.0));
            w.frame(10.0);
            assert_eq!(w.card(), None, "{size}");
        }
        before = Some(canvas);
    }
    assert_eq!(w.errors, Vec::<String>::new());
}

/// Real storms: in each frame the page has the turn of the last `Turn` of the
/// engine (`roundNo`), which places the badge of the pause in the top bar.
#[test]
fn the_page_has_the_turn_of_the_engine() {
    for (name, game) in panel_storms() {
        let mut w = Window::new(game);
        w.ui(START);
        let (mut turn, mut read, mut shown) = (0, 0, BTreeSet::new());
        loop {
            w.frame(100.0);
            let answers = w.answers_from(read);
            read += answers.len();
            for action in answers.iter().flat_map(|a| &a.actions) {
                if let BattleActionKindDto::Turn { round_no } = action.action {
                    turn = round_no;
                }
            }
            if w.last_frame().finished {
                break;
            }
            assert_eq!(w.board()["turn"], json!(turn), "{name} @{}", w.now);
            shown.insert(turn);
        }
        assert!(shown.len() > 2, "{name}: {shown:?}");
        assert_eq!(w.errors, Vec::<String>::new());
    }
}

/// Cost of the layer in one window frame (`--ignored --nocapture`).
#[test]
#[ignore = "measurement"]
fn perf_battle_layer() {
    let print = |name: &str, mut v: Vec<f64>| {
        v.sort_by(f64::total_cmp);
        let n = v.len();
        println!(
            "{name}: median {:.1} us, p99 {:.1} us (n={n})",
            v[n / 2],
            v[n * 99 / 100]
        );
    };
    for presses in [0, 5, 9] {
        let mut w = Window::new(ram_and_towers());
        w.ui(START);
        w.frame(16.7);
        for _ in 0..presses {
            w.battle_key("v");
        }
        let (mut picks, mut looks, mut frames) = (Vec::new(), Vec::new(), 0);
        let (mut most, mut with, mut events, mut bytes) = (0, 0, 0, 0);
        let mut layer = super::battle_layer::Layer::default();
        while !w.last_frame().finished {
            let told = w.boards.len();
            w.frame(16.7);
            frames += 1;
            let Some(Some(board)) = w.boards.last().cloned() else {
                continue;
            };
            let n = board.labels.list.len();
            most = most.max(n);
            with += usize::from(n > 0);
            if w.boards.len() > told {
                let before = told.checked_sub(1).and_then(|i| w.boards[i].clone());
                if before.is_none_or(|b| b.labels != board.labels) {
                    events += 1;
                    bytes += json!(board.labels).to_string().len()
                        + json!(board.camera).to_string().len();
                }
            }
            let (frame, canvas) = (w.last_frame(), canvas_of(&w.rig.client_rect()));
            let active = w.active();
            let t = std::time::Instant::now();
            layer.look(active, &canvas);
            std::hint::black_box(layer.camera(active));
            looks.push(t.elapsed().as_secs_f64() * 1e6);
            if frames % 20 == 0 {
                let t = std::time::Instant::now();
                std::hint::black_box(unit_at(active, &frame, &canvas, (240.0, 150.0)));
                picks.push(t.elapsed().as_secs_f64() * 1e6);
            }
        }
        println!("{presses} x V: {frames} frames, {with} with labels, {most} at once; label messages {events}, {bytes} B");
        print("labels and camera", looks);
        print("unit under the cursor", picks);
    }
}
