//! `kamien-ksztalty-g3.ts` (`a3e12ef35`): the shape workshop of the G3 units
//! (the Egyptian and the Sumerian archer, the ox chariot): rounded blocks,
//! sweeps, shells, cut-outs, the avatar limbs, face and torso.
//!
//! Models are authored in units where the top of the head is about 2.0; the
//! inner group scales them by [`G3_U`]. Colour is baked into the vertices (one
//! matte and one metal material), the owner colour has its own materials, and
//! `finish` merges the parts into 2 to 4 meshes.

use std::f64::consts::PI;
use std::sync::Arc;

use super::merge::merge_unit_static_parts;
use super::three::{
    self, add_s, apply_axis_angle, box_mesh, cylinder, fixed, js_pow, js_round, point,
    quat_from_basis, shape_of, store, torus as torus_mesh, unit_sphere, v, v3, yxz,
};
use crate::geom::{
    self, extrude_geometry, CatmullRomCurve3, CurveType, ExtrudeOptions, Mesh, Vec3,
};
use crate::jsmath::{js_cos, js_sin, js_tan};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::scene::{Geo, Geometry, Material, MaterialKind, ROOT};
use crate::terrain::color::Color;

/// Authoring unit → world (`G3_U = 0.30 * HEX_R`).
pub const G3_U: f64 = 0.30;

/// `[x, y, z]`.
pub type P3 = [f64; 3];

/// Colour of a part (`Tint`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Tint {
    /// A matte vertex colour.
    Matte(u32),
    /// A bronze / metal vertex colour.
    Metal(u32),
    /// The owner colour.
    Owner,
    /// The owner colour times 0.55.
    OwnerDk,
}

impl From<u32> for Tint {
    fn from(c: u32) -> Self {
        Self::Matte(c)
    }
}

// ── geometry normalisation ────────────────────────────────────────────────
/// `position` + `normal` and the index only (`tidy`).
fn tidy(mut m: Mesh) -> Mesh {
    if m.normals.is_empty() {
        m.compute_vertex_normals();
    }
    if m.indices.is_none() {
        #[allow(clippy::cast_possible_truncation)]
        let n = m.vertex_count() as u32;
        m.indices = Some((0..n).collect());
    }
    m.uvs.clear();
    m.groups.clear();
    m
}

/// Normals averaged over equal positions, winding repaired (`smooth`).
fn smooth(mut g: Mesh) -> Mesh {
    let count = g.vertex_count();
    let mut ix = g.indices.take().unwrap_or_default();
    let p = |i: u32| point(&g.positions, i as usize);
    let mut mid = v(0.0, 0.0, 0.0);
    for i in 0..count {
        mid = mid.plus(point(&g.positions, i));
    }
    #[allow(clippy::cast_precision_loss)]
    let inv = 1.0 / (count.max(1) as f64);
    mid = mid.scale(inv);
    let mut volume = 0.0;
    for t in ix.chunks_exact(3) {
        let a = p(t[0]).minus(mid);
        let b = p(t[1]).minus(mid);
        let c = p(t[2]).minus(mid);
        volume += a.dot(b.cross(c));
    }
    if volume < 0.0 {
        for t in ix.chunks_exact_mut(3) {
            t.swap(1, 2);
        }
    }
    let mut by_key = std::collections::HashMap::new();
    let mut id = vec![0usize; count];
    let mut acc: Vec<Vec3> = Vec::new();
    for (i, slot) in id.iter_mut().enumerate() {
        let q = point(&g.positions, i);
        #[allow(clippy::cast_possible_truncation)]
        let k = (
            js_round(q.x * 1e4) as i64,
            js_round(q.y * 1e4) as i64,
            js_round(q.z * 1e4) as i64,
        );
        *slot = *by_key.entry(k).or_insert_with(|| {
            acc.push(v(0.0, 0.0, 0.0));
            acc.len() - 1
        });
    }
    for t in ix.chunks_exact(3) {
        let a = p(t[0]);
        let n = p(t[1]).minus(a).cross(p(t[2]).minus(a));
        for &k in t {
            let j = id[k as usize];
            acc[j] = acc[j].plus(n);
        }
    }
    for n in &mut acc {
        *n = n.normalize();
    }
    let mut nor = vec![0.0f32; count * 3];
    for i in 0..count {
        store(&mut nor, i, acc[id[i]]);
    }
    g.normals = nor;
    g.indices = Some(ix);
    g
}

#[allow(clippy::cast_possible_truncation)]
fn indexed(pos: &[f64], idx: Vec<u32>) -> Mesh {
    smooth(Mesh {
        positions: pos.iter().map(|&c| c as f32).collect(),
        normals: Vec::new(),
        uvs: Vec::new(),
        indices: Some(idx),
        groups: Vec::new(),
    })
}

