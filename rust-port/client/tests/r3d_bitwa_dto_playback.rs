//! R-CLAUDE-R3D-D3-BITWA-DTO-20261223: the recipe for the 3D window. A siege battle driven only by bridge commands is
//! fed, answer by answer, straight into the renderer `BattlePlayback` (no `RenderClient` in between), exactly as the
//! window has to do it: scene from `siegeBattle.setup`, options from `siegeBattle.towerShooter`, then for every answer
//! `push_actions(actions)` -> `push_frame(frame)` -> `play_until(vNow)`, and after `SkipSiegeBattle` also
//! `apply_snapshot(frame)`. The playback must accept everything and end every answer in the state of the engine frame.

#![allow(clippy::float_cmp)]

#[path = "../../engine/src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{
    BridgeError, BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, StartGameParams,
    WallMs,
};
use civ_client::{playback_opts_of, BattlePlayback, BattleScene3, PlaybackError, PlaybackOpts};
use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto, SIEGE_BATTLE_START_SPEED_MUL};
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableSiegeMachineKind,
    PlayableState, PlayableTerrain, PlayableUnit, PlayableUnitKind,
};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_renderer::battle::units::build_battle_scene_with_units_fort;
use civ_renderer::view::battle_view_inputs;
use civ_view_model::battle::BattleFrameDto;
use civ_view_model::BattleViewDto;

const HUMAN: u64 = 1;
const ENEMY: u64 = 101;
const CITY: u64 = 900;
const ANCHOR: u64 = 7001;

type Bridge = EngineBridge<CivEngineAdapter>;

/// The player (1) besieges the walled hill city of 101 (web battle `fq_wzg_mix_d5_mury_155`: ram, archers, towers).
fn siege_bridge(built: &[&str], machine: bool, atk: &[&str], def: &[&str]) -> Bridge {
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
    EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(st)))
}

fn ram_and_towers() -> Bridge {
    let (w, l) = ("Wojownik", "Łucznik");
    siege_bridge(
        &["mury", "baszta"],
        true,
        &[w, w, w, "Konnica", l, l],
        &["Włócznik", w, l, l, l],
    )
}

fn catapult() -> Bridge {
    let (w, l) = ("Wojownik", "Łucznik");
    siege_bridge(&["palisada"], false, &[w, w, l, l, l, "Katapulta"], &[w, l])
}

fn send(b: &mut Bridge, cmd: EngineCommand) -> Result<SiegeBattlePayload, BridgeError> {
    let d = b.handle(BridgeRequest::new("r", cmd))?;
    Ok(d.response.siege_battle.expect("siegeBattle"))
}

const START: EngineCommand = EngineCommand::StartSiegeStorm {
    city_id: CITY,
    unit_id: ANCHOR,
};

/// What the window owns for one battle.
struct Window {
    scene: BattleScene3,
    playback: BattlePlayback,
    wall: f64,
}

impl Window {
    fn open(start: &SiegeBattlePayload, opts: PlaybackOpts) -> Self {
        let view = BattleViewDto {
            setup: start.setup.clone().expect("setup in the start answer"),
        };
        let inputs = battle_view_inputs(&view).expect("setup accepted");
        let scene = build_battle_scene_with_units_fort(inputs.opts, &inputs.fort);
        let playback = BattlePlayback::new(&scene, opts);
        Self {
            scene,
            playback,
            wall: 0.0,
        }
    }

    fn feed(&mut self, p: &SiegeBattlePayload, skip: bool) -> Result<(), PlaybackError> {
        self.playback.push_actions(&p.actions)?;
        let Some(f) = &p.frame else {
            return Ok(());
        };
        self.playback.push_frame(f)?;
        self.playback
            .play_until(&mut self.scene, f.v_now, self.wall)?;
        if skip {
            self.playback.apply_snapshot(&mut self.scene, f)?;
        }
        self.assert_matches(f);
        Ok(())
    }

