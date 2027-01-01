//! R-CLAUDE-TILE-YIELD-DTO-A-20261221: yields of one hex for the tile panel ([`HexYieldDto`]).
//!
//! Web source (pin `07d2fbd72`): `ui/hexContextTooltip.ts` `fullTileYield` (`:262`), `yieldParts` (`:279`),
//! `formatTerritoryMagazynPart` (`:135`). No formula is duplicated: the totals come from the very function the
//! city economy uses ([`hex_tile_yield`] -> `tile_yield_full`, `turn_economy_territory.rs`), the improvement
//! bonuses from `improvement_bonus_for_key_era` and the resource production from
//! `territory_resource_yield_for_improvement`.
//!
//! "Moc pola" (field power) is NOT part of this DTO: it is a per-unit value (`unitCardCombatDisplay` /
//! `fieldPower`, `hexContextTooltip.ts:827-857`) and is already served by the bridge query `get_field_power`
//! (`bridge.rs`, `field_power_for_units`).

use std::sync::OnceLock;

use civ_view_model as vm;

use crate::data::terrain_map::{parse_terrain_yields, TerrainYieldsFile};
use crate::domain::economy_yield::{tile_yield_full, WorkedTileImpInput};
use crate::domain::improvement_build::BuildHex;
use crate::domain::improvements::{
    improvement_bonus_for_key_era, improvement_keys_for_hex,
    territory_resource_yield_for_improvement, TileYield,
};
use crate::domain::playable::PlayableState;
use crate::domain::playable_movement::klucz_of;
use crate::domain::render_frame::build_terrain;
use crate::domain::turn_economy_territory::{hex_tile_yield, terrain_web_key};
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::PositionDto;

/// Why a hex yield could not be built.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TileYieldError {
    /// The hex is not on the map.
    UnknownHex(i32, i32),
    /// `terrain-yields.json` did not parse.
    Data(String),
    /// The viewer seat is not a known owner (era unknown).
    Era(String),
    /// The viewer seat id does not fit the signed owner id.
    SeatOutOfRange(u64),
}

impl std::fmt::Display for TileYieldError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownHex(q, r) => write!(f, "tile yield: hex ({q},{r}) is not on the map"),
            Self::Data(e) => write!(f, "tile yield: terrain-yields.json: {e}"),
            Self::Era(e) => write!(f, "tile yield: owner era: {e}"),
            Self::SeatOutOfRange(s) => write!(f, "tile yield: seat {s} out of range"),
        }
    }
}

impl std::error::Error for TileYieldError {}

fn terrain_yields() -> Result<&'static TerrainYieldsFile, TileYieldError> {
    static DATA: OnceLock<Result<TerrainYieldsFile, String>> = OnceLock::new();
    DATA.get_or_init(|| parse_terrain_yields().map_err(|e| e.to_string()))
        .as_ref()
        .map_err(|e| TileYieldError::Data(e.clone()))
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

/// Web `terrainBaseYield` / the `Las (nakladka)` and `Rzeka` modifier rows as signed deltas: the difference of
/// two `tile_yield_full` calls would be clamped by `max(0)`, so the modifier rows are read from the data file.
fn modifier_delta(data: &TerrainYieldsFile, name: &str) -> vm::HexYieldDeltaDto {
    data.terrain_modifiers
        .iter()
        .find(|m| m.modyfikator == name)
        .map_or(
            vm::HexYieldDeltaDto {
                food: 0.0,
                labor: 0.0,
                tax: 0.0,
            },
            |m| vm::HexYieldDeltaDto {
                food: m.zywnosc as f64,
                labor: m.praca as f64,
                tax: m.podatek as f64,
            },
        )
}

/// Builds the hex yield panel data for `hex`, with improvement yields scaled by the era of `viewer`
/// (`None` = the primary human seat; web `currentEra: player.era`, `main.ts:6816`).
///
/// # Errors
/// [`TileYieldError`]: hex off the map, data not parsing, unknown viewer era.
pub fn tile_yield_view(
    state: &PlayableState,
    hex: PositionDto,
    viewer: Option<u64>,
) -> Result<vm::HexYieldDto, TileYieldError> {
    let (q, r) = klucz_of(hex);
    let tile = state
        .map
        .tiles
        .iter()
        .find(|t| t.position == hex)
        .ok_or(TileYieldError::UnknownHex(q, r))?;
    let seat = match viewer {
        None => HUMAN_OWNER_ID,
        Some(s) => i64::try_from(s).map_err(|_| TileYieldError::SeatOutOfRange(s))?,
    };
    let start = game_start_era(&state.params.epoch_id);
    let era = empire_epoch_for_owner(seat, &owner_era_facts(state), start)
        .map_err(|e| TileYieldError::Era(e.to_string()))?
        .0;

    let feature = state.map.features.hexes.iter().find(|f| f.position == hex);
    let (terrain, overlay) = build_terrain(tile, feature);
    let mut build_hex = BuildHex::new(q, r, terrain, overlay);
    let layers = state.map.improvements.iter().find(|e| e.position == hex);
    build_hex.ulepszenie = Some(
        layers
            .and_then(|l| l.ulepszenie.clone())
            .unwrap_or_else(|| "brak".to_owned()),
    );
    build_hex.ulepszenia = layers.and_then(|l| l.ulepszenia.clone());

    let data = terrain_yields()?;
    let total = hex_tile_yield(data, &build_hex, Some(era));

    // Breakdown, web `yieldParts` order: base terrain, forest, river, improvements.
    let base = tile_yield_full(
        data,
        &WorkedTileImpInput {
            teren_bazowy: terrain_web_key(build_hex.terrain),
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
    if build_hex.overlay.web_value() == "las" {
        parts.push(vm::HexYieldPartDto {
            kind: vm::HexYieldPartKind::Forest,
            key: None,
            delta: modifier_delta(data, "Las (nakładka)"),
        });
    }
    if build_hex.river_present {
        parts.push(vm::HexYieldPartDto {
            kind: vm::HexYieldPartKind::River,
            key: None,
            delta: modifier_delta(data, "Rzeka"),
        });
    }
    let keys = improvement_keys_for_hex(&crate::domain::improvements::HexLike {
        ulepszenie: build_hex.ulepszenie.clone(),
        ulepszenia: build_hex.ulepszenia.clone(),
        nakladka: Some(build_hex.overlay),
        zloze: build_hex.zloze.clone(),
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
        if let Some(row) = territory_resource_yield_for_improvement(
            Some(key),
            build_hex.zloze.as_deref(),
            Some(era),
        )
        .filter(|row| row.amount > 0.0)
        {
            production.push(vm::HexResourceProductionDto {
                improvement_key: key.clone(),
                resource_key: row.resource_key,
                amount: row.amount,
            });
        }
    }

    let dto = vm::HexYieldDto {
        hex: vm::HexCoord::new(q, r),
        era,
        total: values_of(&total),
        parts,
        production,
    };
    vm::validate_hex_yield(&dto).map_err(|e| TileYieldError::Data(format!("{e:?}")))?;
    Ok(dto)
}
