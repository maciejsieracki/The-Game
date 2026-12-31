//! `session_map` (R-CLAUDE-R3D-MAPA-SESJI-A): the whole session map of the
//! compact `render_session` response (argument `format: 2`, wire layout 4,
//! R-CLAUDE-RENDER-PAYLOAD-A, `src-tauri/src/render_payload.rs`) turned into the
//! renderer's terrain scene.
//!
//! The compact payload carries the static map as columns (terrain dictionary +
//! run-length runs in `hexes` order, `r`-major / `q`-minor, so
//! `coord == (i % width, i / width)`, contract §1.4), a sparse `hexState`
//! (only hexes that differ from the default hex) and a run-length fog. This
//! module decodes exactly the parts the terrain needs into the full view-model
//! DTOs ([`vm::MapViewDto`], [`vm::HexDynDto`]) and reuses the existing
//! adapter [`crate::view::terrain_data`] → [`crate::terrain::build_terrain`],
//! so there is one DTO → terrain path for small and large maps.
//!
//! The renderer crate depends only on `civ-view-model` (no `serde`); the
//! transport struct lives in `src-tauri`, so [`CompactSessionMap`] mirrors its
//! fields as plain Rust data. The caller (the native window, part B) fills it
//! from the deserialized response.
//!
//! How the web handles a large map (pin `07d2fbd72`, `render/scene.ts`):
//! - geometry is NOT split spatially: every terrain type is one
//!   `THREE.InstancedMesh` over the whole map (`scene.ts:1788`), relief solids
//!   one `InstancedMesh` per variant (`scene.ts:1866-1883`); the Rust
//!   [`crate::terrain::TerrainScene`] has the same per-type / per-variant
//!   layers, drawn as one instanced batch each ([`crate::gpu`]);
//! - "chunks" in the web are the C3 time slices of the build loop
//!   (`scene.ts:1454-1466, 2212-2219, 2671-2685`): porcje of
//!   `C3_CHUNK_MAX_HEXES = 1200` hexes, `2000` above 20 000 hexes, in
//!   `Object.values(map.hexes)` order, with a frame yield in between. They
//!   change no output (same order, same result); [`build_chunks`] reproduces
//!   the slicing so the progressive build of part B can follow it.

pub mod objects;
pub mod rivers;

use std::ops::Range;

use civ_view_model as vm;

use crate::terrain::{build_terrain, MapDetailQuality, TerrainScene};
use crate::view::{terrain_data, FogSets, TerrainData, ViewAdapterError};

/// `C3_CHUNK_MAX_HEXES` (`scene.ts:1466`).
pub const C3_CHUNK_MAX_HEXES: usize = 1200;
/// Chunk size above [`C3_LARGE_MAP_HEXES`] (`scene.ts:2219`).
pub const C3_CHUNK_MAX_HEXES_LARGE: usize = 2000;
/// `hexCount > 20000` threshold of `scene.ts:2219`.
pub const C3_LARGE_MAP_HEXES: usize = 20_000;

/// `map.terrain` of the compact payload: dictionary + runs.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CompactTerrain {
    /// Distinct terrains in first-seen order.
    pub dict: Vec<vm::Terrain>,
    /// Flat `[dictIndex, runLength, ...]` covering all `width * height` hexes.
    pub runs: Vec<u32>,
}

/// The parts of the compact `render_session` response the session map needs.
#[derive(Debug, Clone, PartialEq)]
pub struct CompactSessionMap {
    /// `map.width`.
    pub width: u32,
    /// `map.height`.
    pub height: u32,
    /// `map.seed`.
    pub seed: f64,
    /// `map.terrain`.
    pub terrain: CompactTerrain,
    /// `map.riverEdges`: sparse `(hexIndex, edges)`.
    pub river_edges: Vec<(u32, Vec<u8>)>,
    /// `map.rivers`.
    pub rivers: Vec<vm::RiverPathDto>,
    /// `map.riverRenderPaths`.
    pub river_render_paths: Vec<Vec<vm::HexCoord>>,
    /// Indices of the sparse `frame.hexState` entries with `terraces: true`
    /// (the only `HexDynDto` field the terrain build reads).
    pub terraces: Vec<u32>,
    /// `frame.fog`: flat `[state, runLength, ...]`, states `0/1/2`.
    pub fog: Vec<u32>,
}