// ── shape recipes ──────────────────────────────────────────────────────────
/// Box with rounded edges, `n` segments a face.
#[must_use]
pub fn rbox_seg(w: f64, h: f64, d: f64, r: f64, seg: Option<u32>) -> Mesh {
    let big = w.max(h).max(d);
    let n = seg
        .unwrap_or(if big < 0.2 {
            2
        } else if big < 0.5 {
            3
        } else {
            4
        })
        .max(2);
    // small things (stitches, nails): an ordinary box
    if seg.is_none() && big < 0.1 {
        return tidy(box_mesh(w, h, d));
    }
    let rr = r.min(w / 2.0).min(h / 2.0).min(d / 2.0);
    let mut g = geom::box_geometry(2.0, 2.0, 2.0, n, n, n);
    let inner = [w / 2.0 - rr, h / 2.0 - rr, d / 2.0 - rr];
    let nf = f64::from(n);
    for i in 0..g.vertex_count() {
        let p = point(&g.positions, i);
        let u = [p.x, p.y, p.z];
        let mut c = [0.0; 3];
        let mut s = [1.0; 3];
        for a in 0..3 {
            s[a] = if u[a] < 0.0 { -1.0 } else { 1.0 };
            let t = ((u[a].abs() - 1.0 / nf) / (1.0 - 1.0 / nf)).max(0.0);
            c[a] = s[a] * js_tan(t * PI / 4.0);
        }
        let dir = v(c[0], c[1], c[2]).normalize();
        store(
            &mut g.positions,
            i,
            v(
                s[0] * inner[0] + dir.x * rr,
                s[1] * inner[1] + dir.y * rr,
                s[2] * inner[2] + dir.z * rr,
            ),
        );
        store(&mut g.normals, i, dir);
    }
    tidy(g)
}

/// `rbox(w, h, d, r)`.
#[must_use]
pub fn rbox(w: f64, h: f64, d: f64, r: f64) -> Mesh {
    rbox_seg(w, h, d, r, None)
}

/// `rbox(w, h, d, r, seg)`.
#[must_use]
pub fn rbox_n(w: f64, h: f64, d: f64, r: f64, seg: u32) -> Mesh {
    rbox_seg(w, h, d, r, Some(seg))
}

/// Sharp box (`box`).
#[must_use]
pub fn bx(w: f64, h: f64, d: f64) -> Mesh {
    tidy(box_mesh(w, h, d))
}

/// Ellipsoid with half axes `rx, ry, rz`.
#[must_use]
pub fn ell_seg(rx: f64, ry: f64, rz: f64, ws: Option<u32>, hs: Option<u32>) -> Mesh {
    let big = rx.max(ry).max(rz);
    let ws = ws.unwrap_or(if big < 0.03 {
        6
    } else if big < 0.07 {
        8
    } else {
        10
    });
    let hs = hs.unwrap_or(if big < 0.03 {
        4
    } else if big < 0.07 {
        5
    } else {
        7
    });
    let mut g = unit_sphere(ws, hs, PI);
    g.scale(rx, ry, rz);
    tidy(g)
}

/// `ell(rx, ry, rz)`.
#[must_use]
pub fn ell(rx: f64, ry: f64, rz: f64) -> Mesh {
    ell_seg(rx, ry, rz, None, None)
}

/// `ell(rx, ry, rz, ws, hs)`.
#[must_use]
pub fn ell_n(rx: f64, ry: f64, rz: f64, ws: u32, hs: u32) -> Mesh {
    ell_seg(rx, ry, rz, Some(ws), Some(hs))
}

/// Cylinder / truncated cone along `+y`.
#[must_use]
pub fn cyl(rt: f64, rb: f64, h: f64, seg: u32, open: bool) -> Mesh {
    tidy(cylinder(rt, rb, h, seg, open))
}

/// Torus in the XY plane.
#[must_use]
pub fn torus(big_r: f64, r: f64, rs: u32, ts: u32) -> Mesh {
    tidy(torus_mesh(big_r, r, rs, ts, PI * 2.0))
}

/// Options of a sweep (`SweepOpts`).
#[derive(Clone, Default)]
pub struct Sweep<'a> {
    w: f64,
    t: Option<f64>,
    seg: Option<usize>,
    rad: Option<usize>,
    nrm: Option<P3>,
    c: Option<P3>,
    taper: Option<&'a [f64]>,
}

impl<'a> Sweep<'a> {
    /// `{ w }`.
    #[must_use]
    pub const fn w(w: f64) -> Self {
        Self {
            w,
            t: None,
            seg: None,
            rad: None,
            nrm: None,
            c: None,
            taper: None,
        }
    }
    /// `{ t }`.
    #[must_use]
    pub const fn t(mut self, t: f64) -> Self {
        self.t = Some(t);
        self
    }
    /// `{ seg }`.
    #[must_use]
    pub const fn seg(mut self, s: usize) -> Self {
        self.seg = Some(s);
        self
    }
    /// `{ rad }`.
    #[must_use]
    pub const fn rad(mut self, r: usize) -> Self {
        self.rad = Some(r);
        self
    }
    /// `{ nrm }`.
    #[must_use]
    pub const fn nrm(mut self, n: P3) -> Self {
        self.nrm = Some(n);
        self
    }
    /// `{ c }`.
    #[must_use]
    pub const fn c(mut self, c: P3) -> Self {
        self.c = Some(c);
        self
    }
    /// `{ taper }`.
    #[must_use]
    pub const fn taper(mut self, k: &'a [f64]) -> Self {
        self.taper = Some(k);
        self
    }
}

