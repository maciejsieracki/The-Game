//! Engine → DTO → renderer: `hideDecorAtHex` on improvement hexes
//! (R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223, pin `07d2fbd72`,
//! `main.ts:16877-16946`). The improvements are put into the engine state,
//! the frame comes from the engine producer, the scene from the renderer.

use std::collections::HashSet;

use civ_client::{FrameInputs, MapDetailQuality, MapScene, MapStatic, MapUiState};
use civ_engine::domain::auto_improvements::{
    relief_preserving::preserves_hill_relief, ULEPSZENIA_ZYWNOSCIOWE,
};
use civ_engine::domain::improvement_build::is_improvement_blocked_on_forest;
use civ_engine::domain::playable::{
    PlayableHexImprovement, PlayableState, PlayableTerrain, PlayableTile,
};
use civ_engine::domain::render_frame::{render_map, session_render_frame, RenderUiParams};
use civ_engine::domain::start_position::Overlay;
use civ_engine::domain::types::PositionDto;
use civ_engine::{PlayableGame, StartGameParams};
use civ_renderer::models::improvements::Nakladka;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::{zero_matrix, Terrain};
use civ_renderer::terrain::TerrainScene;
use civ_renderer::view::{self, improvement_hides_decor};

/// Test hexes on one row, two apart, all with untouched hill neighbours.
const TARASY: (i32, i32) = (4, 6);
const DROGA: (i32, i32) = (6, 6);
const OWCE: (i32, i32) = (8, 6);
const KOPALNIA: (i32, i32) = (10, 6);
const FARMA_LAS: (i32, i32) = (12, 6);
const TARTAK_LAS: (i32, i32) = (14, 6);
const GOLE: (i32, i32) = (16, 6);

fn position((q, r): (i32, i32)) -> PositionDto {
    PositionDto::new(u16::try_from(q).unwrap(), u16::try_from(r).unwrap())
}

fn state_with_hills() -> PlayableState {
    let game = PlayableGame::new_with_fixture_map(StartGameParams::default()).expect("game");
    let mut state = game.state().clone();
    // The fixture map is only a few hexes wide: a 20 x 9 one of plains with a
    // strip of hills (the capital stays on (1, 1)).
    (state.map.width, state.map.height) = (20, 9);
    state.map.tiles = (0..9)
        .flat_map(|r| (0..20).map(move |q| (q, r)))
        .map(|(q, r)| PlayableTile {
            position: position((q, r)),
            terrain: if (q, r) == FARMA_LAS || (q, r) == TARTAK_LAS {
                PlayableTerrain::Forest
            } else if (3..=17).contains(&q) && (5..=7).contains(&r) {
                PlayableTerrain::Hills
            } else {
                PlayableTerrain::Plains
            },
            passable: true,
        })
        .collect();
    state.map.improvements.clear();
    state
}

fn put(state: &mut PlayableState, hex: (i32, i32), keys: &[&str]) {
    state.map.improvements.push(PlayableHexImprovement {
        position: position(hex),
        ulepszenie: None,
        ulepszenia: Some(keys.iter().map(|k| (*k).to_owned()).collect()),
    });
}

/// Engine frame of `state` as renderer inputs, and its city + wonder hexes.
fn inputs_of(state: PlayableState) -> (MapStatic, FrameInputs, HashSet<HexCoord>) {
    let map = render_map(&state).expect("map");
    let mut game = PlayableGame::from_state(state);
    let layers = session_render_frame(&mut game, None, &RenderUiParams::default()).expect("frame");
    let statik = MapStatic::from_dto(&map).expect("static map");
    let inputs = FrameInputs::from_dto(&statik, &layers, &MapUiState::WEB_INITIAL, false)
        .expect("frame inputs");
    let centres = layers
        .cities
        .iter()
        .map(|c| view::pick_hex(c.hex))
        .chain(layers.wonders.iter().map(|w| view::pick_hex(w.hex)))
        .collect();
    (statik, inputs, centres)
}

/// Matrices of the hill / mountain solids on `(q, r)`.
fn solids(scene: &TerrainScene, (q, r): (i32, i32)) -> Vec<[f32; 16]> {
    scene
        .gora
        .iter()
        .chain(&scene.wzgorze)
        .flat_map(|l| l.matrices.iter().zip(&l.hexes))
        .filter(|(_, h)| **h == HexCoord::new(q, r))
        .map(|(m, _)| *m)
        .collect()
}

