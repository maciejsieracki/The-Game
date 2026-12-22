//! R-CLAUDE-R3D-BITWA-D: the battle playback driven by the web virtual clock
//! (`_advanceVClock` / `_scaledWallDelta`, `battleScene.ts:9500-9515`).
//!
//! The first walking step of `tests/fixtures/battle3d/dynamics.json`
//! (`atk0`, `t0 = 1000`, `_doMove` `:8714-8776`) is queued as the engine
//! emits it (`Facing` then `Move`) and played only through
//! [`BattleClock`]: the window advances the clock with wall deltas (each at
//! most 100 ms, as one frame), then `play_until(vNow, vLastWall)`. At every
//! web sample time the unit position in the scene equals the web vector bit
//! for bit.

#![allow(clippy::float_cmp)]

use std::path::PathBuf;

use civ_renderer::battle::clock::{BattleClock, BATTLE_FRAME_MAX_WALL_DELTA_MS, SPEED_STEPS};
use civ_renderer::battle::dynamics::MOVE_STEP_MS;
use civ_renderer::battle::field::{BattleSceneOpts, TerrainGrid, BF_COLS, BF_ROWS};
use civ_renderer::battle::playback::{BattlePlayback, PlaybackOpts, SceneCall};
use civ_renderer::battle::units::{
    build_battle_scene_with_units, siege_wall_civ, BattleScene3, BattleSide, BattleUnitsOpts,
    UnitSpawn,
};
use civ_view_model::battle::{BattleActionDto, BattleActionKindDto};
use civ_view_model::ids::UnitId;
use serde_json::Value;

fn load() -> Value {
    let p = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/battle3d/dynamics.json");
    serde_json::from_str(&std::fs::read_to_string(p).expect("dynamics.json")).expect("json")
}

fn hx(s: &str) -> Vec<f64> {
    (0..s.len() / 16)
        .map(|i| f64::from_bits(u64::from_str_radix(&s[i * 16..i * 16 + 16], 16).expect("hex")))
        .collect()
}

fn num(v: &Value) -> f64 {
    match v {
        Value::String(s) => hx(s)[0],
        other => other.as_f64().expect("number"),
    }
}

fn i32_of(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("int")).expect("i32")
}

fn num_id(web: &str) -> u64 {
    web.strip_prefix("atk").map_or_else(
        || {
            1000 + web
                .strip_prefix("def")
                .expect("def")
                .parse::<u64>()
                .expect("n")
        },
        |n| n.parse::<u64>().expect("n"),
    )
}

fn grid_of(rle: &Value) -> TerrainGrid {
    let mut tiles = Vec::new();
    for pair in rle.as_array().expect("rle").chunks(2) {
        let k = u8::try_from(pair[0].as_u64().expect("k")).expect("u8");
        let n = usize::try_from(pair[1].as_u64().expect("n")).expect("usize");
        tiles.extend(std::iter::repeat_n(k, n));
    }
    TerrainGrid::new(BF_COLS, BF_ROWS, tiles)
}

fn spawn_of(row: &Value) -> UnitSpawn {
    let a = row.as_array().expect("row");
    let v: Vec<f64> = a[9].as_array().expect("vals").iter().map(num).collect();
    UnitSpawn {
        id: num_id(a[0].as_str().expect("id")).to_string(),
        side: if a[1] == "atk" {
            BattleSide::Atk
        } else {
            BattleSide::Def
        },
        col: i32_of(&a[2]),
        row: i32_of(&a[3]),
        facing: i32_of(&a[4]),
        on_wall_walkway: a[5].as_i64() == Some(1),
        category: a[6].as_str().expect("cat").to_owned(),
        model_name: a[7].as_str().expect("model").to_owned(),
        owner_color: u32::try_from(a[8].as_u64().expect("color")).expect("u32"),
        hp: v[0],
        max_hp: v[1],
        morale: v[2],
        morale_max: v[3],
        ammo_left: v[4],
        ammo_max: v[5],
    }
}

fn scene(d: &Value) -> BattleScene3 {
    let rec = &d["siege"];
    let siege = &rec["siege"];
    let mut b = build_battle_scene_with_units(BattleUnitsOpts {
        field: BattleSceneOpts {
            grid: grid_of(&rec["tilesRle"]),
            desert_palette: rec["desert"].as_bool().expect("desert"),
            siege: !siege.is_null(),
            deploy: None,
        },
        siege_civ: siege_wall_civ(siege["civ"].as_str(), None).to_owned(),
        player_side: BattleSide::Atk,
        units: rec["spawn"]
            .as_array()
            .expect("spawn")
            .iter()
            .map(spawn_of)
            .collect(),
    });
    b.field.grid = grid_of(&d["tilesNow"]);
    b
}

