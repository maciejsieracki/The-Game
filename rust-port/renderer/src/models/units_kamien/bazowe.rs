//! `kamien-bazowe-opus5.ts` (`a3e12ef35`): the warrior, the javelineer, the archer
//! and the scout, sculpted with [`super::roblox_g1`].

// Literal values of the web source, some of them close to a `std` constant.
#![allow(clippy::approx_constant)]

use std::f64::consts::PI;
use std::sync::OnceLock;

use super::roblox_g1::{bake, build_token, super_r, Add, Baked, Col, Sculpt, Tube, TEAM, TEAM_DK};
use super::three::{
    add_s, apply_axis_angle, apply_quat, js_atan2, js_pow, js_round, quat_invert, v,
};
use crate::geom::Vec3;
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{NodeId, UnitModel};
use crate::scene::ROOT;

/// The palette (`C`).
mod c {
    pub const SKIN: u32 = 0xd8955f;
    pub const SKIN_DK: u32 = 0xb8743f;
    pub const HAIR: u32 = 0x4a2812;
    pub const HAIR_TIP: u32 = 0x7d4a22;
    pub const HIDE: u32 = 0x94592c;
    pub const HIDE_DK: u32 = 0x57331a;
    pub const HIDE_LT: u32 = 0xb4824a;
    pub const STRAP: u32 = 0x3f2510;
    pub const FUR: u32 = 0x6d533c;
    pub const FUR_LT: u32 = 0x94775a;
    pub const FUR_TIP: u32 = 0xd2b98f;
    pub const BONE: u32 = 0xeee0bd;
    pub const WOOD: u32 = 0x9b6030;
    pub const WOOD_DK: u32 = 0x653a1c;
    pub const WOOD_LT: u32 = 0xbd8647;
    pub const STONE: u32 = 0x858e98;
    pub const STONE_DK: u32 = 0x5b636d;
    pub const LINEN: u32 = 0xc7a873;
    pub const BOOT: u32 = 0x653a1d;
    pub const EYE: u32 = 0xfbf5ea;
    pub const IRIS: u32 = 0x6a3414;
    pub const PUPIL: u32 = 0x130904;
    pub const LIP: u32 = 0x3a140b;
    pub const TOOTH: u32 = 0xfff7ea;
    pub const OCHRE: u32 = 0xb5431c;
    pub const GRASS: u32 = 0xbc9c4c;
    pub const GRASS_DK: u32 = 0x8d742f;
    pub const SINEW: u32 = 0xd9c89c;
}

/// `leaf(u)`.
fn leaf(u: f64) -> f64 {
    if u < 0.35 {
        0.62 + 0.38 * js_sin((u / 0.35) * PI / 2.0)
    } else {
        js_pow(js_cos(((u - 0.35) / 0.65) * PI / 2.0), 0.85)
    }
}

fn fi(i: u32) -> f64 {
    f64::from(i)
}

fn smoothstep(x: f64, min: f64, max: f64) -> f64 {
    if x <= min {
        return 0.0;
    }
    if x >= max {
        return 1.0;
    }
    let x = (x - min) / (max - min);
    x * x * (3.0 - 2.0 * x)
}

/// A tuft of fur: a tapering tube from `p` towards `dir`, bulging towards `out`.
#[allow(clippy::too_many_arguments)]
fn tuft(
    s: &mut Sculpt,
    par: NodeId,
    p: Vec3,
    dir: Vec3,
    out: Vec3,
    len: f64,
    w: f64,
    col: impl Into<Col>,
    detail: bool,
) {
    let d = dir.normalize();
    let e = add_s(p, d, len);
    let mid = add_s(add_s(p, d, len * 0.5), out, len * 0.2);
    let o = Tube::w(w)
        .t(w * 0.6)
        .seg(2)
        .rad(4)
        .taper(&leaf)
        .nrm(out)
        .detail_if(detail);
    s.tube(par, &[p, mid, e], col, o);
}

/// A strand of hair.
#[allow(clippy::too_many_arguments)]
fn lock(
    s: &mut Sculpt,
    par: NodeId,
    pts: &[Vec3],
    w: f64,
    t: f64,
    col: u32,
    ctr: Vec3,
    taper: &dyn Fn(f64) -> f64,
) {
    s.tube(
        par,
        pts,
        col,
        Tube::w(w).t(t).seg(7).rad(5).taper(taper).c(ctr),
    );
}

/// A short stitch (a 3-sided cylinder).
#[allow(clippy::too_many_arguments)]
fn stitch(s: &mut Sculpt, par: NodeId, x: f64, y: f64, z: f64, rz: f64, ry: f64, col: u32) {
    let g = s.cyl(0.0075, 0.0075, 0.04, 3, true);
    let m = s.add(par, g, col, Add::new().at(x, y, z).detail());
    s.set_yxz(m, 0.0, ry, rz);
}

/// A fist around a shaft: `y` = the shaft, `z` = towards the forearm.
fn fist(s: &mut Sculpt, g: NodeId, thumb: f64) {
    for i in 0..4 {
        let depth = 0.17 - if i == 3 { 0.02 } else { 0.0 };
        let geo = s.rbox(0.19, 0.054, depth, 0.025);
        s.add(
            g,
            geo,
            c::SKIN,
            Add::new().at(0.0, 0.076 - fi(i) * 0.05, 0.012),
        );
    }
    let geo = s.rbox(0.17, 0.19, 0.14, 0.05);
    s.add(g, geo, c::SKIN, Add::new().at(0.0, 0.0, -0.028));
    let geo = s.rbox(0.056, 0.13, 0.064, 0.027);
    s.add(
        g,
        geo,
        c::SKIN,
        Add::new()
            .at(thumb * 0.092, 0.034, 0.036)
            .rot(0.0, 0.0, 0.75 * thumb),
    );
}

#[derive(Default, Clone, Copy)]
struct ArmOpts {
    upper: Option<u32>,
    bracer: Option<u32>,
    band: Option<Col>,
}

/// Upper arm `s0 → e` and forearm `e → h`; returns the forearm frame.
fn arm(s: &mut Sculpt, s0: Vec3, e: Vec3, h: Vec3, hint: Vec3, o: ArmOpts) -> NodeId {
    let u = s.frame(ROOT, s0, e, hint);
    let ul = s0.distance_to(e);
    match o.upper {
        None => {
            let geo = s.rbox_k(0.21, ul + 0.17, 0.22, 0.09, 2);
            s.add(u, geo, c::SKIN, Add::new().at(0.0, ul / 2.0, 0.0));
        }
        Some(upper) => {
            let end = ul - 0.14;
            let from = end - 0.12;
            let geo = s.rbox_k(0.215, 0.2, 0.225, 0.09, 2);
            s.add(u, geo, upper, Add::new().at(0.0, 0.015, 0.0));
            let geo = s.shell(
                &|_, _| (0.115, 0.12, 0.0),
                &|_| 0.04,
                &|_| end,
                Some(0.03),
                Some(24),
                Some(1),
                Some(3.2),
            );
            s.add(u, geo, upper, Add::new());
            let geo = s.rbox_k(0.21, ul + 0.085 - from, 0.22, 0.09, 2);
            s.add(
                u,
                geo,
                c::SKIN,
                Add::new().at(0.0, (ul + 0.085 + from) / 2.0, 0.0),
            );
            let geo = s.shell(
                &|vv, _| (0.124, 0.129, 0.004 * js_sin(vv * PI)),
                &|_| end - 0.022,
                &|_| end + 0.022,
                Some(0.026),
                Some(24),
                None,
                Some(2.8),
            );
            s.add(u, geo, c::HIDE, Add::new());
        }
    }
    if let Some(band) = o.band {
        let geo = s.rbox(0.228, 0.062, 0.238, 0.05);
        s.add(u, geo, band, Add::new().at(0.0, ul * 0.55, 0.0));
    }
    let f = s.frame(ROOT, e, h, hint);
    let l = e.distance_to(h);
    let geo = s.rbox(0.195, l + 0.1, 0.205, 0.075);
    s.add(f, geo, c::SKIN, Add::new().at(0.0, l / 2.0 - 0.035, 0.0));
    if let Some(bracer) = o.bracer {
        let y = l - 0.16;
        let geo = s.rbox(0.228, 0.18, 0.238, 0.06);
        s.add(f, geo, bracer, Add::new().at(0.0, y, 0.0));
        for yy in [y - 0.085, y + 0.085] {
            let geo = s.rbox(0.242, 0.028, 0.252, 0.012);
            s.add(f, geo, c::HIDE_LT, Add::new().at(0.0, yy, 0.0));
        }
        for i in 0..3 {
            for q in [-1.0, 1.0] {
                for r in [-1.0, 1.0] {
                    let geo = s.cyl(0.008, 0.008, 0.085, 3, true);
                    s.add(
                        f,
                        geo,
                        c::LINEN,
                        Add::new()
                            .at(0.0, y - 0.05 + fi(i) * 0.05, q * 0.122)
                            .rot(0.0, 0.0, r * 1.0)
                            .detail(),
                    );
                }
            }
        }
    }
    f
}

#[derive(Clone, Copy, PartialEq)]
enum Cover {
    Wraps,
    Legging,
    Bare,
}

#[derive(Clone, Copy)]
struct LegOpts {
    sx: f64,
    knee: [f64; 2],
    ankle: [f64; 2],
    yaw: f64,
    thigh: Option<u32>,
    shin: Option<u32>,
    cover: Cover,
    boot: bool,
}

impl LegOpts {
    const fn new(sx: f64, knee: [f64; 2], ankle: [f64; 2], yaw: f64) -> Self {
        Self {
            sx,
            knee,
            ankle,
            yaw,
            thigh: None,
            shin: None,
            cover: Cover::Wraps,
            boot: true,
        }
    }
    const fn colours(mut self, thigh: u32, shin: u32) -> Self {
        self.thigh = Some(thigh);
        self.shin = Some(shin);
        self
    }
    const fn cover(mut self, cover: Cover) -> Self {
        self.cover = cover;
        self
    }
    const fn bare_foot(mut self) -> Self {
        self.cover = Cover::Bare;
        self.boot = false;
        self
    }
}

/// A leg from the hip: thigh, shin, a boot with fur or a bare foot.
fn leg(s: &mut Sculpt, o: LegOpts) {
    let sx = o.sx;
    let h = v(sx * 0.15, 0.72, 0.0);
    let k = v(sx * 0.165 + o.knee[0], 0.42, o.knee[1]);
    let a = v(sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]);
    let f = v(0.0, 0.0, 1.0);
    let up = s.frame(ROOT, h, k, f);
    let ul = h.distance_to(k);
    let geo = s.rbox_k(0.25, ul + 0.15, 0.255, 0.095, 2);
    s.add(
        up,
        geo,
        o.thigh.unwrap_or(c::SKIN),
        Add::new().at(0.0, ul / 2.0 - 0.01, 0.0),
    );
    let lo = s.frame(ROOT, k, a, f);
    let l = k.distance_to(a);
    let geo = s.rbox(0.232, l + 0.14, 0.24, 0.082);
    s.add(
        lo,
        geo,
        o.shin.unwrap_or(c::SKIN),
        Add::new().at(0.0, l / 2.0, 0.0),
    );
    if o.cover == Cover::Wraps {
        for i in 0..4 {
            let geo = s.rbox(0.262, 0.056, 0.27, 0.06);
            let col = if i % 2 != 0 { c::LINEN } else { c::HIDE };
            s.add(
                lo,
                geo,
                col,
                Add::new()
                    .at(0.0, 0.05 + fi(i) * 0.05, 0.0)
                    .rot(0.05, 0.0, 0.16 * sx),
            );
        }
        let geo = s.rbox(0.05, 0.04, 0.035, 0.012);
        s.add(
            lo,
            geo,
            c::LINEN,
            Add::new().at(-sx * 0.07, 0.06, 0.14).rot(0.0, 0.0, 0.5),
        );
        for q in [-1.0, 1.0] {
            s.tube(
                lo,
                &[
                    v(-sx * 0.07, 0.06, 0.145),
                    v(-sx * 0.07 + q * 0.025, 0.09, 0.158),
                    v(-sx * 0.07 + q * 0.035, 0.135, 0.148),
                ],
                c::LINEN,
                Tube::w(0.011).t(0.006).seg(4).rad(4).nrm(f).detail(),
            );
        }
    } else if o.cover == Cover::Legging {
        let geo = s.rbox(0.255, 0.05, 0.262, 0.05);
        s.add(lo, geo, c::HIDE, Add::new().at(0.0, 0.02, 0.0));
        for i in 0..4 {
            let rz = if i % 2 != 0 { 0.7 } else { -0.7 };
            stitch(
                s,
                lo,
                sx * 0.02,
                0.09 + fi(i) * 0.05,
                0.124,
                rz,
                0.0,
                c::SINEW,
            );
        }
    }
    let b = s.grp(ROOT, a.x, 0.0, a.z, o.yaw);
    if o.boot {
        let geo = s.rbox_with(
            0.28,
            0.16,
            0.39,
            0.075,
            Some(2),
            Some([1, 1, 2]),
            Some(&|p: &mut Vec3| {
                if p.z > 0.0 && p.y > 0.0 {
                    p.y *= 1.0 - p.z * 1.3;
                }
                p.x *= 1.0 + 0.1 * p.z.max(0.0) / 0.2;
            }),
        );
        s.add(b, geo, c::BOOT, Add::new().at(0.0, 0.098, 0.06));
        let geo = s.rbox(0.3, 0.05, 0.42, 0.022);
        s.add(b, geo, c::STRAP, Add::new().at(0.0, 0.026, 0.062));
        let geo = s.rbox(0.262, 0.17, 0.27, 0.08);
        s.add(b, geo, c::BOOT, Add::new().at(0.0, 0.15, 0.0));
        let geo = s.rbox_k(0.3, 0.075, 0.31, 0.035, 2);
        s.add(b, geo, c::FUR_LT, Add::new().at(0.0, 0.228, 0.0));
        for r in 0..2 {
            for i in 0..11 {
                let th = ((fi(i) + fi(r) * 0.5) / 11.0) * PI * 2.0 + s.rr(-0.06, 0.06);
                let n = v(js_sin(th), 0.0, js_cos(th));
                let rad = super_r(0.15, 0.155, 4.0, th);
                let mut p = n.scale(rad - 0.01);
                p.y = 0.262 - fi(r) * 0.036;
                let len = s.rr(0.07, 0.09);
                let col = if r != 0 { c::FUR } else { c::FUR_TIP };
                tuft(
                    s,
                    b,
                    p,
                    v(n.x * 0.35, -1.0, n.z * 0.35),
                    v(n.x, 0.25, n.z),
                    len,
                    0.033,
                    col,
                    true,
                );
            }
        }
        for i in 0..3 {
            let i = fi(i);
            s.tube(
                b,
                &[
                    v(-0.07, 0.11 + i * 0.008, 0.19 - i * 0.035),
                    v(0.0, 0.182 - i * 0.002, 0.205 - i * 0.04),
                    v(0.07, 0.11 + i * 0.008, 0.19 - i * 0.035),
                ],
                c::LINEN,
                Tube::w(0.012)
                    .t(0.008)
                    .seg(5)
                    .rad(4)
                    .nrm(v(0.0, 1.0, 0.5))
                    .detail(),
            );
        }
    } else {
        let geo = s.rbox_k(0.24, 0.12, 0.34, 0.056, 2);
        s.add(b, geo, c::SKIN, Add::new().at(0.0, 0.06, 0.055));
        for i in 0..4 {
            let geo = s.rbox(0.052, 0.062, 0.08, 0.025);
            s.add(
                b,
                geo,
                c::SKIN,
                Add::new().at(-0.078 + fi(i) * 0.052, 0.035, 0.232),
            );
        }
        let geo = s.rbox(0.246, 0.04, 0.25, 0.018);
        s.add(b, geo, c::STRAP, Add::new().at(0.0, 0.17, -0.005));
        let geo = s.rbox(0.25, 0.028, 0.255, 0.013);
        s.add(b, geo, c::BONE, Add::new().at(0.0, 0.21, -0.005).detail());
    }
}

