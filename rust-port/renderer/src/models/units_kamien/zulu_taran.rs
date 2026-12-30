//! `kamien-zulu-taran-opus5.ts` (`a3e12ef35`): Oszczepnik Zulu (Izijula) and
//! Taran in the G2 avatar style ([`super::avatar_g2`]).

use std::f64::consts::PI;
use std::sync::Arc;

use super::avatar_g2::{
    add, align_y, av, avatar_arm, avatar_fist, avatar_foot, avatar_head, avatar_leg, band, bone,
    dome, finish_unit, fur_patch, grp, outline, FaceStyle, Palette, Rng, KIT, NO_ROT, V3,
};
use super::three::{add_s, fixed, js_pow, v, v3};
use crate::geom::Vec3;
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::scene::{Geometry, ROOT};

const SKIN: u32 = 0x9c5c36;
const SKIN_SHADE: u32 = 0x7c4426;
const HAIR: u32 = 0x1e1512;
const LIP: u32 = 0x5a2418;
const WHITE: u32 = 0xf2ede2;
const BONE: u32 = 0xddd2b0;
const HIDE_BROWN: u32 = 0x8a3e24;
const HIDE_DARK: u32 = 0x2c1e16;
const LEATHER: u32 = 0x6e4426;
const FUR: u32 = 0x4a2e1a;
const PELT: u32 = 0xd9a04a;
const WOOD: u32 = 0x8a5e34;

/// The figure being built.
struct Fig {
    m: UnitModel,
    p: Palette,
}

impl Fig {
    fn new() -> Self {
        Self {
            m: UnitModel::new(),
            p: Palette::default(),
        }
    }

    fn mat(&mut self, color: u32, roughness: f64) -> MatId {
        self.p.m_full(&mut self.m, color, roughness, 0.02)
    }

    fn mat_m(&mut self, color: u32, roughness: f64, metalness: f64) -> MatId {
        self.p.m_full(&mut self.m, color, roughness, metalness)
    }

    fn add(&mut self, parent: NodeId, geo: Arc<Geometry>, mat: MatId, pos: V3) -> NodeId {
        add(&mut self.m, parent, geo, mat, pos, NO_ROT)
    }

    fn add_r(
        &mut self,
        parent: NodeId,
        geo: Arc<Geometry>,
        mat: MatId,
        pos: V3,
        rot: V3,
    ) -> NodeId {
        add(&mut self.m, parent, geo, mat, pos, rot)
    }

    fn grp(&mut self, parent: NodeId, pos: V3, rot: V3) -> NodeId {
        grp(&mut self.m, parent, pos, rot)
    }
}

fn arr(p: Vec3) -> V3 {
    [p.x, p.y, p.z]
}

/// A spear with a bone leaf point from `tail` to `tip`.
fn spear(f: &mut Fig, parent: NodeId, tail: Vec3, tip: Vec3, r: f64) {
    let dir = tip.minus(tail);
    let len = fixed(dir.length(), 4);
    let g = f.grp(parent, arr(tail), NO_ROT);
    align_y(&mut f.m, g, dir);
    let geo = KIT.tube(
        &[[0.0, 0.0, 0.0], [0.0, len - 0.060, 0.0]],
        r,
        r * 0.9,
        7,
        1,
    );
    let mat = f.mat(WOOD, 0.8);
    f.add(g, geo, mat, [0.0; 3]);
    let geo = KIT.ball(r * 1.35, r * 1.6, r * 1.35, 7, 5);
    let mat = f.mat(HIDE_DARK, 0.85);
    f.add(g, geo, mat, [0.0, 0.004, 0.0]);
    let geo = KIT.cyl(r * 1.3, r * 1.45, 0.024, 8, false);
    let mat = f.mat(LEATHER, 0.9);
    f.add(g, geo, mat, [0.0, len - 0.062, 0.0]);
    for y in [len - 0.056, len - 0.068] {
        let geo = KIT.ring(r * 1.45, 0.0028, 3, 8);
        let mat = f.mat(HIDE_DARK, 0.9);
        f.add_r(g, geo, mat, [0.0, y, 0.0], [PI / 2.0, 0.0, 0.0]);
    }
    let geo = KIT.lathe(
        &[
            (0.001, 0.0),
            (0.009, 0.006),
            (0.0190, 0.022),
            (0.012, 0.042),
            (0.0004, 0.062),
        ],
        8,
    );
    let mat = f.mat(BONE, 0.55);
    let blade = f.add(g, geo, mat, [0.0, len - 0.055, 0.0]);
    f.m.node(blade).scale.z = 0.45;
}

// the shield: a pointed oval, slightly convex (origin in the grip, +Z = face)
const SH_HW: f64 = 0.084;
const SH_HH: f64 = 0.182;

fn sh_half(v: f64) -> f64 {
    SH_HW * js_pow(js_sin(PI * v).max(0.0), 0.62).max(0.05)
}

fn sh_z(x: f64, lift: f64) -> f64 {
    lift - 0.030 * js_pow(x / SH_HW, 2.0)
}

/// A point of the face; `s` in −1..1 across, `v` in 0..1 from the bottom.
fn sh_p(s: f64, v: f64, lift: f64) -> V3 {
    let x = s * sh_half(v);
    [x, (v - 0.5) * 2.0 * SH_HH, sh_z(x, lift)]
}

