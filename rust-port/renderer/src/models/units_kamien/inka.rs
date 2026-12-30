//! `kamien-inka-opus5.ts` (`a3e12ef35`): Wojownik z maczugą (Chaska) and
//! Oszczepnik (Estólica) in the G2 avatar style ([`super::avatar_g2`]).

use std::f64::consts::PI;
use std::sync::Arc;

use super::avatar_g2::{
    add, align_y, av, avatar_arm, avatar_fist, avatar_foot, avatar_head, avatar_leg, band, bone,
    dome, finish_unit, fur_patch, grp, FaceStyle, Palette, Rng, KIT, NO_ROT, V3,
};
use super::three::{add_s, fixed, js_pow, v, v3};
use crate::geom::Vec3;
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::scene::{Geometry, ROOT};

const SKIN: u32 = 0xc8875a;
const SKIN_SHADE: u32 = 0xa8663f;
const SKIN_YOUNG: u32 = 0xd69a66;
const SKIN_Y_SH: u32 = 0xb4764a;
const HAIR: u32 = 0x231a15;
const HAIR_HI: u32 = 0x46342a;
const COCHINEAL: u32 = 0xb52a30;
const OCHRE: u32 = 0xd39a2c;
const CREAM: u32 = 0xe8dcc0;
const BROWN_DK: u32 = 0x4a3324;
const INDIGO: u32 = 0x2e4a72;
const TEAL: u32 = 0x2a9d8f;
const STONE: u32 = 0x8a8c80;
const STONE_DK: u32 = 0x646a62;
const OBSIDIAN: u32 = 0x2a2430;
const CHONTA: u32 = BROWN_DK;
const WOOD: u32 = 0x8a6238;
const WOOD_LT: u32 = 0xc29a58;
const LEATHER: u32 = 0x7a5230;
const LEATHER_DK: u32 = 0x46301c;
const BONE: u32 = CREAM;
const SPONDYLUS: u32 = 0xe0602c;
const FEATHER: u32 = 0xf6f2e8;
const EYE_WHITE: u32 = FEATHER;
const IRIS: u32 = LEATHER_DK;
const EYE_DK: u32 = HAIR;
const LIP: u32 = LEATHER;

