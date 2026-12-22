//! Acceleration structure for the terrain pick (R-CLAUDE-R3D-PICK-TEREN-20261222).
//!
//! The web picker (`input/picker.ts:195-249`, pin `07d2fbd72`) raycasts every
//! instance of `terrainPickMeshes` (hex prisms + mountain / hill solids,
//! `render/scene.ts:3682-3695`). On a 168x120 map that is ~20k instances per
//! ray. [`TerrainPickIndex`] keeps the result **identical** to
//! [`super::ray_to_hex`] and only skips instances the ray cannot reach:
//!
//! - every instance gets its world bounding sphere exactly as
//!   `Mesh.raycast` computes it (`geometry.boundingSphere.applyMatrix4`);
//! - the spheres are bucketed into a uniform `x/z` grid (cell = one hex
//!   width); a sphere goes into every cell its `x/z` square overlaps;
//! - a ray walks only the cells its segment inside the `y` band of all
//!   spheres crosses (2D DDA), collects the instances once, sorts them back
//!   into `(mesh, instance)` order and raycasts them with the same
//!   [`super::raycast::raycast_mesh`]; the final stable distance sort and the
//!   `pixelToHex` rules ([`super::pick_from_terrain_hits`]) are shared.
//!
//! A ray hitting a sphere hits it at a point inside the sphere's `x/z` square
//! and inside the `y` band, so the cell of that point is walked: the culled
//! instances are exactly those whose sphere test would fail, and those yield
//! no triangle hit in the brute-force path either. Instances scaled to zero
//! (fog, `ZERO_MATRIX`) have degenerate triangles and are left out.

use super::hex::HexCoord;
use super::raycast::{raycast_mesh, InstancedPickMesh, RawHit};
use super::terrain::TerrainPickScene;
use super::three::{Mat4, Ray, Sphere};
use super::{pick_from_terrain_hits, plane_fallback, HexPick};

/// Grid cell size in world units (`2 · HEX_R`, a bit more than a hex width).
const CELL: f64 = 2.0;

/// One indexed instance.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Entry {
    mesh: u32,
    instance: u32,
}

/// Uniform `x/z` grid over the instance bounding spheres of a
/// [`TerrainPickScene`]. Rebuild it whenever the scene's matrices change
/// (fog, hidden solids); mesh visibility is read at query time.
#[derive(Clone, Debug, PartialEq)]
pub struct TerrainPickIndex {
    min_x: f64,
    min_z: f64,
    cols: usize,
    rows: usize,
    min_y: f64,
    max_y: f64,
    max_x: f64,
    max_z: f64,
    /// CSR: `cells[c]..cells[c + 1]` into `entries`.
    cells: Vec<u32>,
    entries: Vec<Entry>,
    instance_count: usize,
}

fn instance_world(local: &[f32; 16]) -> Mat4 {
    // InstancedMesh.raycast: matrixWorld (identity) * instanceMatrix.
    Mat4::multiply(&Mat4::IDENTITY, &Mat4::from_f32(local))
}

fn world_sphere(mesh: &InstancedPickMesh, local: &[f32; 16]) -> Sphere {
    mesh.geometry
        .bounding_sphere()
        .apply_matrix4(&instance_world(local))
}

impl TerrainPickIndex {
    /// Builds the grid over every instance of `scene.meshes` (visible or not).
    #[must_use]
    pub fn build(scene: &TerrainPickScene) -> Self {
        Self::build_meshes(&scene.meshes)
    }

