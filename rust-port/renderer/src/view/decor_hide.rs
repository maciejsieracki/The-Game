//! `decorHiddenHexKeys` of the web (`render/scene.ts:3145`, `hideDecorAtHex`
//! `:3172-3215`) from the snapshot: the ONE place that decides on which hexes
//! the solids, coast instances, forest, dunes and oases are hidden
//! (R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223,
//! R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223, pin `07d2fbd72`).
//!
//! Two steps, each written once:
//! - [`solid_hidden_hexes`]: the condition of ONE frame (table below);
//! - [`DecorHiddenHexes`]: the lasting set of one scene. Like the web set it
//!   only grows, and starts empty with a new scene. Every renderer (terrain
//!   solids and coast, forest, desert, pick) gets this set, never the frame
//!   one.
//!
//! Every `hideDecorAtHex` call of `gra/src/main.ts`:
//!
//! | line | condition | here |
//! |---|---|---|
//! | `:4312` | every placed wonder, ruins included | `centres` |
//! | `:5264` | `completeWonderOnHex`: the wonder is COMPLETED (it was pushed to `placedWorldWonders` at `:5255`) | `centres` |
//! | `:16158`, `:16201`, `:16211` | city founded / forest under a city / every city | `centres` |
//! | `:16884` | improvement layers contain `tarasy` | [`improvement_hides_decor`] |
//! | `:16891` | forest hex with `farma` or `bydlo` | [`improvement_hides_decor`] |
//! | `:16944` | hill / mountain, relief not preserved, forest not kept | [`improvement_hides_decor`] |
//! | `:16801`, `:17014`, `:42967` | the forest was just cut (event) | [`DecorHiddenHexes::advance`]: the hex lost `Nakladka.Las` |
//!
//! A wonder build site (`wonderBuildSites`, pushed at `:5358`) has NO
//! `hideDecorAtHex` in the pin: the decor stays until the wonder is completed.
//!
//! The inputs (`terenBazowy`, `nakladka`, `ulepszenia`, `ulepszenie`) are
//! already in the frame DTO, so the wire format does not change.
//!
//! Not inputs of the set: `HexDynDto.covering_improvement`
//! (`hexHasCoveringTerrainImprovement`, `game/terrain-improvements.ts:388`, a
//! different condition) and `ExternalInputs` (`MapScene::set_map_object_rules`:
//! deposit overlays and the seating of the improvement models). The relief
//! predicate is evaluated here from the layers, so the set is complete after
//! `MapScene::apply` and a change of the rules cannot make it stale.
//!
//! Removing the cause brings nothing back: the web has no call that takes a
//! key out of `decorHiddenHexKeys` (an improvement undone at `:16573` ends in
//! the early return of `spawnImprovementMesh`, `:17067-17071`). Only `buildScene` (new game, save load) starts from an
//! empty set and hides again by the state (`:46138-46141`).
//!
//! Not visible between two frames, so not hidden here: a cause that came and
//! went between them (an improvement placed and undone before the next
//! frame), and a clearing that ends on a hex already without `Nakladka.Las`
//! (`finalizeHexClearing` hides it all the same, `:17014`).

use std::collections::HashSet;
use std::ops::Deref;

use civ_view_model as vm;

use super::convert::{pick_hex, terrain};
use super::ViewAdapterError;
use crate::improvements::sync::{merged_improvement_layers, nakladka, HexObjectsInput};
use crate::models::improvements::Nakladka;
use crate::pick::hex::HexCoord;
use crate::pick::terrain::Terrain;

/// `PRESERVES_HILL_RELIEF_EXPLICIT_KEYS`
/// (`game/relief-preserving-improvements.ts:27`).
const PRESERVES_HILL_RELIEF_KEYS: [&str; 6] = [
    "bydlo",
    "owce",
    "lama",
    "kamieniolom",
    "tartak",
    "oboz_lowiecki",
];

/// `ULEPSZENIA_ZYWNOSCIOWE` (`game/auto-improvements.ts:143`) without the
/// keys `isImprovementBlockedOnForest` refuses on a forest
/// (`map/improvement-build.ts:459-489`: `irygacja`, `tarasy`, `farma`,
/// `bydlo`, `owce`).
const FOOD_KEPT_ON_FOREST_KEYS: [&str; 3] = ["lama", "lodzie_rybackie", "oboz_lowiecki"];

/// `preservesHillReliefKey(key)` (`game/relief-preserving-improvements.ts`).
fn preserves_hill_relief_key(key: &str) -> bool {
    PRESERVES_HILL_RELIEF_KEYS.contains(&key) || key == "kopalnia" || key.starts_with("kopalnia_")
}

