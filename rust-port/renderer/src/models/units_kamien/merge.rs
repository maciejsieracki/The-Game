//! `mergeUnitStaticParts(root, owned)` of `unitStaticMerge.ts` as the G2 and
//! G3 Stone builders call it (`finishUnit`, `G3Model.finish`): the static
//! parts of one material and drawing state become one mesh in the root frame,
//! the parts ordered by diameter (largest first) with their index ranges
//! kept for `SmallPartLod`.

use std::sync::Arc;

use super::three::{point, store};
use crate::geom::{Mat3, Mesh, Vec3};
use crate::models::unit_core::model::{MatId, NodeId, UnitModel};
use crate::pick::three::Mat4 as InvMat4;
use crate::scene::{Geo, Geometry, MergedLod, Node, NodeKind, ROOT};

/// One part of a merge bucket.
struct Part {
    node: NodeId,
    geo: Arc<Geometry>,
    /// `inverse(root.matrixWorld) * mesh.matrixWorld`.
    rel: crate::geom::Mat4,
    diam: f64,
    order: usize,
}

/// Bucket key: `material.id`, `renderOrder`, shadow flags and the attribute
/// signature (`color` and index presence).
type Key = (MatId, i32, bool, bool, bool, bool);

/// `geometry.computeBoundingSphere().radius`.
fn sphere_radius(positions: &[f32]) -> f64 {
    let n = positions.len() / 3;
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    for i in 0..n {
        let p = point(positions, i);
        for (k, c) in [p.x, p.y, p.z].into_iter().enumerate() {
            lo[k] = lo[k].min(c);
            hi[k] = hi[k].max(c);
        }
    }
    let centre = Vec3::new(
        (lo[0] + hi[0]) * 0.5,
        (lo[1] + hi[1]) * 0.5,
        (lo[2] + hi[2]) * 0.5,
    );
    let mut max = 0.0f64;
    for i in 0..n {
        max = max.max(centre.distance_to_squared(point(positions, i)));
    }
    max.sqrt()
}

/// The parts of `list` (sorted) as one geometry (`mergeTransformed`).
fn transformed(list: &[Part]) -> Geometry {
    let verts: usize = list.iter().map(|p| p.geo.mesh.vertex_count()).sum();
    let with_colors = list[0].geo.colors.is_some();
    let indexed = list[0].geo.mesh.indices.is_some();
    let mut positions = vec![0.0f32; verts * 3];
    let mut normals = vec![0.0f32; verts * 3];
    let mut colors = Vec::with_capacity(if with_colors { verts * 3 } else { 0 });
    let mut indices = Vec::new();
    let mut base = 0usize;
    for part in list {
        let g = &part.geo.mesh;
        let n = g.vertex_count();
        let nm = Mat3::normal_matrix(&part.rel);
        for i in 0..n {
            let p = point(&g.positions, i).apply_mat4(&part.rel);
            store(&mut positions, base + i, p);
            let q = point(&g.normals, i).apply_mat3(&nm).normalize();
            store(&mut normals, base + i, q);
        }
        if let Some(c) = &part.geo.colors {
            colors.extend_from_slice(c);
        }
        if let Some(idx) = &g.indices {
            #[allow(clippy::cast_possible_truncation)] // unit models are small
            indices.extend(idx.iter().map(|&i| i + base as u32));
        }
        base += n;
    }
    let mut diam = Vec::with_capacity(list.len());
    let mut ends = Vec::with_capacity(list.len());
    let mut acc = 0usize;
    for part in list {
        let g = &part.geo.mesh;
        acc += g.indices.as_ref().map_or(g.vertex_count(), Vec::len);
        #[allow(clippy::cast_possible_truncation)]
        ends.push(acc as u32);
        diam.push(part.diam);
    }
    Geometry {
        mesh: Mesh {
            positions,
            normals,
            uvs: Vec::new(),
            indices: indexed.then_some(indices),
            groups: Vec::new(),
        },
        colors: with_colors.then_some(colors),
        figure_lod: None,
        merged_lod: Some(MergedLod { diam, ends }),
    }
}

struct Visit<'a> {
    m: &'a UnitModel,
    world: &'a [crate::geom::Mat4],
    inverse: crate::geom::Mat4,
    buckets: Vec<(Key, Vec<Part>)>,
    order: usize,
}

