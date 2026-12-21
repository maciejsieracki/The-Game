//! Session map adapter, CPU part (R-CLAUDE-R3D-MAPA-SESJI-A): compact
//! `render_session` (format 2) → full DTO → terrain scene, without a GPU.
//!
//! The fixture is the deterministic 168 × 120 generator of
//! `tests/fixtures/session_map/mod.rs`, encoded exactly like
//! `src-tauri/src/render_payload.rs` (terrain dict + runs, sparse terraces,
//! fog runs).

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use civ_renderer::session_map::{
    build_chunks, build_session_terrain, decode_fog, decode_terrain, map_view,
    session_terrain_data, CompactTerrain, SessionMapError, C3_CHUNK_MAX_HEXES,
    C3_CHUNK_MAX_HEXES_LARGE,
};
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::{pick_hex, terrain, terrain_data};
use civ_view_model as vm;

#[test]
fn compact_decodes_to_the_full_dto_terrain_data() {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full);
    // Compact really is compact: far fewer runs than hexes.
    assert!(compact.compact.terrain.runs.len() / 2 < full.terrain.len() / 2);
    let view = map_view(&compact.compact).expect("map view");
    assert_eq!(view, full.view);
    let from_full = terrain_data(&full.view, &full.hex_state).expect("full");
    let from_compact = session_terrain_data(&compact.compact).expect("compact");
    assert_eq!(from_compact, from_full);
    let fog = decode_fog(fixture::WIDTH, fixture::HEIGHT, &compact.compact.fog).expect("fog");
    assert_eq!(fog, full.fog);
}

#[test]
fn terrain_type_matches_dto_on_selected_hexes() {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full);
    let st = build_session_terrain(&compact.compact, MapDetailQuality::High).expect("build");
    let w = fixture::WIDTH as usize;
    let picks: Vec<usize> = vec![
        0,
        1,
        w - 1,
        w,
        5 * w + 7,
        60 * w + 84,
        77 * w + 100,
        full.terrain.len() - 1,
    ]
    .into_iter()
    .chain((0..full.terrain.len()).step_by(997))
    .collect();
    for i in picks {
        let coord = vm::HexCoord {
            q: i32::try_from(i % w).unwrap(),
            r: i32::try_from(i / w).unwrap(),
        };
        let expected = full.terrain[i];
        let decoded = &st.data.hexes[i];
        assert_eq!(decoded.coord, pick_hex(coord), "coord of hex {i}");
        assert_eq!(decoded.terrain, terrain(expected), "terrain of hex {i}");
        let layer = st
            .scene
            .prisms
            .iter()
            .find(|(_, l)| l.hexes.contains(&pick_hex(coord)))
            .map(|(t, _)| *t);
        assert_eq!(layer, Some(terrain(expected)), "prism layer of hex {i}");
    }
    let instances: usize = st.scene.prisms.iter().map(|(_, l)| l.matrices.len()).sum();
    assert_eq!(instances, full.terrain.len(), "one prism per hex");
}

#[test]
fn chunks_follow_web_c3_slices() {
    let n = (fixture::WIDTH * fixture::HEIGHT) as usize; // 20 160 > 20 000
    let chunks = build_chunks(n);
    assert_eq!(chunks.len(), n.div_ceil(C3_CHUNK_MAX_HEXES_LARGE));
    assert_eq!(chunks.first(), Some(&(0..2000)));
    assert_eq!(chunks.last().map(|r| r.end), Some(n));
    assert_eq!(build_chunks(40 * 30).len(), 1);
    assert_eq!(
        build_chunks(20_000).len(),
        20_000usize.div_ceil(C3_CHUNK_MAX_HEXES)
    );
    assert!(build_chunks(0).is_empty());
}

#[test]
fn defective_compact_payloads_are_rejected() {
    let t = |dict: Vec<vm::Terrain>, runs: Vec<u32>| CompactTerrain { dict, runs };
    assert!(matches!(
        decode_terrain(0, 4, &t(vec![vm::Terrain::Morze], vec![0, 0])),
        Err(SessionMapError::InvalidSize { .. })
    ));
    assert_eq!(
        decode_terrain(2, 2, &t(vec![vm::Terrain::Morze], vec![0, 4, 1])),
        Err(SessionMapError::OddRuns("map.terrain"))
    );
    assert!(matches!(
        decode_terrain(2, 2, &t(vec![vm::Terrain::Morze], vec![1, 4])),
        Err(SessionMapError::DictIndex { index: 1, len: 1 })
    ));
    assert!(matches!(
        decode_terrain(2, 2, &t(vec![vm::Terrain::Morze], vec![0, 3])),
        Err(SessionMapError::Coverage { actual: 3, .. })
    ));
    assert!(matches!(
        decode_terrain(2, 2, &t(vec![vm::Terrain::Morze], vec![0, 5])),
        Err(SessionMapError::Coverage { actual: 5, .. })
    ));
    assert_eq!(
        decode_terrain(2, 2, &t(vec![vm::Terrain::Morze], vec![0, 0, 0, 4])),
        Err(SessionMapError::EmptyRun("map.terrain"))
    );
    assert_eq!(decode_fog(2, 2, &[3, 4]), Err(SessionMapError::FogState(3)));
    let full = fixture::full_map(4, 3);
    let mut bad = fixture::compact(&full).compact;
    bad.terraces.push(12);
    assert!(matches!(
        session_terrain_data(&bad),
        Err(SessionMapError::HexIndex { index: 12, .. })
    ));
}
