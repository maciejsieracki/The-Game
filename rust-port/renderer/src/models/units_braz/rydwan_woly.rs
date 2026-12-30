//! `braz-rydwan-woly-opus5.ts` (`a3e12ef35`): Rydwan (woły), the four-wheeled
//! ox chariot with its standing driver, in the G3 avatar style
//! ([`crate::models::units_kamien::ksztalty_g3`]).

// Literal values of the web source, some of them close to a `std` constant.
#![allow(clippy::approx_constant)]

use std::f64::consts::PI;

use crate::geom::Vec3;
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{NodeId, UnitModel};
use crate::models::units_kamien::ksztalty_g3::{
    arm, bx, cyl, elbow_ik, ell_n, ell_seg, face, fist, leg, lo, loft, on_torso, plate, rbox,
    rbox_n, row, shaved_dome, sweep, torso, torus, tube3, tuft, FaceSpec, G3Model, LoftOpts, Sweep,
    Tint, Torso, P3,
};
use crate::models::units_kamien::three::{add_s, fixed, js_pow, v, yxz};

const RW_WOOD: u32 = 0x8a5e34;
const RW_WOOD_LT: u32 = 0xab7c46;
const RW_WOOD_DK: u32 = 0x52331a;
const RW_WICKER: u32 = 0xcba261;
const RW_WICKER_DK: u32 = 0x9a763f;
const RW_BRONZE: u32 = 0xd0953f;
const RW_BRONZE_DK: u32 = 0x99682a;
const RW_LEATHER: u32 = 0x76502a;
const RW_LEATHER_DK: u32 = 0x44291a;
const RW_SKIN: u32 = 0xc88c58;
const RW_SKIN_DK: u32 = 0x9c6638;
const RW_STUBBLE: u32 = 0xa87247;
const RW_KAUNAKES: u32 = 0xe6dab4;
const RW_KAUNAKES_DK: u32 = 0xbfa470;
const RW_BROW: u32 = 0x1e130b;
const RW_EYE: u32 = 0x15100b;
const RW_HORN: u32 = 0xf0e5c6;
const RW_HORN_DK: u32 = 0x6d5a3e;
const RW_HOOF: u32 = 0x2f241b;

/// Coat of an ox.
#[derive(Clone, Copy)]
struct OxCoat {
    body: u32,
    belly: u32,
    dk: u32,
    muzzle: u32,
    inner: u32,
}

const OX_LEFT: OxCoat = OxCoat {
    body: 0x97603a,
    belly: 0xba8a5c,
    dk: 0x633b21,
    muzzle: 0xdcbf9a,
    inner: 0xc98d78,
};
const OX_RIGHT: OxCoat = OxCoat {
    body: 0xc3a477,
    belly: 0xdfc9a2,
    dk: 0x8d6f49,
    muzzle: 0xeddcbc,
    inner: 0xc98d78,
};

// dimensions (author units; 1 = 0.30 * HEX_R)
const WHEEL_R: f64 = 0.265;
const WHEEL_X: f64 = 0.53;
const AXLE_Z: [f64; 2] = [-0.64, -0.09];
const FLOOR_TOP: f64 = 0.39;
const OX_X: f64 = 0.37;
const YOKE_Z: f64 = 1.13;
const YOKE_Y: f64 = 1.0;
const DRIVER_S: f64 = 0.86;
const DRIVER_Z: f64 = -0.34;

/// A solid three-plank wheel with rim, hub and bronze ring.
fn wheel(m: &mut G3Model, x: f64, z: f64, spin: f64) {
    let side = if x > 0.0 { 1.0 } else { -1.0 };
    let body = m.body;
    let g = m.group(body, [x, WHEEL_R, z], 0.0, spin, 0.0);
    let r = WHEEL_R;
    m.add_r(
        g,
        cyl(r - 0.035, r - 0.035, 0.075, 20, false),
        RW_WOOD_LT,
        [0.0; 3],
        [0.0, 0.0, PI / 2.0],
    );
    // the rim (tanned hide)
    m.add_r(
        g,
        torus(r - 0.038, 0.038, 4, 20),
        RW_LEATHER_DK,
        [0.0; 3],
        [0.0, PI / 2.0, 0.0],
    );
    // the joints of the three planks (both faces)
    for s in [-1.0, 1.0] {
        for y in [-0.075, 0.075] {
            let len = fixed(2.0 * ((r - 0.05) * (r - 0.05) - y * y).sqrt(), 3);
            m.add(g, bx(0.012, 0.013, len), RW_WOOD_DK, [s * 0.037, y, 0.0]);
        }
    }
    // battens with bronze rivets (outer face)
    for zz in [-0.115, 0.115] {
        m.add(
            g,
            rbox_n(0.024, 0.25, 0.045, 0.011, 2),
            RW_WOOD,
            [side * 0.043, 0.0, zz],
        );
        for y in [-0.095, 0.095] {
            m.add(
                g,
                ell_n(0.014, 0.014, 0.014, 5, 3),
                Tint::Metal(RW_BRONZE_DK),
                [side * 0.058, y, zz],
            );
        }
    }
    m.add_r(
        g,
        cyl(0.072, 0.072, 0.15, 12, false),
        RW_WOOD,
        [side * 0.006, 0.0, 0.0],
        [0.0, 0.0, PI / 2.0],
    );
    m.add_r(
        g,
        torus(0.058, 0.017, 4, 14),
        Tint::Metal(RW_BRONZE),
        [side * 0.078, 0.0, 0.0],
        [0.0, PI / 2.0, 0.0],
    );
    m.add(
        g,
        ell_n(0.03, 0.04, 0.04, 10, 6),
        Tint::Metal(RW_BRONZE),
        [side * 0.09, 0.0, 0.0],
    );
    m.add_r(
        g,
        rbox_n(0.022, 0.1, 0.024, 0.008, 2),
        RW_WOOD_DK,
        [side * 0.105, 0.0, 0.0],
        [0.5, 0.0, 0.0],
    );
}

