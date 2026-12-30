//! `kamien-avatar-g2.ts` (`a3e12ef35`): the shared blocks of the G2 avatar
//! figures (mace warrior, atlatl and Zulu javelineers, battering ram): rounded boxes,
//! tubes, sheets, the head with a painted face, limbs and fists, fur.
//!
//! One material per colour ([`Palette`]), every geometry indexed with
//! `position` + `normal`, and `finishUnit` merges the figure per material
//! ([`super::merge`]).

use std::collections::HashMap;
use std::f64::consts::PI;
use std::sync::Arc;

use super::merge::merge_unit_static_parts;
use super::three::{
    self, add_s, box_mesh, buffer, cone, cylinder, js_hypot_n, shape_of, torus, unit_sphere, v, v3,
};
use crate::geom::{
    self, extrude_geometry, CatmullRomCurve3, CurveType, ExtrudeOptions, Mesh, Vec3,
};
use crate::jsmath::{js_acos, js_cos, js_sin, js_tan};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::scene::{Geo, Geometry};

/// `[x, y, z]`.
pub type V3 = [f64; 3];

/// Silhouette dimensions `AV` (world units, `HEX_R` = 1).
pub mod av {
    /// Torso width.
    pub const TORSO_W: f64 = 0.190;
    /// Torso depth.
    pub const TORSO_D: f64 = 0.118;
    /// Head width.
    pub const HEAD_W: f64 = 0.214;
    /// Head height.
    pub const HEAD_H: f64 = 0.196;
    /// Head depth.
    pub const HEAD_D: f64 = 0.188;
    /// Head centre height.
    pub const HEAD_Y: f64 = 0.487;
    /// Shoulder half span.
    pub const SHOULDER_X: f64 = 0.122;
    /// Shoulder height.
    pub const SHOULDER_Y: f64 = 0.350;
    /// Upper arm length.
    pub const UP_ARM: f64 = 0.092;
    /// Forearm length.
    pub const FORE_ARM: f64 = 0.088;
}

/// One material per colour (`Palette`); roughness of the first use wins.
#[derive(Default)]
pub struct Palette {
    by: HashMap<u32, MatId>,
}

impl Palette {
    /// `p.m(color, roughness, metalness)`.
    pub fn m_full(
        &mut self,
        model: &mut UnitModel,
        color: u32,
        roughness: f64,
        metalness: f64,
    ) -> MatId {
        *self
            .by
            .entry(color)
            .or_insert_with(|| model.mat(color, metalness, roughness))
    }
}

/// `indexedPN`: drops the UVs, adds a sequential index when missing.
fn indexed_pn(mut m: Mesh) -> Mesh {
    m.uvs.clear();
    if m.indices.is_none() {
        #[allow(clippy::cast_possible_truncation)]
        let n = m.vertex_count() as u32;
        m.indices = Some((0..n).collect());
    }
    m
}

/// `fromArrays(pos, nor, idx)`.
#[allow(clippy::cast_possible_truncation)]
fn from_arrays(pos: &[f64], nor: &[f64], idx: Vec<u32>) -> Mesh {
    Mesh {
        positions: pos.iter().map(|&c| c as f32).collect(),
        normals: nor.iter().map(|&c| c as f32).collect(),
        uvs: Vec::new(),
        indices: Some(idx),
        groups: Vec::new(),
    }
}

