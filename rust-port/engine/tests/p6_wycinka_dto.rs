//! R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223: `hexState[].forestClearing` of the render frame, driven by the
//! engine commands (`build_improvement`, `undo_improvement`, `advance_turn`, `found_first_city`,
//! `save_json` / `load_json`) and read through `session_render_frame`. No value is written into the frame.
//!
//! Web pin `07d2fbd72` (`gra/src/main.ts`): the mesh exists for every key of `hexClearingStates`
//! (`spawnClearingMesh` `:16958-16974`, `syncClearingMeshesFromState` `:16976-16983`), from the start
//! (`:16672-16680`) to the last tick (`:38751-38753`), the undo (`:16558-16561`) or the city (`:16172-16173`).
//!
//! The pin data give `wyrab` one turn (`terrain-improvements.json`, `tury: 1`). The three-turn case loads a save
//! with `turnsLeft: 3`, the synthetic case of the web vectors (`p6_ulepszenia_budowa_vectors/clearing.json`).
#![forbid(unsafe_code)]

use civ_engine::domain::playable::{PlayableFort, PlayableFortKind, PlayableTerrain};
use civ_engine::domain::render_frame::{session_render_frame, RenderUiParams};
use civ_engine::{PlayableGame, PlayerId, PositionDto, StartGameParams};
use serde_json::{json, Value};

const HUMAN: u64 = 1;

fn params() -> StartGameParams {
    StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    }
}

/// Positions marked by the frame of `seat` (`None` = the active human seat), as `(q, r)`.
fn marked(game: &mut PlayableGame, seat: Option<u64>) -> Vec<(u16, u16)> {
    let width = usize::from(game.state().map.width);
    let frame = session_render_frame(game, seat, &RenderUiParams::default()).expect("frame");
    frame
        .hex_state
        .iter()
        .enumerate()
        .filter(|(_, hex)| hex.forest_clearing)
        .map(|(i, _)| ((i % width) as u16, (i / width) as u16))
        .collect()
}

fn terrain_at(game: &PlayableGame, at: (u16, u16)) -> PlayableTerrain {
    game.state()
        .map
        .tile(PositionDto::new(at.0, at.1))
        .expect("hex on the map")
        .terrain
}

/// The game with a forest set on `at` and a large work pool (scenario setup through the state).
fn with_forest(base: &PlayableGame, at: (u16, u16)) -> PlayableGame {
    let mut state = base.state().clone();
    state
        .map
        .tiles
        .iter_mut()
        .find(|t| t.position == PositionDto::new(at.0, at.1))
        .expect("hex on the map")
        .terrain = PlayableTerrain::Forest;
    let mut game = PlayableGame::from_state(state);
    game.set_owner_praca_pool(HUMAN, 1_000_000.0).expect("pool");
    game
}

fn neighbours(center: PositionDto) -> Vec<(u16, u16)> {
    let (q, r) = (center.x(), center.y());
    [
        (q + 1, r),
        (q.wrapping_sub(1), r),
        (q, r + 1),
        (q, r.wrapping_sub(1)),
    ]
    .to_vec()
}

/// A session with the capital and a forest next to it on which `wyrab` can start.
fn forest_next_to_capital() -> (PlayableGame, (u16, u16)) {
    let base = PlayableGame::new_with_founded_start_city(params()).expect("session with a city");
    let capital = base.state().cities[0].position;
    for at in neighbours(capital) {
        let mut probe = with_forest(&base, at);
        if probe
            .build_improvement("wyrab", i32::from(at.0), i32::from(at.1))
            .is_ok()
        {
            return (with_forest(&base, at), at);
        }
    }
    panic!("no hex next to the capital takes a clearing");
}

fn start(game: &mut PlayableGame, at: (u16, u16)) {
    game.build_improvement("wyrab", i32::from(at.0), i32::from(at.1))
        .expect("start of the clearing");
}

