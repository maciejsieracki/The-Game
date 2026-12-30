//! `kamien-lucznicy-opus5.ts` (`a3e12ef35`): Łucznik egipski and Łucznik
//! sumeryjski in the G3 style ([`super::ksztalty_g3`]).

// Literal values of the web source, some of them close to a `std` constant.
#![allow(clippy::approx_constant)]

use std::f64::consts::PI;

use super::ksztalty_g3::{
    arm, elbow_ik, ell_n, face, fist, leg, lo, loft, on_torso, plate, rbox, rbox_n, row,
    shaved_dome, sweep, torso, torus, tuft, FaceSpec, G3Model, LoftOpts, LoftRow, Sweep, Tint,
    Torso, P3,
};
use super::three::{add_s, fixed, js_atan2, js_pow, v, v3};
use crate::geom::Vec3;
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{NodeId, UnitModel};

// Egypt
const KL_SKIN_EG: u32 = 0xb8713b;
const KL_SKIN_EG_DK: u32 = 0x8e5128;
// Sumer
const KL_SKIN_SU: u32 = 0xdca36c;
const KL_SKIN_SU_DK: u32 = 0xb67f4e;
const KL_STUBBLE: u32 = 0xd59e69;
const KL_LINEN: u32 = 0xf1e9d4;
const KL_LINEN_DK: u32 = 0xcabd9c;
const KL_FLEECE: u32 = 0xe9dfc2;
const KL_FLEECE_DK: u32 = 0xbfa676;
const KL_FLEECE_BASE: u32 = 0xa38a5c;
const KL_WOOL_DYED: u32 = 0x964a2c;
const KL_WOOL_DYED_D: u32 = 0x6f321d;
const KL_WOOD_BOW: u32 = 0x94662f;
const KL_WOOD_DK: u32 = 0x5e3f1f;
const KL_WOOD_SHAFT: u32 = 0xc09a62;
const KL_LEATHER: u32 = 0x7d5327;
const KL_LEATHER_DK: u32 = 0x4a2f17;
const KL_STITCH: u32 = 0xdcc595;
const KL_STRING: u32 = 0xf0e8d2;
const KL_SINEW: u32 = 0xd8c795;
const KL_FLINT: u32 = 0x767e87;
const KL_FLINT_LT: u32 = 0xaab3bc;
const KL_BONE: u32 = 0xe8ddbc;
const KL_HAIR: u32 = 0x241610;
const KL_HAIR_LT: u32 = 0x3b261a;
const KL_KOHL: u32 = 0x150f0b;
const KL_FEATHER: u32 = 0xf4efe1;
const KL_FEATHER_DK: u32 = 0x6e5c46;
const KL_BEAD_RED: u32 = 0xb4432a;
const KL_BEAD_TEAL: u32 = 0x2c968b;
const KL_SHELL: u32 = 0xf3ecdc;
const KL_LAPIS: u32 = 0x2b52a3;

// silhouette
const HEAD_Y: f64 = 1.72;
/// The left shoulder towards the target.
const TORSO_YAW: f64 = -0.32;
/// The face behind the arrow.
const HEAD_YAW: f64 = 0.5;
const NOCK: P3 = [-0.1, 1.25, 0.37];
const GRIP: P3 = [0.69, 1.16, 0.55];

fn aim_dir() -> Vec3 {
    v(0.9, 0.0, 0.436).normalize()
}

const TORSO_EG: Torso = [
    [0.8, 0.245, 0.155],
    [0.94, 0.248, 0.158],
    [1.1, 0.282, 0.172],
    [1.25, 0.312, 0.178],
    [1.34, 0.3, 0.168],
    [1.385, 0.25, 0.14],
];
const TORSO_SU: Torso = [
    [0.8, 0.275, 0.175],
    [0.94, 0.28, 0.182],
    [1.1, 0.305, 0.19],
    [1.25, 0.33, 0.19],
    [1.34, 0.318, 0.178],
    [1.385, 0.265, 0.148],
];

/// Face and head block; returns the head group.
fn head(m: &mut G3Model, skin: u32) -> NodeId {
    let body = m.body;
    let g = m.group(body, [0.0, HEAD_Y, 0.015], HEAD_YAW, -0.02, 0.0);
    m.add(g, rbox_n(0.62, 0.56, 0.56, 0.18, 7), skin, [0.0; 3]);
    g
}

/// The forearm frames and upper arm joints of the draw.
struct Draw {
    left: (NodeId, f64),
    right: (NodeId, f64),
    up_l: (Vec3, Vec3),
    up_r: (Vec3, Vec3),
}

/// Arms at full draw: the left fist on the grip, the right one on the nock.
fn draw_arms(m: &mut G3Model, skin: u32, skin_dk: u32) -> Draw {
    let body = m.body;
    let (c, s) = (js_cos(TORSO_YAW), js_sin(TORSO_YAW));
    let sl = v(0.39 * c, 1.29, -0.39 * s);
    let sr = v(-0.39 * c, 1.29, 0.39 * s);
    // left: the wrist just behind the grip, the fist upright around the limb
    let g = v3(GRIP);
    let mut dir_l = g.minus(sl);
    dir_l.y = 0.0;
    let dir_l = dir_l.normalize();
    let hl = add_s(g, dir_l, -0.075);
    let el = elbow_ik(sl, hl, [0.6, -0.8, 0.1], 0.3, 0.29);
    let left = arm(m, body, sl, el, hl, skin);
    let fl = m.group(body, [g.x, g.y, g.z], js_atan2(dir_l.x, dir_l.z), 0.0, 0.0);
    fist(m, fl, skin, skin_dk, -1.0);
    // right: the fist before the chest, the elbow out and up
    let n = v3(NOCK);
    let hand_r = n.plus(v(-0.01, -0.035, -0.005));
    let hr = hand_r.plus(v(-0.07, 0.0, -0.035));
    let er = elbow_ik(sr, hr, [-1.0, 0.45, -0.25], 0.3, 0.27);
    let right = arm(m, body, sr, er, hr, skin);
    let mut dir_r = hand_r.minus(er);
    dir_r.y = 0.0;
    let dir_r = dir_r.normalize();
    let fr = m.group(
        body,
        [hand_r.x, hand_r.y, hand_r.z],
        js_atan2(dir_r.x, dir_r.z),
        0.0,
        0.0,
    );
    fist(m, fr, skin, skin_dk, 1.0);
    Draw {
        left,
        right,
        up_l: (sl, el),
        up_r: (sr, er),
    }
}

