//! Compact `render_session` payload, wire `format: 4` (R-CLAUDE-RENDER-PAYLOAD-A-20261220,
//! R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223, R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224). Requested with the command argument
//! `format: 2` ([`COMPACT_FORMAT`]); the response names its own layout in `format` ([`WIRE_FORMAT`]).
//!
//! Transport-only DTO of the Tauri shell. The engine contract (`engine_command`,
//! `GetRenderMap`, `GetRenderFrame`, `rust-port/view-model`) is unchanged; this module
//! only re-encodes the already composed [`MapViewDto`] / [`RenderLayersDto`] into a form
//! without per-hex defaults (decision ECHO-ABC-20261220-D, variant B):
//!
//! * `map.terrain`: `dict` of used base terrains + `runs` = flat `[dictIndex, length, ...]`
//!   run-length encoding in `hexes` order (`r`-major, `q`-minor); `coord` is derived from
//!   the index (`hexes[i].coord == (i % width, i / width)`, contract §1.4);
//! * `map.riverEdges`: `dict` of distinct non-empty `rzekaKrawedzie` lists + `hexes` = flat
//!   `[skip, dictIndex, ...]` over the hexes that have one;
//! * `map.rivers[].hexes`, `map.riverRenderPaths[]` and `frame.territory.byOwner[].hexes`: hex
//!   indices (`r * width + q`) instead of `{q, r}`; a coordinate outside the map, which has no index,
//!   stays `{q, r}`;
//! * `frame.hexState`: `dict` of distinct non-default hexes without their `roadMask`, each as
//!   `{ ...fields != default }`, + `hexes` = flat `[skip, dictIndex, roadMask, ...]`. The mask is not in
//!   the dictionary: its 64 values would multiply the entries of a map full of roads;
//! * `skip` = number of hexes left out since the previous listed one (since the start for the first),
//!   so the listed hexes are ascending and unique by construction;
//! * `frame.overlays.workerFields`: one `{ownerId, hexes}` per run of neighbouring fields of one owner,
//!   `hexes` = hex indices as above. The engine lists the fields city by city, so an owner with several
//!   cities may have several entries; joining them would lose the order of the web `Map`;
//! * `frame.fog`: flat run-length `[state, length, ...]`;
//! * the other overlays and the remaining frame layers (`viewer`, `turn`, `owners`, `cities`, ...) unchanged.
//!
//! Decoding (`decode_*`) restores the full DTOs bit-for-bit; it is the Rust reference for
//! the frontend decoder (part B).

use civ_view_model::map::FogRevealDto;
use civ_view_model::overlays::PathRouteDto;
use civ_view_model::{
    BattleViewDto, BuildHighlightDto, CityViewDto, FogState, FogViewDto, HexCoord, HexDynDto,
    HexStaticDto, MapViewDto, Nakladka, OkolicaViewDto, OverlaysViewDto, OwnerHexesDto, OwnerRef,
    OwnerViewDto, PlacedWonderDto, RenderLayersDto, RiverKind, RiverPathDto, SelectionDto,
    SiegeViewDto, StackViewDto, Terrain, TerritoryViewDto, TradeRouteDto, Ulepszenie, UnitViewDto,
    ViewerDto, WorkerFieldDto,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Value of the `format` ARGUMENT of `render_session` that asks for the compact response. It names
/// "compact", not the layout, so it does not change when [`WIRE_FORMAT`] does.
pub const COMPACT_FORMAT: u32 = 2;

/// Value of the `format` FIELD of the compact response: the layout described in the module docs.
/// Layout 2 had `{q, r}` in rivers and territory, `[hexIndex, [edges]]` in `riverEdges` and a list of
/// `{i, ...fields}` in `hexState`, layout 3 had `{hex, ownerId}` in `overlays.workerFields`; they are not
/// decoded.
pub const WIRE_FORMAT: u32 = 4;

/// Error of decoding a compact payload (never produced for a payload made by the encoder).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DecodeError(pub String);

impl std::fmt::Display for DecodeError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "compact render payload: {}", self.0)
    }
}

impl std::error::Error for DecodeError {}

fn err<T>(message: impl Into<String>) -> Result<T, DecodeError> {
    Err(DecodeError(message.into()))
}

/// Compact response of `render_session`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactRenderSession {
    /// Always [`WIRE_FORMAT`].
    pub format: u32,
    /// Generation token of the session this payload belongs to.
    pub session_generation: u64,
    /// Static map, column form.
    pub map: CompactMap,
    /// Dynamic layers, sparse/RLE form.
    pub frame: CompactFrame,
}

/// Terrain column: dictionary + runs.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CompactTerrain {
    /// Distinct terrains in first-seen order.
    pub dict: Vec<Terrain>,
    /// Flat `[dictIndex, runLength, ...]` covering all `width * height` hexes.
    pub runs: Vec<u32>,
}