/// A compact payload the decoder rejects (never produced by the encoder).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SessionMapError {
    /// `width * height` is zero or does not fit `usize` / `i32` coordinates.
    InvalidSize {
        /// `map.width`.
        width: u32,
        /// `map.height`.
        height: u32,
    },
    /// A run list with an odd number of values.
    OddRuns(&'static str),
    /// A terrain run refers past the dictionary.
    DictIndex {
        /// The index.
        index: u32,
        /// Dictionary length.
        len: usize,
    },
    /// A zero-length run.
    EmptyRun(&'static str),
    /// Runs covering a different number of hexes than `width * height`.
    Coverage {
        /// Field.
        field: &'static str,
        /// `width * height`.
        expected: usize,
        /// Hexes covered by the runs.
        actual: usize,
    },
    /// A fog state other than `0/1/2`.
    FogState(u32),
    /// A sparse hex index outside the map.
    HexIndex {
        /// Field.
        field: &'static str,
        /// The index.
        index: u32,
    },
    /// The view adapter rejected the decoded DTO.
    Adapter(ViewAdapterError),
}

impl std::fmt::Display for SessionMapError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::InvalidSize { width, height } => write!(f, "invalid map size {width}x{height}"),
            Self::OddRuns(field) => write!(f, "{field}: odd number of run values"),
            Self::DictIndex { index, len } => {
                write!(f, "map.terrain: dictionary index {index} >= {len}")
            }
            Self::EmptyRun(field) => write!(f, "{field}: zero-length run"),
            Self::Coverage {
                field,
                expected,
                actual,
            } => write!(f, "{field}: runs cover {actual} hexes, expected {expected}"),
            Self::FogState(s) => write!(f, "frame.fog: unknown state {s}"),
            Self::HexIndex { field, index } => write!(f, "{field}: hex index {index} out of range"),
            Self::Adapter(e) => write!(f, "view adapter: {e}"),
        }
    }
}

impl std::error::Error for SessionMapError {}

impl From<ViewAdapterError> for SessionMapError {
    fn from(e: ViewAdapterError) -> Self {
        Self::Adapter(e)
    }
}

/// `width * height`, checked (non-zero, coordinates fit `i32`).
///
/// # Errors
///
/// [`SessionMapError::InvalidSize`].
pub fn hex_count(width: u32, height: u32) -> Result<usize, SessionMapError> {
    let bad = SessionMapError::InvalidSize { width, height };
    if width == 0 || height == 0 || i32::try_from(width).is_err() || i32::try_from(height).is_err()
    {
        return Err(bad);
    }
    usize::try_from(u64::from(width) * u64::from(height)).map_err(|_| bad)
}

fn expand_runs<T: Copy>(
    field: &'static str,
    runs: &[u32],
    expected: usize,
    mut value: impl FnMut(u32) -> Result<T, SessionMapError>,
) -> Result<Vec<T>, SessionMapError> {
    if !runs.len().is_multiple_of(2) {
        return Err(SessionMapError::OddRuns(field));
    }
    let mut out = Vec::with_capacity(expected);
    for pair in runs.as_chunks::<2>().0 {
        let v = value(pair[0])?;
        let len = usize::try_from(pair[1]).unwrap_or(usize::MAX);
        if len == 0 {
            return Err(SessionMapError::EmptyRun(field));
        }
        if len > expected - out.len() {
            return Err(SessionMapError::Coverage {
                field,
                expected,
                actual: out.len().saturating_add(len),
            });
        }
        out.extend(std::iter::repeat_n(v, len));
    }
    if out.len() != expected {
        return Err(SessionMapError::Coverage {
            field,
            expected,
            actual: out.len(),
        });
    }
    Ok(out)
}

/// Terrain of every hex, in `hexes` order.
///
/// # Errors
///
/// [`SessionMapError`] for a size, dictionary or coverage defect.
pub fn decode_terrain(
    width: u32,
    height: u32,
    terrain: &CompactTerrain,
) -> Result<Vec<vm::Terrain>, SessionMapError> {
    let n = hex_count(width, height)?;
    expand_runs("map.terrain", &terrain.runs, n, |i| {
        terrain
            .dict
            .get(usize::try_from(i).unwrap_or(usize::MAX))
            .copied()
            .ok_or(SessionMapError::DictIndex {
                index: i,
                len: terrain.dict.len(),
            })
    })
}

/// Fog state of every hex, in `hexes` order.
///
/// # Errors
///
/// [`SessionMapError`] for a size, state or coverage defect.
pub fn decode_fog(
    width: u32,
    height: u32,
    fog: &[u32],
) -> Result<Vec<vm::FogState>, SessionMapError> {
    let n = hex_count(width, height)?;
    expand_runs("frame.fog", fog, n, |s| match s {
        0 => Ok(vm::FogState::Unexplored),
        1 => Ok(vm::FogState::Explored),
        2 => Ok(vm::FogState::Visible),
        other => Err(SessionMapError::FogState(other)),
    })
}

/// `hexes[i].coord` (contract §1.4).
fn coord_of(i: usize, width: usize) -> vm::HexCoord {
    vm::HexCoord {
        q: i32::try_from(i % width).unwrap_or(i32::MAX),
        r: i32::try_from(i / width).unwrap_or(i32::MAX),
    }
}

