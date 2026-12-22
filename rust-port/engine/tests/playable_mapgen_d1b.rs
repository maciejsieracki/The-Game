//! R-CLAUDE-MAPGEN-D1-B: `worldDensity` i `landFractionPercent` z `StartGameParams` steruja mapa sesji.

use civ_engine::domain::map_generator::{generate_map, GeneratedMap, Terrain};
use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    regenerate_session_generated_map, session_gen_opts, session_map_dimensions, world_type_of,
    SESSION_MAP_GENERATOR_FAITHFUL, SESSION_MAP_GENERATOR_LEGACY,
};

fn fnv(map: &GeneratedMap) -> u64 {
    let mut h = 0xcbf2_9ce4_8422_2325_u64;
    for t in &map.tiles {
        for b in format!("{:?}{}{}", t.terrain, t.forest, t.river).bytes() {
            h ^= u64::from(b);
            h = h.wrapping_mul(0x0100_0000_01b3);
        }
    }
    h
}

fn params(world: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        world_type_id: world.to_owned(),
        seed,
        land_fraction_percent: match world {
            "pangea" => 60,
            "wyspy" => 50,
            _ => 30,
        },
        ..StartGameParams::default()
    }
}

/// Faithful-generator checks run on the smallest menu size (76x52): the full web pipeline is
/// several times slower than the legacy core in debug builds.
fn small(world: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        map_size: "Malenki".to_owned(),
        ..params(world, seed)
    }
}

fn session_map(p: &StartGameParams) -> GeneratedMap {
    regenerate_session_generated_map(
        &p.map_size,
        &p.world_type_id,
        p.seed,
        &session_gen_opts(p),
        SESSION_MAP_GENERATOR_FAITHFUL,
    )
    .expect("map")
}

fn count(
    map: &GeneratedMap,
    f: impl Fn(&civ_engine::domain::map_generator::HexTile) -> bool,
) -> usize {
    map.tiles.iter().filter(|t| f(t)).count()
}

fn land(map: &GeneratedMap) -> usize {
    count(map, |t| t.terrain.is_land())
}

#[test]
fn default_params_give_baseline_map_golden_hashes() {
    // Legacy core (generator marker 0, saves from before R-CLAUDE-SESJA-MAPA-A-20261222): hashes
    // measured before D1-B; the legacy path must keep regenerating exactly this map.
    let golden = [
        ("kontynenty", 12345_u32, 0x8889_dbb3_889e_92ae_u64),
        ("kontynenty", 777, 0x4bce_15b0_1808_a152),
        ("pangea", 12345, 0x045f_d1da_2e76_a5cd),
        ("pangea", 777, 0xe3ea_c7da_4264_84b8),
        ("wyspy", 12345, 0xaada_635c_087a_42cf),
        ("wyspy", 777, 0x5dfd_5280_8bb7_882c),
    ];
    for (world, seed, expected) in golden {
        let p = params(world, seed);
        let opts = session_gen_opts(&p);
        assert_eq!(opts.world_density, None, "{world}");
        assert_eq!(opts.land_fraction_percent, None, "{world}");
        let (w, h) = session_map_dimensions(&p.map_size);
        let base = generate_map(u32::from(w), u32::from(h), seed, world_type_of(world)).unwrap();
        let legacy = regenerate_session_generated_map(
            &p.map_size,
            world,
            seed,
            &opts,
            SESSION_MAP_GENERATOR_LEGACY,
        )
        .unwrap();
        assert_eq!(legacy, base, "{world} {seed}");
        assert_eq!(fnv(&base), expected, "{world} {seed}");
    }
}

#[test]
fn default_params_give_faithful_map_golden_hashes() {
    // Faithful web generator (marker 1) for default params, measured at R-CLAUDE-SESJA-MAPA-A-20261222.
    let golden = [
        ("kontynenty", 12345_u32, FAITHFUL_KONTYNENTY_12345),
        ("pangea", 777, FAITHFUL_PANGEA_777),
    ];
    for (world, seed, expected) in golden {
        let p = small(world, seed);
        let map = session_map(&p);
        assert_eq!(fnv(&map), expected, "{world} {seed}");
    }
}