/// Rounded box; `tt` / `tb` taper the cross-section at the top / bottom.
#[allow(clippy::too_many_arguments)]
fn rounded_box(w: f64, h: f64, d: f64, r: f64, seg: u32, tt: f64, tb: f64) -> Mesh {
    let half = [w / 2.0, h / 2.0, d / 2.0];
    let r = r.min(half[0]).min(half[1]).min(half[2]);
    let samples: Vec<Vec<f64>> = half
        .iter()
        .map(|&hf| {
            let inner = hf - r;
            let t = |i: u32| js_tan((PI / 4.0) * (f64::from(i) / f64::from(seg)));
            let mut out: Vec<f64> = (0..=seg).rev().map(|i| -inner - r * t(i)).collect();
            out.extend((0..=seg).map(|i| inner + r * t(i)));
            out
        })
        .collect();
    let (mut pos, mut nor, mut idx) = (Vec::new(), Vec::new(), Vec::new());
    let dk = (tt - tb) / h;
    for a in 0..3 {
        let (u, vx) = ((a + 1) % 3, (a + 2) % 3);
        let (big_u, big_v) = (&samples[u], &samples[vx]);
        for s in [-1.0f64, 1.0] {
            #[allow(clippy::cast_possible_truncation)]
            let base = (pos.len() / 3) as u32;
            for &vv in big_v {
                for &uu in big_u {
                    let mut p = [0.0; 3];
                    p[a] = s * half[a];
                    p[u] = uu;
                    p[vx] = vv;
                    let mut c = [0.0; 3];
                    let mut n = [0.0; 3];
                    let mut len = 0.0f64;
                    for k in 0..3 {
                        let lim = half[k] - r;
                        c[k] = three::js_max(-lim, three::js_min(lim, p[k]));
                        n[k] = p[k] - c[k];
                        len += n[k] * n[k];
                    }
                    let mut len = len.sqrt();
                    if len == 0.0 || len.is_nan() {
                        len = 1.0;
                    }
                    for k in &mut n {
                        *k /= len;
                    }
                    let (x, y, z) = (c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r);
                    let sc = tb + dk * (y + h / 2.0);
                    pos.extend_from_slice(&[x * sc, y, z * sc]);
                    let nx = n[0] / sc;
                    let nz = n[2] / sc;
                    let ny = n[1] - (x * dk * n[0] + z * dk * n[2]) / sc;
                    let mut nl = js_hypot_n(&[nx, ny, nz]);
                    if nl == 0.0 || nl.is_nan() {
                        nl = 1.0;
                    }
                    nor.extend_from_slice(&[nx / nl, ny / nl, nz / nl]);
                }
            }
            #[allow(clippy::cast_possible_truncation)]
            let (lu, lv) = (big_u.len() as u32, big_v.len() as u32);
            for j in 0..lv - 1 {
                for i in 0..lu - 1 {
                    let q = base + j * lu + i;
                    let (q1, q2) = (q + 1, q + lu);
                    let q3 = q2 + 1;
                    if s > 0.0 {
                        idx.extend_from_slice(&[q, q1, q3, q, q3, q2]);
                    } else {
                        idx.extend_from_slice(&[q, q3, q1, q, q2, q3]);
                    }
                }
            }
        }
    }
    from_arrays(&pos, &nor, idx)
}

struct Ring {
    c: Vec3,
    t: Vec3,
    n: Vec3,
    b: Vec3,
    r: f64,
}

/// A tube along a curve with rounded ends (strands, thongs, shafts, ropes).
#[allow(clippy::too_many_arguments)]
fn tube_mesh(
    pts: &[V3],
    radius: &dyn Fn(f64) -> f64,
    radial: u32,
    segs: u32,
    flat: f64,
    up: Option<V3>,
) -> Mesh {
    let points: Vec<Vec3> = pts.iter().map(|&p| v3(p)).collect();
    let line = points.len() == 2;
    let curve = CatmullRomCurve3::new(points.clone(), false, CurveType::Centripetal, 0.5);
    let mut rings: Vec<Ring> = Vec::new();
    let mut prev_n = v(0.0, 0.0, 0.0);
    for i in 0..=segs {
        let t = f64::from(i) / f64::from(segs);
        let (c, tan) = if line {
            let c = if t == 1.0 {
                points[1]
            } else {
                points[1].minus(points[0]).scale(t).plus(points[0])
            };
            (c, points[1].minus(points[0]).normalize())
        } else {
            (curve.get_point_at(t), curve.get_tangent_at(t))
        };
        let mut n = match up {
            Some(up) => v3(up),
            None if i == 0 => {
                let low = tan.y.abs() < 0.9;
                v(
                    if low { 0.0 } else { 1.0 },
                    if low { 1.0 } else { 0.0 },
                    0.0,
                )
            }
            None => prev_n,
        };
        n = add_s(n, tan, -n.dot(tan));
        if n.dot(n) < 1e-10 {
            n = add_s(v(1.0, 0.0, 0.0), tan, -tan.x);
        }
        n = n.normalize();
        prev_n = n;
        let b = tan.cross(n).normalize();
        rings.push(Ring {
            c,
            t: tan,
            n,
            b,
            r: radius(t).max(1e-5),
        });
    }
    // end caps: extra smaller rings before and behind
    let cap = |src: &Ring, dir: f64| Ring {
        c: add_s(src.c, src.t, dir * src.r * flat * 0.6),
        t: src.t,
        n: src.n,
        b: src.b,
        r: src.r * 0.66,
    };
    let first = cap(&rings[0], -1.0);
    let last = cap(&rings[rings.len() - 1], 1.0);
    let mut all = vec![first];
    all.append(&mut rings);
    all.push(last);
    let (mut pos, mut nor, mut idx) = (Vec::new(), Vec::new(), Vec::new());
    for (i, g) in all.iter().enumerate() {
        for j in 0..radial {
            let a = (f64::from(j) / f64::from(radial)) * PI * 2.0;
            let (cs, sn) = (js_cos(a), js_sin(a));
            let p = add_s(add_s(g.c, g.b, cs * g.r), g.n, sn * g.r * flat);
            let mut nn = add_s(add_s(v(0.0, 0.0, 0.0), g.b, cs), g.n, sn / flat);
            if i == 0 {
                nn = add_s(nn.normalize(), g.t, -0.8);
            }
            if i == all.len() - 1 {
                nn = add_s(nn.normalize(), g.t, 0.8);
            }
            nn = nn.normalize();
            pos.extend_from_slice(&[p.x, p.y, p.z]);
            nor.extend_from_slice(&[nn.x, nn.y, nn.z]);
        }
    }
    #[allow(clippy::cast_possible_truncation)]
    let len = all.len() as u32;
    for i in 0..len - 1 {
        for j in 0..radial {
            let q = i * radial + j;
            let q1 = i * radial + ((j + 1) % radial);
            let q2 = q + radial;
            let q3 = q1 + radial;
            idx.extend_from_slice(&[q, q2, q1, q1, q2, q3]);
        }
    }
    // closing vertices
    for (ring, dir) in [(0u32, -1.0f64), (len - 1, 1.0)] {
        let g = &all[ring as usize];
        let tip = add_s(g.c, g.t, dir * g.r * flat * 0.5);
        #[allow(clippy::cast_possible_truncation)]
        let ti = (pos.len() / 3) as u32;
        pos.extend_from_slice(&[tip.x, tip.y, tip.z]);
        nor.extend_from_slice(&[g.t.x * dir, g.t.y * dir, g.t.z * dir]);
        for j in 0..radial {
            let q = ring * radial + j;
            let q1 = ring * radial + ((j + 1) % radial);
            if dir < 0.0 {
                idx.extend_from_slice(&[ti, q, q1]);
            } else {
                idx.extend_from_slice(&[ti, q1, q]);
            }
        }
    }
    from_arrays(&pos, &nor, idx)
}