impl Visit<'_> {
    fn visit(&mut self, id: NodeId, chain: f64, blocked: bool) {
        let n: &Node = &self.m.nodes[id];
        let is_root = id == ROOT;
        let flagged = !is_root && (n.name == "unitStatPlate" || !n.user_data.is_empty());
        let hidden = !is_root && !n.visible;
        let s = n.scale;
        let scale = if is_root {
            1.0
        } else {
            chain * s.x.abs().max(s.y.abs()).max(s.z.abs())
        };
        let blocked = blocked || flagged || hidden;
        if n.is_mesh() && !blocked && !is_root {
            self.try_add(id, scale);
        }
        for &c in &n.children {
            self.visit(c, scale, blocked);
        }
    }

    fn try_add(&mut self, id: NodeId, chain: f64) {
        let n = &self.m.nodes[id];
        let Some(md) = n.mesh() else {
            return;
        };
        if !n.children.is_empty() || md.material_array {
            return;
        }
        let mat = md.material();
        if self.m.materials[mat].transparent {
            return;
        }
        let Some(geo) = md.geo.buffer() else {
            return;
        };
        if geo.figure_lod.is_some() || geo.merged_lod.is_some() {
            return;
        }
        let rel = self.inverse.mul(&self.world[id]);
        if determinant3(&rel) <= 0.0 {
            return;
        }
        let diam = sphere_radius(&geo.mesh.positions) * 2.0 * chain;
        let key: Key = (
            mat,
            n.render_order,
            n.cast_shadow,
            n.receive_shadow,
            geo.colors.is_some(),
            geo.mesh.indices.is_some(),
        );
        let part = Part {
            node: id,
            geo: Arc::clone(geo),
            rel,
            diam,
            order: self.order,
        };
        self.order += 1;
        match self.buckets.iter_mut().find(|(k, _)| *k == key) {
            Some((_, b)) => b.push(part),
            None => self.buckets.push((key, vec![part])),
        }
    }
}

/// Sign of `matrix.determinant()` of an affine matrix.
fn determinant3(m: &crate::geom::Mat4) -> f64 {
    let e = &m.e;
    e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2])
        + e[8] * (e[1] * e[6] - e[5] * e[2])
}

/// A copy of the attached tree (detached nodes dropped, `userData` kept).
fn compact(m: &UnitModel) -> UnitModel {
    let mut out = UnitModel::new();
    out.materials = m.materials.clone();
    out.nodes[ROOT] = m.nodes[ROOT].clone();
    out.nodes[ROOT].children = Vec::new();
    let mut stack: Vec<(NodeId, NodeId)> = m.nodes[ROOT]
        .children
        .iter()
        .rev()
        .map(|&c| (c, ROOT))
        .collect();
    while let Some((id, parent)) = stack.pop() {
        let mut node = m.nodes[id].clone();
        node.parent = None;
        node.children = Vec::new();
        let new = out.push(Some(parent), NodeKind::Group);
        node.parent = Some(parent);
        out.nodes[new] = node;
        stack.extend(m.nodes[id].children.iter().rev().map(|&c| (c, new)));
    }
    out
}

/// Removes empty groups under `id` (`prune`).
fn prune(m: &mut UnitModel, id: NodeId) {
    for c in m.nodes[id].children.clone() {
        prune(m, c);
        let n = &m.nodes[c];
        let group = matches!(n.kind, NodeKind::Group | NodeKind::Object3D);
        if n.children.is_empty() && group && n.user_data.is_empty() {
            m.nodes[id].children.retain(|&x| x != c);
        }
    }
}

/// `mergeUnitStaticParts(root, [])`: merges `m` in place.
pub fn merge_unit_static_parts(m: &mut UnitModel) {
    let world = m.world_matrices(None);
    let inverse = InvMat4 { e: world[ROOT].e }.invert();
    let inverse = crate::geom::Mat4 { e: inverse.e };
    let mut visit = Visit {
        m,
        world: &world,
        inverse,
        buckets: Vec::new(),
        order: 0,
    };
    visit.visit(ROOT, 1.0, false);
    let buckets = visit.buckets;
    let mut merged = false;
    for ((mat, render_order, cast, receive, _, _), mut list) in buckets {
        if list.len() < 2 {
            continue;
        }
        // Largest first; ties keep the tree order.
        list.sort_by(|a, b| b.diam.total_cmp(&a.diam).then(a.order.cmp(&b.order)));
        let geo = transformed(&list);
        for part in &list {
            if let Some(p) = m.nodes[part.node].parent {
                m.nodes[p].children.retain(|&x| x != part.node);
            }
            m.nodes[part.node].parent = None;
        }
        let id = m.add_mesh_id(ROOT, Geo::Buffer(Arc::new(geo)), mat);
        let n = m.node(id);
        n.render_order = render_order;
        n.shadows(cast, receive);
        merged = true;
    }
    if merged {
        prune(m, ROOT);
        *m = compact(m);
    }
}