const HW: f64 = 0.57;
const HH: f64 = 0.53;
const HD: f64 = 0.52;
const HR: f64 = 0.165;

/// `z` of the front of the head at `(x, y)`.
fn face_z(x: f64, y: f64) -> f64 {
    let dx = (x.abs() - (HW / 2.0 - HR)).max(0.0);
    let dy = (y.abs() - (HH / 2.0 - HR)).max(0.0);
    HD / 2.0 - HR + (HR * HR - dx * dx - dy * dy).max(0.0).sqrt()
}

/// `FP(x, y, off)`.
fn fp(x: f64, y: f64, off: f64) -> Vec3 {
    v(x, y, face_z(x, y) + off)
}

/// Approximate radius of the head at angle `a` (0 = `+Z`) and height `y`.
fn head_r(a: f64, y: f64) -> f64 {
    let dy = (y.abs() - (HH / 2.0 - HR)).max(0.0);
    let inset = HR - (HR * HR - dy * dy).max(0.0).sqrt();
    super_r(HW / 2.0 - inset, HD / 2.0 - inset, 3.6, a)
}

#[derive(Clone, Copy, PartialEq)]
enum Beard {
    Full,
    Short,
    None,
}

#[derive(Clone, Copy)]
struct HeadOpts {
    yaw: f64,
    paint: Option<Col>,
    beard: Beard,
    grin: bool,
    angry: bool,
}

/// The head with its face; returns the head group.
#[allow(clippy::too_many_lines)]
fn head(s: &mut Sculpt, o: HeadOpts) -> NodeId {
    let g = s.grp(ROOT, 0.0, 1.6, 0.01, o.yaw);
    let geo = s.rbox_k(HW, HH, HD, HR, 3);
    s.add(g, geo, c::SKIN, Add::new());
    let front = v(0.0, 0.0, 1.0);
    for q in [-1.0, 1.0] {
        let x = q * 0.11;
        let geo = s.ell(0.056, 0.066, 0.016, 12, 8);
        s.add(g, geo, c::EYE, Add::new().at(x, 0.004, 0.255));
        let geo = s.ell(0.037, 0.048, 0.012, 10, 7);
        s.add(g, geo, c::IRIS, Add::new().at(x - q * 0.008, -0.004, 0.267));
        let geo = s.ell(0.022, 0.03, 0.008, 8, 6);
        s.add(
            g,
            geo,
            c::PUPIL,
            Add::new().at(x - q * 0.009, -0.002, 0.277),
        );
        let geo = s.ell(0.0135, 0.0165, 0.005, 6, 4);
        s.add(
            g,
            geo,
            c::EYE,
            Add::new().at(x - q * 0.008 + 0.015, 0.022, 0.284),
        );
        let geo = s.ell(0.0065, 0.0065, 0.003, 5, 3);
        s.add(
            g,
            geo,
            c::EYE,
            Add::new().at(x - q * 0.008 - 0.015, -0.026, 0.283).detail(),
        );
        // eyelid
        s.tube(
            g,
            &[
                v(x - q * 0.06, 0.02, 0.268),
                v(x, 0.072, 0.273),
                v(x + q * 0.064, 0.03, 0.26),
            ],
            c::STRAP,
            Tube::w(0.01).t(0.01).seg(6).rad(4).nrm(front),
        );
        // brow
        let in_y = if o.angry { 0.082 } else { 0.104 };
        s.tube(
            g,
            &[
                fp(q * 0.032, in_y, 0.02),
                fp(q * 0.105, 0.115, 0.022),
                fp(q * 0.192, 0.105, 0.016),
            ],
            c::HAIR,
            Tube::w(0.022)
                .t(0.016)
                .seg(6)
                .rad(5)
                .nrm(front)
                .taper(&|u| 1.1 - 0.6 * u * u),
        );
        if let Some(paint) = o.paint {
            for d in [0.0, 1.0] {
                s.tube(
                    g,
                    &[
                        fp(q * (0.1 + d * 0.01), -0.088 - d * 0.038, 0.001),
                        fp(q * 0.168, -0.082 - d * 0.038, 0.001),
                        fp(q * 0.23, -0.054 - d * 0.038, 0.001),
                    ],
                    paint,
                    Tube::w(0.012)
                        .t(0.006)
                        .seg(5)
                        .rad(4)
                        .nrm(v(q * 0.3, 0.0, 1.0)),
                );
            }
        }
    }
    let geo = s.rbox_k(0.075, 0.072, 0.058, 0.027, 2);
    s.add(g, geo, c::SKIN_DK, Add::new().at(0.0, -0.056, 0.262));
    if o.grin {
        let geo = s.prism(
            &[
                (-0.084, -0.132),
                (0.0, -0.14),
                (0.094, -0.118),
                (0.062, -0.182),
                (0.0, -0.195),
                (-0.062, -0.182),
            ],
            0.02,
        );
        s.add(g, geo, c::LIP, Add::new().at(0.0, 0.0, 0.246));
        let geo = s.rbox(0.12, 0.028, 0.018, 0.006);
        s.add(
            g,
            geo,
            c::TOOTH,
            Add::new().at(0.004, -0.146, 0.262).rot(0.0, 0.0, 0.06),
        );
        let geo = s.rbox(0.075, 0.016, 0.016, 0.005);
        s.add(g, geo, c::TOOTH, Add::new().at(0.0, -0.18, 0.261).detail());
    } else {
        s.tube(
            g,
            &[
                fp(-0.064, -0.138, 0.005),
                fp(0.0, -0.163, 0.007),
                fp(0.068, -0.134, 0.005),
            ],
            c::LIP,
            Tube::w(0.013).t(0.008).seg(6).rad(4).nrm(front),
        );
    }
    if o.beard != Beard::None {
        let full = o.beard == Beard::Full;
        if full {
            let geo = s.rbox(0.47, 0.095, 0.27, 0.045);
            s.add(g, geo, c::HAIR, Add::new().at(0.0, -0.262, 0.098));
        }
        let bt = |u: f64| {
            if u < 0.4 {
                0.35 + 0.65 * js_sin((u / 0.4) * PI / 2.0)
            } else {
                js_pow(js_cos(((u - 0.4) / 0.6) * PI / 2.0), 1.05)
            }
        };
        for l in 0..(if full { 2 } else { 1 }) {
            let n: u32 = if l != 0 { 8 } else { 11 };
            let lf = fi(l);
            for i in 0..n {
                // the short beard has no outermost strands
                if !full && (i < 2 || i > n - 3) {
                    continue;
                }
                let f = (fi(i) / fi(n - 1) - 0.5) * 2.0;
                let k = f.abs();
                let sg = super::kit::js_sign(f);
                let a = f * if l != 0 { 1.3 } else { 1.55 };
                let rd = super_r(0.285, 0.262, 3.6, a);
                let q =
                    |r: f64, y: f64, d: f64| v(js_sin(a - sg * d) * r, y, js_cos(a - sg * d) * r);
                let y0 = (if l != 0 { -0.224 } else { -0.232 })
                    + (if l != 0 { 0.12 } else { 0.25 }) * js_pow(k, 2.4);
                let len = ((if l != 0 { 0.14 } else { 0.185 }) + 0.024 * js_sin(fi(i) * 2.7))
                    * if full { 1.0 } else { 0.55 };
                let col = if (i + l) % 3 == 0 {
                    c::HAIR_TIP
                } else {
                    c::HAIR
                };
                s.tube(
                    g,
                    &[
                        q(rd - 0.035, y0 + 0.005, 0.0),
                        q(rd + 0.012 + lf * 0.012, y0 - len * 0.4, 0.03),
                        q(rd + 0.004 + lf * 0.012, y0 - len * 0.75, 0.07),
                        q(rd - 0.035, y0 - len, 0.13 * (k * 3.0).min(1.0)),
                    ],
                    col,
                    Tube::w(0.062)
                        .t(0.027)
                        .seg(5)
                        .rad(5)
                        .nrm(v(js_sin(a), 0.1, js_cos(a)))
                        .taper(&bt),
                );
            }
        }
        if !full {
            // a continuous strip of the short beard along the jaw
            let jaw: Vec<Vec3> = (-6..=6)
                .map(|i| {
                    let t = f64::from(i) / 6.0;
                    let a = t * 1.58;
                    let y = -0.232 + 0.25 * js_pow(t.abs(), 2.4);
                    let rd = (head_r(a, y) + 0.004).max(super_r(0.285, 0.262, 3.6, a) - 0.03);
                    v(js_sin(a) * rd, y, js_cos(a) * rd)
                })
                .collect();
            s.tube(
                g,
                &jaw,
                c::HAIR,
                Tube::w(0.048)
                    .t(0.027)
                    .seg(20)
                    .rad(6)
                    .c(v(0.0, -0.08, 0.0))
                    .taper(&|u| 0.55 + 0.45 * js_sin(u * PI)),
            );
        }
        for q in [-1.0, 1.0] {
            s.tube(
                g,
                &[
                    v(q * 0.006, -0.102, 0.272),
                    v(q * 0.062, -0.104, 0.285),
                    v(q * 0.118, -0.134, 0.272),
                    v(q * 0.152, -0.185, 0.252),
                ],
                c::HAIR,
                Tube::w(0.022)
                    .t(0.018)
                    .seg(7)
                    .rad(5)
                    .nrm(front)
                    .taper(&leaf),
            );
        }
    }
    g
}

/// Hair: a cap, strands on top, sides and back, a fringe.
#[allow(clippy::too_many_lines)]
fn hair(s: &mut Sculpt, g: NodeId, gather: Vec3, back: f64, full: bool) {
    let ctr = v(0.0, 0.02, -0.02);
    let tie = gather;
    if full {
        let geo = s.rbox_k(0.58, 0.25, 0.49, 0.122, 2);
        s.add(g, geo, c::HAIR, Add::new().at(0.0, 0.172, -0.014));
    }
    let geo = s.rbox_k(0.578, 0.42, 0.33, 0.158, 2);
    s.add(g, geo, c::HAIR, Add::new().at(0.0, 0.03, -0.106));
    if full {
        for l in 0..2 {
            let n = if l != 0 { 6 } else { 7 };
            for i in 0..n {
                let f = if l != 0 {
                    (fi(i) - 2.5) / 2.7
                } else {
                    (fi(i) - 3.0) / 3.0
                };
                let h = if l != 0 { 0.035 } else { 0.0 };
                let j = s.rr(-0.015, 0.015);
                let col = if (i + l) % 3 == 1 {
                    c::HAIR_TIP
                } else {
                    c::HAIR
                };
                lock(
                    s,
                    g,
                    &[
                        v(f * 0.235 + j, 0.205 + h, 0.245 - 0.03 * f * f),
                        v(f * 0.27, 0.29 + h - 0.035 * f * f, 0.13),
                        v(f * 0.255, 0.318 + h - 0.05 * f * f, -0.06),
                        v(f * 0.13, 0.285 + h, -0.23),
                        tie.plus(v(f * 0.03, 0.0, 0.0)),
                    ],
                    0.058,
                    0.042,
                    col,
                    ctr,
                    &|u| 0.55 + 0.5 * js_sin((u * 1.25 + 0.12).min(1.0) * PI * 0.8) - 0.25 * u,
                );
            }
        }
        // side strands over the headband
        for q in [-1.0, 1.0] {
            for i in 0..2 {
                let k = fi(i);
                let col = if i != 0 { c::HAIR } else { c::HAIR_TIP };
                lock(
                    s,
                    g,
                    &[
                        v(q * (0.245 + k * 0.025), 0.262 - k * 0.028, 0.18),
                        v(q * (0.28 + k * 0.02), 0.272 - k * 0.032, 0.03),
                        v(q * (0.248 + k * 0.022), 0.264 - k * 0.03, -0.16),
                        tie.plus(v(q * 0.03, -0.005 - k * 0.012, 0.01)),
                    ],
                    0.046,
                    0.032,
                    col,
                    ctr,
                    &|u| 0.6 + 0.45 * js_sin(u * PI) - 0.2 * u,
                );
            }
        }
        for (x, dx, ll) in [
            (-0.2, -0.07, 0.15),
            (-0.12, -0.06, 0.12),
            (-0.04, -0.05, 0.095),
            (0.05, 0.05, 0.1),
            (0.13, 0.07, 0.125),
            (0.21, 0.07, 0.16),
        ] {
            // the fringe ends above the headband
            lock(
                s,
                g,
                &[
                    v(x * 0.8, 0.29, 0.13),
                    v(x + dx * 0.3, 0.3, 0.252),
                    v(x + dx * 0.75, 0.28 - ll * 0.2, 0.3),
                    v(x + dx * 1.2, 0.264 - ll * 0.3, 0.3),
                ],
                0.05,
                0.028,
                c::HAIR,
                ctr,
                &leaf,
            );
        }
    }
    for i in 0..9u32 {
        let a = PI + ((fi(i) - 4.0) / 4.0) * 1.7;
        let rd = super_r(0.285, 0.262, 3.6, a);
        let ll = back + 0.03 * js_sin(fi(i) * 2.3) - if i % 8 != 0 { 0.0 } else { 0.08 };
        let q = |r: f64, y: f64, d: f64| v(js_sin(a + d) * r, y, js_cos(a + d) * r);
        let col = if i % 3 == 0 { c::HAIR_TIP } else { c::HAIR };
        s.tube(
            g,
            &[
                q(rd - if full { 0.05 } else { 0.02 }, 0.12, 0.0),
                q(rd + if full { -0.008 } else { 0.012 }, 0.02, 0.0),
                q(rd + 0.022, 0.12 - ll * 0.65, 0.03),
                q(rd + 0.028, 0.12 - ll, 0.08),
            ],
            col,
            Tube::w(0.1)
                .t(0.032)
                .seg(6)
                .rad(5)
                .nrm(v(js_sin(a), 0.0, js_cos(a)))
                .taper(&|u| {
                    if u < 0.55 {
                        0.85 + 0.15 * js_sin(u * 2.8)
                    } else {
                        js_pow(js_cos(((u - 0.55) / 0.45) * PI / 2.0), 0.7)
                    }
                }),
        );
    }
}