#[test]
fn start_marks_the_hex_for_every_seat_and_the_next_turn_ends_it() {
    let (mut game, at) = forest_next_to_capital();
    assert_eq!(marked(&mut game, None), Vec::new(), "nothing before");

    start(&mut game, at);
    assert_eq!(marked(&mut game, None), vec![at], "only the cleared hex");
    // Web draws the mesh for every key; fog is a renderer matter, so another seat gets the same mark.
    let other = game
        .state()
        .players
        .iter()
        .map(|p| p.id)
        .find(|id| *id != PlayerId::new(HUMAN));
    let other = other.expect("a second seat").get();
    assert_eq!(marked(&mut game, Some(other)), vec![at]);
    assert_eq!(terrain_at(&game, at), PlayableTerrain::Forest);

    game.advance_turn().expect("end of turn");
    assert_eq!(marked(&mut game, None), Vec::new(), "finished");
    assert_eq!(terrain_at(&game, at), PlayableTerrain::Plains);
}

#[test]
fn a_three_turn_clearing_stays_marked_until_the_third_tick() {
    let (mut game, at) = forest_next_to_capital();
    start(&mut game, at);
    let mut save: Value =
        serde_json::from_str(&game.save_json().expect("save")).expect("save is JSON");
    set_turns_left(&mut save, 3);
    let (mut game, _) = PlayableGame::load_json(&save.to_string()).expect("load");

    for turn in 1..=2 {
        game.advance_turn().expect("end of turn");
        assert_eq!(marked(&mut game, None), vec![at], "after turn {turn}");
    }
    game.advance_turn().expect("third turn");
    assert_eq!(marked(&mut game, None), Vec::new());
    assert_eq!(terrain_at(&game, at), PlayableTerrain::Plains);
}

fn set_turns_left(value: &mut Value, turns: i64) {
    fn walk(value: &mut Value, turns: i64) -> usize {
        match value {
            Value::Object(map) => {
                if let Some(left) = map.get_mut("turnsLeft") {
                    *left = json!(turns);
                    return 1;
                }
                map.values_mut().map(|v| walk(v, turns)).sum()
            }
            Value::Array(items) => items.iter_mut().map(|v| walk(v, turns)).sum(),
            _ => 0,
        }
    }
    assert_eq!(walk(value, turns), 1, "exactly one clearing in the save");
}

#[test]
fn undo_in_the_same_turn_removes_the_mark() {
    let (mut game, at) = forest_next_to_capital();
    start(&mut game, at);
    assert_eq!(marked(&mut game, None), vec![at]);
    game.undo_improvement("wyrab", i32::from(at.0), i32::from(at.1))
        .expect("undo");
    assert_eq!(marked(&mut game, None), Vec::new());

    // The second click on the hex is the same undo.
    start(&mut game, at);
    assert_eq!(marked(&mut game, None), vec![at]);
    start(&mut game, at);
    assert_eq!(marked(&mut game, None), Vec::new());
}

#[test]
fn a_save_keeps_the_mark() {
    let (mut game, at) = forest_next_to_capital();
    start(&mut game, at);
    let text = game.save_json().expect("save");
    let (mut loaded, _) = PlayableGame::load_json(&text).expect("load");
    assert_eq!(marked(&mut loaded, None), vec![at]);
    loaded.advance_turn().expect("end of turn");
    assert_eq!(marked(&mut loaded, None), Vec::new());
}

/// Web `finalizeCityFounding` (`main.ts:16172-16173`). Territory before the first city comes from a fort
/// (scenario setup); the clearing and the founding are commands.
#[test]
fn a_city_founded_on_the_hex_removes_the_mark() {
    let base = PlayableGame::new(params()).expect("session awaiting the first city");
    let start_hex = base
        .state()
        .start_plan
        .as_ref()
        .expect("start plan")
        .player_start_hex;
    let at = (start_hex.x(), start_hex.y());
    let mut state = base.state().clone();
    state.forts.push(PlayableFort {
        q: i32::from(at.0),
        r: i32::from(at.1),
        owner_id: PlayerId::new(HUMAN),
        kind: PlayableFortKind::Fort,
        contested_useless: None,
        built_at_turn: None,
        seq: None,
    });
    let mut game = with_forest(&PlayableGame::from_state(state), at);

    start(&mut game, at);
    assert_eq!(marked(&mut game, None), vec![at]);
    game.found_first_city(None).expect("city on the hex");
    assert_eq!(marked(&mut game, None), Vec::new());
    assert_eq!(terrain_at(&game, at), PlayableTerrain::Plains);
}