/// A lock / thong / withy / horn: an elliptic cross-section along a curve.
#[must_use]
pub fn sweep(pts: &[P3], o: &Sweep<'_>) -> Mesh {
    let w = o.w;
    let t = o.t.unwrap_or(o.w);
    let rad = o.rad.unwrap_or(6);
    let seg = o.seg.unwrap_or_else(|| ((pts.len() - 1) * 3).max(2));
    let points: Vec<Vec3> = pts.iter().map(|&p| v3(p)).collect();
    let curve = CatmullRomCurve3::new(points, false, CurveType::Centripetal, 0.5);
    let centre = o.c.map_or(v(0.0, 0.0, 0.0), v3);
    let hint = o.nrm.map(v3);
    let taper_at = |u: f64| -> f64 {
        let Some(k) = o.taper else { return 1.0 };
        match k.len() {
            0 => 1.0,
            1 => k[0],
            len => {
                #[allow(clippy::cast_precision_loss)]
                let x = u * (len - 1) as f64;
                #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                let i = (x.floor() as usize).min(len - 2);
                #[allow(clippy::cast_precision_loss)]
                let fr = x - i as f64;
                k[i] + (k[i + 1] - k[i]) * fr
            }
        }
    };
    let mut pos: Vec<f64> = Vec::new();
    let mut idx: Vec<u32> = Vec::new();
    let mut prev: Option<Vec3> = None;
    for i in 0..=seg {
        #[allow(clippy::cast_precision_loss)]
        let u = i as f64 / seg as f64;
        let p = curve.get_point(u);
        let tan = curve.get_tangent(u);
        let mut n = hint.or(prev).unwrap_or_else(|| p.minus(centre));
        n = add_s(n, tan, -n.dot(tan));
        if n.dot(n) < 1e-8 {
            n = add_s(v(0.0, 0.0, 1.0), tan, -tan.z);
        }
        if n.dot(n) < 1e-8 {
            n = add_s(v(1.0, 0.0, 0.0), tan, -tan.x);
        }
        n = n.normalize();
        prev = Some(n);
        let side = tan.cross(n);
        let f = three::js_max(0.04, taper_at(u));
        for j in 0..rad {
            #[allow(clippy::cast_precision_loss)]
            let a = (j as f64 / rad as f64) * PI * 2.0;
            let q = add_s(add_s(p, side, js_cos(a) * w * f), n, js_sin(a) * t * f);
            pos.extend_from_slice(&[q.x, q.y, q.z]);
        }
    }
    #[allow(clippy::cast_possible_truncation)]
    let (seg32, rad32) = (seg as u32, rad as u32);
    for i in 0..seg32 {
        for j in 0..rad32 {
            let a = i * rad32 + j;
            let b = i * rad32 + ((j + 1) % rad32);
            let (c, d) = (a + rad32, b + rad32);
            idx.extend_from_slice(&[a, c, b, b, c, d]);
        }
    }
    for end in [0, seg] {
        #[allow(clippy::cast_possible_truncation)]
        let centre_idx = (pos.len() / 3) as u32;
        let (mut x, mut y, mut z) = (0.0, 0.0, 0.0);
        for j in 0..rad {
            let s = (end * rad + j) * 3;
            x += pos[s];
            y += pos[s + 1];
            z += pos[s + 2];
        }
        let n = f64::from(rad32);
        pos.extend_from_slice(&[x / n, y / n, z / n]);
        #[allow(clippy::cast_possible_truncation)]
        let end32 = end as u32;
        for j in 0..rad32 {
            let a = end32 * rad32 + j;
            let b = end32 * rad32 + ((j + 1) % rad32);
            if end == 0 {
                idx.extend_from_slice(&[centre_idx, a, b]);
            } else {
                idx.extend_from_slice(&[centre_idx, b, a]);
            }
        }
    }
    indexed(&pos, idx)
}

/// One level of a garment shell: height, half axis X, half axis Z, Z offset.
pub type LoftRow = [f64; 4];

/// `[y, a, b]` as a row without Z offset.
#[must_use]
pub const fn row(y: f64, a: f64, b: f64) -> LoftRow {
    [y, a, b, 0.0]
}

/// Options of a loft.
#[derive(Debug, Clone, Copy)]
pub struct LoftOpts {
    /// Points per ring.
    pub n: u32,
    /// Super-ellipse exponent.
    pub exp: f64,
    /// Folds around the ring.
    pub fold: f64,
    /// Fold depth.
    pub amp: f64,
    /// Wall thickness.
    pub t: f64,
    /// Closed caps.
    pub solid: bool,
}

impl Default for LoftOpts {
    fn default() -> Self {
        Self {
            n: 28,
            exp: 3.2,
            fold: 0.0,
            amp: 0.0,
            t: 0.022,
            solid: false,
        }
    }
}

/// `{ n, exp }`.
#[must_use]
pub fn lo(n: u32, exp: f64) -> LoftOpts {
    LoftOpts {
        n,
        exp,
        ..LoftOpts::default()
    }
}

