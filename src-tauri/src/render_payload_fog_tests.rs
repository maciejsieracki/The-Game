//! Size of the fog data (`frame.fog` + `frame.reveal`) in the compact `render_session` at 168x120
//! (R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223).
//!
//! Sizes are JSON bytes of the field values, as sent to the frontend. Every measured state is also
//! decoded back from the JSON text and compared with the full DTOs. Run with `--nocapture` for the
//! table.

use super::*;
use civ_engine::domain::playable::PlayableGame;
use civ_view_model::{FogState, MapViewDto, RenderLayersDto};
use std::collections::BTreeSet;

pub(super) type Engine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

const WIDTH: i32 = 168;
const HEIGHT: i32 = 120;
const CELLS: usize = 20_160;

/// Limit of `fog + reveal` in states reachable without the dev toggles F/M. Largest measured:
/// 5 579 B (start, "Łatwy", reveal radius 10); headroom 2 421 B (43 % of the measurement).
const FOG_LIMIT_PLAY: usize = 8_000;
/// Limit of `fog + reveal` with `revealAllLand` (toggle M). Largest measured: 14 508 B (islands, start,
/// "Łatwy"); headroom 5 492 B (37 % of the measurement). Far below the 80 641 B of a fog without run-length encoding.
const FOG_LIMIT_REVEAL_ALL_LAND: usize = 20_000;
/// Exact upper bound of `frame.fog` for ANY fog state: a pair `code,length,` of a run of `n` hexes
/// costs `3 + digits(n) <= 4 * n` bytes, with equality only for `n = 1`, so one-hex runs everywhere are
/// the worst case: 4 bytes per hex, minus the last comma, plus the brackets.
const FOG_WORST_CASE: usize = 4 * CELLS + 1;
/// The limit of the whole response, as in `compact_render_session_standard_168x120_is_small_and_lossless`.
const TOTAL_LIMIT: usize = 500_000;

pub(super) fn run(
    engine: &Engine,
    command: serde_json::Value,
) -> Result<BridgeResponse, BridgeError> {
    let request: BridgeRequest = serde_json::from_value(serde_json::json!({
        "contractVersion": 1, "requestId": "fog-size", "command": command,
    }))
    .expect("bridge request");
    let dispatch = engine.lock().expect("engine lock").handle(request)?;
    Ok(dispatch.response)
}

fn new_session(world: (&str, &str), difficulty: &str) -> (Engine, u64) {
    new_session_with(world, difficulty, 13732, serde_json::json!({}))
}

/// [`new_session`] with a seed and extra wizard fields (`extra` overrides the defaults below).
/// `landFractionPercent: 30` without `advanced.landFractionCustom` means "untouched slider": the engine then
/// takes the default of the world type (continents 30, Pangea 60, islands 50, Earth 20).
pub(super) fn new_session_with(
    world: (&str, &str),
    difficulty: &str,
    seed: u32,
    extra: serde_json::Value,
) -> (Engine, u64) {
    let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
    let mut command = serde_json::json!({"kind": "create_session", "params": {
            "civId": "rzymianie", "civName": "Rzymianie", "epoch": "Epoka Kamienia",
            "epochId": "kamien", "difficulty": difficulty, "mapSize": "Standardowy",
            "speed": "Standardowa", "worldType": world.0, "typSwiata": world.1,
            "seed": seed, "mapQuality": "medium", "renderQuality": "medium",
            "mapDetailQuality": "medium", "civTypesCount": 7, "cityStatesCount": 6,
            "landFractionPercent": 30
    }});
    if let serde_json::Value::Object(extra) = extra {
        for (key, value) in extra {
            command["params"][key] = value;
        }
    }
    let created = run(&engine, command).expect("create_session");
    (engine, created.session_generation.expect("generation"))
}

/// The same game (through a save) with the web dev toggles set: `fogOn` (F) and `revealAllLand` (M).
/// The bridge has no command for them, so the test sets the session flags directly.
fn with_toggles(engine: &Engine, fog_on: bool, reveal_all_land: bool) -> (Engine, u64) {
    let save = run(engine, serde_json::json!({"kind": "save_game"}))
        .expect("save_game")
        .save_game
        .expect("save text");
    let (mut game, _) = PlayableGame::load_json(&save).expect("load save");
    let session = game.fog_session_parts().1;
    session.fog_on = fog_on;
    session.reveal_all_land = reveal_all_land;
    bridge_with_game(game)
}

/// A bridge with this exact game in it.
pub(super) fn bridge_with_game(game: PlayableGame) -> (Engine, u64) {
    // Render reads need a generation from the bridge: create a cheap session, then swap the game in.
    let copy = Arc::new(Mutex::new(EngineBridge::new(
        CivEngineAdapter::with_fixture_map(),
    )));
    let generation = run(&copy, serde_json::json!({"kind": "create_session"}))
        .expect("fixture session")
        .session_generation
        .expect("generation");
    *copy.lock().expect("engine lock").adapter_mut() = CivEngineAdapter::from_game(game);
    (copy, generation)
}