/// A curved sheet of thickness `t` over `fn(u, v)`.
fn sheet_mesh(nu: u32, nv: u32, t: f64, f: &dyn Fn(f64, f64) -> V3) -> Mesh {
    let at = |u: f64, vv: f64| v3(f(u.clamp(0.0, 1.0), vv.clamp(0.0, 1.0)));
    let (mut p, mut n) = (Vec::new(), Vec::new());
    for j in 0..=nv {
        for i in 0..=nu {
            let u = f64::from(i) / f64::from(nu);
            let vv = f64::from(j) / f64::from(nv);
            p.push(at(u, vv));
            // finite-difference normal, sampled a bit inwards at the edges
            let uu = 0.002 + u * 0.996;
            let w = 0.01 + vv * 0.98;
            let du = at(uu + 0.002, w).minus(at(uu - 0.002, w));
            let dv = at(uu, w + 0.002).minus(at(uu, w - 0.002));
            n.push(du.cross(dv).normalize());
        }
    }
    let (mut pos, mut nor, mut idx) = (Vec::new(), Vec::new(), Vec::new());
    let width = nu + 1;
    let off = |p: Vec3, n: Vec3, s: f64| {
        [
            p.x + n.x * s * t / 2.0,
            p.y + n.y * s * t / 2.0,
            p.z + n.z * s * t / 2.0,
        ]
    };
    for s in [1.0f64, -1.0] {
        #[allow(clippy::cast_possible_truncation)]
        let base = (pos.len() / 3) as u32;
        for (q, n) in p.iter().zip(&n) {
            pos.extend_from_slice(&off(*q, *n, s));
            nor.extend_from_slice(&[n.x * s, n.y * s, n.z * s]);
        }
        for j in 0..nv {
            for i in 0..nu {
                let q = base + j * width + i;
                let (q1, q2) = (q + 1, q + width);
                let q3 = q2 + 1;
                if s > 0.0 {
                    idx.extend_from_slice(&[q, q1, q3, q, q3, q2]);
                } else {
                    idx.extend_from_slice(&[q, q3, q1, q, q2, q3]);
                }
            }
        }
    }
    // the rim of the sheet
    let mut rim = Vec::new();
    for i in 0..nu {
        rim.push(i);
    }
    for j in 0..nv {
        rim.push(j * width + nu);
    }
    for i in (1..=nu).rev() {
        rim.push(nv * width + i);
    }
    for j in (1..=nv).rev() {
        rim.push(j * width);
    }
    for k in 0..rim.len() {
        let a = rim[k] as usize;
        let b = rim[(k + 1) % rim.len()] as usize;
        let (pa, pb) = (p[a], p[b]);
        if pa.distance_to_squared(pb) < 1e-12 {
            continue;
        }
        let e = pb.minus(pa).cross(n[a]).normalize();
        #[allow(clippy::cast_possible_truncation)]
        let base = (pos.len() / 3) as u32;
        for (q, nq) in [(pa, n[a]), (pb, n[b])] {
            for s in [1.0f64, -1.0] {
                pos.extend_from_slice(&off(q, nq, s));
                nor.extend_from_slice(&[e.x, e.y, e.z]);
            }
        }
        idx.extend_from_slice(&[base, base + 1, base + 3, base, base + 3, base + 2]);
    }
    from_arrays(&pos, &nor, idx)
}

