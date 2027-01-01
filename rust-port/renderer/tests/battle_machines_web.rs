//! R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231: the siege machines in motion against
//! the pin `07d2fbd72`, through the playback of the window: the ram lunge
//! (`_attackGate` → `_animateRam`) and the catapult stone (`_attackWallTile` →
//! `_spawnCatapultBoulder`) at several moments, position and quaternion, bit for
//! bit. The web moves no part of either model: only the ram group and the stone
//! move; every node inside a unit (the catapult arm too) and the bars stay.
//! Vectors: `battle_machines_gen.mjs` (`--check` for drift of the pin text).

use std::path::Path;

use civ_renderer::battle::dynamics::{BOULDER_MS, RAM_MS};
use civ_renderer::battle::field::{BattleSceneOpts, TerrainGrid, BF_COLS, BF_ROWS};
use civ_renderer::battle::playback::{BattlePlayback, PlaybackOpts};
use civ_renderer::battle::units::{
    build_battle_scene_with_units, siege_wall_civ, BattleScene3, BattleSide, BattleUnitsOpts,
    PlacedUnit, UnitSpawn,
};
use civ_renderer::scene::{NodeId, Scene};
use civ_view_model::battle::{BattleActionDto, BattleActionKindDto as K, BattleWinner};
use civ_view_model::ids::UnitId;
use serde_json::Value;

fn vectors() -> Value {
    let path =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/battle_machines_vectors/vectors.json");
    let text = std::fs::read_to_string(path).expect("vectors.json");
    serde_json::from_str(&text).expect("vectors.json")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("array")
}

fn int(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("integer")).expect("i32")
}

/// A binary64 written as its 16 hex digits.
fn num(v: &Value) -> f64 {
    f64::from_bits(u64::from_str_radix(v.as_str().expect("hex"), 16).expect("hex"))
}

/// Position and quaternion of `node` against the web state; `-0` equals `0` and
/// a value under 1e-12 counts as 0.
fn same(what: &str, scene: &Scene, node: NodeId, web: &Value) {
    let n = &scene.nodes[node];
    let (p, q) = (n.position, n.quaternion);
    let zero = |v: f64| if v.abs() < 1e-12 { 0.0 } else { v };
    for (name, rust, web) in [
        ("position", &[p.x, p.y, p.z][..], &web["p"]),
        ("quaternion", &[q.x, q.y, q.z, q.w][..], &web["q"]),
    ] {
        let web: Vec<f64> = list(web).iter().map(num).collect();
        assert_eq!(rust.len(), web.len(), "{what} {name}");
        for (a, b) in rust.iter().zip(&web) {
            assert!(
                zero(*a).to_bits() == zero(*b).to_bits(),
                "{what} {name}: rust {rust:?} web {web:?}"
            );
        }
    }
}

fn unit_spawn(id: u64, model: &str, category: &str, cell: (i32, i32), facing: i32) -> UnitSpawn {
    UnitSpawn {
        id: id.to_string(),
        side: BattleSide::Atk,
        col: cell.0,
        row: cell.1,
        facing,
        on_wall_walkway: false,
        category: category.to_owned(),
        model_name: model.to_owned(),
        owner_color: 0x00ff_d54a,
        hp: 100.0,
        max_hp: 100.0,
        morale: 100.0,
        morale_max: 100.0,
        ammo_left: f64::INFINITY,
        ammo_max: f64::INFINITY,
    }
}

/// The plains siege board of the vectors (wall column 40, gate rows 76-77).
fn board(units: Vec<UnitSpawn>) -> BattleScene3 {
    let tiles = vec![0; usize::try_from(BF_COLS * BF_ROWS).expect("size")];
    let b = build_battle_scene_with_units(BattleUnitsOpts {
        field: BattleSceneOpts {
            grid: TerrainGrid::new(BF_COLS, BF_ROWS, tiles),
            desert_palette: false,
            siege: true,
            deploy: None,
        },
        siege_civ: siege_wall_civ(Some("rzym"), None).to_owned(),
        player_side: BattleSide::Atk,
        units,
    });
    let siege = b.field.siege.as_ref().expect("siege");
    assert_eq!(
        (siege.wall_col, siege.gate_col, siege.gate_row),
        (40, 40, 77)
    );
    assert!(b.atk.iter().all(|u| !u.fallback_model), "real models");
    b
}

fn cell(v: &Value) -> (i32, i32) {
    (int(&v[0]), int(&v[1]))
}

fn rams(v: &[Value]) -> Vec<UnitSpawn> {
    let spawn = |(k, r): (u64, &Value)| {
        unit_spawn(
            21 + k,
            "Taran",
            "taran", // i18n-allow: unit category key
            cell(&r["cell"]),
            int(&r["facing"]),
        )
    };
    (0..).zip(v).map(spawn).collect()
}

fn unit(b: &BattleScene3, id: u64) -> PlacedUnit {
    let name = id.to_string();
    let found = b.atk.iter().find(|u| u.spawn.id == name);
    found.expect("unit").clone()
}

fn action(t0: f64, action: K) -> BattleActionDto {
    BattleActionDto { t0, action }
}

fn uid(id: u64) -> UnitId {
    UnitId::try_new(id).expect("unit id")
}

