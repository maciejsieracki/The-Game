//! R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224: guard of `RENDER_FRAME_GAPS` and
//! `RENDER_FRAME_STATE_DEFAULTS`. The lists say which facts the engine state does not carry; this test reads the
//! field names of the state structures from their source and turns red when
//! 1. a field appears or disappears ([`STATE_FIELDS`]): check every list entry against it, then update the table;
//! 2. a field has a name that an entry declares as missing (`RenderFrameGap::absent`), also after step 1 was done
//!    without checking: feed the frame from the field and drop the entry.
//!
//! `PlayableGame` is read too: it holds the facts of the session the frame gets next to `PlayableState`.
//!
//! The entries whose data is already carried (production queue, waits for D3-31; forest clearing in progress, waits
//! for D3-2) are checked by value.
#![forbid(unsafe_code)]

use std::collections::BTreeSet;

use civ_engine::domain::city_capture_apply::{
    PlayableCityProduction, PlayableProductionItem, PlayableProductionKind,
};
use civ_engine::domain::playable::{PlayableFogSession, PlayableTerrain};
use civ_engine::domain::render_frame::{
    build_render_frame, session_render_frame, RenderFrameGap, RenderUiParams, RENDER_FRAME_GAPS,
    RENDER_FRAME_STATE_DEFAULTS,
};
use civ_engine::{PlayableGame, PlayerId, StartGameParams};

const PLAYABLE: &str = include_str!("../src/domain/playable.rs");
const CAPTURE: &str = include_str!("../src/domain/city_capture_apply.rs");
const SURRENDER: &str = include_str!("../src/domain/siege_surrender.rs");
const WAR: &str = include_str!("../src/domain/war_turn_state.rs");

/// `PlayableGame` and every structure reachable from `PlayableState` whose fields describe the map, cities, units or owners, with
/// its exact field names (enums: variants).
const STATE_FIELDS: &[(&str, &str, &str)] = &[
    (
        "PlayableGame",
        PLAYABLE,
        "state phase_queue fog siege_battle siege_battles_started last_siege_tick last_ai_phase \
         last_player_move pending_improvements hex_clearing",
    ),
    (
        "PlayableState",
        PLAYABLE,
        "state_version session_id params map players cities units selected_unit_id turn phase \
         last_advanced_phases status war stores economy forts gracz_kiedys_mial_miasto \
         player_ever_owned_city koniec_gry planned_marches march_attack_targets \
         march_stop_notified march_stop_detail moved_by_player_this_turn oblegane \
         captured_from_owner_by_city founded_by_city post_capture_law_by_city \
         civ_chronicle_by_owner city_prod_by_city postep_budynkow_usuniete_by_city capture_events siege_machines_ready \
         placed_world_wonders siege_city oblega_city_by_unit start_plan owner_labels",
    ),
    (
        "PlayableMap",
        PLAYABLE,
        "width height tiles improvements features",
    ),
    ("PlayableTile", PLAYABLE, "position terrain passable"),
    ("PlayableTerrain", PLAYABLE, "Plains Hills Forest Water"),
    (
        "PlayableMapFeatures",
        PLAYABLE,
        "river_paths river_path_kinds hexes",
    ),
    (
        "PlayableHexFeatures",
        PLAYABLE,
        "position river river_edges village village_population deposit deposit_min_era",
    ),
    (
        "PlayableHexImprovement",
        PLAYABLE,
        "position ulepszenie ulepszenia",
    ),
    (
        "PlayableFort",
        PLAYABLE,
        "q r owner_id kind contested_useless built_at_turn seq",
    ),
    ("PlayablePlayer", PLAYABLE, "id name civilization is_human"),
    (
        "PlayableCity",
        PLAYABLE,
        "id owner_id name position is_capital population culture",
    ),
    (
        "PlayableUnit",
        PLAYABLE,
        "id owner_id kind position movement movement_max selected",
    ),
    (
        "PlayableReplaceUnit",
        PLAYABLE,
        "type_id category hp hp_max replace_used_this_turn battles_survived \
         parametry_bonus_proc",
    ),
    (
        "PlayableReplaceEconomy",
        PLAYABLE,
        "treasury city_stock units ai_treasury_by_owner praca_pool_by_owner \
         ai_science_pool_by_owner manpower_by_city",
    ),
    (
        "PlayableStores",
        PLAYABLE,
        "buildings_by_city researched_techs_by_owner religion_by_city \
         ai_research_current_by_owner ai_home_war_memory_by_owner",
    ),
    (
        "PlayableStartPlan",
        PLAYABLE,
        "player_start_hex player_start_city_name ai_owners spawn_cities foreign_type_clusters \
         simplified_diplomacy_owners foreign_type_owners typ_city_copy_owners \
         cluster_capital_owner_ids pending_same_type_rivals pending_same_type_rival_hexes \
         pending_same_type_rival_owner_ids map_generator",
    ),
    ("PlayableAiOwner", PLAYABLE, "owner_id civ_id display_name"),
    ("PlayablePlacedWonder", PLAYABLE, "wonder_id q r owner_id"),
    (
        "PlayablePlannedMarch",
        PLAYABLE,
        "unit_id dest_q dest_r attack_unit_id general_target_id",
    ),
    (
        "PlayablePostCaptureLaw",
        CAPTURE,
        "post_capture_law_turns_remaining was_rebellion_reconquest",
    ),
    (
        "PlayableCityProduction",
        CAPTURE,
        "kolejka postep wstrzymana rekrutacja",
    ),
    (
        "PlayableProductionItem",
        CAPTURE,
        "kind id nazwa koszt postep is_general",
    ),
    (
        "PlayableCitySiege",
        SURRENDER,
        "oblegajacy_owner_id siege_capitulation_pending siege_starve_start_max_hp \
         magazyn_zywnosci siege_turn siege_engine_builds_this_turn",
    ),
    (
        "WarTurnState",
        WAR,
        "forced bronze_era_enter_turn_by_owner iron_era_enter_turn_by_owner opaque diplomacy \
         brake_phase ai_peace_requests war_weariness battle_power_pts_by_owner \
         zdobycze_power_by_owner",
    ),
];