/// Whether `syncImprovementDecorForHex(hexKey, layers)` (`main.ts:16877-16946`)
/// calls `hideDecorAtHex`, for the merged layers of the hex
/// (`mergedImprovementLayers`, `:3126-3137`).
#[must_use]
pub fn improvement_hides_decor<S: AsRef<str>>(
    terrain: Terrain,
    nakladka: Nakladka,
    layers: &[S],
) -> bool {
    let has = |key: &str| layers.iter().any(|k| k.as_ref() == key);
    if layers.is_empty() {
        return false;
    }
    if has("tarasy") {
        return true;
    }
    let las = nakladka == Nakladka::Las;
    if las && (has("farma") || has("bydlo")) {
        return true;
    }
    if !matches!(terrain, Terrain::Wzgorza | Terrain::Gory) {
        return false;
    }
    let relief_kept = layers.iter().all(|k| preserves_hill_relief_key(k.as_ref()));
    let forest_kept = las
        && layers
            .iter()
            .all(|k| FOOD_KEPT_ON_FOREST_KEYS.contains(&k.as_ref()));
    !relief_kept && !forest_kept
}

/// Hexes on which the state of ONE frame calls `hideDecorAtHex`: the
/// `centres` (every city and placed wonder, ruins included, `main.ts:16211`,
/// `:4312`) and every hex whose improvements hide the decor
/// ([`improvement_hides_decor`]). As in the pin, the improvements count only
/// where `syncLivestockAndPlacedMeshes` spawns a mesh (`main.ts:16242-16244`:
/// placed layers or a livestock deposit). A running scene keeps the hexes of
/// the earlier frames too: [`DecorHiddenHexes`].
///
/// # Errors
///
/// [`ViewAdapterError::LengthMismatch`] when `hex_state` is not parallel to
/// `map.hexes`.
pub fn solid_hidden_hexes(
    map: &vm::MapViewDto,
    hex_state: &[vm::HexDynDto],
    centres: impl IntoIterator<Item = HexCoord>,
) -> Result<HashSet<HexCoord>, ViewAdapterError> {
    if hex_state.len() != map.hexes.len() {
        return Err(ViewAdapterError::LengthMismatch {
            field: "hexState",
            expected: map.hexes.len(),
            actual: hex_state.len(),
        });
    }
    let mut out: HashSet<HexCoord> = centres.into_iter().collect();
    for (h, d) in map.hexes.iter().zip(hex_state) {
        // A livestock deposit alone never hides (`bydlo` / `owce` preserve
        // the relief and the overlay is the deposit, not a forest), so only
        // hexes with placed layers need the predicate.
        if d.ulepszenia.as_ref().is_none_or(Vec::is_empty) {
            continue;
        }
        let hex = HexObjectsInput {
            coord: pick_hex(h.coord),
            terrain: terrain(h.teren_bazowy),
            nakladka: nakladka(d.nakladka),
            ulepszenia: d.ulepszenia.clone(),
            ulepszenie: d.ulepszenie,
            improvement_key: None,
            zloze: None,
            village_present: false,
            road_mask: 0,
        };
        let layers = merged_improvement_layers(&hex);
        if improvement_hides_decor(hex.terrain, hex.nakladka, &layers) {
            out.insert(hex.coord);
        }
    }
    Ok(out)
}

/// `decorHiddenHexKeys` of one scene (`render/scene.ts:3145`): created empty
/// with the scene, fed with every frame, never shrinks. Read it as a
/// [`HashSet`].
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct DecorHiddenHexes {
    hexes: HashSet<HexCoord>,
    /// Hexes with `Nakladka.Las` in the last frame, `map.hexes` order.
    las: Vec<HexCoord>,
}

impl DecorHiddenHexes {
    /// Adds the hides of the next frame: `frame_hidden`
    /// ([`solid_hidden_hexes`]) and every hex that had `Nakladka.Las` in the
    /// previous frame and has it no more. Each place of the pin that clears
    /// the forest of a running game calls `hideDecorAtHex` (`main.ts:16800`,
    /// `:17011`, `:42965`; under a city `:16157`, `:16196`). `las` = the
    /// forest hexes of the frame in `map.hexes` order. Returns whether the
    /// set grew.
    pub fn advance<L>(&mut self, frame_hidden: &HashSet<HexCoord>, las: L) -> bool
    where
        L: Iterator<Item = HexCoord> + Clone,
    {
        let before = self.hexes.len();
        if !las.clone().eq(self.las.iter().copied()) {
            let now: HashSet<HexCoord> = las.clone().collect();
            self.hexes
                .extend(self.las.iter().filter(|h| !now.contains(h)));
            self.las.clear();
            self.las.extend(las);
        }
        self.hexes.extend(frame_hidden);
        self.hexes.len() != before
    }
}

impl Deref for DecorHiddenHexes {
    type Target = HashSet<HexCoord>;

    fn deref(&self) -> &Self::Target {
        &self.hexes
    }
}

impl PartialEq<HashSet<HexCoord>> for DecorHiddenHexes {
    fn eq(&self, other: &HashSet<HexCoord>) -> bool {
        self.hexes == *other
    }
}
