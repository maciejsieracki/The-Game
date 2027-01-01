//! A siege battle in a minimised window: the window loop ([`tick_frame`])
//! steps the engine only on frames that have an area, like the plain battle
//! clock (`tick_battle`). The fixture is a small copy of the one of
//! `siege_tests.rs`, which stays untouched.

use std::sync::{Arc, Mutex};

use civ_client::SiegeBattlePhaseDto;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::PlayableReplaceUnit;
use civ_engine::domain::playable::{
    PlayableCity, PlayableGame, PlayablePlayer, PlayableState, PlayableTerrain, PlayableUnit,
    PlayableUnitKind, StartGameParams,
};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};

use civ_renderer::pick::hex::HexCoord;

use super::camera::CameraRig;
use super::city_pick::CityPickGate;
use super::map_click::MapCursor;
use super::pacing::{FramePlan, LoopCmd, LoopState};
use super::runtime::{
    handle_cmd, test_keep_cursor, test_kept_cursor, test_reload_world, test_siege, test_to_main,
    test_world, tick_frame, World,
};
use super::scene::SessionScene;
use super::siege_end::SiegeEndDesk;
use super::siege_lead::SiegeInbox;
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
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

/// A hill city of the enemy with two defenders, besieged by three warriors.
fn besieged() -> PlayableGame {
    let mut st: PlayableState = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    for t in &mut st.map.tiles {
        t.terrain = PlayableTerrain::Hills;
        t.passable = true;
    }
    st.params.seed = 155;
    st.units.clear();
    st.economy.units.clear();
    st.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "enemy".into(),
        civilization: "enemy".into(),
        is_human: false,
    });
    st.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    st.cities.push(PlayableCity {
        id: CityId::new(CITY),
        owner_id: PlayerId::new(ENEMY),
        name: "fortress".into(),
        position: PositionDto::new(4, 3),
        is_capital: true,
        population: 3,
        culture: 0,
    });
    st.stores
        .buildings_by_city
        .insert(CITY, vec!["palisada".to_owned()]); // i18n-allow: game data
    st.oblegane.insert(CityId::new(CITY));
    let atk = ["Wojownik", "Wojownik", "Wojownik"]; // i18n-allow: game unit types
    let def = ["Włócznik", "Wojownik"]; // i18n-allow: game unit types
    let attackers = (ANCHOR..).zip(atk).map(|(id, t)| (id, HUMAN, 5, t));
    let defenders = (8001..).zip(def).map(|(id, t)| (id, ENEMY, 4, t));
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

fn new_session(engine: &SharedEngine) -> u64 {
    let params = StartGameParams::default();
    let request = BridgeRequest::new("new", EngineCommand::CreateSession { params });
    let d = engine.lock().expect("lock").handle(request).expect("new");
    d.response.session_generation.expect("generation")
}

/// The window without its surface, as in `siege_tests.rs`.
struct Window {
    engine: SharedEngine,
    inbox: SiegeInbox,
    world: World,
    rig: CameraRig,
    state: LoopState,
    now: f64,
    errors: Vec<String>,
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
        test_siege(&mut world, &engine, &inbox, &SiegeEndDesk::default());
        let mut state = LoopState::new(480, 300);
        state.frame_ready();
        Self {
            engine,
            inbox,
            world,
            rig,
            state,
            now: 0.0,
            errors: Vec::new(),
        }
    }

    /// A command of the UI: the start of the siege goes through the inbox.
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
    }

    /// One iteration of `ms` milliseconds, as `thread_main` runs it.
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
        // The events for `main` are not read here; drop them.
        let _sent = test_to_main(&mut self.world, &CityPickGate::default());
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

    /// Engine answers accepted so far; each one is a step of the siege.
    fn answers(&self) -> usize {
        self.inbox.seen.lock().expect("seen").len()
    }

    fn last_phase(&self) -> SiegeBattlePhaseDto {
        let seen = self.inbox.seen.lock().expect("seen");
        seen.last().expect("an answer").battle.phase
    }
}

/// A siege command of the window changes the engine without a reload: the
/// cursor kept for a hex is dropped by the frame that sent it, so the next
/// pointer move over that hex computes the cursor again.
#[test]
fn a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex() {
    let mut w = Window::new(besieged());
    w.ui(START);
    for _ in 0..3 {
        w.frame(50.0);
    }
    test_keep_cursor(&mut w.world, HexCoord::new(0, 0), MapCursor::Move);
    let before = w.answers();
    w.frame(50.0);
    assert!(w.answers() > before, "the frame sent a siege command");
    assert!(
        test_kept_cursor(&w.world).is_none(),
        "the siege command drops the kept cursor"
    );
}

/// The siege of a window steps on its frames, and a minimised window steps
/// nothing: the battle waits there and goes on after the window is back.
#[test]
fn a_minimised_window_does_not_step_the_siege_battle() {
    let mut w = Window::new(besieged());
    w.ui(START);
    for _ in 0..20 {
        w.frame(50.0);
    }
    let shown = w.answers();
    assert!(shown > 0, "the siege steps in a shown window");
    assert_eq!(
        w.last_phase(),
        SiegeBattlePhaseDto::Running,
        "the battle still runs when the window is minimised"
    );
    w.cmd(LoopCmd::Resize {
        width: 0,
        height: 0,
    });
    for _ in 0..60 {
        assert_eq!(w.frame(50.0), FramePlan::Idle);
    }
    assert_eq!(w.answers(), shown, "no siege step while minimised");
    w.cmd(LoopCmd::Resize {
        width: 1280,
        height: 800,
    });
    for _ in 0..20 {
        w.frame(50.0);
    }
    assert!(
        w.answers() > shown,
        "the siege goes on once the window is back"
    );
    assert!(w.errors.is_empty(), "no error of the loop: {:?}", w.errors);
}