/// A bead or thong ring around a limb segment.
#[allow(clippy::too_many_arguments)]
fn band(m: &mut G3Model, a: Vec3, b: Vec3, at: f64, tint: impl Into<Tint>, big_r: f64, r: f64) {
    let dir = b.minus(a).normalize();
    let body = m.body;
    let mesh = m.add(body, torus(big_r, r, 4, 14), tint, [0.0; 3]);
    let n = m.model.node(mesh);
    n.position = a.lerp(b, at);
    n.quat_from_unit_vectors(v(0.0, 0.0, 1.0), dir);
}

/// The archer's wrist guard on the left forearm.
fn bracer(m: &mut G3Model, fore: (NodeId, f64)) {
    let (fore, len) = fore;
    let a = fixed(len * 0.22, 3);
    let b = fixed(len * 0.86, 3);
    let o = lo(24, 2.8);
    m.add(
        fore,
        loft(
            &[
                row(a, 0.096, 0.096),
                row((a + b) / 2.0, 0.103, 0.103),
                row(b, 0.095, 0.095),
            ],
            o,
        ),
        KL_LEATHER,
        [0.0; 3],
    );
    for y in [a + 0.012, b - 0.012] {
        m.add(
            fore,
            loft(
                &[row(y - 0.012, 0.106, 0.106), row(y + 0.012, 0.106, 0.106)],
                o,
            ),
            KL_LEATHER_DK,
            [0.0; 3],
        );
    }
    for i in 0..3 {
        let y = a + 0.035 + f64::from(i) * (b - a - 0.07) / 2.0;
        for s in [-1.0, 1.0] {
            m.add_r(
                fore,
                rbox_n(0.085, 0.012, 0.012, 0.005, 2),
                KL_STITCH,
                [0.0, y, 0.101],
                [0.0, 0.0, s * 0.5],
            );
        }
    }
}

