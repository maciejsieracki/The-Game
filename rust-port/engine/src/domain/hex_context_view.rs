//! R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231: data of the hex context panel of the 3D map.
//!
//! Web source (pin `07d2fbd72`, `gra/src`):
//! - `buildHexContextPanelMessage` (`main.ts:6788-6835`): tile, city on the hex, `hexWorkedForMagazyn`, owner
//!   label, population, era, Kon unlock, built stud neighbour, player civilization;
//! - `ui/hexContextTooltip.ts`: `collectResourceLabels` (`:327-358`), `yieldParts` (`:279`),
//!   `fullTileYield` (`:262`), `listTerrainPossibleImprovements` (`:390-513`).
//!
//! The panel is opened by a double click on the map (`main.ts:32721-32732`), not by hovering; the web has
//! no hex hover tooltip. The web builder has no fog check (hidden hexes cannot be picked there, their
//! geometry has zero scale), so this view has none either.
//!
//! No rule is duplicated: yields come from [`hex_tile_yield`] / `terrain-yields.json` (the web hardcodes
//! `FOREST_BONUS` / `RIVER_BONUS` at `hexContextTooltip.ts:110-111`; the port uses the data file, like the
//! economy), improvement rules from `improvement_build` / `improvements`.

use serde::Serialize;

use crate::data::terrain_map::{parse_terrain_yields, TerrainYieldsFile};
use crate::domain::economy_yield::{tile_yield_full, WorkedTileImpInput};
use crate::domain::improvement_build::{
    gallery_terrain_eligible, hex_has_clay_deposit, hex_has_horse_deposit, is_farm_base_terrain,
    is_improvement_blocked_on_forest, is_inca_civ, is_livestock_allowed,
    is_livestock_unlocked_for_placement, is_owce_base_terrain, BuildHex, ImprovementBuildState,
    STADNINA_FREE_FROM_ERA,
};
use crate::domain::improvements::{
    improvement_bonus_for_key_era, improvement_display_name, improvement_keys,
    improvement_keys_for_hex, is_improvement_allowed_for_civ,
    territory_resource_yield_for_improvement, HexLike, TerrainType, TileYield,
};
use crate::domain::okolica::{
    collect_worked_hex_owner_map_by_owner_yield, is_land_workable_hex, OkolicaCity, OkolicaYield,
};
use crate::domain::playable::{PlayableCity, PlayableGame, PlayableState};
use crate::domain::playable_movement::klucz_of;
use crate::domain::render_frame::{improvement_build_state, ImprovementTurnKeys};
use crate::domain::resource_access::active_access::{
    hex_deposit_display_label, hex_hidden_deposit_hint, labels_for_improvement_unlock,
};
use crate::domain::start_position::Overlay;
use crate::domain::terrain::city_founding::p6_6b::display_names::{
    format_entity_display_name, EntityDisplayCtx,
};
use crate::domain::territory::is_territory_hex_owned_by;
use crate::domain::turn_economy_territory::{hex_tile_yield, terrain_web_key};
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::PositionDto;

/// Web `if (out.length >= 10) break` (`hexContextTooltip.ts:512`).
const POSSIBLE_LIMIT: usize = 10;

/// Why the panel could not be built.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HexContextError {
    /// The hex is not on the map.
    UnknownHex(i32, i32),
    /// Game data did not parse or the session state could not be adapted.
    Data(String),
}

impl std::fmt::Display for HexContextError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownHex(q, r) => write!(f, "hex context: hex ({q},{r}) is not on the map"),
            Self::Data(e) => write!(f, "hex context: {e}"),
        }
    }
}

impl std::error::Error for HexContextError {}

/// Web `TileYield` with the web field names.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize)]
pub struct HexContextYield {
    pub zywnosc: f64,
    pub praca: f64,
    pub handel: f64,
    pub drewno: f64,
    pub kamien: f64,
    pub glina: f64,
    pub ruda: f64,
    pub ruda_zelaza: f64,
}