/// A shell with thickness: superellipse sections from bottom to top and a
/// tucked-in lining (`solid` = a full body without it).
#[must_use]
pub fn loft(rows: &[LoftRow], o: LoftOpts) -> Mesh {
    let outer: Vec<LoftRow> = rows.to_vec();
    let mut all = outer.clone();
    if !o.solid {
        all.extend(
            rows.iter()
                .rev()
                .map(|r| [r[0], (r[1] - o.t).max(0.01), (r[2] - o.t).max(0.01), r[3]]),
        );
        all.push(outer[0]);
    }
    let n = o.n;
    let mut pos: Vec<f64> = Vec::new();
    let mut idx: Vec<u32> = Vec::new();
    for r in &all {
        for j in 0..n {
            let th = (f64::from(j) / f64::from(n)) * PI * 2.0;
            let (s, c) = (js_sin(th), js_cos(th));
            let k = js_pow(
                js_pow(s.abs(), o.exp) + js_pow(c.abs(), o.exp),
                -1.0 / o.exp,
            );
            let f = 1.0
                + if o.fold != 0.0 {
                    o.amp * js_sin(th * o.fold)
                } else {
                    0.0
                };
            pos.extend_from_slice(&[s * k * r[1] * f, r[0], r[3] + c * k * r[2] * f]);
        }
    }
    #[allow(clippy::cast_possible_truncation)]
    let len = all.len() as u32;
    for i in 0..len - 1 {
        for j in 0..n {
            let a = i * n + j;
            let b = i * n + ((j + 1) % n);
            let (c, d) = (a + n, b + n);
            idx.extend_from_slice(&[a, b, c, b, d, c]);
        }
    }
    indexed(&pos, idx)
}

/// A flat cut-out of thickness `depth` (XY plane, centred at `z = 0`).
#[must_use]
pub fn plate(pts: &[(f64, f64)], depth: f64, bevel: f64) -> Mesh {
    let options = ExtrudeOptions {
        depth,
        bevel_enabled: bevel > 0.0,
        bevel_size: bevel,
        bevel_thickness: bevel,
        bevel_segments: 1,
        ..ExtrudeOptions::default()
    };
    let mut g = extrude_geometry(&[shape_of(pts, false)], &options);
    g.translate(0.0, 0.0, -depth / 2.0);
    tidy(g)
}

/// A tuft of fleece / fur: a drop from the root (`y = 0`) down.
#[must_use]
pub fn tuft_seg(len: f64, rad: f64, flat: f64, seg: u32) -> Mesh {
    let profile = [
        (0.002, -1.0),
        (0.55, -0.82),
        (1.0, -0.5),
        (0.85, -0.2),
        (0.45, 0.0),
    ];
    let points: Vec<(f64, f64)> = profile.iter().map(|&(r, y)| (r * rad, y * len)).collect();
    let mut g = geom::lathe_geometry(&points, seg);
    g.scale(1.0, 1.0, flat);
    smooth(tidy(g))
}

/// `tuft(len, rad, flat)`.
#[must_use]
pub fn tuft(len: f64, rad: f64, flat: f64) -> Mesh {
    tuft_seg(len, rad, flat, 5)
}

/// `colour` for every vertex of `base` (`Float32BufferAttribute`).
#[allow(clippy::cast_possible_truncation)]
fn colored(base: Mesh, color: u32) -> Geometry {
    let c = Color::from_hex(color);
    let colors = (0..base.vertex_count())
        .flat_map(|_| [c.r as f32, c.g as f32, c.b as f32])
        .collect();
    Geometry {
        mesh: base,
        colors: Some(colors),
        ..Geometry::default()
    }
}

// ── model ──────────────────────────────────────────────────────────────────
/// `G3Model`: the returned group (scale 1) with the scaled author group.
pub struct G3Model {
    /// The unit object tree.
    pub model: UnitModel,
    /// The author group (scale [`G3_U`]).
    pub body: NodeId,
    owner_color: u32,
    matte: Option<MatId>,
    metal: Option<MatId>,
    owner: Option<MatId>,
    owner_dk: Option<MatId>,
}

impl G3Model {
    /// A new model for `owner`.
    #[must_use]
    pub fn new(owner_color: u32) -> Self {
        let mut model = UnitModel::new();
        let body = model.add_group(ROOT);
        model.node(body).set_scale_scalar(G3_U);
        Self {
            model,
            body,
            owner_color,
            matte: None,
            metal: None,
            owner: None,
            owner_dk: None,
        }
    }

    fn push(&mut self, m: Material) -> MatId {
        let id = self.model.add_material(m);
        self.model.track(id);
        id
    }

    fn standard(color: Option<Color>, roughness: f64, metalness: f64) -> Material {
        let mut m = Material::with_color(MaterialKind::Standard, color);
        m.roughness = roughness;
        m.metalness = metalness;
        m
    }

    fn material(&mut self, t: Tint) -> MatId {
        match t {
            Tint::Owner => {
                if let Some(m) = self.owner {
                    return m;
                }
                let m = Self::standard(Some(Color::from_hex(self.owner_color)), 0.66, 0.06);
                let id = self.push(m);
                self.owner = Some(id);
                id
            }
            Tint::OwnerDk => {
                if let Some(m) = self.owner_dk {
                    return m;
                }
                let dark = Color::from_hex(self.owner_color).scale(0.55);
                let m = Self::standard(Some(dark), 0.7, 0.06);
                let id = self.push(m);
                self.owner_dk = Some(id);
                id
            }
            Tint::Matte(_) => {
                if let Some(m) = self.matte {
                    return m;
                }
                let mut m = Self::standard(None, 0.76, 0.02);
                m.vertex_colors = true;
                let id = self.push(m);
                self.matte = Some(id);
                id
            }
            Tint::Metal(_) => {
                if let Some(m) = self.metal {
                    return m;
                }
                let mut m = Self::standard(None, 0.42, 0.55);
                m.vertex_colors = true;
                let id = self.push(m);
                self.metal = Some(id);
                id
            }
        }
    }