/// A headband in the owner colour with a knot and two ends.
fn headband(s: &mut Sculpt, g: NodeId, tails: bool) {
    let hb = s.grp(g, 0.0, 0.14, 0.0, 0.0);
    s.tree.node(hb).rot_x(-0.09);
    let geo = s.shell(
        &|vv, _| (0.308, 0.29, 0.007 * js_sin(vv * PI)),
        &|_| -0.045,
        &|_| 0.045,
        Some(0.03),
        Some(32),
        None,
        Some(3.6),
    );
    s.add(hb, geo, TEAM, Add::new());
    for y in [-0.034, 0.034] {
        let geo = s.shell(
            &|_, _| (0.312, 0.294, 0.003),
            &|_| y - 0.004,
            &|_| y + 0.004,
            Some(0.01),
            Some(24),
            Some(1),
            Some(3.6),
        );
        s.add(hb, geo, c::LINEN, Add::new().detail());
    }
    if tails {
        let geo = s.rbox(0.095, 0.085, 0.055, 0.024);
        s.add(hb, geo, TEAM, Add::new().at(0.0, 0.0, -0.31));
        for q in [-1.0, 1.0] {
            let col = if q > 0.0 { TEAM } else { TEAM_DK };
            s.tube(
                hb,
                &[
                    v(q * 0.015, 0.0, -0.32),
                    v(q * 0.085, -0.08, -0.375),
                    v(q * 0.09, -0.2, -0.365),
                    v(q * 0.145, -0.33, -0.4),
                ],
                col,
                Tube::w(0.04)
                    .t(0.01)
                    .seg(9)
                    .rad(5)
                    .nrm(v(q * 0.15, 0.1, -1.0))
                    .taper(&|u| 0.6 + 0.5 * u),
            );
        }
    }
}

/// Half axes `(A(y), B(y))` of the torso scaled by `w`.
fn torso_axes(y: f64, w: f64) -> (f64, f64) {
    let k = ((y - 0.8) / 0.35).clamp(0.0, 1.0);
    (
        (0.258 + 0.048 * k) * w,
        (0.156 + 0.022 * k) * (0.4 + 0.6 * w),
    )
}

/// The torso narrowed at the waist and the neck.
fn torso(s: &mut Sculpt, g: NodeId, w: f64) {
    let def = |p: &mut Vec3| {
        let (a, b) = torso_axes(p.y + 1.05, w);
        p.x *= a / 0.3;
        p.z *= b / 0.178;
        if p.z > 0.1 && p.y > 0.02 {
            p.z += 0.012 * js_sin((p.x.abs() / 0.28).min(1.0) * PI);
        }
    };
    let geo = s.rbox_with(0.6, 0.55, 0.356, 0.11, Some(2), Some([1, 3, 1]), Some(&def));
    s.add(g, geo, c::SKIN, Add::new().at(0.0, 1.05, 0.0));
    let geo = s.cyl(0.11, 0.125, 0.12, 12, false);
    s.add(g, geo, c::SKIN, Add::new().at(0.0, 1.34, 0.0));
}

/// The ragged bottom of a tunic.
fn ragged_skirt(s: &mut Sculpt, g: NodeId, col: u32, col2: u32, len: f64) {
    let n = 15u32;
    for i in 0..n {
        let th = (fi(i) / fi(n)) * PI * 2.0 + 0.1;
        let r = super_r(0.292, 0.19, 4.0, th);
        let w = 0.064;
        let h = len * (1.0 + 0.16 * js_sin(fi(i) * 2.4) + 0.1 * js_sin(fi(i) * 5.1));
        let flap = s.grp(g, js_sin(th) * r, 0.8, js_cos(th) * r, th);
        let geo = s.prism(
            &[
                (-w, 0.02),
                (w, 0.02),
                (w * 0.95, -h * 0.72),
                (w * 0.25, -h),
                (-w * 0.35, -h * 0.78),
                (-w * 0.9, -h * 0.9),
            ],
            0.022,
        );
        let colour = if i % 2 != 0 { col } else { col2 };
        s.add(
            flap,
            geo,
            colour,
            Add::new().at(0.0, 0.0, -0.012).rot(-0.2, 0.0, 0.0),
        );
    }
}

/// A loincloth in front (`dir` = 1) or behind (−1).
fn loincloth(s: &mut Sculpt, g: NodeId, dir: f64, h: f64, w: f64, z0: f64) {
    let def = |p: &mut Vec3| {
        let t = 0.5 - p.y / h;
        let x = p.x;
        p.x *= 1.0 + 0.16 * t;
        p.z += 0.09 * js_pow(t.max(0.0), 0.8) + 0.011 * t * js_sin(x * 58.0) - 0.25 * x * x;
        if t > 0.5 {
            p.y -= (t - 0.5) * 2.0 * (0.045 - x.abs() * 0.4 + 0.014 * js_sin(x * 95.0));
        }
    };
    let geo = s.rbox_with(w, h, 0.028, 0.012, None, Some([6, 4, 1]), Some(&def));
    let m = s.add(g, geo, TEAM, Add::new().at(0.0, 0.815 - h / 2.0, dir * z0));
    if dir < 0.0 {
        s.tree.node(m).rot_y(PI);
    }
    for i in -3i32..=3 {
        let x = f64::from(i) * 0.033 * (w / 0.25);
        let rz = if i % 2 != 0 { 0.6 } else { -0.6 };
        stitch(
            s,
            m,
            x * 1.1,
            -h * 0.3 - 0.02 + x.abs() * 0.3,
            0.105 + 0.009 * js_sin(x * 58.0) - 0.25 * x * x,
            rz,
            0.0,
            c::BONE,
        );
    }
}

/// A leather belt, optionally with a bone buckle.
fn belt(s: &mut Sculpt, g: NodeId, buckle: bool, a: f64, b: f64) {
    let geo = s.shell(
        &|vv, _| (a, b, 0.006 * js_sin(vv * PI)),
        &|_| 0.772,
        &|_| 0.852,
        Some(0.03),
        Some(32),
        Some(1),
        None,
    );
    s.add(g, geo, c::STRAP, Add::new());
    for y in [0.786, 0.838] {
        let geo = s.shell(
            &|_, _| (a + 0.005, b + 0.005, 0.0),
            &|_| y - 0.005,
            &|_| y + 0.005,
            Some(0.01),
            Some(24),
            Some(1),
            None,
        );
        s.add(g, geo, c::LINEN, Add::new().detail());
    }
    if buckle {
        let geo = s.rbox(0.125, 0.105, 0.036, 0.016);
        s.add(g, geo, c::BONE, Add::new().at(0.0, 0.812, b + 0.012));
        let geo = s.rbox(0.07, 0.052, 0.022, 0.009);
        s.add(g, geo, c::STRAP, Add::new().at(0.0, 0.812, b + 0.025));
        let geo = s.rbox(0.018, 0.085, 0.022, 0.008);
        s.add(g, geo, c::BONE, Add::new().at(0.0, 0.812, b + 0.034));
    }
}

/// A pouch on the belt.
#[allow(clippy::too_many_arguments)]
fn pouch(s: &mut Sculpt, g: NodeId, x: f64, y: f64, z: f64, ry: f64, flap: impl Into<Col>) {
    let p = s.grp(g, x, y, z, ry);
    let geo = s.rbox_with(
        0.125,
        0.135,
        0.085,
        0.04,
        Some(2),
        None,
        Some(&|q: &mut Vec3| q.x *= 1.0 - q.y * 1.4),
    );
    s.add(p, geo, c::HIDE_DK, Add::new());
    let geo = s.rbox(0.132, 0.068, 0.098, 0.028);
    s.add(p, geo, flap, Add::new().at(0.0, 0.045, 0.003));
    let geo = s.rbox(0.028, 0.042, 0.022, 0.009);
    s.add(p, geo, c::BONE, Add::new().at(0.0, 0.01, 0.054));
    let geo = s.rbox(0.05, 0.1, 0.018, 0.008);
    s.add(p, geo, c::STRAP, Add::new().at(0.0, 0.09, -0.02));
}

/// A flint knife in a sheath of bast.
fn knife(s: &mut Sculpt, g: NodeId, x: f64, y: f64, z: f64, rz: f64) {
    let k = s.grp(g, x, y, z, 0.0);
    s.tree.node(k).set_rot(-0.12, 0.15, rz);
    let geo = s.rbox_with(
        0.068,
        0.2,
        0.036,
        0.015,
        Some(2),
        Some([1, 3, 1]),
        Some(&|q: &mut Vec3| {
            if q.y < 0.0 {
                q.x *= 1.0 + q.y * 5.0;
            }
        }),
    );
    s.add(k, geo, c::LINEN, Add::new().at(0.0, -0.105, 0.0));
    let geo = s.rbox(0.078, 0.03, 0.046, 0.013);
    s.add(k, geo, c::STRAP, Add::new().at(0.0, -0.018, 0.0));
    let geo = s.rbox_with(
        0.042,
        0.115,
        0.038,
        0.016,
        None,
        None,
        Some(&|q: &mut Vec3| q.x *= 1.0 + q.y * q.y * 90.0),
    );
    s.add(k, geo, c::BONE, Add::new().at(0.0, 0.058, 0.0));
    for yy in [0.035, 0.075] {
        let geo = s.rbox(0.046, 0.022, 0.043, 0.01);
        s.add(k, geo, c::STRAP, Add::new().at(0.0, yy, 0.0));
    }
    for i in 0..3 {
        stitch(s, k, 0.0, -0.06 - fi(i) * 0.035, 0.02, 1.2, 0.0, c::STRAP);
    }
}

/// A necklace: a thong with fangs or shells and beads.
#[allow(clippy::too_many_arguments)]
fn necklace(s: &mut Sculpt, g: NodeId, n: u32, y0: f64, z0: f64, fang: bool, bead: impl Into<Col>) {
    let bead = bead.into();
    let pts: Vec<Vec3> = (0..=12u32)
        .map(|i| {
            let a = (fi(i) / 12.0 - 0.5) * 2.0;
            v(
                a * 0.19,
                y0 + 0.165 * js_pow(a.abs(), 2.2),
                z0 - 0.09 * js_pow(a.abs(), 4.0),
            )
        })
        .collect();
    s.tube(
        g,
        &pts,
        c::STRAP,
        Tube::w(0.009).seg(20).rad(4).nrm(v(0.0, 0.0, 1.0)),
    );
    let half = (fi(n) - 1.0) / 2.0;
    for i in 0..n {
        let k = fi(i) - half;
        let x = k * 0.058;
        let y = y0 + 0.165 * js_pow((x / 0.19).abs(), 2.2);
        let l = 0.108 - k.abs() * 0.014;
        if fang {
            let sign = super::kit::js_sign(if k == 0.0 { 1.0 } else { k });
            s.tube(
                g,
                &[
                    v(x, y + 0.006, z0 + 0.008),
                    v(x * 1.03, y - l * 0.5, z0 + 0.028),
                    v(x - 0.008 * sign, y - l, z0 + 0.016),
                ],
                c::BONE,
                Tube::w(0.021)
                    .t(0.018)
                    .seg(5)
                    .rad(6)
                    .nrm(v(0.0, 0.0, 1.0))
                    .taper(&|u| js_pow(1.0 - u, 0.6)),
            );
        } else {
            let geo = s.ell(0.027, 0.034, 0.012, 8, 5);
            s.add(g, geo, c::BONE, Add::new().at(x, y - 0.02, z0 + 0.014));
        }
        let geo = s.rbox(0.034, 0.022, 0.034, 0.01);
        s.add(g, geo, bead, Add::new().at(x, y, z0 + 0.008).detail());
    }
}

