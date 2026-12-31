//! R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66): data of the hex tooltip (web `buildHexContextTooltipHtml`,
//! `ui/hexContextTooltip.ts` @ pin `07d2fbd72`, fed by `buildHexContextPanelMessage`, `gra/src/main.ts:6788`).
//!
//! Fog rule (decided by the web pin, round 2): the web tooltip has NO visibility rule. `buildHexContextPanelMessage`
//! (`main.ts:6788-6820`) reads `map.hexes[keyOf(q, r)]` and passes it on; the callers `main.ts:7016`, `main.ts:7035`
//! and the dblclick path `main.ts:32727-32731` (`pickHexAt` -> `showHexContextPanel`) do not filter either, and
//! `hexContextTooltip.ts` has no fog, explored or visible check. So this DTO does not read the fog session: a
//! visible, explored-only and unexplored hex get the same data. A hex off the map has no entry in `map.hexes`
//! (web `if (!hex) return null`), so it is rejected here.
//!
//! Texts: the DTO carries i18n keys (`hctp-*`, `locales/pl/ui-cards.ftl`) and stable resource / improvement keys,
//! never Polish display text. Yield formulas are the engine's (`hex_tile_yield`, `tile_yield_full`, the improvement
//! helpers); the breakdown is built here from a `BuildHex` that carries the river, which `tile_yield_view` lacks.
//! The era comes from [`crate::domain::tile_yield_view`].
//!
//! Fields the engine cannot give yet are listed in [`HexTooltipDto::gaps`], never zeroed (see that field).

use std::sync::OnceLock;

use serde::{Deserialize, Serialize};

use civ_view_model as vm;

use crate::data::terrain_map::{parse_terrain_yields, TerrainYieldsFile};
use crate::domain::economy_yield::{tile_yield_full, WorkedTileImpInput};
use crate::domain::improvement_build::BuildHex;
use crate::domain::improvements::{
    improvement_bonus_for_key_era, improvement_keys_for_hex,
    territory_resource_yield_for_improvement, HexLike, TileYield,
};
use crate::domain::playable::PlayableState;
use crate::domain::playable_movement::klucz_of;
use crate::domain::render_frame::build_terrain;
use crate::domain::resource_access::active_access::{
    hex_hidden_deposit_hint, label_for_hex, zloze_trim_lower,
};
use crate::domain::start_position::Overlay;
use crate::domain::tile_yield_view::{tile_yield_view, TileYieldError};
use crate::domain::turn_economy_territory::{hex_tile_yield, terrain_web_key};
use crate::domain::types::PositionDto;

/// Deposit line of the tooltip (web `collectResourceLabels`, `hexContextTooltip.ts:331-357`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexTooltipDepositDto {
    /// Stable resource key of the deposit (`zloze` value or the overlay key `glina` / `ruda` / `kon`).
    pub resource_key: String,
    /// `true`: the deposit type is shown (web `hexDepositDisplayLabel`). `false`: the era hides the type (web
    /// `hexHiddenDepositHint`); the frontend shows the hidden-deposit line for `resourceKey`.
    pub visible: bool,
}

/// City on the hex (web `cityOn`, `main.ts:6791-6812`). The owner label and the city-state flag are not here
/// (see [`HexTooltipDto::gaps`]).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexTooltipCityDto {
    /// City id.
    pub city_id: u64,
    /// Owner (seat) id of the city.
    pub owner_id: u64,
    /// City name as the state stores it (data, not UI text).
    pub name: String,
    /// City population (web `cityPopulation`).
    pub population: u32,
}