    fn geometry(s: Mesh, t: Tint) -> Arc<Geometry> {
        match t {
            Tint::Owner | Tint::OwnerDk => Arc::new(Geometry::from(s)),
            Tint::Matte(c) | Tint::Metal(c) => Arc::new(colored(s, c)),
        }
    }

    /// Adds a shape to `parent` with position and Euler rotation.
    #[allow(clippy::too_many_arguments)]
    pub fn add_r(
        &mut self,
        parent: NodeId,
        s: Mesh,
        t: impl Into<Tint>,
        pos: P3,
        rot: P3,
    ) -> NodeId {
        let t = t.into();
        let geo = Self::geometry(s, t);
        let mat = self.material(t);
        three::add_mesh(&mut self.model, parent, geo, mat, pos, rot)
    }

    /// `add(parent, s, t, x, y, z)`.
    pub fn add(&mut self, parent: NodeId, s: Mesh, t: impl Into<Tint>, pos: P3) -> NodeId {
        self.add_r(parent, s, t, pos, [0.0; 3])
    }

    /// Several matte shapes of different colours as ONE part (an eye).
    pub fn cluster(&mut self, parent: NodeId, parts: &[(Mesh, u32, P3)], pos: P3) -> NodeId {
        let mut positions: Vec<f32> = Vec::new();
        let mut normals: Vec<f32> = Vec::new();
        let mut colors: Vec<f32> = Vec::new();
        let mut idx: Vec<u32> = Vec::new();
        for (g, hex, off) in parts {
            let c = Color::from_hex(*hex);
            #[allow(clippy::cast_possible_truncation)]
            let base = (positions.len() / 3) as u32;
            for i in 0..g.vertex_count() {
                let p = point(&g.positions, i);
                #[allow(clippy::cast_possible_truncation)]
                positions.extend_from_slice(&[
                    (p.x + off[0]) as f32,
                    (p.y + off[1]) as f32,
                    (p.z + off[2]) as f32,
                ]);
                #[allow(clippy::cast_possible_truncation)]
                colors.extend_from_slice(&[c.r as f32, c.g as f32, c.b as f32]);
            }
            normals.extend_from_slice(&g.normals);
            idx.extend(g.index_buffer().iter().map(|&i| base + i));
        }
        let geo = Geometry {
            mesh: Mesh {
                positions,
                normals,
                uvs: Vec::new(),
                indices: Some(idx),
                groups: Vec::new(),
            },
            colors: Some(colors),
            ..Geometry::default()
        };
        let mat = self.material(Tint::Matte(0));
        let id = self
            .model
            .add_mesh_id(parent, Geo::Buffer(Arc::new(geo)), mat);
        self.model.node(id).set_pos(pos[0], pos[1], pos[2]);
        id
    }

    /// `group(parent, x, y, z, ry, rx, rz)` with the `'YXZ'` order.
    #[allow(clippy::too_many_arguments)]
    pub fn group(&mut self, parent: NodeId, pos: P3, ry: f64, rx: f64, rz: f64) -> NodeId {
        let id = self.model.add_group(parent);
        let n = self.model.node(id);
        n.set_pos(pos[0], pos[1], pos[2]);
        n.set_rotation(yxz(rx, ry, rz));
        id
    }

    /// Frame on `a → b`: Y along it, Z towards `front`; returns `(group, len)`.
    pub fn frame(&mut self, parent: NodeId, a: Vec3, b: Vec3, front: P3) -> (NodeId, f64) {
        let y = b.minus(a);
        let len = y.length();
        let y = y.normalize();
        let z = v3(front);
        let mut z = add_s(z, y, -z.dot(y));
        if z.dot(z) < 1e-6 {
            z = add_s(v(1.0, 0.0, 0.0), y, -y.x);
        }
        let z = z.normalize();
        let x = y.cross(z);
        let g = self.model.add_group(parent);
        let n = self.model.node(g);
        n.position = a;
        n.quaternion = quat_from_basis(x, y, z);
        (g, len)
    }

    /// A cylinder segment from `a` to `b`.
    #[allow(clippy::too_many_arguments)]
    pub fn rod(
        &mut self,
        parent: NodeId,
        a: Vec3,
        b: Vec3,
        ra: f64,
        rb: f64,
        t: impl Into<Tint>,
        seg: u32,
    ) -> NodeId {
        let d = b.minus(a);
        let len = fixed(d.length(), 3);
        let id = self.add(parent, cyl(rb, ra, len, seg, false), t, [0.0; 3]);
        let n = self.model.node(id);
        n.position = add_s(a, d, 0.5);
        n.quat_from_unit_vectors(v(0.0, 1.0, 0.0), d.normalize());
        id
    }