    /// [`Self::build`] for a bare mesh list.
    #[must_use]
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    pub fn build_meshes(meshes: &[InstancedPickMesh]) -> Self {
        let mut spheres: Vec<(Entry, Sphere)> = Vec::new();
        for (mi, m) in meshes.iter().enumerate() {
            for (ii, local) in m.matrices.iter().enumerate() {
                let s = world_sphere(m, local);
                if s.radius.is_nan()
                    || s.radius <= 0.0
                    || !s.center.x.is_finite()
                    || !s.center.z.is_finite()
                {
                    continue;
                }
                spheres.push((
                    Entry {
                        mesh: mi as u32,
                        instance: ii as u32,
                    },
                    s,
                ));
            }
        }
        let instance_count = spheres.len();
        let (mut min_x, mut min_z, mut min_y) = (f64::INFINITY, f64::INFINITY, f64::INFINITY);
        let (mut max_x, mut max_z, mut max_y) =
            (f64::NEG_INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY);
        for (_, s) in &spheres {
            min_x = min_x.min(s.center.x - s.radius);
            max_x = max_x.max(s.center.x + s.radius);
            min_z = min_z.min(s.center.z - s.radius);
            max_z = max_z.max(s.center.z + s.radius);
            min_y = min_y.min(s.center.y - s.radius);
            max_y = max_y.max(s.center.y + s.radius);
        }
        if spheres.is_empty() {
            return Self {
                min_x: 0.0,
                min_z: 0.0,
                cols: 0,
                rows: 0,
                min_y: 0.0,
                max_y: 0.0,
                max_x: 0.0,
                max_z: 0.0,
                cells: vec![0],
                entries: Vec::new(),
                instance_count: 0,
            };
        }
        // Small pad so a sphere touching the bounds stays inside the grid.
        let pad = 1e-6 * (1.0 + (max_x - min_x).abs() + (max_z - min_z).abs());
        min_x -= pad;
        min_z -= pad;
        max_x += pad;
        max_z += pad;
        min_y -= pad;
        max_y += pad;
        let cols = (((max_x - min_x) / CELL).ceil() as usize).max(1);
        let rows = (((max_z - min_z) / CELL).ceil() as usize).max(1);
        let cell_range = |lo: f64, hi: f64, origin: f64, n: usize| {
            let a = ((lo - origin) / CELL).floor().max(0.0) as usize;
            let b = ((hi - origin) / CELL).floor().max(0.0) as usize;
            (a.min(n - 1), b.min(n - 1))
        };
        let mut counts = vec![0u32; cols * rows + 1];
        let mut ranges = Vec::with_capacity(spheres.len());
        for (_, s) in &spheres {
            let (x0, x1) = cell_range(s.center.x - s.radius, s.center.x + s.radius, min_x, cols);
            let (z0, z1) = cell_range(s.center.z - s.radius, s.center.z + s.radius, min_z, rows);
            for z in z0..=z1 {
                for x in x0..=x1 {
                    counts[z * cols + x + 1] += 1;
                }
            }
            ranges.push((x0, x1, z0, z1));
        }
        for i in 1..counts.len() {
            counts[i] += counts[i - 1];
        }
        let mut fill = counts.clone();
        let mut entries = vec![
            Entry {
                mesh: 0,
                instance: 0
            };
            counts[cols * rows] as usize
        ];
        for ((e, _), (x0, x1, z0, z1)) in spheres.iter().zip(ranges) {
            for z in z0..=z1 {
                for x in x0..=x1 {
                    let c = z * cols + x;
                    entries[fill[c] as usize] = *e;
                    fill[c] += 1;
                }
            }
        }
        Self {
            min_x,
            min_z,
            cols,
            rows,
            min_y,
            max_y,
            max_x,
            max_z,
            cells: counts,
            entries,
            instance_count,
        }
    }

    /// Instances in the index (non-degenerate).
    #[must_use]
    pub const fn instance_count(&self) -> usize {
        self.instance_count
    }

    /// `[t0, t1]` of `ray` inside the box of all spheres (slab test).
    fn clip(&self, ray: &Ray) -> Option<(f64, f64)> {
        let mut t0 = 0.0_f64;
        let mut t1 = f64::INFINITY;
        for (o, d, lo, hi) in [
            (ray.origin.x, ray.direction.x, self.min_x, self.max_x),
            (ray.origin.y, ray.direction.y, self.min_y, self.max_y),
            (ray.origin.z, ray.direction.z, self.min_z, self.max_z),
        ] {
            if d == 0.0 {
                if o < lo || o > hi {
                    return None;
                }
                continue;
            }
            let (a, b) = ((lo - o) / d, (hi - o) / d);
            let (a, b) = if a <= b { (a, b) } else { (b, a) };
            t0 = t0.max(a);
            t1 = t1.min(b);
            if t0 > t1 {
                return None;
            }
        }
        Some((t0, t1))
    }