/// Answer of `GetHexTooltip` (web `buildHexContextTooltipHtml` input, `hexContextTooltip.ts:492`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexTooltipDto {
    /// The hex `(q, r)` (web `hexDetailHex`, heading `hctp-heks-q-r`).
    pub hex: vm::HexCoord,
    /// i18n key of the terrain name (web `TEREN_LABEL`, `hexContextTooltip.ts:541`), e.g. `hctp-laka`.
    pub terrain_label_key: String,
    /// The hex has the forest overlay (web `hex.nakladka === Las`, `hexContextTooltip.ts:363`).
    pub forest: bool,
    /// The hex has a river (web `hex.rzeka?.obecna`, `hexContextTooltip.ts:364`).
    pub river: bool,
    /// The deposit line; `None` = no deposit on the hex (web's "no deposit" label, `hexContextTooltip.ts:560`).
    pub deposit: Option<HexTooltipDepositDto>,
    /// Keys of the improvements on the hex (web `builtImprovementKeys`, `hexContextTooltip.ts:248-250`, which
    /// returns `improvementKeysForHex(hex)` in full).
    pub built_improvement_keys: Vec<String>,
    /// The yields of the hex with the breakdown (web tile panel, `hexContextTooltip.ts` `fullTileYield` /
    /// `yieldParts`). Built from this module's own `BuildHex`, which carries the river (`river_present`) and the
    /// deposit (`zloze`), so a river hex gets the river row and its total (web `maRzeke`). A deposit changes nothing
    /// here: the web yield functions ignore `zloze` (`oreYieldFromImprovements`, `territoryResourceYieldForImprovement`).
    /// For a hex without a river, `total` and `production` are the same as in `GetTileYield` (primary seat). The forest and
    /// river rows of `parts` are the web tooltip constants and differ from the `GetTileYield` rows.
    pub tile_yield: vm::HexYieldDto,
    /// The city on the hex; `None` = no city.
    pub city: Option<HexTooltipCityDto>,
    /// Lines of the web tooltip the engine cannot answer yet, by name. They are omitted, not zeroed, and each is
    /// reported in the round report. Names: `improvementUnlocks` (web `labelsForImprovementUnlock` gives display text
    /// only), `possibleImprovements` (web `listTerrainPossibleImprovements`, no single engine function),
    /// `workedMagazyn` (web `hexWorkedForMagazyn`, the "przy 👤" rows), `lamaDeposit` (web `isLamaDepositVisibleForCiv`
    /// delegates to `isIncaCiv`; `is_inca_civ` exists, but `deposit_of` does not call it. No line is missing today: the
    /// web `NAKLADKA_LABEL` (`game/resource-access.ts`) has no `ZlozeLamy`, so the web makes no lama row from the
    /// overlay either, and `build_terrain` does not produce that overlay), `irrigation` (web `hexHasRiverAccess`, the
    /// engine helper is private), `cityOwnerLabel` (web `ownerDiploLabel`, a diplomacy text), `cityStateFlag` (web
    /// `startCityState`), `hiddenDepositEra` (the era name of a hidden deposit is only in the Polish hint text).
    pub gaps: Vec<String>,
}

/// Why the tooltip of a hex could not be built.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HexTooltipError {
    /// The hex is not on the map (web `if (!hex) return null`).
    UnknownHex(i32, i32),
    /// The yield part failed (see [`TileYieldError`]).
    Yield(TileYieldError),
    /// A terrain of the map has no web key (should not happen with the current data).
    Terrain(String),
}

impl std::fmt::Display for HexTooltipError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownHex(q, r) => write!(f, "hex tooltip: hex ({q},{r}) is not on the map"),
            Self::Yield(e) => write!(f, "hex tooltip: {e}"),
            Self::Terrain(t) => write!(f, "hex tooltip: terrain '{t}' has no label key"),
        }
    }
}

impl std::error::Error for HexTooltipError {}

/// Web `TEREN_LABEL` keys (`hexContextTooltip.ts:541`; the keys are the `hctp-*` entries of `ui-cards.ftl`).
fn terrain_label_key(web_terrain: &str) -> Result<&'static str, HexTooltipError> {
    Ok(match web_terrain {
        "laka" => "hctp-laka",
        "rownina" => "hctp-rownina",
        "wzgorza" => "hctp-wzgorza",
        "gory" => "hctp-gory",
        "plytkie_morze" => "hctp-plytkie-morze",
        "morze" => "hctp-morze",
        "pustynia" => "hctp-pustynia",
        "polarny" => "hctp-polarny",
        other => return Err(HexTooltipError::Terrain(other.to_owned())),
    })
}

/// Resource key of a deposit overlay (web `ZLOZE_*` overlays, the keys of the `hctp-*` resource names).
const fn overlay_deposit_key(overlay: Overlay) -> Option<&'static str> {
    match overlay {
        Overlay::ZlozeGliny => Some("glina"),
        Overlay::ZlozeRudy => Some("ruda"),
        Overlay::ZlozeKonia => Some("kon"),
        _ => None,
    }
}

