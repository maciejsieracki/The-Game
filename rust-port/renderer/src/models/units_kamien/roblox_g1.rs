//! `kamien-roblox-g1.ts` (`a3e12ef35`): the workshop of the four basic Stone
//! figures (Wojownik, Oszczepnik, Łucznik, Zwiadowca).
//!
//! A figure is sculpted in model units (height about 2.0, feet on `y = 0`,
//! front `+Z`, the figure's left `+X`) and baked once into two geometries,
//! `body` (all colours in the `color` attribute, one material) and `team` (the
//! owner-colour parts, the material colour is the owner). It is sculpted twice,
//! a far version (coarser, without the fine details) and the full one; the far
//! one lies first in the buffers and is drawn while the figure is small
//! (`FigureLod`).

use std::collections::HashMap;
use std::sync::Arc;

use super::three::{
    self, box_mesh, cylinder, js_hypot_n, js_pow, js_round, point, quat_from_basis, shape_of, v,
    yxz,
};
use crate::geom::{
    self, extrude_geometry, CatmullRomCurve3, CurveType, ExtrudeOptions, Mat3, Mat4, Mesh, Vec3,
};
use crate::jsmath::{js_cos, js_sin, js_tan};
use crate::models::unit_core::model::{NodeId, UnitModel};
use crate::scene::{FigureLod, Geo, Geometry, Material, MaterialKind, ROOT};
use crate::terrain::color::Color;
use std::f64::consts::PI;

/// Model units → world (`G1_SCALE = 0.33 * HEX_R`, `HEX_R` = 1).
pub const G1_SCALE: f64 = 0.33;
/// `FIGURE_H`: height of a figure in world units.
pub const FIGURE_H: f64 = 2.0 * G1_SCALE;

/// Colour of a part: a plain sRGB colour or the owner colour multiplied by a
/// shade (`TeamColor`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Col {
    /// An sRGB hex colour of the figure.
    Rgb(u32),
    /// The owner colour times the shade.
    Team(f64),
}

/// `TEAM`.
pub const TEAM: Col = Col::Team(1.0);
/// `TEAM_DK`.
pub const TEAM_DK: Col = Col::Team(0.62);

impl From<u32> for Col {
    fn from(c: u32) -> Self {
        Self::Rgb(c)
    }
}

/// `AddOpts`.
#[derive(Debug, Clone, Copy, Default)]
pub struct Add {
    pos: [f64; 3],
    rot: [f64; 3],
    scale: Option<[f64; 3]>,
    detail: bool,
    grain: f64,
}

impl Add {
    /// No options.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }
    /// `{ x, y, z }`.
    #[must_use]
    pub const fn at(mut self, x: f64, y: f64, z: f64) -> Self {
        self.pos = [x, y, z];
        self
    }
    /// `{ rx, ry, rz }`.
    #[must_use]
    pub const fn rot(mut self, rx: f64, ry: f64, rz: f64) -> Self {
        self.rot = [rx, ry, rz];
        self
    }
    /// `{ s }`.
    #[must_use]
    pub const fn scale(mut self, x: f64, y: f64, z: f64) -> Self {
        self.scale = Some([x, y, z]);
        self
    }
    /// `{ detail: true }`: left out of the far version.
    #[must_use]
    pub const fn detail(mut self) -> Self {
        self.detail = true;
        self
    }
    /// `{ detail }`.
    #[must_use]
    pub const fn detail_if(mut self, on: bool) -> Self {
        self.detail = on;
        self
    }
    /// `{ grain }`: random brightness of the vertices.
    #[must_use]
    pub const fn grain(mut self, g: f64) -> Self {
        self.grain = g;
        self
    }
}

/// Options of a tube (`TubeOpts` and `AddOpts`).
pub struct Tube<'a> {
    w: f64,
    t: Option<f64>,
    seg: Option<usize>,
    rad: Option<usize>,
    closed: bool,
    taper: Option<&'a dyn Fn(f64) -> f64>,
    nrm: Option<Vec3>,
    c: Option<Vec3>,
    detail: bool,
}

