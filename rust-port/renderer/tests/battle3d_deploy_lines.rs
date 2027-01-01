//! The outlines of the deploy previews as draw batches
//! (R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101): `battle_line_batches` turns
//! the `THREE.Line`s of the `deployGhosts` group (`_appendDeployCellOutline`,
//! `battleScene.ts` @ `07d2fbd72`) into segment lists with the colour, opacity
//! and draw order of the web. Their corners are checked against web vectors in
//! `battle3d_field.rs`; the picture in the `battle_deploy*` scenes of
//! `web_compare`. No GPU is needed here.
#![cfg(feature = "gpu")]

use civ_renderer::battle::field::{FieldScene, TerrainGrid};
use civ_renderer::gpu::draw::{BatchTopology, MeshBatch};
use civ_renderer::gpu::{battle_batches, battle_line_batches};

const COLS: i32 = 8;

fn flat_grid() -> TerrainGrid {
    TerrainGrid::new(COLS, COLS, vec![0; 64])
}

/// The ghost layer with one outline around cells (2, 3)-(3, 3).
fn outline(dashed: bool) -> FieldScene {
    let mut fs = FieldScene::new();
    fs.init_deploy_ghost_layer();
    fs.append_deploy_cell_outline(&flat_grid(), 2, 3, 3, 3, 0x00ff_d700, 0.75, dashed);
    fs
}

/// The segments of a batch as point pairs.
fn segments(b: &MeshBatch) -> Vec<([f64; 3], [f64; 3])> {
    let at = |i: u32| {
        let i = usize::try_from(i).expect("index") * 3;
        std::array::from_fn(|k| f64::from(b.positions[i + k]))
    };
    b.indices
        .as_chunks::<2>()
        .0
        .iter()
        .map(|p| (at(p[0]), at(p[1])))
        .collect()
}

fn length((a, b): &([f64; 3], [f64; 3])) -> f64 {
    (0..3).map(|k| (b[k] - a[k]).powi(2)).sum::<f64>().sqrt()
}

#[test]
fn a_solid_outline_is_four_segments_on_the_cell_edges() {
    let fs = outline(false);
    let batches = battle_line_batches(&fs);
    assert_eq!(batches.len(), 1);
    let b = &batches[0];
    assert_eq!(b.topology, BatchTopology::Lines);
    // x 1.5 .. 3.5, z 2.5 .. 3.5, lifted 0.08 over the flat ground.
    let y = f64::from(0.08f32);
    let (a, c, d, e) = ([1.5, y, 2.5], [3.5, y, 2.5], [3.5, y, 3.5], [1.5, y, 3.5]);
    assert_eq!(segments(b), vec![(a, c), (c, d), (d, e), (e, a)]);
    // `group.renderOrder = 500` of `deployGhosts`, sorted at the box centre.
    assert_eq!((b.group_order, b.render_order), (500, 0));
    assert_eq!(b.sort_point, Some([2.5, y, 3.0]));
    // `LineBasicMaterial({ color, transparent: true, opacity })`.
    assert!(b.material.shading.is_unlit());
    assert!(b.material.transparent && b.material.depth_write && b.material.depth_test);
    assert!((b.material.opacity - 0.75).abs() < 1e-6);
    // sRGB 0xffd700 in linear space.
    let linear = ((f32::from(0xd7u8) / 255.0 + 0.055) / 1.055).powf(2.4);
    assert!((b.colors[0][0] - 1.0).abs() < 1e-6);
    assert!((b.colors[0][1] - linear).abs() < 1e-4);
    assert!(b.colors[0][2].abs() < 1e-6);
}

#[test]
fn a_dashed_outline_keeps_only_the_dashes_of_three() {
    let fs = outline(true);
    let batches = battle_line_batches(&fs);
    assert_eq!(batches.len(), 1);
    let cut = segments(&batches[0]);
    // dashSize 0.22, gapSize 0.14 along the whole outline (length 6): of the
    // 17 periods the last, 5.76 .. 6, still holds a full dash. Dashes that
    // turn a corner are two segments.
    let (dash, period) = (0.22, 0.36);
    let total: f64 = cut.iter().map(length).sum();
    assert!((total - 17.0 * dash).abs() < 1e-5, "{total}");
    // Distance along the outline of a point on it.
    let along = |p: [f64; 3], edge: usize| match edge {
        0 => p[0] - 1.5,
        1 => 2.0 + (p[2] - 2.5),
        2 => 3.0 + (3.5 - p[0]),
        _ => 5.0 + (3.5 - p[2]),
    };
    for s in &cut {
        let middle: [f64; 3] = std::array::from_fn(|k| (s.0[k] + s.1[k]) / 2.0);
        let edge = if (middle[2] - 2.5).abs() < 1e-6 {
            0
        } else if (middle[0] - 3.5).abs() < 1e-6 {
            1
        } else if (middle[2] - 3.5).abs() < 1e-6 {
            2
        } else {
            3
        };
        let d = along(middle, edge);
        assert!(d % period <= dash, "a segment in a gap at {d}");
    }
}

#[test]
fn only_the_shown_ghost_lines_are_drawn_and_the_battle_draws_them() {
    let mut fs = outline(false);
    let lines = battle_batches(&fs)
        .into_iter()
        .filter(|b| b.topology == BatchTopology::Lines)
        .count();
    assert_eq!(lines, 1);
    let ghost = fs.deploy_ghost_group.expect("ghost layer");
    fs.scene.nodes[ghost].visible = false;
    assert!(battle_line_batches(&fs).is_empty());
    fs.scene.nodes[ghost].visible = true;
    civ_renderer::battle::units::clear_deploy_ghosts(&mut fs);
    assert!(
        battle_line_batches(&fs).is_empty(),
        "a cleared outline stays in `lines` but is not attached"
    );
}