/// Deposit line (web `collectResourceLabels`): a visible deposit, or the hidden-deposit hint of the era.
/// The `zloze` field wins over the overlay, as in web `labelForHex`.
fn deposit_of(hex: &BuildHex, era: i64) -> Option<HexTooltipDepositDto> {
    let zloze_key = zloze_trim_lower(hex.zloze.as_deref()).filter(|z| !z.is_empty());
    if label_for_hex(hex, era).is_some() {
        let key = zloze_key.or_else(|| overlay_deposit_key(hex.overlay).map(str::to_owned))?;
        return Some(HexTooltipDepositDto {
            resource_key: key,
            visible: true,
        });
    }
    if hex_hidden_deposit_hint(hex, era).is_some() {
        return zloze_key.map(|resource_key| HexTooltipDepositDto {
            resource_key,
            visible: false,
        });
    }
    None
}

/// Builds the tooltip data of `hex` for the primary human seat (`viewer` = `None`, web `player.era`).
/// The fog session is not an input: the rule of the web tooltip is "no visibility rule" (see the module doc).
///
/// # Errors
/// [`HexTooltipError`]: hex off the map, the yield part failing, or an unknown terrain key.
pub fn hex_tooltip_view(
    state: &PlayableState,
    hex: PositionDto,
) -> Result<HexTooltipDto, HexTooltipError> {
    let (q, r) = klucz_of(hex);
    let tile = state
        .map
        .tiles
        .iter()
        .find(|t| t.position == hex)
        .ok_or(HexTooltipError::UnknownHex(q, r))?;
    // The era is the one the yield part uses (web `currentEra: player.era`); the era index is whole.
    let era_view = tile_yield_view(state, hex, None)
        .map_err(HexTooltipError::Yield)?
        .era;
    let era = era_view.round() as i64;

    let (terrain, overlay) = build_terrain(tile.terrain);
    let features = state.map.features.hexes.iter().find(|f| f.position == hex);
    let layers = state.map.improvements.iter().find(|e| e.position == hex);
    let mut build_hex = BuildHex::new(q, r, terrain, overlay);
    build_hex.ulepszenie = Some(
        layers
            .and_then(|l| l.ulepszenie.clone())
            .unwrap_or_else(|| "brak".to_owned()),
    );
    build_hex.ulepszenia = layers.and_then(|l| l.ulepszenia.clone());
    build_hex.zloze = features.and_then(|f| f.deposit.clone());
    build_hex.river_present = features.is_some_and(|f| f.river);
    let tile_yield = full_tile_yield(q, r, &build_hex, era_view)?;

    let keys = improvement_keys_for_hex(&HexLike {
        ulepszenie: build_hex.ulepszenie.clone(),
        ulepszenia: build_hex.ulepszenia.clone(),
        nakladka: Some(build_hex.overlay),
        zloze: build_hex.zloze.clone(),
    });

    let city = state
        .cities
        .iter()
        .find(|c| c.position == hex)
        .map(|c| HexTooltipCityDto {
            city_id: c.id.get(),
            owner_id: c.owner_id.get(),
            name: c.name.clone(),
            population: c.population,
        });

    Ok(HexTooltipDto {
        hex: vm::HexCoord::new(q, r),
        terrain_label_key: terrain_label_key(terrain_web_key(terrain))?.to_owned(),
        forest: build_hex.overlay.web_value() == "las",
        river: build_hex.river_present,
        deposit: deposit_of(&build_hex, era),
        built_improvement_keys: keys,
        tile_yield,
        city,
        gaps: GAPS.iter().map(|g| (*g).to_owned()).collect(),
    })
}

fn terrain_yields() -> Result<&'static TerrainYieldsFile, HexTooltipError> {
    static DATA: OnceLock<Result<TerrainYieldsFile, String>> = OnceLock::new();
    DATA.get_or_init(|| parse_terrain_yields().map_err(|e| e.to_string()))
        .as_ref()
        .map_err(|e| HexTooltipError::Yield(TileYieldError::Data(e.clone())))
}

const fn values_of(y: &TileYield) -> vm::HexYieldValuesDto {
    vm::HexYieldValuesDto {
        food: y.zywnosc,
        labor: y.praca,
        tax: y.handel,
        wood: y.drewno,
        stone: y.kamien,
        clay: y.glina,
        ore: y.ruda,
        iron_ore: y.ruda_zelaza,
    }
}

const fn delta_of(y: &TileYield) -> vm::HexYieldDeltaDto {
    vm::HexYieldDeltaDto {
        food: y.zywnosc,
        labor: y.praca,
        tax: y.handel,
    }
}