    /// A shape with its `+Y` along `dir` at `at`.
    pub fn aim(
        &mut self,
        parent: NodeId,
        s: Mesh,
        t: impl Into<Tint>,
        at: Vec3,
        dir: Vec3,
        spin: f64,
    ) -> NodeId {
        let id = self.add(parent, s, t, [0.0; 3]);
        let n = self.model.node(id);
        n.position = at;
        n.quat_from_unit_vectors(v(0.0, 1.0, 0.0), dir.normalize());
        if spin != 0.0 {
            super::kit::rotate_on_axis(&mut self.model, id, v(0.0, 1.0, 0.0), spin);
        }
        id
    }

    /// Merges the parts by material (`finish`).
    #[must_use]
    pub fn finish(mut self) -> UnitModel {
        merge_unit_static_parts(&mut self.model);
        self.model
    }

    /// `applyAxisAngle` helper of the builders.
    #[must_use]
    pub fn rotate_y(p: Vec3, angle: f64) -> Vec3 {
        apply_axis_angle(p, v(0.0, 1.0, 0.0), angle)
    }
}

/// Elbow from two lengths (shoulder `s` → hand `h`, `pole` = bend side).
#[must_use]
pub fn elbow_ik(s: Vec3, h: Vec3, pole: P3, l1: f64, l2: f64) -> Vec3 {
    let d = h.minus(s);
    let dist = three::js_min(d.length(), (l1 + l2) * 0.999);
    let dn = d.normalize();
    let a = (dist * dist + l1 * l1 - l2 * l2) / (2.0 * dist);
    let h = three::js_max(l1 * l1 - a * a, 0.0).sqrt();
    let p = v3(pole);
    let p = add_s(p, dn, -p.dot(dn)).normalize();
    add_s(add_s(s, dn, a), p, h)
}

// ── avatar parts ───────────────────────────────────────────────────────────
/// A smooth limb through three joints with radii along its length.
#[must_use]
pub fn tube3(a: Vec3, b: Vec3, c: Vec3, radii: &[f64], seg: usize) -> Mesh {
    let p = |q: Vec3| -> P3 { [fixed(q.x, 3), fixed(q.y, 3), fixed(q.z, 3)] };
    let w = radii.iter().copied().fold(f64::NEG_INFINITY, three::js_max);
    let taper: Vec<f64> = radii.iter().map(|&r| fixed(r / w, 3)).collect();
    sweep(
        &[p(a), p(b.lerp(a, 0.22)), p(b), p(b.lerp(c, 0.22)), p(c)],
        &Sweep::w(w).seg(seg).rad(10).taper(&taper),
    )
}

/// Arm: shoulder ball and one tube through the elbow; returns the forearm
/// frame and its length.
pub fn arm(m: &mut G3Model, parent: NodeId, s: Vec3, e: Vec3, h: Vec3, skin: u32) -> (NodeId, f64) {
    m.add(
        parent,
        ell_n(0.122, 0.122, 0.122, 12, 8),
        skin,
        [s.x, s.y, s.z],
    );
    m.add(
        parent,
        tube3(s, e, h, &[0.108, 0.098, 0.088, 0.09, 0.07], 14),
        skin,
        [0.0; 3],
    );
    m.frame(parent, e, h, [0.0, 0.0, 1.0])
}

/// A fist around a shaft: local y = shaft, z = knuckles, `thumb` = ±1.
pub fn fist(m: &mut G3Model, g: NodeId, skin: u32, skin_dk: u32, thumb: f64) {
    m.add(
        g,
        rbox_n(0.165, 0.19, 0.11, 0.045, 3),
        skin,
        [0.0, 0.0, -0.045],
    );
    for i in 0..4 {
        let k = f64::from(i);
        m.add(
            g,
            rbox_n(0.175, 0.045, 0.1, 0.02, 2),
            skin,
            [0.0, 0.07 - k * 0.047, 0.042],
        );
        m.add(
            g,
            rbox_n(0.012, 0.028, 0.012, 0.005, 2),
            skin_dk,
            [-thumb * 0.048, 0.07 - k * 0.047, 0.092],
        );
    }
    m.add_r(
        g,
        rbox_n(0.055, 0.11, 0.07, 0.026, 2),
        skin,
        [thumb * 0.09, 0.052, 0.025],
        [0.35, 0.0, thumb * 0.25],
    );
}

/// A leg with a bare foot: hip → knee → ankle, the foot flat on `y = 0`.
#[allow(clippy::too_many_arguments)]
pub fn leg(
    m: &mut G3Model,
    parent: NodeId,
    h: P3,
    k: P3,
    a: P3,
    foot_yaw: f64,
    skin: u32,
    skin_dk: u32,
    toes: bool,
) {
    let (h, k, a) = (v3(h), v3(k), v3(a));
    m.add(
        parent,
        tube3(h, k, a, &[0.128, 0.116, 0.102, 0.11, 0.084], 14),
        skin,
        [0.0; 3],
    );
    let foot = m.group(parent, [a.x, 0.0, a.z], foot_yaw, 0.0, 0.0);
    m.add(
        foot,
        rbox_n(0.215, 0.115, 0.31, 0.055, if toes { 4 } else { 3 }),
        skin,
        [0.0, 0.0575, 0.045],
    );
    m.add(
        foot,
        ell_n(0.09, 0.085, 0.095, 10, 7),
        skin,
        [0.0, 0.11, -0.005],
    );
    for i in 0..4 {
        if !toes {
            break;
        }
        let k = f64::from(i);
        let r = if i == 0 { 1.15 } else { 1.0 - k * 0.06 };
        m.add(
            foot,
            rbox_n(
                fixed(0.05 * r, 3),
                fixed(0.062 * r, 3),
                fixed(0.085 * r, 3),
                0.022,
                2,
            ),
            skin,
            [-0.075 + k * 0.05, 0.035, 0.21 - k * 0.008],
        );
        m.add(
            foot,
            rbox(0.026, 0.008, 0.026, 0.004),
            skin_dk,
            [-0.075 + k * 0.05, 0.064 - k * 0.002, 0.228 - k * 0.008],
        );
    }
}