/// The geometry factory `Kit`. Geometries are built per call (the web caches
/// them per module; equal parameters give equal buffers).
pub struct Kit;

impl Kit {
    fn wrap(m: Mesh) -> Arc<Geometry> {
        buffer(m)
    }

    /// `box(w, h, d, r, seg, tt, tb)`.
    #[allow(clippy::too_many_arguments)]
    pub fn box_t(
        &self,
        w: f64,
        h: f64,
        d: f64,
        r: f64,
        seg: u32,
        tt: f64,
        tb: f64,
    ) -> Arc<Geometry> {
        // a chamfer up to 0.0085 is not seen in the game: a sharp box
        if r <= 0.0085 && seg <= 1 && tt == 1.0 && tb == 1.0 {
            return self.flat(w, h, d);
        }
        Self::wrap(rounded_box(w, h, d, r, seg, tt, tb))
    }

    /// `box(w, h, d, r, seg)`.
    pub fn bx(&self, w: f64, h: f64, d: f64, r: f64, seg: u32) -> Arc<Geometry> {
        self.box_t(w, h, d, r, seg, 1.0, 1.0)
    }

    /// Sharp box (`flat`).
    pub fn flat(&self, w: f64, h: f64, d: f64) -> Arc<Geometry> {
        Self::wrap(indexed_pn(box_mesh(w, h, d)))
    }

    /// `ball(rx, ry, rz, ws, hs)`.
    pub fn ball(&self, rx: f64, ry: f64, rz: f64, ws: u32, hs: u32) -> Arc<Geometry> {
        let mut m = unit_sphere(ws, hs, PI);
        m.scale(rx, ry, rz);
        Self::wrap(indexed_pn(m))
    }

    /// `cyl(rt, rb, h, seg, open)`.
    pub fn cyl(&self, rt: f64, rb: f64, h: f64, seg: u32, open: bool) -> Arc<Geometry> {
        Self::wrap(indexed_pn(cylinder(rt, rb, h, seg, open)))
    }

    /// `cone(r, h, seg)`.
    pub fn cone(&self, r: f64, h: f64, seg: u32) -> Arc<Geometry> {
        Self::wrap(indexed_pn(cone(r, h, seg)))
    }

    /// `ring(r, t, rs, ts, arc = 2π)`.
    pub fn ring(&self, r: f64, t: f64, rs: u32, ts: u32) -> Arc<Geometry> {
        Self::wrap(indexed_pn(torus(r, t, rs, ts, PI * 2.0)))
    }

    /// `lathe(profile, seg)`.
    pub fn lathe(&self, profile: &[(f64, f64)], seg: u32) -> Arc<Geometry> {
        Self::wrap(indexed_pn(geom::lathe_geometry(profile, seg)))
    }

    /// `tube(pts, r0, r1, radial, segs, flat, up)`.
    #[allow(clippy::too_many_arguments)]
    pub fn tube_f(
        &self,
        pts: &[V3],
        r0: f64,
        r1: f64,
        radial: u32,
        segs: u32,
        flat: f64,
        up: Option<V3>,
    ) -> Arc<Geometry> {
        Self::wrap(tube_mesh(
            pts,
            &|t| r0 + (r1 - r0) * t,
            radial,
            segs,
            flat,
            up,
        ))
    }

    /// `tube(pts, r0, r1, radial, segs)`.
    pub fn tube(&self, pts: &[V3], r0: f64, r1: f64, radial: u32, segs: u32) -> Arc<Geometry> {
        self.tube_f(pts, r0, r1, radial, segs, 1.0, None)
    }

    /// `lock(pts, r, flat, up, radial, segs)`: thick in the middle, pointed.
    #[allow(clippy::too_many_arguments)]
    pub fn lock(
        &self,
        pts: &[V3],
        r: f64,
        flat: f64,
        up: Option<V3>,
        radial: u32,
        segs: u32,
    ) -> Arc<Geometry> {
        Self::wrap(tube_mesh(
            pts,
            &|t| r * three::js_max(0.12, js_sin(PI * (0.22 + 0.76 * t))),
            radial,
            segs,
            flat,
            up,
        ))
    }

    /// `poly(points, depth)`: a flat polygon extruded about `z = 0`.
    pub fn poly(&self, points: &[(f64, f64)], depth: f64) -> Arc<Geometry> {
        let mut m = extrude_geometry(&[shape_of(points, false)], &ExtrudeOptions::flat(depth));
        m.translate(0.0, 0.0, -depth / 2.0);
        Self::wrap(indexed_pn(m))
    }