/// A fur pauldron.
fn pauldron(s: &mut Sculpt, g: NodeId, x: f64, y: f64) {
    let pd = s.grp(g, x, y, 0.0, 0.0);
    s.tree.node(pd).rot_z(-0.28);
    let geo = s.ell_cap(0.165, 0.125, 0.185, 14, 6, PI * 0.56);
    s.add(pd, geo, c::FUR, Add::new().grain(0.1));
    let rows: [(f64, u32); 4] = [(1.5, 15), (1.12, 13), (0.72, 10), (0.3, 5)];
    for (r, &(ph, cnt)) in (0u32..).zip(rows.iter()) {
        for i in 0..cnt {
            let th = ((fi(i) + fi(r % 2) * 0.5) / fi(cnt)) * PI * 2.0 + s.rr(-0.08, 0.08);
            let o = v(js_sin(ph) * js_sin(th), js_cos(ph), js_sin(ph) * js_cos(th));
            let p = v(o.x * 0.16, o.y * 0.122, o.z * 0.18);
            let d = v(
                js_cos(ph) * js_sin(th) + o.x * 0.28,
                -js_sin(ph) - 0.1,
                js_cos(ph) * js_cos(th) + o.z * 0.28,
            );
            let len = s.rr(0.095, 0.125);
            let col = [c::FUR, c::FUR_LT, c::FUR_TIP][((i + r) % 3) as usize];
            tuft(s, pd, p, d, o.normalize(), len, 0.046, col, false);
        }
    }
}

/// A feather with a dark shaft and a tip in the owner colour.
fn feather(s: &mut Sculpt, g: NodeId, pos: Vec3, rx: f64, rz: f64, l: f64) {
    let f = s.grp(g, pos.x, pos.y, pos.z, 0.0);
    s.tree.node(f).set_rot(rx, 0.0, rz);
    s.tube(
        f,
        &[
            v(0.0, 0.0, 0.0),
            v(0.012, l * 0.55, -0.012),
            v(0.0, l, -0.045),
        ],
        c::BONE,
        Tube::w(0.052)
            .t(0.01)
            .seg(8)
            .rad(5)
            .nrm(v(0.0, 0.0, 1.0))
            .taper(&|u| {
                if u < 0.18 {
                    0.18
                } else {
                    js_sin((((u - 0.1) / 0.9) * 0.88 + 0.08).min(1.0) * PI)
                }
            }),
    );
    s.tube(
        f,
        &[v(0.0, l * 0.74, -0.026), v(0.0, l * 1.02, -0.048)],
        TEAM,
        Tube::w(0.033)
            .t(0.016)
            .seg(3)
            .rad(5)
            .nrm(v(0.0, 0.0, 1.0))
            .taper(&|u| 1.0 - 0.85 * u),
    );
    s.tube(
        f,
        &[v(0.0, 0.0, 0.012), v(0.01, l * 0.7, -0.012)],
        c::STRAP,
        Tube::w(0.007).seg(4).rad(4).nrm(v(0.0, 0.0, 1.0)).detail(),
    );
}

fn dir(x: f64, y: f64, z: f64) -> Vec3 {
    v(x, y, z).normalize()
}

/// The warrior: a war hammer in the right hand, a round plank shield in the
/// left one.
#[allow(clippy::too_many_lines)]
fn sculpt_wojownik(low: bool) -> Sculpt {
    let mut sc = Sculpt::new(7, low);
    let s = &mut sc;
    leg(s, LegOpts::new(1.0, [0.0, 0.15], [0.0, 0.165], 0.22));
    leg(s, LegOpts::new(-1.0, [0.0, -0.05], [0.0, -0.17], -0.38));

    let hips = s.grp(ROOT, 0.0, 0.0, 0.0, 0.06);
    let geo = s.rbox(0.53, 0.2, 0.31, 0.09);
    s.add(hips, geo, c::HIDE_DK, Add::new().at(0.0, 0.755, 0.0));
    ragged_skirt(s, hips, c::HIDE, c::HIDE_LT, 0.22);
    loincloth(s, hips, 1.0, 0.39, 0.25, 0.216);
    loincloth(s, hips, -1.0, 0.42, 0.25, 0.216);
    belt(s, hips, true, 0.306, 0.21);
    pouch(s, hips, -0.2, 0.725, 0.232, -0.3, c::HIDE);
    knife(s, hips, 0.215, 0.79, 0.235, 0.2);

    let up = s.grp(ROOT, 0.0, 0.0, 0.0, 0.18);
    torso(s, up, 1.0);
    let top = |th: f64| {
        let x = (js_sin(th) * super_r(0.33, 0.2, 5.0, th)) / 0.33;
        1.135 + 0.13 * x + 0.006 * js_sin(th * 9.0)
    };
    let geo = s.shell(
        &|vv, th| {
            let y = 0.8 + (top(th) - 0.8) * vv;
            let fold = 0.008 * js_sin(th * 5.0 + vv * 5.0) * js_sin(vv * PI);
            let (a, b) = torso_axes(y, 1.0);
            (a + 0.026, b + 0.028, fold)
        },
        &|_| 0.8,
        &top,
        Some(0.022),
        Some(40),
        Some(4),
        Some(5.0),
    );
    s.add(up, geo, c::HIDE, Add::new().grain(0.09));
    let edge: Vec<Vec3> = (0..36u32)
        .map(|i| {
            let th = (fi(i) / 36.0) * PI * 2.0;
            let y = top(th);
            let (a, b) = torso_axes(y, 1.0);
            let r = super_r(a + 0.028, b + 0.03, 5.0, th);
            v(js_sin(th) * r, y, js_cos(th) * r)
        })
        .collect();
    s.tube(
        up,
        &edge,
        c::HIDE_DK,
        Tube::w(0.02)
            .t(0.014)
            .closed()
            .seg(40)
            .rad(5)
            .c(v(0.0, 1.1, 0.0)),
    );
    for i in 0..36u32 {
        let th = (fi(i) / 36.0) * PI * 2.0;
        let y = top(th) - 0.042;
        let (a, b) = torso_axes(y, 1.0);
        let r = super_r(a + 0.036, b + 0.038, 5.0, th);
        stitch(s, up, js_sin(th) * r, y, js_cos(th) * r, 0.45, th, c::SINEW);
    }
    s.tube(
        up,
        &[
            v(0.19, 1.2, 0.208),
            v(0.195, 1.3, 0.168),
            v(0.2, 1.345, 0.0),
            v(0.195, 1.3, -0.168),
            v(0.19, 1.2, -0.208),
        ],
        c::HIDE,
        Tube::w(0.1).t(0.018).seg(12).rad(8).c(v(0.19, 1.12, 0.0)),
    );
    // back: a seam, a patch, the shield strap with a bone buckle
    s.tube(
        up,
        &[
            v(0.0, 0.86, -0.198),
            v(0.004, 0.98, -0.213),
            v(0.0, 1.11, -0.218),
        ],
        c::STRAP,
        Tube::w(0.01).t(0.008).seg(6).rad(4).nrm(v(0.0, 0.0, -1.0)),
    );
    for i in 0..6 {
        for q in [-1.0, 1.0] {
            stitch(
                s,
                up,
                0.0,
                0.88 + fi(i) * 0.042,
                -0.21 - 0.008 * (fi(i) / 3.0).min(1.0),
                q * 0.85,
                0.0,
                c::SINEW,
            );
        }
    }
    let patch = s.grp(up, 0.145, 0.965, -0.215, 0.0);
    s.tree.node(patch).set_rot(0.05, PI, -0.12);
    let geo = s.rbox(0.145, 0.135, 0.022, 0.009);
    s.add(patch, geo, c::LINEN, Add::new());
    for i in 0..4 {
        for q in [-1.0, 1.0] {
            stitch(
                s,
                patch,
                -0.05 + fi(i) * 0.034,
                q * 0.064,
                0.012,
                0.15,
                0.0,
                c::STRAP,
            );
            stitch(
                s,
                patch,
                q * 0.069,
                -0.048 + fi(i) * 0.033,
                0.012,
                1.45,
                0.0,
                c::STRAP,
            );
        }
    }
    s.tube(
        up,
        &[
            v(0.232, 1.0, 0.224),
            v(0.234, 1.2, 0.225),
            v(0.23, 1.32, 0.16),
            v(0.21, 1.37, 0.0),
            v(0.17, 1.3, -0.175),
            v(0.08, 1.18, -0.236),
            v(-0.09, 1.0, -0.234),
            v(-0.24, 0.85, -0.2),
        ],
        c::STRAP,
        Tube::w(0.028).t(0.01).seg(26).rad(5).c(v(0.0, 1.02, 0.0)),
    );
    s.tube(
        up,
        &[
            v(0.232, 1.02, 0.224),
            v(0.232, 0.92, 0.218),
            v(0.23, 0.83, 0.2),
        ],
        c::STRAP,
        Tube::w(0.028).t(0.01).seg(4).rad(5).nrm(v(0.0, 0.0, 1.0)),
    );
    let geo = s.rbox(0.072, 0.052, 0.022, 0.009);
    s.add(
        up,
        geo,
        c::BONE,
        Add::new().at(-0.09, 1.0, -0.245).rot(0.0, PI, 0.8),
    );
    let geo = s.rbox(0.068, 0.046, 0.02, 0.008);
    s.add(up, geo, c::BONE, Add::new().at(0.232, 1.0, 0.236));
    necklace(s, up, 5, 1.155, 0.222, true, TEAM);
    pauldron(s, up, 0.385, 1.262);

    // right arm with the hammer
    let sr = v(-0.4, 1.215, 0.06);
    let er = add_s(sr, dir(-0.82, 0.12, 0.22), 0.28);
    let hr = add_s(er, dir(-0.1, 0.76, 0.62), 0.34);
    arm(
        s,
        sr,
        er,
        hr,
        v(1.0, 0.2, 0.9),
        ArmOpts {
            bracer: Some(c::HIDE_DK),
            ..ArmOpts::default()
        },
    );
    let h_dir = dir(-0.2, 0.88, -0.42);
    let ham = s.frame(ROOT, hr, hr.plus(h_dir), hr.minus(er));
    fist(s, ham, 1.0);
    s.tube(
        ham,
        &[
            v(0.0, -0.235, 0.0),
            v(0.004, -0.1, 0.0),
            v(0.0, 0.15, 0.0),
            v(-0.012, 0.4, 0.0),
            v(0.0, 0.66, 0.0),
        ],
        c::WOOD,
        Tube::w(0.032)
            .seg(12)
            .rad(8)
            .nrm(v(0.0, 0.0, 1.0))
            .taper(&|u| 1.12 - 0.16 * js_sin(u * PI)),
    );
    let geo = s.rbox(0.085, 0.055, 0.085, 0.025);
    s.add(ham, geo, c::WOOD_DK, Add::new().at(0.0, -0.235, 0.0));
    let coil = |s: &mut Sculpt, y0: f64, y1: f64, turns: f64, col: u32| {
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let n = js_round(turns * 7.0) as usize;
        #[allow(clippy::cast_precision_loss)]
        let pts: Vec<Vec3> = (0..=n)
            .map(|i| {
                let a = (i as f64 / 7.0) * PI * 2.0;
                v(
                    js_sin(a) * 0.037,
                    y0 + ((y1 - y0) * i as f64) / n as f64,
                    js_cos(a) * 0.037,
                )
            })
            .collect();
        s.tube(
            ham,
            &pts,
            col,
            Tube::w(0.015)
                .t(0.009)
                .seg(n)
                .rad(4)
                .c(v(0.0, (y0 + y1) / 2.0, 0.0)),
        );
    };
    coil(s, -0.195, -0.1, 3.0, c::STRAP);
    coil(s, 0.11, 0.23, 4.0, c::STRAP);
    coil(s, 0.39, 0.45, 2.5, c::LINEN);
    s.tube(
        ham,
        &[
            v(0.03, -0.2, 0.02),
            v(0.062, -0.25, 0.03),
            v(0.052, -0.33, 0.04),
        ],
        c::STRAP,
        Tube::w(0.012)
            .t(0.006)
            .seg(5)
            .rad(4)
            .nrm(v(0.0, 0.0, 1.0))
            .detail(),
    );
    // the head of the hammer: two stone blocks lashed across
    let hd = s.grp(ham, 0.0, 0.56, 0.0, 0.0);
    let ax = apply_quat(
        v(-0.97, 0.0, 0.24),
        quat_invert(s.tree.nodes[ham].quaternion),
    );
    s.tree.node(hd).rot_y(js_atan2(-ax.z, ax.x));
    let geo = s.rbox_with(
        0.5,
        0.235,
        0.215,
        0.05,
        Some(2),
        Some([8, 1, 1]),
        Some(&|p: &mut Vec3| {
            let a = (p.x.abs() / 0.25).min(1.0);
            let f = 0.82 + 0.23 * smoothstep(a, 0.3, 0.72) - 0.05 * smoothstep(a, 0.86, 1.0);
            p.y *= f;
            p.z *= f;
            p.y += 0.004 * js_sin(p.x * 40.0 + p.z * 30.0);
            p.z += 0.004 * js_sin(p.x * 33.0 + p.y * 34.0);
            p.x += 0.004 * js_sin(p.y * 31.0 + p.z * 27.0);
        }),
    );
    s.add(hd, geo, c::STONE, Add::new().grain(0.14));
    let ring = |s: &mut Sculpt, x0: f64, dx: f64, col: u32, a: f64, b: f64| {
        let pts: Vec<Vec3> = (0..16u32)
            .map(|i| {
                let th = (fi(i) / 16.0) * PI * 2.0;
                let r = super_r(a, b, 4.0, th);
                v(x0 + dx * js_cos(th), js_cos(th) * r, js_sin(th) * r)
            })
            .collect();
        s.tube(
            hd,
            &pts,
            col,
            Tube::w(0.0135)
                .t(0.011)
                .closed()
                .seg(22)
                .rad(4)
                .c(v(x0, 0.0, 0.0)),
        );
    };
    for off in [-0.014, 0.014] {
        ring(s, off, 0.075, c::LINEN, 0.102, 0.095);
        ring(s, off, -0.075, c::LINEN, 0.102, 0.095);
    }
    for x in [-0.092, 0.092] {
        ring(s, x, 0.0, c::STRAP, 0.106, 0.099);
    }

    // left arm with the round plank shield
    let sl = v(0.4, 1.2, -0.05);
    let el = add_s(sl, dir(0.5, -0.82, 0.14), 0.27);
    let hl = add_s(el, dir(0.45, 0.0, 0.9), 0.33);
    arm(
        s,
        sl,
        el,
        hl,
        v(-0.6, 0.2, 0.6),
        ArmOpts {
            bracer: Some(c::HIDE_DK),
            ..ArmOpts::default()
        },
    );
    let ns = dir(0.4, 0.12, 0.91);
    let fl = s.frame(ROOT, hl, hl.plus(v(-0.9, 0.1, 0.4)), ns);
    fist(s, fl, -1.0);
    let sh = s.grp(ROOT, 0.0, 0.0, 0.0, 0.0);
    s.tree.node(sh).position = add_s(hl, ns, 0.165);
    {
        let x = v(0.0, 1.0, 0.0).cross(ns).normalize();
        s.tree.node(sh).quaternion = super::three::quat_from_basis(x, ns.cross(x), ns);
        super::kit::rotate_on_axis(&mut s.tree, sh, v(0.0, 0.0, 1.0), -0.1);
    }
    let r = 0.31;
    let edges = [-r, -0.192, -0.065, 0.063, 0.191, r];
    let planks = [0xb0743a, 0x955a2a, 0xbd8444, 0x9e622f, 0xab7238];
    let big_y = |x: f64| (r * r - x * x).max(0.0).sqrt();
    for i in 0..5u32 {
        let k = i as usize;
        let a = edges[k] + 0.004;
        let b = edges[k + 1] - 0.004;
        let mut pts = Vec::with_capacity(12);
        for j in 0..=5u32 {
            let x = a + ((b - a) * fi(j)) / 5.0;
            pts.push((x, big_y(x)));
        }
        for j in (0..=5u32).rev() {
            let x = a + ((b - a) * fi(j)) / 5.0;
            pts.push((x, -big_y(x)));
        }
        let geo = s.prism(&pts, 0.034);
        s.add(
            sh,
            geo,
            planks[k],
            Add::new().at(0.0, 0.0, -0.014 + fi(i % 2) * 0.004),
        );
    }
    let rim: Vec<Vec3> = (0..24u32)
        .map(|i| {
            let a = (fi(i) / 24.0) * PI * 2.0;
            v(js_cos(a) * r, js_sin(a) * r, 0.004)
        })
        .collect();
    s.tube(
        sh,
        &rim,
        c::HIDE_DK,
        Tube::w(0.038).t(0.03).closed().seg(36).rad(6),
    );
    for i in 0..12u32 {
        let a = ((fi(i) + 0.5) / 12.0) * PI * 2.0;
        let geo = s.ell_cap(0.018, 0.014, 0.018, 6, 3, PI / 2.0);
        s.add(
            sh,
            geo,
            c::BONE,
            Add::new()
                .at(js_cos(a) * r, js_sin(a) * r, 0.032)
                .rot(PI / 2.0, 0.0, 0.0),
        );
    }
    let chev = |s: &mut Sculpt, y: f64, w: f64, h: f64, t: f64| {
        let geo = s.prism(
            &[
                (-w, y - h),
                (0.0, y),
                (w, y - h),
                (w, y - h - t),
                (0.0, y - t),
                (-w, y - h - t),
            ],
            0.012,
        );
        s.add(sh, geo, TEAM, Add::new().at(0.0, 0.0, 0.021));
    };
    chev(s, 0.258, 0.178, 0.106, 0.064);
    chev(s, -0.11, 0.146, 0.07, 0.062);
    let geo = s.cyl(0.098, 0.108, 0.024, 20, false);
    s.add(
        sh,
        geo,
        c::HIDE_DK,
        Add::new().at(0.0, 0.0, 0.034).rot(PI / 2.0, 0.0, 0.0),
    );
    let geo = s.ell_cap(0.08, 0.07, 0.08, 14, 5, PI / 2.0);
    s.add(
        sh,
        geo,
        c::STONE,
        Add::new()
            .at(0.0, 0.0, 0.042)
            .rot(PI / 2.0, 0.0, 0.0)
            .grain(0.08),
    );
    for i in 0..6u32 {
        let a = (fi(i) / 6.0) * PI * 2.0;
        let geo = s.ell_cap(0.009, 0.007, 0.009, 5, 3, PI / 2.0);
        s.add(
            sh,
            geo,
            c::BONE,
            Add::new()
                .at(js_cos(a) * 0.091, js_sin(a) * 0.091, 0.045)
                .rot(PI / 2.0, 0.0, 0.0)
                .detail(),
        );
    }
    for y in [-0.17, 0.17] {
        let geo = s.rbox(0.49, 0.055, 0.028, 0.011);
        s.add(sh, geo, c::WOOD_DK, Add::new().at(0.0, y, -0.03));
    }
    s.tube(
        sh,
        &[
            v(0.0, -0.17, -0.05),
            v(0.0, -0.13, -0.135),
            v(0.0, 0.0, -0.163),
            v(0.0, 0.13, -0.135),
            v(0.0, 0.17, -0.05),
        ],
        c::STRAP,
        Tube::w(0.025)
            .t(0.021)
            .seg(12)
            .rad(6)
            .nrm(v(0.0, 0.0, -1.0)),
    );
    for y in [-0.17, 0.17] {
        for x in [-0.2, 0.2] {
            let geo = s.ell_cap(0.015, 0.012, 0.015, 6, 3, PI / 2.0);
            s.add(
                sh,
                geo,
                c::BONE,
                Add::new()
                    .at(x, y, -0.044)
                    .rot(-PI / 2.0, 0.0, 0.0)
                    .detail(),
            );
        }
    }

    // head: beard, war paint in the owner colour, headband, hair in a tail
    let g = head(
        s,
        HeadOpts {
            yaw: 0.24,
            paint: Some(TEAM),
            beard: Beard::Full,
            grin: true,
            angry: true,
        },
    );
    hair(s, g, v(0.0, 0.215, -0.315), 0.33, true);
    headband(s, g, true);
    let geo = s.cyl(0.056, 0.056, 0.05, 10, true);
    s.add(
        g,
        geo,
        c::STRAP,
        Add::new().at(0.0, 0.22, -0.335).rot(-0.9, 0.0, 0.0),
    );
    for i in 0..7u32 {
        let a = (fi(i) / 7.0) * PI * 2.0;
        let (x, z) = (js_sin(a), js_cos(a));
        let col = if i % 3 != 0 { c::HAIR } else { c::HAIR_TIP };
        lock(
            s,
            g,
            &[
                v(x * 0.02, 0.215, -0.31),
                v(x * 0.065, 0.285 + z * 0.035, -0.42 - z * 0.02),
                v(x * 0.11, 0.16 + z * 0.03, -0.515 + z * 0.045),
                v(x * 0.095 + 0.02, -0.02 - 0.03 * x.abs(), -0.495 + z * 0.05),
            ],
            0.06,
            0.042,
            col,
            v(0.0, 0.13, -0.43),
            &leaf,
        );
    }
    sc
}

