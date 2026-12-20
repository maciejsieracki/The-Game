//! R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220: mapa sesji pochodzi z przeniesionego `generate_map`
//! (web `generujSwiat`, pin `07d2fbd72`: `gra/src/map/generator.ts:837-851`), nie z placeholdera LCG.

use civ_engine::domain::map_generator::{generate_map, Terrain, WorldType};
use civ_engine::domain::mapgen::params::menu_label_to_dims;
use civ_engine::domain::playable_map_gen::{
    generate_session_map, playable_terrain_of, session_map_dimensions, world_type_of,
};
use civ_engine::{PlayableGame, PlayableTerrain, PositionDto, StartGameParams};

fn params(map_size: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        map_size: map_size.to_owned(),
        seed,
        ..StartGameParams::default()
    }
}

#[test]
fn wymiary_sesji_per_rozmiar_menu_rowne_web_rozmiar_dims() {
    // Web `ROZMIAR_DIMS` (`map-gen-params.json generator.rozmiar_dims`, `generator.ts:786`) przez
    // `menuLabelToDims(rozmiarFromMenuLabel(etykieta))` (`generator.ts:823`).
    let expected = [
        ("Malenki", (76, 52)),
        ("Mały", (108, 74)),
        ("Standardowy", (168, 120)),
        ("Duży", (240, 168)),
        ("Ogromny", (336, 238)),
        ("Super Huge", (672, 476)),
    ];
    for (label, (w, h)) in expected {
        assert_eq!(session_map_dimensions(label), (w, h), "etykieta {label}");
        let (gw, gh) = menu_label_to_dims(label);
        assert_eq!(
            (i64::from(w), i64::from(h)),
            (gw, gh),
            "zrodlo wymiarow {label}"
        );
    }
    // Brak dopasowania = rozmiar domyslny weba (`standardowy`).
    assert_eq!(session_map_dimensions("cos innego"), (168, 120));
}

#[test]
fn sesja_ma_wymiary_i_teren_z_generatora_dla_tego_samego_seeda() {
    let game = PlayableGame::new(params("Malenki", 12_345)).expect("sesja");
    let map = &game.state().map;
    assert_eq!((map.width, map.height), (76, 52));
    assert_eq!(map.tiles.len(), 76 * 52);

    let generated = generate_map(76, 52, 12_345, WorldType::Continents).expect("generate_map");
    for (tile, source) in map.tiles.iter().zip(&generated.tiles) {
        assert_eq!(
            (i32::from(tile.position.x()), i32::from(tile.position.y())),
            (source.coord.q, source.coord.r),
            "kolejnosc wierszowa jak generator"
        );
        assert_eq!(
            tile.terrain,
            playable_terrain_of(source.terrain, source.forest),
            "teren heksa ({}, {}) pochodzi z generatora",
            source.coord.q,
            source.coord.r
        );
        assert_eq!(tile.passable, tile.terrain.is_passable());
    }
    // Realna mapa generatora ma i ladowe, i wodne heksy (placeholder tez, ale nie takiej skali).
    let water = map
        .tiles
        .iter()
        .filter(|t| t.terrain == PlayableTerrain::Water)
        .count();
    assert!(
        water > 100 && water < map.tiles.len() - 100,
        "woda: {water}"
    );
}

#[test]
fn ta_sama_para_seed_i_params_daje_identyczna_sesje_a_inny_seed_inna_mape() {
    let a = PlayableGame::new(params("Malenki", 777)).expect("a");
    let b = PlayableGame::new(params("Malenki", 777)).expect("b");
    let c = PlayableGame::new(params("Malenki", 778)).expect("c");
    assert_eq!(a.state(), b.state(), "determinizm seed -> sesja");
    assert_ne!(
        a.state().map.tiles,
        c.state().map.tiles,
        "inny seed, inna mapa"
    );
}

#[test]
fn seed_zero_jest_normalizowany_jak_web_i_generator() {
    let zero = PlayableGame::new(params("Malenki", 0)).expect("zero");
    let default = PlayableGame::new(params("Malenki", 42)).expect("42");
    assert_eq!(zero.state().map, default.state().map);
    assert_eq!(zero.state().params.seed, 42);
}

#[test]
fn typ_swiata_z_kreatora_trafia_do_generatora() {
    assert_eq!(world_type_of("kontynenty"), WorldType::Continents);
    assert_eq!(world_type_of("pangea"), WorldType::Pangea);
    assert_eq!(world_type_of("wyspy"), WorldType::Islands);
    assert_eq!(world_type_of("ziemia"), WorldType::Earth);
    assert_eq!(world_type_of("nieznany"), WorldType::Continents);

    let mut pangea = params("Malenki", 5);
    pangea.world_type_id = "pangea".to_owned();
    let mut islands = params("Malenki", 5);
    islands.world_type_id = "wyspy".to_owned();
    let p = PlayableGame::new(pangea).expect("pangea");
    let i = PlayableGame::new(islands).expect("wyspy");
    assert_ne!(
        p.state().map.tiles,
        i.state().map.tiles,
        "typ swiata zmienia mape"
    );
    let expected = generate_map(76, 52, 5, WorldType::Pangea).expect("generate_map");
    assert!(p
        .state()
        .map
        .tiles
        .iter()
        .zip(&expected.tiles)
        .all(|(t, s)| t.terrain == playable_terrain_of(s.terrain, s.forest)));
}