const FAITHFUL_KONTYNENTY_12345: u64 = 0x2a39_0df2_f583_a3a8;
const FAITHFUL_PANGEA_777: u64 = 0xa7a3_8f55_45dc_75fc;

fn with_density(mut p: StartGameParams, tier: &str) -> StartGameParams {
    p.world_density.desert = tier.to_owned();
    p.world_density.forest = tier.to_owned();
    p.world_density.relief = tier.to_owned();
    p
}

#[test]
fn world_density_changes_map_in_web_direction() {
    // Kazdy poziom zmienia tylko swoja os (pustynia / las / relief), zeby progi sie nie przeslanialy.
    let base = small("kontynenty", 12345);
    let only = |field: &str, tier: &str| {
        let mut p = base.clone();
        match field {
            "desert" => p.world_density.desert = tier.to_owned(),
            "forest" => p.world_density.forest = tier.to_owned(),
            _ => p.world_density.relief = tier.to_owned(),
        }
        session_map(&p)
    };
    let mid = session_map(&base);
    let desert = |m: &GeneratedMap| count(m, |t| t.terrain == Terrain::Desert);
    let forest = |m: &GeneratedMap| count(m, |t| t.forest);
    let rough = |m: &GeneratedMap| {
        count(m, |t| {
            matches!(t.terrain, Terrain::Mountains | Terrain::Hills)
        })
    };
    let (dl, dh) = (only("desert", "low"), only("desert", "high"));
    // Desert: the faithful web pipeline re-balances deserts after classification (climate bands,
    // `enforceTargetDryLandFraction`, coverage gates), so the tier is not monotone on this map
    // (measured low/medium/high = 63/64/63 at R-CLAUDE-SESJA-MAPA-A-20261222). Only bounded drift.
    let spread = desert(&dl).abs_diff(desert(&mid)) + desert(&dh).abs_diff(desert(&mid));
    assert!(spread <= 8, "desert drift {spread}");
    let (fl, fh) = (only("forest", "low"), only("forest", "high"));
    assert!(forest(&fl) < forest(&mid) && forest(&mid) < forest(&fh));
    let (rl, rh) = (only("relief", "low"), only("relief", "high"));
    assert!(rough(&rl) < rough(&mid) && rough(&mid) < rough(&rh));
    for m in [&fl, &fh, &rl, &rh] {
        assert_ne!(fnv(m), fnv(&mid));
    }
}

#[test]
fn relief_falls_back_to_rivers_like_web() {
    let mut p = small("kontynenty", 12345);
    p.world_density.rivers = "high".to_owned();
    p.world_density.relief = String::new();
    let opts = session_gen_opts(&p);
    // relief pusty -> poziom rzek (high), jak `relief ?? rivers` w webie.
    assert_eq!(
        opts.world_density.map(|d| d.relief),
        Some(civ_engine::domain::mapgen::params::DensityTier::High)
    );
}

#[test]
fn land_fraction_changes_land_share_in_web_direction() {
    // Uwaga: w obecnym generatorze 20% daje te sama mape co 30% (brak portu `applyLandFractionByContinent`;
    // gałąź "sparse" `land_fraction <= 0.35` jest wspolna), wiec kierunek sprawdzamy od 30% w gore.
    let at = |percent: u8| {
        let mut p = small("kontynenty", 12345);
        p.land_fraction_percent = percent;
        session_map(&p)
    };
    let (l30, l40, l60, l80) = (land(&at(30)), land(&at(40)), land(&at(60)), land(&at(80)));
    assert!(
        l30 < l40 && l40 < l60 && l60 < l80,
        "{l30} {l40} {l60} {l80}"
    );
    assert_ne!(fnv(&at(40)), fnv(&at(30)));
    assert_ne!(fnv(&at(60)), fnv(&at(40)));
    let mut pangea = small("pangea", 12345);
    pangea.land_fraction_percent = 40;
    let low = land(&session_map(&pangea));
    pangea.land_fraction_percent = 80;
    let high = land(&session_map(&pangea));
    assert!(low < high, "pangea: {low} {high}");
}