/// The figure being built: tree and palette (`Ctx`).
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

    /// `p.m(color, roughness)` (metalness 0.02).
    fn mat(&mut self, color: u32, roughness: f64) -> MatId {
        self.p.m_full(&mut self.m, color, roughness, 0.02)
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

fn face(f: &mut Fig, skin: u32, shade: u32, grin: bool) -> FaceStyle {
    FaceStyle {
        skin: f.mat(skin, 0.72),
        skin_shade: f.mat(shade, 0.76),
        brow: f.mat(HAIR, 0.9),
        white: f.mat(EYE_WHITE, 0.45),
        iris: f.mat(IRIS, 0.4),
        dark: f.mat(EYE_DK, 0.35),
        // at the grimace the lips are in the shade of the skin
        lip: if grin {
            f.mat(shade, 0.76)
        } else {
            f.mat(LIP, 0.6)
        },
        grin,
        lip_half: 0.030,
    }
}

/// The sandal `usuta`: sole and thongs over the instep and ankle.
fn sandal(f: &mut Fig, skin: MatId, x: f64, z: f64, yaw: f64, ankle: Vec3) {
    let foot = avatar_foot(&mut f.m, ROOT, skin, x, z, yaw, 0.010);
    let sole = f.mat(LEATHER_DK, 0.9);
    let strap = f.mat(LEATHER, 0.85);
    f.add(
        foot,
        KIT.bx(0.086, 0.014, 0.128, 0.007, 1),
        sole,
        [0.0, -0.003, 0.018],
    );
    f.add(
        foot,
        KIT.bx(0.082, 0.010, 0.014, 0.004, 1),
        strap,
        [0.0, 0.042, 0.038],
    );
    f.add(
        foot,
        KIT.bx(0.008, 0.040, 0.012, 0.003, 1),
        strap,
        [0.038, 0.022, 0.038],
    );
    f.add(
        foot,
        KIT.bx(0.008, 0.040, 0.012, 0.003, 1),
        strap,
        [-0.038, 0.022, 0.038],
    );
    f.add(
        foot,
        KIT.tube(
            &[
                [0.0, 0.046, 0.040],
                [0.0, 0.047, 0.062],
                [0.0, 0.020, 0.078],
            ],
            0.005,
            0.004,
            5,
            4,
        ),
        strap,
        [0.0; 3],
    );
    f.add_r(
        ROOT,
        KIT.ring(0.036, 0.0065, 5, 14),
        strap,
        [ankle.x, ankle.y + 0.010, ankle.z],
        [PI / 2.0, 0.0, 0.0],
    );
}

/// A ring around a limb at `at`, perpendicular to `dir`.
fn cuff(f: &mut Fig, mat: MatId, at: Vec3, dir: Vec3, r: f64, t: f64) {
    let g = f.grp(ROOT, [at.x, at.y, at.z], NO_ROT);
    align_y(&mut f.m, g, dir);
    f.add_r(
        g,
        KIT.ring(r, t, 5, 14),
        mat,
        [0.0; 3],
        [PI / 2.0, 0.0, 0.0],
    );
}

/// Fringes: short cords hanging from points between `from` and `to`.
#[allow(clippy::too_many_arguments)]
fn fringe(f: &mut Fig, parent: NodeId, mat: MatId, from: V3, to: V3, n: u32, len: f64, r: f64) {
    let geo = KIT.tube(
        &[
            [0.0, 0.0, 0.0],
            [0.0012, -len * 0.55, 0.002],
            [0.0, -len, 0.0],
        ],
        r,
        r * 0.55,
        4,
        2,
    );
    for i in 0..n {
        let t = if n == 1 {
            0.5
        } else {
            f64::from(i) / f64::from(n - 1)
        };
        f.add(
            parent,
            Arc::clone(&geo),
            mat,
            [
                from[0] + (to[0] - from[0]) * t,
                from[1] + (to[1] - from[1]) * t,
                from[2] + (to[2] - from[2]) * t,
            ],
        );
    }
}

/// A spear / dart: shaft, obsidian point, fletching.
fn dart(f: &mut Fig, tail: Vec3, tip: Vec3, fletch: bool, fletch_color: u32) {
    let dir = tip.minus(tail);
    let len = fixed(dir.length(), 4);
    let g = f.grp(ROOT, [tail.x, tail.y, tail.z], NO_ROT);
    align_y(&mut f.m, g, dir);
    let geo = KIT.tube(
        &[[0.0, 0.0, 0.0], [0.0, len - 0.050, 0.0]],
        0.0075,
        0.0068,
        7,
        1,
    );
    let mat = f.mat(WOOD_LT, 0.8);
    f.add(g, geo, mat, [0.0; 3]);
    let geo = KIT.cyl(0.0105, 0.0105, 0.022, 8, false);
    let mat = f.mat(LEATHER_DK, 0.9);
    f.add(g, geo, mat, [0.0, len - 0.052, 0.0]);
    let geo = KIT.cyl(0.0095, 0.0095, 0.006, 8, false);
    let mat = f.mat(BONE, 0.7);
    f.add(g, geo, mat, [0.0, len - 0.066, 0.0]);
    let geo = KIT.lathe(
        &[
            (0.001, 0.0),
            (0.012, 0.004),
            (0.0185, 0.018),
            (0.011, 0.040),
            (0.0005, 0.062),
        ],
        6,
    );
    let mat = f.p.m_full(&mut f.m, OBSIDIAN, 0.28, 0.15);
    f.add(g, geo, mat, [0.0, len - 0.045, 0.0]);
    if fletch {
        let fm = f.mat(fletch_color, 0.9);
        let wm = f.mat(FEATHER, 0.9);
        for i in 0..3u32 {
            let vane = f.grp(
                g,
                [0.0, 0.012, 0.0],
                [0.0, (f64::from(i) * PI * 2.0) / 3.0, 0.0],
            );
            let geo = KIT.lock(
                &[[0.0, 0.0, 0.006], [0.0, 0.026, 0.018], [0.0, 0.060, 0.008]],
                0.010,
                0.2,
                Some([1.0, 0.0, 0.0]),
                5,
                5,
            );
            f.add(vane, geo, if i == 0 { wm } else { fm }, [0.0; 3]);
        }
        let geo = KIT.cyl(0.0095, 0.0095, 0.010, 8, false);
        let mat = f.mat(COCHINEAL, 0.85);
        f.add(g, geo, mat, [0.0, 0.074, 0.0]);
    }
}

/// A necklace of spondylus and bone beads.
fn necklace(f: &mut Fig, z: f64, y: f64) {
    let a = f.mat(SPONDYLUS, 0.55);
    let b = f.mat(BONE, 0.65);
    for i in 0..11u32 {
        let t = f64::from(i) / 10.0;
        let x = -0.058 + t * 0.116;
        let sag = js_sin(t * PI);
        f.add(
            ROOT,
            KIT.ball(0.0085, 0.0085, 0.007, 6, 5),
            if i % 2 != 0 { b } else { a },
            [x, y - sag * 0.032, z + sag * 0.004],
        );
    }
    f.add(
        ROOT,
        KIT.lathe(
            &[
                (0.0005, -0.026),
                (0.014, -0.008),
                (0.010, 0.004),
                (0.0005, 0.008),
            ],
            7,
        ),
        a,
        [0.0, y - 0.042, z + 0.005],
    );
}

/// Hair: a black mass at the back and sides and strands (head frame).
fn hair_base(f: &mut Fig, head: NodeId, seed: u32, back_len: f64) {
    let (h, w, d) = (av::HEAD_H, av::HEAD_W, av::HEAD_D);
    let hm = f.mat(HAIR, 0.92);
    let hi = f.mat(HAIR_HI, 0.92);
    f.add(
        head,
        KIT.bx(w * 1.05, h * 0.74, d * 0.58, 0.052, 3),
        hm,
        [0.0, h * 0.11, -d * 0.25],
    );
    f.add(
        head,
        dome(w * 0.515, d * 0.505, 0.066, 0.052),
        hm,
        [0.0, h * 0.27, -0.004],
    );
    let mut rand = Rng::new(seed);
    for i in 0..11u32 {
        let t = f64::from(i) / 10.0;
        let x = -w * 0.46 + t * w * 0.92;
        let z = -d * 0.50 - js_sin(t * PI) * 0.010 + 0.006;
        let l = back_len * (0.85 + rand.next_f64() * 0.3);
        let geo = KIT.lock(
            &[
                [x * 0.9, h * 0.18, z + 0.004],
                [x, -h * 0.18, z - 0.012],
                [x * 1.04, -h * 0.18 - l, z + 0.002],
            ],
            0.020,
            0.55,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        );
        f.add(head, geo, if i % 3 == 1 { hi } else { hm }, [0.0; 3]);
    }
    for s in [-1.0, 1.0] {
        for i in 0..3u32 {
            let k = f64::from(i);
            let z = 0.030 - k * 0.030;
            let geo = KIT.lock(
                &[
                    [s * w * 0.48, h * 0.34, z],
                    [s * (w * 0.53 + 0.004), h * 0.02, z - 0.010],
                    [s * w * 0.50, -h * (0.20 + k * 0.10), z - 0.020],
                ],
                0.016,
                0.55,
                Some([1.0, 0.0, 0.0]),
                6,
                6,
            );
            f.add(head, geo, if i == 1 { hi } else { hm }, [0.0; 3]);
        }
    }
}

/// The fringe under the headband.
fn hair_fringe(f: &mut Fig, head: NodeId, y: f64) {
    let d = av::HEAD_D;
    let hm = f.mat(HAIR, 0.92);
    let hi = f.mat(HAIR_HI, 0.92);
    for i in 0..7u32 {
        let t = f64::from(i) / 6.0;
        let x = -0.078 + t * 0.156;
        let side = (t - 0.5).abs() * 2.0;
        let z = d / 2.0 - 0.004 - side * side * 0.026;
        let geo = KIT.lock(
            &[
                [x * 0.8, y + 0.020, z - 0.012],
                [x, y, z + 0.008],
                [x + 0.012, y - 0.020 - side * 0.012, z + 0.001],
            ],
            0.0135,
            0.55,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        );
        f.add(head, geo, if i % 3 == 0 { hi } else { hm }, [0.0; 3]);
    }
}

/// The `llautu`: a woven band with diamonds around the head.
fn llautu(f: &mut Fig, head: NodeId, y: f64) {
    let (w, d) = (av::HEAD_W, av::HEAD_D);
    let a = w / 2.0 + 0.006;
    let b = d / 2.0 + 0.007;
    let mat = f.mat(COCHINEAL, 0.85);
    f.add(head, band(a, b, 0.066, 0.028, 0.007), mat, [0.0, y, 0.0]);
    for s in [-1.0, 1.0] {
        let geo = band(a + 0.003, b + 0.003, 0.068, 0.007, 0.004);
        let mat = f.mat(OCHRE, 0.85);
        f.add(head, geo, mat, [0.0, y + s * 0.012, 0.0]);
    }
    let cr = f.mat(CREAM, 0.85);
    let te = f.mat(TEAL, 0.85);
    for i in 0..4u32 {
        for s in [-1.0, 1.0] {
            f.add_r(
                head,
                KIT.flat(0.012, 0.012, 0.005),
                if i % 2 != 0 { te } else { cr },
                [-0.033 + f64::from(i) * 0.022, y, s * (b + 0.004)],
                [0.0, 0.0, PI / 4.0],
            );
        }
    }
}

/// 1. Chaska: the warrior with a star mace.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_mace_warrior_opus5(owner_color: u32) -> UnitModel {
    let mut fig = Fig::new();
    let f = &mut fig;
    let skin = f.mat(SKIN, 0.72);
    let shade = f.mat(SKIN_SHADE, 0.76);
    let owner = f.mat(owner_color, 0.62);
    let cream = f.mat(CREAM, 0.9);
    let brown = f.mat(BROWN_DK, 0.9);
    let red = f.mat(COCHINEAL, 0.85);
    let ochre = f.mat(OCHRE, 0.85);
    let leather = f.mat(LEATHER, 0.85);
    let leather_dk = f.mat(LEATHER_DK, 0.9);
    let wool = f.mat(WOOD_LT, 0.95);
    let bone_ = f.mat(BONE, 0.65);

    // legs and sandals (left forward)
    let leg_l = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [0.047, 0.205, 0.0],
        [0.062, 0.122, 0.030],
        [0.068, 0.048, 0.032],
    );
    let leg_r = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [-0.047, 0.205, -0.004],
        [-0.064, 0.120, -0.004],
        [-0.074, 0.048, -0.034],
    );
    sandal(f, skin, 0.070, 0.036, 0.16, leg_l.ankle);
    sandal(f, skin, -0.078, -0.034, -0.34, leg_r.ankle);
    for l in [&leg_l, &leg_r] {
        let up = l.knee.minus(l.ankle).normalize();
        let at = add_s(l.knee, up, -0.022);
        cuff(f, red, at, up, 0.037, 0.0075);
        fringe(
            f,
            ROOT,
            ochre,
            [at.x - 0.022, at.y - 0.004, at.z + 0.034],
            [at.x + 0.022, at.y - 0.004, at.z + 0.034],
            4,
            0.024,
            0.0042,
        );
    }

    // torso: a chequered unku
    let (tw, td) = (av::TORSO_W, av::TORSO_D);
    f.add(
        ROOT,
        KIT.bx(tw, 0.170, td, 0.032, 3),
        cream,
        [0.0, 0.302, 0.0],
    );
    f.add(
        ROOT,
        KIT.box_t(tw * 1.07, 0.092, td * 1.09, 0.022, 2, 0.94, 1.04),
        cream,
        [0.0, 0.196, 0.0],
    );
    let tile = KIT.flat(0.028, 0.026, 0.005);
    let dot = KIT.flat(0.010, 0.010, 0.004);
    for row in 0..6u32 {
        let y = 0.171 + f64::from(row) * 0.028;
        if row == 2 {
            continue; // the chumpi belt
        }
        let zf = if row < 2 { td * 0.545 * 1.0 } else { td * 0.5 };
        for col in 0..5u32 {
            if (row + col) % 2 != 0 {
                continue;
            }
            let x = (f64::from(col) - 2.0) * 0.030;
            f.add(ROOT, Arc::clone(&tile), brown, [x, y, zf + 0.0005]);
            if (col + row) % 4 == 0 {
                f.add_r(
                    ROOT,
                    Arc::clone(&dot),
                    if row % 2 != 0 { ochre } else { red },
                    [x, y, zf + 0.0032],
                    [0.0, 0.0, PI / 4.0],
                );
            }
        }
        for s in [-1.0, 1.0] {
            for k in 0..3u32 {
                if (row + k) % 2 != 0 {
                    continue;
                }
                let side = if row < 2 { tw * 0.535 } else { tw * 0.5 };
                f.add(
                    ROOT,
                    KIT.flat(0.005, 0.026, 0.028),
                    brown,
                    [s * side, y, (f64::from(k) - 1.0) * 0.030],
                );
            }
        }
    }
    // a red yoke with an ochre edge
    f.add(
        ROOT,
        KIT.poly(&[(-0.062, 0.030), (0.062, 0.030), (0.0, -0.052)], 0.006),
        red,
        [0.0, 0.350, td / 2.0 + 0.004],
    );
    f.add(
        ROOT,
        KIT.tube(
            &[
                [-0.064, 0.381, td / 2.0 + 0.006],
                [-0.032, 0.338, td / 2.0 + 0.009],
                [0.0, 0.296, td / 2.0 + 0.008],
                [0.032, 0.338, td / 2.0 + 0.009],
                [0.064, 0.381, td / 2.0 + 0.006],
            ],
            0.0055,
            0.0055,
            5,
            12,
        ),
        ochre,
        [0.0; 3],
    );
    f.add(
        ROOT,
        KIT.bx(0.110, 0.018, td * 1.06, 0.008, 1),
        red,
        [0.0, 0.383, 0.0],
    );
    // hem and fringes (owner colour)
    f.add(
        ROOT,
        KIT.bx(tw * 1.135, 0.020, td * 1.17, 0.008, 1),
        owner,
        [0.0, 0.153, 0.0],
    );
    fringe(
        f,
        ROOT,
        owner,
        [-0.092, 0.147, td * 0.57],
        [0.092, 0.147, td * 0.57],
        12,
        0.022,
        0.0042,
    );

    // the chumpi belt with diamonds and a knot
    f.add(
        ROOT,
        KIT.bx(tw * 1.11, 0.032, td * 1.15, 0.012, 1),
        ochre,
        [0.0, 0.229, 0.0],
    );
    for i in 0..5u32 {
        let geo = KIT.flat(0.015, 0.015, 0.006);
        let mat = if i % 2 != 0 { f.mat(TEAL, 0.85) } else { red };
        f.add_r(
            ROOT,
            geo,
            mat,
            [(f64::from(i) - 2.0) * 0.037, 0.229, td * 0.575 + 0.001],
            [0.0, 0.0, PI / 4.0],
        );
    }
    f.add(
        ROOT,
        KIT.ball(0.016, 0.014, 0.012, 10, 7),
        red,
        [-0.030, 0.229, td * 0.60],
    );
    f.add(
        ROOT,
        KIT.lock(
            &[
                [-0.030, 0.225, td * 0.62],
                [-0.040, 0.195, td * 0.66],
                [-0.044, 0.158, td * 0.64],
            ],
            0.011,
            0.45,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        ),
        ochre,
        [0.0; 3],
    );
    f.add(
        ROOT,
        KIT.lock(
            &[
                [-0.024, 0.225, td * 0.62],
                [-0.016, 0.200, td * 0.66],
                [-0.014, 0.170, td * 0.64],
            ],
            0.011,
            0.45,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        ),
        red,
        [0.0; 3],
    );

    // the chuspa on the right hip
    let bag = f.grp(ROOT, [-0.122, 0.180, 0.022], [0.0, -0.45, 0.08]);
    let geo = KIT.box_t(0.052, 0.058, 0.032, 0.012, 1, 0.88, 1.04);
    let mat = f.mat(INDIGO, 0.9);
    f.add(bag, geo, mat, [0.0; 3]);
    f.add(
        bag,
        KIT.bx(0.055, 0.022, 0.035, 0.008, 1),
        red,
        [0.0, 0.022, 0.0],
    );
    f.add(
        bag,
        KIT.flat(0.046, 0.008, 0.004),
        cream,
        [0.0, -0.002, 0.017],
    );
    f.add(
        bag,
        KIT.flat(0.046, 0.008, 0.004),
        ochre,
        [0.0, -0.016, 0.017],
    );
    fringe(
        f,
        bag,
        ochre,
        [-0.020, -0.028, 0.008],
        [0.020, -0.028, 0.008],
        6,
        0.022,
        0.0042,
    );
    f.add(
        bag,
        KIT.tube(
            &[
                [0.004, 0.028, 0.0],
                [0.020, 0.050, -0.006],
                [0.030, 0.056, -0.012],
            ],
            0.0045,
            0.0045,
            5,
            4,
        ),
        leather,
        [0.0; 3],
    );

    necklace(f, td / 2.0 + 0.012, 0.386);

    // the yacolla cape (owner colour)
    let cape = |u: f64, vv: f64| -> V3 {
        let half_w = 0.128 - 0.040 * vv;
        let x = half_w * (1.0 - 2.0 * u);
        let y = 0.150 + vv * 0.236;
        let flare = (1.0 - vv) * (1.0 - vv);
        let z = -0.072 - 0.052 * flare - 0.009 * js_sin(u * PI * 5.0) * (1.0 - vv)
            + 0.010 * js_pow((2.0 * u - 1.0).abs(), 2.0);
        [x, y, z]
    };
    f.add(ROOT, KIT.sheet(20, 8, 0.008, &cape), owner, [0.0; 3]);
    let edge = |vv: f64, off: f64| -> Vec<V3> {
        [0.0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0]
            .iter()
            .map(|&u| {
                let q = cape(u, vv);
                [q[0], q[1], q[2] - off]
            })
            .collect()
    };
    f.add(
        ROOT,
        KIT.tube(&edge(0.02, 0.002), 0.0075, 0.0075, 6, 24),
        ochre,
        [0.0; 3],
    );
    f.add(
        ROOT,
        KIT.tube(&edge(0.17, 0.006), 0.0040, 0.0040, 5, 24),
        cream,
        [0.0; 3],
    );
    for i in 0..9u32 {
        let q = cape(f64::from(i) / 8.0, 0.0);
        f.add(
            ROOT,
            KIT.tube(
                &[[0.0, 0.0, 0.0], [0.0, -0.022, -0.002]],
                0.0042,
                0.0025,
                4,
                1,
            ),
            ochre,
            q,
        );
    }
    for s in [-1.0, 1.0] {
        let geo = KIT.tube(
            &[
                cape(if s < 0.0 { 1.0 } else { 0.0 }, 1.0),
                [s * 0.092, 0.395, -0.030],
                [s * 0.070, 0.386, 0.040],
                [s * 0.020, 0.372, td / 2.0 + 0.010],
            ],
            0.0095,
            0.0070,
            6,
            10,
        );
        f.add(ROOT, geo, owner, [0.0; 3]);
    }
    f.add(
        ROOT,
        KIT.ball(0.018, 0.018, 0.011, 10, 7),
        ochre,
        [-0.052, 0.381, td / 2.0 + 0.006],
    );
    f.add(
        ROOT,
        KIT.ball(0.007, 0.007, 0.006, 8, 5),
        red,
        [-0.052, 0.381, td / 2.0 + 0.018],
    );

    // right arm: the macana raised to the side
    let arm_r = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [-av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [-0.190, 0.372, 0.078],
        [-1.0, -0.7, -0.15],
    );
    let haft = v(-0.20, 1.0, -0.12).normalize();
    avatar_fist(
        &mut f.m,
        ROOT,
        skin,
        shade,
        arm_r.hand,
        haft,
        v(-0.2, 0.0, 1.0),
        1.0,
    );
    let shoulder = v(-av::SHOULDER_X, av::SHOULDER_Y, 0.0);
    cuff(
        f,
        red,
        add_s(shoulder, arm_r.upper, 0.052),
        arm_r.upper,
        0.038,
        0.0085,
    );
    bone(
        &mut f.m,
        ROOT,
        leather,
        arm_r.elbow.lerp(arm_r.hand, 0.30),
        arm_r.elbow.lerp(arm_r.hand, 0.70),
        0.068,
        0.070,
        0.024,
        1,
        1.0,
        0.0,
    );
    cuff(
        f,
        ochre,
        arm_r.elbow.lerp(arm_r.hand, 0.50),
        arm_r.fore,
        0.037,
        0.0045,
    );

    let hand = arm_r.hand;
    let mace = f.grp(ROOT, [hand.x, hand.y, hand.z], NO_ROT);
    align_y(&mut f.m, mace, haft);
    let geo = KIT.tube(
        &[[0.0, -0.078, 0.0], [0.0, 0.205, 0.0]],
        0.0125,
        0.0150,
        9,
        1,
    );
    let mat = f.mat(CHONTA, 0.6);
    f.add(mace, geo, mat, [0.0; 3]);
    let geo = KIT.ball(0.020, 0.018, 0.020, 10, 7);
    let mat = f.mat(CHONTA, 0.6);
    f.add(mace, geo, mat, [0.0, -0.084, 0.0]);
    for i in 0..4 {
        f.add_r(
            mace,
            KIT.ring(0.0145, 0.0042, 5, 12),
            leather,
            [0.0, -0.052 + f64::from(i) * 0.012, 0.0],
            [PI / 2.0, 0.0, 0.12],
        );
    }
    for i in 0..3 {
        f.add_r(
            mace,
            KIT.ring(0.0150, 0.0038, 5, 12),
            leather,
            [0.0, 0.040 + f64::from(i) * 0.010, 0.0],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    // a loop: a band on the wrist and a thong to the pommel
    let wrist = arm_r.elbow.lerp(arm_r.hand, 0.64);
    cuff(f, leather_dk, wrist, arm_r.fore, 0.0385, 0.0052);
    let butt = add_s(arm_r.hand, haft, -0.084);
    let out = butt.minus(wrist);
    let out = add_s(out, arm_r.fore, -out.dot(arm_r.fore)).normalize();
    let tie = add_s(wrist, out, 0.040);
    // an arc out and forward of the fist, so the thong is not lost in the pommel
    let side = v(-0.8, 0.0, 0.6);
    let low = add_s(butt, side, 0.032);
    let high = add_s(tie, side, 0.030);
    let arr = |p: Vec3| [p.x, p.y, p.z];
    f.add(
        ROOT,
        KIT.tube(
            &[arr(butt), arr(low), arr(high), arr(tie)],
            0.0050,
            0.0050,
            5,
            16,
        ),
        leather_dk,
        [0.0; 3],
    );
    let stone = f.p.m_full(&mut f.m, STONE, 0.62, 0.05);
    let stone_dk = f.p.m_full(&mut f.m, STONE_DK, 0.7, 0.05);
    let mh = f.grp(mace, [0.0, 0.202, 0.0], [0.0, 0.3, 0.0]);
    f.add(
        mh,
        KIT.lathe(
            &[
                (0.001, -0.032),
                (0.026, -0.028),
                (0.044, -0.008),
                (0.044, 0.008),
                (0.026, 0.028),
                (0.001, 0.032),
            ],
            12,
        ),
        stone,
        [0.0; 3],
    );
    f.add_r(
        mh,
        KIT.ring(0.043, 0.0065, 6, 24),
        stone_dk,
        [0.0; 3],
        [PI / 2.0, 0.0, 0.0],
    );
    for i in 0..6u32 {
        let sp = f.grp(mh, [0.0; 3], [0.0, (f64::from(i) * PI) / 3.0, 0.0]);
        f.add_r(
            sp,
            KIT.lathe(
                &[
                    (0.001, 0.0),
                    (0.019, 0.002),
                    (0.0145, 0.016),
                    (0.0005, 0.038),
                ],
                7,
            ),
            if i % 2 != 0 { stone } else { stone_dk },
            [0.0, 0.0, 0.037],
            [PI / 2.0, 0.0, 0.0],
        );
    }
    f.add(
        mh,
        KIT.lathe(
            &[
                (0.001, 0.0),
                (0.017, 0.002),
                (0.013, 0.014),
                (0.0005, 0.030),
            ],
            8,
        ),
        stone_dk,
        [0.0, 0.028, 0.0],
    );
    for s in [-1.0, 1.0] {
        f.add(
            mace,
            KIT.tube(
                &[
                    [s * 0.015, 0.150, 0.0],
                    [0.0, 0.172, 0.018],
                    [-s * 0.018, 0.186, 0.0],
                ],
                0.0042,
                0.0042,
                5,
                8,
            ),
            leather,
            [0.0; 3],
        );
        f.add(
            mace,
            KIT.tube(
                &[
                    [0.0, 0.150, s * 0.015],
                    [s * 0.018, 0.172, 0.0],
                    [0.0, 0.186, -s * 0.018],
                ],
                0.0042,
                0.0042,
                5,
                8,
            ),
            leather,
            [0.0; 3],
        );
    }

    // left arm and the wallqanqa shield
    let sh_yaw: f64 = 0.40;
    let sh_n = v(js_sin(sh_yaw), 0.0, js_cos(sh_yaw));
    let arm_l = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [0.158, 0.262, 0.068],
        [1.0, -0.4, -0.5],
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
        arm_l.elbow.lerp(arm_l.hand, 0.25),
        arm_l.elbow.lerp(arm_l.hand, 0.66),
        0.068,
        0.070,
        0.024,
        1,
        1.0,
        0.0,
    );
    let sc = add_s(arm_l.hand, sh_n, 0.052);
    let sh = f.grp(ROOT, [sc.x, sc.y, sc.z], [0.0, sh_yaw, 0.0]);
    let (sw, sh_h) = (0.140, 0.196);
    let geo = KIT.bx(sw, sh_h, 0.018, 0.009, 2);
    let mat = f.mat(WOOD, 0.85);
    f.add(sh, geo, mat, [0.0, 0.0, -0.002]);
    f.add(
        sh,
        KIT.bx(sw - 0.022, sh_h - 0.026, 0.008, 0.004, 1),
        owner,
        [0.0, 0.0, 0.010],
    );
    for s in [-1.0, 1.0] {
        let x = s * (sw / 2.0 - 0.006);
        f.add(
            sh,
            KIT.tube(
                &[
                    [x, -sh_h / 2.0 + 0.008, 0.009],
                    [x, sh_h / 2.0 - 0.008, 0.009],
                ],
                0.0075,
                0.0075,
                6,
                1,
            ),
            leather_dk,
            [0.0; 3],
        );
        let y = s * (sh_h / 2.0 - 0.007);
        f.add(
            sh,
            KIT.tube(
                &[[-sw / 2.0 + 0.008, y, 0.009], [sw / 2.0 - 0.008, y, 0.009]],
                0.0085,
                0.0085,
                6,
                1,
            ),
            leather_dk,
            [0.0; 3],
        );
        for i in 0..4 {
            f.add(
                sh,
                KIT.ball(0.0055, 0.0055, 0.0045, 7, 5),
                bone_,
                [
                    s * (sw / 2.0 - 0.006),
                    -0.064 + f64::from(i) * 0.043,
                    0.0175,
                ],
            );
        }
        f.add(
            sh,
            KIT.flat(sw - 0.030, 0.012, 0.004),
            ochre,
            [0.0, s * 0.056, 0.0155],
        );
    }
    f.add_r(
        sh,
        KIT.flat(0.052, 0.052, 0.005),
        red,
        [0.0, 0.0, 0.0158],
        [0.0, 0.0, PI / 4.0],
    );
    f.add_r(
        sh,
        KIT.flat(0.030, 0.030, 0.006),
        cream,
        [0.0, 0.0, 0.0175],
        [0.0, 0.0, PI / 4.0],
    );
    f.add(
        sh,
        KIT.ball(0.0100, 0.0100, 0.007, 10, 6),
        red,
        [0.0, 0.0, 0.022],
    );
    fringe(
        f,
        sh,
        ochre,
        [-sw / 2.0 + 0.014, -sh_h / 2.0 - 0.004, 0.004],
        [sw / 2.0 - 0.014, -sh_h / 2.0 - 0.004, 0.004],
        9,
        0.028,
        0.0048,
    );
    // back: cross bars and the grip
    for y in [-0.050, 0.050] {
        let geo = KIT.bx(sw - 0.012, 0.016, 0.008, 0.004, 1);
        let mat = f.mat(WOOD_LT, 0.85);
        f.add(sh, geo, mat, [0.0, y, -0.013]);
    }
    let geo = KIT.tube(
        &[
            [0.0, -0.050, -0.016],
            [0.0, -0.038, -0.050],
            [0.0, 0.038, -0.050],
            [0.0, 0.050, -0.016],
        ],
        0.0085,
        0.0085,
        7,
        10,
    );
    let mat = f.mat(CHONTA, 0.6);
    f.add(sh, geo, mat, [0.0; 3]);

    // the pauldron of quilted alpaca wool with fur
    let pad = f.grp(ROOT, [0.134, 0.374, -0.002], [0.0, 0.0, -0.42]);
    f.add(pad, KIT.bx(0.092, 0.044, 0.108, 0.022, 3), wool, [0.0; 3]);
    f.add(
        pad,
        KIT.bx(0.082, 0.020, 0.114, 0.009, 2),
        leather,
        [0.012, -0.022, 0.0],
    );
    f.add(
        pad,
        KIT.bx(0.086, 0.008, 0.118, 0.003, 1),
        red,
        [0.013, -0.030, 0.0],
    );
    let wood_fur = f.mat(WOOD, 0.95);
    fur_patch(
        &mut f.m,
        pad,
        &[cream, cream, wood_fur],
        [0.0, -0.004, 0.0],
        [0.044, 0.026, 0.052],
        24,
        0.028,
        11,
        1.45,
        0.5,
    );
    fringe(
        f,
        pad,
        leather_dk,
        [0.050, -0.032, -0.042],
        [0.050, -0.032, 0.042],
        5,
        0.022,
        0.0042,
    );

    // head
    let fs = face(f, SKIN, SKIN_SHADE, true);
    let head = avatar_head(&mut f.m, ROOT, &fs, 0.05);
    let (h, w, d) = (av::HEAD_H, av::HEAD_W, av::HEAD_D);
    for s in [-1.0, 1.0] {
        // cochineal stripes on the cheeks
        for i in 0..2 {
            let k = f64::from(i);
            let geo = KIT.tube_f(
                &[
                    [s * 0.056, -0.030 - k * 0.015, d / 2.0 - 0.001],
                    [s * 0.072, -0.033 - k * 0.015, d / 2.0 - 0.005],
                    [s * 0.088, -0.035 - k * 0.015, d / 2.0 - 0.018],
                ],
                0.0048,
                0.0030,
                5,
                6,
                0.6,
                Some([0.0, 0.0, 1.0]),
            );
            f.add(head, geo, red, [0.0; 3]);
        }
    }
    hair_base(f, head, 31, 0.048);
    hair_fringe(f, head, 0.068);
    // the chuku helmet: a woven dome with hoops, neck guard and straps
    let reed = f.mat(WOOD_LT, 0.95);
    let reed_dk = f.mat(WOOD, 0.95);
    f.add(
        head,
        dome(w / 2.0 + 0.005, d / 2.0 + 0.006, 0.066, 0.074),
        reed,
        [0.0, 0.074, 0.0],
    );
    f.add(
        head,
        band(w / 2.0 - 0.001, d / 2.0, 0.064, 0.009, 0.006),
        reed_dk,
        [0.0, 0.108, 0.0],
    );
    f.add(
        head,
        band(w / 2.0 - 0.017, d / 2.0 - 0.015, 0.054, 0.008, 0.006),
        reed_dk,
        [0.0, 0.128, 0.0],
    );
    for i in 0..6 {
        let a = (f64::from(i) / 6.0) * PI * 2.0 + 0.3;
        let geo = KIT.tube(
            &[
                [js_sin(a) * 0.108, 0.090, js_cos(a) * 0.098],
                [js_sin(a) * 0.086, 0.130, js_cos(a) * 0.078],
                [js_sin(a) * 0.018, 0.151, js_cos(a) * 0.016],
            ],
            0.0042,
            0.0034,
            5,
            6,
        );
        f.add(head, geo, reed_dk, [0.0; 3]);
    }
    llautu(f, head, 0.077);
    let neck = |u: f64, vv: f64| -> V3 {
        let t = u * 2.0 - 1.0;
        [
            -t * w * 0.50,
            0.002 + vv * 0.068,
            -d / 2.0 - 0.022 + 0.040 * t * t - 0.004 * (1.0 - vv),
        ]
    };
    f.add(head, KIT.sheet(14, 3, 0.008, &neck), reed_dk, [0.0; 3]);
    for y in [0.020, 0.048] {
        let pts: Vec<V3> = [-1.0, -0.5, 0.0, 0.5, 1.0]
            .iter()
            .map(|&t| [-t * w * 0.47, y, -d / 2.0 - 0.028 + 0.040 * t * t])
            .collect();
        f.add(head, KIT.tube(&pts, 0.0036, 0.0036, 4, 10), ochre, [0.0; 3]);
    }
    for i in 0..5u32 {
        let t = (f64::from(i) - 2.0) / 2.4;
        f.add_r(
            head,
            KIT.flat(0.012, 0.012, 0.005),
            if i % 2 != 0 { red } else { reed },
            [-t * w * 0.47, 0.034, -d / 2.0 - 0.028 + 0.040 * t * t],
            [0.0, t * 0.6, PI / 4.0],
        );
    }
    fringe(
        f,
        head,
        red,
        [-w * 0.42, 0.006, -d / 2.0 - 0.022],
        [w * 0.42, 0.006, -d / 2.0 - 0.022],
        9,
        0.028,
        0.0042,
    );
    for s in [-1.0, 1.0] {
        let geo = KIT.tube(
            &[
                [s * (w / 2.0 + 0.008), 0.070, 0.022],
                [s * (w / 2.0 + 0.006), -0.030, 0.030],
                [s * 0.066, -h / 2.0 - 0.002, 0.052],
                [0.0, -h / 2.0 - 0.012, 0.064],
            ],
            0.0048,
            0.0048,
            5,
            12,
        );
        f.add(head, geo, leather, [0.0; 3]);
        f.add(
            head,
            KIT.ball(0.012, 0.014, 0.012, 8, 6),
            red,
            [s * (w / 2.0 + 0.012), 0.056, 0.020],
        );
    }
    f.add(
        head,
        KIT.ball(0.012, 0.012, 0.012, 8, 6),
        leather_dk,
        [0.0, -h / 2.0 - 0.014, 0.064],
    );
    // feathers: a white one in the middle, the side ones in the owner colour
    let white = f.mat(FEATHER, 0.9);
    f.add(
        head,
        KIT.cyl(0.016, 0.022, 0.028, 10, false),
        ochre,
        [0.0, 0.152, 0.008],
    );
    f.add(
        head,
        KIT.lock(
            &[
                [0.0, 0.150, 0.012],
                [0.0, 0.212, 0.020],
                [0.0, 0.262, -0.004],
            ],
            0.024,
            0.28,
            Some([0.0, 0.0, 1.0]),
            7,
            9,
        ),
        white,
        [0.0; 3],
    );
    f.add(
        head,
        KIT.tube(
            &[
                [0.0, 0.150, 0.019],
                [0.0, 0.212, 0.027],
                [0.0, 0.254, 0.006],
            ],
            0.0028,
            0.0015,
            4,
            8,
        ),
        reed_dk,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        let geo = KIT.lock(
            &[
                [s * 0.008, 0.148, 0.008],
                [s * 0.040, 0.196, 0.008],
                [s * 0.066, 0.228, -0.018],
            ],
            0.022,
            0.28,
            Some([0.0, 0.0, 1.0]),
            7,
            9,
        );
        f.add(head, geo, owner, [0.0; 3]);
        let geo = KIT.tube(
            &[
                [s * 0.008, 0.148, 0.015],
                [s * 0.040, 0.196, 0.015],
                [s * 0.060, 0.222, -0.008],
            ],
            0.0026,
            0.0014,
            4,
            8,
        );
        f.add(head, geo, white, [0.0; 3]);
    }

    finish_unit(&mut fig.m);
    fig.m
}

