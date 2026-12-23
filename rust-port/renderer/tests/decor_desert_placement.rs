//! R-CLAUDE-R3D-DEKOR-PARYTET-20261223: desert dunes / oases placed on the
//! world map exactly like the web (`gra/src/render/scene.ts:2568-2607`, scene
//! LCG `:2041-2045`, pin `07d2fbd72`).
//!
//! Vectors: `tests/decor_desert_vectors/vectors.json`, produced by
//! `tests/decor_desert_gen.mjs`, which executes the pin modules
//! (`buildStyleDune`, `buildOaza`, `rotacjaOazy`, `axialToWorld`,
//! `terrainVisualForStyle`) and the scene loop body for three seeds on a
//! 16×12 grid (a `Laka` hex every fourth, so non-desert hexes must not draw
//! from the LCG). Compared: the overlay list (kind, hex, order) and every
//! world matrix bit for bit (dune: group + mesh; oasis: root + node count).

use civ_renderer::decor::js::world_matrices;
use civ_renderer::decor::placement::desert::{place_desert, DesertHexInput, DesertKind, SceneLcg};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use serde_json::Value;

fn vectors() -> Value {
    let p = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/decor_desert_vectors/vectors.json"
    );
    serde_json::from_str(&std::fs::read_to_string(p).expect("vectors")).expect("json")
}

fn grid(w: i32, h: i32) -> Vec<DesertHexInput> {
    let mut out = Vec::new();
    for r in 0..h {
        for q in 0..w {
            let terrain = if (q * 7 + r * 3) % 4 == 0 {
                Terrain::Laka
            } else {
                Terrain::Pustynia
            };
            out.push(DesertHexInput {
                coord: HexCoord::new(q, r),
                terrain,
            });
        }
    }
    out
}

fn as_i32(v: &Value) -> i32 {
    i32::try_from(v.as_i64().expect("int")).expect("i32")
}

#[test]
fn desert_placement_matches_web_vectors() {
    let v = vectors();
    assert_eq!(v["pin"], "07d2fbd72");
    let cases = v["cases"].as_array().expect("cases");
    assert_eq!(cases.len(), 3);
    for c in cases {
        let seed = as_i32(&c["seed"]);
        let hexes = grid(as_i32(&c["width"]), as_i32(&c["height"]));
        let placed = place_desert(seed, &hexes);
        let want = c["overlays"].as_array().expect("overlays");
        assert_eq!(
            placed.overlays.len(),
            want.len(),
            "seed {seed}: overlay count"
        );
        let web_dunes = want.iter().filter(|o| o["kind"] == "dune").count();
        let web_oases = want.iter().filter(|o| o["kind"] == "oasis").count();
        assert_eq!(
            placed.count(DesertKind::Dune),
            web_dunes,
            "seed {seed}: dunes"
        );
        assert_eq!(
            placed.count(DesertKind::Oasis),
            web_oases,
            "seed {seed}: oases"
        );
        assert!(web_dunes > 0 && web_oases > 0);
        for (i, (got, w)) in placed.overlays.iter().zip(want).enumerate() {
            let kind = match got.kind {
                DesertKind::Dune => "dune",
                DesertKind::Oasis => "oasis",
            };
            assert_eq!(kind, w["kind"], "seed {seed} #{i}: kind");
            assert_eq!(
                got.hex,
                HexCoord::new(as_i32(&w["q"]), as_i32(&w["r"])),
                "seed {seed} #{i}: hex"
            );
            let mats = world_matrices(&got.group);
            if got.kind == DesertKind::Oasis {
                assert_eq!(
                    mats.len(),
                    usize::try_from(w["nodes"].as_u64().expect("nodes")).expect("usize"),
                    "seed {seed} #{i}: oasis nodes"
                );
            }
            let wm = w["matrices"].as_array().expect("matrices");
            for (k, m) in wm.iter().enumerate() {
                let m: Vec<f64> = m
                    .as_array()
                    .expect("matrix")
                    .iter()
                    .map(|x| x.as_f64().expect("f64"))
                    .collect();
                for (j, (a, b)) in mats[k].e.iter().zip(&m).enumerate() {
                    assert!(
                        a.to_bits() == b.to_bits() || (*a == 0.0 && *b == 0.0),
                        "seed {seed} #{i} {kind} node {k} e[{j}]: rust {a} web {b}"
                    );
                }
            }
        }
    }
}

