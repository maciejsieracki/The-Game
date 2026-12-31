//! R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231: every projectile of the web battle
//! (arrow, javelin, pilum, sling stone, the shot of a siege machine at a unit,
//! tower shot, catapult stone) at several moments of its flight: launch points,
//! model, position and quaternion bit for bit against the pin `07d2fbd72`.
//!
//! The vectors are written by `battle_projectiles_gen.mjs`, which EXECUTES the
//! pin methods (`--check` fails on a drift of the pin text). The frame itself
//! is compared by the `battle_shots*` scenes of `web_compare`.

use std::path::Path;

use civ_renderer::battle::dynamics::{
    launch_projectile, projectile_kind, ranged_shot_endpoints, tick_projectiles,
    wall_shot_endpoints, Boulder, ProjectileKind,
};
use civ_renderer::battle::field::TerrainGrid;
use civ_renderer::battle::siege_towers::{
    fire_one_tower, tower_projectile_kind, tower_shot_endpoints, SiegeTower, TowerTarget,
};
use civ_renderer::scene::{NodeId, NodeKind, Scene, ROOT};
use serde_json::Value;

const SIZE: i32 = 8;

fn vectors() -> Value {
    let path =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/battle_projectiles_vectors/vectors.json");
    let text = std::fs::read_to_string(path).expect("vectors.json");
    serde_json::from_str(&text).expect("vectors.json")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("array")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("string")
}

fn int(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("integer")).expect("i32")
}

fn cell(v: &Value) -> (i32, i32) {
    (int(&v[0]), int(&v[1]))
}

/// A binary64 written as its 16 hex digits.
fn num(v: &Value) -> f64 {
    f64::from_bits(u64::from_str_radix(text(v), 16).expect("hex"))
}

fn nums(v: &Value) -> Vec<f64> {
    list(v).iter().map(num).collect()
}

/// `tiles` = `[col, row, kind]` on a flat 8 x 8 grid.
fn grid(tiles: &Value) -> TerrainGrid {
    let mut all = vec![0; (SIZE * SIZE) as usize];
    for t in list(tiles) {
        let at = usize::try_from(int(&t[1]) * SIZE + int(&t[0])).expect("tile");
        all[at] = u8::try_from(int(&t[2])).expect("kind");
    }
    TerrainGrid::new(SIZE, SIZE, all)
}

fn kind_name(kind: ProjectileKind) -> &'static str {
    kind.web_name()
}

/// Exact equality of the values; `-0` equals `0`, and a value under 1e-12
/// counts as 0 (the sines differ in the last bit there).
fn same(what: &str, rust: &[f64], web: &[f64]) {
    let zero = |v: f64| if v.abs() < 1e-12 { 0.0 } else { v };
    assert_eq!(rust.len(), web.len(), "{what}: length");
    for (i, (a, b)) in rust.iter().zip(web).enumerate() {
        assert!(
            zero(*a).to_bits() == zero(*b).to_bits(),
            "{what}[{i}]: rust {a} web {b}"
        );
    }
}

/// FNV-1a of the `f32` bytes, as `hash` of `battle_entry.ts`.
fn fnv1a(a: &[f32]) -> u64 {
    let h = a
        .iter()
        .map(|v| if v.abs() < 1e-12 { 0.0 } else { *v })
        .flat_map(f32::to_le_bytes)
        .fold(0x811c_9dc5_u32, |h, b| {
            (h ^ u32::from(b)).wrapping_mul(0x0100_0193)
        });
    u64::from(h)
}

/// Every mesh under `root` in pre-order (`Object3D.traverse`).
fn meshes(scene: &Scene, root: NodeId, out: &mut Vec<NodeId>) {
    if matches!(scene.nodes[root].kind, NodeKind::Mesh(_)) {
        out.push(root);
    }
    for &child in &scene.nodes[root].children {
        meshes(scene, child, out);
    }
}

fn model(what: &str, scene: &Scene, root: NodeId, web: &Value) {
    let mut found = Vec::new();
    meshes(scene, root, &mut found);
    assert_eq!(found.len(), list(web).len(), "{what}: meshes");
    let world = scene.world_matrices(None);
    for (k, (&n, w)) in found.iter().zip(list(web)).enumerate() {
        let what = format!("{what} mesh {k}");
        let node = &scene.nodes[n];
        let NodeKind::Mesh(m) = &node.kind else {
            panic!("{what}: not a mesh")
        };
        let positions = &m.geo.mesh().positions;
        let count = u64::try_from(positions.len() / 3).expect("vertices");
        assert_eq!(Some(count), w["vertices"].as_u64(), "{what}: vertices");
        assert_eq!(
            Some(fnv1a(positions)),
            w["positions"].as_u64(),
            "{what}: positions"
        );
        let material = scene.material_of(n).expect("material");
        let color = material.color.expect("colour").to_hex();
        assert_eq!(
            Some(u64::from(color)),
            w["color"].as_u64(),
            "{what}: colour"
        );
        assert_eq!(
            Some(material.metalness),
            w["metalness"].as_f64(),
            "{what}: metalness"
        );
        assert_eq!(
            Some(material.roughness),
            w["roughness"].as_f64(),
            "{what}: roughness"
        );
        assert_eq!(Some(node.cast_shadow), w["cast"].as_bool(), "{what}: cast");
        same(
            &format!("{what}: matrixWorld"),
            &world[n].e,
            &nums(&w["world"]),
        );
    }
}