/// Row of the river in the tooltip breakdown: web `RIVER_BONUS` (`ui/hexContextTooltip.ts:110`, `yieldParts` at
/// `:278-288`). The web tooltip shows these constants, not the `Rzeka` modifier of `terrain-yields.json` (tax +3
/// there), so the row shows tax +2 as the web row does. The total still comes from the data file (`hex_tile_yield`),
/// as on the web, so the rows and the total do not add up on the tax line.
const RIVER_ROW_DELTA: vm::HexYieldDeltaDto = vm::HexYieldDeltaDto {
    food: 3.0,
    labor: 2.0,
    tax: 2.0,
};

/// Row of the forest in the tooltip breakdown: web `FOREST_BONUS` (`ui/hexContextTooltip.ts:111`, `yieldParts`
/// `:278-288`). The data file has tax +2 for the `Las (nakladka)` modifier; the web row shows tax -1.
const FOREST_ROW_DELTA: vm::HexYieldDeltaDto = vm::HexYieldDeltaDto {
    food: -1.0,
    labor: 3.0,
    tax: -1.0,
};

/// Yield panel of the tooltip, built from this module's full `BuildHex` (river and deposit included). Same order as
/// `tile_yield_view` (web `fullTileYield` / `yieldParts`: terrain, forest, river, improvements), but the forest and
/// river rows carry the web tooltip constants (`FOREST_ROW_DELTA`, `RIVER_ROW_DELTA`), not the data-file modifiers that
/// `tile_yield_view` reads. The `BuildHex` carries `river_present` and `zloze`, which `tile_yield_view` does not set.
/// The web yield functions take `zloze` and ignore it, so of these two only the river changes the numbers.
fn full_tile_yield(
    q: i32,
    r: i32,
    hex: &BuildHex,
    era: f64,
) -> Result<vm::HexYieldDto, HexTooltipError> {
    let data = terrain_yields()?;
    let total = hex_tile_yield(data, hex, Some(era));

    let base = tile_yield_full(
        data,
        &WorkedTileImpInput {
            teren_bazowy: terrain_web_key(hex.terrain),
            nakladka: "brak",
            ma_rzeke: false,
            ulepszenia_keys: None,
            ulepszenie_key: None,
            zloze: None,
            wlasciciel_era: None,
        },
    );
    let mut parts = vec![vm::HexYieldPartDto {
        kind: vm::HexYieldPartKind::Terrain,
        key: None,
        delta: delta_of(&base),
    }];
    if hex.overlay.web_value() == "las" {
        parts.push(vm::HexYieldPartDto {
            kind: vm::HexYieldPartKind::Forest,
            key: None,
            delta: FOREST_ROW_DELTA,
        });
    }
    if hex.river_present {
        parts.push(vm::HexYieldPartDto {
            kind: vm::HexYieldPartKind::River,
            key: None,
            delta: RIVER_ROW_DELTA,
        });
    }
    let keys = improvement_keys_for_hex(&HexLike {
        ulepszenie: hex.ulepszenie.clone(),
        ulepszenia: hex.ulepszenia.clone(),
        nakladka: Some(hex.overlay),
        zloze: hex.zloze.clone(),
    });
    let mut production = Vec::new();
    for key in &keys {
        let bonus = improvement_bonus_for_key_era(key, Some(era));
        let delta = vm::HexYieldDeltaDto {
            food: bonus.zywnosc.unwrap_or(0.0),
            labor: bonus.praca.unwrap_or(0.0),
            tax: bonus.handel.unwrap_or(0.0) + bonus.pieniadz.unwrap_or(0.0),
        };
        // Web `hasBonus`: any non-zero city yield.
        if delta.food != 0.0 || delta.labor != 0.0 || delta.tax != 0.0 {
            parts.push(vm::HexYieldPartDto {
                kind: vm::HexYieldPartKind::Improvement,
                key: Some(key.clone()),
                delta,
            });
        }
        if let Some(row) =
            territory_resource_yield_for_improvement(Some(key), hex.zloze.as_deref(), Some(era))
                .filter(|row| row.amount > 0.0)
        {
            production.push(vm::HexResourceProductionDto {
                improvement_key: key.clone(),
                resource_key: row.resource_key,
                amount: row.amount,
            });
        }
    }

    Ok(vm::HexYieldDto {
        hex: vm::HexCoord::new(q, r),
        era,
        total: values_of(&total),
        parts,
        production,
    })
}

/// Names of the lines the engine cannot answer yet (mirrors [`HexTooltipDto::gaps`]).
const GAPS: [&str; 8] = [
    "improvementUnlocks",
    "possibleImprovements",
    "workedMagazyn",
    "lamaDeposit",
    "irrigation",
    "cityOwnerLabel",
    "cityStateFlag",
    "hiddenDepositEra",
];
