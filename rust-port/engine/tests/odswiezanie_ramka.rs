//! R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224: `render_map` and the frame composed by hex index equal the
//! general rules (`build_map_view`, `build_hex_dyn_for_era`, `build_fog_layers`,
//! `collect_territory_hex_keys_by_owner`) on the same states, and their cost does not follow the product
//! tiles x improvements.

use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::time::Instant;

use civ_engine::domain::dto_bridge::{build_fog_layers, engine_territory_nodes, fog_inputs_of};
use civ_engine::domain::map_view::{build_hex_dyn_for_era, build_map_view};
use civ_engine::domain::playable::{
    PlayableFogSession, PlayableFort, PlayableFortKind, PlayableHexImprovement, PlayableTerrain,
};
use civ_engine::domain::render_frame::{
    build_render_frame, render_map, snapshot_map_of, RenderUiParams,
};
use civ_engine::domain::terrain::visibility::fog_view::hex_order;
use civ_engine::domain::territory::collect_territory_hex_keys_by_owner;
use civ_engine::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use civ_engine::domain::turn_war_inputs::HUMAN_OWNER_ID;
use civ_engine::{
    CityId, PlayableCity, PlayableGame, PlayableState, PlayerId, PositionDto, StartGameParams,
};
use civ_view_model::{HexCoord, OwnerRef, RenderLayersDto};

const HUMAN: u64 = 1;

fn frame(state: &PlayableState, session: &mut PlayableFogSession) -> RenderLayersDto {
    let ui = RenderUiParams::default();
    build_render_frame(state, session, PlayerId::new(HUMAN), &ui).expect("frame")
}

/// Compares the map and the frame with the general rules. The exploration left in the session must be equal too.
fn check(label: &str, state: &PlayableState, session: &PlayableFogSession) {
    let snapshot = snapshot_map_of(state);
    let map = build_map_view(&snapshot).expect("reference map");
    assert!(render_map(state).expect("map") == map, "{label}: map");

    let mut fast = session.clone();
    let got = frame(state, &mut fast);

    let cities: Vec<HexCoord> = state
        .cities
        .iter()
        .map(|c| HexCoord::new(i32::from(c.position.x()), i32::from(c.position.y())))
        .collect();
    let start = game_start_era(&state.params.epoch_id);
    let (era, _) =
        empire_epoch_for_owner(HUMAN_OWNER_ID, &owner_era_facts(state), start).expect("era");
    let hexes = build_hex_dyn_for_era(&snapshot, &cities, era as i64).expect("reference hexes");
    for (i, (got, want)) in got.hex_state.iter().zip(&hexes).enumerate() {
        assert_eq!(got, want, "{label}: hexState[{i}]");
    }
    assert_eq!(got.hex_state.len(), hexes.len(), "{label}: hex count");

    let me = PlayerId::new(HUMAN);
    let mut explored = session.explored_by_human.clone();
    explored.entry(me).or_default();
    let ever = state.player_ever_owned_city_by_owner();
    let fog =
        build_fog_layers(state, &fog_inputs_of(session, me), &ever, &mut explored).expect("fog");
    assert!(got.fog == fog.fog, "{label}: fog");
    assert_eq!(got.viewer.fog_active, fog.fog_active, "{label}: fogActive");
    assert_eq!(
        got.reveal,
        fog.fog_active.then_some(fog.reveal),
        "{label}: reveal"
    );
    assert_eq!(fast.explored_by_human, explored, "{label}: exploration");

    let order = hex_order(state);
    let keys: Vec<String> = order.iter().map(|(q, r)| format!("{q},{r}")).collect();
    let hex_of: HashMap<&str, (i32, i32)> = keys
        .iter()
        .map(String::as_str)
        .zip(order.iter().copied())
        .collect();
    let shown = |key: &str, owner: i64| {
        let hex = hex_of[key];
        owner == HUMAN_OWNER_ID
            || !session.fog_on
            || fog.visible.contains(&hex)
            || fog.explored_for_render.contains(&hex)
    };
    let nodes = engine_territory_nodes(state).expect("nodes");
    let by_owner = collect_territory_hex_keys_by_owner(&keys, &nodes, Some(&shown));
    let mut want: Vec<(OwnerRef, Vec<HexCoord>)> = Vec::new();
    let mut slot: BTreeMap<i64, usize> = BTreeMap::new();
    for (key, &(q, r)) in keys.iter().zip(&order) {
        let Some((&owner, _)) = by_owner.iter().find(|(_, keys)| keys.contains(key)) else {
            continue;
        };
        let at = *slot.entry(owner).or_insert_with(|| {
            want.push((OwnerRef::from_legacy_i64(owner).expect("owner"), Vec::new()));
            want.len() - 1
        });
        want[at].1.push(HexCoord::new(q, r));
    }
    let got: Vec<(OwnerRef, Vec<HexCoord>)> = got
        .territory
        .by_owner
        .into_iter()
        .map(|o| (o.owner_id, o.hexes))
        .collect();
    assert_eq!(got, want, "{label}: territory");
}

