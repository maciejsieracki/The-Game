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
    PlayableHexImprovement, PlayablePlacedWonder, PlayableState, PlayableTerrain, PlayableTile,
};
use civ_engine::domain::render_frame::{render_map, session_render_frame, RenderUiParams};
use civ_engine::domain::start_position::Overlay;
use civ_engine::domain::types::PositionDto;
use civ_engine::{PlayableGame, StartGameParams};
use civ_renderer::improvements::sync::ExternalInputs;
use civ_renderer::models::improvements::Nakladka;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::{zero_matrix, Terrain};
use civ_renderer::session_map::objects::{SessionObjects, SessionObjectsFrame};
use civ_renderer::session_map::{CompactSessionMap, CompactTerrain};
use civ_renderer::terrain::TerrainScene;
use civ_renderer::view::{self, improvement_hides_decor};
use civ_view_model as vm;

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
            forest: (q, r) == FARMA_LAS || (q, r) == TARTAK_LAS,
            terrain: if (q, r) == FARMA_LAS || (q, r) == TARTAK_LAS {
                PlayableTerrain::Plains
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

/// `GetRenderMap` + `GetRenderFrame` of the engine.
fn dto_of(state: PlayableState, ui: &RenderUiParams) -> (vm::MapViewDto, vm::RenderLayersDto) {
    let map = render_map(&state).expect("map");
    let mut game = PlayableGame::from_state(state);
    let layers = session_render_frame(&mut game, None, ui).expect("frame");
    (map, layers)
}

/// Engine frame of `state` as renderer inputs, and its city + wonder hexes.
fn inputs_of(state: PlayableState) -> (MapStatic, FrameInputs, HashSet<HexCoord>) {
    let (map, layers) = dto_of(state, &RenderUiParams::default());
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

/// [`state_with_hills`] with one improvement of every kind of the predicate.
fn improved_state() -> PlayableState {
    let mut state = state_with_hills();
    put(&mut state, TARASY, &["tarasy"]);
    put(&mut state, DROGA, &["droga"]);
    put(&mut state, OWCE, &["owce"]);
    put(&mut state, KOPALNIA, &["kopalnia_miedzi"]);
    put(&mut state, FARMA_LAS, &["farma"]);
    put(&mut state, TARTAK_LAS, &["tartak"]);
    state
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
    let (_, second, centres) = inputs_of(improved_state());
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

    // Improvements gone: the hills stay hidden until the scene is built again.
    let hidden = scene.terrain().clone();
    scene.apply(&first).expect("apply");
    assert_eq!(scene.terrain(), &hidden);
    let mut loaded = MapScene::new(&statik, &first, MapDetailQuality::High);
    loaded.apply(&first).expect("apply");
    assert_eq!(loaded.terrain(), &bare);
}

/// `ExternalInputs` with every flag of every hex equal to `on`.
fn rules(f: &FrameInputs, on: bool) -> ExternalInputs {
    let keys: HashSet<(i32, i32)> = if on {
        f.map_objects.hexes.iter().map(|h| h.key()).collect()
    } else {
        HashSet::new()
    };
    ExternalInputs {
        show_resource_deposit_overlay: on,
        lama_deposit_visible: on,
        zloze_hidden: keys.clone(),
        deposit_overlay_suppressed: keys.clone(),
        preserves_hill_relief: keys,
    }
}

/// The hidden set belongs to the frame, not to the rules of the improvement
/// models: `apply` and `set_map_object_rules` in any order, and any change of
/// the rules, give the terrain of a fresh scene that never got rules.
#[test]
fn map_object_rules_do_not_change_the_hidden_set() {
    let (statik, mut bare, _) = inputs_of(state_with_hills());
    let (_, mut improved, centres) = inputs_of(improved_state());
    // The strip lies outside the sight of the capital and covered hexes get
    // no improvement model: no fog here.
    for f in [&mut bare, &mut improved] {
        let n = f.map_objects.hexes.len();
        let fog = vm::FogViewDto {
            state: vec![vm::FogState::Visible; n],
        };
        f.fog = view::FogSets::from_dto(statik.map(), &fog, false).expect("fog");
    }
    let new = || MapScene::new(&statik, &bare, MapDetailQuality::High);
    let fresh = |f: &FrameInputs| {
        let mut s = new();
        s.apply(f).expect("apply");
        s
    };
    let want = fresh(&improved);
    assert_eq!(want.terrain().decor_hidden().len(), centres.len() + 3);
    let (off, on) = (rules(&improved, false), rules(&improved, true));

    let mut s = new();
    s.apply(&improved).expect("apply");
    for r in [&off, &on, &off] {
        s.set_map_object_rules(r.clone());
        assert_eq!(s.terrain(), want.terrain(), "apply, then rules");
    }
    assert!(
        !s.map_objects().layer().improvement_meshes().is_empty(),
        "the rules reached the improvement models"
    );

    for r in [&off, &on] {
        let mut s = new();
        s.set_map_object_rules(r.clone());
        assert!(s.terrain().decor_hidden().is_empty(), "no frame yet");
        s.apply(&improved).expect("apply");
        assert_eq!(s.terrain(), want.terrain(), "rules, then apply");
        // The next frame without the improvements, then new rules.
        s.apply(&bare).expect("apply");
        s.set_map_object_rules(rules(&bare, true));
        // The hides last until the scene is built again (`scene.ts:3145`).
        assert_eq!(s.terrain(), want.terrain(), "hills stay hidden");
    }
}

/// `HexDynDto.covering_improvement` is another rule of the web
/// (`hexHasCoveringTerrainImprovement`) and does not steer the hides.
#[test]
fn covering_improvement_does_not_steer_the_hidden_set() {
    let (map, mut layers) = dto_of(improved_state(), &RenderUiParams::default());
    let statik = MapStatic::from_dto(&map).expect("static map");
    let set = |l: &vm::RenderLayersDto| {
        FrameInputs::from_dto(&statik, l, &MapUiState::WEB_INITIAL, false)
            .expect("frame inputs")
            .decor_hidden
    };
    let want = set(&layers);
    for on in [false, true] {
        for d in &mut layers.hex_state {
            d.covering_improvement = on;
        }
        assert_eq!(set(&layers), want, "covering_improvement = {on}");
    }
}

/// The compact session map of `map` (one run per hex), as the window gets it.
fn compact(map: &vm::MapViewDto) -> CompactSessionMap {
    let n = u32::try_from(map.hexes.len()).unwrap();
    CompactSessionMap {
        width: map.width,
        height: map.height,
        seed: map.seed,
        terrain: CompactTerrain {
            dict: map.hexes.iter().map(|h| h.teren_bazowy).collect(),
            runs: (0..n).flat_map(|i| [i, 1]).collect(),
        },
        river_edges: Vec::new(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
        terraces: Vec::new(),
        fog: vec![2, n],
    }
}

/// The forest clump of the engine state: gone under the farm, kept under the
/// sawmill, not back when the farm is gone (`decorHiddenHexKeys` only
/// grows); the same set as the 3D window.
#[test]
fn engine_farm_hides_the_forest_clump() {
    let mut window = None;
    let mut sync = |o: &mut SessionObjects, state: PlayableState| {
        let (map, layers) = dto_of(state, &RenderUiParams::default());
        let statik = MapStatic::from_dto(&map).expect("static map");
        let f = FrameInputs::from_dto(&statik, &layers, &MapUiState::WEB_INITIAL, false)
            .expect("frame inputs");
        let frame = SessionObjectsFrame {
            hex_state: layers.hex_state.clone(),
            cities: f.cities.cities.clone(),
            wonders: f.wonders.placed.clone(),
            ..SessionObjectsFrame::default()
        };
        o.sync(&frame, &rules(&f, false), &f.fog).expect("sync");
        let w = window.get_or_insert_with(|| MapScene::new(&statik, &f, MapDetailQuality::High));
        w.apply(&f).expect("apply");
        assert_eq!(o.decor_hidden, *w.decor_hidden(), "one set");
    };
    // (clumps of the hex, hidden)
    let clump = |o: &SessionObjects, (q, r): (i32, i32)| {
        let h = HexCoord::new(q, r);
        let on_hex = o.forests.layers().filter(|l| l.hexes.contains(&h)).count();
        (on_hex, o.forests.forest_hidden(h))
    };
    let (map, _) = dto_of(state_with_hills(), &RenderUiParams::default());
    let mut o = SessionObjects::new(&compact(&map)).expect("objects");
    for (state, farm_hidden) in [
        (state_with_hills(), false),
        (improved_state(), true),
        (state_with_hills(), true),
    ] {
        sync(&mut o, state);
        assert_eq!(clump(&o, FARMA_LAS), (1, farm_hidden));
        assert_eq!(clump(&o, TARTAK_LAS), (1, false));
    }
}

/// A wonder site does not hide the decor (`tryBeginWonderMapBuild` pushes to
/// `wonderBuildSites` at `main.ts:5358` without `hideDecorAtHex`); the
/// completed wonder does (`:5264`, `:4312`). The engine state has no running
/// wonder builds, so before completion the frame carries the hex only as a
/// wonder placement hex (`buildHighlight` of kind `wonder`).
#[test]
fn wonder_site_keeps_the_hill_until_completed() {
    const SITE: (i32, i32) = (2, 1);
    let mut state = state_with_hills();
    for t in &mut state.map.tiles {
        if t.position == position(SITE) {
            t.terrain = PlayableTerrain::Hills;
        }
    }
    let ui = RenderUiParams {
        wonder_active: true,
        ..RenderUiParams::default()
    };
    let site = HexCoord::new(SITE.0, SITE.1);
    let mut done = state.clone();
    done.placed_world_wonders.push(PlayablePlacedWonder {
        wonder_id: "piramidy".to_owned(),
        q: SITE.0,
        r: SITE.1,
        owner_id: state.cities[0].owner_id,
    });
    let inputs = |state: PlayableState| {
        let (map, layers) = dto_of(state, &ui);
        let statik = MapStatic::from_dto(&map).expect("static map");
        let f = FrameInputs::from_dto(&statik, &layers, &MapUiState::WEB_INITIAL, false)
            .expect("frame inputs");
        (statik, f, layers.overlays.build_highlight)
    };
    let (statik, before, highlight) = inputs(state);
    assert_eq!(highlight.kind, vm::BuildHighlightKind::Wonder);
    assert!(highlight.hexes.iter().any(|h| view::pick_hex(*h) == site));
    let mut scene = MapScene::new(&statik, &before, MapDetailQuality::High);
    scene.apply(&before).expect("apply");
    assert!(!scene.terrain().decor_hidden().contains(&site));
    let hill = solids(scene.terrain(), SITE);
    assert_eq!(hill.len(), 1);
    assert_ne!(hill, [zero_matrix()], "the hill of the site is drawn");

    scene.apply(&inputs(done).1).expect("apply");
    assert!(scene.terrain().decor_hidden().contains(&site));
    assert_eq!(solids(scene.terrain(), SITE), [zero_matrix()]);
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
