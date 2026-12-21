//! R-CLAUDE-R3D-BITWA-A-20261221: player move glide on the strategic map vs
//! the web render loop (`gra/src/main.ts` pin `07d2fbd72`, `:31001`,
//! `:44060`, `:44073-44224`).
//!
//! Expected vectors were produced by running the web loop body verbatim in
//! Node (JS doubles = f64), so they are compared bit for bit.

use civ_renderer::map_units::move_anim::{
    frame_dt, MoveAnimStep, MoveAnimation, TokenPositionSink, ANIM_SEG_DUR, MAX_FRAME_DT,
};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;

fn pts() -> Vec<(f64, f64, f64)> {
    vec![
        (0.0, 0.5, 0.0),
        (1.5, 0.7, 0.866_025_403_784_438_6),
        (3.0, 0.4, 1.732_050_807_568_877_2),
    ]
}

#[test]
fn constants_match_web() {
    assert_eq!(ANIM_SEG_DUR, 0.14);
    assert_eq!(MAX_FRAME_DT, 0.1);
    assert_eq!(frame_dt(1.0, 1.016), 1.016_f64 - 1.0);
    assert_eq!(frame_dt(1.0, 2.0), 0.1);
}

#[test]
fn glide_matches_web_vectors() {
    let mut a = MoveAnimation::new("u1", vec!["u1".into()], pts());
    let frames = [0.016, 0.05, 0.1, 0.07, 0.033, 0.2, 0.1];
    #[allow(clippy::type_complexity)]
    let want: [(usize, f64, f64, f64, f64); 5] = [
        (
            0,
            0.114_285_714_285_714_28,
            0.171_428_571_428_571_43,
            0.522_857_142_857_142_8,
            0.098_974_331_861_078_7,
        ),
        (
            0,
            0.471_428_571_428_571_4,
            0.707_142_857_142_857_1,
            0.594_285_714_285_714_3,
            0.408_269_118_926_949_6,
        ),
        (
            1,
            0.185_714_285_714_285_72,
            1.778_571_428_571_428_5,
            0.644_285_714_285_714_2,
            1.026_858_693_058_691_6,
        ),
        (
            1,
            0.685_714_285_714_285_7,
            2.528_571_428_571_428_5,
            0.494_285_714_285_714_3,
            1.459_871_394_950_910_8,
        ),
        (
            1,
            0.921_428_571_428_571_5,
            2.882_142_857_142_857,
            0.423_571_428_571_428_6,
            1.664_005_954_414_385_7,
        ),
    ];
    for (i, w) in want.iter().enumerate() {
        let step = a.advance(frame_dt(0.0, frames[i]));
        assert_eq!(step, MoveAnimStep::Moving((w.2, w.3, w.4)), "frame {i}");
        assert_eq!((a.seg(), a.t()), (w.0, w.1), "frame {i}");
    }
    assert_eq!(a.advance(frame_dt(0.0, frames[5])), MoveAnimStep::Finished);
    assert_eq!((a.seg(), a.t()), (1, 1.635_714_285_714_285_7));
}

#[derive(Default)]
struct Rec(Vec<(String, f64, f64, f64)>);
impl TokenPositionSink for Rec {
    fn set_token_world_position(&mut self, id: &str, x: f64, y: f64, z: f64) {
        self.0.push((id.to_owned(), x, y, z));
    }
}

#[test]
fn whole_stack_moves_with_unit_once_each() {
    let mut a = MoveAnimation::new("b", vec!["a".into(), "b".into(), "c".into()], pts());
    let mut rec = Rec::default();
    assert!(!a.advance_and_apply(&mut rec, 0.07));
    let p = a.position();
    let ids: Vec<&str> = rec.0.iter().map(|r| r.0.as_str()).collect();
    assert_eq!(ids, ["b", "a", "c"]);
    assert!(rec.0.iter().all(|r| (r.1, r.2, r.3) == p));
    rec.0.clear();
    // 0.07 + 0.1 + 0.1 = 0.27 s < 2 * 0.14 s: still moving.
    assert!(!a.advance_and_apply(&mut rec, 0.1));
    assert!(!a.advance_and_apply(&mut rec, 0.1));
    rec.0.clear();
    assert!(a.advance_and_apply(&mut rec, 0.1));
    assert!(rec.0.is_empty(), "no positions set on the finishing frame");
}

#[test]
fn single_hex_move_ends_after_one_segment() {
    let mut a = MoveAnimation::new("u", vec![], pts()[..2].to_vec());
    assert!(matches!(a.advance(0.1), MoveAnimStep::Moving(_)));
    assert_eq!(a.advance(0.04), MoveAnimStep::Finished);
}

#[test]
fn waypoints_are_token_placements() {
    let h = |q| HexCoord::new(q, 0);
    let r = MapUnitRenderer::new((0..3).map(|q| (h(q), Terrain::Rownina)));
    let a = MoveAnimation::from_path(&r, "u", vec!["u".into()], h(0), &[h(1), h(2)]);
    let want: Vec<_> = (0..3).map(|q| r.token_placement(h(q))).collect();
    assert_eq!(a.points(), want.as_slice());
    assert_eq!(a.position(), want[0]);
}