/// One hex of a river course, of a territory or of the worked fields.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum HexRef {
    /// Index into `map.hexes`.
    Index(u32),
    /// A coordinate outside the map.
    OffMap(HexCoord),
}

/// River edges column: dictionary of distinct edge lists + the hexes that use them.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CompactRiverEdges {
    /// Distinct non-empty edge lists in first-seen order.
    pub dict: Vec<Vec<u8>>,
    /// Flat `[skip, dictIndex, ...]`.
    pub hexes: Vec<u32>,
}

/// Compact form of [`RiverPathDto`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CompactRiver {
    /// `RiverPathDto.hexes`.
    pub hexes: Vec<HexRef>,
    /// `RiverPathDto.kind`.
    pub kind: Option<RiverKind>,
}

/// Compact form of [`MapViewDto`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactMap {
    /// `MapViewDto.width`.
    pub width: u32,
    /// `MapViewDto.height`.
    pub height: u32,
    /// `MapViewDto.seed`.
    pub seed: f64,
    /// `hexes[].terenBazowy`.
    pub terrain: CompactTerrain,
    /// `hexes[].rzekaKrawedzie`.
    pub river_edges: CompactRiverEdges,
    /// `MapViewDto.rivers`.
    pub rivers: Vec<CompactRiver>,
    /// `MapViewDto.riverRenderPaths`.
    pub river_render_paths: Vec<Vec<HexRef>>,
}

/// `hexState` column: dictionary of distinct non-default hexes + the hexes that use them.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CompactHexState {
    /// Distinct non-default hexes, without `roadMask`, in first-seen order.
    pub dict: Vec<HexPattern>,
    /// Flat `[skip, dictIndex, roadMask, ...]`.
    pub hexes: Vec<u32>,
}

/// One `hexState` dictionary entry: only fields different from the default hex (none for a hex
/// that has only a road mask).
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexPattern {
    /// Omitted when `brak`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub nakladka: Option<Nakladka>,
    /// Omitted when `brak`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ulepszenie: Option<Ulepszenie>,
    /// Omitted when `null`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ulepszenia: Option<Vec<String>>,
    /// Omitted when `null`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub improvement_key: Option<String>,
    /// Omitted when `null`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub zloze: Option<String>,
    /// Omitted when `null`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub zloze_ukryte: Option<String>,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub village_present: bool,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub terraces: bool,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub covering_improvement: bool,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub forest_clearing: bool,
}

/// One entry of [`CompactTerritory`] or one run of [`CompactOverlays::worker_fields`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactOwnerHexes {
    /// The owner.
    pub owner_id: OwnerRef,
    /// The hexes, in the order of the full DTO.
    pub hexes: Vec<HexRef>,
}

/// Compact form of [`TerritoryViewDto`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactTerritory {
    /// `TerritoryViewDto.byOwner`.
    pub by_owner: Vec<CompactOwnerHexes>,
}

/// Compact form of [`OverlaysViewDto`]: only `workerFields` differs.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactOverlays {
    /// `OverlaysViewDto.cultureRange`.
    pub culture_range: Option<Vec<HexCoord>>,
    /// `OverlaysViewDto.religionRange`.
    pub religion_range: Option<Vec<HexCoord>>,
    /// `OverlaysViewDto.tradeRoutes`.
    pub trade_routes: Vec<TradeRouteDto>,
    /// `OverlaysViewDto.okolica`.
    pub okolica: Option<OkolicaViewDto>,
    /// `OverlaysViewDto.workerFields` as runs of one owner.
    pub worker_fields: Vec<CompactOwnerHexes>,
    /// `OverlaysViewDto.reachable`.
    pub reachable: Vec<HexCoord>,
    /// `OverlaysViewDto.buildHighlight`.
    pub build_highlight: BuildHighlightDto,
    /// `OverlaysViewDto.selection`.
    pub selection: Option<SelectionDto>,
    /// `OverlaysViewDto.pathRoute`.
    pub path_route: Option<PathRouteDto>,
}

fn is_false(value: &bool) -> bool {
    !*value
}

/// Compact form of [`RenderLayersDto`]: `hexState`, `territory` and `overlays.workerFields` compact,
/// `fog` run-length encoded.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactFrame {
    /// `contractVersion` of the view model.
    pub contract_version: u16,
    /// The viewer.
    pub viewer: ViewerDto,
    /// `PlayableState.turn`.
    pub turn: u32,
    /// Hexes different from the default hex.
    pub hex_state: CompactHexState,
    /// Flat `[state, runLength, ...]` (state codes `0/1/2`) over all hexes.
    pub fog: Vec<u32>,
    /// Owners.
    pub owners: Vec<OwnerViewDto>,
    /// Cities.
    pub cities: Vec<CityViewDto>,
    /// Units.
    pub units: Vec<UnitViewDto>,
    /// Stack display.
    pub stacks: StackViewDto,
    /// Sieges.
    pub sieges: Vec<SiegeViewDto>,
    /// Wonders.
    pub wonders: Vec<PlacedWonderDto>,
    /// Territory.
    pub territory: CompactTerritory,
    /// Overlays.
    pub overlays: CompactOverlays,
    /// Battle.
    pub battle: Option<BattleViewDto>,
    /// Fog reveal options, omitted when `None` (as in [`RenderLayersDto`]).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reveal: Option<FogRevealDto>,
}

