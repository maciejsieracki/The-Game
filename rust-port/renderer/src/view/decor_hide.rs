//! `decorHiddenHexKeys` of the web (`render/scene.ts:3145`, `hideDecorAtHex`
//! `:3172-3215`) from the snapshot: the ONE place that decides on which hexes
//! the solids, coast instances and forest are hidden
//! (R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223, pin `07d2fbd72`).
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
//! | `:16801`, `:17014`, `:42967` | the forest was just cut (event) | not derivable, see below |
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
//! State, not events: the web set only grows until the scene is rebuilt, this
//! one is recomputed from every frame, i.e. it equals the web set right after
//! a save load. Differences while a web session goes on: a hill whose forest
//! was cut (the three event rows) and a hex whose improvement was removed stay
//! bare in the web until the reload. The forest itself is gone either way
//! (`nakladka = Brak`).

use std::collections::HashSet;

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

/// Hexes whose solids / decor the pin hides with `hideDecorAtHex`: the
/// `centres` (every city and placed wonder, ruins included, `main.ts:16211`,
/// `:4312`) and every hex whose improvements hide the decor
/// ([`improvement_hides_decor`]). As in the pin, the improvements count only
/// where `syncLivestockAndPlacedMeshes` spawns a mesh (`main.ts:16242-16244`:
/// placed layers or a livestock deposit).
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