/// 2. Estólica: the javelineer with a spear thrower.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn build_inka_javelineer_opus5(owner_color: u32) -> UnitModel {
    let mut fig = Fig::new();
    let f = &mut fig;
    let skin = f.mat(SKIN_YOUNG, 0.72);
    let shade = f.mat(SKIN_Y_SH, 0.76);
    let owner = f.mat(owner_color, 0.62);
    let cream = f.mat(CREAM, 0.9);
    let red = f.mat(COCHINEAL, 0.85);
    let ochre = f.mat(OCHRE, 0.88);
    let teal = f.mat(TEAL, 0.85);
    let indigo = f.mat(INDIGO, 0.9);
    let white = f.mat(FEATHER, 0.9);
    let leather = f.mat(LEATHER, 0.85);
    let leather_dk = f.mat(LEATHER_DK, 0.9);
    let bone_ = f.mat(BONE, 0.65);
    let reed = f.mat(WOOD_LT, 0.95);

    // legs (the wide stance of a thrower)
    let leg_l = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [0.045, 0.205, 0.004],
        [0.062, 0.124, 0.044],
        [0.068, 0.048, 0.054],
    );
    let leg_r = avatar_leg(
        &mut f.m,
        ROOT,
        skin,
        [-0.045, 0.205, -0.004],
        [-0.064, 0.118, -0.012],
        [-0.076, 0.048, -0.050],
    );
    sandal(f, skin, 0.070, 0.058, 0.10, leg_l.ankle);
    sandal(f, skin, -0.082, -0.050, -0.55, leg_r.ankle);
    for l in [&leg_l, &leg_r] {
        let up = l.knee.minus(l.ankle).normalize();
        let at = add_s(l.knee, up, -0.022);
        cuff(f, owner, at, up, 0.037, 0.0075);
        fringe(
            f,
            ROOT,
            white,
            [at.x - 0.020, at.y - 0.004, at.z + 0.035],
            [at.x + 0.020, at.y - 0.004, at.z + 0.035],
            3,
            0.022,
            0.0042,
        );
    }

    // the ochre unku with woven stripes
    let (tw, td) = (av::TORSO_W * 0.95, av::TORSO_D * 0.96);
    f.add(
        ROOT,
        KIT.bx(tw, 0.170, td, 0.032, 3),
        ochre,
        [0.0, 0.302, 0.0],
    );
    f.add(
        ROOT,
        KIT.box_t(tw * 1.08, 0.092, td * 1.10, 0.022, 2, 0.93, 1.05),
        ochre,
        [0.0, 0.196, 0.0],
    );
    let stripe = |f: &mut Fig, y: f64, h: f64, mat: MatId, k: f64| {
        f.add(
            ROOT,
            KIT.bx(tw * k, h, td * (k + 0.015), 0.006, 1),
            mat,
            [0.0, y, 0.0],
        );
    };
    stripe(f, 0.352, 0.016, red, 1.015);
    stripe(f, 0.334, 0.008, indigo, 1.012);
    stripe(f, 0.276, 0.006, indigo, 1.012);
    stripe(f, 0.252, 0.006, red, 1.012);
    stripe(f, 0.188, 0.008, indigo, 1.105);
    for i in 0..6u32 {
        // a row of diamonds and a step motif
        let x = -0.065 + f64::from(i) * 0.026;
        for s in [1.0, -1.0] {
            f.add_r(
                ROOT,
                KIT.flat(0.017, 0.017, 0.005),
                if i % 2 != 0 { teal } else { red },
                [x, 0.306, s * (td / 2.0 + 0.001)],
                [0.0, 0.0, PI / 4.0],
            );
            f.add_r(
                ROOT,
                KIT.flat(0.007, 0.007, 0.006),
                cream,
                [x, 0.306, s * (td / 2.0 + 0.002)],
                [0.0, 0.0, PI / 4.0],
            );
            f.add(
                ROOT,
                KIT.flat(0.012, 0.012, 0.005),
                if i % 2 != 0 { indigo } else { cream },
                [x, 0.204, s * (td * 0.55 + 0.001)],
            );
            f.add(
                ROOT,
                KIT.flat(0.006, 0.010, 0.005),
                if i % 2 != 0 { indigo } else { cream },
                [x + 0.009, 0.213, s * (td * 0.55 + 0.001)],
            );
        }
    }
    f.add(
        ROOT,
        KIT.bx(tw * 1.15, 0.030, td * 1.19, 0.010, 2),
        owner,
        [0.0, 0.158, 0.0],
    );
    f.add(
        ROOT,
        KIT.bx(tw * 1.16, 0.006, td * 1.20, 0.002, 1),
        white,
        [0.0, 0.176, 0.0],
    );
    for sz in [1.0, -1.0] {
        fringe(
            f,
            ROOT,
            cream,
            [-0.090, 0.144, sz * td * 0.57],
            [0.090, 0.144, sz * td * 0.57],
            11,
            0.018,
            0.0038,
        );
    }
    f.add(
        ROOT,
        KIT.bx(tw * 1.12, 0.028, td * 1.16, 0.011, 2),
        owner,
        [0.0, 0.228, 0.0],
    );
    for i in 0..4 {
        f.add_r(
            ROOT,
            KIT.flat(0.012, 0.012, 0.005),
            white,
            [-0.045 + f64::from(i) * 0.030, 0.228, td * 0.585],
            [0.0, 0.0, PI / 4.0],
        );
    }
    f.add(
        ROOT,
        KIT.ball(0.015, 0.014, 0.011, 10, 7),
        owner,
        [0.028, 0.228, td * 0.62],
    );
    f.add(
        ROOT,
        KIT.lock(
            &[
                [0.028, 0.224, td * 0.63],
                [0.040, 0.196, td * 0.66],
                [0.042, 0.160, td * 0.66],
            ],
            0.011,
            0.45,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        ),
        owner,
        [0.0; 3],
    );
    f.add(
        ROOT,
        KIT.bx(0.094, 0.018, td * 1.06, 0.008, 2),
        red,
        [0.0, 0.384, 0.0],
    );

    // the diagonal sash, front and back
    let zs = td / 2.0 + 0.008;
    for k in [1.0, -1.0] {
        let geo = KIT.tube_f(
            &[
                [0.068, 0.394, k * 0.020],
                [0.052, 0.366, k * zs],
                [0.0, 0.306, k * (zs + 0.004)],
                [-0.062, 0.248, k * (zs + 0.003)],
                [-0.096, 0.226, k * 0.020],
            ],
            0.020,
            0.020,
            8,
            16,
            0.30,
            Some([0.0, 0.0, 1.0]),
        );
        f.add(ROOT, geo, owner, [0.0; 3]);
    }
    f.add_r(
        ROOT,
        KIT.lathe(
            &[
                (0.0005, -0.010),
                (0.017, -0.004),
                (0.017, 0.002),
                (0.0005, 0.010),
            ],
            10,
        ),
        bone_,
        [0.028, 0.338, zs + 0.010],
        [PI / 2.0, 0.0, 0.0],
    );

    necklace(f, td / 2.0 + 0.014, 0.388);

    // the chuspa on the left hip
    let bag = f.grp(ROOT, [0.112, 0.180, 0.012], [0.0, 0.55, -0.08]);
    f.add(
        bag,
        KIT.box_t(0.048, 0.054, 0.030, 0.011, 2, 0.88, 1.04),
        red,
        [0.0; 3],
    );
    f.add(
        bag,
        KIT.bx(0.051, 0.020, 0.033, 0.008, 1),
        indigo,
        [0.0, 0.022, 0.0],
    );
    f.add(
        bag,
        KIT.flat(0.044, 0.007, 0.004),
        cream,
        [0.0, -0.004, 0.016],
    );
    f.add(
        bag,
        KIT.flat(0.044, 0.007, 0.004),
        teal,
        [0.0, -0.017, 0.016],
    );
    fringe(
        f,
        bag,
        cream,
        [-0.018, -0.026, 0.008],
        [0.018, -0.026, 0.008],
        5,
        0.020,
        0.0042,
    );

    // the reed quiver on the back with two darts
    let q_dir = v(0.50, 1.0, -0.06).normalize();
    let q_base = v(0.012, 0.200, -0.092);
    let q = f.grp(ROOT, [q_base.x, q_base.y, q_base.z], NO_ROT);
    align_y(&mut f.m, q, q_dir);
    f.add(
        q,
        KIT.lathe(
            &[
                (0.001, 0.0),
                (0.024, 0.004),
                (0.028, 0.060),
                (0.033, 0.200),
                (0.028, 0.203),
            ],
            12,
        ),
        reed,
        [0.0; 3],
    );
    let quarter = [PI / 2.0, 0.0, 0.0];
    f.add_r(
        q,
        KIT.ring(0.033, 0.0062, 5, 18),
        leather_dk,
        [0.0, 0.198, 0.0],
        quarter,
    );
    f.add_r(
        q,
        KIT.ring(0.0255, 0.0055, 5, 18),
        leather_dk,
        [0.0, 0.012, 0.0],
        quarter,
    );
    f.add(
        q,
        KIT.cyl(0.0322, 0.0306, 0.040, 14, true),
        owner,
        [0.0, 0.132, 0.0],
    );
    f.add_r(
        q,
        KIT.ring(0.0322, 0.0036, 4, 18),
        white,
        [0.0, 0.154, 0.0],
        quarter,
    );
    f.add_r(
        q,
        KIT.ring(0.0308, 0.0036, 4, 18),
        white,
        [0.0, 0.110, 0.0],
        quarter,
    );
    fringe(
        f,
        q,
        leather,
        [-0.016, 0.110, -0.030],
        [0.016, 0.110, -0.030],
        4,
        0.034,
        0.0042,
    );
    for k in [-1.0, 1.0] {
        let a = add_s(q_base, q_dir, 0.070).plus(v(k * 0.012, 0.0, k * 0.008));
        let b = add_s(q_base, q_dir, 0.400 + k * 0.018).plus(v(k * 0.030, 0.0, k * 0.008));
        dart(f, a, b, false, owner_color);
    }
    // straps from both hoops of the quiver to bone pegs on the sash
    for (t, r, peg) in [
        (0.198, 0.033, [0.047, 0.362, -0.072]),
        (0.012, 0.0255, [-0.040, 0.268, -0.074]),
    ] {
        let o = add_s(q_base, q_dir, t);
        let to = v3(peg).minus(o);
        let to = add_s(to, q_dir, -to.dot(q_dir)).normalize();
        let from = add_s(o, to, r);
        let mid = from.plus(v3(peg)).scale(0.5);
        let geo = KIT.tube_f(
            &[[from.x, from.y, from.z], [mid.x, mid.y, mid.z - 0.004], peg],
            0.0090,
            0.0090,
            6,
            8,
            0.38,
            Some([0.0, 0.0, 1.0]),
        );
        f.add(ROOT, geo, leather, [0.0; 3]);
        f.add(ROOT, KIT.ball(0.0105, 0.0105, 0.0065, 8, 5), bone_, peg);
    }

    // right arm: the thrower swung, a dart in the groove
    let arm_r = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [-av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [-0.176, 0.430, -0.040],
        [-1.0, -0.45, -0.35],
    );
    let a_dir = v(-0.28, 0.14, 1.0).normalize();
    avatar_fist(
        &mut f.m,
        ROOT,
        skin,
        shade,
        arm_r.hand,
        a_dir,
        v(-1.0, 0.0, 0.0),
        1.0,
    );
    let shoulder = v(-av::SHOULDER_X, av::SHOULDER_Y, 0.0);
    cuff(
        f,
        owner,
        add_s(shoulder, arm_r.upper, 0.052),
        arm_r.upper,
        0.038,
        0.0085,
    );
    bone(
        &mut f.m,
        ROOT,
        leather,
        arm_r.elbow.lerp(arm_r.hand, 0.30),
        arm_r.elbow.lerp(arm_r.hand, 0.66),
        0.067,
        0.069,
        0.024,
        2,
        1.0,
        0.0,
    );

    let hand = arm_r.hand;
    let atl = f.grp(ROOT, [hand.x, hand.y, hand.z], NO_ROT);
    align_y(&mut f.m, atl, a_dir);
    let wood = f.mat(WOOD, 0.75);
    let wood_lt = f.mat(WOOD_LT, 0.75);
    f.add(
        atl,
        KIT.bx(0.022, 0.215, 0.014, 0.006, 2),
        wood,
        [0.0, -0.050, -0.012],
    );
    f.add(
        atl,
        KIT.tube(
            &[[0.0, -0.035, 0.0], [0.0, 0.072, 0.0]],
            0.0115,
            0.0125,
            8,
            1,
        ),
        wood,
        [0.0; 3],
    );
    for s in [-1.0, 1.0] {
        f.add(
            atl,
            KIT.tube(
                &[[s * 0.0095, -0.150, -0.022], [s * 0.0095, 0.050, -0.022]],
                0.0042,
                0.0042,
                5,
                1,
            ),
            wood_lt,
            [0.0; 3],
        );
    }
    f.add(
        atl,
        KIT.tube(
            &[
                [0.0, -0.135, -0.014],
                [0.0, -0.163, -0.026],
                [0.0, -0.160, -0.052],
                [0.0, -0.146, -0.056],
            ],
            0.0085,
            0.0045,
            7,
            10,
        ),
        bone_,
        [0.0; 3],
    );
    f.add_r(
        atl,
        KIT.ring(0.0150, 0.0045, 5, 12),
        leather_dk,
        [0.0, -0.118, -0.012],
        quarter,
    );
    f.add_r(
        atl,
        KIT.ring(0.0150, 0.0045, 5, 12),
        owner,
        [0.0, -0.104, -0.012],
        quarter,
    );
    for s in [-1.0, 1.0] {
        f.add(
            atl,
            KIT.ball(0.0085, 0.0085, 0.0085, 8, 6),
            bone_,
            [s * 0.018, 0.048, 0.0],
        );
    }
    // the fingers holding the dart
    f.add(
        atl,
        KIT.tube(
            &[
                [-0.020, 0.012, -0.024],
                [-0.006, 0.014, -0.052],
                [0.014, 0.014, -0.044],
            ],
            0.0085,
            0.0070,
            6,
            8,
        ),
        skin,
        [0.0; 3],
    );
    let up = add_s(v(0.0, 1.0, 0.0), a_dir, -a_dir.y).normalize();
    let rest = add_s(arm_r.hand, up, 0.035);
    dart(
        f,
        add_s(rest, a_dir, -0.156),
        add_s(rest, a_dir, 0.232),
        true,
        owner_color,
    );

    // left arm with three spares
    let arm_l = avatar_arm(
        &mut f.m,
        ROOT,
        skin,
        [av::SHOULDER_X, av::SHOULDER_Y, 0.0],
        [0.170, 0.262, 0.074],
        [1.0, -0.35, -0.5],
    );
    let s_dir = v(0.14, 1.0, 0.06).normalize();
    avatar_fist(
        &mut f.m,
        ROOT,
        skin,
        shade,
        arm_l.hand,
        s_dir,
        v(0.0, 0.0, 1.0),
        -1.0,
    );
    bone(
        &mut f.m,
        ROOT,
        leather,
        arm_l.elbow.lerp(arm_l.hand, 0.30),
        arm_l.elbow.lerp(arm_l.hand, 0.66),
        0.067,
        0.069,
        0.024,
        2,
        1.0,
        0.0,
    );
    for k in 0..3u32 {
        let n = f64::from(k) - 1.0;
        let off = v(n * 0.011, 0.0, if k == 1 { 0.009 } else { -0.005 });
        let spread = v(n * 0.030, 0.0, 0.0);
        let a = add_s(arm_l.hand.plus(off), s_dir, -0.165);
        let b = add_s(
            arm_l.hand.plus(off).plus(spread),
            s_dir,
            0.285 - if k == 1 { 0.0 } else { 0.022 },
        );
        dart(f, a, b, true, owner_color);
    }

    // the pauldron: a braided pad of cords
    let pad = f.grp(ROOT, [0.130, 0.376, -0.002], [0.0, 0.0, -0.45]);
    f.add(pad, KIT.bx(0.078, 0.028, 0.098, 0.014, 2), reed, [0.0; 3]);
    for i in 0..5u32 {
        let z = -0.036 + f64::from(i) * 0.018;
        let geo = KIT.tube(
            &[[-0.038, 0.012, z], [0.0, 0.020, z], [0.040, 0.008, z]],
            0.0075,
            0.0070,
            6,
            6,
        );
        f.add(pad, geo, if i % 2 != 0 { red } else { cream }, [0.0; 3]);
    }
    f.add(
        pad,
        KIT.bx(0.018, 0.024, 0.104, 0.008, 1),
        owner,
        [0.038, -0.004, 0.0],
    );
    fringe(
        f,
        pad,
        owner,
        [0.042, -0.014, -0.040],
        [0.042, -0.014, 0.040],
        6,
        0.028,
        0.0042,
    );

    // head
    let fs = face(f, SKIN_YOUNG, SKIN_Y_SH, false);
    let head = avatar_head(&mut f.m, ROOT, &fs, -0.06);
    let (w, d) = (av::HEAD_W, av::HEAD_D);
    for s in [-1.0, 1.0] {
        let geo = KIT.tube_f(
            &[
                [s * 0.054, -0.030, d / 2.0 - 0.001],
                [s * 0.074, -0.028, d / 2.0 - 0.006],
                [s * 0.090, -0.022, d / 2.0 - 0.018],
            ],
            0.0046,
            0.0030,
            5,
            6,
            0.6,
            Some([0.0, 0.0, 1.0]),
        );
        f.add(head, geo, white, [0.0; 3]);
        let geo = KIT.tube_f(
            &[
                [s * 0.056, -0.043, d / 2.0 - 0.002],
                [s * 0.076, -0.043, d / 2.0 - 0.008],
                [s * 0.089, -0.040, d / 2.0 - 0.019],
            ],
            0.0046,
            0.0030,
            5,
            6,
            0.6,
            Some([0.0, 0.0, 1.0]),
        );
        f.add(head, geo, red, [0.0; 3]);
    }
    hair_base(f, head, 77, 0.022);
    hair_fringe(f, head, 0.066);
    // the top of the hair
    let hm = f.mat(HAIR, 0.92);
    let hi = f.mat(HAIR_HI, 0.92);
    f.add(
        head,
        dome(w * 0.50, d * 0.50, 0.066, 0.062),
        hm,
        [0.0, 0.078, -0.004],
    );
    for i in 0..9u32 {
        let x = -0.074 + f64::from(i) * 0.0185;
        let geo = KIT.lock(
            &[
                [x * 0.4, 0.140, -0.038],
                [x, 0.134 - x.abs() * 0.25, 0.022],
                [x * 1.18, 0.092, 0.078],
            ],
            0.015,
            0.5,
            Some([0.0, 1.0, 0.0]),
            6,
            6,
        );
        f.add(head, geo, if i % 3 == 1 { hi } else { hm }, [0.0; 3]);
    }
    llautu(f, head, 0.076);
    // a long ponytail tied in the owner colour
    f.add(
        head,
        KIT.ball(0.030, 0.028, 0.026, 10, 7),
        hm,
        [0.0, 0.040, -d / 2.0 - 0.014],
    );
    f.add_r(
        head,
        KIT.ring(0.022, 0.0090, 6, 14),
        owner,
        [0.0, 0.014, -d / 2.0 - 0.022],
        [PI / 2.0 - 0.35, 0.0, 0.0],
    );
    for i in 0..4u32 {
        let x = (f64::from(i) - 1.5) * 0.013;
        let geo = KIT.lock(
            &[
                [x * 0.5, 0.018, -d / 2.0 - 0.022],
                [x * 1.5, -0.050, -d / 2.0 - 0.042],
                [x * 1.2, -0.128 - f64::from(i % 2) * 0.014, -d / 2.0 - 0.024],
            ],
            0.019,
            0.7,
            Some([0.0, 0.0, 1.0]),
            6,
            6,
        );
        f.add(head, geo, if i == 1 { hi } else { hm }, [0.0; 3]);
    }
    // a plume in the owner colour with white tips
    f.add(
        head,
        KIT.cyl(0.014, 0.018, 0.026, 10, false),
        ochre,
        [0.052, 0.100, d * 0.56],
    );
    for (dx, h, lean) in [
        (-0.030, 0.214, -0.024),
        (0.0, 0.240, 0.0),
        (0.030, 0.212, 0.024),
    ] {
        let geo = KIT.lock(
            &[
                [0.052, 0.106, d * 0.56],
                [0.052 + dx * 0.6, 0.168, d * 0.52 - 0.010],
                [0.052 + dx + lean, h, d * 0.34 - 0.012],
            ],
            0.022,
            0.30,
            Some([0.0, 0.0, 1.0]),
            7,
            9,
        );
        f.add(head, geo, owner, [0.0; 3]);
        f.add_r(
            head,
            KIT.ball(0.008, 0.016, 0.005, 8, 6),
            white,
            [0.052 + dx + lean, h - 0.008, d * 0.34 - 0.012],
            [-0.5, 0.0, -dx * 6.0],
        );
    }
    fringe(
        f,
        head,
        red,
        [-w * 0.36, 0.064, -d * 0.56],
        [w * 0.36, 0.064, -d * 0.56],
        8,
        0.026,
        0.0042,
    );

    finish_unit(&mut fig.m);
    fig.m
}