/// A javelin: a shaft along `+y` from 0 to `len`, a flint head, fletching.
fn javelin(s: &mut Sculpt, par: NodeId, len: f64) {
    let front = v(0.0, 0.0, 1.0);
    s.tube(
        par,
        &[v(0.0, 0.0, 0.0), v(0.0, len, 0.0)],
        c::WOOD_LT,
        Tube::w(0.022).seg(1).rad(7).nrm(front),
    );
    let geo = s.ell(0.05, 0.115, 0.022, 6, 6);
    s.add(
        par,
        geo,
        c::STONE,
        Add::new().at(0.0, len + 0.09, 0.0).grain(0.18),
    );
    for y in [len - 0.035, len - 0.005, len + 0.025] {
        let geo = s.cyl(0.031, 0.031, 0.018, 7, true);
        s.add(par, geo, c::SINEW, Add::new().at(0.0, y, 0.0));
    }
    let geo = s.cyl(0.028, 0.028, 0.06, 7, true);
    s.add(par, geo, TEAM, Add::new().at(0.0, len - 0.1, 0.0));
    for k in 0..2 {
        let (x1, x2) = if k != 0 {
            (0.05, 0.065)
        } else {
            (-0.04, -0.06)
        };
        let col = if k != 0 { TEAM } else { Col::Rgb(c::BONE) };
        s.tube(
            par,
            &[
                v(0.0, len - 0.1, 0.0),
                v(x1, len - 0.19, 0.02),
                v(x2, len - 0.28, 0.035),
            ],
            col,
            Tube::w(0.024)
                .t(0.006)
                .seg(5)
                .rad(4)
                .nrm(front)
                .taper(&leaf),
        );
    }
    let geo = s.cyl(0.026, 0.026, 0.03, 6, true);
    s.add(par, geo, c::STRAP, Add::new().at(0.0, 0.02, 0.0).detail());
}