/// A wickerwork wall: stakes and interwoven withies.
fn wicker(m: &mut G3Model, stakes: &[Vec3], normal: Vec3, heights: &[f64], rows: u32) {
    let n = stakes.len();
    let body = m.body;
    for (i, p) in stakes.iter().enumerate() {
        m.rod(
            body,
            *p,
            v(p.x, heights[i] + 0.035, p.z),
            0.024,
            0.02,
            RW_WICKER_DK,
            6,
        );
        m.add(
            body,
            ell_n(0.027, 0.022, 0.027, 6, 4),
            RW_WOOD,
            [p.x, heights[i] + 0.04, p.z],
        );
    }
    for r in 0..rows {
        let k = (f64::from(r) + 0.6) / f64::from(rows);
        let pts: Vec<P3> = stakes
            .iter()
            .enumerate()
            .map(|(i, p)| {
                let sgn = if !(i + r as usize).is_multiple_of(2) {
                    1.0
                } else {
                    -1.0
                };
                let y = p.y + (heights[i] - p.y) * k * 0.97;
                [
                    fixed(p.x + normal.x * sgn * 0.024, 3),
                    fixed(y, 3),
                    fixed(p.z + normal.z * sgn * 0.024, 3),
                ]
            })
            .collect();
        let tint = if r % 2 != 0 { RW_WICKER } else { 0xbd9353 };
        m.add(
            body,
            sweep(
                &pts,
                &Sweep::w(0.033)
                    .t(0.014)
                    .seg((n - 1) * 2)
                    .rad(4)
                    .nrm([normal.x, 0.0, normal.z]),
            ),
            tint,
            [0.0; 3],
        );
    }
    // the rim
    let rim: Vec<P3> = stakes
        .iter()
        .enumerate()
        .map(|(i, p)| [p.x, fixed(heights[i] + 0.012, 3), p.z])
        .collect();
    m.add(
        body,
        sweep(&rim, &Sweep::w(0.036).t(0.036).seg((n - 1) * 3).rad(6)),
        RW_LEATHER,
        [0.0; 3],
    );
}

/// A javelin: shaft, leaf-shaped bronze head, wrapping.
fn javelin(m: &mut G3Model, bottom: Vec3, top: Vec3) {
    let dir = top.minus(bottom).normalize();
    let body = m.body;
    m.rod(body, bottom, top, 0.022, 0.019, RW_WOOD_LT, 7);
    m.aim(
        body,
        plate(
            &[
                (-0.018, 0.0),
                (0.018, 0.0),
                (0.055, 0.07),
                (0.0, 0.22),
                (-0.055, 0.07),
            ],
            0.022,
            0.006,
        ),
        Tint::Metal(RW_BRONZE),
        top,
        dir,
        0.0,
    );
    m.aim(
        body,
        cyl(0.028, 0.028, 0.06, 8, false),
        RW_LEATHER_DK,
        add_s(top, dir, -0.02),
        dir,
        0.0,
    );
    m.aim(
        body,
        cyl(0.026, 0.026, 0.035, 8, false),
        RW_LEATHER,
        add_s(bottom, dir, 0.03),
        dir,
        0.0,
    );
}

