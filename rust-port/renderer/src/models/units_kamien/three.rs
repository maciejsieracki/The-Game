//! Three r169 operations shared by the avatar workshops of the Stone package
//! (`kamien-roblox-g1.ts`, `kamien-avatar-g2.ts`, `kamien-ksztalty-g3.ts`):
//! vector / quaternion helpers with the operation order of three, and the
//! buffers a web builder makes (`BufferGeometry` with the attributes the
//! builders use).

use std::sync::Arc;

use crate::geom::{self, Euler, EulerOrder, Mesh, Quat, Vec3};
use crate::jsmath::{js_cos, js_sin};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::scene::{Geo, Geometry};
use std::f64::consts::PI;

pub use crate::core::jsnum::js_to_fixed;
pub use crate::jsmath::{js_atan2, js_hypot, js_hypot_n, js_pow};
pub use crate::pick::hex::js_round;
pub use crate::pick::three::{js_max, js_min};

/// `new THREE.Vector3(x, y, z)`.
#[must_use]
pub const fn v(x: f64, y: f64, z: f64) -> Vec3 {
    Vec3::new(x, y, z)
}

/// `v3(p)` of a `[x, y, z]` triple.
#[must_use]
pub const fn v3(p: [f64; 3]) -> Vec3 {
    Vec3::new(p[0], p[1], p[2])
}

/// `a.clone().addScaledVector(b, s)`.
#[must_use]
pub fn add_s(a: Vec3, b: Vec3, s: f64) -> Vec3 {
    Vec3::new(a.x + b.x * s, a.y + b.y * s, a.z + b.z * s)
}

/// `a.clone().add(b)`.
#[must_use]
pub fn add(a: Vec3, b: Vec3) -> Vec3 {
    a.plus(b)
}

/// `a.clone().sub(b)`.
#[must_use]
pub fn sub(a: Vec3, b: Vec3) -> Vec3 {
    a.minus(b)
}

/// `a.clone().multiplyScalar(s)`.
#[must_use]
pub fn mul(a: Vec3, s: f64) -> Vec3 {
    a.scale(s)
}

/// `+x.toFixed(d)`.
#[must_use]
pub fn fixed(x: f64, d: u32) -> f64 {
    js_to_fixed(x, d).parse().unwrap_or(f64::NAN)
}

/// `Math.sin` of V8.
#[must_use]
pub fn sin(x: f64) -> f64 {
    js_sin(x)
}

/// `Math.cos` of V8.
#[must_use]
pub fn cos(x: f64) -> f64 {
    js_cos(x)
}

/// `vector.applyQuaternion(q)` (three r169).
#[must_use]
pub fn apply_quat(p: Vec3, q: Quat) -> Vec3 {
    let (vx, vy, vz) = (p.x, p.y, p.z);
    let (qx, qy, qz, qw) = (q.x, q.y, q.z, q.w);
    let tx = 2.0 * (qy * vz - qz * vy);
    let ty = 2.0 * (qz * vx - qx * vz);
    let tz = 2.0 * (qx * vy - qy * vx);
    Vec3::new(
        vx + qw * tx + qy * tz - qz * ty,
        vy + qw * ty + qz * tx - qx * tz,
        vz + qw * tz + qx * ty - qy * tx,
    )
}

/// `vector.applyAxisAngle(axis, angle)`.
#[must_use]
pub fn apply_axis_angle(p: Vec3, axis: Vec3, angle: f64) -> Vec3 {
    apply_quat(p, super::kit::quat_from_axis_angle(axis, angle))
}

/// `quaternion.invert()` (a unit quaternion: the conjugate).
#[must_use]
pub fn quat_invert(q: Quat) -> Quat {
    Quat {
        x: -q.x,
        y: -q.y,
        z: -q.z,
        w: q.w,
    }
}

/// `quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))`.
#[must_use]
pub fn quat_from_basis(x: Vec3, y: Vec3, z: Vec3) -> Quat {
    let (m11, m12, m13) = (x.x, y.x, z.x);
    let (m21, m22, m23) = (x.y, y.y, z.y);
    let (m31, m32, m33) = (x.z, y.z, z.z);
    let trace = m11 + m22 + m33;
    if trace > 0.0 {
        let s = 0.5 / (trace + 1.0).sqrt();
        Quat {
            w: 0.25 / s,
            x: (m32 - m23) * s,
            y: (m13 - m31) * s,
            z: (m21 - m12) * s,
        }
    } else if m11 > m22 && m11 > m33 {
        let s = 2.0 * (1.0 + m11 - m22 - m33).sqrt();
        Quat {
            w: (m32 - m23) / s,
            x: 0.25 * s,
            y: (m12 + m21) / s,
            z: (m13 + m31) / s,
        }
    } else if m22 > m33 {
        let s = 2.0 * (1.0 + m22 - m11 - m33).sqrt();
        Quat {
            w: (m13 - m31) / s,
            x: (m12 + m21) / s,
            y: 0.25 * s,
            z: (m23 + m32) / s,
        }
    } else {
        let s = 2.0 * (1.0 + m33 - m11 - m22).sqrt();
        Quat {
            w: (m21 - m12) / s,
            x: (m13 + m31) / s,
            y: (m23 + m32) / s,
            z: 0.25 * s,
        }
    }
}