fn pos_of(b: &BattleScene3, id: UnitId) -> Vec<f64> {
    let s = id.to_string();
    let u = b
        .atk
        .iter()
        .chain(b.def.iter())
        .find(|u| u.spawn.id == s)
        .expect("unit");
    let n = &b.field.field.scene.nodes;
    let (g, p) = (n[u.group].position, n[u.bars.group].position);
    vec![g.x, g.y, g.z, p.x, p.y, p.z]
}

/// One window frame per wall delta of at most 100 ms until `vNow == target`.
fn frames_until(
    clock: &mut BattleClock,
    pb: &mut BattlePlayback,
    b: &mut BattleScene3,
    wall: &mut f64,
    target: f64,
) {
    while clock.v_now() < target {
        let step = (target - clock.v_now()).min(BATTLE_FRAME_MAX_WALL_DELTA_MS);
        *wall += step;
        clock.advance(*wall);
        pb.play_until(b, clock.v_now(), clock.v_last_wall())
            .expect("play");
    }
}

#[test]
fn clock_driven_move_matches_web_positions() {
    let d = load();
    let e = d["events"]
        .as_array()
        .expect("events")
        .iter()
        .find(|e| e["op"] == "move")
        .expect("move")
        .clone();
    let mut b = scene(&d);
    let id = UnitId::try_new(num_id(e["id"].as_str().expect("id"))).expect("id");
    let from = {
        let s = id.to_string();
        let u = b.atk.iter().find(|u| u.spawn.id == s).expect("unit");
        (u.col, u.row)
    };
    let t0 = num(&e["t0"]);
    let mut pb = BattlePlayback::new(&b, PlaybackOpts::default());
    pb.push_actions(&[
        BattleActionDto {
            t0,
            action: BattleActionKindDto::Facing {
                id,
                dir: i32_of(&e["facing"]),
            },
        },
        BattleActionDto {
            t0,
            action: BattleActionKindDto::Move {
                id,
                from_col: from.0,
                from_row: from.1,
                to_col: i32_of(&e["col"]),
                to_row: i32_of(&e["row"]),
                arrive_at: t0 + MOVE_STEP_MS,
            },
        },
    ])
    .expect("push");
    let mut clock = BattleClock::new();
    let mut wall = 5000.0;
    clock.advance(wall); // first frame: only the wall reference (`vLastWall === 0`)
    assert_eq!(clock.v_now(), 0.0);
    let mut sampled = 0;
    for s in e["samples"].as_array().expect("samples") {
        let t = num(&s[0]);
        frames_until(&mut clock, &mut pb, &mut b, &mut wall, t);
        assert_eq!(clock.v_now(), t);
        let got = pos_of(&b, id);
        let want = hx(s[1].as_str().expect("pos"));
        for (i, (g, w)) in got.iter().zip(&want).enumerate() {
            assert_eq!(g.to_bits(), w.to_bits(), "t={t} [{i}]: {g} != web {w}");
        }
        assert_eq!(pb.animating(), s[2].as_i64() != Some(1), "t={t} done");
        sampled += 1;
    }
    assert!(sampled >= 5);
    assert!(matches!(pb.calls()[0], SceneCall::SetFacing { .. }));
    assert!(matches!(pb.calls()[1], SceneCall::MoveStart { .. }));
}

#[test]
fn clock_follows_web_advance_rules() {
    let mut c = BattleClock::new();
    c.advance(1000.0);
    assert_eq!(c.v_now(), 0.0);
    c.advance(1016.0);
    assert_eq!(c.v_now(), 16.0);
    // Background tab: the wall delta is clamped to 100 ms.
    c.advance(5000.0);
    assert_eq!(c.v_now(), 116.0);
    // Negative delta counts as 0.
    c.advance(4990.0);
    assert_eq!(c.v_now(), 116.0);
    // Pause keeps the wall reference fresh but freezes vNow.
    c.set_paused(true);
    c.advance(5050.0);
    assert_eq!(c.v_now(), 116.0);
    c.set_paused(false);
    c.advance(5060.0);
    assert_eq!(c.v_now(), 126.0);
    // Speed: wrap-around index and clamp, FF step = 16 * speedMul.
    c.set_speed_idx(2, false);
    assert_eq!(c.speed_mul(), 4.0);
    assert_eq!(c.frame_ms(), 64.0);
    c.advance(5070.0);
    assert_eq!(c.v_now(), 166.0);
    c.set_speed_idx(-1, false);
    assert_eq!(c.speed_mul(), SPEED_STEPS[9]);
    c.set_speed_idx(99, true);
    assert_eq!(c.speed_idx(), 9);
    c.set_speed_idx(-3, true);
    assert_eq!(c.speed_idx(), 0);
}