fn is_default_hex(hex: &HexDynDto) -> bool {
    hex.nakladka == Nakladka::Brak
        && hex.ulepszenie == Ulepszenie::Brak
        && hex.ulepszenia.is_none()
        && hex.improvement_key.is_none()
        && hex.zloze.is_none()
        && hex.zloze_ukryte.is_none()
        && !hex.village_present
        && !hex.terraces
        && !hex.covering_improvement
        && !hex.forest_clearing
        && hex.road_mask == 0
}

pub(crate) fn default_hex() -> HexDynDto {
    HexDynDto {
        nakladka: Nakladka::Brak,
        ulepszenie: Ulepszenie::Brak,
        ulepszenia: None,
        improvement_key: None,
        zloze: None,
        zloze_ukryte: None,
        village_present: false,
        terraces: false,
        covering_improvement: false,
        road_mask: 0,
        forest_clearing: false,
    }
}

fn encode_hex_refs(hexes: &[HexCoord], width: u32, height: u32) -> Vec<HexRef> {
    hexes
        .iter()
        .map(|&hex| match (u32::try_from(hex.q), u32::try_from(hex.r)) {
            (Ok(q), Ok(r)) if q < width && r < height => HexRef::Index(r * width + q),
            _ => HexRef::OffMap(hex),
        })
        .collect()
}

fn decode_hex_refs(
    refs: &[HexRef],
    hexes: &[HexStaticDto],
    what: &str,
) -> Result<Vec<HexCoord>, DecodeError> {
    refs.iter()
        .map(|hex| match *hex {
            HexRef::Index(index) => hexes
                .get(index as usize)
                .map(|hex| hex.coord)
                .ok_or_else(|| DecodeError(format!("{what} index {index} out of range"))),
            HexRef::OffMap(coord) => Ok(coord),
        })
        .collect()
}

fn encode_overlays(overlays: &OverlaysViewDto, width: u32, height: u32) -> CompactOverlays {
    CompactOverlays {
        culture_range: overlays.culture_range.clone(),
        religion_range: overlays.religion_range.clone(),
        trade_routes: overlays.trade_routes.clone(),
        okolica: overlays.okolica.clone(),
        worker_fields: overlays
            .worker_fields
            .chunk_by(|a, b| a.owner_id == b.owner_id)
            .map(|run| CompactOwnerHexes {
                owner_id: run[0].owner_id,
                hexes: encode_hex_refs(
                    &run.iter().map(|field| field.hex).collect::<Vec<_>>(),
                    width,
                    height,
                ),
            })
            .collect(),
        reachable: overlays.reachable.clone(),
        build_highlight: overlays.build_highlight.clone(),
        selection: overlays.selection,
        path_route: overlays.path_route.clone(),
    }
}

fn decode_overlays(
    overlays: &CompactOverlays,
    map_hexes: &[HexStaticDto],
) -> Result<OverlaysViewDto, DecodeError> {
    let mut worker_fields = Vec::new();
    for run in &overlays.worker_fields {
        let hexes = decode_hex_refs(&run.hexes, map_hexes, "workerFields")?;
        worker_fields.extend(hexes.into_iter().map(|hex| WorkerFieldDto {
            hex,
            owner_id: run.owner_id,
        }));
    }
    Ok(OverlaysViewDto {
        culture_range: overlays.culture_range.clone(),
        religion_range: overlays.religion_range.clone(),
        trade_routes: overlays.trade_routes.clone(),
        okolica: overlays.okolica.clone(),
        worker_fields,
        reachable: overlays.reachable.clone(),
        build_highlight: overlays.build_highlight.clone(),
        selection: overlays.selection,
        path_route: overlays.path_route.clone(),
    })
}

/// Position of `value` in `dict`, which gets it when missing.
fn dict_position<T: Clone + Eq + std::hash::Hash>(
    dict: &mut Vec<T>,
    positions: &mut HashMap<T, u32>,
    value: &T,
) -> u32 {
    if let Some(&known) = positions.get(value) {
        return known;
    }
    let next = index_u32(dict.len());
    dict.push(value.clone());
    positions.insert(value.clone(), next);
    next
}

/// Hex index of the next listed hex; `next` is the index right after the previous one.
fn skip_to(next: &mut usize, skip: u32, cells: usize, what: &str) -> Result<usize, DecodeError> {
    let index = next.saturating_add(skip as usize);
    if index >= cells {
        return err(format!("{what} index {index} out of range"));
    }
    *next = index + 1;
    Ok(index)
}