    /// `rock(rx, ry, rz)`: a faceted stone.
    pub fn rock(&self, rx: f64, ry: f64, rz: f64) -> Arc<Geometry> {
        let mut m = geom::dodecahedron_geometry(1.0, 0);
        m.scale(rx, ry, rz);
        Self::wrap(indexed_pn(m))
    }

    /// `sheet(key, nu, nv, t, fn)`.
    pub fn sheet(&self, nu: u32, nv: u32, t: f64, f: &dyn Fn(f64, f64) -> V3) -> Arc<Geometry> {
        Self::wrap(sheet_mesh(nu, nv, t, f))
    }
}

/// `KIT`.
pub const KIT: Kit = Kit;

/// `add(parent, geo, mat, x, y, z, rx, ry, rz)`.
pub fn add(
    m: &mut UnitModel,
    parent: NodeId,
    geo: Arc<Geometry>,
    mat: MatId,
    pos: V3,
    rot: V3,
) -> NodeId {
    let id = m.add_mesh_id(parent, Geo::Buffer(geo), mat);
    let n = m.node(id);
    n.set_pos(pos[0], pos[1], pos[2]);
    if rot.iter().any(|&r| r != 0.0) {
        n.set_rot(rot[0], rot[1], rot[2]);
    }
    id
}

/// No rotation.
pub const NO_ROT: V3 = [0.0; 3];

/// `alignY(o, dir)`: the local `+Y` of the node along `dir`.
pub fn align_y(m: &mut UnitModel, id: NodeId, dir: Vec3) {
    let d = dir.normalize();
    if d.y < -0.9999 {
        m.node(id).set_rot(PI, 0.0, 0.0);
    } else {
        m.node(id).quat_from_unit_vectors(v(0.0, 1.0, 0.0), d);
    }
}

/// `grp(parent, x, y, z, rx, ry, rz)`.
pub fn grp(m: &mut UnitModel, parent: NodeId, pos: V3, rot: V3) -> NodeId {
    three::group(m, parent, pos, rot)
}

/// A rounded block from `a` to `b` (limbs, beams).
#[allow(clippy::too_many_arguments)]
pub fn bone(
    m: &mut UnitModel,
    parent: NodeId,
    mat: MatId,
    a: Vec3,
    b: Vec3,
    w: f64,
    d: f64,
    r: f64,
    seg: u32,
    taper_top: f64,
    over: f64,
) -> NodeId {
    let dir = b.minus(a);
    let len = three::fixed(dir.length() + over, 5);
    let geo = KIT.box_t(w, len, d, r, seg, taper_top, 1.0);
    let id = add(m, parent, geo, mat, [0.0; 3], NO_ROT);
    m.node(id).position = a.plus(b).scale(0.5);
    align_y(m, id, dir);
    id
}

/// Deterministic generator `rng(seed)`.
pub struct Rng(u32);

impl Rng {
    /// `rng(seed)`.
    #[must_use]
    pub const fn new(seed: u32) -> Self {
        Self(seed)
    }
    /// The next number in 0..1.
    pub fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        f64::from(self.0) / 4_294_967_296.0
    }
}

/// Fur: tufts on an ellipsoid around `c`, `to` = angle range from the pole.
#[allow(clippy::too_many_arguments)]
pub fn fur_patch(
    m: &mut UnitModel,
    parent: NodeId,
    mats: &[MatId],
    c: V3,
    radii: V3,
    count: u32,
    size: f64,
    seed: u32,
    to: f64,
    droop: f64,
) {
    let mut rand = Rng::new(seed);
    let geo = KIT.lock(
        &[
            [0.0, 0.0, 0.0],
            [0.0, size * 0.55, size * 0.14],
            [0.0, size * 1.1, 0.0],
        ],
        size * 0.36,
        0.55,
        Some([0.0, 0.0, 1.0]),
        5,
        3,
    );
    let golden = PI * (3.0 - 5f64.sqrt());
    for i in 0..count {
        let t = (f64::from(i) + 0.5) / f64::from(count);
        let phi = js_acos(1.0 - t * (1.0 - js_cos(to)));
        let th = f64::from(i) * golden + rand.next_f64() * 0.4;
        let n = v(
            js_sin(phi) * js_cos(th),
            js_cos(phi),
            js_sin(phi) * js_sin(th),
        );
        let p = v(
            c[0] + n.x * radii[0],
            c[1] + n.y * radii[1],
            c[2] + n.z * radii[2],
        );
        let dir = n.scale(0.55).plus(v(0.0, -droop, 0.0)).normalize();
        #[allow(
            clippy::cast_possible_truncation,
            clippy::cast_precision_loss,
            clippy::cast_sign_loss
        )]
        let mat = mats[(rand.next_f64() * mats.len() as f64).floor() as usize];
        let id = add(m, parent, Arc::clone(&geo), mat, [0.0; 3], NO_ROT);
        m.node(id).position = add_s(p, dir, -size * 0.2);
        align_y(m, id, dir);
        let s = 0.85 + rand.next_f64() * 0.35;
        m.node(id).set_scale_scalar(s);
    }
}

