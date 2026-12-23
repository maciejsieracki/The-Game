//! Incremental driver of [`MapObjectsLayer`] for the map window
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223).
//!
//! The pin rebuilds an improvement mesh, a deposit overlay or a village only
//! on an event of its hex (`spawnImprovementMesh`, `syncResourceOverlayAtHex`,
//! `syncVillageMeshes`, `main.ts:17043`, `:3199`, `:3360`); `refreshFog`
//! (`:13475-13519`) only recolours / hides the groups that exist. The window
//! gets whole frames instead of events (also one per hover hex), so
//! [`MapObjectsSync`] compares each frame with the previous one and touches
//! only the hexes whose values changed:
//! - the inputs of the hex or its [`ExternalInputs`] flags changed → its
//!   groups are built again;
//! - only its fog state changed → [`apply_hex_fog`] on the kept groups;
//! - nothing changed → nothing is done and [`MapObjectsSync::revision`]
//!   keeps its value (key of the GPU batch cache).
//!
//! **Hidden hexes are not built.** The pin keeps a group with `visible =
//! false` on a hex neither visible nor explored; it draws nothing and casts
//! no shadow. Here that group is built when the hex is first uncovered. The
//! drawn groups are those of [`MapObjectsLayer::sync_snapshot`] (test
//! `tests/view_frame_objects.rs`).
//!
//! Every list of the layer is in `map.hexes` order, so the result depends
//! only on the last frame, not on the history.

use std::collections::HashMap;

use super::{
    apply_hex_fog, build_improvement_group, build_resource_overlay, build_village_group,
    wants_improvement_mesh, ExternalInputs, HexGroup, HexObjectsInput, MapObjectsInput,
    MapObjectsLayer,
};
use crate::models::improvements::Nakladka;
use crate::models::misc::HexKey;
use crate::view::FogSets;

/// What of [`ExternalInputs`] one hex reads.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct HexRules {
    show_deposits: bool,
    lama_visible: bool,
    zloze_hidden: bool,
    deposit_suppressed: bool,
    preserves_relief: bool,
}

impl HexRules {
    fn of(ext: &ExternalInputs, key: HexKey) -> Self {
        Self {
            show_deposits: ext.show_resource_deposit_overlay,
            lama_visible: ext.lama_deposit_visible,
            zloze_hidden: ext.zloze_hidden.contains(&key),
            deposit_suppressed: ext.deposit_overlay_suppressed.contains(&key),
            preserves_relief: ext.preserves_hill_relief.contains(&key),
        }
    }
}

/// The values the groups of one uncovered hex were built from.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Built {
    hex: HexObjectsInput,
    rules: HexRules,
    visible: bool,
}

/// `true` for a hex that can carry an object (cheap pre-filter; the builders
/// keep every gate of the pin).
fn may_have_objects(h: &HexObjectsInput) -> bool {
    h.village_present
        || wants_improvement_mesh(h)
        || h.zloze.is_some()
        || !matches!(h.nakladka, Nakladka::Brak | Nakladka::Las)
}

/// [`MapObjectsLayer`] kept between frames.
#[derive(Debug, Clone, Default)]
pub struct MapObjectsSync {
    layer: MapObjectsLayer,
    built: HashMap<HexKey, Built>,
    seed: Option<i32>,
    revision: u64,
    hex_builds: u64,
}

fn by_hex(list: &mut Vec<HexGroup>) -> HashMap<HexKey, HexGroup> {
    std::mem::take(list)
        .into_iter()
        .map(|g| (g.hex, g))
        .collect()
}

impl MapObjectsSync {
    /// The groups of the last frame.
    #[must_use]
    pub const fn layer(&self) -> &MapObjectsLayer {
        &self.layer
    }

    /// Grows by one with every [`Self::sync`] that changed a group.
    #[must_use]
    pub const fn revision(&self) -> u64 {
        self.revision
    }

    /// Hexes whose groups were built so far (diagnostics / tests).
    #[must_use]
    pub const fn hex_builds(&self) -> u64 {
        self.hex_builds
    }

    /// Brings the layer to `map` under `ext` and `fog`. Returns `true` when
    /// anything changed (the revision then grew by one).
    pub fn sync(&mut self, map: &MapObjectsInput, ext: &ExternalInputs, fog: &FogSets) -> bool {
        if self.seed != Some(map.seed) {
            // Another map: relief and terraces depend on the seed.
            self.built.clear();
            self.seed = Some(map.seed);
        }
        let mut wanted: Vec<(&HexObjectsInput, HexRules, bool)> = Vec::new();
        for h in map.hexes.iter().filter(|h| may_have_objects(h)) {
            let key = h.key();
            let visible = fog.visible_hex_keys.contains(&key);
            if visible || fog.explored_hex_keys.contains(&key) {
                wanted.push((h, HexRules::of(ext, key), visible));
            }
        }
        let same = wanted.len() == self.built.len()
            && wanted.iter().all(|(h, rules, visible)| {
                self.built
                    .get(&h.key())
                    .is_some_and(|b| b.hex == **h && b.rules == *rules && b.visible == *visible)
            });
        if same {
            return false;
        }
        let mut improvements = by_hex(&mut self.layer.improvement_meshes);
        let mut deposits = by_hex(&mut self.layer.resource_overlays);
        let mut villages = by_hex(&mut self.layer.village_meshes);
        let mut old = std::mem::take(&mut self.built);
        for (h, rules, visible) in wanted {
            let key = h.key();
            let groups = match old.remove(&key) {
                Some(b) if b.hex == *h && b.rules == rules => {
                    let mut kept = [
                        improvements.remove(&key),
                        deposits.remove(&key),
                        villages.remove(&key),
                    ];
                    if b.visible != visible {
                        for g in kept.iter_mut().flatten() {
                            apply_hex_fog(&mut g.group, key, fog);
                        }
                    }
                    kept
                }
                _ => {
                    self.hex_builds += 1;
                    // The gates of `syncLivestockAndPlacedMeshes`
                    // (`main.ts:16241-16246`) and `syncVillageMeshes`
                    // (`:3365-3368`); the overlay gates are in the builder.
                    [
                        wants_improvement_mesh(h)
                            .then(|| build_improvement_group(h, map.seed, ext))
                            .flatten(),
                        build_resource_overlay(h, map.seed, ext),
                        h.village_present.then(|| build_village_group(h)),
                    ]
                    .map(|g| {
                        g.map(|mut group| {
                            apply_hex_fog(&mut group, key, fog);
                            HexGroup { hex: key, group }
                        })
                    })
                }
            };
            let [improvement, deposit, village] = groups;
            self.layer.improvement_meshes.extend(improvement);
            self.layer.resource_overlays.extend(deposit);
            self.layer.village_meshes.extend(village);
            self.built.insert(
                key,
                Built {
                    hex: h.clone(),
                    rules,
                    visible,
                },
            );
        }
        self.layer.shadow_map_needs_update = true;
        self.revision += 1;
        true
    }
}