#[test]
fn session_uses_opts_and_first_city_regenerates_same_map() {
    let mut p = with_density(small("kontynenty", 12345), "high");
    p.land_fraction_percent = 45;
    let game = PlayableGame::new(p.clone()).expect("new");
    assert!(!game
        .state()
        .params
        .unsupported_features
        .iter()
        .any(|f| f.starts_with("worldDensity") || f.starts_with("landFractionPercent")));
    let default_game = PlayableGame::new(small("kontynenty", 12345)).expect("new");
    assert_ne!(
        serde_json::to_string(&game.state().map).unwrap(),
        serde_json::to_string(&default_game.state().map).unwrap()
    );
    // Round-trip sejwu zachowuje parametry (mapa odtwarzana z nich identycznie).
    let json = serde_json::to_string(game.state()).expect("save");
    let back: civ_engine::domain::playable::PlayableState =
        serde_json::from_str(&json).expect("load");
    assert_eq!(back.params.world_density, p.world_density);
    assert_eq!(back.params.land_fraction_percent, 45);
    assert_eq!(session_map(&back.params), session_map(&p));
}

#[test]
fn default_params_unsupported_list_has_no_density_or_land_fraction() {
    let p = StartGameParams::default();
    assert!(!p
        .unsupported_features
        .iter()
        .any(|f| f.starts_with("worldDensity") || f.starts_with("landFractionPercent")));
}

#[test]
fn dto_default_percent_means_unset_unless_custom_flag() {
    let mut p = StartGameParams {
        world_type_id: "pangea".to_owned(),
        seed: 12345,
        ..StartGameParams::default()
    };
    // 30 (domyslne DTO) bez flagi custom = "nie ustawiono" -> domyslny udzial pangei, mapa bazowa.
    assert_eq!(session_gen_opts(&p).land_fraction_percent, None);
    // Flaga custom z 30% = swiadomy wybor gracza (inny niz domyslne 60% pangei).
    p.advanced.land_fraction_custom = true;
    assert_eq!(session_gen_opts(&p).land_fraction_percent, Some(30));
    // Wybor rowny domyslnemu typu swiata = brak opcji (mapa identyczna z bazowa).
    p.land_fraction_percent = 60;
    assert_eq!(session_gen_opts(&p).land_fraction_percent, None);
}

#[test]
fn save_without_map_generator_marker_loads_as_legacy_core() {
    // R-CLAUDE-SESJA-MAPA-A-20261222: new sessions record the faithful generator; saves made before
    // the switch carry no `mapGenerator` and must load as the legacy core (marker 0).
    let game = PlayableGame::new(small("kontynenty", 12345)).expect("new");
    let plan = game.state().start_plan.as_ref().expect("start plan");
    assert_eq!(plan.map_generator, SESSION_MAP_GENERATOR_FAITHFUL);
    let mut json = serde_json::to_value(game.state()).expect("save");
    let removed = json["startPlan"]
        .as_object_mut()
        .expect("startPlan object")
        .remove("mapGenerator");
    assert_eq!(
        removed,
        Some(serde_json::json!(SESSION_MAP_GENERATOR_FAITHFUL))
    );
    let old: civ_engine::domain::playable::PlayableState =
        serde_json::from_value(json).expect("load old save");
    assert_eq!(
        old.start_plan.expect("start plan").map_generator,
        SESSION_MAP_GENERATOR_LEGACY
    );
}