/// The javelineer: an atlatl with a javelin over the right shoulder, two spare
/// javelins in the left hand.
#[allow(clippy::too_many_lines)]
fn sculpt_oszczepnik(low: bool) -> Sculpt {
    let mut sc = Sculpt::new(11, low);
    let s = &mut sc;
    leg(
        s,
        LegOpts::new(1.0, [0.02, 0.2], [0.05, 0.28], 0.2).bare_foot(),
    );
    leg(
        s,
        LegOpts::new(-1.0, [-0.02, -0.1], [-0.05, -0.28], -0.55).bare_foot(),
    );
    // bands below the knees
    let geo = s.rbox(0.258, 0.06, 0.266, 0.028);
    s.add(
        ROOT,
        geo,
        TEAM,
        Add::new().at(0.178, 0.36, 0.215).rot(0.2, 0.0, 0.0),
    );
    let geo = s.rbox(0.258, 0.06, 0.266, 0.028);
    s.add(
        ROOT,
        geo,
        c::HIDE_DK,
        Add::new().at(-0.19, 0.36, -0.14).rot(0.5, 0.0, 0.0),
    );

    let hips = s.grp(ROOT, 0.0, 0.0, 0.0, -0.18);
    let geo = s.rbox(0.5, 0.2, 0.3, 0.09);
    s.add(hips, geo, c::HIDE, Add::new().at(0.0, 0.755, 0.0));
    for i in 0..18u32 {
        let th = (fi(i) / 18.0) * PI * 2.0 + 0.17;
        let r = super_r(0.262, 0.172, 3.4, th);
        let n = v(js_sin(th), 0.0, js_cos(th));
        if n.x.abs() < 0.45 {
            continue;
        }
        let len = s.rr(0.2, 0.26);
        let col = if i % 2 != 0 { c::FUR_LT } else { c::FUR };
        tuft(
            s,
            hips,
            v(n.x * r, 0.79, n.z * r),
            v(n.x * 0.35, -1.0, n.z * 0.35),
            n,
            len,
            0.064,
            col,
            false,
        );
    }
    loincloth(s, hips, 1.0, 0.33, 0.22, 0.195);
    loincloth(s, hips, -1.0, 0.36, 0.24, 0.195);
    belt(s, hips, false, 0.285, 0.196);
    let geo = s.ell(0.05, 0.05, 0.022, 10, 5);
    s.add(hips, geo, c::BONE, Add::new().at(0.0, 0.812, 0.205));
    pouch(s, hips, 0.215, 0.73, 0.185, 0.45, c::HIDE_LT);

    let up = s.grp(ROOT, 0.0, 0.0, 0.0, -0.34);
    let w = 0.94;
    torso(s, up, w);
    let a = |y: f64| torso_axes(y, w).0;
    let b = |y: f64| torso_axes(y, w).1;
    for q in [-1.0, 1.0] {
        let geo = s.rbox(0.215, 0.13, 0.06, 0.028);
        s.add(
            up,
            geo,
            c::SKIN,
            Add::new().at(q * 0.115, 1.17, b(1.17) - 0.012),
        );
        for i in 0..2 {
            let geo = s.rbox(0.088, 0.066, 0.03, 0.014);
            s.add(
                up,
                geo,
                c::SKIN,
                Add::new().at(q * 0.049, 1.03 - fi(i) * 0.075, b(1.0) - 0.006),
            );
        }
    }
    // crossed straps with a bone clasp
    for q in [-1.0, 1.0] {
        let col = if q > 0.0 { c::STRAP } else { c::HIDE_DK };
        s.tube(
            up,
            &[
                v(q * (a(0.86) - 0.02), 0.86, b(0.86) + 0.008),
                v(q * 0.04, 1.08, b(1.1) + 0.028),
                v(-q * 0.16, 1.27, b(1.25) + 0.012),
                v(-q * 0.19, 1.34, 0.0),
                v(-q * 0.16, 1.25, -b(1.25) - 0.012),
                v(q * 0.02, 1.07, -b(1.07) - 0.02),
                v(q * (a(0.86) - 0.02), 0.86, -b(0.86) - 0.008),
            ],
            col,
            Tube::w(0.028).t(0.011).seg(20).rad(4).c(v(0.0, 1.05, 0.0)),
        );
    }
    let geo = s.ell(0.052, 0.052, 0.025, 10, 5);
    s.add(up, geo, c::BONE, Add::new().at(0.0, 1.082, b(1.1) + 0.036));
    let geo = s.ell(0.026, 0.026, 0.016, 8, 4);
    s.add(up, geo, TEAM, Add::new().at(0.0, 1.082, b(1.1) + 0.056));
    // a rolled hide in the owner colour on the back
    let rz = -b(1.0) - 0.078;
    let geo = s.cyl(0.078, 0.078, 0.4, 12, false);
    s.add(
        up,
        geo,
        TEAM,
        Add::new().at(0.0, 0.97, rz).rot(0.0, 0.0, PI / 2.0 + 0.16),
    );
    for q in [-1.0, 1.0] {
        let geo = s.ell(0.074, 0.074, 0.03, 10, 5);
        s.add(
            up,
            geo,
            c::HIDE_LT,
            Add::new()
                .at(q * 0.198, 0.97 + q * 0.032, rz)
                .rot(0.0, PI / 2.0, 0.0),
        );
        let geo = s.cyl(0.084, 0.084, 0.035, 12, true);
        s.add(
            up,
            geo,
            c::STRAP,
            Add::new()
                .at(q * 0.1, 0.97 + q * 0.016, rz)
                .rot(0.0, 0.0, PI / 2.0 + 0.16),
        );
    }
    necklace(s, up, 3, 1.16, b(1.18) + 0.045, false, c::STRAP);

    // right arm: the atlatl with a javelin over the shoulder
    let sr = v(-0.36, 1.22, -0.13);
    let er = add_s(sr, dir(-0.82, 0.04, -0.55), 0.29);
    let hr = add_s(er, dir(-0.14, 0.96, 0.24), 0.34);
    arm(
        s,
        sr,
        er,
        hr,
        v(0.6, 0.1, 0.8),
        ArmOpts {
            band: Some(TEAM),
            bracer: Some(c::HIDE),
            upper: None,
        },
    );
    let jd = dir(-0.17, 0.27, 1.0);
    let atl = s.frame(ROOT, hr, hr.plus(jd), v(0.0, 1.0, 0.0));
    fist(s, atl, 1.0);
    s.tube(
        atl,
        &[
            v(0.0, 0.17, 0.0),
            v(0.0, -0.05, 0.0),
            v(0.0, -0.25, 0.012),
            v(0.0, -0.46, 0.03),
        ],
        c::WOOD,
        Tube::w(0.032).t(0.024).seg(10).rad(6).nrm(v(0.0, 0.0, 1.0)),
    );
    s.tube(
        atl,
        &[
            v(0.0, -0.45, 0.026),
            v(0.0, -0.47, 0.09),
            v(0.0, -0.44, 0.135),
        ],
        c::BONE,
        Tube::w(0.027)
            .seg(5)
            .rad(6)
            .nrm(v(1.0, 0.0, 0.0))
            .taper(&|u| 1.0 - 0.65 * u),
    );
    let geo = s.ell(0.048, 0.07, 0.036, 8, 5);
    s.add(atl, geo, c::STONE, Add::new().at(0.0, -0.3, -0.012));
    for y in [-0.3, -0.19] {
        let geo = s.cyl(0.04, 0.04, 0.028, 8, true);
        s.add(atl, geo, c::SINEW, Add::new().at(0.0, y, 0.0));
    }
    let jv = s.grp(atl, 0.0, -0.44, 0.122, 0.0);
    javelin(s, jv, 1.34);
    // thumb and finger holding the shaft
    let geo = s.rbox(0.05, 0.07, 0.13, 0.024);
    s.add(atl, geo, c::SKIN, Add::new().at(0.052, 0.02, 0.07));
    let geo = s.rbox(0.05, 0.07, 0.11, 0.024);
    s.add(atl, geo, c::SKIN, Add::new().at(-0.052, 0.04, 0.075));

    // left arm: two spare javelins
    let sl = v(0.36, 1.21, 0.13);
    let el = add_s(sl, dir(0.7, -0.62, 0.35), 0.28);
    let hl = add_s(el, dir(0.12, 0.05, 1.0), 0.31);
    arm(
        s,
        sl,
        el,
        hl,
        v(-0.6, 0.2, 0.6),
        ArmOpts {
            band: Some(TEAM),
            bracer: Some(c::HIDE),
            upper: None,
        },
    );
    let fl = s.frame(ROOT, hl, hl.plus(v(0.14, 1.0, -0.02)), v(0.0, 0.0, 1.0));
    fist(s, fl, -1.0);
    for (x, z, tilt, len) in [(-0.022, 0.012, 0.04, 1.3), (0.028, -0.012, -0.06, 1.2)] {
        let sp = s.grp(fl, x, 0.0, z, 0.0);
        s.tree.node(sp).rot_z(tilt);
        let inner = s.grp(sp, 0.0, -0.56, 0.0, 0.0);
        javelin(s, inner, len);
    }

    let g = head(
        s,
        HeadOpts {
            yaw: 0.16,
            paint: Some(Col::Rgb(c::OCHRE)),
            beard: Beard::None,
            grin: true,
            angry: true,
        },
    );
    s.tube(
        g,
        &[
            fp(-0.21, 0.16, 0.006),
            fp(0.0, 0.176, 0.006),
            fp(0.21, 0.16, 0.006),
        ],
        c::OCHRE,
        Tube::w(0.016)
            .t(0.007)
            .seg(8)
            .rad(4)
            .nrm(v(0.0, 0.0, 1.0))
            .detail(),
    );
    hair(s, g, v(0.0, 0.2, -0.29), 0.3, true);
    headband(s, g, false);
    for i in 0..6u32 {
        let k = fi(i);
        let geo = s.ell(0.078 - k * 0.007, 0.064, 0.064 - k * 0.005, 8, 6);
        let odd = i % 2 != 0;
        let col = if odd { c::HAIR } else { c::HAIR_TIP };
        s.add(
            g,
            geo,
            col,
            Add::new()
                .at(
                    if odd { 0.014 } else { -0.014 },
                    0.1 - k * 0.085,
                    -0.378 - 0.012 * k.min(3.0),
                )
                .rot(0.0, 0.0, if odd { 0.5 } else { -0.5 }),
        );
    }
    // the root of the braid above the headband
    let geo = s.ell(0.064, 0.036, 0.07, 8, 5);
    s.add(g, geo, c::HAIR, Add::new().at(0.0, 0.19, -0.33));
    let geo = s.rbox(0.078, 0.038, 0.072, 0.015);
    s.add(g, geo, TEAM, Add::new().at(0.0, -0.39, -0.412));
    tuft(
        s,
        g,
        v(0.0, -0.4, -0.412),
        v(0.0, -1.0, 0.0),
        v(0.0, 0.0, -1.0),
        0.11,
        0.04,
        c::HAIR,
        false,
    );
    feather(s, g, v(-0.1, 0.21, -0.29), -0.4, 0.35, 0.36);
    feather(s, g, v(-0.2, 0.18, -0.28), -0.45, 0.8, 0.3);
    sc
}