impl From<TileYield> for HexContextYield {
    fn from(y: TileYield) -> Self {
        Self {
            zywnosc: y.zywnosc,
            praca: y.praca,
            handel: y.handel,
            drewno: y.drewno,
            kamien: y.kamien,
            glina: y.glina,
            ruda: y.ruda,
            ruda_zelaza: y.ruda_zelaza,
        }
    }
}

/// Source of one row of the yield breakdown (the front names it through Fluent).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum HexContextPartKind {
    Terrain,
    Forest,
    River,
    Improvement,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct HexContextYieldPart {
    pub kind: HexContextPartKind,
    /// Improvement key for [`HexContextPartKind::Improvement`].
    #[serde(skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    pub delta: HexContextYield,
}

/// Web `ImprovementBonus` (partial record).
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize)]
pub struct HexContextBonus {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub zywnosc: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub praca: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub handel: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pieniadz: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub drewno: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kamien: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub glina: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HexContextResourceYield {
    pub resource_key: String,
    pub amount: f64,
}

/// One improvement row (built or possible).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HexContextImprovement {
    pub key: String,
    /// Polish data name (web `improvementDisplayName`).
    pub name: String,
    pub bonus: HexContextBonus,
    pub magazyn: Option<HexContextResourceYield>,
    pub unlock_labels: Vec<String>,
}

/// Front `HexTooltipViewDto` (`viewmodel/types.ts`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HexContextTileView {
    /// Web `TerenBazowy` value, e.g. `"rownina"`.
    pub terrain_base: String,
    /// Raw web labels in web order; the front deduplicates.
    pub resource_labels: Vec<String>,
    pub built: Vec<HexContextImprovement>,
    /// Active but not built keys: always empty on the pin (`built` uses the same keys).
    pub implicit: Vec<HexContextImprovement>,
    pub yield_parts: Vec<HexContextYieldPart>,
    pub yield_full: HexContextYield,
    pub possible: Vec<HexContextImprovement>,
}

/// Front `HexContextTooltipInput` without the escaping function.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HexContextView {
    pub q: i32,
    pub r: i32,
    pub view: HexContextTileView,
    pub city_name: Option<String>,
    pub city_display_label: Option<String>,
    pub city_owner_label: Option<String>,
    pub city_population: Option<u32>,
    pub hex_worked_for_magazyn: bool,
}

fn terrain_yields() -> Result<TerrainYieldsFile, HexContextError> {
    parse_terrain_yields().map_err(|e| HexContextError::Data(format!("terrain-yields.json: {e}")))
}

fn hex_like(hex: &BuildHex) -> HexLike {
    HexLike {
        ulepszenie: hex.ulepszenie.clone(),
        ulepszenia: hex.ulepszenia.clone(),
        nakladka: Some(hex.overlay),
        zloze: hex.zloze.clone(),
    }
}

fn improvement_row(key: &str, zloze: Option<&str>, era: f64) -> HexContextImprovement {
    let b = improvement_bonus_for_key_era(key, Some(era));
    HexContextImprovement {
        key: key.to_owned(),
        name: improvement_display_name(key),
        bonus: HexContextBonus {
            zywnosc: b.zywnosc,
            praca: b.praca,
            handel: b.handel,
            pieniadz: b.pieniadz,
            drewno: b.drewno,
            kamien: b.kamien,
            glina: b.glina,
        },
        magazyn: territory_resource_yield_for_improvement(Some(key), zloze, Some(era))
            .filter(|row| row.amount > 0.0)
            .map(|row| HexContextResourceYield {
                resource_key: row.resource_key,
                amount: row.amount,
            }),
        unlock_labels: labels_for_improvement_unlock(Some(key)),
    }
}