    /// The played scene stands where the engine frame stands.
    fn assert_matches(&self, f: &BattleFrameDto) {
        let at = f.v_now;
        assert_eq!(self.playback.queued(), 0, "@{at}");
        assert_eq!(self.playback.finished(), f.finished, "@{at}");
        assert_eq!(self.playback.gate_open(), f.wall.gate_open, "@{at}");
        let placed: Vec<_> = self.scene.atk.iter().chain(&self.scene.def).collect();
        assert_eq!(placed.len(), f.units.len());
        for (p, u) in placed.iter().zip(&f.units) {
            assert_eq!(p.spawn.id, u.id.to_string());
            assert_eq!((p.col, p.row), (u.col, u.row), "{} @{at}", u.id);
            assert_eq!(p.on_wall_walkway, u.on_wall_walkway, "{} @{at}", u.id);
            assert_eq!(p.removed, u.removed || u.dead, "{} @{at}", u.id);
            if !p.removed {
                assert_eq!(self.playback.hp(u.id), Some(u.hp), "{} @{at}", u.id);
            }
        }
    }
}

/// Start -> steps (`skip_after`: then `Skip`) -> Finish, every answer through the playback.
fn play(mut b: Bridge, skip_after: Option<usize>) -> Window {
    let first = send(&mut b, START).expect("start");
    let mut w = Window::open(
        &first,
        playback_opts_of(&first, SIEGE_BATTLE_START_SPEED_MUL),
    );
    w.feed(&first, false).expect("start answer");
    let mut phase = first.phase;
    let mut k = 0;
    while phase == SiegeBattlePhaseDto::Running {
        let skip = skip_after == Some(k);
        let cmd = if skip {
            EngineCommand::SkipSiegeBattle
        } else {
            w.wall += 16.0;
            EngineCommand::StepSiegeBattle {
                wall_ms: WallMs(16.0),
            }
        };
        let p = send(&mut b, cmd).expect("running battle");
        w.feed(&p, skip).expect("playback accepts the answer");
        phase = p.phase;
        k += 1;
        assert!(k < 200_000, "battle without end");
    }
    let fin = send(&mut b, EngineCommand::FinishSiegeBattle).expect("finish");
    assert_eq!(fin.phase, SiegeBattlePhaseDto::Applied);
    w.feed(&fin, false).expect("finish answer");
    assert!(w.playback.finished());
    w
}

#[test]
fn playback_follows_the_engine_step_by_step() {
    let w = play(ram_and_towers(), None);
    assert!(!w.playback.labels().is_empty(), "damage labels drawn");
    assert!(w.playback.gate_open(), "the ram opened the gate");
    let w = play(catapult(), None);
    assert!(!w.playback.wall_labels().is_empty(), "wall labels drawn");
}

#[test]
fn playback_follows_the_engine_through_skip() {
    play(ram_and_towers(), Some(0));
    play(ram_and_towers(), Some(5000));
    play(catapult(), Some(300));
}

/// The start answer is the only source of the tower projectile: with default options (what the window uses today) the
/// first tower shot is rejected.
#[test]
fn tower_shot_needs_the_shooter_of_the_start_answer() {
    let mut b = ram_and_towers();
    let first = send(&mut b, START).expect("start");
    assert!(first.tower_shooter.is_some());
    let mut w = Window::open(&first, PlaybackOpts::default());
    w.feed(&first, false).expect("start answer");
    let err = loop {
        let cmd = EngineCommand::StepSiegeBattle {
            wall_ms: WallMs(16.0),
        };
        let p = send(&mut b, cmd).expect("step");
        assert_eq!(p.phase, SiegeBattlePhaseDto::Running, "no tower shot");
        if let Err(e) = w.feed(&p, false) {
            break e;
        }
    };
    assert_eq!(err, PlaybackError::MissingTowerProjectileKind);
}