/// The full [`vm::MapViewDto`] of the compact map.
///
/// # Errors
///
/// [`SessionMapError`] for a defective terrain column or river edge index.
pub fn map_view(map: &CompactSessionMap) -> Result<vm::MapViewDto, SessionMapError> {
    let terrain = decode_terrain(map.width, map.height, &map.terrain)?;
    let width = usize::try_from(map.width).unwrap_or(usize::MAX);
    let mut hexes: Vec<vm::HexStaticDto> = terrain
        .into_iter()
        .enumerate()
        .map(|(i, t)| vm::HexStaticDto {
            coord: coord_of(i, width),
            teren_bazowy: t,
            rzeka_krawedzie: Vec::new(),
        })
        .collect();
    for (index, edges) in &map.river_edges {
        let hex = hexes
            .get_mut(usize::try_from(*index).unwrap_or(usize::MAX))
            .ok_or(SessionMapError::HexIndex {
                field: "map.riverEdges",
                index: *index,
            })?;
        hex.rzeka_krawedzie.clone_from(edges);
    }
    Ok(vm::MapViewDto {
        width: map.width,
        height: map.height,
        seed: map.seed,
        hexes,
        rivers: map.rivers.clone(),
        river_render_paths: map.river_render_paths.clone(),
    })
}

/// The default hex of the compact encoder (`render_payload.rs::default_hex`).
#[must_use]
pub fn default_hex_state() -> vm::HexDynDto {
    vm::HexDynDto {
        nakladka: vm::Nakladka::Brak,
        ulepszenie: vm::Ulepszenie::Brak,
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

/// `hexState` restricted to what the terrain reads: default hexes with
/// `terraces` set from [`CompactSessionMap::terraces`].
///
/// # Errors
///
/// [`SessionMapError`] for a bad size or terrace index.
pub fn terrain_hex_state(map: &CompactSessionMap) -> Result<Vec<vm::HexDynDto>, SessionMapError> {
    let n = hex_count(map.width, map.height)?;
    let mut out = vec![default_hex_state(); n];
    for &i in &map.terraces {
        out.get_mut(usize::try_from(i).unwrap_or(usize::MAX))
            .ok_or(SessionMapError::HexIndex {
                field: "frame.hexState",
                index: i,
            })?
            .terraces = true;
    }
    Ok(out)
}

/// Web C3 build slices (`scene.ts:2219`): consecutive ranges of hex indices.
#[must_use]
pub fn build_chunks(hex_count: usize) -> Vec<Range<usize>> {
    let size = if hex_count > C3_LARGE_MAP_HEXES {
        C3_CHUNK_MAX_HEXES_LARGE
    } else {
        C3_CHUNK_MAX_HEXES
    };
    (0..hex_count)
        .step_by(size)
        .map(|start| start..(start + size).min(hex_count))
        .collect()
}

/// The decoded session map and its terrain scene.
#[derive(Debug, Clone)]
pub struct SessionTerrain {
    /// Terrain input data (owned).
    pub data: TerrainData,
    /// The built scene (per-type instanced layers, like the web).
    pub scene: TerrainScene,
    /// Web C3 build slices of this map.
    pub chunks: Vec<Range<usize>>,
}

/// Compact payload → [`TerrainData`] (through [`crate::view::terrain_data`]).
///
/// # Errors
///
/// [`SessionMapError`].
pub fn session_terrain_data(map: &CompactSessionMap) -> Result<TerrainData, SessionMapError> {
    let view = map_view(map)?;
    let state = terrain_hex_state(map)?;
    Ok(terrain_data(&view, &state)?)
}

/// Compact payload → terrain scene of the whole map.
///
/// # Errors
///
/// [`SessionMapError`].
pub fn build_session_terrain(
    map: &CompactSessionMap,
    detail: MapDetailQuality,
) -> Result<SessionTerrain, SessionMapError> {
    let data = session_terrain_data(map)?;
    let scene = build_terrain(&data.input(detail));
    let chunks = build_chunks(data.hexes.len());
    Ok(SessionTerrain {
        data,
        scene,
        chunks,
    })
}

/// Fog of the compact payload (`frame.fog`, RLE) as the renderer fog sets
/// ([`FogSets::from_dto`], `refreshFog` of `main.ts:13475-13520`): the input
/// of `setFog` for the session map (R-CLAUDE-R3D-MGLA-WOJNY-A).
///
/// # Errors
///
/// [`SessionMapError`] for a defective fog or terrain column.
pub fn session_fog_sets(
    map: &CompactSessionMap,
    fog_active: bool,
) -> Result<FogSets, SessionMapError> {
    let view = map_view(map)?;
    let state = decode_fog(map.width, map.height, &map.fog)?;
    Ok(FogSets::from_dto(
        &view,
        &vm::FogViewDto { state },
        fog_active,
    )?)
}
