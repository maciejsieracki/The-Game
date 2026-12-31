//! Red harness for R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 K1 on base 59b222ed (API of this base only).
//! Expected on base: the test FAILS on an assertion (behaviour), not on compilation.
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::MovementPoints;
use civ_engine::domain::PlayerId;
use civ_engine::{
    PlayableGame, PlayableMap, PlayablePlayer, PlayableState, PlayableTerrain, PlayableTile,
    PlayableUnit, PlayableUnitKind, PositionDto, StartGameParams, UnitId,
};

const HUMAN: u64 = 1;
const ENEMY: u64 = 2;
const MOVER: u64 = 900;
const TARGET: u64 = 950;

fn tile(x: u16, terrain: PlayableTerrain) -> PlayableTile {
    PlayableTile {
        position: PositionDto::new(x, 0),
        terrain,
        passable: terrain.is_passable(),
    }
}

fn unit(id: u64, owner: u64, x: u16, movement: f64) -> PlayableUnit {
    PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, 0),
        movement: MovementPoints::new(movement),
        movement_max: MovementPoints::new(movement),
        selected: false,
    }
}

fn corridor(width: u16, movement: f64, target_x: u16) -> PlayableState {
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("scenariusz startowy")
        .state()
        .clone();
    state.map = PlayableMap {
        width,
        height: 1,
        tiles: (0..width)
            .map(|x| tile(x, PlayableTerrain::Plains))
            .collect(),
        improvements: Vec::new(),
        features: Default::default(),
    };
    state.cities.clear();
    state.units = vec![
        unit(MOVER, HUMAN, 0, movement),
        unit(TARGET, ENEMY, target_x, 2.0),
    ];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.planned_marches.clear();
    state.economy = Default::default();
    state
}

fn at_war(mut state: PlayableState) -> PlayableState {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(0.0, 0.0, RelationStatus::War),
    );
    state
}

/// K1 (criterion): march with attack ending at distance 1 from the visible target clears the plan with force.
#[test]
fn k1_red_arrival_at_distance_1_clears_march_plan() {
    let mut game = PlayableGame::from_state(at_war(corridor(4, 1.0, 2)));
    game.select_unit(MOVER).expect("zaznaczenie");
    game.move_unit_with_attack(MOVER, PositionDto::new(2, 0), Some(TARGET))
        .expect("order");
    assert!(
        game.state().planned_marches.is_empty(),
        "K1: plan with force cleared on attack arrival"
    );
    assert!(game.state().march_attack_targets.is_empty());
}