fn index_u32(index: usize) -> u32 {
    u32::try_from(index).unwrap_or(u32::MAX)
}

/// Flat run-length encoding `[value, length, ...]`.
fn rle<T: Copy + PartialEq>(values: impl Iterator<Item = T>, code: impl Fn(T) -> u32) -> Vec<u32> {
    let mut out: Vec<u32> = Vec::new();
    let mut current: Option<(T, u32)> = None;
    for value in values {
        match &mut current {
            Some((held, count)) if *held == value => *count += 1,
            slot => {
                if let Some((held, count)) = slot.take() {
                    out.push(code(held));
                    out.push(count);
                }
                *slot = Some((value, 1));
            }
        }
    }
    if let Some((held, count)) = current {
        out.push(code(held));
        out.push(count);
    }
    out
}

/// Encodes the static map into its compact form.
#[must_use]
pub fn encode_map(map: &MapViewDto) -> CompactMap {
    // Contract §1.4: `coord` is derived by the decoder from the index, so it must match.
    debug_assert!(
        map.hexes.iter().enumerate().all(|(i, hex)| {
            let width = map.width.max(1) as usize;
            i32::try_from(i % width).ok() == Some(hex.coord.q)
                && i32::try_from(i / width).ok() == Some(hex.coord.r)
        }),
        "hexes must be in r-major order with coord == (i % width, i / width)"
    );
    let mut dict: Vec<Terrain> = Vec::new();
    let mut dict_index = |terrain: Terrain| -> u32 {
        let position = dict
            .iter()
            .position(|known| *known == terrain)
            .unwrap_or_else(|| {
                dict.push(terrain);
                dict.len() - 1
            });
        index_u32(position)
    };
    // Runs reference dictionary positions assigned in first-seen order.
    let indices: Vec<u32> = map
        .hexes
        .iter()
        .map(|hex| dict_index(hex.teren_bazowy))
        .collect();
    let runs = rle(indices.into_iter(), |value| value);
    let mut river_edges = CompactRiverEdges {
        dict: Vec::new(),
        hexes: Vec::new(),
    };
    let mut positions = HashMap::new();
    let mut next = 0;
    for (index, hex) in map.hexes.iter().enumerate() {
        if !hex.rzeka_krawedzie.is_empty() {
            let position =
                dict_position(&mut river_edges.dict, &mut positions, &hex.rzeka_krawedzie);
            river_edges
                .hexes
                .extend([index_u32(index - next), position]);
            next = index + 1;
        }
    }
    CompactMap {
        width: map.width,
        height: map.height,
        seed: map.seed,
        terrain: CompactTerrain { dict, runs },
        river_edges,
        rivers: map
            .rivers
            .iter()
            .map(|river| CompactRiver {
                hexes: encode_hex_refs(&river.hexes, map.width, map.height),
                kind: river.kind,
            })
            .collect(),
        river_render_paths: map
            .river_render_paths
            .iter()
            .map(|path| encode_hex_refs(path, map.width, map.height))
            .collect(),
    }
}

/// Decodes the compact map back into the full [`MapViewDto`].
///
/// # Errors
/// Returns [`DecodeError`] for runs that do not cover exactly `width * height` hexes, a
/// dictionary index out of range or a river edge / river course index out of range.
pub fn decode_map(map: &CompactMap) -> Result<MapViewDto, DecodeError> {
    let width = usize::try_from(map.width).unwrap_or(usize::MAX).max(1);
    let cells = usize::try_from(u64::from(map.width) * u64::from(map.height))
        .map_err(|_| DecodeError("map size overflow".into()))?;
    if !map.terrain.runs.len().is_multiple_of(2) {
        return err("terrain.runs has an odd length");
    }
    let mut hexes: Vec<HexStaticDto> = Vec::with_capacity(cells);
    for pair in map.terrain.runs.as_chunks::<2>().0 {
        let Some(terrain) = map.terrain.dict.get(pair[0] as usize).copied() else {
            return err(format!("terrain dict index {} out of range", pair[0]));
        };
        for _ in 0..pair[1] {
            let index = hexes.len();
            if index >= cells {
                return err("terrain.runs cover more hexes than width * height");
            }
            hexes.push(HexStaticDto {
                coord: HexCoord::new(
                    i32::try_from(index % width).unwrap_or(i32::MAX),
                    i32::try_from(index / width).unwrap_or(i32::MAX),
                ),
                teren_bazowy: terrain,
                rzeka_krawedzie: Vec::new(),
            });
        }
    }
    if hexes.len() != cells {
        return err(format!(
            "terrain.runs cover {} hexes, expected {cells}",
            hexes.len()
        ));
    }
    if !map.river_edges.hexes.chunks_exact(2).remainder().is_empty() {
        return err("riverEdges.hexes has an odd length");
    }
    let mut next = 0;
    for pair in map.river_edges.hexes.chunks_exact(2) {
        let index = skip_to(&mut next, pair[0], cells, "riverEdges")?;
        let Some(edges) = map.river_edges.dict.get(pair[1] as usize) else {
            return err(format!("riverEdges dict index {} out of range", pair[1]));
        };
        hexes[index].rzeka_krawedzie = edges.clone();
    }
    let rivers = map
        .rivers
        .iter()
        .map(|river| {
            Ok(RiverPathDto {
                hexes: decode_hex_refs(&river.hexes, &hexes, "rivers")?,
                kind: river.kind,
            })
        })
        .collect::<Result<_, DecodeError>>()?;
    let river_render_paths = map
        .river_render_paths
        .iter()
        .map(|path| decode_hex_refs(path, &hexes, "riverRenderPaths"))
        .collect::<Result<_, DecodeError>>()?;
    Ok(MapViewDto {
        width: map.width,
        height: map.height,
        seed: map.seed,
        hexes,
        rivers,
        river_render_paths,
    })
}