/// The archer: a side stance at full draw, a long bow, a quiver, a cap.
#[allow(clippy::too_many_lines)]
fn sculpt_lucznik(low: bool) -> Sculpt {
    let mut sc = Sculpt::new(23, low);
    let s = &mut sc;
    let aim: f64 = 0.72;
    let d = v(js_sin(aim), 0.0, js_cos(aim));
    let chest = v(-js_cos(aim), 0.0, js_sin(aim));
    let twist = aim - PI / 2.0;
    leg(
        s,
        LegOpts::new(1.0, [-0.03, 0.14], [0.0, 0.25], 0.45).colours(c::HIDE_LT, c::HIDE_LT),
    );
    leg(
        s,
        LegOpts::new(-1.0, [0.0, -0.09], [-0.02, -0.22], -0.75).colours(c::HIDE_LT, c::HIDE_LT),
    );

    let hips = s.grp(ROOT, 0.0, 0.0, 0.0, twist * 0.5);
    let geo = s.rbox(0.52, 0.2, 0.31, 0.09);
    s.add(hips, geo, c::HIDE, Add::new().at(0.0, 0.755, 0.0));
    ragged_skirt(s, hips, c::HIDE_DK, c::HIDE, 0.19);
    loincloth(s, hips, 1.0, 0.34, 0.2, 0.216);
    belt(s, hips, true, 0.306, 0.21);
    pouch(s, hips, 0.215, 0.72, 0.21, 0.4, TEAM);
    knife(s, hips, -0.22, 0.78, 0.23, -0.18);

    let up = s.grp(ROOT, 0.0, 0.0, 0.0, twist);
    torso(s, up, 1.0);
    let a = |y: f64| torso_axes(y, 1.0).0;
    let b = |y: f64| torso_axes(y, 1.0).1;
    // a leather vest with lacing
    let geo = s.shell(
        &|vv, _| {
            let y = 0.82 + 0.4 * vv;
            (a(y) + 0.026, b(y) + 0.028, 0.0)
        },
        &|_| 0.82,
        &|_| 1.22,
        Some(0.022),
        Some(36),
        Some(3),
        Some(5.0),
    );
    s.add(up, geo, c::HIDE, Add::new().grain(0.09));
    for q in [-1.0, 1.0] {
        s.tube(
            up,
            &[
                v(q * 0.19, 1.2, b(1.2) + 0.016),
                v(q * 0.21, 1.315, 0.12),
                v(q * 0.215, 1.34, 0.0),
                v(q * 0.21, 1.315, -0.12),
                v(q * 0.19, 1.2, -b(1.2) - 0.016),
            ],
            c::HIDE,
            Tube::w(0.085)
                .t(0.02)
                .seg(10)
                .rad(7)
                .c(v(q * 0.19, 1.1, 0.0)),
        );
        s.tube(
            up,
            &[
                v(q * 0.052, 0.86, b(0.86) + 0.035),
                v(q * 0.06, 1.05, b(1.05) + 0.042),
                v(q * 0.11, 1.22, b(1.22) + 0.03),
            ],
            c::HIDE_DK,
            Tube::w(0.022).t(0.014).seg(6).rad(4).nrm(v(0.0, 0.0, 1.0)),
        );
    }
    for i in 0..4 {
        for q in [-1.0, 1.0] {
            let k = fi(i);
            s.tube(
                up,
                &[
                    v(-0.052, 0.9 + k * 0.075, b(0.95) + 0.044),
                    v(0.052, 0.9 + k * 0.075 + q * 0.055, b(0.95) + 0.044),
                ],
                c::SINEW,
                Tube::w(0.008).seg(1).rad(4).nrm(v(0.0, 0.0, 1.0)),
            );
        }
    }
    // fur collar
    for i in 0..26u32 {
        let th = (fi(i) / 26.0) * PI * 2.0;
        let n = v(js_sin(th), 0.0, js_cos(th));
        let p = v(n.x * 0.19, 1.335 - 0.035 * n.z.max(0.0), n.z * 0.15);
        let len = s.rr(0.09, 0.12);
        let col = [c::FUR, c::FUR_LT, c::FUR_TIP][(i % 3) as usize];
        tuft(
            s,
            up,
            p,
            v(n.x, -0.55, n.z),
            v(n.x * 0.4, 1.0, n.z * 0.4),
            len,
            0.042,
            col,
            false,
        );
    }
    necklace(s, up, 3, 1.11, b(1.15) + 0.05, true, TEAM);
    // the quiver across the back with fletched arrows
    let q = s.grp(up, -0.05, 1.04, -b(1.05) - 0.125, 0.0);
    s.tree.node(q).rot_z(0.5);
    let geo = s.cyl(0.095, 0.078, 0.5, 12, false);
    s.add(q, geo, TEAM, Add::new());
    for y in [-0.25, -0.04, 0.245] {
        let geo = s.cyl(0.102, 0.1, 0.045, 12, true);
        s.add(q, geo, c::STRAP, Add::new().at(0.0, y, 0.0));
    }
    let geo = s.ell_cap(0.08, 0.04, 0.08, 10, 4, PI / 2.0);
    s.add(
        q,
        geo,
        c::HIDE_DK,
        Add::new().at(0.0, -0.25, 0.0).rot(PI, 0.0, 0.0),
    );
    s.tube(
        q,
        &[v(0.108, -0.24, 0.0), v(0.108, 0.27, 0.0)],
        c::WOOD_LT,
        Tube::w(0.014).seg(1).rad(5).nrm(v(1.0, 0.0, 0.0)),
    );
    for i in 0..9u32 {
        let rz = if i % 2 != 0 { 0.7 } else { -0.7 };
        stitch(s, q, 0.0, -0.2 + fi(i) * 0.05, -0.096, rz, 0.0, c::SINEW);
    }
    for (x, z, h) in [
        (-0.045, -0.02, 0.17),
        (0.0, -0.035, 0.22),
        (0.046, -0.015, 0.19),
        (-0.015, 0.03, 0.15),
        (0.035, 0.035, 0.2),
    ] {
        s.tube(
            q,
            &[v(x * 0.7, 0.2, z * 0.7), v(x, 0.25 + h, z)],
            c::WOOD,
            Tube::w(0.012).seg(1).rad(5).nrm(v(0.0, 0.0, 1.0)),
        );
        for k in 0..3u32 {
            let ang = (fi(k) * PI * 2.0) / 3.0;
            let n = v(js_cos(ang), 0.0, js_sin(ang));
            let col = if k != 0 { Col::Rgb(c::BONE) } else { TEAM };
            s.tube(
                q,
                &[
                    v(x + n.x * 0.018, 0.25 + h - 0.12, z + n.z * 0.018),
                    v(x + n.x * 0.028, 0.25 + h - 0.05, z + n.z * 0.028),
                    v(x + n.x * 0.014, 0.25 + h - 0.005, z + n.z * 0.014),
                ],
                col,
                Tube::w(0.004).t(0.019).seg(3).rad(4).nrm(n),
            );
        }
    }
    s.tube(
        up,
        &[
            v(-0.2, 1.33, -0.16),
            v(-0.19, 1.37, 0.0),
            v(-0.14, 1.25, b(1.25) + 0.035),
            v(0.05, 1.04, b(1.04) + 0.045),
            v(0.24, 0.87, b(0.87) + 0.02),
        ],
        c::STRAP,
        Tube::w(0.027).t(0.012).seg(16).rad(4).c(v(0.0, 1.05, 0.0)),
    );

    // arms and the bow
    let y_up = v(0.0, 1.0, 0.0);
    let rot = |x: f64, y: f64, z: f64| apply_axis_angle(v(x, y, z), y_up, twist);
    let sl = rot(0.37, 1.23, 0.0);
    // the line of the shot is moved off the face
    let el = add_s(add_s(sl, d, 0.27), chest, 0.09).plus(v(0.0, 0.01, 0.0));
    let hl = add_s(add_s(sl, d, 0.55), chest, 0.2).plus(v(0.0, 0.09, 0.0));
    let fa = arm(s, sl, el, hl, chest, ArmOpts::default());
    // the archer's wrist guard: a slate plate on two straps
    {
        let l = el.distance_to(hl);
        for y in [l - 0.25, l - 0.11] {
            let geo = s.rbox(0.215, 0.032, 0.228, 0.015);
            s.add(fa, geo, c::STRAP, Add::new().at(0.0, y, 0.0));
        }
        let geo = s.rbox_k(0.11, 0.21, 0.05, 0.022, 2);
        s.add(
            fa,
            geo,
            c::STONE_DK,
            Add::new().at(0.0, l - 0.18, 0.11).grain(0.1),
        );
        for (x, y) in [
            (-0.03, -0.075),
            (0.03, -0.075),
            (-0.03, 0.075),
            (0.03, 0.075),
        ] {
            let geo = s.ell(0.01, 0.01, 0.008, 6, 4);
            s.add(
                fa,
                geo,
                c::BONE,
                Add::new().at(x, l - 0.18 + y, 0.137).detail(),
            );
        }
    }
    let fl = s.frame(ROOT, hl, hl.plus(y_up), d);
    fist(s, fl, 1.0);
    let half = 0.76;
    let bow_pt = |t: f64| {
        add_s(
            add_s(hl, y_up, t * half),
            d,
            -0.27 * t * t + 0.03 * js_pow(t.abs(), 6.0),
        )
    };
    let bow_pts: Vec<Vec3> = (0..=12u32).map(|i| bow_pt(-1.0 + fi(i) / 6.0)).collect();
    s.tube(
        ROOT,
        &bow_pts,
        c::WOOD_LT,
        Tube::w(0.043).t(0.023).seg(28).rad(7).nrm(d).taper(&|u| {
            let t = (u * 2.0 - 1.0).abs();
            if t < 0.16 {
                0.78
            } else {
                1.0 - 0.55 * js_pow((t - 0.16) / 0.84, 1.5)
            }
        }),
    );
    s.tube(
        ROOT,
        &[bow_pt(-0.14), bow_pt(0.0), bow_pt(0.14)],
        c::STRAP,
        Tube::w(0.042).t(0.042).seg(4).rad(8).nrm(d),
    );
    for t in [-0.55, 0.55] {
        s.tube(
            ROOT,
            &[bow_pt(t - 0.035), bow_pt(t + 0.035)],
            TEAM,
            Tube::w(0.043).t(0.032).seg(2).rad(8).nrm(d),
        );
    }
    for t in [-0.17, 0.17] {
        s.tube(
            ROOT,
            &[bow_pt(t - 0.022), bow_pt(t + 0.022)],
            c::SINEW,
            Tube::w(0.043).t(0.032).seg(2).rad(8).nrm(d),
        );
    }
    for t in [-1.0, 1.0] {
        s.tube(
            ROOT,
            &[bow_pt(t * 0.93), bow_pt(t * 1.015)],
            c::BONE,
            Tube::w(0.022).t(0.018).seg(2).rad(6).nrm(d),
        );
    }

    let sr = rot(-0.37, 1.23, 0.0);
    let anchor = add_s(chest.scale(0.375), d, -0.05).plus(v(0.0, 1.385, 0.0));
    let er = add_s(add_s(sr, chest, 0.2), d, -0.16).plus(v(0.0, 0.1, 0.0));
    let hand = add_s(anchor, d, -0.055);
    arm(
        s,
        sr,
        er,
        add_s(hand, d, -0.02),
        v(0.0, 1.0, 0.0),
        ArmOpts {
            bracer: Some(c::HIDE_DK),
            ..ArmOpts::default()
        },
    );
    // the drawing hand: a fist with the fingers on the string
    let fr = s.frame(ROOT, hand, hand.plus(y_up), d);
    let geo = s.rbox_k(0.13, 0.165, 0.13, 0.05, 2);
    s.add(fr, geo, c::SKIN, Add::new());
    for i in 0..3 {
        let geo = s.rbox(0.125, 0.046, 0.065, 0.022);
        s.add(
            fr,
            geo,
            c::SKIN,
            Add::new().at(-0.006, 0.048 - fi(i) * 0.048, 0.055),
        );
    }
    // the string and the arrow
    for t in [-0.97, 0.97] {
        s.tube(
            ROOT,
            &[bow_pt(t), anchor],
            c::SINEW,
            Tube::w(0.0085).seg(1).rad(4).nrm(chest),
        );
    }
    let a_dir = add_s(hl.plus(v(0.0, 0.115, 0.0)), chest, 0.052)
        .minus(anchor)
        .normalize();
    let tip = add_s(anchor, a_dir, anchor.distance_to(hl) + 0.2);
    s.tube(
        ROOT,
        &[add_s(anchor, a_dir, -0.01), tip],
        c::WOOD,
        Tube::w(0.015).seg(1).rad(6).nrm(chest),
    );
    let ar = s.frame(ROOT, tip, tip.plus(a_dir), chest);
    let geo = s.cone(0.047, 0.15, 4);
    s.add(
        ar,
        geo,
        c::STONE,
        Add::new()
            .at(0.0, 0.07, 0.0)
            .scale(1.0, 1.0, 0.45)
            .grain(0.15),
    );
    let geo = s.cyl(0.022, 0.022, 0.05, 6, true);
    s.add(ar, geo, c::SINEW, Add::new().at(0.0, -0.01, 0.0));
    let af = s.frame(ROOT, anchor, anchor.plus(a_dir), chest);
    for k in 0..3u32 {
        let ang = (fi(k) * PI * 2.0) / 3.0 + 0.4;
        let n = v(js_cos(ang), 0.0, js_sin(ang));
        let col = if k != 0 { Col::Rgb(c::BONE) } else { TEAM };
        s.tube(
            af,
            &[
                v(n.x * 0.018, 0.04, n.z * 0.018),
                v(n.x * 0.045, 0.09, n.z * 0.045),
                v(n.x * 0.018, 0.18, n.z * 0.018),
            ],
            col,
            Tube::w(0.004).t(0.024).seg(4).rad(4).nrm(n),
        );
    }

    // the head towards the target; a leather cap with a band and a feather
    let g = head(
        s,
        HeadOpts {
            yaw: aim,
            paint: None,
            beard: Beard::Short,
            grin: false,
            angry: true,
        },
    );
    let p = s.tree.nodes[g].position;
    s.tree.node(g).position = add_s(p, chest, -0.06);
    hair(s, g, v(0.0, -0.02, -0.33), 0.34, false);
    let geo = s.ell_cap(0.318, 0.215, 0.3, 18, 7, PI / 2.0);
    s.add(
        g,
        geo,
        c::HIDE_DK,
        Add::new().at(0.0, 0.15, 0.0).grain(0.08),
    );
    let geo = s.shell(
        &|vv, _| (0.322, 0.305, 0.006 * js_sin(vv * PI)),
        &|_| 0.14,
        &|_| 0.215,
        Some(0.04),
        Some(32),
        None,
        Some(3.0),
    );
    s.add(g, geo, TEAM, Add::new());
    for i in 0..4u32 {
        let th = (fi(i) / 4.0) * PI * 2.0 + PI / 4.0;
        s.tube(
            g,
            &[
                v(js_sin(th) * 0.31, 0.21, js_cos(th) * 0.29),
                v(js_sin(th) * 0.235, 0.32, js_cos(th) * 0.222),
                v(0.0, 0.37, 0.0),
            ],
            c::STRAP,
            Tube::w(0.012).t(0.008).seg(8).rad(4).c(v(0.0, 0.15, 0.0)),
        );
    }
    let geo = s.ell(0.04, 0.035, 0.04, 8, 5);
    s.add(g, geo, c::BONE, Add::new().at(0.0, 0.372, 0.0));
    for sx in [-1.0, 1.0] {
        let geo = s.rbox_with(
            0.05,
            0.22,
            0.17,
            0.024,
            None,
            None,
            Some(&|p: &mut Vec3| {
                if p.y < 0.0 {
                    p.z *= 1.0 + p.y * 2.4;
                }
            }),
        );
        s.add(
            g,
            geo,
            c::HIDE_DK,
            Add::new()
                .at(sx * 0.312, 0.05, -0.05)
                .rot(0.0, 0.0, sx * 0.07),
        );
        s.tube(
            g,
            &[
                v(sx * 0.315, -0.055, -0.05),
                v(sx * 0.3, -0.16, 0.02),
                v(sx * 0.27, -0.25, 0.08),
            ],
            c::STRAP,
            Tube::w(0.012)
                .t(0.008)
                .seg(6)
                .rad(4)
                .c(v(0.0, -0.1, 0.0))
                .detail(),
        );
    }
    feather(s, g, v(0.27, 0.2, -0.14), -0.55, -0.5, 0.34);
    sc
}