/// The bow: limbs along `[height, throw towards the target]`, grip, nocks,
/// string.
fn bow(m: &mut G3Model, profile: &[[f64; 2]], w_max: f64) {
    let g = v3(GRIP);
    let aim = aim_dir();
    let at = |p: [f64; 2]| -> P3 {
        [
            fixed(g.x + aim.x * p[1], 3),
            fixed(g.y + p[0], 3),
            fixed(g.z + aim.z * p[1], 3),
        ]
    };
    let pts: Vec<P3> = profile.iter().map(|&p| at(p)).collect();
    let side = [-aim.z, 0.0, aim.x];
    let body = m.body;
    m.add(
        body,
        sweep(
            &pts,
            &Sweep::w(w_max * 0.82)
                .t(w_max)
                .seg(32)
                .rad(7)
                .nrm(side)
                .taper(&[0.5, 0.72, 0.92, 1.0, 1.0, 1.0, 0.92, 0.72, 0.5]),
        ),
        KL_WOOD_BOW,
        [0.0; 3],
    );
    // a lighter grain line on the back
    let grain: Vec<P3> = profile
        .iter()
        .map(|p| at([p[0] * 0.94, p[1] + w_max * 0.72]))
        .collect();
    m.add(
        body,
        sweep(
            &grain,
            &Sweep::w(w_max * 0.3)
                .t(w_max * 0.3)
                .seg(24)
                .rad(4)
                .nrm(side)
                .taper(&[0.3, 1.0, 1.0, 1.0, 0.3]),
        ),
        0xb98a4c,
        [0.0; 3],
    );
    // the grip: leather wrap with coils
    for i in 0..7u32 {
        let y = -0.165 + f64::from(i) * 0.055;
        if y.abs() < 0.1 {
            continue;
        }
        let tint = if i % 2 != 0 {
            KL_LEATHER
        } else {
            KL_LEATHER_DK
        };
        m.add_r(
            body,
            torus(w_max * 1.02, 0.014, 5, 14),
            tint,
            [g.x + aim.x * 0.004, g.y + y, g.z + aim.z * 0.004],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    let tips = [pts[0], pts[pts.len() - 1]];
    for (i, t) in tips.iter().enumerate() {
        let sgn = if i == 0 { -1.0 } else { 1.0 };
        m.add(body, ell_n(0.028, 0.045, 0.028, 8, 6), KL_BONE, *t);
        for k in [0.05, 0.078] {
            m.add_r(
                body,
                torus(w_max * 0.62, 0.009, 4, 10),
                KL_SINEW,
                [
                    t[0] + aim.x * k * 0.9,
                    t[1] - sgn * k,
                    t[2] + aim.z * k * 0.9,
                ],
                [PI / 2.0, 0.0, 0.0],
            );
        }
        m.rod(body, v3(*t), v3(NOCK), 0.0085, 0.0085, KL_STRING, 5);
    }
}

/// Three vanes of the owner colour on a shaft from `at` along `dir`.
fn fletching(m: &mut G3Model, parent: NodeId, at: Vec3, dir: Vec3, len: f64) {
    for k in 0..3u32 {
        let vane = plate(
            &[
                (0.0, 0.0),
                (0.052, 0.022),
                (0.052, len * 0.7),
                (0.012, len),
                (0.0, len),
            ],
            0.008,
            0.002,
        );
        m.aim(
            parent,
            vane,
            Tint::Owner,
            at,
            dir,
            (f64::from(k) / 3.0) * PI * 2.0,
        );
    }
}

/// The arrowhead.
#[derive(Clone, Copy, PartialEq)]
enum Head {
    Transverse,
    Leaf,
}

/// The arrow on the string.
fn nocked_arrow(m: &mut G3Model, kind: Head) {
    let n = v3(NOCK);
    let aim = aim_dir();
    let side = v(-aim.z, 0.0, aim.x);
    let rest = add_s(v3(GRIP).plus(v(0.0, 0.115, 0.0)), side, 0.06);
    let dir = rest.minus(n).normalize();
    let end = add_s(rest, dir, 0.2);
    let body = m.body;
    m.rod(body, n, end, 0.016, 0.016, KL_WOOD_SHAFT, 6);
    m.aim(
        body,
        ell_n(0.022, 0.028, 0.022, 8, 6),
        KL_WOOD_DK,
        n,
        dir,
        0.0,
    );
    for k in [-0.035, -0.012] {
        m.aim(
            body,
            rbox_n(0.042, 0.016, 0.042, 0.008, 2),
            KL_SINEW,
            add_s(end, dir, k),
            dir,
            0.0,
        );
    }
    let blade = if kind == Head::Transverse {
        plate(
            &[(-0.022, 0.0), (0.022, 0.0), (0.066, 0.085), (-0.066, 0.085)],
            0.018,
            0.004,
        )
    } else {
        plate(
            &[
                (-0.018, 0.0),
                (0.018, 0.0),
                (0.052, 0.06),
                (0.0, 0.17),
                (-0.052, 0.06),
            ],
            0.018,
            0.005,
        )
    };
    m.aim(body, blade, KL_FLINT, end, dir, PI / 2.0);
    if kind == Head::Transverse {
        m.aim(
            body,
            plate(
                &[(-0.068, 0.0), (0.068, 0.0), (0.068, 0.018), (-0.068, 0.018)],
                0.01,
                0.002,
            ),
            KL_FLINT_LT,
            add_s(end, dir, 0.082),
            dir,
            PI / 2.0,
        );
    }
    fletching(m, body, add_s(n, dir, 0.07), dir, 0.15);
}

/// A quiver on the back (torso frame) and its strap over chest and back.
#[allow(clippy::too_many_lines)]
fn quiver(m: &mut G3Model, up: NodeId, t: &Torso, top: [f64; 2]) {
    let dz = t[3][2] + 0.132;
    let b = v(0.16, 0.9, -dz + 0.01);
    let tt = v(top[0], top[1], -dz - 0.02);
    let dir = tt.minus(b).normalize();
    m.rod(up, b, tt, 0.082, 0.104, KL_LEATHER, 14);
    m.aim(
        up,
        ell_n(0.084, 0.05, 0.084, 12, 8),
        KL_LEATHER_DK,
        b,
        dir,
        0.0,
    );
    let along = |k: f64| b.lerp(tt, k);
    let hoop = LoftOpts {
        t: 0.016,
        ..lo(20, 2.0)
    };
    for (k, r, tint) in [
        (0.06, 0.09, Tint::Matte(KL_LEATHER_DK)),
        (0.42, 0.096, Tint::Owner),
        (0.54, 0.099, Tint::Owner),
        (0.98, 0.106, Tint::Matte(KL_LEATHER_DK)),
    ] {
        m.aim(
            up,
            loft(&[row(-0.025, r, r), row(0.025, r, r)], hoop),
            tint,
            along(k),
            dir,
            0.0,
        );
    }
    let thin = LoftOpts {
        t: 0.012,
        ..lo(20, 2.0)
    };
    m.aim(
        up,
        loft(&[row(-0.007, 0.1, 0.1), row(0.007, 0.1, 0.1)], thin),
        KL_STITCH,
        along(0.48),
        dir,
        0.0,
    );
    // seam and fringe
    for i in 0..6u32 {
        let k = f64::from(i);
        let p = along(0.12 + k * 0.05);
        m.aim(
            up,
            rbox_n(0.05, 0.01, 0.012, 0.004, 2),
            KL_STITCH,
            p.plus(v(0.0, 0.0, -(0.084 + k * 0.001) - 0.004)),
            dir,
            if i % 2 != 0 { 0.4 } else { -0.4 },
        );
    }
    for i in 0..5u32 {
        let k = f64::from(i);
        let p = along(0.42).plus(v(-0.06 + k * 0.03, -0.02, -0.092));
        let tint = if i % 2 != 0 {
            KL_LEATHER
        } else {
            KL_LEATHER_DK
        };
        m.rod(
            up,
            p,
            p.plus(v(
                0.004 * (k - 2.0),
                -0.13 - f64::from(i % 2) * 0.03,
                -0.012,
            )),
            0.011,
            0.006,
            tint,
            5,
        );
    }
    for (ox, oz, l) in [
        (-0.05, 0.0, 0.25),
        (0.0, -0.045, 0.29),
        (0.05, 0.0, 0.23),
        (-0.012, 0.04, 0.27),
        (0.025, -0.02, 0.21),
    ] {
        let base = tt.plus(v(ox * 0.85, ox * 0.52, oz));
        let tip = add_s(base, dir, l);
        m.rod(
            up,
            add_s(base, dir, -0.08),
            tip,
            0.014,
            0.014,
            KL_WOOD_SHAFT,
            5,
        );
        fletching(m, up, add_s(base, dir, l - 0.14), dir, 0.13);
        m.aim(up, ell_n(0.018, 0.022, 0.018, 6, 5), KL_BONE, tip, dir, 0.0);
    }
    // the strap: right shoulder → left hip (front and back)
    for side in [1.0, -1.0] {
        let mut pts: Vec<P3> = vec![[-0.205, 1.402, side * 0.075]];
        for i in 0..=6 {
            let k = f64::from(i) / 6.0;
            pts.push(on_torso(
                t,
                -0.19 + 0.4 * k,
                1.355 - 0.385 * k,
                side,
                0.034 - 0.012 * k,
            ));
        }
        m.add(
            up,
            sweep(
                &pts,
                &Sweep::w(0.03).t(0.012).seg(20).rad(6).c([0.0, 1.15, 0.0]),
            ),
            KL_LEATHER_DK,
            [0.0; 3],
        );
        let toggle = on_torso(t, -0.04, 1.215, side, 0.05);
        m.add_r(
            up,
            rbox_n(0.075, 0.032, 0.026, 0.012, 3),
            KL_BONE,
            toggle,
            [0.0, 0.0, -0.77 * side],
        );
    }
}

type Legs = [(P3, P3, P3, f64); 2];

/// `buildEgyptianArcherOpus5`.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_egyptian_archer_opus5(owner: u32) -> UnitModel {
    let mut model = G3Model::new(owner);
    let m = &mut model;
    let (skin, skin_dk) = (KL_SKIN_EG, KL_SKIN_EG_DK);
    let body = m.body;

    // legs (left forward), bare feet, anklets
    let legs: Legs = [
        (
            [0.14, 0.86, 0.0],
            [0.165, 0.5, 0.12],
            [0.185, 0.13, 0.15],
            0.3,
        ),
        (
            [-0.14, 0.86, 0.0],
            [-0.175, 0.5, -0.075],
            [-0.215, 0.13, -0.19],
            -0.42,
        ),
    ];
    for (h, k, a, yaw) in legs {
        leg(m, body, h, k, a, yaw, skin, skin_dk, true);
        band(m, v3(a), v3(k), 0.2, KL_BEAD_RED, 0.09, 0.019);
        band(m, v3(a), v3(k), 0.3, KL_BEAD_TEAL, 0.097, 0.013);
    }

    let up = m.group(body, [0.0; 3], TORSO_YAW, 0.0, 0.0);
    torso(m, up, &TORSO_EG, skin, skin_dk, 32, true);

    // the pleated linen kilt, fold and apron in the owner colour
    m.add(
        up,
        rbox(0.46, 0.17, 0.28, 0.07),
        KL_LINEN_DK,
        [0.0, 0.85, 0.0],
    );
    let pleat = LoftOpts {
        fold: 18.0,
        amp: 0.022,
        ..lo(54, 3.0)
    };
    m.add(
        up,
        loft(
            &[
                row(0.55, 0.352, 0.27),
                row(0.68, 0.325, 0.248),
                row(0.82, 0.295, 0.218),
                row(0.95, 0.262, 0.174),
            ],
            pleat,
        ),
        KL_LINEN,
        [0.0; 3],
    );
    m.add(
        up,
        loft(
            &[row(0.545, 0.362, 0.28), row(0.585, 0.356, 0.274)],
            LoftOpts { t: 0.016, ..pleat },
        ),
        KL_LINEN_DK,
        [0.0; 3],
    );
    let flap = m.group(up, [0.0, 0.93, 0.19], 0.0, -0.245, 0.0);
    m.add(
        flap,
        plate(
            &[(-0.14, 0.0), (0.07, 0.0), (0.19, -0.36), (-0.02, -0.39)],
            0.022,
            0.005,
        ),
        KL_LINEN,
        [-0.02, 0.0, 0.004],
    );
    m.add(
        flap,
        sweep(
            &[
                [0.05, 0.0, 0.022],
                [0.11, -0.18, 0.022],
                [0.165, -0.355, 0.022],
            ],
            &Sweep::w(0.013).t(0.008).rad(5).nrm([0.0, 0.0, 1.0]),
        ),
        KL_LINEN_DK,
        [0.0; 3],
    );
    m.add(
        flap,
        plate(
            &[(-0.085, 0.0), (0.085, 0.0), (0.12, -0.35), (-0.12, -0.35)],
            0.026,
            0.006,
        ),
        Tint::Owner,
        [0.0, -0.02, 0.028],
    );
    for y in [-0.25, -0.31] {
        m.add(
            flap,
            rbox_n(0.226, 0.018, 0.012, 0.005, 2),
            KL_LINEN,
            [0.0, y, 0.05],
        );
    }
    for i in 0..7u32 {
        let tint = if i % 2 != 0 { KL_BEAD_TEAL } else { KL_LINEN };
        m.add(
            flap,
            rbox_n(0.018, 0.05, 0.014, 0.006, 2),
            tint,
            [-0.108 + f64::from(i) * 0.036, -0.39, 0.028],
        );
    }
    // the belt in the owner colour, knot, ends
    let o32 = lo(32, 3.0);
    m.add(
        up,
        loft(
            &[
                row(0.9, 0.292, 0.205),
                row(0.945, 0.296, 0.208),
                row(0.99, 0.278, 0.19),
            ],
            o32,
        ),
        Tint::Owner,
        [0.0; 3],
    );
    m.add(
        up,
        loft(
            &[row(0.937, 0.303, 0.215), row(0.953, 0.303, 0.215)],
            LoftOpts { t: 0.012, ..o32 },
        ),
        Tint::OwnerDk,
        [0.0; 3],
    );
    m.add(
        up,
        rbox(0.095, 0.075, 0.045, 0.02),
        KL_BONE,
        [0.0, 0.945, 0.225],
    );
    m.add(
        up,
        rbox_n(0.05, 0.035, 0.02, 0.008, 2),
        KL_BEAD_TEAL,
        [0.0, 0.945, 0.252],
    );
    for s in [-1.0, 1.0] {
        m.add(
            up,
            sweep(
                &[
                    [s * 0.02, 0.94, -0.215],
                    [s * 0.07, 0.82, -0.255],
                    [s * 0.1, 0.66, -0.29],
                ],
                &Sweep::w(0.032)
                    .t(0.012)
                    .rad(6)
                    .nrm([0.0, 0.0, -1.0])
                    .taper(&[0.8, 1.0, 1.2]),
            ),
            Tint::Owner,
            [0.0; 3],
        );
    }
    m.add(
        up,
        ell_n(0.05, 0.045, 0.035, 8, 6),
        Tint::OwnerDk,
        [0.0, 0.945, -0.212],
    );

    // flint knife (left hip) and a throwing stick in the belt (back)
    let knife = m.group(up, [0.27, 0.9, 0.195], 0.35, -0.2, 0.2);
    m.add(
        knife,
        rbox(0.075, 0.2, 0.038, 0.017),
        KL_LEATHER_DK,
        [0.0, -0.08, 0.0],
    );
    for y in [-0.02, -0.12] {
        m.add(
            knife,
            rbox_n(0.088, 0.022, 0.048, 0.009, 2),
            KL_LEATHER,
            [0.0, y, 0.0],
        );
    }
    m.add(
        knife,
        ell_n(0.022, 0.028, 0.022, 8, 6),
        KL_STITCH,
        [0.0, -0.185, 0.0],
    );
    m.add(
        knife,
        rbox(0.046, 0.11, 0.04, 0.018),
        KL_BONE,
        [0.0, 0.075, 0.0],
    );
    m.add(
        knife,
        rbox_n(0.064, 0.026, 0.05, 0.01, 2),
        KL_FLINT,
        [0.0, 0.022, 0.0],
    );
    for y in [0.06, 0.092] {
        m.add(
            knife,
            rbox_n(0.052, 0.012, 0.046, 0.005, 2),
            KL_LEATHER,
            [0.0, y, 0.0],
        );
    }
    m.add(
        up,
        sweep(
            &[
                [-0.27, 0.78, -0.215],
                [-0.16, 0.91, -0.245],
                [-0.1, 1.02, -0.23],
                [-0.14, 1.09, -0.212],
            ],
            &Sweep::w(0.03)
                .t(0.018)
                .seg(14)
                .rad(7)
                .nrm([0.0, 0.0, -1.0])
                .taper(&[0.6, 1.0, 1.15, 0.85]),
        ),
        KL_WOOD_BOW,
        [0.0; 3],
    );

    // the bead collar (2 rows around the neck)
    for (rowi, n, rad) in [(0u32, 26u32, 0.024), (1, 30, 0.027)] {
        for i in 0..n {
            let th = ((f64::from(i) + f64::from(rowi) * 0.5) / f64::from(n)) * PI * 2.0;
            let front = js_cos(th);
            let outer = rowi != 0;
            let x = js_sin(th) * if outer { 0.245 } else { 0.18 };
            let y = if outer { 1.315 } else { 1.368 }
                - front.max(0.0) * if outer { 0.055 } else { 0.03 };
            let side = if front >= 0.0 { 1.0 } else { -1.0 };
            let p = if front.abs() < 0.3 {
                [x, y + 0.035, js_cos(th) * 0.16]
            } else {
                on_torso(&TORSO_EG, x, y, side, 0.018)
            };
            let tint = if outer {
                [KL_BEAD_TEAL, KL_BEAD_TEAL, KL_SHELL][(i % 3) as usize]
            } else {
                [KL_BEAD_RED, KL_SHELL][(i % 2) as usize]
            };
            m.add(up, ell_n(rad, rad, rad * 0.75, 6, 4), tint, p);
        }
    }
    for i in -3i32..=3 {
        let p = on_torso(
            &TORSO_EG,
            f64::from(i) * 0.052,
            1.245 - f64::from(3 - i.abs()) * 0.006,
            1.0,
            0.026,
        );
        let tint = if i % 2 != 0 {
            KL_BEAD_RED
        } else {
            KL_BEAD_TEAL
        };
        m.add(up, ell_n(0.015, 0.033, 0.012, 7, 5), tint, p);
    }

    // lower and further out than the Sumerian: the locks hang lower
    quiver(m, up, &TORSO_EG, [-0.25, 1.36]);

    // head: kohl, beard tuft, black bob of locks, headband, feathers
    let h = head(m, skin);
    face(
        m,
        h,
        &FaceSpec {
            skin,
            skin_dk,
            lip: 0x9a4a30,
            iris: 0x3a1d0c,
            line: KL_KOHL,
            brow: KL_HAIR,
            eye: 1.04,
            brow_w: 0.016,
            kohl: true,
            joined: false,
            smile: 0.008,
        },
        0.28,
    );
    m.add(
        h,
        sweep(
            &[
                [0.0, -0.222, 0.238],
                [0.0, -0.285, 0.272],
                [0.0, -0.355, 0.285],
            ],
            &Sweep::w(0.06)
                .t(0.042)
                .seg(8)
                .rad(8)
                .nrm([0.0, 0.0, 1.0])
                .taper(&[0.95, 0.85, 0.25]),
        ),
        KL_HAIR,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            sweep(
                &[
                    [s * 0.013, -0.285, 0.305],
                    [s * 0.022, -0.32, 0.318],
                    [0.0, -0.352, 0.31],
                ],
                &Sweep::w(0.008).rad(5).seg(5),
            ),
            KL_HAIR_LT,
            [0.0; 3],
        );
    }
    m.add(
        h,
        rbox_n(0.645, 0.25, 0.61, 0.12, 6),
        KL_HAIR,
        [0.0, 0.2, -0.015],
    );
    m.add(
        h,
        rbox_n(0.645, 0.47, 0.25, 0.12, 4),
        KL_HAIR,
        [0.0, 0.02, -0.19],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            rbox_n(0.1, 0.42, 0.3, 0.048, 3),
            KL_HAIR,
            [s * 0.308, 0.0, -0.06],
        );
    }
    let ring = |th: f64, a: f64, b: f64| -> (f64, f64) {
        let (s, c) = (js_sin(th), js_cos(th));
        let k = js_pow(js_pow(s.abs(), 3.6) + js_pow(c.abs(), 3.6), -1.0 / 3.6);
        (s * k * a, c * k * b)
    };
    let lock = |m: &mut G3Model, pts: &[P3], w: f64, i: u32, taper: &[f64]| {
        m.add(
            h,
            sweep(
                pts,
                &Sweep::w(w)
                    .t(w * 0.62)
                    .seg(6)
                    .rad(5)
                    .c([0.0, 0.02, 0.0])
                    .taper(taper),
            ),
            if i.is_multiple_of(3) {
                KL_HAIR_LT
            } else {
                KL_HAIR
            },
            [0.0; 3],
        );
    };
    // curls on top: from the crown to the headband
    for i in 0..17u32 {
        let th = (f64::from(i) / 17.0) * PI * 2.0;
        let (x1, z1) = ring(th + 0.12, 0.18, 0.17);
        let (x2, z2) = ring(th + 0.2, 0.31, 0.29);
        lock(
            m,
            &[
                [0.0, 0.335, -0.035],
                [x1, 0.335 - f64::from(i % 2) * 0.008, z1 - 0.02],
                [x2, 0.245, z2 - 0.015],
                [x2 * 1.04, 0.19, z2 * 1.04 - 0.015],
            ],
            0.058,
            i,
            &[0.6, 1.1, 1.0, 0.6],
        );
    }
    // side and back curls down to the jaw
    for i in 0..15u32 {
        let th = PI * (0.44 + 1.12 * (f64::from(i) / 14.0));
        let (x, z) = ring(th, 0.338, 0.305);
        let low = -0.215 - f64::from(i % 2) * 0.035;
        lock(
            m,
            &[
                [x * 0.95, 0.16, z * 0.95 - 0.015],
                [x * 1.03, 0.0, z * 1.03 - 0.015],
                [x * 1.04, low + 0.07, z * 1.04 - 0.015],
                [x * 0.99, low, z * 0.99 - 0.015],
            ],
            0.047,
            i,
            &[0.8, 1.05, 1.05, 0.7],
        );
        m.add(
            h,
            ell_n(0.046, 0.042, 0.046, 7, 4),
            if i % 2 != 0 { KL_HAIR_LT } else { KL_HAIR },
            [x * 0.99, low, z * 0.99 - 0.015],
        );
    }
    // fringe
    for i in 0..8u32 {
        let x = -0.245 + f64::from(i) * 0.07;
        lock(
            m,
            &[
                [x * 0.85, 0.3, 0.2],
                [x, 0.29, 0.285],
                [x + 0.012, 0.232, 0.302],
            ],
            0.042,
            i,
            &[0.8, 1.1, 0.75],
        );
    }
    // the linen headband with the owner strip, knot and two ribbons
    let o44 = lo(44, 3.6);
    m.add(
        h,
        loft(
            &[[0.125, 0.368, 0.338, -0.022], [0.212, 0.358, 0.328, -0.022]],
            o44,
        ),
        Tint::Owner,
        [0.0; 3],
    );
    for y in [0.133, 0.204] {
        m.add(
            h,
            loft(
                &[
                    [y - 0.008, 0.373, 0.343, -0.022],
                    [y + 0.008, 0.372, 0.342, -0.022],
                ],
                LoftOpts { t: 0.012, ..o44 },
            ),
            KL_LINEN,
            [0.0; 3],
        );
    }
    for i in -2i32..=2 {
        let tint = if i % 2 != 0 {
            KL_BEAD_TEAL
        } else {
            KL_BEAD_RED
        };
        m.add(
            h,
            ell_n(0.02, 0.024, 0.012, 7, 5),
            tint,
            [f64::from(i) * 0.085, 0.168, 0.318],
        );
    }
    m.add(
        h,
        rbox(0.11, 0.085, 0.06, 0.025),
        Tint::Owner,
        [0.0, 0.165, -0.375],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            sweep(
                &[
                    [s * 0.02, 0.16, -0.38],
                    [s * 0.075, 0.05, -0.41],
                    [s * 0.09, -0.1, -0.385],
                    [s * 0.14, -0.21, -0.39],
                ],
                &Sweep::w(0.033)
                    .t(0.01)
                    .seg(12)
                    .rad(6)
                    .nrm([0.0, 0.0, -1.0])
                    .taper(&[0.7, 1.0, 1.15]),
            ),
            Tint::Owner,
            [0.0; 3],
        );
    }
    let plume_pts = [
        (0.0, 0.0),
        (0.04, 0.07),
        (0.085, 0.24),
        (0.092, 0.4),
        (0.06, 0.5),
        (0.005, 0.535),
        (-0.05, 0.48),
        (-0.058, 0.36),
        (-0.04, 0.18),
        (-0.012, 0.05),
    ];
    let tip_pts = [
        (0.093, 0.4),
        (0.062, 0.502),
        (0.006, 0.54),
        (-0.052, 0.482),
        (-0.06, 0.4),
        (-0.02, 0.44),
        (0.02, 0.415),
        (0.055, 0.45),
    ];
    for (x, y, z, rx, rz, s) in [
        (-0.13, 0.2, -0.24, -0.22, 0.24, 1.0),
        (0.08, 0.2, -0.29, -0.42, -0.14, 0.8),
    ] {
        let f = m.group(h, [x, y, z], 0.0, rx, rz);
        m.model.node(f).set_scale_scalar(s);
        m.add(f, plate(&plume_pts, 0.03, 0.009), KL_FEATHER, [0.0; 3]);
        m.add(f, plate(&tip_pts, 0.052, 0.005), KL_FEATHER_DK, [0.0; 3]);
        m.add(
            f,
            sweep(
                &[
                    [0.0, -0.02, 0.026],
                    [0.012, 0.24, 0.028],
                    [0.006, 0.44, 0.03],
                ],
                &Sweep::w(0.008).rad(5).seg(8).taper(&[1.3, 1.0, 0.4]),
            ),
            KL_SINEW,
            [0.0; 3],
        );
        for i in 0..4 {
            for d in [-1.0, 1.0] {
                m.add_r(
                    f,
                    rbox_n(0.055, 0.007, 0.006, 0.003, 2),
                    KL_LINEN_DK,
                    [d * 0.032 + 0.008, 0.11 + f64::from(i) * 0.075, 0.026],
                    [0.0, 0.0, d * 0.7],
                );
            }
        }
    }

    // arms at full draw, bracer, bracelets
    let a = draw_arms(m, skin, skin_dk);
    for (s, e) in [a.up_l, a.up_r] {
        band(m, s, e, 0.56, KL_BEAD_TEAL, 0.104, 0.019);
        band(m, s, e, 0.67, KL_SHELL, 0.103, 0.012);
    }
    bracer(m, a.left);
    for (y, tint) in [(0.6, KL_BEAD_RED), (0.73, KL_BEAD_TEAL)] {
        m.add_r(
            a.right.0,
            torus(0.095, 0.017, 4, 14),
            tint,
            [0.0, a.right.1 * y, 0.0],
            [PI / 2.0, 0.0, 0.0],
        );
    }

    bow(
        m,
        &[
            [-0.86, -0.19],
            [-0.74, -0.09],
            [-0.57, 0.04],
            [-0.37, 0.1],
            [-0.18, 0.035],
            [0.0, 0.0],
            [0.18, 0.035],
            [0.37, 0.1],
            [0.57, 0.04],
            [0.74, -0.09],
            [0.86, -0.19],
        ],
        0.044,
    );
    nocked_arrow(m, Head::Transverse);
    model.finish()
}