    /// Candidate instances of `ray`, in `(mesh, instance)` order, deduplicated.
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        clippy::cast_possible_wrap,
        clippy::cast_precision_loss
    )]
    fn candidates(&self, ray: &Ray) -> Vec<Entry> {
        let mut out = Vec::new();
        if self.cols == 0 {
            return out;
        }
        let Some((t0, t1)) = self.clip(ray) else {
            return out;
        };
        let p0 = ray.at(t0);
        let cell_of = |v: f64, origin: f64, n: usize| -> i64 {
            (((v - origin) / CELL).floor() as i64).clamp(0, n as i64 - 1)
        };
        let (mut cx, mut cz) = (
            cell_of(p0.x, self.min_x, self.cols),
            cell_of(p0.z, self.min_z, self.rows),
        );
        let (dx, dz) = (ray.direction.x, ray.direction.z);
        let step_x: i64 = if dx > 0.0 { 1 } else { -1 };
        let step_z: i64 = if dz > 0.0 { 1 } else { -1 };
        let next_boundary = |c: i64, step: i64, origin: f64| -> f64 {
            origin + CELL * (if step > 0 { c + 1 } else { c }) as f64
        };
        let mut t_max_x = if dx == 0.0 {
            f64::INFINITY
        } else {
            (next_boundary(cx, step_x, self.min_x) - ray.origin.x) / dx
        };
        let mut t_max_z = if dz == 0.0 {
            f64::INFINITY
        } else {
            (next_boundary(cz, step_z, self.min_z) - ray.origin.z) / dz
        };
        let t_delta_x = if dx == 0.0 {
            f64::INFINITY
        } else {
            CELL / dx.abs()
        };
        let t_delta_z = if dz == 0.0 {
            f64::INFINITY
        } else {
            CELL / dz.abs()
        };
        loop {
            let c = cz as usize * self.cols + cx as usize;
            let (a, b) = (self.cells[c] as usize, self.cells[c + 1] as usize);
            out.extend_from_slice(&self.entries[a..b]);
            // Next cell along the segment, until it leaves [t0, t1] or the grid.
            if t_max_x < t_max_z {
                if t_max_x > t1 {
                    break;
                }
                cx += step_x;
                t_max_x += t_delta_x;
            } else {
                if t_max_z > t1 {
                    break;
                }
                cz += step_z;
                t_max_z += t_delta_z;
            }
            if cx < 0 || cz < 0 || cx >= self.cols as i64 || cz >= self.rows as i64 {
                break;
            }
        }
        out.sort_unstable_by_key(|e| (e.mesh, e.instance));
        out.dedup();
        out
    }

    /// Raw hits of `ray` on the **visible** meshes, sorted by distance
    /// (stable), `RawHit::object` = index into `meshes`. Equal to
    /// `intersect_objects` over the visible meshes with the object index
    /// mapped back.
    #[must_use]
    pub fn intersect(&self, ray: &Ray, meshes: &[InstancedPickMesh]) -> Vec<RawHit> {
        let mut hits = Vec::new();
        for e in self.candidates(ray) {
            let Some(m) = meshes.get(e.mesh as usize) else {
                continue;
            };
            if !m.visible {
                continue;
            }
            let Some(local) = m.matrices.get(e.instance as usize) else {
                continue;
            };
            raycast_mesh(
                ray,
                &instance_world(local),
                &m.geometry,
                m.side,
                e.mesh as usize,
                Some(e.instance as usize),
                &mut hits,
            );
        }
        hits.sort_by(|a, b| {
            a.distance
                .partial_cmp(&b.distance)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        hits
    }

    /// Number of instances the grid hands to the exact raycast for `ray`
    /// (diagnostics: the brute-force path tests every instance).
    #[must_use]
    pub fn candidate_count(&self, ray: &Ray) -> usize {
        self.candidates(ray).len()
    }
}

/// [`super::ray_to_hex`] through a [`TerrainPickIndex`] built from `scene`:
/// same hit list, same `pixelToHex` rules, same plane fallback with
/// `scene.top_y_at`.
#[must_use]
pub fn ray_to_hex_indexed(
    ray: &Ray,
    scene: &TerrainPickScene,
    index: &TerrainPickIndex,
) -> Option<HexPick> {
    if !scene.meshes.is_empty() {
        let hits = index.intersect(ray, &scene.meshes);
        if let Some(p) = pick_from_terrain_hits(&hits, &scene.meshes) {
            return Some(p);
        }
    }
    plane_fallback(ray, &|h: HexCoord| scene.top_y_at(h))
}