/// Face colours and shape (`FaceSpec`).
#[derive(Debug, Clone, Copy)]
pub struct FaceSpec {
    /// Skin colour.
    pub skin: u32,
    /// Shaded skin colour.
    pub skin_dk: u32,
    /// Lip colour.
    pub lip: u32,
    /// Iris colour.
    pub iris: u32,
    /// Pupil and lid colour.
    pub line: u32,
    /// Brow colour.
    pub brow: u32,
    /// Eye scale.
    pub eye: f64,
    /// Brow thickness.
    pub brow_w: f64,
    /// Kohl line drawn to the temple.
    pub kohl: bool,
    /// Joined brows.
    pub joined: bool,
    /// Mouth corner lift.
    pub smile: f64,
}

/// A shaved skull: a rounded dome over the head corners.
pub fn shaved_dome(m: &mut G3Model, head: NodeId, tint: u32, seg: u32) {
    let rows = [
        row(0.13, 0.314, 0.284),
        row(0.21, 0.313, 0.283),
        row(0.265, 0.29, 0.262),
        row(0.31, 0.235, 0.213),
        row(0.338, 0.14, 0.128),
        row(0.348, 0.001, 0.001),
    ];
    let o = LoftOpts {
        solid: true,
        ..lo(seg, 3.2)
    };
    m.add(head, loft(&rows, o), tint, [0.0; 3]);
}

/// The face of geometry on the front of the head (plane `z = fz`).
#[allow(clippy::too_many_lines)]
pub fn face(m: &mut G3Model, head: NodeId, f: &FaceSpec, fz: f64) {
    let e = f.eye;
    let white = 0xfbf6ea;
    let front = [0.0, 0.0, 1.0];
    for s in [-1.0, 1.0] {
        let ex = s * 0.128;
        m.cluster(
            head,
            &[
                (
                    ell(0.074 * e, 0.058 * e, 0.014),
                    f.line,
                    [0.0, 0.004, -0.008],
                ),
                (
                    ell_n(0.063 * e, 0.047 * e, 0.016, 10, 6),
                    white,
                    [0.0, 0.0, -0.002],
                ),
                (
                    ell_n(0.034 * e, 0.04 * e, 0.012, 8, 6),
                    f.iris,
                    [-s * 0.008, -0.002, 0.01],
                ),
                (
                    ell_n(0.018 * e, 0.023 * e, 0.009, 8, 4),
                    0x0c0806,
                    [-s * 0.008, -0.002, 0.019],
                ),
                (
                    ell_n(0.011, 0.013, 0.006, 6, 4),
                    0xffffff,
                    [-s * 0.008 + 0.014, 0.018 * e, 0.026],
                ),
            ],
            [ex, 0.0, fz],
        );
        // upper eyelid
        m.add(
            head,
            sweep(
                &[
                    [ex - 0.066 * e, 0.014, fz + 0.002],
                    [ex - 0.02, 0.05 * e, fz + 0.018],
                    [ex + 0.03, 0.048 * e, fz + 0.016],
                    [ex + 0.068 * e, 0.012, fz - 0.002],
                ],
                &Sweep::w(0.011)
                    .t(0.009)
                    .seg(9)
                    .rad(5)
                    .nrm(front)
                    .taper(&[0.6, 1.1, 0.7]),
            ),
            f.line,
            [0.0; 3],
        );
        if f.kohl {
            m.add(
                head,
                sweep(
                    &[
                        [s * 0.185, 0.008, fz - 0.002],
                        [s * 0.225, 0.004, fz - 0.012],
                        [s * 0.266, 0.016, fz - 0.05],
                    ],
                    &Sweep::w(0.012)
                        .t(0.008)
                        .seg(6)
                        .rad(5)
                        .nrm(front)
                        .taper(&[1.0, 0.8, 0.35]),
                ),
                f.line,
                [0.0; 3],
            );
        }
        let inner = if f.joined { 0.008 } else { 0.04 };
        m.add(
            head,
            sweep(
                &[
                    [s * inner, if f.joined { 0.078 } else { 0.074 }, fz + 0.008],
                    [s * 0.11, 0.108, fz + 0.012],
                    [s * 0.21, 0.088, fz - 0.014],
                ],
                &Sweep::w(f.brow_w)
                    .t(0.015)
                    .seg(8)
                    .rad(6)
                    .nrm(front)
                    .taper(&[0.9, 1.05, 0.45]),
            ),
            f.brow,
            [0.0; 3],
        );
        m.add(
            head,
            ell_n(0.034, 0.022, 0.006, 10, 5),
            f.skin_dk,
            [s * 0.19, -0.082, fz - 0.014],
        );
        // ear
        m.add(
            head,
            rbox_n(0.055, 0.12, 0.085, 0.025, 3),
            f.skin,
            [s * 0.312, -0.015, -0.005],
        );
        m.add(
            head,
            ell_n(0.012, 0.035, 0.022, 8, 5),
            f.skin_dk,
            [s * 0.34, -0.015, 0.002],
        );
    }
    if f.joined {
        m.add(
            head,
            ell_n(0.024, 0.016, 0.012, 8, 5),
            f.brow,
            [0.0, 0.078, fz + 0.006],
        );
    }
    // nose
    m.add_r(
        head,
        rbox_n(0.058, 0.098, 0.052, 0.025, 4),
        f.skin,
        [0.0, -0.048, fz + 0.006],
        [-0.12, 0.0, 0.0],
    );
    m.add(
        head,
        ell_n(0.047, 0.026, 0.028, 10, 6),
        f.skin,
        [0.0, -0.084, fz + 0.01],
    );
    // mouth
    let sm = f.smile;
    m.add(
        head,
        sweep(
            &[
                [-0.082, -0.148 + sm, fz - 0.002],
                [-0.03, -0.158, fz + 0.012],
                [0.035, -0.156, fz + 0.012],
                [0.086, -0.142 + sm * 1.3, fz - 0.002],
            ],
            &Sweep::w(0.012)
                .t(0.012)
                .seg(10)
                .rad(6)
                .nrm(front)
                .taper(&[0.5, 1.0, 1.0, 0.5]),
        ),
        f.line,
        [0.0; 3],
    );
    m.add(
        head,
        sweep(
            &[
                [-0.052, -0.173, fz + 0.002],
                [0.0, -0.182, fz + 0.012],
                [0.056, -0.171, fz + 0.002],
            ],
            &Sweep::w(0.013)
                .t(0.012)
                .seg(7)
                .rad(6)
                .nrm(front)
                .taper(&[0.5, 1.0, 0.5]),
        ),
        f.lip,
        [0.0; 3],
    );
}