/// Encodes the dynamic layers into their compact form; `width` / `height` of the matching map.
#[must_use]
pub fn encode_frame(frame: &RenderLayersDto, width: u32, height: u32) -> CompactFrame {
    let mut hex_state = CompactHexState {
        dict: Vec::new(),
        hexes: Vec::new(),
    };
    let mut positions = HashMap::new();
    let mut next = 0;
    for (index, hex) in frame.hex_state.iter().enumerate() {
        if is_default_hex(hex) {
            continue;
        }
        let pattern = HexPattern {
            nakladka: (hex.nakladka != Nakladka::Brak).then_some(hex.nakladka),
            ulepszenie: (hex.ulepszenie != Ulepszenie::Brak).then_some(hex.ulepszenie),
            ulepszenia: hex.ulepszenia.clone(),
            improvement_key: hex.improvement_key.clone(),
            zloze: hex.zloze.clone(),
            zloze_ukryte: hex.zloze_ukryte.clone(),
            village_present: hex.village_present,
            terraces: hex.terraces,
            covering_improvement: hex.covering_improvement,
            forest_clearing: hex.forest_clearing,
        };
        let position = dict_position(&mut hex_state.dict, &mut positions, &pattern);
        hex_state
            .hexes
            .extend([index_u32(index - next), position, u32::from(hex.road_mask)]);
        next = index + 1;
    }
    CompactFrame {
        contract_version: frame.contract_version,
        viewer: frame.viewer,
        turn: frame.turn,
        hex_state,
        fog: rle(
            frame.fog.state.iter().copied().map(FogState::code),
            u32::from,
        ),
        owners: frame.owners.clone(),
        cities: frame.cities.clone(),
        units: frame.units.clone(),
        stacks: frame.stacks.clone(),
        sieges: frame.sieges.clone(),
        wonders: frame.wonders.clone(),
        territory: CompactTerritory {
            by_owner: frame
                .territory
                .by_owner
                .iter()
                .map(|owner| CompactOwnerHexes {
                    owner_id: owner.owner_id,
                    hexes: encode_hex_refs(&owner.hexes, width, height),
                })
                .collect(),
        },
        overlays: encode_overlays(&frame.overlays, width, height),
        battle: frame.battle.clone(),
        reveal: frame.reveal.clone(),
    }
}

