//! Compact `render_session` payload, `format: 2` (R-CLAUDE-RENDER-PAYLOAD-A-20261220).
//!
//! Transport-only DTO of the Tauri shell. The engine contract (`engine_command`,
//! `GetRenderMap`, `GetRenderFrame`, `rust-port/view-model`) is unchanged; this module
//! only re-encodes the already composed [`MapViewDto`] / [`RenderLayersDto`] into a form
//! without per-hex defaults (decision ECHO-ABC-20261220-D, variant B):
//!
//! * `map.terrain`: `dict` of used base terrains + `runs` = flat `[dictIndex, length, ...]`
//!   run-length encoding in `hexes` order (`r`-major, `q`-minor); `coord` is derived from
//!   the index (`hexes[i].coord == (i % width, i / width)`, contract §1.4);
//! * `map.riverEdges`: sparse `[hexIndex, [edges]]` for hexes with a non-empty
//!   `rzekaKrawedzie`;
//! * `frame.hexState`: sparse list of `{ "i": hexIndex, ...fields != default }`;
//! * `frame.hexOverlays`: `[nakladka, [hexIndex, ...]]` for the hexes whose ONLY non-default field is a
//!   deposit overlay (clay, horses; hundreds to thousands per map), so they are not listed in `hexState`
//!   (keeps the response within its size limit); omitted when empty;
//! * `frame.fog`: flat run-length `[state, length, ...]`;
//! * remaining frame layers (`viewer`, `turn`, `owners`, `cities`, ...) unchanged.
//!
//! Decoding (`decode_*`) restores the full DTOs bit-for-bit; it is the Rust reference for
//! the frontend decoder (part B).

use civ_view_model::map::FogRevealDto;
use civ_view_model::{
    BattleViewDto, CityViewDto, FogState, FogViewDto, HexCoord, HexDynDto, HexStaticDto,
    MapViewDto, Nakladka, OverlaysViewDto, OwnerViewDto, PlacedWonderDto, RenderLayersDto,
    RiverPathDto, SiegeViewDto, StackViewDto, Terrain, TerritoryViewDto, Ulepszenie, UnitViewDto,
    ViewerDto,
};
use serde::{Deserialize, Serialize};

/// Value of the `format` field of the compact response.
pub const COMPACT_FORMAT: u32 = 2;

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

/// Compact response of `render_session` with `format: 2`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactRenderSession {
    /// Always [`COMPACT_FORMAT`].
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
    /// Sparse `[hexIndex, edges]` for hexes with non-empty `rzekaKrawedzie`.
    pub river_edges: Vec<(u32, Vec<u8>)>,
    /// `MapViewDto.rivers`.
    pub rivers: Vec<RiverPathDto>,
    /// `MapViewDto.riverRenderPaths`.
    pub river_render_paths: Vec<Vec<HexCoord>>,
}

/// One sparse `hexState` entry: only fields different from the default hex.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SparseHex {
    /// Index into `map.hexes`.
    pub i: u32,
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
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub village_present: bool,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub terraces: bool,
    /// Omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub covering_improvement: bool,
    /// Omitted when `0`.
    #[serde(default, skip_serializing_if = "is_zero")]
    pub road_mask: u8,
}

fn is_false(value: &bool) -> bool {
    !*value
}

fn is_zero(value: &u8) -> bool {
    *value == 0
}

/// Compact form of [`RenderLayersDto`]: `hexState` sparse, `fog` run-length encoded.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompactFrame {
    /// `contractVersion` of the view model.
    pub contract_version: u16,
    /// The viewer.
    pub viewer: ViewerDto,
    /// `PlayableState.turn`.
    pub turn: u32,
    /// Hexes different from the default hex, except those listed in `hex_overlays`.
    pub hex_state: Vec<SparseHex>,
    /// Hexes that differ from the default hex only by a deposit overlay: `[nakladka, [hexIndex, ...]]`,
    /// indices strictly ascending, groups in the order of their first hex.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hex_overlays: Vec<(Nakladka, Vec<u32>)>,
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
    pub territory: TerritoryViewDto,
    /// Overlays.
    pub overlays: OverlaysViewDto,
    /// Battle.
    pub battle: Option<BattleViewDto>,
    /// Fog reveal options, omitted when `None` (as in [`RenderLayersDto`]).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reveal: Option<FogRevealDto>,
}

fn is_default_hex(hex: &HexDynDto) -> bool {
    hex.nakladka == Nakladka::Brak && is_default_beside_overlay(hex)
}

/// The overlays of `hex_overlays`: every `Nakladka` except `brak` and the forest.
fn is_deposit_overlay(overlay: Nakladka) -> bool {
    !matches!(overlay, Nakladka::Brak | Nakladka::Las)
}

