//! Deterministic session map generator for the session map tests
//! (R-CLAUDE-R3D-MAPA-SESJI-A): a 168 × 120 map (the web "huge" size) with
//! every base terrain, deep sea border, shallow water ring, terraces on some
//! hills, rivers and a fog pattern; plus its compact `format: 2` encoding
//! (same rules as `src-tauri/src/render_payload.rs`).
#![allow(dead_code)]

use civ_renderer::session_map::{default_hex_state, CompactSessionMap, CompactTerrain};
use civ_renderer::terrain::hash2d;
use civ_view_model as vm;

/// Map width.
pub const WIDTH: u32 = 168;
/// Map height.
pub const HEIGHT: u32 = 120;
/// Map seed.
pub const SEED: f64 = 20_261_221.0;

/// Full (uncompressed) map and frame data.
pub struct FullMap {
    pub view: vm::MapViewDto,
    pub hex_state: Vec<vm::HexDynDto>,
    pub terrain: Vec<vm::Terrain>,
    pub fog: Vec<vm::FogState>,
}

/// Compact encoding.
pub struct Compact {
    pub compact: CompactSessionMap,
}

const LAND: [vm::Terrain; 6] = [
    vm::Terrain::Laka,
    vm::Terrain::Rownina,
    vm::Terrain::Pustynia,
    vm::Terrain::Wzgorza,
    vm::Terrain::Gory,
    vm::Terrain::Polarny,
];

fn terrain_at(q: i32, r: i32, w: i32, h: i32) -> vm::Terrain {
    let edge = q.min(r).min(w - 1 - q).min(h - 1 - r);
    if edge == 0 {
        return vm::Terrain::Morze;
    }
    if edge == 1 {
        return vm::Terrain::PlytkieMorze;
    }
    // Large blobs (8 × 8 cells) so the runs compress like a real map.
    let cell = hash2d(q / 8, r / 8, 7, 1);
    if cell < 0.2 {
        return vm::Terrain::Morze;
    }
    if cell < 0.3 {
        return vm::Terrain::PlytkieMorze;
    }
    let v = hash2d(q / 3, r / 2, 7, 2);
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let i = ((v * 6.0) as usize).min(5);
    LAND[i]
}

/// The full map of `width × height`.
#[must_use]
pub fn full_map(width: u32, height: u32) -> FullMap {
    let (w, h) = (
        i32::try_from(width).unwrap(),
        i32::try_from(height).unwrap(),
    );
    let mut hexes = Vec::new();
    let mut hex_state = Vec::new();
    let mut fog = Vec::new();
    let mut terrain = Vec::new();
    for r in 0..h {
        for q in 0..w {
            let t = terrain_at(q, r, w, h);
            terrain.push(t);
            let river = q % 23 == 11 && t != vm::Terrain::Morze && t != vm::Terrain::PlytkieMorze;
            hexes.push(vm::HexStaticDto {
                coord: vm::HexCoord { q, r },
                teren_bazowy: t,
                rzeka_krawedzie: if river { vec![0, 3] } else { Vec::new() },
            });
            let mut d = default_hex_state();
            d.terraces = t == vm::Terrain::Wzgorza && hash2d(q, r, 7, 3) < 0.25;
            hex_state.push(d);
            fog.push(if q < w / 3 {
                vm::FogState::Visible
            } else if r < h / 2 {
                vm::FogState::Explored
            } else {
                vm::FogState::Unexplored
            });
        }
    }
    let rivers = vec![vm::RiverPathDto {
        hexes: (2..h - 2).map(|r| vm::HexCoord { q: 11, r }).collect(),
        kind: Some(vm::RiverKind::Main),
    }];
    FullMap {
        view: vm::MapViewDto {
            width,
            height,
            seed: SEED,
            hexes,
            rivers,
            river_render_paths: Vec::new(),
        },
        hex_state,
        terrain,
        fog,
    }
}

fn runs<T: Copy + PartialEq>(values: &[T], mut code: impl FnMut(T) -> u32) -> Vec<u32> {
    let mut out: Vec<u32> = Vec::new();
    for &v in values {
        let c = code(v);
        let n = out.len();
        if n >= 2 && out[n - 2] == c {
            out[n - 1] += 1;
        } else {
            out.extend([c, 1]);
        }
    }
    out
}

/// Compact (`format: 2`) encoding of `full`.
#[must_use]
pub fn compact(full: &FullMap) -> Compact {
    let mut dict: Vec<vm::Terrain> = Vec::new();
    let terrain_runs = runs(&full.terrain, |t| {
        let i = dict.iter().position(|d| *d == t).unwrap_or_else(|| {
            dict.push(t);
            dict.len() - 1
        });
        u32::try_from(i).unwrap()
    });
    let fog_runs = runs(&full.fog, |s| s as u32);
    let index = |i: usize| u32::try_from(i).unwrap();
    Compact {
        compact: CompactSessionMap {
            width: full.view.width,
            height: full.view.height,
            seed: full.view.seed,
            terrain: CompactTerrain {
                dict,
                runs: terrain_runs,
            },
            river_edges: full
                .view
                .hexes
                .iter()
                .enumerate()
                .filter(|(_, h)| !h.rzeka_krawedzie.is_empty())
                .map(|(i, h)| (index(i), h.rzeka_krawedzie.clone()))
                .collect(),
            rivers: full.view.rivers.clone(),
            river_render_paths: full.view.river_render_paths.clone(),
            terraces: full
                .hex_state
                .iter()
                .enumerate()
                .filter(|(_, d)| d.terraces)
                .map(|(i, _)| index(i))
                .collect(),
            fog: fog_runs,
        },
    }
}
pub mod objects;