impl<'a> Tube<'a> {
    /// `{ w }`.
    #[must_use]
    pub const fn w(w: f64) -> Self {
        Self {
            w,
            t: None,
            seg: None,
            rad: None,
            closed: false,
            taper: None,
            nrm: None,
            c: None,
            detail: false,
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
    pub const fn seg(mut self, seg: usize) -> Self {
        self.seg = Some(seg);
        self
    }
    /// `{ rad }`.
    #[must_use]
    pub const fn rad(mut self, rad: usize) -> Self {
        self.rad = Some(rad);
        self
    }
    /// `{ closed: true }`.
    #[must_use]
    pub const fn closed(mut self) -> Self {
        self.closed = true;
        self
    }
    /// `{ taper }`.
    #[must_use]
    pub fn taper(mut self, f: &'a dyn Fn(f64) -> f64) -> Self {
        self.taper = Some(f);
        self
    }
    /// `{ nrm }`.
    #[must_use]
    pub const fn nrm(mut self, n: Vec3) -> Self {
        self.nrm = Some(n);
        self
    }
    /// `{ c }`.
    #[must_use]
    pub const fn c(mut self, c: Vec3) -> Self {
        self.c = Some(c);
        self
    }
    /// `{ detail: true }`.
    #[must_use]
    pub const fn detail(mut self) -> Self {
        self.detail = true;
        self
    }
    /// `{ detail }`.
    #[must_use]
    pub const fn detail_if(mut self, on: bool) -> Self {
        self.detail = on;
        self
    }
}

/// `superR(a, b, n, th)`: radius of the super-ellipse at angle `th`.
#[must_use]
pub fn super_r(a: f64, b: f64, n: f64, th: f64) -> f64 {
    js_pow(
        js_pow(js_sin(th).abs() / a, n) + js_pow(js_cos(th).abs() / b, n),
        -1.0 / n,
    )
}

#[derive(Debug, Clone, Copy)]
struct Tag {
    color: u32,
    team: bool,
    detail: bool,
    grain: f64,
}

/// `Sculpt`: the tree of one version of a figure.
pub struct Sculpt {
    /// The tree (root = the sculpture).
    pub tree: UnitModel,
    tags: HashMap<NodeId, Tag>,
    seed: f64,
    /// `LOW`: the far version uses coarser primitives.
    low: bool,
}

/// Welds equal positions, smooth normals, fixes the winding (`weldSmooth`).
fn weld_smooth(pos: &[f64], index: &[u32]) -> Mesh {
    let mut map: HashMap<(i64, i64, i64), u32> = HashMap::new();
    let mut out: Vec<f64> = Vec::new();
    let mut remap = Vec::with_capacity(pos.len() / 3);
    for p in pos.chunks_exact(3) {
        #[allow(clippy::cast_possible_truncation)]
        let key = (
            js_round(p[0] * 1e4) as i64,
            js_round(p[1] * 1e4) as i64,
            js_round(p[2] * 1e4) as i64,
        );
        #[allow(clippy::cast_possible_truncation)]
        let j = *map.entry(key).or_insert_with(|| {
            let j = (out.len() / 3) as u32;
            out.extend_from_slice(p);
            j
        });
        remap.push(j);
    }
    let at = |i: u32| {
        let i = i as usize * 3;
        v(out[i], out[i + 1], out[i + 2])
    };
    let mut idx: Vec<u32> = Vec::new();
    let mut vol = 0.0;
    for t in index.chunks_exact(3) {
        let (i0, i1, i2) = (
            remap[t[0] as usize],
            remap[t[1] as usize],
            remap[t[2] as usize],
        );
        if i0 == i1 || i1 == i2 || i0 == i2 {
            continue;
        }
        idx.extend_from_slice(&[i0, i1, i2]);
        vol += at(i0).dot(at(i1).cross(at(i2)));
    }
    if vol < 0.0 {
        for t in idx.chunks_exact_mut(3) {
            t.swap(1, 2);
        }
    }
    let mut nor = vec![0.0f32; out.len()];
    for t in idx.chunks_exact(3) {
        let a = at(t[0]);
        let n = at(t[1]).minus(a).cross(at(t[2]).minus(a));
        for &k in t {
            let k = k as usize * 3;
            #[allow(clippy::cast_possible_truncation)]
            for (j, c) in [n.x, n.y, n.z].into_iter().enumerate() {
                nor[k + j] = (f64::from(nor[k + j]) + c) as f32;
            }
        }
    }
    for n in nor.chunks_exact_mut(3) {
        let mut l = js_hypot_n(&[f64::from(n[0]), f64::from(n[1]), f64::from(n[2])]);
        if l == 0.0 || l.is_nan() {
            l = 1.0;
        }
        #[allow(clippy::cast_possible_truncation)]
        for c in n {
            *c = (f64::from(*c) / l) as f32;
        }
    }
    #[allow(clippy::cast_possible_truncation)]
    let positions = out.iter().map(|&c| c as f32).collect();
    Mesh {
        positions,
        normals: nor,
        uvs: Vec::new(),
        indices: Some(idx),
        groups: Vec::new(),
    }
}

/// Deformation of a rounded box (`RBoxOpts.def`).
pub type Deform<'a> = &'a dyn Fn(&mut Vec3);
/// Cross-section of a shell: half axes and radius addition at `(v, th)`.
pub type ShellSize<'a> = &'a dyn Fn(f64, f64) -> (f64, f64, f64);

impl Sculpt {
    /// `new Sculpt(seed)` in the far (`low`) or full version.
    #[must_use]
    pub fn new(seed: u32, low: bool) -> Self {
        Self {
            tree: UnitModel::new(),
            tags: HashMap::new(),
            seed: f64::from(seed),
            low,
        }
    }

    /// Deterministic random number in 0..1.
    pub fn rnd(&mut self) -> f64 {
        self.seed = (self.seed * 16807.0) % 2_147_483_647.0;
        self.seed / 2_147_483_647.0
    }

    /// `rr(a, b)`.
    pub fn rr(&mut self, a: f64, b: f64) -> f64 {
        a + (b - a) * self.rnd()
    }

    /// `grp(par, x, y, z, ry)`.
    pub fn grp(&mut self, par: NodeId, x: f64, y: f64, z: f64, ry: f64) -> NodeId {
        three::group(&mut self.tree, par, [x, y, z], [0.0, ry, 0.0])
    }

    /// Local frame: origin in `a`, `+y` to `b`, `+z` towards `hint`.
    pub fn frame(&mut self, par: NodeId, a: Vec3, b: Vec3, hint: Vec3) -> NodeId {
        let g = self.grp(par, a.x, a.y, a.z, 0.0);
        let y = b.minus(a).normalize();
        let z = three::add_s(hint, y, -hint.dot(y)).normalize();
        self.tree.node(g).quaternion = quat_from_basis(y.cross(z), y, z);
        g
    }

    /// `add(par, geo, col, opts)`.
    pub fn add(&mut self, par: NodeId, geo: Mesh, col: impl Into<Col>, o: Add) -> NodeId {
        let col = col.into();
        let id = self
            .tree
            .add_mesh_id(par, Geo::Buffer(Arc::new(Geometry::from(geo))), 0);
        let n = self.tree.node(id);
        n.set_pos(o.pos[0], o.pos[1], o.pos[2]);
        n.set_rot(o.rot[0], o.rot[1], o.rot[2]);
        if let Some(s) = o.scale {
            n.set_scale(s[0], s[1], s[2]);
        }
        let (color, team) = match col {
            Col::Rgb(c) => (c, false),
            Col::Team(shade) => {
                #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                let s = js_round(shade.min(1.0) * 255.0) as u32;
                ((s << 16) | (s << 8) | s, true)
            }
        };
        self.tags.insert(
            id,
            Tag {
                color,
                team,
                detail: o.detail,
                grain: o.grain,
            },
        );
        id
    }

    /// `tube(par, pts, col, opts)`.
    pub fn tube(&mut self, par: NodeId, pts: &[Vec3], col: impl Into<Col>, o: Tube<'_>) -> NodeId {
        let detail = o.detail;
        let geo = self.tube_mesh(pts, &o);
        self.add(par, geo, col, Add::new().detail_if(detail))
    }

    /// The tube primitive (`tube(pts, o)`).
    fn tube_mesh(&self, pts: &[Vec3], o: &Tube<'_>) -> Mesh {
        let t = o.t.unwrap_or(o.w);
        let closed = o.closed;
        let base = o.seg.unwrap_or(8);
        let seg = if self.low {
            let min: usize = if closed { 8 } else { 1 };
            min.max(base.div_ceil(3))
        } else {
            base
        };
        let rad = if self.low { 3 } else { o.rad.unwrap_or(6) };
        let center = o.c.unwrap_or_default();
        let line = pts.len() == 2;
        let curve = CatmullRomCurve3::new(pts.to_vec(), closed, CurveType::Centripetal, 0.5);
        let point_at = |u: f64| {
            if line {
                if u == 1.0 {
                    pts[1]
                } else {
                    three::add(pts[1].minus(pts[0]).scale(u), pts[0])
                }
            } else {
                curve.get_point(u)
            }
        };
        let tangent_at = |u: f64| {
            if line {
                pts[1].minus(pts[0]).normalize()
            } else {
                curve.get_tangent(u)
            }
        };
        let mut pos: Vec<f64> = Vec::new();
        let mut idx: Vec<u32> = Vec::new();
        #[allow(clippy::cast_possible_truncation)]
        let rad32 = rad as u32;
        for i in 0..=seg {
            #[allow(clippy::cast_precision_loss)]
            let u = i as f64 / seg as f64;
            let p = point_at(u);
            let tan = tangent_at(u).normalize();
            let mut n = o.nrm.unwrap_or_else(|| p.minus(center));
            n = three::add_s(n, tan, -n.dot(tan));
            if n.dot(n) < 1e-8 {
                n = three::add_s(v(0.0, 0.0, 1.0), tan, -tan.z);
            }
            n = n.normalize();
            let s = tan.cross(n);
            let f = o.taper.map_or(1.0, |f| three::js_max(f(u), 0.03));
            for j in 0..rad {
                #[allow(clippy::cast_precision_loss)]
                let a = (j as f64 / rad as f64) * PI * 2.0;
                let x = three::add_s(
                    three::add_s(p, s, js_cos(a) * o.w * f),
                    n,
                    js_sin(a) * t * f,
                );
                pos.extend_from_slice(&[x.x, x.y, x.z]);
                if i < seg {
                    #[allow(clippy::cast_possible_truncation)]
                    let (i, j) = (i as u32, j as u32);
                    let s0 = i * rad32 + j;
                    let s1 = i * rad32 + ((j + 1) % rad32);
                    let (z0, z1) = (s0 + rad32, s1 + rad32);
                    idx.extend_from_slice(&[s0, z0, s1, s1, z0, z1]);
                }
            }
        }
        if !closed {
            for i in [0, seg] {
                #[allow(clippy::cast_precision_loss)]
                let p = point_at(i as f64 / seg as f64);
                #[allow(clippy::cast_possible_truncation)]
                let z = (pos.len() / 3) as u32;
                pos.extend_from_slice(&[p.x, p.y, p.z]);
                for j in 0..rad32 {
                    #[allow(clippy::cast_possible_truncation)]
                    let i32_ = i as u32;
                    let s0 = i32_ * rad32 + j;
                    let s1 = i32_ * rad32 + ((j + 1) % rad32);
                    if i != 0 {
                        idx.extend_from_slice(&[z, s1, s0]);
                    } else {
                        idx.extend_from_slice(&[z, s0, s1]);
                    }
                }
            }
        }
        weld_smooth(&pos, &idx)
    }

    /// `rbox(w, h, d, r, { k, mm, def })`.
    #[must_use]
    #[allow(clippy::too_many_arguments)]
    pub fn rbox_with(
        &self,
        w: f64,
        h: f64,
        d: f64,
        r: f64,
        k: Option<u32>,
        mm: Option<[u32; 3]>,
        def: Option<Deform<'_>>,
    ) -> Mesh {
        let big = w.max(h).max(d);
        if def.is_none() && big < (if self.low { 0.2 } else { 0.06 }) {
            return box_mesh(w, h, d);
        }
        let k = if self.low { 1 } else { k.unwrap_or(1) };
        let mm = mm
            .unwrap_or([1, 1, 1])
            .map(|q| if self.low { q.div_ceil(2) } else { q });
        let nn = [2 * k + mm[0], 2 * k + mm[1], 2 * k + mm[2]];
        let sz = [w, h, d];
        let src = geom::box_geometry(w, h, d, nn[0], nn[1], nn[2]);
        let rr = r
            .min(w / 2.0 - 1e-3)
            .min(h / 2.0 - 1e-3)
            .min(d / 2.0 - 1e-3);
        let count = src.vertex_count();
        let mut out = vec![0.0f32; count * 3];
        for i in 0..count {
            let mut dir = [0.0f64; 3];
            let mut inn = [0.0f64; 3];
            for a in 0..3 {
                let half = sz[a] / 2.0;
                let q = f64::from(mm[a]);
                let comp = f64::from(src.positions[i * 3 + a]);
                let j = js_round((comp / sz[a] + 0.5) * f64::from(nn[a]));
                let k = f64::from(k);
                if j <= k {
                    dir[a] = -js_tan((PI / 4.0) * (1.0 - j / k));
                    inn[a] = -(half - rr);
                } else if j >= k + q {
                    dir[a] = js_tan((PI / 4.0) * ((j - k - q) / k));
                    inn[a] = half - rr;
                } else {
                    dir[a] = 0.0;
                    inn[a] = (half - rr) * ((2.0 * (j - k)) / q - 1.0);
                }
            }
            let l = js_hypot_n(&dir);
            let mut p = v(
                inn[0] + (rr * dir[0]) / l,
                inn[1] + (rr * dir[1]) / l,
                inn[2] + (rr * dir[2]) / l,
            );
            if let Some(f) = def {
                f(&mut p);
            }
            three::store(&mut out, i, p);
        }
        let out: Vec<f64> = out.iter().map(|&c| f64::from(c)).collect();
        weld_smooth(&out, src.indices.as_deref().unwrap_or(&[]))
    }

    /// `rbox(w, h, d, r)`.
    #[must_use]
    pub fn rbox(&self, w: f64, h: f64, d: f64, r: f64) -> Mesh {
        self.rbox_with(w, h, d, r, None, None, None)
    }

    /// `rbox(w, h, d, r, { k })`.
    #[must_use]
    pub fn rbox_k(&self, w: f64, h: f64, d: f64, r: f64, k: u32) -> Mesh {
        self.rbox_with(w, h, d, r, Some(k), None, None)
    }

    /// `ell(rx, ry, rz, ws, hs, cap)`.
    #[must_use]
    #[allow(clippy::too_many_arguments)]
    pub fn ell_cap(&self, rx: f64, ry: f64, rz: f64, ws: u32, hs: u32, cap: f64) -> Mesh {
        let (ws, hs) = if self.low {
            (ws.div_ceil(2).max(5), hs.div_ceil(2).max(3))
        } else {
            (ws, hs)
        };
        let mut src = three::unit_sphere(ws, hs, cap);
        src.scale(rx, ry, rz);
        let pos: Vec<f64> = src.positions.iter().map(|&c| f64::from(c)).collect();
        weld_smooth(&pos, src.indices.as_deref().unwrap_or(&[]))
    }

    /// `ell(rx, ry, rz, ws, hs)`.
    #[must_use]
    pub fn ell(&self, rx: f64, ry: f64, rz: f64, ws: u32, hs: u32) -> Mesh {
        self.ell_cap(rx, ry, rz, ws, hs, PI)
    }

    /// `cyl(rt, rb, h, seg, open)`.
    #[must_use]
    pub fn cyl(&self, rt: f64, rb: f64, h: f64, seg: u32, open: bool) -> Mesh {
        let seg = if self.low {
            seg.div_ceil(2).max(3)
        } else {
            seg
        };
        cylinder(rt, rb, h, seg, open)
    }

    /// `cone(r, h, seg)`.
    #[must_use]
    pub fn cone(&self, r: f64, h: f64, seg: u32) -> Mesh {
        three::cone(r, h, seg)
    }

    /// `prism(pts, depth)`: a flat solid of a 2D polygon.
    #[must_use]
    pub fn prism(&self, pts: &[(f64, f64)], depth: f64) -> Mesh {
        extrude_geometry(&[shape_of(pts, true)], &ExtrudeOptions::flat(depth))
    }

    /// `shell(size, bot, top, { t, N, R, n })`.
    #[must_use]
    #[allow(clippy::too_many_arguments)]
    pub fn shell(
        &self,
        size: ShellSize<'_>,
        bot: &dyn Fn(f64) -> f64,
        top: &dyn Fn(f64) -> f64,
        t: Option<f64>,
        big_n: Option<u32>,
        big_r: Option<u32>,
        n: Option<f64>,
    ) -> Mesh {
        let t = t.unwrap_or(0.02);
        let n = n.unwrap_or(4.5);
        let big_n = if self.low {
            big_n.unwrap_or(32).div_ceil(2).max(12)
        } else {
            big_n.unwrap_or(32)
        };
        let big_r = if self.low { 1 } else { big_r.unwrap_or(2) };
        let rows = 2 * big_r + 2;
        let mut pos: Vec<f64> = Vec::new();
        let mut idx: Vec<u32> = Vec::new();
        for i in 0..=rows {
            let ii = i % rows;
            let out = ii <= big_r;
            let vv = if out {
                f64::from(ii) / f64::from(big_r)
            } else {
                f64::from(rows - 1 - ii) / f64::from(big_r)
            };
            for j in 0..=big_n {
                let th = (f64::from(j % big_n) / f64::from(big_n)) * PI * 2.0;
                let (a, b, e) = size(vv, th);
                let rd = super_r(a, b, n, th) + e - if out { 0.0 } else { t };
                let y0 = bot(th);
                let y1 = top(th);
                pos.extend_from_slice(&[js_sin(th) * rd, y0 + (y1 - y0) * vv, js_cos(th) * rd]);
                if i < rows && j < big_n {
                    let s = i * (big_n + 1) + j;
                    let z = s + big_n + 1;
                    idx.extend_from_slice(&[s, s + 1, z, s + 1, z + 1, z]);
                }
            }
        }
        weld_smooth(&pos, &idx)
    }

    /// `rotation.set(x, y, z, 'YXZ')` of the node `id`.
    pub fn set_yxz(&mut self, id: NodeId, x: f64, y: f64, z: f64) {
        self.tree.node(id).set_rotation(yxz(x, y, z));
    }
}

/// Buffers of one bucket of the bake.
#[derive(Default)]
struct Bucket {
    pos: Vec<f32>,
    nor: Vec<f32>,
    col: Vec<f32>,
    idx: Vec<u32>,
}

fn hash3(x: f64, y: f64, z: f64) -> f64 {
    let s = js_sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    s - s.floor()
}

/// Appends the meshes of one sculpture to a bucket (`append`).
#[allow(clippy::cast_possible_truncation)]
fn append(b: &mut Bucket, s: &Sculpt, team: bool, far: bool) {
    let scale = Mat4::scaling(G1_SCALE, G1_SCALE, G1_SCALE);
    let world = s.tree.world_matrices(None);
    for id in s.tree.meshes() {
        let tag = s.tags[&id];
        if tag.team != team || (far && tag.detail) {
            continue;
        }
        let Some(md) = s.tree.nodes[id].mesh() else {
            continue;
        };
        let g = md.geo.mesh();
        let m = scale.mul(&world[id]);
        let nm = Mat3::normal_matrix(&m);
        let col = Color::from_hex(tag.color);
        let base = (b.pos.len() / 3) as u32;
        for i in 0..g.vertex_count() {
            let p = point(&g.positions, i);
            let f = if tag.grain == 0.0 {
                1.0
            } else {
                1.0 + (hash3(p.x * 9.0, p.y * 9.0, p.z * 9.0) - 0.5) * 2.0 * tag.grain
            };
            let q = p.apply_mat4(&m);
            b.pos
                .extend_from_slice(&[q.x as f32, q.y as f32, q.z as f32]);
            let n = point(&g.normals, i).apply_mat3(&nm).normalize();
            b.nor
                .extend_from_slice(&[n.x as f32, n.y as f32, n.z as f32]);
            b.col
                .extend_from_slice(&[(col.r * f) as f32, (col.g * f) as f32, (col.b * f) as f32]);
        }
        let flip = determinant3(&m) < 0.0;
        let ix = g.index_buffer();
        for t in ix.chunks_exact(3) {
            b.idx.extend_from_slice(&[
                base + t[0],
                base + t[if flip { 2 } else { 1 }],
                base + t[if flip { 1 } else { 2 }],
            ]);
        }
    }
}

fn determinant3(m: &Mat4) -> f64 {
    let e = &m.e;
    e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2])
        + e[8] * (e[1] * e[6] - e[5] * e[2])
}