/// Fields that match an `absent` fragment but are a different fact.
const OTHER_FACTS: &[(&str, &str)] = &[
    // A flag of a queued item; the unit it produces does not keep it.
    ("PlayableProductionItem", "is_general"),
    // Id of a unit the march follows; it does not mark that unit as a general.
    ("PlayablePlannedMarch", "general_target_id"),
    // The battle of the session goes to the window in `siegeBattle` of the response, as the entry says; the other
    // two are a battle counter and the report of the siege phase, not the hunger and gold of an owner.
    ("PlayableGame", "siege_battle"),
    ("PlayableGame", "siege_battles_started"),
    ("PlayableGame", "last_siege_tick"),
];

/// Names of the public fields of a struct, or of the variants of an enum, in source order.
fn members(source: &str, name: &str) -> Vec<String> {
    let start = [
        format!("pub struct {name} {{"),
        format!("pub enum {name} {{"),
    ]
    .iter()
    .find_map(|head| source.find(head).map(|at| at + head.len()))
    .unwrap_or_else(|| panic!("{name} not found in the engine source"));
    let body = &source[start..];
    let body = &body[..body.find("\n}").expect("end of the definition")];
    body.lines()
        .filter_map(|line| line.strip_prefix("    "))
        .filter(|line| !line.starts_with([' ', '/', '#', '}', ')']))
        .map(|line| {
            let line = line.strip_prefix("pub ").unwrap_or(line);
            let end = line.find(|c: char| !c.is_alphanumeric() && c != '_');
            line[..end.unwrap_or(line.len())].to_owned()
        })
        .collect()
}

fn gaps() -> impl Iterator<Item = &'static RenderFrameGap> {
    RENDER_FRAME_GAPS.iter().chain(RENDER_FRAME_STATE_DEFAULTS)
}

/// List entries that declare `field` of `structure` as missing from the state.
fn contradicted(structure: &str, field: &str) -> Vec<&'static str> {
    if OTHER_FACTS.contains(&(structure, field)) {
        return Vec::new();
    }
    let field = field.to_lowercase();
    gaps()
        .filter(|gap| gap.absent.iter().any(|part| field.contains(part)))
        .map(|gap| gap.field)
        .collect()
}

#[test]
fn state_fields_are_the_ones_the_lists_were_checked_against() {
    for (structure, source, fields) in STATE_FIELDS {
        let known: BTreeSet<&str> = fields.split_whitespace().collect();
        let found = members(source, structure);
        let found: BTreeSet<&str> = found.iter().map(String::as_str).collect();
        let new: Vec<_> = found.difference(&known).collect();
        let gone: Vec<_> = known.difference(&found).collect();
        assert!(
            new.is_empty() && gone.is_empty(),
            "{structure}: new fields {new:?}, removed {gone:?}. Check RENDER_FRAME_GAPS and \
             RENDER_FRAME_STATE_DEFAULTS (render_frame.rs) against them, then update STATE_FIELDS."
        );
    }
}