/// Decodes the compact layers back into the full [`RenderLayersDto`]; `map_hexes` are the
/// decoded hexes of the matching map.
///
/// # Errors
/// Returns [`DecodeError`] for a hex or `hexState` dictionary index out of range, a road mask
/// over 255, an unknown fog code or fog runs that do not cover exactly `cells` hexes.
pub fn decode_frame(
    frame: &CompactFrame,
    map_hexes: &[HexStaticDto],
) -> Result<RenderLayersDto, DecodeError> {
    let cells = map_hexes.len();
    let mut hex_state: Vec<HexDynDto> = vec![default_hex(); cells];
    if !frame.hex_state.hexes.chunks_exact(3).remainder().is_empty() {
        return err("hexState.hexes length is not a multiple of 3");
    }
    let mut next = 0;
    for entry in frame.hex_state.hexes.chunks_exact(3) {
        let index = skip_to(&mut next, entry[0], cells, "hexState")?;
        let Some(pattern) = frame.hex_state.dict.get(entry[1] as usize) else {
            return err(format!("hexState dict index {} out of range", entry[1]));
        };
        let Ok(road_mask) = u8::try_from(entry[2]) else {
            return err(format!("hexState road mask {} out of range", entry[2]));
        };
        hex_state[index] = HexDynDto {
            nakladka: pattern.nakladka.unwrap_or(Nakladka::Brak),
            ulepszenie: pattern.ulepszenie.unwrap_or(Ulepszenie::Brak),
            ulepszenia: pattern.ulepszenia.clone(),
            improvement_key: pattern.improvement_key.clone(),
            zloze: pattern.zloze.clone(),
            zloze_ukryte: pattern.zloze_ukryte.clone(),
            village_present: pattern.village_present,
            terraces: pattern.terraces,
            covering_improvement: pattern.covering_improvement,
            forest_clearing: pattern.forest_clearing,
            road_mask,
        };
    }
    if !frame.fog.len().is_multiple_of(2) {
        return err("fog has an odd length");
    }
    let mut state: Vec<FogState> = Vec::with_capacity(cells);
    for pair in frame.fog.as_chunks::<2>().0 {
        let Some(fog) = u8::try_from(pair[0]).ok().and_then(FogState::from_code) else {
            return err(format!("unknown fog code {}", pair[0]));
        };
        for _ in 0..pair[1] {
            if state.len() >= cells {
                return err("fog runs cover more hexes than width * height");
            }
            state.push(fog);
        }
    }
    if state.len() != cells {
        return err(format!(
            "fog runs cover {} hexes, expected {cells}",
            state.len()
        ));
    }
    let by_owner = frame
        .territory
        .by_owner
        .iter()
        .map(|owner| {
            Ok(OwnerHexesDto {
                owner_id: owner.owner_id,
                hexes: decode_hex_refs(&owner.hexes, map_hexes, "territory")?,
            })
        })
        .collect::<Result<_, DecodeError>>()?;
    Ok(RenderLayersDto {
        contract_version: frame.contract_version,
        viewer: frame.viewer,
        turn: frame.turn,
        hex_state,
        fog: FogViewDto { state },
        owners: frame.owners.clone(),
        cities: frame.cities.clone(),
        units: frame.units.clone(),
        stacks: frame.stacks.clone(),
        sieges: frame.sieges.clone(),
        wonders: frame.wonders.clone(),
        territory: TerritoryViewDto { by_owner },
        overlays: decode_overlays(&frame.overlays, map_hexes)?,
        battle: frame.battle.clone(),
        reveal: frame.reveal.clone(),
    })
}

/// Builds the whole compact response.
#[must_use]
pub fn encode_session(
    session_generation: u64,
    map: &MapViewDto,
    frame: &RenderLayersDto,
) -> CompactRenderSession {
    debug_assert_eq!(
        frame.hex_state.len(),
        map.hexes.len(),
        "hexState is parallel to map.hexes"
    );
    debug_assert_eq!(
        map.hexes.len() as u64,
        u64::from(map.width) * u64::from(map.height),
        "map.hexes covers width * height"
    );
    CompactRenderSession {
        format: WIRE_FORMAT,
        session_generation,
        map: encode_map(map),
        frame: encode_frame(frame, map.width, map.height),
    }
}