pub(super) fn compose(engine: &Engine, generation: u64) -> (MapViewDto, RenderLayersDto) {
    let (map, frame) = compose_render_session(engine.clone(), generation).expect("compose");
    assert_eq!((map.0.width, map.0.height), (168, 120));
    (map.0, frame.0)
}

#[derive(Debug)]
struct Sizes {
    fog: usize,
    reveal: usize,
    total: usize,
}

/// Measures one state, prints its table row and checks the lossless round trip through JSON text.
fn measure(label: &str, map: &MapViewDto, frame: &RenderLayersDto) -> Sizes {
    let packed = render_payload::encode_session(1, map, frame);
    let bytes = |value: serde_json::Result<String>| value.expect("json").len();
    let json = serde_json::to_string(&packed).expect("json");
    let sizes = Sizes {
        fog: bytes(serde_json::to_string(&packed.frame.fog)),
        reveal: packed
            .frame
            .reveal
            .as_ref()
            .map_or(0, |reveal| bytes(serde_json::to_string(reveal))),
        total: json.len(),
    };
    let share = (sizes.fog + sizes.reveal) * 10_000 / sizes.total;
    eprintln!(
        "fog size | {label} | fog={} B | reveal={} B | total={} B | share={}.{:02} % | runs={}",
        sizes.fog,
        sizes.reveal,
        sizes.total,
        share / 100,
        share % 100,
        packed.frame.fog.len() / 2,
    );
    let wire: render_payload::CompactRenderSession =
        serde_json::from_str(&json).expect("wire parses");
    let (map_back, frame_back) = render_payload::decode_session(&wire).expect("decode");
    assert!(map_back == *map, "{label}: map changed by encode/decode");
    assert_eq!(frame_back.fog, frame.fog, "{label}: fog");
    assert_eq!(frame_back.reveal, frame.reveal, "{label}: reveal");
    assert!(frame_back == *frame, "{label}: frame changed");
    sizes
}

fn assert_fog_limit(label: &str, sizes: &Sizes, limit: usize) {
    let used = sizes.fog + sizes.reveal;
    assert!(used <= limit, "{label}: fog data {used} B > {limit} B");
}

fn count(frame: &RenderLayersDto, state: FogState) -> usize {
    let states = frame.fog.state.iter();
    states.filter(|held| **held == state).count()
}

/// Scouts with engine commands: every turn the start unit gets `MoveUnit` to the nearest passable hex on
/// the edge of the explored area, then `AdvanceTurn`. The fog is read after each step (web `refreshFog`),
/// which accumulates the exploration. Returns the number of accepted moves.
fn scout(engine: &Engine, turns: u32) -> usize {
    let fog = |engine: &Engine| {
        let answer = run(engine, serde_json::json!({"kind": "get_render_layers"}));
        match answer.expect("get_render_layers").result {
            BridgeResult::RenderLayers { layers } => layers.fog.state,
            other => panic!("unexpected answer {other:?}"),
        }
    };
    let index = |q: i32, r: i32| usize::try_from(r * WIDTH + q).expect("index");
    let mut no_route: BTreeSet<(i32, i32)> = BTreeSet::new();
    let mut moves = 0;
    for _ in 0..turns {
        let state = engine
            .lock()
            .expect("engine lock")
            .adapter_mut()
            .state()
            .clone();
        let unit = &state.units[0];
        assert_eq!(unit.owner_id.get(), 1, "the first unit is the human scout");
        let id = unit.id.get();
        let (uq, ur) = (i32::from(unit.position.x()), i32::from(unit.position.y()));
        let seen = fog(engine);
        let mut targets: Vec<(i32, i32, i32)> = Vec::new();
        for tile in state.map.tiles.iter().filter(|tile| tile.passable) {
            let (q, r) = (i32::from(tile.position.x()), i32::from(tile.position.y()));
            let edge = seen[index(q, r)] != FogState::Unexplored
                && [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)]
                    .iter()
                    .map(|(dq, dr)| (q + dq, r + dr))
                    .any(|(q, r)| {
                        (0..WIDTH).contains(&q)
                            && (0..HEIGHT).contains(&r)
                            && seen[index(q, r)] == FogState::Unexplored
                    });
            if edge && (q, r) != (uq, ur) && !no_route.contains(&(q, r)) {
                let (dq, dr) = (q - uq, r - ur);
                targets.push(((dq.abs() + dr.abs() + (dq + dr).abs()) / 2, q, r));
            }
        }
        targets.sort_unstable();
        run(
            engine,
            serde_json::json!({"kind": "select_unit", "unit_id": id}),
        )
        .expect("select_unit");
        for (_, q, r) in targets {
            let order = serde_json::json!({
                "kind": "move_unit", "unit_id": id, "destination": {"x": q, "y": r}
            });
            if run(engine, order).is_ok() {
                moves += 1;
                break;
            }
            no_route.insert((q, r));
        }
        fog(engine);
        run(engine, serde_json::json!({"kind": "advance_turn"})).expect("advance_turn");
        fog(engine);
    }
    moves
}