fn nguni_shield(f: &mut Fig, parent: NodeId, owner: MatId) {
    let cream = f.mat(WHITE, 0.85);
    let brown = f.mat(HIDE_BROWN, 0.85);
    let dark = f.mat(HIDE_DARK, 0.85);
    let leather = f.mat(LEATHER, 0.9);
    let wood = f.mat(WOOD, 0.85);
    let base = |u: f64, v: f64| sh_p(u * 2.0 - 1.0, v, 0.0);
    f.add(parent, KIT.sheet(10, 14, 0.012, &base), cream, [0.0; 3]);
    // patches with ragged edges (thin sheets just above the face)
    let patch = |f: &mut Fig,
                 mat: MatId,
                 s0: &dyn Fn(f64) -> f64,
                 s1: &dyn Fn(f64) -> f64,
                 v0: f64,
                 v1: f64,
                 lift: f64| {
        let sheet = |u: f64, v: f64| {
            let vv = v0 + (v1 - v0) * v;
            sh_p(s0(v) + (s1(v) - s0(v)) * u, vv, lift)
        };
        f.add(parent, KIT.sheet(4, 6, 0.003, &sheet), mat, [0.0; 3]);
    };
    patch(
        f,
        brown,
        &|_| -0.97,
        &|t| -0.26 + 0.20 * js_sin(t * 7.0),
        0.56,
        0.88,
        0.0080,
    );
    patch(
        f,
        brown,
        &|t| 0.22 + 0.16 * js_sin(t * 9.0 + 1.0),
        &|_| 0.96,
        0.12,
        0.40,
        0.0080,
    );
    patch(
        f,
        dark,
        &|_| -0.96,
        &|t| -0.40 + 0.22 * js_sin(t * 6.0 + 2.0),
        0.14,
        0.34,
        0.0082,
    );
    patch(
        f,
        dark,
        &|t| 0.36 + 0.18 * js_sin(t * 8.0),
        &|_| 0.95,
        0.62,
        0.78,
        0.0082,
    );
    // the hide rim
    for s in [-1.0, 1.0] {
        let pts: Vec<V3> = (0..=12u32)
            .map(|i| sh_p(s, 0.004 + (f64::from(i) / 12.0) * 0.992, 0.001))
            .collect();
        f.add(
            parent,
            KIT.tube(&pts, 0.0068, 0.0068, 5, 18),
            dark,
            [0.0; 3],
        );
    }
    // a plaited strip in the owner colour with leather lacing
    let lace = |u: f64, v: f64| {
        let vv = 0.07 + v * 0.86;
        let x = (u - 0.5) * 0.040;
        [x, (vv - 0.5) * 2.0 * SH_HH, sh_z(x, 0.0105)]
    };
    f.add(parent, KIT.sheet(3, 14, 0.004, &lace), owner, [0.0; 3]);
    for i in 0..10u32 {
        let y = -0.140 + f64::from(i) * 0.031;
        f.add_r(
            parent,
            KIT.flat(0.052, 0.011, 0.005),
            if i % 2 != 0 { dark } else { leather },
            [0.0, y, sh_z(0.0, 0.0135)],
            [0.0, 0.0, if i % 2 != 0 { 0.20 } else { -0.20 }],
        );
        for s in [-1.0, 1.0] {
            f.add(
                parent,
                KIT.ball(0.0055, 0.0075, 0.0040, 6, 4),
                cream,
                [s * 0.030, y, sh_z(0.030, 0.0105)],
            );
        }
    }
    // back: the stick, the bindings, the grip
    f.add(
        parent,
        KIT.tube(
            &[[0.0, -SH_HH - 0.012, -0.014], [0.0, SH_HH + 0.014, -0.014]],
            0.0085,
            0.0078,
            7,
            1,
        ),
        wood,
        [0.0; 3],
    );
    let geo = KIT.ball(0.012, 0.014, 0.012, 8, 6);
    let mat = f.mat(FUR, 0.95);
    f.add(parent, geo, mat, [0.0, SH_HH + 0.018, -0.014]);
    for i in 0..7u32 {
        let a = (f64::from(i) / 7.0) * PI * 2.0;
        let geo = KIT.lock(
            &[
                [0.0, 0.0, 0.0],
                [js_sin(a) * 0.012, -0.020, js_cos(a) * 0.010],
                [js_sin(a) * 0.015, -0.040, js_cos(a) * 0.012],
            ],
            0.0085,
            0.6,
            None,
            5,
            4,
        );
        let mat = if i % 2 != 0 { cream } else { f.mat(FUR, 0.95) };
        f.add(parent, geo, mat, [0.0, -SH_HH - 0.004, -0.014]);
    }
    for y in [-0.095, 0.095] {
        f.add_r(
            parent,
            KIT.ring(0.0105, 0.0045, 5, 10),
            leather,
            [0.0, y, -0.014],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    f.add(
        parent,
        KIT.tube(
            &[
                [0.0, -0.052, -0.016],
                [0.0, -0.038, -0.043],
                [0.0, 0.038, -0.043],
                [0.0, 0.052, -0.016],
            ],
            0.0082,
            0.0082,
            7,
            10,
        ),
        leather,
        [0.0; 3],
    );
}

/// `buildZuluJavelineerOpus5`.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_zulu_javelineer_opus5(owner_color: u32) -> UnitModel {
    let mut fig = Fig::new();
    let f = &mut fig;
    let skin = f.mat(SKIN, 0.66);
    let shade = f.mat(SKIN_SHADE, 0.7);
    let owner = f.mat(owner_color, 0.62);
    let white = f.mat(WHITE, 0.85);
    let dark = f.mat(HIDE_DARK, 0.9);
    let brown = f.mat(HIDE_BROWN, 0.88);
    let leather = f.mat(LEATHER, 0.9);
    let fur = f.mat(FUR, 0.95);
    let pelt = f.mat(PELT, 0.9);
    let bone_ = f.mat(BONE, 0.6);
    let (tw, td) = (av::TORSO_W, av::TORSO_D);

    // legs and bare feet (a lunge, left forward)
    let leg_l = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [0.046, 0.205, 0.004],
        [0.066, 0.124, 0.040],
        [0.072, 0.048, 0.050],
    );
    let leg_r = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [-0.046, 0.205, -0.004],
        [-0.066, 0.118, -0.008],
        [-0.078, 0.048, -0.050],
    );
    avatar_foot(&mut f.m, ROOT, skin, 0.074, 0.054, 0.12, 0.0);
    avatar_foot(&mut f.m, ROOT, skin, -0.084, -0.048, -0.55, 0.0);
    let quarter = [PI / 2.0, 0.0, 0.0];
    for l in [&leg_l, &leg_r] {
        let up = l.knee.minus(l.ankle).normalize();
        let at = add_s(l.knee, up, -0.018);
        let cg = f.grp(ROOT, arr(at), NO_ROT);
        align_y(&mut f.m, cg, up);
        f.add_r(cg, KIT.ring(0.036, 0.0080, 4, 12), dark, [0.0; 3], quarter);
        // ox-tail tufts below the knee
        for i in 0..9u32 {
            let a = (f64::from(i) / 9.0) * PI * 2.0;
            let tuft = f.grp(
                cg,
                [js_sin(a) * 0.035, -0.002, js_cos(a) * 0.035],
                [0.0, a, 0.0],
            );
            let geo = KIT.lock(
                &[
                    [0.0, 0.004, 0.0],
                    [0.0, -0.018, 0.010],
                    [0.0, -0.040 - f64::from(i % 3) * 0.005, 0.008],
                ],
                0.0150,
                0.6,
                Some([0.0, 0.0, 1.0]),
                5,
                2,
            );
            f.add(tuft, geo, if i % 3 == 1 { fur } else { white }, [0.0; 3]);
        }
        f.add_r(
            ROOT,
            KIT.ring(0.033, 0.0050, 4, 12),
            owner,
            [l.ankle.x, l.ankle.y + 0.004, l.ankle.z],
            quarter,
        );
        f.add_r(
            ROOT,
            KIT.ring(0.033, 0.0042, 4, 12),
            white,
            [l.ankle.x, l.ankle.y + 0.014, l.ankle.z],
            quarter,
        );
    }

    // bare torso
    f.add(
        ROOT,
        KIT.box_t(tw * 0.94, 0.176, td * 0.96, 0.040, 3, 1.09, 0.90),
        skin,
        [0.0, 0.300, 0.0],
    );
    f.add(
        ROOT,
        KIT.bx(tw * 0.86, 0.060, td * 0.96, 0.024, 2),
        skin,
        [0.0, 0.212, 0.0],
    );
    for s in [-1.0, 1.0] {
        f.add(
            ROOT,
            KIT.box_t(0.082, 0.052, 0.026, 0.020, 2, 1.04, 0.9),
            skin,
            [s * 0.043, 0.342, td * 0.44],
        );
        f.add(
            ROOT,
            KIT.tube(
                &[
                    [s * 0.006, 0.314, td * 0.555],
                    [s * 0.045, 0.309, td * 0.565],
                    [s * 0.078, 0.322, td * 0.50],
                ],
                0.0030,
                0.0030,
                4,
                6,
            ),
            shade,
            [0.0; 3],
        );
        // shoulder blades
        f.add(
            ROOT,
            KIT.tube(
                &[
                    [s * 0.026, 0.360, -td * 0.50],
                    [s * 0.040, 0.326, -td * 0.515],
                    [s * 0.022, 0.300, -td * 0.50],
                ],
                0.0034,
                0.0022,
                4,
                6,
            ),
            shade,
            [0.0; 3],
        );
        for i in 0..2 {
            f.add(
                ROOT,
                KIT.bx(0.030, 0.022, 0.012, 0.0090, 1),
                skin,
                [s * 0.018, 0.282 - f64::from(i) * 0.026, td * 0.445],
            );
        }
    }
    f.add(
        ROOT,
        KIT.tube(
            &[[0.0, 0.306, td * 0.50], [0.0, 0.240, td * 0.49]],
            0.0028,
            0.0028,
            4,
            1,
        ),
        shade,
        [0.0; 3],
    );
    f.add(
        ROOT,
        KIT.tube(
            &[
                [0.0, 0.370, -td * 0.50],
                [0.0, 0.300, -td * 0.485],
                [0.0, 0.240, -td * 0.48],
            ],
            0.0036,
            0.0036,
            4,
            8,
        ),
        shade,
        [0.0; 3],
    );

    // the bead collar
    f.add(
        ROOT,
        band(0.060, 0.056, 0.036, 0.014, 0.014),
        owner,
        [0.0, 0.386, 0.0],
    );
    for i in 0..13u32 {
        let t = f64::from(i) / 12.0;
        let x = -0.068 + t * 0.136;
        let sag = js_sin(t * PI);
        f.add(
            ROOT,
            KIT.ball(0.0090, 0.0090, 0.0070, 5, 4),
            if i % 2 != 0 { white } else { dark },
            [x, 0.380 - sag * 0.022, td * 0.52 + sag * 0.004],
        );
        f.add(
            ROOT,
            KIT.ball(0.0095, 0.0110, 0.0070, 5, 4),
            if i % 3 != 0 { owner } else { white },
            [x * 1.04, 0.364 - sag * 0.030, td * 0.54 + sag * 0.004],
        );
    }
    f.add(
        ROOT,
        KIT.lathe(
            &[
                (0.0005, -0.024),
                (0.012, -0.010),
                (0.010, 0.004),
                (0.0005, 0.008),
            ],
            7,
        ),
        bone_,
        [0.0, 0.314, td * 0.60],
    );

    // the loin dress: belt, front tails, back flap
    f.add(
        ROOT,
        KIT.bx(tw * 0.99, 0.026, td * 1.10, 0.012, 1),
        dark,
        [0.0, 0.206, 0.0],
    );
    for i in 0..11u32 {
        f.add(
            ROOT,
            KIT.ball(0.0062, 0.0062, 0.0050, 5, 4),
            if i % 2 != 0 { owner } else { white },
            [-0.075 + f64::from(i) * 0.015, 0.206, td * 0.57],
        );
    }
    for i in 0..9u32 {
        let x = -0.056 + f64::from(i) * 0.014;
        let len = 0.078 - (f64::from(i) - 4.0).abs() * 0.005;
        f.add(
            ROOT,
            KIT.tube(
                &[
                    [x, 0.196, td * 0.54],
                    [x * 1.08 + 0.004, 0.196 - len * 0.5, td * 0.62],
                    [x * 1.14 - 0.003, 0.196 - len, td * 0.60],
                ],
                0.0072,
                0.0058,
                5,
                6,
            ),
            if i % 3 == 0 { brown } else { fur },
            [0.0; 3],
        );
        f.add(
            ROOT,
            KIT.ball(0.0072, 0.0090, 0.0072, 6, 4),
            if i % 2 != 0 { white } else { bone_ },
            [x * 1.14 - 0.003, 0.190 - len, td * 0.60],
        );
    }
    let flap = |u: f64, vv: f64, lift: f64| -> V3 {
        let t = u * 2.0 - 1.0;
        let x = -t * (0.080 - 0.012 * vv);
        let y = 0.104 + vv * 0.098 - 0.016 * (1.0 - vv) * (1.0 - t * t);
        let z = -td * 0.56 - 0.024 * (1.0 - vv) + 0.010 * t * t - lift;
        [x, y, z]
    };
    let back = |u: f64, vv: f64| flap(u, vv, 0.0);
    f.add(ROOT, KIT.sheet(10, 6, 0.010, &back), brown, [0.0; 3]);
    let lower: Vec<V3> = [0.0, 0.17, 0.33, 0.5, 0.67, 0.83, 1.0]
        .iter()
        .map(|&u| flap(u, 0.04, 0.006))
        .collect();
    f.add(
        ROOT,
        KIT.tube(&lower, 0.0068, 0.0068, 6, 16),
        owner,
        [0.0; 3],
    );
    let upper: Vec<V3> = [0.0, 0.25, 0.5, 0.75, 1.0]
        .iter()
        .map(|&u| flap(u, 0.40, 0.006))
        .collect();
    f.add(
        ROOT,
        KIT.tube(&upper, 0.0038, 0.0038, 5, 10),
        white,
        [0.0; 3],
    );
    for (u, vv) in [(0.28, 0.66), (0.70, 0.72), (0.52, 0.22)] {
        let q = flap(u, vv, 0.006);
        f.add(ROOT, KIT.ball(0.014, 0.011, 0.0035, 7, 5), white, q);
    }
    // fur tassels on the hips
    for s in [-1.0, 1.0] {
        for i in 0..4u32 {
            let geo = KIT.lock(
                &[
                    [0.0, 0.0, 0.0],
                    [s * 0.012, -0.030, 0.0],
                    [s * 0.008, -0.062 - f64::from(i % 2) * 0.010, 0.0],
                ],
                0.013,
                0.6,
                Some([1.0, 0.0, 0.0]),
                5,
                4,
            );
            f.add(
                ROOT,
                geo,
                if i % 2 != 0 { white } else { fur },
                [s * (tw * 0.50), 0.200, -0.026 + f64::from(i) * 0.018],
            );
        }
    }

    // right arm: a spear raised over the shoulder
    let arm_r = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [-av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [-0.178, 0.440, -0.012],
        [-1.0, -0.55, -0.25],
    );
    let j_dir = v(0.03, 0.10, 1.0).normalize();
    avatar_fist(
        &mut f.m,
        ROOT,
        skin,
        shade,
        arm_r.hand,
        j_dir,
        v(-1.0, 0.0, 0.0),
        1.0,
    );
    spear(
        f,
        ROOT,
        add_s(arm_r.hand, j_dir, -0.170),
        add_s(arm_r.hand, j_dir, 0.245),
        0.0085,
    );
    {
        let at = add_s(v(-av::SHOULDER_X, av::SHOULDER_Y, 0.0), arm_r.upper, 0.052);
        let cg = f.grp(ROOT, arr(at), NO_ROT);
        align_y(&mut f.m, cg, arm_r.upper);
        f.add_r(cg, KIT.ring(0.038, 0.0095, 5, 14), owner, [0.0; 3], quarter);
        for i in 0..8u32 {
            let a = (f64::from(i) / 8.0) * PI * 2.0;
            let tuft = f.grp(
                cg,
                [js_sin(a) * 0.037, -0.004, js_cos(a) * 0.037],
                [0.0, a, 0.0],
            );
            let geo = KIT.lock(
                &[[0.0, 0.0, 0.0], [0.0, -0.014, 0.008], [0.0, -0.031, 0.006]],
                0.0130,
                0.6,
                Some([0.0, 0.0, 1.0]),
                5,
                2,
            );
            f.add(tuft, geo, if i % 3 == 1 { fur } else { white }, [0.0; 3]);
        }
        bone(
            &mut f.m,
            ROOT,
            leather,
            arm_r.elbow.lerp(arm_r.hand, 0.58),
            arm_r.elbow.lerp(arm_r.hand, 0.74),
            0.066,
            0.068,
            0.022,
            2,
            1.0,
            0.0,
        );
    }

    // left arm, the shield and three spare spears
    let yaw: f64 = 0.52;
    let sh_n = v(js_sin(yaw), 0.0, js_cos(yaw));
    let arm_l = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [0.164, 0.244, 0.062],
        [1.0, -0.3, -0.55],
    );
    avatar_fist(
        &mut f.m,
        ROOT,
        skin,
        shade,
        arm_l.hand,
        v(0.0, 1.0, 0.0),
        sh_n,
        -1.0,
    );
    bone(
        &mut f.m,
        ROOT,
        leather,
        arm_l.elbow.lerp(arm_l.hand, 0.40),
        arm_l.elbow.lerp(arm_l.hand, 0.66),
        0.066,
        0.068,
        0.022,
        2,
        1.0,
        0.0,
    );
    let sc = add_s(arm_l.hand, sh_n, 0.043);
    let sh = f.grp(ROOT, arr(sc), [0.0, yaw, 0.0]);
    nguni_shield(f, sh, owner);
    // the bundle of spare spears behind the shield
    let bx = 0.050;
    let bz = sh_z(bx, 0.0) - 0.019;
    for (dx, dz) in [(-0.0085, 0.002), (0.0085, 0.002), (0.0, -0.012)] {
        spear(
            f,
            sh,
            v(bx + dx, -0.170, bz + dz),
            v(bx + dx * 1.3, 0.300, bz + dz),
            0.0074,
        );
    }
    for y in [-0.108, 0.200] {
        f.add_r(
            sh,
            KIT.ring(0.0165, 0.0070, 6, 14),
            owner,
            [bx, y, bz - 0.003],
            quarter,
        );
        f.add_r(
            sh,
            KIT.ring(0.0172, 0.0030, 4, 14),
            white,
            [bx, y + 0.009, bz - 0.003],
            quarter,
        );
    }

    // the leopard-fur pauldron and a strap over the chest
    let pad = f.grp(ROOT, [0.132, 0.376, -0.004], [0.0, 0.0, -0.44]);
    f.add(pad, KIT.bx(0.090, 0.042, 0.108, 0.020, 3), pelt, [0.0; 3]);
    f.add(
        pad,
        KIT.bx(0.078, 0.022, 0.114, 0.010, 2),
        dark,
        [0.014, -0.022, 0.0],
    );
    for (x, z, y) in [
        (-0.020, 0.030, 0.021),
        (0.016, 0.016, 0.022),
        (-0.008, -0.012, 0.022),
        (0.022, -0.032, 0.020),
        (-0.024, -0.038, 0.019),
        (0.002, 0.046, 0.018),
        (0.030, 0.042, 0.010),
    ] {
        f.add(pad, KIT.ball(0.0090, 0.0030, 0.0090, 7, 4), dark, [x, y, z]);
    }
    fur_patch(
        &mut f.m,
        pad,
        &[pelt, pelt, white],
        [0.022, -0.012, 0.0],
        [0.030, 0.014, 0.056],
        16,
        0.026,
        5,
        2.0,
        1.1,
    );
    // the strap lies on the torso under the bead collar
    let straps: [[V3; 7]; 2] = [
        [
            [0.098, 0.390, 0.014],
            [0.090, 0.368, 0.044],
            [0.066, 0.328, 0.067],
            [0.028, 0.292, 0.061],
            [-0.028, 0.258, 0.058],
            [-0.068, 0.226, 0.055],
            [-0.084, 0.208, 0.028],
        ],
        [
            [0.098, 0.390, -0.014],
            [0.090, 0.368, -0.042],
            [0.066, 0.328, -0.056],
            [0.028, 0.292, -0.058],
            [-0.028, 0.258, -0.057],
            [-0.068, 0.226, -0.055],
            [-0.084, 0.208, -0.028],
        ],
    ];
    for path in &straps {
        let geo = KIT.tube_f(path, 0.0085, 0.0085, 6, 20, 0.5, Some([0.0, 0.0, 1.0]));
        f.add(ROOT, geo, pelt, [0.0; 3]);
    }

    // head
    let brow = f.mat(HAIR, 0.9);
    let eye_white = f.mat(WHITE, 0.45);
    let dark_eye = f.mat(HAIR, 0.35);
    let lip = f.mat(LIP, 0.6);
    let fs = FaceStyle {
        skin,
        skin_shade: shade,
        brow,
        white: eye_white,
        iris: leather,
        dark: dark_eye,
        lip,
        grin: true,
        lip_half: 0.038,
    };
    let head = avatar_head(&mut f.m, ROOT, &fs, 0.04);
    let (w, d) = (av::HEAD_W, av::HEAD_D);
    let hm = f.mat(HAIR, 0.95);
    for s in [-1.0, 1.0] {
        // white dots under the eyes
        for i in 0..3 {
            let k = f64::from(i);
            f.add(
                head,
                KIT.ball(0.0062, 0.0062, 0.0035, 7, 5),
                white,
                [
                    s * (0.052 + k * 0.016),
                    -0.032 - k * 0.002,
                    d / 2.0 - 0.001 - k * k * 0.0036,
                ],
            );
        }
    }
    // hair: a short crop with tufts, the head ring
    f.add(
        head,
        dome(w / 2.0 + 0.003, d / 2.0 + 0.003, 0.066, 0.052),
        hm,
        [0.0, 0.066, -0.002],
    );
    let nape = |u: f64, vv: f64| -> V3 {
        let t = u * 2.0 - 1.0;
        let [x, z] = outline(w / 2.0 + 0.002, d / 2.0 + 0.002, 0.066, -0.19 * t);
        let y = -0.020 - 0.026 * (1.0 - t * t) + vv * (0.098 + 0.026 * (1.0 - t * t));
        let k = if y < -0.030 {
            0.90 + (y + 0.050) * 4.0
        } else {
            1.0
        };
        [x * k, y, z * k]
    };
    f.add(head, KIT.sheet(14, 4, 0.006, &nape), hm, [0.0; 3]);
    for i in 0..9u32 {
        let [x, z] = outline(
            w / 2.0 + 0.004,
            d / 2.0 + 0.004,
            0.066,
            -0.15 + (f64::from(i) / 8.0) * 0.30,
        );
        let geo = KIT.lock(
            &[
                [0.0, 0.052, 0.0],
                [0.0, 0.012, -0.010],
                [0.006, -0.036 - f64::from(i % 2) * 0.012, 0.004],
            ],
            0.015,
            0.55,
            Some([0.0, 0.0, 1.0]),
            5,
            3,
        );
        let mat = if i % 3 == 1 { f.mat(FUR, 0.95) } else { hm };
        f.add(head, geo, mat, [x, 0.0, z]);
    }
    fur_patch(
        &mut f.m,
        head,
        &[hm],
        [0.0, 0.072, -0.008],
        [0.090, 0.046, 0.078],
        18,
        0.022,
        21,
        1.35,
        0.2,
    );
    let geo = KIT.ring(0.046, 0.0105, 6, 20);
    let mat = f.mat(HAIR, 0.45);
    f.add_r(head, geo, mat, [0.0, 0.121, -0.006], quarter);
    // the fur headband with a bead strip
    f.add(
        head,
        band(w / 2.0 + 0.008, d / 2.0 + 0.009, 0.068, 0.030, 0.012),
        fur,
        [0.0, 0.066, 0.0],
    );
    f.add(
        head,
        band(w / 2.0 + 0.016, d / 2.0 + 0.017, 0.074, 0.008, 0.005),
        owner,
        [0.0, 0.055, 0.0],
    );
    for i in 0..7u32 {
        f.add(
            head,
            KIT.ball(0.0065, 0.0065, 0.0050, 7, 5),
            if i % 2 != 0 { owner } else { white },
            [-0.048 + f64::from(i) * 0.016, 0.068, d / 2.0 + 0.017],
        );
    }
    let wood_fur = f.mat(WOOD, 0.95);
    fur_patch(
        &mut f.m,
        head,
        &[fur, wood_fur],
        [0.0, 0.066, 0.0],
        [w / 2.0 + 0.010, 0.020, d / 2.0 + 0.010],
        10,
        0.020,
        9,
        2.6,
        0.9,
    );
    // leopard ear flaps
    for s in [-1.0, 1.0] {
        f.add_r(
            head,
            KIT.box_t(0.014, 0.078, 0.044, 0.0068, 1, 1.1, 0.75),
            pelt,
            [s * (w / 2.0 + 0.028), 0.012, 0.016],
            [0.0, 0.0, s * 0.10],
        );
        for i in 0..3u32 {
            let k = f64::from(i);
            f.add(
                head,
                KIT.ball(0.0030, 0.0075, 0.0075, 6, 4),
                dark,
                [
                    s * (w / 2.0 + 0.036 - k * 0.003),
                    0.034 - k * 0.022,
                    0.016 + f64::from(i % 2) * 0.010 - 0.005,
                ],
            );
        }
        let geo = KIT.lock(
            &[
                [0.0, 0.0, 0.0],
                [s * 0.004, -0.024, 0.002],
                [s * 0.002, -0.046, 0.0],
            ],
            0.012,
            0.6,
            Some([1.0, 0.0, 0.0]),
            5,
            4,
        );
        f.add(head, geo, white, [s * (w / 2.0 + 0.030), -0.024, 0.016]);
    }
    // crane feathers (white with a black end, the middle one in the owner colour)
    for (x, lean, top, mat) in [
        (-0.052, -0.040, 0.198, white),
        (0.0, 0.0, 0.228, owner),
        (0.052, 0.040, 0.198, white),
    ] {
        let geo = KIT.lock(
            &[
                [x, 0.092, 0.060],
                [x + lean * 0.5, 0.155, 0.052],
                [x + lean, top, 0.018],
            ],
            0.020,
            0.28,
            Some([0.0, 0.0, 1.0]),
            7,
            9,
        );
        f.add(head, geo, mat, [0.0; 3]);
        let geo = KIT.lock(
            &[
                [x + lean * 0.80, top - 0.040, 0.035],
                [x + lean * 0.93, top - 0.016, 0.026],
                [x + lean * 1.06, top + 0.012, 0.012],
            ],
            0.015,
            0.45,
            Some([0.0, 0.0, 1.0]),
            6,
            5,
        );
        f.add(head, geo, dark, [0.0; 3]);
        f.add(
            head,
            KIT.cyl(0.008, 0.010, 0.022, 7, false),
            leather,
            [x, 0.096, 0.060],
        );
    }

    finish_unit(&mut fig.m);
    fig.m
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. Taran
// ═══════════════════════════════════════════════════════════════════════════