/// Position and quaternion of the projectile's root.
fn state(what: &str, scene: &Scene, root: NodeId, web: &Value) {
    let n = &scene.nodes[root];
    let p = n.position;
    same(
        &format!("{what}: position"),
        &[p.x, p.y, p.z],
        &nums(&web["p"]),
    );
    let q = n.quaternion;
    same(
        &format!("{what}: quaternion"),
        &[q.x, q.y, q.z, q.w],
        &nums(&web["q"]),
    );
}

#[test]
fn unit_shots_follow_the_web_flight() {
    let v = vectors();
    let t0 = v["t0"].as_f64().expect("t0");
    let shots = list(&v["shots"]);
    assert_eq!(shots.len(), 25, "5 shooters x 5 geometries");
    let mut kinds = std::collections::BTreeSet::new();
    for s in shots {
        let what = format!("{} {}", text(&s["category"]), text(&s["geometry"]));
        let kind = projectile_kind(text(&s["category"]), text(&s["name"]));
        assert_eq!(kind_name(kind), text(&s["kind"]), "{what}: kind");
        kinds.insert(kind_name(kind));
        let grid = grid(&s["tiles"]);
        let (from, to) = ranged_shot_endpoints(&grid, cell(&s["from"]), cell(&s["to"]));
        same(&what, &[from.x, from.y, from.z], &nums(&s["points"][0]));
        same(&what, &[to.x, to.y, to.z], &nums(&s["points"][1]));
        let mut scene = Scene::new();
        let p = launch_projectile(&mut scene, kind, from, to, t0);
        let node = p.node;
        state(&format!("{what} launch"), &scene, node, &s["start"]);
        model(&what, &scene, node, &s["model"]);
        let mut flying = vec![p];
        for sample in list(&s["samples"]) {
            let t = num(&sample[0]);
            tick_projectiles(&mut scene, &mut flying, t);
            let what = format!("{what} t={t}");
            if sample[1].is_null() {
                assert!(flying.is_empty(), "{what}: still in flight");
                assert_eq!(scene.nodes[node].parent, None, "{what}: in the scene");
            } else {
                assert_eq!(flying.len(), 1, "{what}: gone");
                assert_eq!(scene.nodes[node].parent, Some(ROOT), "{what}");
                state(&what, &scene, node, &sample[1]);
            }
        }
    }
    assert_eq!(
        kinds.into_iter().collect::<Vec<_>>(),
        ["arrow", "javelin", "pilum", "sling"],
        "every kind of the pin"
    );
}

#[test]
fn tower_shots_follow_the_web_flight() {
    let v = vectors();
    let t0 = v["t0"].as_f64().expect("t0");
    let towers = list(&v["towers"]);
    assert_eq!(towers.len(), 9, "3 shooters x 3 targets");
    for s in towers {
        let what = format!("tower {} {}", text(&s["jednostka"]), s["target"]);
        let kind = tower_projectile_kind(s["typ"].as_str(), s["jednostka"].as_str());
        let grid = grid(&s["tiles"]);
        let (wall_col, row, target) = (int(&s["wallCol"]), int(&s["row"]), cell(&s["target"]));
        let (from, to) = tower_shot_endpoints(&grid, wall_col, row, target);
        same(&what, &[from.x, from.y, from.z], &nums(&s["points"][0]));
        same(&what, &[to.x, to.y, to.z], &nums(&s["points"][1]));
        let mut scene = Scene::new();
        let tower = SiegeTower {
            row,
            mesh: None,
            destroyed: false,
        };
        let target = TowerTarget {
            col: target.0,
            row: target.1,
            name: "x",
        };
        let shot = fire_one_tower(
            &mut scene,
            &grid,
            &tower,
            wall_col,
            false,
            Some(target),
            kind,
            t0,
        )
        .expect("shot");
        let node = shot.projectile.node;
        state(&format!("{what} launch"), &scene, node, &s["start"]);
        model(&what, &scene, node, &s["model"]);
        let mut flying = vec![shot.projectile];
        for sample in list(&s["samples"]) {
            let t = num(&sample[0]);
            tick_projectiles(&mut scene, &mut flying, t);
            let what = format!("{what} t={t}");
            if sample[1].is_null() {
                assert!(flying.is_empty(), "{what}: still in flight");
            } else {
                assert_eq!(flying.len(), 1, "{what}: gone");
                state(&what, &scene, node, &sample[1]);
            }
        }
    }
}

#[test]
fn catapult_stones_follow_the_web_flight() {
    let v = vectors();
    let t0 = v["t0"].as_f64().expect("t0");
    let stones = list(&v["stones"]);
    assert_eq!(stones.len(), 3);
    for s in stones {
        let what = format!("stone {} -> row {}", s["catapult"], s["wallRow"]);
        let grid = grid(&s["tiles"]);
        let (from, to) = wall_shot_endpoints(
            &grid,
            cell(&s["catapult"]),
            int(&s["wallCol"]),
            int(&s["wallRow"]),
        );
        let mut scene = Scene::new();
        let stone = Boulder::spawn(&mut scene, from, to, t0);
        state(&format!("{what} launch"), &scene, stone.node, &s["start"]);
        model(&what, &scene, stone.node, &s["model"]);
        let mut removed = false;
        for sample in list(&s["samples"]) {
            let t = num(&sample[0]);
            if !removed {
                removed = stone.step(&mut scene, t, false);
            }
            let what = format!("{what} t={t}");
            if sample[1].is_null() {
                assert_eq!(scene.nodes[stone.node].parent, None, "{what}: in the scene");
            } else {
                assert_eq!(scene.nodes[stone.node].parent, Some(ROOT), "{what}");
                state(&what, &scene, stone.node, &sample[1]);
            }
        }
    }
}