/// Every field except `nakladka` has its default value.
fn is_default_beside_overlay(hex: &HexDynDto) -> bool {
    hex.ulepszenie == Ulepszenie::Brak
        && hex.ulepszenia.is_none()
        && hex.improvement_key.is_none()
        && hex.zloze.is_none()
        && !hex.village_present
        && !hex.terraces
        && !hex.covering_improvement
        && hex.road_mask == 0
}

pub(crate) fn default_hex() -> HexDynDto {
    HexDynDto {
        nakladka: Nakladka::Brak,
        ulepszenie: Ulepszenie::Brak,
        ulepszenia: None,
        improvement_key: None,
        zloze: None,
        village_present: false,
        terraces: false,
        covering_improvement: false,
        road_mask: 0,
    }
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
    let river_edges = map
        .hexes
        .iter()
        .enumerate()
        .filter(|(_, hex)| !hex.rzeka_krawedzie.is_empty())
        .map(|(index, hex)| (index_u32(index), hex.rzeka_krawedzie.clone()))
        .collect();
    CompactMap {
        width: map.width,
        height: map.height,
        seed: map.seed,
        terrain: CompactTerrain { dict, runs },
        river_edges,
        rivers: map.rivers.clone(),
        river_render_paths: map.river_render_paths.clone(),
    }
}

/// Decodes the compact map back into the full [`MapViewDto`].
///
/// # Errors
/// Returns [`DecodeError`] for runs that do not cover exactly `width * height` hexes, a
/// dictionary index out of range or a river edge entry out of range.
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
    for (index, edges) in &map.river_edges {
        let Some(hex) = hexes.get_mut(*index as usize) else {
            return err(format!("riverEdges index {index} out of range"));
        };
        hex.rzeka_krawedzie = edges.clone();
    }
    Ok(MapViewDto {
        width: map.width,
        height: map.height,
        seed: map.seed,
        hexes,
        rivers: map.rivers.clone(),
        river_render_paths: map.river_render_paths.clone(),
    })
}

/// Encodes the dynamic layers into their compact form.
#[must_use]
pub fn encode_frame(frame: &RenderLayersDto) -> CompactFrame {
    let mut hex_state = Vec::new();
    let mut hex_overlays: Vec<(Nakladka, Vec<u32>)> = Vec::new();
    for (index, hex) in frame.hex_state.iter().enumerate() {
        if is_default_hex(hex) {
            continue;
        }
        if is_deposit_overlay(hex.nakladka) && is_default_beside_overlay(hex) {
            match hex_overlays.iter_mut().find(|(o, _)| *o == hex.nakladka) {
                Some((_, indices)) => indices.push(index_u32(index)),
                None => hex_overlays.push((hex.nakladka, vec![index_u32(index)])),
            }
            continue;
        }
        hex_state.push(SparseHex {
            i: index_u32(index),
            nakladka: (hex.nakladka != Nakladka::Brak).then_some(hex.nakladka),
            ulepszenie: (hex.ulepszenie != Ulepszenie::Brak).then_some(hex.ulepszenie),
            ulepszenia: hex.ulepszenia.clone(),
            improvement_key: hex.improvement_key.clone(),
            zloze: hex.zloze.clone(),
            village_present: hex.village_present,
            terraces: hex.terraces,
            covering_improvement: hex.covering_improvement,
            road_mask: hex.road_mask,
        });
    }
    CompactFrame {
        contract_version: frame.contract_version,
        viewer: frame.viewer,
        turn: frame.turn,
        hex_state,
        hex_overlays,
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
        territory: frame.territory.clone(),
        overlays: frame.overlays.clone(),
        battle: frame.battle.clone(),
        reveal: frame.reveal.clone(),
    }
}