#[test]
fn rzutowanie_terenu_generatora_na_teren_sesji() {
    assert_eq!(
        playable_terrain_of(Terrain::Sea, false),
        PlayableTerrain::Water
    );
    assert_eq!(
        playable_terrain_of(Terrain::ShallowSea, false),
        PlayableTerrain::Water
    );
    assert_eq!(
        playable_terrain_of(Terrain::Grassland, true),
        PlayableTerrain::Forest
    );
    assert_eq!(
        playable_terrain_of(Terrain::Plains, false),
        PlayableTerrain::Plains
    );
    assert_eq!(
        playable_terrain_of(Terrain::Desert, false),
        PlayableTerrain::Plains
    );
    assert_eq!(
        playable_terrain_of(Terrain::Hills, false),
        PlayableTerrain::Hills
    );
    assert_eq!(
        playable_terrain_of(Terrain::Mountains, false),
        PlayableTerrain::Hills
    );
    // Woda z flaga lasu (nie wystepuje w generatorze) nadal jest woda.
    assert_eq!(
        playable_terrain_of(Terrain::Sea, true),
        PlayableTerrain::Water
    );
}

#[test]
fn start_stolicy_i_jednostki_lezy_na_przejezdnym_ladzie_i_sasiaduje() {
    for seed in [1_u32, 42, 99, 12_345] {
        let game = PlayableGame::new(params("Malenki", seed)).expect("sesja");
        let state = game.state();
        let capital = state.cities[0].position;
        let unit = state.units[0].position;
        let at = |p: PositionDto| state.map.tile(p).expect("pole na mapie");
        assert!(at(capital).passable, "seed {seed}: stolica na ladzie");
        assert!(at(unit).passable, "seed {seed}: jednostka na ladzie");
        let dq = i32::from(capital.x()) - i32::from(unit.x());
        let dr = i32::from(capital.y()) - i32::from(unit.y());
        assert_eq!(
            (dq.abs() + (dq + dr).abs() + dr.abs()) / 2,
            1,
            "seed {seed}: sasiedzi"
        );
    }
}

#[test]
fn plan_sesji_jest_czysta_funkcja_parametrow() {
    let a = generate_session_map("Malenki", "kontynenty", 9).expect("a");
    let b = generate_session_map("Malenki", "kontynenty", 9).expect("b");
    assert_eq!(a.map, b.map);
    assert_eq!((a.capital, a.unit), (b.capital, b.unit));
}

/// Pomiar wydajnosci (wejscie do czesci B): `cargo test --release -p civ-engine --test
/// playable_map_generation -- --ignored --nocapture pomiar`.
#[test]
#[ignore = "pomiar, nie asercja"]
fn pomiar_czasu_createsession_i_rozmiaru_odpowiedzi() {
    use civ_engine::domain::render_frame::{render_map, session_render_frame, RenderUiParams};
    use std::time::Instant;
    for label in [
        "Malenki",
        "Mały",
        "Standardowy",
        "Duży",
        "Ogromny",
        "Super Huge",
    ] {
        let t0 = Instant::now();
        let mut game = PlayableGame::new(params(label, 42)).expect("sesja");
        let create_ms = t0.elapsed().as_secs_f64() * 1000.0;
        let t1 = Instant::now();
        let state_json = serde_json::to_string(game.state())
            .expect("json stanu")
            .len();
        let state_ms = t1.elapsed().as_secs_f64() * 1000.0;
        let t2 = Instant::now();
        let map = render_map(game.state()).expect("render_map");
        let map_json = serde_json::to_string(&map).expect("json mapy").len();
        let map_ms = t2.elapsed().as_secs_f64() * 1000.0;
        let t3 = Instant::now();
        let frame =
            session_render_frame(&mut game, None, &RenderUiParams::default()).expect("ramka");
        let frame_json = serde_json::to_string(&frame).expect("json ramki").len();
        let frame_ms = t3.elapsed().as_secs_f64() * 1000.0;
        println!(
            "POMIAR {label}: {}x{} heksow={} | CreateSession {create_ms:.0} ms | stan JSON {state_json} B ({state_ms:.0} ms) | mapa render {map_json} B ({map_ms:.0} ms) | ramka {frame_json} B ({frame_ms:.0} ms)",
            game.state().map.width,
            game.state().map.height,
            game.state().map.tiles.len()
        );
    }
}