/// `rotation.set(x, y, z, 'YXZ')`.
#[must_use]
pub const fn yxz(x: f64, y: f64, z: f64) -> Euler {
    Euler {
        x,
        y,
        z,
        order: EulerOrder::Yxz,
    }
}

/// A shared buffer of `mesh` without a `color` attribute.
#[must_use]
pub fn buffer(mesh: Mesh) -> Arc<Geometry> {
    Arc::new(Geometry::from(mesh))
}

/// `new THREE.BoxGeometry(w, h, d)`.
#[must_use]
pub fn box_mesh(w: f64, h: f64, d: f64) -> Mesh {
    geom::box_geometry(w, h, d, 1, 1, 1)
}

/// `new THREE.SphereGeometry(1, ws, hs, 0, 2π, 0, cap)`.
#[must_use]
pub fn unit_sphere(ws: u32, hs: u32, cap: f64) -> Mesh {
    geom::sphere_geometry(1.0, ws, hs, 0.0, PI * 2.0, 0.0, cap)
}

/// `new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)`.
#[must_use]
pub fn cylinder(rt: f64, rb: f64, h: f64, seg: u32, open: bool) -> Mesh {
    geom::cylinder_geometry(rt, rb, h, seg, 1, open, 0.0, PI * 2.0)
}

/// `new THREE.ConeGeometry(r, h, seg)`.
#[must_use]
pub fn cone(r: f64, h: f64, seg: u32) -> Mesh {
    geom::cone_geometry(r, h, seg, 1, false, 0.0, PI * 2.0)
}

/// `new THREE.TorusGeometry(r, t, rs, ts, arc)`.
#[must_use]
pub fn torus(r: f64, t: f64, rs: u32, ts: u32, arc: f64) -> Mesh {
    geom::torus_geometry(r, t, rs, ts, arc)
}

/// A shape of `points` (`moveTo`, `lineTo`; `close` = `closePath`).
#[must_use]
pub fn shape_of(points: &[(f64, f64)], close: bool) -> geom::Shape {
    let mut path = geom::Path2::from_points(points);
    if close {
        path.close_path();
    }
    geom::Shape {
        outline: path,
        holes: Vec::new(),
    }
}

/// Positions of a mesh as `f64` (`BufferAttribute.getX` …).
#[must_use]
pub fn point(positions: &[f32], i: usize) -> Vec3 {
    Vec3::new(
        f64::from(positions[i * 3]),
        f64::from(positions[i * 3 + 1]),
        f64::from(positions[i * 3 + 2]),
    )
}

/// Stores `p` as vertex `i` of a `Float32Array`.
#[allow(clippy::cast_possible_truncation)]
pub fn store(buf: &mut [f32], i: usize, p: Vec3) {
    buf[i * 3] = p.x as f32;
    buf[i * 3 + 1] = p.y as f32;
    buf[i * 3 + 2] = p.z as f32;
}

/// `parent.add(new THREE.Mesh(geo, material))` at `position` with the XYZ
/// `rotation`.
pub fn add_mesh(
    m: &mut UnitModel,
    parent: NodeId,
    geo: Arc<Geometry>,
    mat: MatId,
    pos: [f64; 3],
    rot: [f64; 3],
) -> NodeId {
    let id = m.add_mesh_id(parent, Geo::Buffer(geo), mat);
    let n = m.node(id);
    n.set_pos(pos[0], pos[1], pos[2]);
    n.set_rot(rot[0], rot[1], rot[2]);
    id
}

/// A new `THREE.Group` under `parent` at `position` with the XYZ `rotation`.
pub fn group(m: &mut UnitModel, parent: NodeId, pos: [f64; 3], rot: [f64; 3]) -> NodeId {
    let id = m.add_group(parent);
    let n = m.node(id);
    n.set_pos(pos[0], pos[1], pos[2]);
    n.set_rot(rot[0], rot[1], rot[2]);
    id
}