/// Decodes the compact layers back into the full [`RenderLayersDto`]; `cells` is
/// `width * height` of the matching map.
///
/// # Errors
/// Returns [`DecodeError`] for an out-of-range / unordered sparse index, an unknown fog
/// code or fog runs that do not cover exactly `cells` hexes.
pub fn decode_frame(frame: &CompactFrame, cells: usize) -> Result<RenderLayersDto, DecodeError> {
    let mut hex_state: Vec<HexDynDto> = vec![default_hex(); cells];
    let mut previous: Option<u32> = None;
    for entry in &frame.hex_state {
        if previous.is_some_and(|last| entry.i <= last) {
            return err("hexState indices are not strictly ascending");
        }
        previous = Some(entry.i);
        let Some(slot) = hex_state.get_mut(entry.i as usize) else {
            return err(format!("hexState index {} out of range", entry.i));
        };
        *slot = HexDynDto {
            nakladka: entry.nakladka.unwrap_or(Nakladka::Brak),
            ulepszenie: entry.ulepszenie.unwrap_or(Ulepszenie::Brak),
            ulepszenia: entry.ulepszenia.clone(),
            improvement_key: entry.improvement_key.clone(),
            zloze: entry.zloze.clone(),
            village_present: entry.village_present,
            terraces: entry.terraces,
            covering_improvement: entry.covering_improvement,
            road_mask: entry.road_mask,
        };
    }
    for (overlay, indices) in &frame.hex_overlays {
        if !is_deposit_overlay(*overlay) {
            return err("hexOverlays lists an overlay that is not a deposit");
        }
        let mut previous: Option<u32> = None;
        for &index in indices {
            if previous.is_some_and(|last| index <= last) {
                return err("hexOverlays indices are not strictly ascending");
            }
            previous = Some(index);
            let Some(slot) = hex_state.get_mut(index as usize) else {
                return err(format!("hexOverlays index {index} out of range"));
            };
            if !is_default_hex(slot) {
                return err(format!("hexOverlays index {index} is already set"));
            }
            slot.nakladka = *overlay;
        }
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
        territory: frame.territory.clone(),
        overlays: frame.overlays.clone(),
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
        format: COMPACT_FORMAT,
        session_generation,
        map: encode_map(map),
        frame: encode_frame(frame),
    }
}

/// Decodes the whole compact response into the full DTO pair.
///
/// # Errors
/// Returns [`DecodeError`] for a wrong `format` or any malformed part.
pub fn decode_session(
    session: &CompactRenderSession,
) -> Result<(MapViewDto, RenderLayersDto), DecodeError> {
    if session.format != COMPACT_FORMAT {
        return err(format!("unsupported format {}", session.format));
    }
    let map = decode_map(&session.map)?;
    let frame = decode_frame(&session.frame, map.hexes.len())?;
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
                    23 => json!([2]),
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
            "rivers": [{ "hexes": [{ "q": 1, "r": 1 }, { "q": 2, "r": 1 }], "kind": null }],
            "riverRenderPaths": [[{ "q": 1, "r": 1 }, { "q": 2, "r": 1 }]],
        }))
        .expect("map json");
        let mut hex_state: Vec<_> = (0..24)
            .map(|_| serde_json::to_value(default_hex()).expect("default hex"))
            .collect();
        hex_state[3]["nakladka"] = json!("las");
        // Overlay-only deposits (`hexOverlays`) and one deposit on a hex with a road (stays in `hexState`).
        hex_state[5]["nakladka"] = json!("zloze_konia");
        hex_state[12]["nakladka"] = json!("zloze_gliny");
        hex_state[14]["nakladka"] = json!("zloze_konia");
        hex_state[15]["nakladka"] = json!("zloze_gliny");
        hex_state[5]["ulepszenie"] = json!("droga_brukowana");
        hex_state[5]["roadMask"] = json!(42);
        hex_state[9]["ulepszenia"] = json!([]);
        hex_state[9]["improvementKey"] = json!("tarasy");
        hex_state[9]["zloze"] = json!("zelazo");
        hex_state[9]["villagePresent"] = json!(true);
        hex_state[9]["terraces"] = json!(true);
        hex_state[9]["coveringImprovement"] = json!(true);
        hex_state[10]["ulepszenia"] = json!(["farma", "droga"]);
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
            "territory": { "byOwner": [] },
            "overlays": {
                "cultureRange": null, "religionRange": null, "tradeRoutes": [],
                "okolica": null, "workerFields": [], "reachable": [],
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

    /// Fixtures read by `frontend-v2/src/rendering/renderPayload.test.mjs`: the full `render_session`
    /// response and the compact (`format: 2`) one for the same small session. Regenerate with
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
        assert_eq!(
            compact["frame"]["hexOverlays"],
            json!([["zloze_gliny", [12, 15]], ["zloze_konia", [14]]])
        );

        let malformed = |overlays: serde_json::Value| {
            let mut value = compact.clone();
            value["frame"]["hexOverlays"] = overlays;
            decode_session(&serde_json::from_value(value).expect("compact parses"))
                .expect_err("malformed hexOverlays")
                .0
        };
        assert!(malformed(json!([["las", [12]]])).contains("not a deposit"));
        assert!(malformed(json!([["zloze_gliny", [15, 12]]])).contains("ascending"));
        assert!(malformed(json!([["zloze_gliny", [24]]])).contains("out of range"));
        assert!(malformed(json!([["zloze_gliny", [3]]])).contains("already set"));
        assert!(
            malformed(json!([["zloze_gliny", [12]], ["zloze_konia", [12]]]))
                .contains("already set")
        );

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