fn resource_labels(hex: &BuildHex, keys: &[String], era: f64, civ: &str) -> Vec<String> {
    let mut out = Vec::new();
    // Web `era ?? 99` never falls back here: the player era is always known.
    let era_index = era as i64;
    if !(hex.overlay == Overlay::ZlozeLamy && !is_inca_civ(Some(civ))) {
        out.extend(hex_deposit_display_label(hex, era_index));
        out.extend(hex_hidden_deposit_hint(hex, era_index));
    }
    for key in keys {
        out.extend(labels_for_improvement_unlock(Some(key)));
    }
    if hex.overlay == Overlay::Las {
        out.push("Las (drewno)".to_owned());
    }
    if hex.river_present {
        out.push("Rzeka".to_owned());
    }
    out
}

/// Web `yieldParts`: base terrain, forest, river, improvements with a non-zero city yield. The forest and
/// river rows are read from the data file (the web constants differ from it, see the module header).
fn yield_parts(
    data: &TerrainYieldsFile,
    hex: &BuildHex,
    keys: &[String],
    era: f64,
) -> Vec<HexContextYieldPart> {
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
    let mut parts = vec![HexContextYieldPart {
        kind: HexContextPartKind::Terrain,
        key: None,
        delta: base.into(),
    }];
    let modifier = |name: &str| {
        data.terrain_modifiers
            .iter()
            .find(|m| m.modyfikator == name)
            .map_or_else(HexContextYield::default, |m| HexContextYield {
                zywnosc: m.zywnosc as f64,
                praca: m.praca as f64,
                handel: m.podatek as f64,
                ..HexContextYield::default()
            })
    };
    if hex.overlay == Overlay::Las {
        parts.push(HexContextYieldPart {
            kind: HexContextPartKind::Forest,
            key: None,
            delta: modifier("Las (nakładka)"), // i18n-allow: modifier name in terrain-yields.json
        });
    }
    if hex.river_present {
        parts.push(HexContextYieldPart {
            kind: HexContextPartKind::River,
            key: None,
            delta: modifier("Rzeka"),
        });
    }
    for key in keys {
        let b = improvement_bonus_for_key_era(key, Some(era));
        let delta = HexContextYield {
            zywnosc: b.zywnosc.unwrap_or(0.0),
            praca: b.praca.unwrap_or(0.0),
            handel: b.handel.unwrap_or(0.0) + b.pieniadz.unwrap_or(0.0),
            ..HexContextYield::default()
        };
        if delta.zywnosc != 0.0 || delta.praca != 0.0 || delta.handel != 0.0 {
            parts.push(HexContextYieldPart {
                kind: HexContextPartKind::Improvement,
                key: Some(key.clone()),
                delta,
            });
        }
    }
    parts
}

/// Web `hasBuiltOwnStudNeighbor` (`map/improvement-build.ts:922-932`): a neighbour with a built stud
/// (not one placed this turn) inside the player territory.
fn has_built_own_stud_neighbor(state: &ImprovementBuildState, q: i32, r: i32) -> bool {
    const NEIGHBORS: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    let nodes = state.territory_nodes.as_deref().unwrap_or_default();
    NEIGHBORS.iter().any(|(dq, dr)| {
        let (nq, nr) = (q + dq, r + dr);
        let Some(hex) = state.map.hex_at(nq, nr) else {
            return false;
        };
        let pending = format!("{}:stadnina", hex.key());
        improvement_keys_for_hex(&hex_like(hex))
            .iter()
            .any(|k| k == "stadnina")
            && !state
                .pending_undo_keys
                .as_ref()
                .is_some_and(|keys| keys.contains(&pending))
            && is_territory_hex_owned_by(nq, nr, HUMAN_OWNER_ID, nodes)
    })
}