/// A quiver with 3 spare javelins outside the left side at the front corner.
fn quiver(m: &mut G3Model) {
    let qb = v(0.545, 0.575, -0.005);
    let qt = v(0.565, 1.035, 0.005);
    let qdir = qt.minus(qb).normalize();
    let body = m.body;
    m.rod(body, qb, qt, 0.064, 0.08, RW_LEATHER, 12);
    for k in [0.04, 0.5, 0.97] {
        m.aim(
            body,
            cyl(0.086, 0.086, 0.045, 12, true),
            RW_LEATHER_DK,
            qb.lerp(qt, k),
            qdir,
            0.0,
        );
    }
    for y in [0.69, 0.84] {
        m.add(
            body,
            rbox_n(0.075, 0.028, 0.05, 0.01, 2),
            RW_LEATHER_DK,
            [0.454, y, 0.0],
        );
    }
    for (dx, dz, l) in [
        (-0.035, 0.015, 0.5),
        (0.02, -0.01, 0.6),
        (0.035, 0.035, 0.43),
    ] {
        let base = qt.plus(v(dx, 0.0, dz));
        javelin(m, add_s(base, qdir, -0.2), add_s(base, qdir, l));
    }
}

/// A draught ox: stocky, short legs, lowered head, short horns.
#[allow(clippy::too_many_lines)]
fn ox(m: &mut G3Model, x: f64, coat: OxCoat, tail_side: f64) {
    let body = m.body;
    let o = m.group(body, [x, 0.0, 0.0], 0.0, 0.0, 0.0);
    // trunk, withers, belly, rump
    m.add(
        o,
        rbox_n(0.45, 0.48, 0.8, 0.21, 4),
        coat.body,
        [0.0, 0.66, 0.68],
    );
    m.add(
        o,
        ell_seg(0.2, 0.17, 0.22, None, None),
        coat.body,
        [0.0, 0.85, 0.9],
    );
    m.add(
        o,
        ell_seg(0.205, 0.15, 0.32, None, None),
        coat.belly,
        [0.0, 0.55, 0.66],
    );
    m.add(
        o,
        ell_n(0.16, 0.14, 0.13, 10, 6),
        coat.body,
        [0.0, 0.77, 0.36],
    );
    // legs and hooves
    for (lx, lz, step) in [
        (-0.13, 0.91, 0.06),
        (0.13, 0.91, -0.02),
        (-0.13, 0.44, -0.04),
        (0.13, 0.44, 0.05),
    ] {
        m.add(
            o,
            tube3(
                v(lx, 0.62, lz),
                v(
                    lx * 1.04,
                    0.31,
                    lz + step * 0.4 + if lz < 0.6 { -0.035 } else { 0.01 },
                ),
                v(lx * 1.06, 0.08, lz + step),
                &[0.125, 0.092, 0.064, 0.058, 0.055],
                8,
            ),
            coat.body,
            [0.0; 3],
        );
        m.add(
            o,
            rbox_n(0.14, 0.11, 0.155, 0.045, 2),
            RW_HOOF,
            [lx * 1.06, 0.055, lz + step + 0.012],
        );
        m.add(
            o,
            bx(0.012, 0.07, 0.02),
            0x120d09,
            [lx * 1.06, 0.045, lz + step + 0.09],
        );
    }
    // tail with a tuft
    m.add(
        o,
        sweep(
            &[
                [0.0, 0.84, 0.3],
                [tail_side * 0.06, 0.7, 0.215],
                [tail_side * 0.09, 0.45, 0.22],
                [tail_side * 0.1, 0.33, 0.23],
            ],
            &Sweep::w(0.033).seg(10).rad(6).taper(&[1.2, 0.9, 0.7, 0.6]),
        ),
        coat.body,
        [0.0; 3],
    );
    m.add(
        o,
        ell_n(0.052, 0.1, 0.052, 8, 6),
        coat.dk,
        [tail_side * 0.1, 0.27, 0.23],
    );
    // neck (lowered) and dewlap
    m.add(
        o,
        sweep(
            &[[0.0, 0.76, 0.94], [0.0, 0.755, 1.14], [0.0, 0.72, 1.32]],
            &Sweep::w(0.165)
                .t(0.175)
                .seg(6)
                .rad(12)
                .taper(&[1.1, 0.98, 0.9]),
        ),
        coat.body,
        [0.0; 3],
    );
    m.add(
        o,
        sweep(
            &[[0.0, 0.62, 0.98], [0.0, 0.55, 1.15], [0.0, 0.6, 1.31]],
            &Sweep::w(0.04)
                .t(0.1)
                .seg(8)
                .rad(8)
                .nrm([0.0, 1.0, 0.0])
                .taper(&[0.8, 1.0, 0.5]),
        ),
        coat.belly,
        [0.0; 3],
    );
    // head
    let h = m.group(o, [0.0, 0.72, 1.39], 0.0, 0.3, 0.0);
    m.add(h, rbox_n(0.33, 0.31, 0.27, 0.115, 4), coat.body, [0.0; 3]);
    m.add(
        h,
        rbox_n(0.255, 0.18, 0.2, 0.08, 3),
        coat.muzzle,
        [0.0, -0.115, 0.14],
    );
    for s in [-1.0, 1.0] {
        m.add_r(
            h,
            ell_n(0.03, 0.022, 0.012, 8, 5),
            coat.dk,
            [s * 0.065, -0.085, 0.24],
            [-0.2, 0.0, 0.0],
        );
        // eyes with glint and lid
        m.cluster(
            h,
            &[
                (ell_n(0.048, 0.052, 0.018, 8, 4), 0xfbf6ea, [0.0; 3]),
                (
                    ell_n(0.03, 0.036, 0.012, 7, 4),
                    RW_EYE,
                    [-s * 0.003, -0.005, 0.015],
                ),
                (
                    ell_n(0.01, 0.012, 0.006, 6, 4),
                    0xffffff,
                    [-s * 0.003 + 0.012, 0.012, 0.026],
                ),
            ],
            [s * 0.095, 0.035, 0.131],
        );
        m.add(
            h,
            sweep(
                &[
                    [s * 0.038, 0.074, 0.14],
                    [s * 0.095, 0.1, 0.153],
                    [s * 0.15, 0.074, 0.13],
                ],
                &Sweep::w(0.017).t(0.015).seg(6).rad(5).nrm([0.0, 0.0, 1.0]),
            ),
            coat.dk,
            [0.0; 3],
        );
        // ears
        m.add_r(
            h,
            ell_n(0.115, 0.055, 0.032, 8, 5),
            coat.body,
            [s * 0.245, 0.03, -0.045],
            [0.0, s * 0.25, s * -0.22],
        );
        m.add_r(
            h,
            ell_n(0.078, 0.032, 0.014, 8, 5),
            coat.inner,
            [s * 0.253, 0.028, -0.014],
            [0.0, s * 0.25, s * -0.22],
        );
        // horns
        m.add(
            h,
            sweep(
                &[
                    [s * 0.09, 0.13, -0.02],
                    [s * 0.21, 0.19, -0.02],
                    [s * 0.26, 0.29, 0.03],
                    [s * 0.235, 0.36, 0.1],
                ],
                &Sweep::w(0.05).seg(8).rad(7).taper(&[1.1, 0.92, 0.66, 0.16]),
            ),
            RW_HORN,
            [0.0; 3],
        );
        m.add_r(
            h,
            ell_n(0.014, 0.022, 0.014, 6, 4),
            RW_HORN_DK,
            [s * 0.234, 0.362, 0.103],
            [0.7, 0.0, 0.0],
        );
    }
    // forelock and halter
    for i in -1i32..=1 {
        let i = f64::from(i);
        m.add_r(
            h,
            tuft(0.11, 0.038, 0.55),
            coat.dk,
            [i * 0.045, 0.175, 0.105],
            [-0.35, 0.0, i * 0.3],
        );
    }
    m.add_r(
        h,
        loft(
            &[row(-0.022, 0.136, 0.108), row(0.022, 0.136, 0.108)],
            LoftOpts {
                t: 0.016,
                ..lo(16, 3.4)
            },
        ),
        RW_LEATHER,
        [0.0, -0.105, 0.14],
        [PI / 2.0 - 0.35, 0.0, 0.0],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            sweep(
                &[
                    [s * 0.135, -0.09, 0.14],
                    [s * 0.172, 0.02, 0.04],
                    [s * 0.165, 0.11, -0.07],
                ],
                &Sweep::w(0.016).t(0.01).seg(6).rad(5).nrm([s, 0.0, 0.0]),
            ),
            RW_LEATHER,
            [0.0; 3],
        );
    }
    // a blanket in the owner colour with fringes
    m.add_r(
        o,
        loft(
            &[row(-0.17, 0.234, 0.246), row(0.17, 0.234, 0.246)],
            LoftOpts {
                t: 0.03,
                ..lo(24, 3.6)
            },
        ),
        Tint::Owner,
        [0.0, 0.665, 0.62],
        [PI / 2.0, 0.0, 0.0],
    );
    for z in [0.47, 0.77] {
        m.add_r(
            o,
            loft(
                &[row(-0.02, 0.24, 0.252), row(0.02, 0.24, 0.252)],
                LoftOpts {
                    t: 0.02,
                    ..lo(18, 3.6)
                },
            ),
            Tint::OwnerDk,
            [0.0, 0.665, z],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    for s in [-1.0, 1.0] {
        for i in 0..6 {
            m.add(
                o,
                rbox(0.014, 0.07, 0.022, 0.006),
                RW_KAUNAKES,
                [s * 0.236, 0.555 - 0.02, 0.49 + f64::from(i) * 0.052],
            );
        }
    }
    // yoke collar (a bow under the neck)
    m.add(
        o,
        sweep(
            &[
                [-0.19, YOKE_Y, YOKE_Z],
                [-0.19, 0.76, YOKE_Z],
                [-0.11, 0.56, YOKE_Z],
                [0.0, 0.52, YOKE_Z],
                [0.11, 0.56, YOKE_Z],
                [0.19, 0.76, YOKE_Z],
                [0.19, YOKE_Y, YOKE_Z],
            ],
            &Sweep::w(0.03).seg(16).rad(6),
        ),
        RW_WOOD,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        m.add(
            o,
            ell_n(0.034, 0.03, 0.034, 8, 5),
            Tint::Metal(RW_BRONZE),
            [s * 0.19, YOKE_Y + 0.055, YOKE_Z],
        );
    }
}

/// The driver standing in the body: reins in the left hand, a javelin in the
/// right one. Returns the rein point.
#[allow(clippy::too_many_lines)]
fn driver(m: &mut G3Model) -> Vec3 {
    let body = m.body;
    let d = m.group(body, [0.0, FLOOR_TOP, DRIVER_Z], 0.0, 0.0, 0.0);
    m.model.node(d).set_scale_scalar(DRIVER_S);
    let (skin, skin_dk) = (RW_SKIN, RW_SKIN_DK);
    // legs apart, bare feet on the boards, ankle straps
    for (s, fz) in [(1.0, 0.1), (-1.0, -0.1)] {
        leg(
            m,
            d,
            [s * 0.14, 0.86, 0.0],
            [s * 0.19, 0.5, fz * 0.8],
            [s * 0.23, 0.13, fz],
            s * 0.3,
            skin,
            skin_dk,
            false,
        );
        m.add_r(
            d,
            torus(0.092, 0.018, 4, 14),
            RW_LEATHER,
            [s * 0.22, 0.21, fz * 0.95],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    let t: Torso = [
        [0.8, 0.265, 0.17],
        [0.94, 0.27, 0.178],
        [1.1, 0.305, 0.19],
        [1.25, 0.335, 0.19],
        [1.34, 0.322, 0.178],
        [1.385, 0.268, 0.148],
    ];
    torso(m, d, &t, skin, skin_dk, 20, false);
    // the kaunakes: 3 rows of fleece tufts
    m.add(
        d,
        rbox_n(0.5, 0.18, 0.32, 0.08, 2),
        RW_KAUNAKES_DK,
        [0.0, 0.85, 0.0],
    );
    m.add(
        d,
        loft(
            &[
                row(0.48, 0.345, 0.27),
                row(0.7, 0.32, 0.245),
                row(0.96, 0.285, 0.19),
            ],
            lo(24, 2.8),
        ),
        RW_KAUNAKES_DK,
        [0.0; 3],
    );
    let on_skirt = |th: f64, y: f64| -> P3 {
        let k2 = (y - 0.48) / 0.48;
        let a = 0.357 - 0.06 * k2;
        let b = 0.282 - 0.078 * k2;
        let (s, c) = (js_sin(th), js_cos(th));
        let k = js_pow(js_pow(s.abs(), 2.8) + js_pow(c.abs(), 2.8), -1.0 / 2.8);
        [s * k * a, y, c * k * b]
    };
    for (t_, (y, n)) in (0u32..).zip([(0.625, 13u32), (0.775, 12), (0.93, 11)]) {
        for i in 0..n {
            let th = ((f64::from(i) + f64::from(t_ % 2) * 0.5) / f64::from(n)) * PI * 2.0;
            let tint = if t_ % 2 != 0 {
                RW_KAUNAKES_DK
            } else {
                RW_KAUNAKES
            };
            let mesh = m.add(d, tuft(0.2, 0.088, 0.45), tint, on_skirt(th, y));
            let spin = i32::try_from((i * 7) % 5).unwrap_or(0) - 2;
            m.model
                .node(mesh)
                .set_rotation(yxz(-0.18, th, f64::from(spin) * 0.04));
        }
    }
    // the owner belt with a knot and ends at the back
    m.add(
        d,
        loft(
            &[
                row(0.915, 0.318, 0.225),
                row(0.965, 0.32, 0.228),
                row(1.02, 0.292, 0.205),
            ],
            lo(24, 3.0),
        ),
        Tint::Owner,
        [0.0; 3],
    );
    m.add(
        d,
        rbox(0.11, 0.09, 0.055, 0.025),
        Tint::Owner,
        [0.04, 0.965, -0.235],
    );
    for s in [-1.0, 1.0] {
        m.add(
            d,
            sweep(
                &[
                    [0.04 + s * 0.025, 0.94, -0.245],
                    [0.04 + s * 0.07, 0.8, -0.305],
                    [0.04 + s * 0.09, 0.66, -0.33],
                ],
                &Sweep::w(0.033)
                    .t(0.013)
                    .rad(6)
                    .nrm([0.0, 0.0, -1.0])
                    .taper(&[0.8, 1.0, 1.1]),
            ),
            Tint::Owner,
            [0.0; 3],
        );
    }
    // crossed leather straps (front and back)
    for side in [1.0, -1.0] {
        for s in [-1.0, 1.0] {
            let mut pts: Vec<P3> = vec![[s * 0.215, 1.4, side * 0.07]];
            for i in 0..=5 {
                let k = f64::from(i) / 5.0;
                pts.push(on_torso(
                    &t,
                    s * (0.2 - 0.38 * k),
                    1.345 - 0.36 * k,
                    side,
                    0.03,
                ));
            }
            m.add(
                d,
                sweep(
                    &pts,
                    &Sweep::w(0.026).t(0.012).seg(10).rad(4).c([0.0, 1.15, 0.0]),
                ),
                RW_LEATHER_DK,
                [0.0; 3],
            );
        }
    }
    for side in [1.0, -1.0] {
        m.add(
            d,
            ell_n(0.055, 0.055, 0.022, 9, 5),
            Tint::Metal(RW_BRONZE),
            on_torso(&t, 0.01, 1.172, side, 0.045),
        );
    }
    // head: shaved, strong brows, the owner headband
    let h = m.group(d, [0.0, 1.715, 0.01], 0.0, 0.0, 0.0);
    m.add(h, rbox_n(0.61, 0.55, 0.55, 0.18, 5), skin, [0.0; 3]);
    face(
        m,
        h,
        &FaceSpec {
            skin,
            skin_dk,
            lip: 0x9c4f38,
            iris: 0x4a2a12,
            line: RW_EYE,
            brow: RW_BROW,
            eye: 1.12,
            brow_w: 0.022,
            kohl: false,
            joined: false,
            smile: 0.006,
        },
        0.275,
    );
    shaved_dome(m, h, RW_STUBBLE, 16);
    m.add(
        h,
        loft(
            &[row(0.12, 0.322, 0.292), row(0.2, 0.317, 0.287)],
            lo(28, 4.0),
        ),
        Tint::Owner,
        [0.0; 3],
    );
    m.add(
        h,
        rbox(0.1, 0.078, 0.06, 0.025),
        Tint::Owner,
        [0.0, 0.158, -0.315],
    );
    for s in [-1.0, 1.0] {
        m.add(
            h,
            sweep(
                &[
                    [s * 0.02, 0.152, -0.32],
                    [s * 0.07, 0.05, -0.355],
                    [s * 0.11, -0.12, -0.34],
                ],
                &Sweep::w(0.031)
                    .t(0.01)
                    .seg(8)
                    .rad(6)
                    .nrm([0.0, 0.0, -1.0])
                    .taper(&[0.7, 1.0, 1.1]),
            ),
            Tint::Owner,
            [0.0; 3],
        );
    }

    // arms: the left holds the reins, the right raises a javelin
    let sl = v(0.39, 1.29, 0.0);
    let sr = v(-0.39, 1.29, 0.0);
    let hl = v(0.27, 1.17, 0.36);
    let el = elbow_ik(sl, hl, [0.8, -0.6, -0.1], 0.3, 0.28);
    let left = arm(m, d, sl, el, hl, skin);
    let fl = m.group(d, [hl.x, hl.y - 0.004, hl.z + 0.07], 0.0, 0.0, PI / 2.0);
    fist(m, fl, skin, skin_dk, 1.0);
    m.add(
        left.0,
        loft(
            &[
                row(left.1 * 0.3, 0.095, 0.095),
                row(left.1 * 0.78, 0.084, 0.084),
            ],
            lo(20, 2.6),
        ),
        RW_LEATHER,
        [0.0; 3],
    );
    // the shaft misses the whole arm, only the fist touches it
    let grip = v(-0.6, 1.2, 0.32);
    let axis = v(-0.05, 1.0, 0.24).normalize();
    let hr = grip.plus(v(0.02, -0.01, -0.1));
    let er = elbow_ik(sr, hr, [-0.6, -0.5, -0.7], 0.3, 0.28);
    let right = arm(m, d, sr, er, hr, skin);
    let fr = m.group(d, [grip.x, grip.y, grip.z], 0.0, 0.0, 0.0);
    m.model
        .node(fr)
        .quat_from_unit_vectors(v(0.0, 1.0, 0.0), axis);
    fist(m, fr, skin, skin_dk, 1.0);
    m.add_r(
        right.0,
        torus(0.09, 0.015, 4, 14),
        RW_LEATHER,
        [0.0, right.1 * 0.66, 0.0],
        [PI / 2.0, 0.0, 0.0],
    );

    let world = |p: Vec3| p.scale(DRIVER_S).plus(v(0.0, FLOOR_TOP, DRIVER_Z));
    let gw = world(grip);
    javelin(m, add_s(gw, axis, -0.62), add_s(gw, axis, 0.66));
    world(v(hl.x, hl.y, hl.z + 0.07))
}

/// `buildRydwanWolyBrazOpus5`.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_rydwan_woly_braz_opus5(owner: u32) -> UnitModel {
    let mut model = G3Model::new(owner);
    let m = &mut model;
    let body: NodeId = m.body;

    // wheels and axles
    for (i, z) in AXLE_Z.into_iter().enumerate() {
        m.rod(
            body,
            v(-WHEEL_X, WHEEL_R, z),
            v(WHEEL_X, WHEEL_R, z),
            0.038,
            0.038,
            RW_WOOD_DK,
            10,
        );
        wheel(m, -WHEEL_X, z, if i != 0 { 0.5 } else { -0.3 });
        wheel(m, WHEEL_X, z, if i != 0 { -0.55 } else { 0.25 });
    }

    // frame and plank floor
    for s in [-1.0, 1.0] {
        m.add(
            body,
            rbox_n(0.08, 0.09, 0.98, 0.028, 2),
            RW_WOOD_DK,
            [s * 0.33, FLOOR_TOP - 0.08, -0.38],
        );
    }
    for i in 0..6u32 {
        let tint = if i % 2 != 0 { RW_WOOD_LT } else { RW_WOOD };
        m.add(
            body,
            bx(0.132, 0.06, 0.94),
            tint,
            [-0.345 + f64::from(i) * 0.138, FLOOR_TOP - 0.03, -0.38],
        );
    }
    for z in [-0.845, 0.085] {
        m.add(
            body,
            rbox_n(0.86, 0.085, 0.075, 0.026, 2),
            RW_WOOD,
            [0.0, FLOOR_TOP - 0.035, z],
        );
    }
    for s in [-1.0, 1.0] {
        for z in [-0.845, 0.085] {
            m.add(
                body,
                ell_n(0.022, 0.022, 0.022, 8, 5),
                Tint::Metal(RW_BRONZE),
                [
                    s * 0.38,
                    FLOOR_TOP - 0.035,
                    z + if z > 0.0 { 0.042 } else { -0.042 },
                ],
            );
        }
    }

    // the high wickerwork front
    let curve = |i: u32| {
        let t = (f64::from(i) - 3.0) / 3.0;
        1.0 - t * t
    };
    let front: Vec<Vec3> = (0..7u32)
        .map(|i| {
            v(
                -0.39 + f64::from(i) * 0.13,
                FLOOR_TOP - 0.02,
                0.08 + 0.025 * curve(i),
            )
        })
        .collect();
    let front_h: Vec<f64> = (0..7u32).map(|i| 0.95 + 0.13 * curve(i)).collect();
    wicker(m, &front, v(0.0, 0.0, 1.0), &front_h, 6);
    // low sides, the back open
    for s in [-1.0, 1.0] {
        let side: Vec<Vec3> = (0..6u32)
            .map(|i| v(s * 0.4, FLOOR_TOP - 0.02, -0.8 + f64::from(i) * 0.165))
            .collect();
        let side_h: Vec<f64> = (0..6u32)
            .map(|i| 0.62 + if i > 3 { f64::from(i - 3) * 0.12 } else { 0.0 })
            .collect();
        wicker(m, &side, v(1.0, 0.0, 0.0), &side_h, 3);
        // hangings in the owner colour on the sides
        m.add(
            body,
            rbox_n(0.028, 0.21, 0.4, 0.012, 2),
            Tint::Owner,
            [s * 0.445, 0.515, -0.4],
        );
        for z in [-0.575, -0.225] {
            m.add(
                body,
                rbox(0.012, 0.215, 0.03, 0.005),
                Tint::OwnerDk,
                [s * 0.462, 0.515, z],
            );
        }
        m.add(
            body,
            ell_n(0.014, 0.045, 0.045, 10, 6),
            Tint::Metal(RW_BRONZE),
            [s * 0.462, 0.53, -0.4],
        );
        for i in 0..7u32 {
            m.add(
                body,
                rbox(0.016, 0.065, 0.026, 0.006),
                RW_KAUNAKES,
                [s * 0.447, 0.385, -0.57 + f64::from(i) * 0.056],
            );
        }
    }
    // the owner hanging over the front
    m.add(
        body,
        rbox_n(0.42, 0.25, 0.03, 0.012, 3),
        Tint::Owner,
        [0.0, 0.91, 0.15],
    );
    m.add(
        body,
        rbox_n(0.43, 0.055, 0.075, 0.024, 3),
        Tint::Owner,
        [0.0, 1.085, 0.115],
    );
    m.add(
        body,
        rbox(0.425, 0.035, 0.014, 0.006),
        Tint::OwnerDk,
        [0.0, 0.835, 0.168],
    );
    m.add(
        body,
        plate(
            &[(0.0, -0.07), (0.062, 0.0), (0.0, 0.07), (-0.062, 0.0)],
            0.014,
            0.004,
        ),
        Tint::Metal(RW_BRONZE),
        [0.0, 0.945, 0.17],
    );
    for i in 0..9u32 {
        m.add(
            body,
            rbox(0.022, 0.07, 0.016, 0.006),
            RW_KAUNAKES,
            [-0.184 + f64::from(i) * 0.046, 0.755, 0.155],
        );
    }

    quiver(m);

    // a pennant on the rear mast
    m.rod(
        body,
        v(0.37, FLOOR_TOP - 0.05, -0.83),
        v(0.39, 1.92, -0.87),
        0.028,
        0.02,
        RW_WOOD_LT,
        8,
    );
    m.add(
        body,
        ell_n(0.038, 0.05, 0.038, 10, 7),
        Tint::Metal(RW_BRONZE),
        [0.391, 1.95, -0.871],
    );
    m.add_r(
        body,
        plate(
            &[
                (0.0, 0.0),
                (0.5, -0.07),
                (0.36, -0.17),
                (0.5, -0.28),
                (0.0, -0.34),
            ],
            0.022,
            0.004,
        ),
        Tint::Owner,
        [0.39, 1.87, -0.872],
        [0.0, PI / 2.0, 0.0],
    );
    m.add_r(
        body,
        plate(
            &[(0.0, -0.14), (0.3, -0.155), (0.3, -0.19), (0.0, -0.21)],
            0.034,
            0.003,
        ),
        Tint::OwnerDk,
        [0.39, 1.87, -0.872],
        [0.0, PI / 2.0, 0.0],
    );
    for y in [1.54, 1.86] {
        m.add_r(
            body,
            torus(0.029, 0.011, 4, 10),
            RW_LEATHER_DK,
            [0.388, y, -0.868],
            [PI / 2.0, 0.0, 0.0],
        );
    }

    let rein = driver(m);

    // pole and neck yoke
    let pole_a = v(0.0, FLOOR_TOP - 0.06, 0.08);
    let pole_b = v(0.0, YOKE_Y - 0.02, YOKE_Z + 0.04);
    m.rod(body, pole_a, pole_b, 0.05, 0.042, RW_WOOD, 10);
    m.aim(
        body,
        cyl(0.05, 0.054, 0.09, 10, false),
        Tint::Metal(RW_BRONZE),
        pole_b,
        pole_b.minus(pole_a),
        0.0,
    );
    m.add(
        body,
        sweep(
            &[
                [-0.66, YOKE_Y - 0.03, YOKE_Z],
                [-OX_X, YOKE_Y + 0.02, YOKE_Z],
                [0.0, YOKE_Y - 0.01, YOKE_Z],
                [OX_X, YOKE_Y + 0.02, YOKE_Z],
                [0.66, YOKE_Y - 0.03, YOKE_Z],
            ],
            &Sweep::w(0.052)
                .seg(16)
                .rad(7)
                .taper(&[0.75, 1.1, 0.95, 1.1, 0.75]),
        ),
        RW_WOOD_DK,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        m.add(
            body,
            ell_n(0.04, 0.046, 0.046, 8, 6),
            Tint::Metal(RW_BRONZE),
            [s * 0.665, YOKE_Y - 0.032, YOKE_Z],
        );
    }
    for i in -1i32..=1 {
        m.add_r(
            body,
            torus(0.058, 0.016, 4, 12),
            RW_LEATHER,
            [f64::from(i) * 0.03, YOKE_Y - 0.01, YOKE_Z],
            [0.0, PI / 2.0, 0.0],
        );
    }

    ox(m, OX_X, OX_LEFT, 1.0);
    ox(m, -OX_X, OX_RIGHT, -1.0);

    // reins: the driver's fist → the ring on the yoke → both halters
    let ring: P3 = [0.0, YOKE_Y + 0.085, YOKE_Z];
    m.add_r(
        body,
        torus(0.038, 0.012, 5, 14),
        Tint::Metal(RW_BRONZE),
        [ring[0], ring[1] - 0.01, ring[2]],
        [0.0, PI / 2.0, 0.0],
    );
    let rp: P3 = [fixed(rein.x, 3), fixed(rein.y, 3), fixed(rein.z, 3)];
    m.add(
        body,
        sweep(
            &[rp, [0.14, 1.16, 0.42], ring],
            &Sweep::w(0.014).seg(8).rad(4),
        ),
        RW_LEATHER_DK,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        m.add(
            body,
            sweep(
                &[
                    ring,
                    [s * 0.062, 1.04, 1.245],
                    [s * 0.163, 0.778, 1.429],
                    [s * 0.221, 0.639, 1.476],
                ],
                &Sweep::w(0.012).seg(8).rad(4),
            ),
            RW_LEATHER_DK,
            [0.0; 3],
        );
    }
    model.finish()
}