/// The two geometries of a figure (`Baked`).
#[derive(Debug, Clone)]
pub struct Baked {
    /// Vertex-coloured parts.
    pub body: Arc<Geometry>,
    /// Owner-colour parts.
    pub team: Arc<Geometry>,
}

/// Sculpts both versions and bakes them into two geometries (`bake`).
#[must_use]
pub fn bake(sculpt: fn(bool) -> Sculpt) -> Baked {
    let far = sculpt(true);
    let full = sculpt(false);
    let run = |team: bool| {
        let mut b = Bucket::default();
        append(&mut b, &far, team, true);
        let split = b.idx.len();
        append(&mut b, &full, team, false);
        let full_idx = b.idx.split_off(split);
        Arc::new(Geometry {
            mesh: Mesh {
                positions: b.pos,
                normals: b.nor,
                uvs: Vec::new(),
                indices: Some(full_idx),
                groups: Vec::new(),
            },
            colors: Some(b.col),
            figure_lod: Some(FigureLod {
                far: Arc::new(b.idx),
                height: FIGURE_H,
            }),
            merged_lod: None,
        })
    };
    Baked {
        body: run(false),
        team: run(true),
    }
}

/// The token of a baked figure: body and owner-colour mesh (`buildToken`).
#[must_use]
pub fn build_token(baked: &Baked, name: &str, owner: u32) -> UnitModel {
    let mut m = UnitModel::new();
    m.nodes[ROOT].name = name.to_owned();
    let mut body = Material::new(MaterialKind::Standard, Some(0x00ff_ffff));
    body.vertex_colors = true;
    body.roughness = 0.74;
    body.metalness = 0.02;
    let mut team = Material::new(MaterialKind::Standard, Some(owner));
    team.vertex_colors = true;
    team.roughness = 0.66;
    team.metalness = 0.05;
    let body = m.add_material(body);
    m.track(body);
    let team = m.add_material(team);
    m.track(team);
    m.add_mesh(ROOT, Geo::Buffer(Arc::clone(&baked.body)), body);
    m.add_mesh(ROOT, Geo::Buffer(Arc::clone(&baked.team)), team);
    m
}