// ── torso ──────────────────────────────────────────────────────────────────
/// Torso sections `[y, half X, half Z]`.
pub type Torso = [[f64; 3]; 6];
const EXP: f64 = 3.2;

/// A point of the torso surface (side +1 front, −1 back) pushed out by `off`.
#[must_use]
pub fn on_torso(t: &Torso, x: f64, y: f64, side: f64, off: f64) -> P3 {
    let mut i = 0;
    while i < t.len() - 2 && y > t[i + 1][0] {
        i += 1;
    }
    let (p, q) = (t[i], t[i + 1]);
    let k = three::js_max(0.0, (y - p[0]) / (q[0] - p[0])).min(1.0);
    let a = p[1] + (q[1] - p[1]) * k;
    let b = p[2] + (q[2] - p[2]) * k;
    let z = b * js_pow(
        (1.0 - js_pow((x.abs() / a).min(0.99), EXP)).max(0.02),
        1.0 / EXP,
    );
    [fixed(x, 3), fixed(y, 3), fixed(side * (z + off), 3)]
}

/// The bare torso with neck and chest relief.
#[allow(clippy::too_many_arguments)]
pub fn torso(
    m: &mut G3Model,
    up: NodeId,
    t: &Torso,
    skin: u32,
    skin_dk: u32,
    seg: u32,
    relief: bool,
) {
    let mut rows = vec![row(t[0][0] - 0.04, 0.02, 0.02)];
    rows.extend(t.iter().map(|r| row(r[0], r[1], r[2])));
    rows.push(row(1.405, 0.02, 0.02));
    let o = LoftOpts {
        solid: true,
        ..lo(seg, EXP)
    };
    m.add(up, loft(&rows, o), skin, [0.0; 3]);
    m.add(up, ell_n(0.118, 0.1, 0.11, 12, 8), skin, [0.0, 1.4, 0.0]);
    for s in [-1.0, 1.0] {
        m.add_r(
            up,
            ell_n(0.135, 0.085, 0.04, 12, 8),
            skin,
            [s * 0.125, 1.215, t[3][2] - 0.028],
            [0.0, s * 0.16, s * 0.06],
        );
        if !relief {
            continue; // shoulder blades and belly hidden by the belts
        }
        m.add_r(
            up,
            ell_n(0.09, 0.13, 0.035, 10, 7),
            skin,
            [s * 0.12, 1.2, -(t[3][2] - 0.024)],
            [0.0, -s * 0.2, -s * 0.2],
        );
        for i in 0..2 {
            let k = f64::from(i);
            m.add(
                up,
                ell_n(0.056, 0.04, 0.018, 10, 6),
                skin,
                [
                    s * 0.062,
                    1.085 - k * 0.078,
                    t[1][2] - 0.008 + (1.0 - k) * 0.008,
                ],
            );
        }
    }
    m.add(
        up,
        ell_n(0.012, 0.018, 0.008, 8, 5),
        skin_dk,
        on_torso(t, 0.0, 0.99, 1.0, 0.001),
    );
}