#[test]
fn engine_improvements_hide_solids_of_their_hex_only() {
    // One scene through the whole session, as the 3D window keeps it: first
    // the bare hills, then the frame with the improvements built.
    let (statik, first, _) = inputs_of(state_with_hills());
    let mut scene = MapScene::new(&statik, &first, MapDetailQuality::High);
    scene.apply(&first).expect("apply");
    let bare = scene.terrain().clone();
    let mut state = state_with_hills();
    put(&mut state, TARASY, &["tarasy"]);
    put(&mut state, DROGA, &["droga"]);
    put(&mut state, OWCE, &["owce"]);
    put(&mut state, KOPALNIA, &["kopalnia_miedzi"]);
    put(&mut state, FARMA_LAS, &["farma"]);
    put(&mut state, TARTAK_LAS, &["tartak"]);
    let (_, second, centres) = inputs_of(state);
    scene.apply(&second).expect("apply");

    let mut want = centres;
    want.extend([TARASY, DROGA, FARMA_LAS].map(|(q, r)| HexCoord::new(q, r)));
    assert_eq!(scene.terrain().decor_hidden(), &want);

    for h in [TARASY, DROGA] {
        assert_eq!(solids(&bare, h).len(), 1, "a hill before: {h:?}");
        assert_eq!(solids(scene.terrain(), h), [zero_matrix()], "{h:?}");
    }
    // Every other hill of the strip (neighbours, kept relief) is untouched.
    for r in 5..=7 {
        for q in 3..=17 {
            if [TARASY, DROGA, FARMA_LAS, TARTAK_LAS].contains(&(q, r)) {
                continue;
            }
            let before = solids(&bare, (q, r));
            assert_eq!(before.len(), 1, "a hill at {q},{r}");
            assert_ne!(before, [zero_matrix()], "drawn at {q},{r}");
            assert_eq!(solids(scene.terrain(), (q, r)), before, "{q},{r}");
        }
    }
    assert_eq!(solids(scene.terrain(), GOLE).len(), 1);

    // Improvements gone: every hill as built (state, not events).
    scene.apply(&first).expect("apply");
    assert_eq!(scene.terrain(), &bare);
}

/// The renderer key sets equal the engine ports of the same web predicates,
/// for every improvement key pair on every relief / forest combination.
#[test]
fn hide_predicate_matches_engine_rules() {
    let keys = [
        "farma",
        "bydlo",
        "owce",
        "lama",
        "tarasy",
        "lodzie_rybackie",
        "irygacja",
        "oboz_lowiecki",
        "tartak",
        "kamieniolom",
        "glinianka",
        "kopalnia",
        "kopalnia_miedzi",
        "kopalnia_zelaza",
        "kopalnia_cyny",
        "kopalnia_zlota",
        "kopalniany",
        "stadnina",
        "warzelnia_soli",
        "posterunek",
        "droga",
        "droga_brukowana",
        "fort",
        "wyrab",
    ];
    let mut hidden = 0;
    for terrain in [
        Terrain::Laka,
        Terrain::Rownina,
        Terrain::Wzgorza,
        Terrain::Gory,
    ] {
        for (nakladka, overlay) in [
            (Nakladka::Brak, Overlay::Brak),
            (Nakladka::Las, Overlay::Las),
        ] {
            for a in keys {
                for b in keys {
                    let layers = if a == b { vec![a] } else { vec![a, b] };
                    let elevated = matches!(terrain, Terrain::Wzgorza | Terrain::Gory);
                    let las = overlay == Overlay::Las;
                    let food_on_forest =
                        las && layers.iter().any(|k| ["farma", "bydlo"].contains(k));
                    let forest_kept = las
                        && layers.iter().all(|k| {
                            ULEPSZENIA_ZYWNOSCIOWE.contains(k)
                                && !is_improvement_blocked_on_forest(k, overlay)
                        });
                    let want = layers.contains(&"tarasy")
                        || food_on_forest
                        || (elevated && !preserves_hill_relief(&layers) && !forest_kept);
                    assert_eq!(
                        improvement_hides_decor(terrain, nakladka, &layers),
                        want,
                        "{terrain:?} {nakladka:?} {layers:?}"
                    );
                    hidden += usize::from(want);
                }
            }
        }
    }
    assert!(hidden > 0);
}