/// The scout: walking, a hand over the eyes, a forked staff, a bear cap, a
/// grass cloak and a hazel pack frame. No weapon.
#[allow(clippy::too_many_lines)]
fn sculpt_zwiadowca(low: bool) -> Sculpt {
    let mut sc = Sculpt::new(31, low);
    let s = &mut sc;
    leg(
        s,
        LegOpts::new(1.0, [0.01, 0.19], [0.01, 0.24], 0.14)
            .colours(c::HIDE_LT, c::HIDE_DK)
            .cover(Cover::Legging),
    );
    leg(
        s,
        LegOpts::new(-1.0, [-0.01, -0.09], [-0.01, -0.25], -0.3)
            .colours(c::HIDE_LT, c::HIDE_DK)
            .cover(Cover::Legging),
    );

    let hips = s.grp(ROOT, 0.0, 0.0, 0.0, 0.04);
    let geo = s.rbox(0.52, 0.2, 0.31, 0.09);
    s.add(hips, geo, c::HIDE, Add::new().at(0.0, 0.755, 0.0));
    ragged_skirt(s, hips, c::HIDE, c::HIDE_DK, 0.2);
    belt(s, hips, true, 0.306, 0.21);
    loincloth(s, hips, 1.0, 0.3, 0.17, 0.216);
    pouch(s, hips, 0.21, 0.72, 0.24, 0.3, TEAM);
    knife(s, hips, -0.215, 0.79, 0.235, -0.2);
    s.tube(
        hips,
        &[
            v(-0.11, 0.78, 0.23),
            v(-0.125, 0.7, 0.262),
            v(-0.12, 0.64, 0.268),
        ],
        c::STRAP,
        Tube::w(0.01).seg(6).rad(4).nrm(v(0.0, 0.0, 1.0)).detail(),
    );
    let geo = s.ell(0.04, 0.052, 0.032, 8, 5);
    s.add(hips, geo, c::LINEN, Add::new().at(-0.12, 0.61, 0.268));

    let up = s.grp(ROOT, 0.0, 0.0, 0.0, 0.08);
    torso(s, up, 1.0);
    let a = |y: f64| torso_axes(y, 1.0).0;
    let b = |y: f64| torso_axes(y, 1.0).1;
    // a coat of vertical strips of hide
    let geo = s.shell(
        &|vv, _| {
            let y = 0.82 + 0.42 * vv;
            (a(y) + 0.024, b(y) + 0.026, 0.0)
        },
        &|_| 0.82,
        &|_| 1.24,
        Some(0.022),
        Some(36),
        Some(3),
        Some(5.0),
    );
    s.add(up, geo, c::HIDE_LT, Add::new().grain(0.08));
    for x in [-0.16, 0.0, 0.16] {
        for q in [1.0, -1.0] {
            let middle = x == 0.0;
            let col = if middle { c::STRAP } else { c::HIDE_DK };
            s.tube(
                up,
                &[
                    v(x * 0.92, 0.84, q * (b(0.84) + 0.022)),
                    v(x, 1.04, q * (b(1.04) + 0.028)),
                    v(x, 1.22, q * (b(1.22) + 0.022)),
                ],
                col,
                Tube::w(if middle { 0.012 } else { 0.042 })
                    .t(0.012)
                    .seg(6)
                    .rad(5)
                    .nrm(v(0.0, 0.0, q)),
            );
        }
    }
    for i in 0..5u32 {
        for x in [-0.08, 0.08] {
            let rz = if i % 2 != 0 { 1.1 } else { -1.1 };
            stitch(
                s,
                up,
                x,
                0.9 + fi(i) * 0.065,
                b(0.95) + 0.036,
                rz,
                0.0,
                c::SINEW,
            );
        }
    }
    for q in [-1.0, 1.0] {
        s.tube(
            up,
            &[
                v(q * 0.19, 1.2, b(1.2) + 0.016),
                v(q * 0.21, 1.315, 0.12),
                v(q * 0.215, 1.342, 0.0),
                v(q * 0.2, 1.315, -0.12),
                v(q * 0.19, 1.2, -b(1.2) - 0.016),
            ],
            c::HIDE_LT,
            Tube::w(0.09)
                .t(0.02)
                .seg(10)
                .rad(7)
                .c(v(q * 0.19, 1.1, 0.0)),
        );
        // straps of the pack frame
        s.tube(
            up,
            &[
                v(q * 0.2, 0.93, b(0.93) + 0.028),
                v(q * 0.19, 1.18, b(1.18) + 0.042),
                v(q * 0.2, 1.37, 0.05),
                v(q * 0.19, 1.3, -0.2),
            ],
            c::STRAP,
            Tube::w(0.028)
                .t(0.012)
                .seg(14)
                .rad(4)
                .c(v(q * 0.19, 1.08, 0.0)),
        );
    }
    // a neckerchief in the owner colour
    let geo = s.shell(
        &|vv, _| {
            (
                0.205 - 0.03 * vv,
                0.17 - 0.02 * vv,
                0.012 * js_sin(vv * PI * 2.0),
            )
        },
        &|_| 1.3,
        &|_| 1.385,
        Some(0.05),
        Some(24),
        None,
        Some(2.4),
    );
    s.add(up, geo, TEAM, Add::new());
    let geo = s.prism(&[(-0.15, 0.0), (0.15, 0.0), (0.012, -0.21)], 0.024);
    s.add(
        up,
        geo,
        TEAM,
        Add::new()
            .at(0.0, 1.325, b(1.3) + 0.018)
            .rot(-0.07, 0.0, 0.0),
    );
    let geo = s.rbox(0.07, 0.05, 0.04, 0.02);
    s.add(up, geo, TEAM_DK, Add::new().at(0.0, 1.312, b(1.3) + 0.045));
    necklace(s, up, 1, 0.96, b(1.0) + 0.048, true, c::BONE);

    // the grass cloak: blades from the shoulders over back and sides
    let strand = |s: &mut Sculpt, p0: Vec3, p1: Vec3, col: u32, w: f64| {
        let mid = v(
            ((p0.x + p1.x) / 2.0) * 1.04,
            (p0.y + p1.y) / 2.0,
            p1.z * 0.92 + p0.z * 0.08,
        );
        let nrm = v(p1.x * 0.8, 0.0, if p1.z < 0.0 { -1.0 } else { 1.0 });
        s.tube(
            up,
            &[p0, mid, p1],
            col,
            Tube::w(w)
                .t(0.014)
                .seg(4)
                .rad(4)
                .nrm(nrm)
                .taper(&|u| 1.0 - 0.7 * js_pow(u, 2.5)),
        );
    };
    for r in 0..2u32 {
        for i in 0..15u32 {
            let f = (fi(i) - 7.0) / 7.0;
            let rf = fi(r);
            let x1 = f * 0.37 + s.rr(-0.012, 0.012);
            let y1 = (if r != 0 { 0.95 } else { 0.68 }) + s.rr(-0.05, 0.05) + f.abs() * 0.05;
            let col = if (i + r) % 3 == 0 {
                c::GRASS_DK
            } else {
                c::GRASS
            };
            strand(
                s,
                v(f * 0.27, 1.32 - rf * 0.01, -0.17 - rf * 0.025),
                v(x1, y1, -0.245 - rf * 0.045),
                col,
                0.036,
            );
        }
    }
    for q in [-1.0, 1.0] {
        for i in 0..6u32 {
            let z = 0.08 - fi(i) * 0.046;
            let x1 = q * (0.47 + s.rr(-0.01, 0.015));
            let y1 = 1.04 + s.rr(-0.05, 0.04) - if i > 2 { 0.1 } else { 0.0 };
            let col = if i % 3 == 0 { c::GRASS_DK } else { c::GRASS };
            strand(s, v(q * 0.29, 1.335, z * 0.6), v(x1, y1, z), col, 0.032);
        }
    }
    s.tube(
        up,
        &[
            v(-0.33, 1.3, 0.1),
            v(-0.26, 1.36, -0.1),
            v(0.0, 1.34, -0.2),
            v(0.26, 1.36, -0.1),
            v(0.33, 1.3, 0.1),
        ],
        c::GRASS_DK,
        Tube::w(0.035).seg(16).rad(6).c(v(0.0, 1.2, 0.0)),
    );

    // the hazel pack frame with a bundle, a rolled mat and a bark cup
    let pk = s.grp(up, 0.0, 0.0, -0.37, 0.0);
    for q in [-1.0, 1.0] {
        s.tube(
            pk,
            &[
                v(q * 0.2, 0.72, 0.0),
                v(q * 0.21, 1.2, -0.01),
                v(q * 0.17, 1.46, 0.01),
                v(q * 0.06, 1.53, 0.02),
                v(0.0, 1.535, 0.02),
            ],
            c::WOOD_LT,
            Tube::w(0.024).seg(14).rad(6).nrm(v(0.0, 0.0, 1.0)),
        );
    }
    for y in [0.78, 1.0, 1.34] {
        s.tube(
            pk,
            &[v(-0.24, y, 0.0), v(0.24, y, 0.0)],
            c::WOOD_LT,
            Tube::w(0.02).seg(1).rad(6).nrm(v(0.0, 0.0, 1.0)),
        );
    }
    let geo = s.rbox_k(0.34, 0.3, 0.17, 0.07, 2);
    s.add(
        pk,
        geo,
        c::FUR_TIP,
        Add::new().at(0.0, 1.0, -0.09).grain(0.14),
    );
    for x in [-0.085, 0.085] {
        let geo = s.rbox(0.03, 0.312, 0.186, 0.013);
        s.add(pk, geo, c::STRAP, Add::new().at(x, 1.0, -0.09));
    }
    for i in 0..9u32 {
        let dx = s.rr(-0.2, 0.2);
        let len = s.rr(0.08, 0.12);
        let col = if i % 2 != 0 { c::FUR_LT } else { c::FUR_TIP };
        tuft(
            s,
            pk,
            v(-0.14 + fi(i) * 0.035, 0.87, -0.15),
            v(dx, -1.0, -0.1),
            v(0.0, 0.0, -1.0),
            len,
            0.032,
            col,
            true,
        );
    }
    let geo = s.cyl(0.082, 0.082, 0.48, 12, false);
    s.add(
        pk,
        geo,
        c::GRASS,
        Add::new()
            .at(0.0, 1.235, -0.06)
            .rot(0.0, 0.0, PI / 2.0)
            .grain(0.12),
    );
    for q in [-1.0, 1.0] {
        let geo = s.ell(0.078, 0.078, 0.03, 10, 5);
        s.add(
            pk,
            geo,
            c::GRASS_DK,
            Add::new()
                .at(q * 0.24, 1.235, -0.06)
                .rot(0.0, PI / 2.0, 0.0),
        );
        let geo = s.cyl(0.09, 0.09, 0.07, 12, true);
        s.add(
            pk,
            geo,
            TEAM,
            Add::new()
                .at(q * 0.13, 1.235, -0.06)
                .rot(0.0, 0.0, PI / 2.0),
        );
    }
    let geo = s.cyl(0.06, 0.05, 0.14, 10, false);
    s.add(pk, geo, c::HIDE_DK, Add::new().at(0.23, 0.84, -0.07));
    let geo = s.cyl(0.064, 0.064, 0.025, 10, true);
    s.add(pk, geo, c::LINEN, Add::new().at(0.23, 0.9, -0.07).detail());

    // left arm: the hand over the eyes
    let sl = v(0.4, 1.22, 0.02);
    let el = v(0.62, 1.4, 0.19);
    let hl = v(0.335, 1.665, 0.35);
    arm(
        s,
        sl,
        el,
        hl,
        v(-0.2, 0.2, 1.0),
        ArmOpts {
            upper: Some(c::HIDE_LT),
            bracer: Some(c::HIDE_DK),
            band: None,
        },
    );
    let hand = s.frame(ROOT, hl, v(0.1, 1.755, 0.41), v(0.0, 1.0, -0.25));
    let geo = s.rbox(0.17, 0.17, 0.066, 0.03);
    s.add(hand, geo, c::SKIN, Add::new().at(0.0, 0.06, 0.0));
    for i in 0..4u32 {
        let geo = s.rbox(0.04, 0.13, 0.055, 0.019);
        s.add(
            hand,
            geo,
            c::SKIN,
            Add::new().at(-0.063 + fi(i) * 0.042, 0.18, 0.0),
        );
    }
    let geo = s.rbox(0.05, 0.11, 0.055, 0.023);
    s.add(
        hand,
        geo,
        c::SKIN,
        Add::new().at(0.1, 0.08, -0.015).rot(0.0, 0.0, -0.55),
    );

    // right arm: the staff
    let sr = v(-0.4, 1.21, 0.02);
    let er = add_s(sr, dir(-0.62, -0.74, 0.14), 0.29);
    let hr = add_s(er, dir(-0.04, -0.04, 1.0), 0.31);
    arm(
        s,
        sr,
        er,
        hr,
        v(0.6, 0.3, 0.3),
        ArmOpts {
            upper: Some(c::HIDE_LT),
            bracer: Some(c::HIDE_DK),
            band: None,
        },
    );
    let st = s.frame(ROOT, hr, hr.plus(v(0.0, 1.0, 0.0)), v(0.12, 0.0, 1.0));
    fist(s, st, 1.0);
    let y0 = -hr.y + 0.02;
    let y1 = 1.88 - hr.y;
    let front = v(0.0, 0.0, 1.0);
    s.tube(
        st,
        &[
            v(0.0, y0, 0.0),
            v(0.012, y0 * 0.45, 0.0),
            v(0.0, 0.0, 0.0),
            v(-0.012, y1 * 0.55, 0.0),
            v(0.004, y1, 0.0),
        ],
        c::WOOD,
        Tube::w(0.033).seg(18).rad(8).nrm(front),
    );
    for q in [-1.0, 1.0] {
        s.tube(
            st,
            &[
                v(0.004, y1 - 0.03, 0.0),
                v(q * 0.065, y1 + 0.07, 0.0),
                v(q * 0.085, y1 + 0.2, 0.0),
            ],
            c::WOOD,
            Tube::w(0.028)
                .seg(7)
                .rad(6)
                .nrm(front)
                .taper(&|u| 1.0 - 0.55 * u),
        );
    }
    for i in 0..4u32 {
        let geo = s.cyl(0.042, 0.042, 0.024, 8, true);
        let col = if i % 2 != 0 { Col::Rgb(c::STRAP) } else { TEAM };
        s.add(
            st,
            geo,
            col,
            Add::new().at(0.0, y1 - 0.14 + fi(i) * 0.027, 0.0),
        );
    }
    for k in 0..2 {
        let (x1, x2) = if k != 0 {
            (0.05, 0.06)
        } else {
            (-0.03, -0.045)
        };
        let col = if k != 0 { TEAM } else { Col::Rgb(c::BONE) };
        s.tube(
            st,
            &[
                v(0.0, y1 - 0.12, 0.03),
                v(x1, y1 - 0.24, 0.06),
                v(x2, y1 - 0.37, 0.065),
            ],
            col,
            Tube::w(0.028)
                .t(0.007)
                .seg(6)
                .rad(4)
                .nrm(front)
                .taper(&leaf),
        );
    }
    let geo = s.cone(0.034, 0.08, 6);
    s.add(
        st,
        geo,
        c::BONE,
        Add::new().at(0.0, y0 + 0.02, 0.0).rot(PI, 0.0, 0.0),
    );

    // head: a bear cap with ears and a chin strap
    let g = head(
        s,
        HeadOpts {
            yaw: 0.1,
            paint: None,
            beard: Beard::Full,
            grin: false,
            angry: false,
        },
    );
    hair(s, g, v(0.0, -0.05, -0.33), 0.36, false);
    let geo = s.ell_cap(0.32, 0.25, 0.302, 18, 8, PI / 2.0);
    s.add(g, geo, c::FUR, Add::new().at(0.0, 0.15, 0.0).grain(0.16));
    let geo = s.shell(
        &|vv, _| (0.332, 0.314, 0.02 * js_sin(vv * PI)),
        &|_| 0.14,
        &|_| 0.23,
        Some(0.06),
        Some(32),
        None,
        Some(3.0),
    );
    s.add(g, geo, c::FUR_LT, Add::new().grain(0.15));
    for r in 0..3u32 {
        let ph = [1.05, 0.68, 0.32][r as usize];
        let cnt: u32 = [15, 11, 6][r as usize];
        for i in 0..cnt {
            let th = ((fi(i) + fi(r % 2) * 0.5) / fi(cnt)) * PI * 2.0;
            let o = v(js_sin(ph) * js_sin(th), js_cos(ph), js_sin(ph) * js_cos(th));
            let p = v(o.x * 0.31, 0.15 + o.y * 0.24, o.z * 0.29);
            let len = s.rr(0.085, 0.115);
            let col = [c::FUR, c::FUR_LT, c::HIDE_DK][((i + r) % 3) as usize];
            tuft(
                s,
                g,
                p,
                v(o.x * 0.5, -0.8 * js_sin(ph), o.z * 0.5),
                o.normalize(),
                len,
                0.042,
                col,
                false,
            );
        }
    }
    for q in [-1.0, 1.0] {
        let geo = s.ell(0.075, 0.08, 0.042, 10, 6);
        s.add(g, geo, c::FUR, Add::new().at(q * 0.2, 0.36, -0.02));
        let geo = s.ell(0.042, 0.047, 0.02, 8, 5);
        s.add(g, geo, c::FUR_TIP, Add::new().at(q * 0.2, 0.357, 0.02));
        // the strap runs over the hair
        s.tube(
            g,
            &[
                v(q * 0.327, 0.15, 0.02),
                v(q * 0.352, 0.02, 0.05),
                v(q * 0.345, -0.11, 0.1),
                v(q * 0.245, -0.27, 0.2),
                v(0.0, -0.335, 0.24),
            ],
            c::STRAP,
            Tube::w(0.016).t(0.01).seg(12).rad(4).c(v(0.0, -0.05, 0.0)),
        );
    }
    let geo = s.rbox(0.075, 0.062, 0.04, 0.018);
    s.add(g, geo, TEAM, Add::new().at(0.0, 0.185, 0.326));
    sc
}

/// The baked geometries are shared by every token of a figure (the web's
/// module cache).
fn unit(
    cell: &'static OnceLock<Baked>,
    key: &str,
    sculpt: fn(bool) -> Sculpt,
    owner: u32,
) -> UnitModel {
    build_token(cell.get_or_init(|| bake(sculpt)), key, owner)
}

/// `buildWojownikOpus5`.
#[must_use]
pub fn build_wojownik_opus5(owner: u32) -> UnitModel {
    static CACHE: OnceLock<Baked> = OnceLock::new();
    unit(&CACHE, "kamien-wojownik", sculpt_wojownik, owner)
}

/// `buildOszczepnikOpus5`.
#[must_use]
pub fn build_oszczepnik_opus5(owner: u32) -> UnitModel {
    static CACHE: OnceLock<Baked> = OnceLock::new();
    unit(&CACHE, "kamien-oszczepnik", sculpt_oszczepnik, owner)
}

/// `buildLucznikOpus5`.
#[must_use]
pub fn build_lucznik_opus5(owner: u32) -> UnitModel {
    static CACHE: OnceLock<Baked> = OnceLock::new();
    unit(&CACHE, "kamien-lucznik", sculpt_lucznik, owner)
}

/// `buildZwiadowcaOpus5`.
#[must_use]
pub fn build_zwiadowca_opus5(owner: u32) -> UnitModel {
    static CACHE: OnceLock<Baked> = OnceLock::new();
    unit(&CACHE, "kamien-zwiadowca", sculpt_zwiadowca, owner)
}