#[test]
fn scene_lcg_matches_web_formula() {
    // rndState = (Math.imul(s, 1664525) + 1013904223) >>> 0, seed 1:
    // 1664525 + 1013904223 = 1015568748.
    let mut l = SceneLcg::new(1);
    assert_eq!(l.next_f64(), 1_015_568_748.0 / 4_294_967_296.0);
}

#[test]
fn hidden_and_fogged_overlays_are_not_drawn() {
    use civ_renderer::view::FogSets;
    let hexes = grid(16, 12);
    let mut placed = place_desert(12345, &hexes);
    let all = placed.visible_groups(None).len();
    assert_eq!(all, placed.overlays.len());
    let first = placed.overlays[0].hex;
    let on_first = placed.overlays.iter().filter(|o| o.hex == first).count();
    placed.hide_decor_at_hex(first);
    assert_eq!(placed.visible_groups(None).len(), all - on_first);
    // setFog with only the (decor-hidden) first hex explored: nothing drawn.
    let mut explored = std::collections::HashSet::new();
    explored.insert(first);
    let fog = FogSets {
        fog_on: true,
        visible: std::collections::HashSet::new(),
        explored,
        visible_keys: std::collections::HashSet::new(),
        visible_hex_keys: std::collections::HashSet::new(),
        explored_hex_keys: std::collections::HashSet::new(),
        prism_hidden: Vec::new(),
    };
    assert!(placed.visible_groups(Some(&fog)).is_empty());
}

/// The instanced GPU batches put every template vertex where the web group
/// of that overlay has it (`matrixWorld × position` of the same mesh), within
/// `f32` (dunes are instanced over one template geometry scaled by
/// `duneW / duneW_template`).
#[cfg(feature = "gpu")]
#[test]
fn desert_batches_match_group_world_vertices() {
    use civ_renderer::gpu::{desert_batches, scene_batches};
    fn apply(m: &[f64; 16], p: &[f32]) -> [f64; 3] {
        let (x, y, z) = (f64::from(p[0]), f64::from(p[1]), f64::from(p[2]));
        [
            m[0] * x + m[4] * y + m[8] * z + m[12],
            m[1] * x + m[5] * y + m[9] * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14],
        ]
    }
    let placed = place_desert(12345, &grid(16, 12));
    let batches = desert_batches(&placed, None);
    assert!(!batches.is_empty());
    for kind in [DesertKind::Dune, DesertKind::Oasis] {
        let label = if kind == DesertKind::Dune {
            "dune"
        } else {
            "oasis"
        };
        let inst = placed.visible_instances(kind, None);
        let kb: Vec<_> = batches
            .iter()
            .filter(|b| b.label.starts_with(&format!("{label}#")))
            .collect();
        assert!(!kb.is_empty(), "{label} batches");
        for (o, _) in &inst {
            let web = scene_batches(&o.group, label);
            assert_eq!(web.len(), kb.len(), "{label}: one batch per mesh");
        }
        for (bi, b) in kb.iter().enumerate() {
            assert_eq!(b.matrices.len(), inst.len());
            for ((o, _), m) in inst.iter().zip(&b.matrices) {
                let web = &scene_batches(&o.group, label)[bi];
                let wm = web.matrices[0].map(f64::from);
                let m = m.map(f64::from);
                assert_eq!(web.positions.len(), b.positions.len());
                for (p, q) in b.positions.chunks(3).zip(web.positions.chunks(3)) {
                    let a = apply(&m, p);
                    let w = apply(&wm, q);
                    for k in 0..3 {
                        assert!((a[k] - w[k]).abs() < 1e-4, "{} {a:?} vs {w:?}", b.label);
                    }
                }
            }
        }
    }
}