/// Outline point of a rounded rectangle (half sides `a × b`, corner `c`),
/// `u` in 0..1 from the back.
#[must_use]
pub fn outline(a: f64, b: f64, c: f64, u: f64) -> [f64; 2] {
    let (sx, sz, q) = (a - c, b - c, (PI / 2.0) * c);
    let segs = [sx, q, 2.0 * sz, q, 2.0 * sx, q, 2.0 * sz, q, sx];
    let total: f64 = segs.iter().fold(0.0, |s, x| s + x);
    let mut d = (((u % 1.0) + 1.0) % 1.0) * total;
    let mut i = 0;
    while i < segs.len() - 1 && d > segs[i] {
        d -= segs[i];
        i += 1;
    }
    let s = js_sin(d / c) * c;
    let k = js_cos(d / c) * c;
    match i {
        0 => [d, -b],
        1 => [sx + s, -sz - k],
        2 => [a, -sz + d],
        3 => [sx + k, sz + s],
        4 => [sx - d, b],
        5 => [-sx - s, sz + k],
        6 => [-a, sz - d],
        7 => [-sx - k, -sz - s],
        _ => [-sx + d, -b],
    }
}

/// A band around a head / torso (rounded rectangle), centre at `y = 0`.
#[allow(clippy::too_many_arguments)]
pub fn band(a: f64, b: f64, c: f64, h: f64, t: f64) -> Arc<Geometry> {
    KIT.sheet(26, 1, t, &|u, vv| {
        let [x, z] = outline(a, b, c, u);
        [x, (vv - 0.5) * h, z]
    })
}

/// A dome over a rounded rectangle (helmet, hair), base at `y = 0`.
#[must_use]
pub fn dome(a: f64, b: f64, c: f64, h: f64) -> Arc<Geometry> {
    KIT.sheet(22, 5, 0.006, &|u, vv| {
        let k = three::js_max(0.02, js_cos(vv * PI * 0.49));
        let [x, z] = outline(a, b, c, u);
        [x * k, h * js_sin(vv * PI * 0.5), z * k]
    })
}

/// `finishUnit(g, p)`: merges the parts per material.
pub fn finish_unit(m: &mut UnitModel) {
    merge_unit_static_parts(m);
}

/// The materials of the face (`FaceStyle`).
pub struct FaceStyle {
    /// Skin.
    pub skin: MatId,
    /// Shaded skin.
    pub skin_shade: MatId,
    /// Brows.
    pub brow: MatId,
    /// Eye whites.
    pub white: MatId,
    /// Irises.
    pub iris: MatId,
    /// Pupils and mouth.
    pub dark: MatId,
    /// Lips.
    pub lip: MatId,
    /// A battle grimace with teeth (else a slight smile).
    pub grin: bool,
    /// Half width of the upper lip at the grimace.
    pub lip_half: f64,
}

