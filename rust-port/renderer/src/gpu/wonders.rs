//! World wonders on the map (R-CLAUDE-R3D-CUDA-A).
//!
//! Nothing is modelled or placed here: the CPU module
//! [`crate::models::wonders`] already ports the web 1:1 —
//! `buildWonderModel` (`gra/src/render/wonderModels.ts`) and
//! `WonderRenderer` (`gra/src/render/wonderRenderer.ts`, pin `07d2fbd72`):
//! hex centre `axialToWorld`, `y = terrainTopY + WONDER_LIFT` (`:84-86`),
//! `group.scale.setScalar(WONDER_SCALE)` (`:102`), model reuse by
//! `visualKey`, owner banner colour, `visible` from `isVisible` /
//! `applyFogVisibility` (`:114-123`). The web adds each wonder group to the
//! scene as ordinary meshes (`scene.add(group)`, `:107`), so
//! [`wonder_batches`] exports each group with [`scene_batches`] (one
//! single-instance batch per mesh) in scene order; hidden groups produce
//! none. Shadows and scene fog apply as for every other opaque lit batch
//! ([`super::render_batches_with`]).
//!
//! City buildings: the web pin draws no per-building model on the map —
//! a city is one settlement model (`cities.ts` `CityRenderer`, already
//! drawn by [`super::city_batches`]); building data in `cities.ts` only
//! feeds the city badge / panel. Districts do not exist in the pin.

use super::draw::MeshBatch;
use super::objects::{scene_batches, tag_node_shadow};
use crate::models::wonders::{RenderedWonder, WonderRenderer};
use crate::scene::{Scene, ROOT};

/// The wonder model with the group transform of the web applied to its root
/// (`group.position.set(x, yBase, z)`, `group.scale.setScalar(WONDER_SCALE)`;
/// the root rotation set by the builder is kept).
#[must_use]
pub fn placed_wonder_scene(w: &RenderedWonder) -> Scene {
    let mut scene = w.model.clone();
    scene.nodes[ROOT].position = w.position;
    scene.nodes[ROOT].scale = w.scale;
    scene
}

/// Draw batches of every wonder of `wonders` in scene order, labelled
/// `"wonder:<wonderId>@<q>,<r>#<node>~<shadow tag>"` (web `castShadow` /
/// `receiveShadow` of the source mesh, `wonderModels.ts:38-59`, `:278`).
/// Hidden wonders produce none.
#[must_use]
pub fn wonder_batches(wonders: &WonderRenderer) -> Vec<MeshBatch> {
    wonders
        .wonders()
        .iter()
        .filter(|w| w.visible())
        .flat_map(|w| {
            let scene = placed_wonder_scene(w);
            let mut batches = scene_batches(&scene, &format!("wonder:{}", w.key));
            for b in &mut batches {
                tag_node_shadow(b, &scene);
            }
            batches
        })
        .collect()
}