/// Improvements, roads, large cities (one on a village), forts of both kinds and a repeated improvement entry.
fn develop(state: &mut PlayableState) {
    let mut improvements = Vec::new();
    for (i, tile) in state.map.tiles.iter().enumerate() {
        let layers: &[&str] = match (tile.terrain, i % 7) {
            (PlayableTerrain::Water, _) | (_, 6) => continue,
            (PlayableTerrain::Hills, 0..=2) => &["tarasy", "droga"],
            (PlayableTerrain::Hills, _) => &["kopalnia_zelaza"],
            (_, 0..=1) => &["farma", "irygacja", "droga_brukowana"],
            (_, 2) => &["droga"],
            _ => &["farma"],
        };
        improvements.push(PlayableHexImprovement {
            position: tile.position,
            ulepszenie: (i % 3 == 0).then(|| "farma".to_owned()),
            ulepszenia: Some(layers.iter().map(|key| (*key).to_owned()).collect()),
        });
    }
    let mut again = improvements[0].clone();
    again.ulepszenia = Some(vec!["owce".to_owned()]);
    improvements.push(again);
    state.map.improvements = improvements;

    if let Some(village) = state.map.features.hexes.iter().find(|f| f.village) {
        state.cities[0].position = village.position;
    }
    for (i, city) in state.cities.iter_mut().enumerate() {
        city.population = [30, 4, 11][i % 3];
    }
    let (w, h) = (i32::from(state.map.width), i32::from(state.map.height));
    let owners: Vec<PlayerId> = state.players.iter().map(|p| p.id).collect();
    for i in 0..12_i32 {
        state.forts.push(PlayableFort {
            q: (i * 17) % w,
            r: (i * 11) % h,
            owner_id: owners[i as usize % owners.len()],
            kind: if i % 2 == 0 {
                PlayableFortKind::Fort
            } else {
                PlayableFortKind::Posterunek
            },
            contested_useless: None,
            built_at_turn: (i % 3 != 0).then_some(i64::from(10 - i)),
            seq: (i % 3 != 0).then_some(i64::from(i)),
        });
    }
}

fn check_all_fogs(label: &str, state: &PlayableState, session: &PlayableFogSession) {
    for (fog_on, all_land) in [(true, false), (false, false), (true, true), (false, true)] {
        let mut session = session.clone();
        session.fog_on = fog_on;
        session.reveal_all_land = all_land;
        check(
            &format!("{label} fogOn={fog_on} revealAllLand={all_land}"),
            state,
            &session,
        );
    }
}