/// The avatar head with its face; returns the group at its centre.
#[allow(clippy::too_many_lines)]
pub fn avatar_head(m: &mut UnitModel, parent: NodeId, f: &FaceStyle, yaw: f64) -> NodeId {
    let (h, w, d) = (av::HEAD_H, av::HEAD_W, av::HEAD_D);
    let head = grp(m, parent, [0.0, av::HEAD_Y, 0.004], [-0.13, yaw, 0.0]);
    add(m, head, KIT.bx(w, h, d, 0.066, 3), f.skin, [0.0; 3], NO_ROT);
    add(
        m,
        head,
        KIT.bx(0.07, 0.05, 0.07, 0.02, 1),
        f.skin_shade,
        [0.0, -h * 0.53, -0.004],
        NO_ROT,
    );
    let fz = d / 2.0;
    for s in [-1.0, 1.0] {
        // ears
        add(
            m,
            head,
            KIT.bx(0.028, 0.050, 0.034, 0.012, 2),
            f.skin,
            [s * (w / 2.0 + 0.004), -0.004, -0.006],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.ball(0.005, 0.012, 0.008, 6, 4),
            f.skin_shade,
            [s * (w / 2.0 + 0.019), -0.004, -0.004],
            NO_ROT,
        );
        // eyes: white, iris, pupil, glint
        let (ex, ey) = (s * 0.046, 0.006);
        add(
            m,
            head,
            KIT.ball(0.0270, 0.0245, 0.0070, 10, 6),
            f.white,
            [ex, ey, fz - 0.0012],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.ball(0.0165, 0.0180, 0.0045, 10, 6),
            f.iris,
            [ex - s * 0.004, ey - 0.002, fz + 0.0050],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.ball(0.0090, 0.0100, 0.0030, 8, 5),
            f.dark,
            [ex - s * 0.004, ey - 0.002, fz + 0.0085],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.ball(0.0050, 0.0050, 0.0025, 6, 4),
            f.white,
            [ex - s * 0.004 + 0.007, ey + 0.006, fz + 0.0105],
            NO_ROT,
        );
        // eyelid and brow (drawn to the bridge of the nose at the grimace)
        add(
            m,
            head,
            KIT.tube(
                &[
                    [ex - 0.028, ey + 0.016, fz - 0.002],
                    [ex, ey + 0.027, fz + 0.006],
                    [ex + 0.028, ey + 0.016, fz - 0.002],
                ],
                0.0042,
                0.0042,
                5,
                6,
            ),
            f.dark,
            [0.0; 3],
            NO_ROT,
        );
        let inner = if f.grin { 0.030 } else { 0.040 };
        add(
            m,
            head,
            KIT.tube_f(
                &[
                    [s * 0.012, ey + inner, fz + 0.006],
                    [s * 0.048, ey + 0.049, fz + 0.007],
                    [s * 0.084, ey + 0.040, fz - 0.010],
                ],
                0.0105,
                0.0060,
                6,
                6,
                0.75,
                Some([0.0, 0.0, 1.0]),
            ),
            f.brow,
            [0.0; 3],
            NO_ROT,
        );
    }
    // nose
    add(
        m,
        head,
        KIT.box_t(0.028, 0.036, 0.030, 0.012, 2, 0.6, 1.0),
        f.skin,
        [0.0, -0.026, fz + 0.006],
        [-0.1, 0.0, 0.0],
    );
    let my = -0.062;
    if f.grin {
        add(
            m,
            head,
            KIT.box_t(0.066, 0.028, 0.008, 0.012, 2, 1.0, 0.72),
            f.dark,
            [0.0, my, fz - 0.0016],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.bx(0.052, 0.0095, 0.006, 0.003, 1),
            f.white,
            [0.0, my + 0.0065, fz + 0.0018],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.bx(0.034, 0.0060, 0.006, 0.002, 1),
            f.white,
            [0.0, my - 0.0085, fz + 0.0018],
            NO_ROT,
        );
        let lw = f.lip_half;
        add(
            m,
            head,
            KIT.tube(
                &[
                    [-lw, my + 0.018, fz - 0.001],
                    [0.0, my + 0.014, fz + 0.004],
                    [lw, my + 0.018, fz - 0.001],
                ],
                0.0042,
                0.0042,
                5,
                6,
            ),
            f.lip,
            [0.0; 3],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.tube(
                &[
                    [-0.032, my - 0.010, fz - 0.001],
                    [0.0, my - 0.018, fz + 0.003],
                    [0.032, my - 0.010, fz - 0.001],
                ],
                0.0045,
                0.0045,
                5,
                6,
            ),
            f.lip,
            [0.0; 3],
            NO_ROT,
        );
    } else {
        add(
            m,
            head,
            KIT.tube(
                &[
                    [-0.034, my + 0.006, fz - 0.001],
                    [0.0, my - 0.008, fz + 0.004],
                    [0.034, my + 0.006, fz - 0.001],
                ],
                0.0052,
                0.0052,
                5,
                8,
            ),
            f.lip,
            [0.0; 3],
            NO_ROT,
        );
        add(
            m,
            head,
            KIT.tube(
                &[
                    [-0.018, my - 0.016, fz - 0.002],
                    [0.0, my - 0.019, fz + 0.002],
                    [0.018, my - 0.016, fz - 0.002],
                ],
                0.0040,
                0.0040,
                5,
                6,
            ),
            f.skin_shade,
            [0.0; 3],
            NO_ROT,
        );
    }
    head
}

/// The joints of a leg.
pub struct Leg {
    /// Knee point.
    pub knee: Vec3,
    /// Ankle point.
    pub ankle: Vec3,
}

/// A leg hip → knee → ankle.
pub fn avatar_leg(
    m: &mut UnitModel,
    parent: NodeId,
    skin: MatId,
    hip: V3,
    knee: V3,
    ankle: V3,
) -> Leg {
    let (h, k, a) = (v3(hip), v3(knee), v3(ankle));
    bone(m, parent, skin, h, k, 0.074, 0.078, 0.028, 2, 1.08, 0.028);
    add(
        m,
        parent,
        KIT.ball(0.033, 0.033, 0.033, 8, 5),
        skin,
        [k.x, k.y, k.z],
        NO_ROT,
    );
    bone(m, parent, skin, k, a, 0.064, 0.068, 0.026, 2, 1.12, 0.030);
    Leg { knee: k, ankle: a }
}