#[test]
fn fog_payload_size_on_continents_from_start_to_long_scouting() {
    let (engine, generation) = new_session(("Kontynenty", "kontynenty"), "Normalny");

    let (map, start) = compose(&engine, generation);
    let start_sizes = measure("start", &map, &start);
    assert_fog_limit("start", &start_sizes, FOG_LIMIT_PLAY);
    assert!(
        start_sizes.reveal > 1_000,
        "the start circle is sent before the first city"
    );

    run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
    let mut moves = 0;
    for turns in [60, 120, 180] {
        moves += scout(&engine, 60);
        let label = format!("scouting, {turns} turns, {moves} moves");
        let (map, frame) = compose(&engine, generation);
        let sizes = measure(&label, &map, &frame);
        assert_fog_limit(&label, &sizes, FOG_LIMIT_PLAY);
        assert!(sizes.fog > 2 * start_sizes.fog, "{label}: a frayed fog");
    }
    let (_, scouted) = compose(&engine, generation);
    assert!(moves >= 100, "many scouting moves, got {moves}");
    assert!(count(&scouted, FogState::Explored) > 1_000);

    let (off_engine, off_generation) = with_toggles(&engine, false, false);
    let (off_map, off) = compose(&off_engine, off_generation);
    assert_eq!(count(&off, FogState::Visible), CELLS);
    assert_eq!(off.reveal, None);
    let off_sizes = measure("fog off after scouting", &off_map, &off);
    assert_eq!(off_sizes.fog, "[2,20160]".len());

    let (land_engine, land_generation) = with_toggles(&engine, true, true);
    let (land_map, land) = compose(&land_engine, land_generation);
    assert!(land.reveal.as_ref().is_some_and(|r| r.reveal_all_land));
    let land_sizes = measure("revealAllLand after scouting", &land_map, &land);
    assert_fog_limit("revealAllLand", &land_sizes, FOG_LIMIT_REVEAL_ALL_LAND);

    // SYNTHETIC: fog patterns no game produces, put on the real frames above.
    let pattern = |frame: &RenderLayersDto, states: i32| {
        let mut frame = frame.clone();
        for (i, state) in (0..WIDTH * HEIGHT).zip(&mut frame.fog.state) {
            let code = u8::try_from((i % WIDTH + i / WIDTH) % states).expect("code");
            *state = FogState::from_code(code).expect("fog code");
        }
        frame
    };
    let two = measure(
        "SYNTHETIC 2-state checkerboard",
        &land_map,
        &pattern(&land, 2),
    );
    let three = measure(
        "SYNTHETIC 3-state checkerboard",
        &land_map,
        &pattern(&land, 3),
    );
    assert!(two.fog < three.fog);
    assert_eq!(three.fog, FOG_WORST_CASE, "one-hex runs everywhere");
    for sizes in [&two, &three] {
        assert!(sizes.total <= TOTAL_LIMIT, "{sizes:?}");
    }
    // Only printed: the largest other layers (fog off shows all units and cities) with the worst fog.
    measure(
        "SYNTHETIC 3-state on the fog-off frame",
        &off_map,
        &pattern(&off, 3),
    );
}

/// The most frayed coastline and the largest start circle. The total of every world type is guarded by
/// `render_payload_limit_tests`.
#[test]
fn fog_payload_size_on_islands_easy_start() {
    let (engine, generation) = new_session(("Wyspy", "wyspy"), "Łatwy");
    let (map, start) = compose(&engine, generation);
    let sizes = measure("islands easy start", &map, &start);
    assert_fog_limit("islands easy start", &sizes, FOG_LIMIT_PLAY);

    let (off_engine, off_generation) = with_toggles(&engine, false, false);
    let (map, off) = compose(&off_engine, off_generation);
    let sizes = measure("islands easy start, fog off", &map, &off);
    assert_eq!(sizes.fog + sizes.reveal, "[2,20160]".len());

    let (land_engine, land_generation) = with_toggles(&engine, true, true);
    let (map, land) = compose(&land_engine, land_generation);
    let sizes = measure("islands easy start, revealAllLand", &map, &land);
    assert_fog_limit("islands revealAllLand", &sizes, FOG_LIMIT_REVEAL_ALL_LAND);
}