#[test]
fn map_and_frame_equal_the_general_rules_on_four_world_types() {
    for world in ["kontynenty", "wyspy", "pangea", "ziemia"] {
        let mut game = PlayableGame::new(StartGameParams {
            map_size: "Malenki".to_owned(),
            civ_types_count: 4,
            city_states_count: 3,
            world_type_id: world.to_owned(),
            seed: 13_732,
            ..StartGameParams::default()
        })
        .expect("session");
        let session = game.fog_session().clone();
        check_all_fogs(&format!("{world} start"), game.state(), &session);

        // These states really have the layers that make the comparison meaningful.
        assert!(
            !game.state().map.features.river_paths.is_empty(),
            "{world}: rivers"
        );
        assert!(game
            .state()
            .map
            .features
            .hexes
            .iter()
            .any(|f| f.deposit.is_some()));

        game.found_first_city(None).expect("first city");
        for _ in 0..3 {
            game.advance_turn().expect("turn");
        }
        let session = game.fog_session().clone();
        let mut late = game.state().clone();
        assert!(
            late.cities.len() > 3 && late.players.len() > 1,
            "{world}: foreign cities"
        );
        develop(&mut late);
        let mut session_far = session.clone();
        // The exploration of a save may contain a hex outside the map.
        let far = BTreeSet::from([(-1, 4), (3, 9_999), (5, 5), (6, 5)]);
        session_far
            .explored_by_human
            .entry(PlayerId::new(HUMAN))
            .or_default()
            .extend(far);
        check_all_fogs(&format!("{world} late"), &late, &session_far);
    }
}

/// A map that is not a full grid in the contract order goes through the general rules.
#[test]
fn tiles_in_another_order_and_a_map_with_a_hole() {
    let mut state = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("scenario")
        .state()
        .clone();
    state.cities.push(PlayableCity {
        id: CityId::new(900),
        owner_id: PlayerId::new(HUMAN),
        name: "Roma".to_owned(),
        position: PositionDto::new(2, 2),
        is_capital: true,
        population: 3,
        culture: 0,
    });
    state.map.tiles.reverse();
    let session = PlayableFogSession::for_new_game(&state);
    check_all_fogs("reversed tiles", &state, &session);
    state.map.tiles.remove(3);
    check_all_fogs("map with a hole", &state, &session);
}

/// A bare `width * height` grid without the generator.
fn plain_state(width: u16, height: u16) -> PlayableState {
    let mut state = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("scenario")
        .state()
        .clone();
    let mut tile = state.map.tiles[0].clone();
    tile.terrain = PlayableTerrain::Plains;
    state.map.width = width;
    state.map.height = height;
    state.map.tiles = (0..height)
        .flat_map(|y| (0..width).map(move |x| PositionDto::new(x, y)))
        .map(|position| {
            let mut tile = tile.clone();
            tile.position = position;
            tile
        })
        .collect();
    state
}

/// The fog searched the improvements of every tile linearly: on 672x476 with all the land built up one frame took
/// 47 s. The same map with an improvement on every hex may cost a few times more than an empty one (the layers are
/// copied to the answer), but not hundreds of times more.
#[test]
fn frame_cost_is_not_tiles_times_improvements() {
    let empty = plain_state(336, 238);
    let mut full = empty.clone();
    full.map.improvements = full
        .map
        .tiles
        .iter()
        .map(|tile| PlayableHexImprovement {
            position: tile.position,
            ulepszenie: None,
            ulepszenia: Some(vec!["farma".to_owned(), "droga".to_owned()]),
        })
        .collect();
    let time = |state: &PlayableState| {
        let mut session = PlayableFogSession::for_new_game(state);
        let started = Instant::now();
        assert_eq!(frame(state, &mut session).hex_state.len(), 336 * 238);
        started.elapsed().as_secs_f64()
    };
    let (mut best_empty, mut best_full) = (f64::INFINITY, f64::INFINITY);
    for _ in 0..3 {
        best_empty = best_empty.min(time(&empty));
        best_full = best_full.min(time(&full));
    }
    let ratio = best_full / best_empty;
    eprintln!(
        "frame 336x238: {:.1} ms -> {:.1} ms",
        best_empty * 1e3,
        best_full * 1e3
    );
    assert!(
        ratio < 25.0,
        "improvements on the whole map: the frame is {ratio:.1}x dearer"
    );
}