/// Web `listTerrainPossibleImprovements` (`hexContextTooltip.ts:390-513`): hex properties only (no tech or
/// territory gate), at most [`POSSIBLE_LIMIT`] rows.
fn possible_improvements(
    state: &ImprovementBuildState,
    hex: &BuildHex,
    active: &[String],
    civ: &str,
    era: f64,
) -> Vec<HexContextImprovement> {
    let has = |key: &str| active.iter().any(|k| k == key);
    let teren: TerrainType = hex.terrain;
    let nakladka = hex.overlay;
    let zloze = hex.zloze.as_deref();
    let kon_unlocked = is_livestock_unlocked_for_placement(
        "stadnina",
        Overlay::Brak,
        state.trade_route_kon_unlocked.unwrap_or(false),
        state.horse_stock_available.unwrap_or(0.0),
    );
    let (q, r) = (hex.q, hex.r);
    let mut out = Vec::new();
    for key in improvement_keys() {
        let key = key.as_str();
        if has(key)
            || !is_improvement_allowed_for_civ(key, Some(civ))
            || !gallery_terrain_eligible(key, teren)
            || is_improvement_blocked_on_forest(key, nakladka)
        {
            continue;
        }
        let blocked = match key {
            "owce" => {
                !is_owce_base_terrain(teren, nakladka) || !is_livestock_allowed(Some(civ), key, era)
            }
            "bydlo" => !is_livestock_allowed(Some(civ), key, era),
            "stadnina" => {
                !hex_has_horse_deposit(hex)
                    && !(era >= STADNINA_FREE_FROM_ERA
                        && kon_unlocked
                        && has_built_own_stud_neighbor(state, q, r))
            }
            "farma" => !is_farm_base_terrain(teren, nakladka),
            "tartak" | "wyrab" => nakladka != Overlay::Las,
            "glinianka" => !hex_has_clay_deposit(hex),
            "oboz_lowiecki" => nakladka != Overlay::Las || !has("tartak"),
            "warzelnia_soli" => teren != TerrainType::PlytkieMorze && zloze != Some("sol"),
            "kopalnia_zelaza" => zloze != Some("zelazo"),
            "kopalnia_miedzi" => {
                zloze != Some("miedz") && nakladka != Overlay::ZlozeRudy && zloze != Some("ruda")
            }
            "kopalnia_zlota" => zloze != Some("zloto"),
            "kopalnia_cyny" => zloze != Some("cyna"),
            "droga_brukowana" => !has("droga") && hex.ulepszenie.as_deref() != Some("droga"),
            "irygacja" => !river_on_or_next_to(state, q, r),
            _ => false,
        };
        if blocked {
            continue;
        }
        // Web rows of possible improvements are computed without the deposit.
        out.push(improvement_row(key, None, era));
        if out.len() >= POSSIBLE_LIMIT {
            break;
        }
    }
    out
}