/// A bare foot with toes, flat on `y = lift`.
pub fn avatar_foot(
    m: &mut UnitModel,
    parent: NodeId,
    skin: MatId,
    x: f64,
    z: f64,
    yaw: f64,
    lift: f64,
) -> NodeId {
    let f = grp(m, parent, [x, lift, z], [0.0, yaw, 0.0]);
    add(
        m,
        f,
        KIT.box_t(0.074, 0.040, 0.100, 0.019, 3, 0.92, 1.0),
        skin,
        [0.0, 0.022, 0.014],
        NO_ROT,
    );
    for i in 0..4 {
        let k = f64::from(i);
        add(
            m,
            f,
            KIT.ball(0.0095, 0.0115 - k * 0.0006, 0.017, 7, 5),
            skin,
            [-0.027 + k * 0.018, 0.013, 0.066 - (k - 1.0).abs() * 0.003],
            NO_ROT,
        );
    }
    f
}

/// Points of an IK arm.
pub struct Arm {
    /// Elbow point.
    pub elbow: Vec3,
    /// Wrist point.
    pub hand: Vec3,
    /// Forearm direction.
    pub fore: Vec3,
    /// Upper arm direction.
    pub upper: Vec3,
}

/// Two-segment arm (IK): shoulder → elbow → wrist `hand`.
pub fn avatar_arm(
    m: &mut UnitModel,
    parent: NodeId,
    skin: MatId,
    shoulder: V3,
    hand: V3,
    pole: V3,
) -> Arm {
    let (s, t) = (v3(shoulder), v3(hand));
    let dv = t.minus(s);
    let (l1, l2) = (av::UP_ARM, av::FORE_ARM);
    let dist = three::js_min(dv.length(), (l1 + l2) * 0.998);
    let dn = dv.normalize();
    let end = add_s(s, dn, dist);
    let a = (dist * dist + l1 * l1 - l2 * l2) / (2.0 * dist);
    let hh = three::js_max(l1 * l1 - a * a, 0.0).sqrt();
    let pp = add_s(v3(pole), dn, -v3(pole).dot(dn)).normalize();
    let e = add_s(add_s(s, dn, a), pp, hh);
    add(
        m,
        parent,
        KIT.ball(0.040, 0.040, 0.040, 9, 6),
        skin,
        [s.x, s.y, s.z],
        NO_ROT,
    );
    bone(m, parent, skin, s, e, 0.068, 0.070, 0.029, 2, 0.94, 0.022);
    add(
        m,
        parent,
        KIT.ball(0.031, 0.031, 0.031, 8, 5),
        skin,
        [e.x, e.y, e.z],
        NO_ROT,
    );
    bone(m, parent, skin, e, end, 0.062, 0.064, 0.026, 2, 0.86, 0.016);
    Arm {
        elbow: e,
        hand: end,
        fore: end.minus(e).normalize(),
        upper: e.minus(s).normalize(),
    }
}

/// A closed fist: local `+Y` = the held shaft, `+Z` = the finger side.
#[allow(clippy::too_many_arguments)]
pub fn avatar_fist(
    m: &mut UnitModel,
    parent: NodeId,
    skin: MatId,
    shade: MatId,
    pos: Vec3,
    axis: Vec3,
    forward: Vec3,
    thumb: f64,
) -> NodeId {
    let y = axis.normalize();
    let mut z = add_s(forward, y, -forward.dot(y));
    if z.dot(z) < 1e-8 {
        z = add_s(v(0.0, 0.0, 1.0), y, -y.z);
    }
    let z = z.normalize();
    let x = y.cross(z).normalize();
    let g = m.add_group(parent);
    m.node(g).position = pos;
    m.node(g).quaternion = three::quat_from_basis(x, y, z);
    add(
        m,
        g,
        KIT.bx(0.070, 0.064, 0.062, 0.022, 2),
        skin,
        [0.0, 0.0, -0.004],
        NO_ROT,
    );
    for i in 0..4 {
        let yy = -0.0225 + f64::from(i) * 0.015;
        add(
            m,
            g,
            KIT.tube(
                &[
                    [-0.030, yy, 0.018],
                    [-0.006, yy, 0.034],
                    [0.018, yy, 0.030],
                    [0.030, yy, 0.010],
                ],
                0.0086,
                0.0076,
                5,
                4,
            ),
            if i % 2 != 0 { skin } else { shade },
            [0.0; 3],
            NO_ROT,
        );
    }
    add(
        m,
        g,
        KIT.tube(
            &[
                [thumb * 0.030, -0.016, -0.004],
                [thumb * 0.034, 0.014, 0.020],
                [thumb * 0.016, 0.028, 0.032],
            ],
            0.0125,
            0.0100,
            6,
            5,
        ),
        skin,
        [0.0; 3],
        NO_ROT,
    );
    g
}