#[test]
fn no_state_field_carries_a_fact_the_lists_call_missing() {
    for (structure, source, _) in STATE_FIELDS {
        for field in members(source, structure) {
            let entries = contradicted(structure, &field);
            assert!(
                entries.is_empty(),
                "the state has {structure}.{field}, but the frame lists still call it missing: {entries:?}"
            );
        }
    }
    for (structure, field) in OTHER_FACTS {
        let source = STATE_FIELDS
            .iter()
            .find(|s| s.0 == *structure)
            .expect("structure")
            .1;
        assert!(
            members(source, structure).iter().any(|f| f == field),
            "{structure}.{field}"
        );
    }
}

/// Every entry names what is missing, except the two whose data is already carried.
#[test]
fn every_entry_is_guarded() {
    let unguarded: Vec<&str> = gaps()
        .filter(|g| g.absent.is_empty())
        .map(|g| g.field)
        .collect();
    assert_eq!(
        unguarded,
        [
            "cities[].badge kolejka produkcji",
            "hexState[] wycinka w toku"
        ]
    );
}

/// The guard itself reports a field added to the state (names as D6 would give them).
#[test]
fn a_new_field_is_reported() {
    let source = "pub struct PlayableUnit {\n    /// Web.\n    #[serde(default)]\n    pub embarked: bool,\n}\n";
    assert_eq!(members(source, "PlayableUnit"), ["embarked"]);
    for (field, entry) in [
        ("embarked", "units[].embarked / units[].inGarnizon"),
        (
            "in_garnizon",
            "stacks.vitalsByRepId fortyfikacja / garnizon",
        ),
        ("pancerz_bonus_proc", "units[].armorBadgeLevel"),
        ("trade_routes", "overlays.tradeRoutes"),
        ("okolica_reczne", "overlays.workerFields wybor pol miasta"),
        ("city_order_state", "cities[] bunt / wzrost na zywo"),
    ] {
        assert!(
            contradicted("PlayableUnit", field).contains(&entry),
            "{field}"
        );
    }
    assert!(
        contradicted("PlayableUnit", "is_general").contains(&"units[].isGeneral / units[].dimmed")
    );
}

/// The state carries a production queue and the frame does not show it yet. When D3-31 connects the plate, this
/// test turns red together with the list entry it belongs to.
#[test]
fn production_queue_is_still_the_named_gap() {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("session");
    game.found_first_city(None).expect("first city");
    let mut state = game.state().clone();
    let city = state.cities[0].id;
    state.city_prod_by_city.insert(
        city,
        PlayableCityProduction {
            kolejka: vec![PlayableProductionItem {
                kind: PlayableProductionKind::Budynek,
                id: "spichlerz".to_owned(),
                nazwa: "Spichlerz".to_owned(),
                koszt: 40.0,
                postep: None,
                is_general: None,
            }],
            ..PlayableCityProduction::default()
        },
    );
    let mut session = PlayableFogSession::for_new_game(&state);
    let frame = build_render_frame(
        &state,
        &mut session,
        PlayerId::new(1),
        &RenderUiParams::default(),
    )
    .expect("frame");
    let badge = &frame.cities[0].badge;
    assert!(!badge.prod_active && badge.prod_id.is_none(), "{badge:?}");
    assert!(gaps().any(|g| g.field == "cities[].badge kolejka produkcji"));
}

/// The game carries a forest clearing in progress and the frame does not show it yet: outside the build mode it is
/// the same frame. When D3-2 connects the mark, this test turns red together with the list entry.
#[test]
fn clearing_in_progress_is_still_the_named_gap() {
    let mut start = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("session");
    start.found_first_city(None).expect("first city");
    let city = start.state().cities[0].position;
    let near: Vec<_> = start
        .state()
        .map
        .tiles
        .iter()
        .map(|t| t.position)
        .filter(|p| *p != city && p.x().abs_diff(city.x()) <= 1 && p.y().abs_diff(city.y()) <= 1)
        .collect();
    let ui = RenderUiParams::default();
    let cleared = near.into_iter().any(|at| {
        let mut state = start.state().clone();
        let tile = state.map.tiles.iter_mut().find(|t| t.position == at);
        tile.expect("tile").terrain = PlayableTerrain::Forest;
        let mut game = PlayableGame::from_state(state);
        game.set_owner_praca_pool(1, 1_000_000.0).expect("pool");
        let before = session_render_frame(&mut game, None, &ui).expect("frame");
        if game
            .build_improvement("wyrab", i32::from(at.x()), i32::from(at.y()))
            .is_err()
        {
            return false;
        }
        let after = session_render_frame(&mut game, None, &ui).expect("frame");
        assert_eq!(before, after);
        true
    });
    assert!(cleared, "no hex next to the city takes a clearing");
    assert!(gaps().any(|g| g.field == "hexState[] wycinka w toku"));
}