/// Decodes the whole compact response into the full DTO pair.
///
/// # Errors
/// Returns [`DecodeError`] for a wrong `format` or any malformed part.
pub fn decode_session(
    session: &CompactRenderSession,
) -> Result<(MapViewDto, RenderLayersDto), DecodeError> {
    if session.format != WIRE_FORMAT {
        return err(format!(
            "unsupported format {}, expected {WIRE_FORMAT}",
            session.format
        ));
    }
    let map = decode_map(&session.map)?;
    let frame = decode_frame(&session.frame, &map.hexes)?;
    Ok((map, frame))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::path::PathBuf;

    /// Small hand-built session (6x4) exercising every sparse field, river edges, runs and fog.
    fn small_session() -> (MapViewDto, RenderLayersDto) {
        let terrains = [
            "laka",
            "laka",
            "laka",
            "gory",
            "morze",
            "morze", // r = 0
            "laka",
            "rownina",
            "rownina",
            "gory",
            "morze",
            "pustynia", // r = 1
            "wzgorza",
            "wzgorza",
            "wzgorza",
            "wzgorza",
            "polarny",
            "polarny", // r = 2
            "plytkie_morze",
            "laka",
            "laka",
            "laka",
            "laka",
            "laka", // r = 3
        ];
        let hexes: Vec<_> = terrains
            .iter()
            .enumerate()
            .map(|(i, terrain)| {
                let edges = match i {
                    7 => json!([0, 3, 5]),
                    18 => json!([2]),
                    23 => json!([0, 3, 5]),
                    _ => json!([]),
                };
                json!({
                    "coord": { "q": i % 6, "r": i / 6 },
                    "terenBazowy": terrain,
                    "rzekaKrawedzie": edges,
                })
            })
            .collect();
        let map: MapViewDto = serde_json::from_value(json!({
            "width": 6, "height": 4, "seed": 13732.0,
            "hexes": hexes,
            "rivers": [
                { "hexes": [{ "q": 1, "r": 1 }, { "q": 2, "r": 1 }], "kind": null },
                { "hexes": [{ "q": 5, "r": 3 }, { "q": 6, "r": 3 }, { "q": -1, "r": 0 }], "kind": "main" },
            ],
            "riverRenderPaths": [[{ "q": 1, "r": 1 }, { "q": 2, "r": 1 }], [{ "q": 0, "r": 4 }]],
        }))
        .expect("map json");
        let mut hex_state: Vec<_> = (0..24)
            .map(|_| serde_json::to_value(default_hex()).expect("default hex"))
            .collect();
        hex_state[3]["nakladka"] = json!("las");
        hex_state[5]["ulepszenie"] = json!("droga_brukowana");
        hex_state[5]["roadMask"] = json!(42);
        hex_state[9]["ulepszenia"] = json!([]);
        hex_state[9]["improvementKey"] = json!("tarasy");
        hex_state[9]["zloze"] = json!("zelazo");
        hex_state[9]["villagePresent"] = json!(true);
        hex_state[9]["terraces"] = json!(true);
        hex_state[9]["coveringImprovement"] = json!(true);
        hex_state[10]["ulepszenia"] = json!(["farma", "droga"]);
        hex_state[11]["zlozeUkryte"] = json!("Ruda żelaza — ukryte (widoczne od epoki Żelazo)");
        hex_state[12] = hex_state[10].clone();
        hex_state[14]["nakladka"] = json!("las");
        hex_state[14]["forestClearing"] = json!(true);
        hex_state[23]["roadMask"] = json!(1);
        let fog: Vec<u8> = (0..24)
            .map(|i| match i {
                0..=5 => 2,
                6..=8 | 23 => 1,
                _ => 0,
            })
            .collect();
        let frame: RenderLayersDto = serde_json::from_value(json!({
            "contractVersion": 2,
            "viewer": { "ownerId": 0, "fogActive": true },
            "turn": 7,
            "hexState": hex_state,
            "fog": { "state": fog },
            "owners": [], "cities": [], "units": [],
            "stacks": {
                "visibleIds": [], "badgeByRepId": [], "starvingRepIds": [],
                "goldDeficitRepIds": [], "vitalsByRepId": []
            },
            "sieges": [], "wonders": [],
            "territory": { "byOwner": [
                { "ownerId": 0, "hexes": [{ "q": 2, "r": 1 }, { "q": 1, "r": 2 }, { "q": 6, "r": 0 }] },
                { "ownerId": 3, "hexes": [] },
            ] },
            "overlays": {
                "cultureRange": null, "religionRange": null, "tradeRoutes": [],
                "okolica": null,
                "workerFields": [
                    { "hex": { "q": 2, "r": 1 }, "ownerId": 0 },
                    { "hex": { "q": 1, "r": 1 }, "ownerId": 0 },
                    { "hex": { "q": 5, "r": 3 }, "ownerId": 3 },
                    { "hex": { "q": 6, "r": 0 }, "ownerId": 3 },
                    { "hex": { "q": 0, "r": 0 }, "ownerId": -1 },
                    { "hex": { "q": 1, "r": 2 }, "ownerId": 0 },
                ],
                "reachable": [],
                "buildHighlight": { "kind": "foundCity", "hexes": [] },
                "selection": null, "pathRoute": null
            },
            "battle": null,
            "reveal": { "revealAllLand": false, "riverRevealKeys": [{ "q": 1, "r": 1 }] },
        }))
        .expect("frame json");
        (map, frame)
    }

    fn fixture_dir() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("frontend-v2/src/rendering/fixtures")
    }

    #[test]
    fn repeated_hexes_share_one_dict_entry_and_off_map_river_hexes_survive() {
        let (map, frame) = small_session();
        let packed = encode_session(1, &map, &frame);
        assert_eq!(packed.frame.hex_state.dict.len(), 7);
        assert_eq!(
            packed.frame.hex_state.hexes,
            [3, 0, 0, 1, 1, 42, 3, 2, 0, 0, 3, 0, 0, 4, 0, 0, 3, 0, 1, 5, 0, 8, 6, 1]
        );
        assert_eq!(packed.map.river_edges.hexes, [7, 0, 10, 1, 4, 0]);
        assert_eq!(packed.map.river_edges.dict, [vec![0, 3, 5], vec![2]]);
        assert_eq!(
            serde_json::to_value(&packed.map.rivers[1].hexes).expect("json"),
            json!([23, { "q": 6, "r": 3 }, { "q": -1, "r": 0 }]),
            "q = width must not wrap into the next row"
        );
    }

    /// The fields come back in the order of the frame, also when an owner returns after another one.
    #[test]
    fn worker_fields_are_owner_runs_and_keep_their_order() {
        let (map, mut frame) = small_session();
        assert_eq!(frame.overlays.worker_fields.len(), 6);
        let packed = encode_session(1, &map, &frame);
        assert_eq!(
            serde_json::to_value(&packed.frame.overlays.worker_fields).expect("json"),
            json!([
                { "ownerId": 0, "hexes": [8, 7] },
                { "ownerId": 3, "hexes": [23, { "q": 6, "r": 0 }] },
                { "ownerId": -1, "hexes": [0] },
                { "ownerId": 0, "hexes": [13] },
            ])
        );
        let (_, back) = decode_session(&packed).expect("decode");
        assert_eq!(back.overlays.worker_fields, frame.overlays.worker_fields);

        frame.overlays.worker_fields.clear();
        let packed = encode_session(1, &map, &frame);
        assert!(packed.frame.overlays.worker_fields.is_empty());
        assert_eq!(decode_session(&packed).expect("decode").1, frame);
    }

    #[test]
    fn unknown_format_and_bad_indices_are_named_errors() {
        let (map, frame) = small_session();
        let bad = |mutate: &dyn Fn(&mut CompactRenderSession), message: &str| {
            let mut session = encode_session(1, &map, &frame);
            mutate(&mut session);
            assert_eq!(decode_session(&session), err(message));
        };
        bad(&|s| s.format = 3, "unsupported format 3, expected 4");
        bad(&|s| s.format = 5, "unsupported format 5, expected 4");
        bad(
            &|s| s.map.rivers[0].hexes[1] = HexRef::Index(24),
            "rivers index 24 out of range",
        );
        bad(
            &|s| s.map.river_render_paths[0][0] = HexRef::Index(24),
            "riverRenderPaths index 24 out of range",
        );
        bad(
            &|s| s.frame.territory.by_owner[0].hexes[0] = HexRef::Index(24),
            "territory index 24 out of range",
        );
        bad(
            &|s| s.frame.overlays.worker_fields[3].hexes[0] = HexRef::Index(24),
            "workerFields index 24 out of range",
        );
        bad(
            &|s| s.map.river_edges.hexes[4] = 5,
            "riverEdges index 24 out of range",
        );
        bad(
            &|s| s.map.river_edges.hexes[1] = 2,
            "riverEdges dict index 2 out of range",
        );
        bad(
            &|s| s.map.river_edges.hexes.truncate(3),
            "riverEdges.hexes has an odd length",
        );
        bad(
            &|s| s.frame.hex_state.hexes[1] = 7,
            "hexState dict index 7 out of range",
        );
        bad(
            &|s| s.frame.hex_state.hexes[21] = 9,
            "hexState index 24 out of range",
        );
        bad(
            &|s| s.frame.hex_state.hexes[2] = 256,
            "hexState road mask 256 out of range",
        );
        bad(
            &|s| s.frame.hex_state.hexes.truncate(4),
            "hexState.hexes length is not a multiple of 3",
        );
        // The former layouts 2 and 3 do not even parse as layout 4.
        let good = serde_json::to_value(encode_session(1, &map, &frame)).expect("json");
        let mut old = good.clone();
        old["frame"]["hexState"] = json!([{ "i": 3, "nakladka": "las" }]);
        assert!(serde_json::from_value::<CompactRenderSession>(old).is_err());
        let mut old = good;
        old["frame"]["overlays"]["workerFields"] =
            json!([{ "hex": { "q": 2, "r": 1 }, "ownerId": 0 }]);
        assert!(serde_json::from_value::<CompactRenderSession>(old).is_err());
    }

    /// Fixtures read by `frontend-v2/src/rendering/renderPayload.test.mjs`: the full `render_session`
    /// response and the compact one for the same small session. Regenerate with
    /// `RENDER_PAYLOAD_WRITE_FIXTURES=1 cargo test -p civ-desktop render_payload`.
    #[test]
    fn frontend_fixtures_match_encoder() {
        let (map, frame) = small_session();
        let generation = 5_u64;
        let full = json!({ "sessionGeneration": generation, "map": map, "frame": frame });
        let compact =
            serde_json::to_value(encode_session(generation, &map, &frame)).expect("compact json");
        let (back_map, back_frame) =
            decode_session(&serde_json::from_value(compact.clone()).expect("compact parses"))
                .expect("decode");
        assert_eq!(back_map, map);
        assert_eq!(back_frame, frame);

        let render = |value: &serde_json::Value| {
            let mut text = serde_json::to_string_pretty(value).expect("pretty");
            text.push('\n');
            text
        };
        let dir = fixture_dir();
        let files = [
            ("render-session-full.json", render(&full)),
            ("render-session-compact.json", render(&compact)),
        ];
        if std::env::var_os("RENDER_PAYLOAD_WRITE_FIXTURES").is_some() {
            std::fs::create_dir_all(&dir).expect("fixture dir");
            for (name, text) in &files {
                std::fs::write(dir.join(name), text).expect("write fixture");
            }
        }
        for (name, text) in &files {
            let on_disk = std::fs::read_to_string(dir.join(name)).unwrap_or_else(|_| {
                panic!("missing fixture {name}; run with RENDER_PAYLOAD_WRITE_FIXTURES=1")
            });
            assert_eq!(&on_disk, text, "fixture {name} is stale");
        }
    }
}