const KT_WOOD: u32 = 0x8a5a30;
const KT_WOOD_DK: u32 = 0x5c3a20;
const KT_WOOD_END: u32 = 0xd0a266;
const KT_CHAR: u32 = 0x241a14;
const KT_ROPE: u32 = 0xc9a86a;
const KT_THONG: u32 = 0x5a3a22;
const KT_HIDE_A: u32 = 0xa8713f;
const KT_HIDE_B: u32 = 0x8a5630;
const KT_HIDE_C: u32 = 0xc0915a;
const KT_STONE: u32 = 0x8b8d84;
const KT_STONE_DK: u32 = 0x5f6259;
const KT_CREAM: u32 = 0xe6dcc0;

/// A round log with light cross-sections (rings) at both ends.
fn pole(f: &mut Fig, parent: NodeId, a: V3, b: V3, r: f64, mat: Option<MatId>) {
    let (a, b) = (v3(a), v3(b));
    let dir = b.minus(a);
    let len = fixed(dir.length(), 4);
    let g = f.grp(parent, arr(a), NO_ROT);
    align_y(&mut f.m, g, dir);
    let bark = match mat {
        Some(m) => m,
        None => f.mat(KT_WOOD, 0.92),
    };
    f.add(
        g,
        KIT.cyl(r * 0.94, r, len, 9, true),
        bark,
        [0.0, len / 2.0, 0.0],
    );
    let quarter = [PI / 2.0, 0.0, 0.0];
    for (y, rr) in [(0.0, r), (len, r * 0.94)] {
        let geo = KIT.cyl(rr * 0.98, rr * 0.98, 0.004, 9, false);
        let mat = f.mat(KT_WOOD_END, 0.85);
        f.add(g, geo, mat, [0.0, y, 0.0]);
        let geo = KIT.ring(rr * 0.52, rr * 0.11, 3, 9);
        let mat = f.mat(KT_WOOD_DK, 0.9);
        let dy = if y != 0.0 { 0.0022 } else { -0.0022 };
        f.add_r(g, geo, mat, [0.0, y + dy, 0.0], quarter);
        f.add_r(
            g,
            KIT.ring(rr * 0.96, rr * 0.14, 4, 9),
            bark,
            [0.0, y, 0.0],
            quarter,
        );
    }
}