/// Web `isHexNearRiver` (`map/improvement-build.ts:950-965`).
fn river_on_or_next_to(state: &ImprovementBuildState, q: i32, r: i32) -> bool {
    const AROUND: [(i32, i32); 7] = [(0, 0), (1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    AROUND.iter().any(|(dq, dr)| {
        let at = (q + dq, r + dr);
        state
            .map
            .hex_at(at.0, at.1)
            .is_some_and(|h| h.river_present)
            || state.map.river_paths.iter().any(|path| path.contains(&at))
    })
}

/// Web `collectWorkedHexOwnerMap` as used by `main.ts:6799-6805`: is the hex worked by any city.
fn hex_is_worked(
    state: &PlayableState,
    build_state: &ImprovementBuildState,
    data: &TerrainYieldsFile,
    hex_key: &str,
) -> Result<bool, HexContextError> {
    let start = game_start_era(&state.params.epoch_id);
    let facts = owner_era_facts(state);
    let mut eras = std::collections::HashMap::new();
    let mut cities = Vec::with_capacity(state.cities.len());
    for city in &state.cities {
        let owner = i64::try_from(city.owner_id.get())
            .map_err(|_| HexContextError::Data("city owner id out of range".to_owned()))?;
        let era = empire_epoch_for_owner(owner, &facts, start)
            .map_err(|e| HexContextError::Data(format!("owner era: {e}")))?
            .0;
        eras.insert(owner, era);
        let (q, r) = klucz_of(city.position);
        cities.push(OkolicaCity {
            id: city.id.get().to_string(),
            owner_id: owner,
            q,
            r,
            population: f64::from(city.population),
            focus: None,
            tryb: None,
            reczne: None,
        });
    }
    let map = &build_state.map;
    let land = |q: i32, r: i32| is_land_workable_hex(map, q, r);
    let yield_of = |owner: i64, q: i32, r: i32| {
        map.hex_at(q, r).map_or(
            OkolicaYield {
                zywnosc: 0.0,
                praca: 0.0,
                handel: 0.0,
            },
            |h| {
                let y = hex_tile_yield(data, h, eras.get(&owner).copied());
                OkolicaYield {
                    zywnosc: y.zywnosc,
                    praca: y.praca,
                    handel: y.handel,
                }
            },
        )
    };
    Ok(collect_worked_hex_owner_map_by_owner_yield(
        &cities,
        map,
        &yield_of,
        Some(&land),
        build_state.territory_nodes.as_deref(),
    )
    .iter()
    .any(|(key, _)| key == hex_key))
}

impl PlayableGame {
    /// The hex context panel of the primary human player for the hex `(q, r)`; reads only.
    ///
    /// # Errors
    /// [`HexContextError`]: hex off the map, data not parsing, session state not adaptable.
    pub fn hex_context(&self, q: i32, r: i32) -> Result<HexContextView, HexContextError> {
        hex_context_view(self.state(), &self.improvement_turn_keys(), q, r)
    }
}

fn hex_context_view(
    state: &PlayableState,
    turn_keys: &ImprovementTurnKeys,
    q: i32,
    r: i32,
) -> Result<HexContextView, HexContextError> {
    let (Ok(x), Ok(y)) = (u16::try_from(q), u16::try_from(r)) else {
        return Err(HexContextError::UnknownHex(q, r));
    };
    let position = PositionDto::new(x, y);
    if !state.map.tiles.iter().any(|t| t.position == position) {
        return Err(HexContextError::UnknownHex(q, r));
    }
    let (build_state, civ) = improvement_build_state(state, turn_keys)
        .map_err(|e| HexContextError::Data(e.to_string()))?;
    let hex = build_state
        .map
        .hex_at(q, r)
        .ok_or(HexContextError::UnknownHex(q, r))?;
    let era = build_state
        .player_era
        .ok_or_else(|| HexContextError::Data("player era unknown".to_owned()))?;
    let data = terrain_yields()?;
    let keys = improvement_keys_for_hex(&hex_like(hex));

    let city: Option<&PlayableCity> = state.cities.iter().find(|c| c.position == position);
    let foreign = city.filter(|c| i64::try_from(c.owner_id.get()) != Ok(HUMAN_OWNER_ID));
    let owner_label = foreign.and_then(|c| {
        state
            .owner_labels
            .iter()
            .find(|label| label.owner_id == c.owner_id)
    });
    let city_is_city_state = owner_label.is_some_and(|label| label.is_city_state);
    let hex_worked_for_magazyn =
        city.is_some() || hex_is_worked(state, &build_state, &data, &hex.key())?;

    Ok(HexContextView {
        q,
        r,
        view: HexContextTileView {
            terrain_base: terrain_web_key(hex.terrain).to_owned(),
            resource_labels: resource_labels(hex, &keys, era, &civ),
            built: keys
                .iter()
                .map(|key| improvement_row(key, hex.zloze.as_deref(), era))
                .collect(),
            implicit: Vec::new(),
            yield_parts: yield_parts(&data, hex, &keys, era),
            yield_full: hex_tile_yield(&data, hex, Some(era)).into(),
            possible: possible_improvements(&build_state, hex, &keys, &civ, era),
        },
        city_name: city.map(|c| c.name.clone()),
        city_display_label: city.map(|c| {
            format_entity_display_name(&EntityDisplayCtx {
                base_name: Some(&c.name),
                is_city_state: Some(city_is_city_state),
            })
        }),
        city_owner_label: owner_label.map(|label| label.label.clone()),
        city_population: city.map(|c| c.population),
        hex_worked_for_magazyn,
    })
}

#[cfg(test)]
mod tests {
    use crate::data::terrain_map::parse_terrain_yields;
    use crate::domain::hex_context_view::{
        HexContextError, HexContextPartKind, HexContextView, HexContextYield,
    };
    use crate::domain::playable::{
        PlayableCity, PlayableGame, PlayableHexFeatures, PlayableHexImprovement, PlayableState,
        PlayableTerrain, StartGameParams,
    };
    use crate::domain::playable_map_gen::fixture_session_map;
    use crate::domain::{CityId, PlayerId, PositionDto};

    const HEX: (i32, i32) = (2, 1);

    fn state() -> PlayableState {
        let params = StartGameParams::default();
        let plan = fixture_session_map(&params.map_size, params.seed);
        let game = PlayableGame::new_with_session_map(params, plan).expect("fixture game");
        let mut state = game.state().clone();
        state.cities.clear();
        state.map.improvements.clear();
        state.map.features = Default::default();
        state
    }

    fn position() -> PositionDto {
        PositionDto::new(2, 1)
    }

    fn set_terrain(state: &mut PlayableState, terrain: PlayableTerrain) {
        let tile = state
            .map
            .tiles
            .iter_mut()
            .find(|t| t.position == position())
            .expect("tile");
        tile.terrain = terrain;
    }

    fn set_features(state: &mut PlayableState, river: bool, deposit: Option<&str>) {
        state.map.features.hexes = vec![PlayableHexFeatures {
            position: position(),
            river,
            river_edges: Vec::new(),
            village: false,
            village_population: 0,
            deposit: deposit.map(str::to_owned),
            deposit_min_era: None,
        }];
    }

    fn view(state: &PlayableState) -> HexContextView {
        PlayableGame::from_state(state.clone())
            .hex_context(HEX.0, HEX.1)
            .expect("hex context")
    }

    /// Sum of the city yield columns of the breakdown rows.
    fn city_sum(view: &HexContextView) -> (f64, f64, f64) {
        view.view.yield_parts.iter().fold((0.0, 0.0, 0.0), |a, p| {
            (
                a.0 + p.delta.zywnosc,
                a.1 + p.delta.praca,
                a.2 + p.delta.handel,
            )
        })
    }

    fn city_columns(y: HexContextYield) -> (f64, f64, f64) {
        (y.zywnosc, y.praca, y.handel)
    }

    #[test]
    fn bare_plain_has_one_row_and_the_data_yields() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Plains);
        let panel = view(&state);
        assert_eq!((panel.q, panel.r), HEX);
        assert_eq!(panel.view.terrain_base, "rownina");
        assert!(panel.view.built.is_empty());
        assert!(panel.view.implicit.is_empty());
        assert!(panel.view.resource_labels.is_empty());
        let kinds: Vec<_> = panel.view.yield_parts.iter().map(|p| p.kind).collect();
        assert_eq!(kinds, [HexContextPartKind::Terrain]);
        assert_eq!(city_sum(&panel), city_columns(panel.view.yield_full));
        assert!(panel.city_name.is_none());
        assert!(!panel.hex_worked_for_magazyn);
        let keys: Vec<_> = panel.view.possible.iter().map(|p| p.key.as_str()).collect();
        assert!(keys.contains(&"farma"), "{keys:?}");
        assert!(!keys.contains(&"tartak"), "tartak needs a forest: {keys:?}");
        assert!(panel.view.possible.len() <= 10);
    }

    #[test]
    fn forest_and_river_rows_come_from_the_data_file() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Forest);
        set_features(&mut state, true, None);
        let panel = view(&state);
        let data = parse_terrain_yields().expect("terrain yields");
        let row = |name: &str| {
            data.terrain_modifiers
                .iter()
                .find(|m| m.modyfikator == name)
                .map(|m| (m.zywnosc as f64, m.praca as f64, m.podatek as f64))
                .expect("modifier")
        };
        let part = |kind| {
            panel
                .view
                .yield_parts
                .iter()
                .find(|p| p.kind == kind)
                .map(|p| city_columns(p.delta))
        };
        assert_eq!(
            part(HexContextPartKind::Forest),
            Some(row("Las (nakładka)")) // i18n-allow: modifier name in terrain-yields.json
        );
        assert_eq!(part(HexContextPartKind::River), Some(row("Rzeka")));
        assert_eq!(city_sum(&panel), city_columns(panel.view.yield_full));
        assert_eq!(panel.view.resource_labels, ["Las (drewno)", "Rzeka"]);
    }

    #[test]
    fn built_improvement_is_listed_and_not_offered_again() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Plains);
        state.map.improvements.push(PlayableHexImprovement {
            position: position(),
            ulepszenie: Some("farma".to_owned()),
            ulepszenia: Some(vec!["farma".to_owned()]),
        });
        let panel = view(&state);
        assert_eq!(panel.view.built.len(), 1);
        assert_eq!(panel.view.built[0].key, "farma");
        assert_eq!(panel.view.built[0].name, "Farma");
        assert!(panel.view.possible.iter().all(|p| p.key != "farma"));
        assert!(panel.view.yield_parts.iter().any(
            |p| p.kind == HexContextPartKind::Improvement && p.key.as_deref() == Some("farma")
        ));
        assert_eq!(city_sum(&panel), city_columns(panel.view.yield_full));
    }

    #[test]
    fn iron_mine_needs_the_iron_deposit() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Hills);
        let offered = |state: &PlayableState| {
            view(state)
                .view
                .possible
                .iter()
                .any(|p| p.key == "kopalnia_zelaza")
        };
        assert!(!offered(&state));
        set_features(&mut state, false, Some("zelazo"));
        assert!(offered(&state));
    }

    #[test]
    fn city_on_the_hex_is_named_and_worked() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Plains);
        state.cities.push(PlayableCity {
            id: CityId::new(1),
            owner_id: PlayerId::new(1),
            name: "Roma".to_owned(),
            position: position(),
            is_capital: true,
            population: 3,
            culture: 0,
        });
        let panel = view(&state);
        assert_eq!(panel.city_name.as_deref(), Some("Roma"));
        assert_eq!(panel.city_display_label.as_deref(), Some("Roma"));
        assert_eq!(
            panel.city_owner_label, None,
            "the own city has no owner row"
        );
        assert_eq!(panel.city_population, Some(3));
        assert!(panel.hex_worked_for_magazyn);
    }

    #[test]
    fn hex_off_the_map_is_an_error() {
        let game = PlayableGame::from_state(state());
        for (q, r) in [(-1, 0), (0, -1), (1000, 0), (70000, 1)] {
            assert_eq!(
                game.hex_context(q, r),
                Err(HexContextError::UnknownHex(q, r))
            );
        }
    }

    #[test]
    fn panel_data_is_sent_in_camel_case() {
        let mut state = state();
        set_terrain(&mut state, PlayableTerrain::Plains);
        let json = serde_json::to_value(view(&state)).expect("json");
        assert_eq!(json["view"]["terrainBase"], "rownina");
        assert_eq!(json["view"]["yieldParts"][0]["kind"], "terrain");
        assert!(json["view"]["yieldFull"]["ruda_zelaza"].is_number());
        assert!(json["view"]["possible"][0]["unlockLabels"].is_array());
        assert!(json["hexWorkedForMagazyn"].is_boolean());
        assert!(json["cityName"].is_null());
    }
}