/// Local transform of every node under `root`, and of the bars group.
fn poses(b: &BattleScene3, u: &PlacedUnit) -> Vec<[f64; 10]> {
    let scene = &b.field.field.scene;
    let mut nodes: Vec<NodeId> = scene.subtree(u.group).into_iter().map(|(n, _)| n).collect();
    nodes.retain(|&n| n != u.group);
    nodes.push(u.bars.group);
    nodes
        .into_iter()
        .map(|n| {
            let n = &scene.nodes[n];
            let (p, q, s) = (n.position, n.quaternion, n.scale);
            [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z]
        })
        .collect()
}

#[test]
fn ram_lunge_follows_the_web() {
    let v = vectors();
    let web = list(&v["rams"]);
    assert_eq!(web.len(), 3);
    let t0 = num_of(&v["t0"]);
    let mut b = board(rams(web));
    let before: Vec<_> = (0..3).map(|k| poses(&b, &unit(&b, 21 + k))).collect();
    let mut pb = BattlePlayback::new(&b, PlaybackOpts::default());
    let starts: Vec<_> = (21..24)
        .map(|id| {
            action(
                t0,
                K::Ram {
                    id: uid(id),
                    until: t0 + RAM_MS,
                },
            )
        })
        .collect();
    pb.push_actions(&starts).expect("rams");
    for (k, r) in (0..).zip(web) {
        same(
            &format!("ram {k} start"),
            &b.field.field.scene,
            unit(&b, 21 + k).group,
            &r["start"],
        );
    }
    let mut moved = 0;
    for s in 0..list(&web[0]["samples"]).len() {
        let at = &web[0]["samples"][s];
        let now = t0 + num_of(&at[0]);
        pb.play_until(&mut b, now, 0.0).expect("play");
        for (k, r) in (0..).zip(web) {
            let group = unit(&b, 21 + k).group;
            let what = format!("ram {k} at {}", at[0]);
            same(&what, &b.field.field.scene, group, &r["samples"][s][2]);
            moved += usize::from(r["samples"][s][2] != r["start"]);
            assert_eq!(
                poses(&b, &unit(&b, 21 + k)),
                before[usize::try_from(k).expect("k")],
                "{what}: parts"
            );
        }
    }
    assert!(moved >= 3 * 6, "the rams move in the samples: {moved}");
    assert_eq!(pb.rams_in_flight(), 0);
}

#[test]
fn finished_battle_puts_the_ram_back() {
    let v = vectors();
    let web = &v["finished"];
    let t0 = num_of(&v["t0"]);
    let mut b = board(rams(std::slice::from_ref(web)));
    let mut pb = BattlePlayback::new(&b, PlaybackOpts::default());
    let ram = K::Ram {
        id: uid(21),
        until: t0 + RAM_MS,
    };
    pb.push_actions(&[action(t0, ram)]).expect("ram");
    for s in list(&web["samples"]) {
        let now = t0 + num_of(&s[0]);
        if s[1].as_bool().expect("finished") && !pb.finished() {
            let end = K::End {
                winner: BattleWinner::Atakujacy,
            };
            pb.push_actions(&[action(now, end)]).expect("end");
        }
        pb.play_until(&mut b, now, 0.0).expect("play");
        let what = format!("finished ram at {}", s[0]);
        same(&what, &b.field.field.scene, unit(&b, 21).group, &s[2]);
    }
}

#[test]
fn catapult_stone_flies_as_in_the_web_and_the_arm_stays() {
    let v = vectors();
    let web = list(&v["stones"]);
    assert_eq!(web.len(), 3);
    let t0 = num_of(&v["t0"]);
    for (k, s) in (0..).zip(web) {
        // The web reads only the cell and the unit record of the catapult, never
        // its model (`ru.group`).
        let reads: Vec<&str> = list(&s["reads"]).iter().filter_map(Value::as_str).collect();
        assert_eq!(reads, ["bu", "q", "r"], "stone {k}");
        let id = 31 + k;
        let catapult = unit_spawn(id, "Katapulta", "katapulta", cell(&s["cell"]), 1); // i18n-allow: units.json type
        let mut b = board(vec![catapult]);
        let u = unit(&b, id);
        let before = poses(&b, &u);
        let arm = b.field.field.scene.subtree(u.group);
        let named = arm.iter().filter(|(n, _)| {
            let name = &b.field.field.scene.nodes[*n].name;
            name.starts_with("kt-arm")
        });
        assert!(named.count() >= 4, "arm parts of the model");
        let mut pb = BattlePlayback::new(&b, PlaybackOpts::default());
        let launch = K::Boulder {
            id: uid(id),
            row: int(&s["wallRow"]),
            land_at: t0 + BOULDER_MS,
        };
        pb.push_actions(&[action(t0, launch)]).expect("stone");
        let mut node = None;
        for sample in list(&s["samples"]) {
            let now = t0 + num_of(&sample[0]);
            pb.play_until(&mut b, now, 0.0).expect("play");
            let what = format!("stone {k} at {}", sample[0]);
            node = node.or_else(|| pb.boulders().first().map(|x| x.node));
            let node = node.expect("launched");
            let scene = &b.field.field.scene;
            if sample[1].is_null() {
                assert_eq!(scene.nodes[node].parent, None, "{what}: removed");
                assert!(pb.boulders().is_empty(), "{what}");
            } else {
                same(&what, scene, node, &sample[1]);
                assert!(scene.nodes[node].parent.is_some(), "{what}: in the scene");
                assert!(scene.nodes[node].cast_shadow, "{what}: shadow");
            }
            assert_eq!(poses(&b, &unit(&b, id)), before, "{what}: catapult");
        }
    }
}

/// A plain JSON number.
fn num_of(v: &Value) -> f64 {
    v.as_f64().expect("number")
}