/// A thong lashing: coils around `axis` and a cross on top.
fn lashing(f: &mut Fig, parent: NodeId, at: V3, axis: V3, r: f64) {
    let g = f.grp(parent, at, NO_ROT);
    align_y(&mut f.m, g, v3(axis));
    let rope = f.mat(KT_ROPE, 0.95);
    for i in -1i32..=1 {
        f.add_r(
            g,
            KIT.ring(r, 0.0052, 5, 12),
            rope,
            [0.0, f64::from(i) * 0.0095, 0.0],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    let geo = KIT.ring(r + 0.003, 0.0040, 4, 12);
    let mat = f.mat(KT_THONG, 0.95);
    f.add_r(g, geo, mat, [0.0; 3], [PI / 2.0, 0.55, 0.0]);
}

/// `buildBatteringRamOpus5`.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_battering_ram_opus5(owner_color: u32) -> UnitModel {
    let mut fig = Fig::new();
    let f = &mut fig;
    let owner = f.mat(owner_color, 0.65);
    let wood = f.mat(KT_WOOD, 0.92);
    let wood_dk = f.mat(KT_WOOD_DK, 0.92);
    let end = f.mat(KT_WOOD_END, 0.85);
    let rope = f.mat(KT_ROPE, 0.95);
    let thong = f.mat(KT_THONG, 0.95);
    let cream = f.mat(KT_CREAM, 0.9);
    let hides = [
        f.mat(KT_HIDE_A, 0.92),
        f.mat(KT_HIDE_B, 0.92),
        f.mat(KT_HIDE_C, 0.92),
    ];
    let stone = f.mat_m(KT_STONE, 0.65, 0.05);
    let stone_dk = f.mat_m(KT_STONE_DK, 0.75, 0.05);
    let rx = 0.124;
    let quarter = [PI / 2.0, 0.0, 0.0];

    // skids with raised prows and cross beams
    for s in [-1.0, 1.0] {
        let x = s * rx;
        f.add(
            ROOT,
            KIT.tube(
                &[
                    [x, 0.026, -0.205],
                    [x, 0.025, -0.060],
                    [x, 0.025, 0.110],
                    [x, 0.034, 0.172],
                    [x, 0.070, 0.212],
                    [x, 0.122, 0.222],
                ],
                0.025,
                0.019,
                9,
                22,
            ),
            wood_dk,
            [0.0; 3],
        );
        f.add_r(
            ROOT,
            KIT.cyl(0.021, 0.021, 0.006, 9, false),
            end,
            [x, 0.026, -0.211],
            quarter,
        );
        f.add(
            ROOT,
            KIT.ball(0.022, 0.022, 0.022, 9, 6),
            end,
            [x, 0.126, 0.222],
        );
        for z in [-0.145, -0.015, 0.110] {
            lashing(f, ROOT, [x, 0.044, z], [1.0, 0.0, 0.0], 0.022);
        }
    }
    for z in [-0.145, -0.015, 0.110] {
        pole(f, ROOT, [-0.162, 0.056, z], [0.162, 0.056, z], 0.0165, None);
    }
    pole(
        f,
        ROOT,
        [-0.150, 0.096, 0.205],
        [0.150, 0.096, 0.205],
        0.0130,
        None,
    );

    // trestles and the ridge beam
    for z in [-0.145, 0.100] {
        for s in [-1.0, 1.0] {
            pole(
                f,
                ROOT,
                [s * 0.134, 0.040, z + s * 0.008],
                [-s * 0.030, 0.386, z + s * 0.008],
                0.0175,
                None,
            );
            lashing(
                f,
                ROOT,
                [s * 0.126, 0.058, z + s * 0.008],
                [-s * 0.45, 0.9, 0.0],
                0.022,
            );
        }
        lashing(f, ROOT, [0.0, 0.324, z], [0.0, 0.0, 1.0], 0.031);
    }
    pole(
        f,
        ROOT,
        [0.0, 0.342, -0.185],
        [0.0, 0.342, 0.135],
        0.0185,
        Some(wood_dk),
    );
    for s in [-1.0, 1.0] {
        pole(
            f,
            ROOT,
            [s * 0.120, 0.082, -0.145],
            [s * 0.056, 0.222, 0.100],
            0.0105,
            None,
        );
        pole(
            f,
            ROOT,
            [s * 0.090, 0.160, -0.150],
            [s * 0.090, 0.160, 0.108],
            0.0100,
            None,
        );
    }

    // the ram log on ropes (local +Y = forward, +Z)
    let (ly, lr) = (0.158, 0.047);
    let log = f.grp(ROOT, [0.0, ly, 0.0], [PI / 2.0, 0.0, 0.0]);
    f.add(
        log,
        KIT.cyl(lr * 0.98, lr * 0.90, 0.390, 14, true),
        wood,
        [0.0, 0.015, 0.0],
    );
    f.add(
        log,
        KIT.cyl(lr * 0.89, lr * 0.89, 0.006, 14, false),
        end,
        [0.0, -0.180, 0.0],
    );
    f.add_r(
        log,
        KIT.ring(lr * 0.56, 0.0044, 3, 16),
        wood_dk,
        [0.0, -0.184, 0.0],
        quarter,
    );
    f.add_r(
        log,
        KIT.ring(lr * 0.26, 0.0040, 3, 12),
        wood_dk,
        [0.0, -0.184, 0.0],
        quarter,
    );
    f.add_r(
        log,
        KIT.ring(lr * 0.89, 0.0070, 4, 16),
        wood_dk,
        [0.0, -0.176, 0.0],
        quarter,
    );
    let mut rand = Rng::new(41);
    for i in 0..22u32 {
        // plates of bark
        let a = f64::from(i) * 2.39996;
        let y = -0.15 + rand.next_f64() * 0.31;
        f.add_r(
            log,
            KIT.bx(0.014, 0.052, 0.008, 0.0038, 1),
            wood_dk,
            [js_sin(a) * lr * 0.95, y, js_cos(a) * lr * 0.95],
            [0.0, a, 0.0],
        );
    }
    for (a, y) in [(1.9, -0.10), (-1.2, 0.03), (2.8, 0.12), (-2.4, -0.06)] {
        let st = f.grp(
            log,
            [js_sin(a) * lr * 0.9, y, js_cos(a) * lr * 0.9],
            [0.0, a, 0.0],
        );
        f.add_r(
            st,
            KIT.cyl(0.010, 0.016, 0.030, 8, false),
            wood_dk,
            [0.0, 0.0, 0.012],
            quarter,
        );
        f.add_r(
            st,
            KIT.cyl(0.0095, 0.0095, 0.004, 8, false),
            end,
            [0.0, 0.0, 0.028],
            quarter,
        );
    }
    // the charred head and a stone wedge on thongs
    let char_ = f.mat(KT_CHAR, 0.95);
    f.add(
        log,
        KIT.cyl(lr * 1.07, lr * 1.00, 0.066, 14, false),
        char_,
        [0.0, 0.215, 0.0],
    );
    f.add(
        log,
        KIT.lathe(
            &[
                (0.001, 0.0),
                (0.052, 0.004),
                (0.050, 0.030),
                (0.032, 0.066),
                (0.001, 0.088),
            ],
            7,
        ),
        stone,
        [0.0, 0.240, 0.0],
    );
    for (x, y, z, r) in [
        (0.030, 0.270, 0.020, 0.018),
        (-0.028, 0.262, -0.022, 0.020),
        (-0.014, 0.292, 0.020, 0.014),
    ] {
        f.add_r(
            log,
            KIT.rock(r, r * 1.3, r),
            stone_dk,
            [x, y, z],
            [0.4, x * 20.0, 0.0],
        );
    }
    for i in 0..4 {
        let a = (f64::from(i) / 4.0) * PI * 2.0 + 0.4;
        let geo = KIT.tube(
            &[
                [js_sin(a) * lr * 1.10, 0.190, js_cos(a) * lr * 1.10],
                [js_sin(a + 0.5) * 0.056, 0.248, js_cos(a + 0.5) * 0.056],
                [js_sin(a + 1.1) * 0.038, 0.292, js_cos(a + 1.1) * 0.038],
            ],
            0.0052,
            0.0046,
            5,
            8,
        );
        f.add(log, geo, rope, [0.0; 3]);
    }
    for y in [0.196, 0.238] {
        f.add_r(
            log,
            KIT.ring(lr * 1.09, 0.0064, 5, 18),
            rope,
            [0.0, y, 0.0],
            quarter,
        );
    }
    // bindings in the owner colour
    for y in [0.160, -0.140] {
        f.add(
            log,
            KIT.cyl(lr * 1.06, lr * 1.06, 0.024, 16, true),
            owner,
            [0.0, y, 0.0],
        );
        for s in [-1.0, 1.0] {
            f.add_r(
                log,
                KIT.ring(lr * 1.06, 0.0046, 4, 18),
                cream,
                [0.0, y + s * 0.013, 0.0],
                quarter,
            );
        }
    }
    // slings: loops around the log and ropes to the ridge
    for z in [-0.082, 0.064] {
        for i in 0..2 {
            f.add(
                ROOT,
                KIT.ring(lr + 0.004, 0.0055, 5, 18),
                rope,
                [0.0, ly, z + f64::from(i) * 0.011],
            );
        }
        for s in [-1.0, 1.0] {
            f.add(
                ROOT,
                KIT.tube(
                    &[
                        [s * (lr + 0.002), ly + 0.012, z + 0.005],
                        [s * 0.012, 0.338, z + 0.005],
                    ],
                    0.0060,
                    0.0060,
                    6,
                    1,
                ),
                rope,
                [0.0; 3],
            );
        }
        lashing(f, ROOT, [0.0, 0.342, z + 0.005], [0.0, 0.0, 1.0], 0.024);
    }

    // the hide roof: three overlapping sheets a side, owner stripes
    let roof_p = |s: f64, z: f64, vv: f64, lift: f64| -> V3 {
        let x = s * (0.150 - 0.142 * vv);
        let y = 0.262 + 0.124 * vv + lift + 0.008 * js_sin(vv * PI);
        [x, y, z]
    };
    let panels = [(-0.180, -0.072), (-0.080, 0.028), (0.020, 0.122)];
    for s in [-1.0, 1.0] {
        for (k, &(z0, z1)) in (0u32..).zip(panels.iter()) {
            let kf = f64::from(k);
            let lift = kf * 0.0045;
            let sheet = |u: f64, vv: f64| -> V3 {
                let z = if s > 0.0 {
                    z1 - u * (z1 - z0)
                } else {
                    z0 + u * (z1 - z0)
                };
                let ragged = (1.0 - vv) * (1.0 - vv) * 0.022 * js_sin(u * PI * 3.0 + kf).abs();
                let q = roof_p(s, z, vv, lift);
                [q[0] + s * ragged * 0.7, q[1] - ragged * 0.6, q[2]]
            };
            let hide = hides[((k + if s > 0.0 { 0 } else { 1 }) % 3) as usize];
            f.add(ROOT, KIT.sheet(9, 5, 0.010, &sheet), hide, [0.0; 3]);
            // a painted chevron in the owner colour
            let mid = (z0 + z1) / 2.0;
            let stripe = |u: f64, vv: f64| -> V3 {
                let w = 0.10 + vv * 0.80;
                let zz = mid
                    + (if s > 0.0 { -1.0 } else { 1.0 }) * (u - 0.5) * 0.034
                    + 0.020 * (w - 0.5).abs()
                    - 0.006;
                roof_p(s, zz, w, lift + 0.0085)
            };
            f.add(ROOT, KIT.sheet(4, 8, 0.004, &stripe), owner, [0.0; 3]);
            for i in 0..5 {
                // stitches along the edge of the sheet
                let q = roof_p(s, z1 - 0.008, 0.12 + f64::from(i) * 0.19, lift + 0.008);
                f.add_r(
                    ROOT,
                    KIT.flat(0.006, 0.006, 0.022),
                    thong,
                    q,
                    [0.0, 0.0, -s * 0.72],
                );
            }
        }
        pole(
            f,
            ROOT,
            [s * 0.148, 0.260, -0.186],
            [s * 0.148, 0.260, 0.128],
            0.0100,
            None,
        );
        for i in 0..4u32 {
            let z = -0.150 + f64::from(i) * 0.086;
            f.add(
                ROOT,
                KIT.tube(
                    &[
                        [s * 0.146, 0.262, z],
                        [s * 0.158, 0.228, z + 0.006],
                        [s * 0.154, 0.196, z],
                    ],
                    0.0048,
                    0.0035,
                    5,
                    6,
                ),
                thong,
                [0.0; 3],
            );
            f.add(
                ROOT,
                KIT.rock(0.012, 0.017, 0.012),
                if i % 2 != 0 { stone_dk } else { stone },
                [s * 0.154, 0.186, z],
            );
        }
    }
    pole(
        f,
        ROOT,
        [0.0, 0.400, -0.190],
        [0.0, 0.400, 0.132],
        0.0130,
        None,
    );
    for i in 0..4 {
        lashing(
            f,
            ROOT,
            [0.0, 0.396, -0.150 + f64::from(i) * 0.084],
            [0.0, 0.0, 1.0],
            0.017,
        );
    }
    for i in 0..11u32 {
        let z = -0.166 + f64::from(i) * 0.028;
        for s in [-1.0, 1.0] {
            let geo = KIT.lock(
                &[
                    [0.0, 0.0, 0.0],
                    [s * 0.018, -0.006, 0.002],
                    [s * 0.034, -0.026, 0.0],
                ],
                0.012,
                0.5,
                Some([0.0, 1.0, 0.0]),
                5,
                4,
            );
            f.add(
                ROOT,
                geo,
                if i % 2 != 0 { hides[2] } else { hides[1] },
                [s * 0.008, 0.404, z],
            );
        }
    }
    // side drapes in the owner colour with trim and fringes
    for s in [-1.0, 1.0] {
        let drape = |u: f64, vv: f64| -> V3 {
            let z = if s > 0.0 {
                0.060 - u * 0.170
            } else {
                -0.110 + u * 0.170
            };
            [
                s * (0.156 + 0.006 * js_sin(u * PI * 3.0) * (1.0 - vv)),
                0.176 + vv * 0.086,
                z,
            ]
        };
        f.add(ROOT, KIT.sheet(9, 3, 0.008, &drape), owner, [0.0; 3]);
        let trim: Vec<V3> = [0.0, 0.25, 0.5, 0.75, 1.0]
            .iter()
            .map(|&u| {
                let q = drape(u, 0.12);
                [q[0] + s * 0.006, q[1], q[2]]
            })
            .collect();
        f.add(
            ROOT,
            KIT.tube(&trim, 0.0044, 0.0044, 5, 12),
            cream,
            [0.0; 3],
        );
        for i in 0..9u32 {
            let q = drape(f64::from(i) / 8.0, 0.0);
            f.add(
                ROOT,
                KIT.tube(&[[0.0, 0.0, 0.0], [0.0, -0.028, 0.0]], 0.0050, 0.0030, 4, 1),
                rope,
                q,
            );
        }
        f.add_r(
            ROOT,
            KIT.flat(0.006, 0.034, 0.034),
            cream,
            [s * 0.164, 0.222, -0.025],
            [PI / 4.0, 0.0, 0.0],
        );
        f.add_r(
            ROOT,
            KIT.flat(0.007, 0.018, 0.018),
            thong,
            [s * 0.166, 0.222, -0.025],
            [PI / 4.0, 0.0, 0.0],
        );
    }

    // push poles and pull ropes
    for s in [-1.0, 1.0] {
        pole(
            f,
            ROOT,
            [s * 0.078, 0.074, -0.140],
            [s * 0.096, 0.150, -0.250],
            0.0120,
            None,
        );
        lashing(
            f,
            ROOT,
            [s * 0.079, 0.078, -0.146],
            [s * 0.1, 0.6, -0.8],
            0.017,
        );
        f.add(
            ROOT,
            KIT.tube(
                &[
                    [s * 0.124, 0.096, 0.215],
                    [s * 0.130, 0.040, 0.252],
                    [s * 0.100, 0.010, 0.272],
                    [s * 0.060, 0.008, 0.256],
                    [s * 0.040, 0.008, 0.280],
                ],
                0.0065,
                0.0065,
                6,
                20,
            ),
            rope,
            [0.0; 3],
        );
        f.add_r(
            ROOT,
            KIT.ring(0.022, 0.0065, 5, 14),
            rope,
            [s * 0.040, 0.008, 0.280],
            quarter,
        );
    }
    pole(
        f,
        ROOT,
        [-0.128, 0.150, -0.250],
        [0.128, 0.150, -0.250],
        0.0110,
        None,
    );

    // a pennant on the rear mast
    pole(
        f,
        ROOT,
        [0.0, 0.335, -0.188],
        [0.0, 0.610, -0.188],
        0.0090,
        Some(wood_dk),
    );
    f.add(
        ROOT,
        KIT.ball(0.016, 0.018, 0.016, 9, 7),
        stone,
        [0.0, 0.620, -0.188],
    );
    pole(
        f,
        ROOT,
        [-0.006, 0.590, -0.184],
        [0.128, 0.590, -0.184],
        0.0055,
        Some(wood_dk),
    );
    let flag = |u: f64, vv: f64| -> V3 {
        let x = 0.010 + u * 0.110;
        let drop = if vv < 0.5 {
            0.030 * (1.0 - (u * 2.0 - 1.0).abs()) * (1.0 - vv * 2.0)
        } else {
            0.0
        };
        [
            x,
            0.482 + vv * 0.104 + drop,
            -0.184 + 0.012 * js_sin(u * PI * 2.0) * (1.0 - vv * 0.6),
        ]
    };
    f.add(ROOT, KIT.sheet(10, 6, 0.006, &flag), owner, [0.0; 3]);
    for s in [-1.0, 1.0] {
        let q = flag(0.5, 0.64);
        f.add_r(
            ROOT,
            KIT.flat(0.030, 0.030, 0.004),
            cream,
            [q[0], q[1], q[2] + s * 0.005],
            [0.0, 0.0, PI / 4.0],
        );
        f.add_r(
            ROOT,
            KIT.flat(0.014, 0.014, 0.004),
            owner,
            [q[0], q[1], q[2] + s * 0.007],
            [0.0, 0.0, PI / 4.0],
        );
    }

    // loose stone wedges by the skids
    for (x, z, r) in [(0.066, -0.200, 0.020), (-0.050, -0.212, 0.016)] {
        f.add_r(
            ROOT,
            KIT.rock(r, r * 0.8, r * 1.2),
            stone_dk,
            [x, r * 1.05, z],
            [0.0, x * 9.0, 0.0],
        );
    }
    finish_unit(&mut fig.m);
    fig.m
}