/// `buildSumerianArcherOpus5`.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_sumerian_archer_opus5(owner: u32) -> UnitModel {
    let mut model = G3Model::new(owner);
    let m = &mut model;
    let (skin, skin_dk) = (KL_SKIN_SU, KL_SKIN_SU_DK);
    let body = m.body;

    let legs: Legs = [
        (
            [0.14, 0.86, 0.0],
            [0.165, 0.5, 0.11],
            [0.185, 0.13, 0.14],
            0.3,
        ),
        (
            [-0.14, 0.86, 0.0],
            [-0.175, 0.5, -0.07],
            [-0.215, 0.13, -0.175],
            -0.42,
        ),
    ];
    for (h, k, a, yaw) in legs {
        leg(m, body, h, k, a, yaw, skin, skin_dk, true);
        band(m, v3(a), v3(k), 0.22, KL_LEATHER, 0.093, 0.017);
    }

    let up = m.group(body, [0.0; 3], TORSO_YAW, 0.0, 0.0);
    torso(m, up, &TORSO_SU, skin, skin_dk, 32, true);

    // the kaunakes: a base and 4 rows of fleece tufts
    m.add(
        up,
        rbox(0.5, 0.18, 0.32, 0.08),
        KL_FLEECE_BASE,
        [0.0, 0.85, 0.0],
    );
    let skirt: [[f64; 3]; 4] = [
        [0.34, 0.375, 0.305],
        [0.55, 0.352, 0.28],
        [0.76, 0.32, 0.242],
        [0.96, 0.292, 0.195],
    ];
    let rows: Vec<LoftRow> = skirt.iter().map(|r| row(r[0], r[1], r[2])).collect();
    m.add(up, loft(&rows, lo(40, 2.8)), KL_FLEECE_BASE, [0.0; 3]);
    let skirt_at = |y: f64| -> (f64, f64) {
        let mut i = 0;
        while i < skirt.len() - 2 && y > skirt[i + 1][0] {
            i += 1;
        }
        let (p, q) = (skirt[i], skirt[i + 1]);
        let k = ((y - p[0]) / (q[0] - p[0])).clamp(0.0, 1.0);
        (p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k)
    };
    let on_skirt = |th: f64, y: f64, off: f64| -> P3 {
        let (a, b) = skirt_at(y);
        let (s, c) = (js_sin(th), js_cos(th));
        let k = js_pow(js_pow(s.abs(), 2.8) + js_pow(c.abs(), 2.8), -1.0 / 2.8);
        [s * k * (a + off), y, c * k * (b + off)]
    };
    let tiers: [(f64, u32); 4] = [(0.475, 22), (0.625, 21), (0.775, 19), (0.93, 18)];
    for (t, &(y, n)) in (0u32..).zip(tiers.iter()) {
        for i in 0..n {
            let th = ((f64::from(i) + f64::from(t % 2) * 0.5) / f64::from(n)) * PI * 2.0;
            let shape = if i % 3 == 1 {
                tuft(0.18, 0.054, 0.45)
            } else {
                tuft(0.205, 0.062, 0.45)
            };
            let tint = if t % 2 != 0 { KL_FLEECE_DK } else { KL_FLEECE };
            let mesh = m.add(up, shape, tint, on_skirt(th, y, 0.012));
            let spin = i32::try_from((i * 7) % 5).unwrap_or(0) - 2;
            m.model.node(mesh).set_rotation(super::three::yxz(
                -0.2 - f64::from(i % 2) * 0.05,
                th,
                f64::from(spin) * 0.04,
            ));
        }
    }
    // the plaited belt in the owner colour, knots, fringed ends
    let o32 = lo(32, 3.0);
    m.add(
        up,
        loft(
            &[
                row(0.915, 0.33, 0.232),
                row(0.965, 0.332, 0.234),
                row(1.02, 0.302, 0.21),
            ],
            o32,
        ),
        Tint::Owner,
        [0.0; 3],
    );
    m.add(
        up,
        loft(
            &[row(0.955, 0.341, 0.243), row(0.973, 0.341, 0.243)],
            LoftOpts { t: 0.012, ..o32 },
        ),
        Tint::OwnerDk,
        [0.0; 3],
    );
    for (x, z, side) in [(-0.09, 0.245, 1.0), (0.05, -0.245, -1.0)] {
        m.add(
            up,
            rbox(0.11, 0.09, 0.055, 0.025),
            Tint::Owner,
            [x, 0.965, z],
        );
        for d in [-1.0, 1.0] {
            m.add(
                up,
                sweep(
                    &[
                        [x + d * 0.025, 0.94, z],
                        [x + d * 0.05, 0.8, z + side * 0.065],
                        [x + d * 0.075, 0.66, z + side * 0.085],
                    ],
                    &Sweep::w(0.033)
                        .t(0.013)
                        .rad(6)
                        .nrm([0.0, 0.0, side])
                        .taper(&[0.8, 1.0, 1.1]),
                ),
                Tint::Owner,
                [0.0; 3],
            );
            for i in -1i32..=1 {
                let i = f64::from(i);
                m.rod(
                    up,
                    v(x + d * 0.075 + i * 0.022, 0.665, z + side * 0.085),
                    v(x + d * 0.08 + i * 0.03, 0.58, z + side * 0.09),
                    0.009,
                    0.004,
                    Tint::OwnerDk,
                    5,
                );
            }
        }
    }

    // a dyed fleece drape over the left shoulder with a pin
    let drape: [P3; 8] = [
        on_torso(&TORSO_SU, -0.04, 1.02, 1.0, 0.034),
        on_torso(&TORSO_SU, 0.11, 1.15, 1.0, 0.036),
        on_torso(&TORSO_SU, 0.2, 1.3, 1.0, 0.038),
        [0.25, 1.425, 0.06],
        [0.25, 1.425, -0.07],
        on_torso(&TORSO_SU, 0.19, 1.29, -1.0, 0.04),
        on_torso(&TORSO_SU, 0.1, 1.15, -1.0, 0.038),
        on_torso(&TORSO_SU, -0.04, 1.02, -1.0, 0.036),
    ];
    m.add(
        up,
        sweep(
            &drape,
            &Sweep::w(0.098)
                .t(0.024)
                .seg(28)
                .rad(8)
                .c([0.02, 1.16, 0.0])
                .taper(&[0.7, 0.95, 1.1, 1.2, 1.2, 1.1, 0.95, 0.7]),
        ),
        KL_WOOL_DYED,
        [0.0; 3],
    );
    m.add(
        up,
        ell_n(0.15, 0.092, 0.16, 14, 9),
        KL_WOOL_DYED,
        [0.385, 1.345, 0.0],
    );
    for i in 0..14u32 {
        let th = (f64::from(i) / 14.0) * PI * 2.0;
        let tint = if i % 2 != 0 {
            KL_WOOL_DYED_D
        } else {
            KL_WOOL_DYED
        };
        let mesh = m.add(
            up,
            tuft(0.115, 0.036, 0.5),
            tint,
            [0.385 + js_sin(th) * 0.138, 1.338, js_cos(th) * 0.146],
        );
        m.model
            .node(mesh)
            .set_rotation(super::three::yxz(-0.12, th, 0.0));
    }
    for side in [1.0, -1.0] {
        for i in 0..6 {
            let k = f64::from(i) / 5.0;
            let (x, y) = (-0.07 + 0.2 * k, 1.0 + 0.27 * k);
            let mesh = m.add(
                up,
                tuft(0.1, 0.032, 0.45),
                KL_WOOL_DYED_D,
                on_torso(&TORSO_SU, x, y, side, 0.04),
            );
            m.model
                .node(mesh)
                .set_rot(0.0, if side > 0.0 { 0.0 } else { PI }, -0.55 * side);
        }
    }
    let pin = on_torso(&TORSO_SU, 0.17, 1.27, 1.0, 0.075);
    m.add(
        up,
        sweep(
            &[
                [pin[0] - 0.09, pin[1] + 0.035, pin[2] - 0.01],
                [pin[0], pin[1], pin[2] + 0.008],
                [pin[0] + 0.09, pin[1] - 0.035, pin[2] - 0.02],
            ],
            &Sweep::w(0.018).rad(6).seg(8).taper(&[0.3, 1.0, 1.4]),
        ),
        KL_BONE,
        [0.0; 3],
    );
    // a cord with a shell disc and lapis beads
    let cord: Vec<P3> = (0..=8)
        .map(|i| {
            let k = (f64::from(i) / 8.0) * 2.0 - 1.0;
            on_torso(
                &TORSO_SU,
                k * 0.19,
                1.24 + 0.135 * k * k,
                1.0,
                0.016 + 0.024 * k.max(0.0),
            )
        })
        .collect();
    m.add(
        up,
        sweep(&cord, &Sweep::w(0.01).rad(5).seg(20)),
        KL_LEATHER_DK,
        [0.0; 3],
    );
    for x in [-0.11, -0.055, 0.055] {
        m.add(
            up,
            ell_n(0.022, 0.022, 0.018, 8, 6),
            KL_LAPIS,
            on_torso(
                &TORSO_SU,
                x,
                1.24 + 0.135 * (x / 0.19) * (x / 0.19),
                1.0,
                0.026,
            ),
        );
    }
    m.add(
        up,
        ell_n(0.052, 0.052, 0.018, 16, 8),
        KL_SHELL,
        on_torso(&TORSO_SU, 0.0, 1.208, 1.0, 0.022),
    );
    m.add(
        up,
        ell_n(0.02, 0.02, 0.012, 8, 6),
        KL_BEAD_RED,
        on_torso(&TORSO_SU, 0.0, 1.208, 1.0, 0.042),
    );

    quiver(m, up, &TORSO_SU, [-0.2, 1.47]);

    // head: a shaved skull, big eyes, joined brows, a headband
    let h = head(m, skin);
    face(
        m,
        h,
        &FaceSpec {
            skin,
            skin_dk,
            lip: 0xa85a40,
            iris: KL_LAPIS,
            line: KL_KOHL,
            brow: 0x1c130d,
            eye: 1.2,
            brow_w: 0.024,
            kohl: false,
            joined: true,
            smile: 0.0,
        },
        0.28,
    );
    shaved_dome(m, h, KL_STUBBLE, 28);
    let o44 = lo(44, 4.0);
    m.add(
        h,
        loft(&[row(0.122, 0.327, 0.297), row(0.205, 0.322, 0.292)], o44),
        Tint::Owner,
        [0.0; 3],
    );
    m.add(
        h,
        loft(
            &[row(0.155, 0.333, 0.303), row(0.172, 0.332, 0.302)],
            LoftOpts { t: 0.012, ..o44 },
        ),
        Tint::OwnerDk,
        [0.0; 3],
    );
    m.add(
        h,
        rbox(0.105, 0.08, 0.06, 0.025),
        Tint::Owner,
        [0.0, 0.16, -0.32],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            sweep(
                &[
                    [s * 0.02, 0.155, -0.325],
                    [s * 0.07, 0.05, -0.355],
                    [s * 0.085, -0.09, -0.335],
                    [s * 0.125, -0.2, -0.345],
                ],
                &Sweep::w(0.031)
                    .t(0.01)
                    .seg(12)
                    .rad(6)
                    .nrm([0.0, 0.0, -1.0])
                    .taper(&[0.7, 1.0, 1.1]),
            ),
            Tint::Owner,
            [0.0; 3],
        );
    }
    for s in [-1.0, 1.0] {
        m.add_r(
            h,
            torus(0.028, 0.01, 6, 14),
            KL_SHELL,
            [s * 0.35, -0.085, 0.0],
            [0.0, PI / 2.0, 0.0],
        );
    }

    let a = draw_arms(m, skin, skin_dk);
    band(m, a.up_r.0, a.up_r.1, 0.62, KL_LEATHER_DK, 0.103, 0.018);
    bracer(m, a.left);
    for y in [0.64, 0.74] {
        m.add_r(
            a.right.0,
            torus(0.093, 0.013, 5, 18),
            KL_LEATHER,
            [0.0, a.right.1 * y, 0.0],
            [PI / 2.0, 0.0, 0.0],
        );
    }

    bow(
        m,
        &[
            [-0.76, -0.25],
            [-0.6, -0.135],
            [-0.38, -0.045],
            [-0.18, -0.008],
            [0.0, 0.0],
            [0.18, -0.008],
            [0.38, -0.045],
            [0.6, -0.135],
            [0.76, -0.25],
        ],
        0.046,
    );
    nocked_arrow(m, Head::Leaf);
    model.finish()
}
