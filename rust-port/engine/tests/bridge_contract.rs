//! R-RUSTPORT-P4-371-T0-BRIDGE-CONTRACT-ROOT (= #374, D-371-6): kontrakt powloki Tauri
//! (`src-tauri/src/lib.rs`) i mostu (`engine/src/bridge.rs`), przeniesiony z root
//! `tests/bridge_contract.rs` (niekompilowanego przez zaden manifest ani CI) do testow engine.
//! Dopasowania `match` w `command_kind` i `result_kind` sa WYCZERPUJACE bez `_ =>`: nowy wariant
//! `EngineCommand` lub `BridgeResult` bez ramienia tutaj lamie kompilacje tego testu (cel D-371-6).

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use bridge::{
    BridgeErrorCode, BridgeEvent, BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge,
    EngineCommand, MockEngineAdapter, StartGameParams, CONTRACT_VERSION, EVENT_STATE_CHANGED,
    TAURI_COMMAND,
};
use serde_json::json;

const TAURI_SHELL: &str = include_str!("../../../src-tauri/src/lib.rs");

fn state_from(result: &BridgeResult) -> &bridge::EngineState {
    match result {
        BridgeResult::State { state } => state,
        BridgeResult::RenderLayers { .. } => panic!("expected State, got RenderLayers"),
        BridgeResult::RenderMap { .. } => panic!("expected State, got RenderMap"),
        BridgeResult::RenderFrame { .. } => panic!("expected State, got RenderFrame"),
    }
}

/// Wire `kind` of every `EngineCommand` variant, indexed by [`command_index`].
/// `COMMAND_KINDS.len()` is the declared number of variants: a new variant needs a new arm in
/// `command_index` (compile error otherwise), a new entry here and a new sample in `every_command`
/// (the completeness test fails otherwise).
const COMMAND_KINDS: [&str; 47] = [
    "create_session",
    "add_player",
    "select_unit",
    "move_unit",
    "cancel_planned_march",
    "advance_turn",
    "get_state",
    "declare_war",
    "get_render_layers",
    "get_render_map",
    "get_render_frame",
    "start_siege_storm",
    "step_siege_battle",
    "skip_siege_battle",
    "finish_siege_battle",
    "abort_siege_battle",
    "save_game",
    "load_game",
    "set_siege_battle_speed",
    "get_new_game_catalog",
    "found_first_city",
    "get_field_power",
    "get_tile_yield",
    "clear_selection",
    "build_improvement",
    "undo_improvement",
    "enqueue_city_production",
    "remove_city_production",
    "promote_city_production",
    "set_city_production_paused",
    "get_unit_card",
    "get_city_panel",
    "get_turn_events",
    "get_diplo_list",
    "set_research_target",
    "enqueue_research_target",
    "dequeue_research_target",
    "reorder_research_plan",
    "get_human_research",
    "disband_unit",
    "resolve_field_battle",
    "cancel_field_battle",
    "toggle_dev_fog_full",
    "toggle_dev_reveal_all_land",
    "get_power_ranking",
    "get_game_end",
    "found_city",
];

/// Position of every `EngineCommand` variant in [`COMMAND_KINDS`]. Exhaustive on purpose (no
/// `_ =>`): a new command without an arm here is a compile error of this contract test.
fn command_index(command: &EngineCommand) -> usize {
    match command {
        EngineCommand::CreateSession { .. } => 0,
        EngineCommand::AddPlayer { .. } => 1,
        EngineCommand::SelectUnit { .. } => 2,
        EngineCommand::MoveUnit { .. } => 3,
        EngineCommand::CancelPlannedMarch { .. } => 4,
        EngineCommand::AdvanceTurn => 5,
        EngineCommand::GetState => 6,
        EngineCommand::DeclareWar { .. } => 7,
        EngineCommand::GetRenderLayers { .. } => 8,
        EngineCommand::GetRenderMap => 9,
        EngineCommand::GetRenderFrame { .. } => 10,
        EngineCommand::StartSiegeStorm { .. } => 11,
        EngineCommand::StepSiegeBattle { .. } => 12,
        EngineCommand::SkipSiegeBattle => 13,
        EngineCommand::FinishSiegeBattle => 14,
        EngineCommand::AbortSiegeBattle => 15,
        EngineCommand::SaveGame => 16,
        EngineCommand::LoadGame { .. } => 17,
        EngineCommand::SetSiegeBattleSpeed { .. } => 18,
        EngineCommand::GetNewGameCatalog { .. } => 19,
        EngineCommand::FoundFirstCity { .. } => 20,
        EngineCommand::GetFieldPower { .. } => 21,
        EngineCommand::GetTileYield { .. } => 22,
        EngineCommand::ClearSelection => 23,
        EngineCommand::BuildImprovement { .. } => 24,
        EngineCommand::UndoImprovement { .. } => 25,
        EngineCommand::EnqueueCityProduction { .. } => 26,
        EngineCommand::RemoveCityProduction { .. } => 27,
        EngineCommand::PromoteCityProduction { .. } => 28,
        EngineCommand::SetCityProductionPaused { .. } => 29,
        EngineCommand::GetUnitCard { .. } => 30,
        EngineCommand::GetCityPanel { .. } => 31,
        EngineCommand::GetTurnEvents => 32,
        EngineCommand::GetDiploList => 33,
        EngineCommand::SetResearchTarget { .. } => 34,
        EngineCommand::EnqueueResearchTarget { .. } => 35,
        EngineCommand::DequeueResearchTarget { .. } => 36,
        EngineCommand::ReorderResearchPlan { .. } => 37,
        EngineCommand::GetHumanResearch => 38,
        EngineCommand::DisbandUnit { .. } => 39,
        EngineCommand::ResolveFieldBattle => 40,
        EngineCommand::CancelFieldBattle => 41,
        EngineCommand::ToggleDevFogFull => 42,
        EngineCommand::ToggleDevRevealAllLand => 43,
        EngineCommand::GetPowerRanking => 44,
        EngineCommand::GetGameEnd => 45,
        EngineCommand::FoundCity { .. } => 46,
    }
}

/// Wire `kind` of a command (via the exhaustive [`command_index`]).
fn command_kind(command: &EngineCommand) -> &'static str {
    COMMAND_KINDS[command_index(command)]
}

/// Name of every `BridgeResult` variant. Exhaustive on purpose (no `_ =>`).
fn result_kind(result: &BridgeResult) -> &'static str {
    match result {
        BridgeResult::State { .. } => "State",
        BridgeResult::RenderLayers { .. } => "RenderLayers",
        BridgeResult::RenderMap { .. } => "RenderMap",
        BridgeResult::RenderFrame { .. } => "RenderFrame",
    }
}

/// One sample of every `EngineCommand` variant. Completeness is asserted by
/// `every_command_serializes_with_its_wire_kind_and_round_trips`: every index of
/// [`COMMAND_KINDS`] must be hit exactly once.
fn every_command() -> Vec<EngineCommand> {
    vec![
        EngineCommand::CreateSession {
            params: StartGameParams::default(),
        },
        EngineCommand::AddPlayer {
            id: 2,
            name: "AI".to_owned(),
        },
        EngineCommand::SelectUnit { unit_id: 1 },
        EngineCommand::MoveUnit {
            unit_id: 1,
            destination: civ_engine::PositionDto::new(1, 1),
            attack_unit_id: None,
        },
        EngineCommand::CancelPlannedMarch {
            unit_id: 1,
            force: false,
        },
        EngineCommand::AdvanceTurn,
        EngineCommand::GetState,
        EngineCommand::DeclareWar {
            declarer: 1,
            target: 2,
        },
        EngineCommand::GetRenderLayers { seat: None },
        EngineCommand::GetRenderMap,
        EngineCommand::GetRenderFrame {
            seat: None,
            ui: None,
        },
        EngineCommand::StartSiegeStorm {
            city_id: 1,
            unit_id: 7,
        },
        EngineCommand::StepSiegeBattle {
            wall_ms: bridge::WallMs(16.0),
        },
        EngineCommand::SkipSiegeBattle,
        EngineCommand::FinishSiegeBattle,
        EngineCommand::AbortSiegeBattle,
        EngineCommand::SaveGame,
        EngineCommand::LoadGame {
            save: "{}".to_owned(),
        },
        EngineCommand::SetSiegeBattleSpeed {
            idx: 3,
            clamp: false,
        },
        EngineCommand::GetNewGameCatalog {
            map_size_menu_label: Some("Standardowy".to_owned()),
            start_epoch_id: None,
            world_type_menu_label: None,
            world_density_labels: None,
            city_states_count_raw: None,
            civ_matrix_civ_key: None,
            civ_start_epochs: None,
            civ_selected_epoch_id: None,
            civ_availability_batch: None,
            new_game_limits: None,
        },
        EngineCommand::FoundFirstCity {
            position: Some(civ_engine::PositionDto::new(3, 4)),
        },
        EngineCommand::FoundCity {
            position: civ_engine::PositionDto::new(3, 4),
        },
        EngineCommand::GetFieldPower { unit_ids: vec![1] },
        EngineCommand::GetTileYield { q: 1, r: 1 },
        EngineCommand::ClearSelection,
        EngineCommand::BuildImprovement {
            key: "farma".to_owned(),
            q: 2,
            r: 3,
        },
        EngineCommand::UndoImprovement {
            key: "farma".to_owned(),
            q: 2,
            r: 3,
        },
        EngineCommand::EnqueueCityProduction {
            city_id: 1,
            item_kind: civ_engine::domain::city_capture_apply::PlayableProductionKind::Budynek,
            id: "koszary".to_owned(),
        },
        EngineCommand::RemoveCityProduction {
            city_id: 1,
            index: 0,
        },
        EngineCommand::PromoteCityProduction {
            city_id: 1,
            index: 1,
        },
        EngineCommand::SetCityProductionPaused {
            city_id: 1,
            paused: true,
        },
        EngineCommand::GetUnitCard { unit_id: 1 },
        EngineCommand::GetCityPanel { city_id: 1 },
        EngineCommand::GetTurnEvents,
        EngineCommand::GetDiploList,
        EngineCommand::SetResearchTarget {
            tech_id: "sample_tech".to_owned(),
        },
        EngineCommand::EnqueueResearchTarget {
            tech_id: "sample_tech".to_owned(),
        },
        EngineCommand::DequeueResearchTarget {
            tech_id: "sample_tech".to_owned(),
        },
        EngineCommand::ReorderResearchPlan {
            from_index: 0,
            to_index: 1,
        },
        EngineCommand::GetHumanResearch,
        EngineCommand::DisbandUnit { unit_id: 1 },
        EngineCommand::ResolveFieldBattle,
        EngineCommand::CancelFieldBattle,
        EngineCommand::ToggleDevFogFull,
        EngineCommand::ToggleDevRevealAllLand,
        EngineCommand::GetPowerRanking,
        EngineCommand::GetGameEnd,
    ]
}

/// R-CLAUDE-R3D-ZAZNACZENIE-B: `clear_selection` (web `clearPlayerUnitSelection`,
/// `main.ts:7090-7106` @ `07d2fbd72`) clears `selectedId` in the session state, so a later read
/// (the 3D window refresh) keeps it cleared; the mock without a session rejects it explicitly.
#[test]
fn clear_selection_clears_the_session_selection_for_good() {
    let encoded = serde_json::to_value(EngineCommand::ClearSelection).expect("serialize");
    assert_eq!(encoded, json!({"kind": "clear_selection"}));
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    let err = mock
        .handle(BridgeRequest::new(
            "no-session",
            EngineCommand::ClearSelection,
        ))
        .expect_err("mock without a session");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    bridge
        .handle(BridgeRequest::new(
            "select",
            EngineCommand::SelectUnit { unit_id: 1 },
        ))
        .expect("select_unit");
    assert_eq!(bridge.adapter().state().selected_unit_id, Some(1));
    bridge
        .handle(BridgeRequest::new("clear", EngineCommand::ClearSelection))
        .expect("clear_selection");
    let state = bridge.adapter().state();
    assert_eq!(state.selected_unit_id, None);
    assert!(state.units.iter().all(|u| !u.selected), "no unit flagged");
    let read = bridge
        .handle(BridgeRequest::new("read", EngineCommand::GetState))
        .expect("get_state");
    assert_eq!(state_from(&read.response.result).selected_unit_id, None);
    // Clearing twice is a no-op, not an error.
    bridge
        .handle(BridgeRequest::new("again", EngineCommand::ClearSelection))
        .expect("clear twice");
}

/// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1: the siege battle commands are additive (wire shape fixed here) and
/// the old response shape has no `siegeBattle` key.
#[test]
fn siege_battle_commands_have_a_fixed_wire_shape_and_old_responses_are_unchanged() {
    let cases = [
        (
            EngineCommand::StartSiegeStorm {
                city_id: 1,
                unit_id: 7,
            },
            json!({"kind": "start_siege_storm", "city_id": 1, "unit_id": 7}),
        ),
        (
            EngineCommand::StepSiegeBattle {
                wall_ms: bridge::WallMs(16.5),
            },
            json!({"kind": "step_siege_battle", "wall_ms": 16.5}),
        ),
        (
            EngineCommand::SkipSiegeBattle,
            json!({"kind": "skip_siege_battle"}),
        ),
        (
            EngineCommand::FinishSiegeBattle,
            json!({"kind": "finish_siege_battle"}),
        ),
        (
            EngineCommand::AbortSiegeBattle,
            json!({"kind": "abort_siege_battle"}),
        ),
        // R-RUSTPORT-P4-407-FQ-SPEED-BRIDGE-Q1 (D-407-1): `_setSpeedIdx(idx, { clamp })`.
        (
            EngineCommand::SetSiegeBattleSpeed {
                idx: -1,
                clamp: true,
            },
            json!({"kind": "set_siege_battle_speed", "idx": -1, "clamp": true}),
        ),
        (
            EngineCommand::SetSiegeBattleSpeed {
                idx: 10,
                clamp: false,
            },
            json!({"kind": "set_siege_battle_speed", "idx": 10, "clamp": false}),
        ),
    ];
    for (command, wire) in cases {
        assert_eq!(serde_json::to_value(&command).expect("serializes"), wire);
        let back: EngineCommand = serde_json::from_value(wire).expect("deserializes");
        assert_eq!(back, command);
    }
    // `clamp` omitted on the wire = `_setSpeedIdx(idx)` without options (wrap, the `_cycleSpeed` path).
    let no_clamp: EngineCommand =
        serde_json::from_value(json!({"kind": "set_siege_battle_speed", "idx": 4}))
            .expect("deserializes");
    assert_eq!(
        no_clamp,
        EngineCommand::SetSiegeBattleSpeed {
            idx: 4,
            clamp: false
        }
    );
    assert!(
        serde_json::from_value::<EngineCommand>(json!({"kind": "set_siege_battle_speed"})).is_err()
    );
    assert!(EngineCommand::SetSiegeBattleSpeed {
        idx: 0,
        clamp: true
    }
    .is_siege_battle());
    assert_eq!(
        CONTRACT_VERSION, 1,
        "additive command, contract version unchanged"
    );
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let read = bridge
        .handle(BridgeRequest::new("read", EngineCommand::GetState))
        .expect("get_state");
    let encoded = serde_json::to_value(&read.response).expect("response serializes");
    assert!(
        encoded.get("siegeBattle").is_none(),
        "old commands keep the response JSON without siegeBattle"
    );
    let keys: Vec<&str> = encoded
        .as_object()
        .expect("object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(keys, ["contractVersion", "requestId", "result"]);
    // Battle commands without a running battle are explicit rejections, not panics.
    for command in [
        EngineCommand::StepSiegeBattle {
            wall_ms: bridge::WallMs(16.0),
        },
        EngineCommand::SkipSiegeBattle,
        EngineCommand::FinishSiegeBattle,
        EngineCommand::AbortSiegeBattle,
        EngineCommand::SetSiegeBattleSpeed {
            idx: 3,
            clamp: false,
        },
    ] {
        let error = bridge
            .handle(BridgeRequest::new("battle", command))
            .expect_err("no battle in progress");
        assert_eq!(error.code, BridgeErrorCode::EngineRejected);
        assert!(error.message.contains("no battle in progress"), "{error:?}");
        // R-RUSTPORT-P4-1I6-DLUGI-Q1 (D-1I6-ERR): the battle error travels as a type next to its text.
        assert_eq!(
            error.siege_battle,
            Some(bridge::SiegeBattleErrorDto::NoActiveBattle),
            "{error:?}"
        );
        let wire = serde_json::to_value(&error).expect("error serializes");
        assert_eq!(wire["siegeBattle"], json!({"code": "no_active_battle"}));
    }
    // Non-battle errors keep the old error JSON (no `siegeBattle` key).
    let other = bridge
        .handle(BridgeRequest::new(" ", EngineCommand::GetState))
        .expect_err("blank request id");
    assert_eq!(other.siege_battle, None);
    let keys: Vec<String> = serde_json::to_value(&other)
        .expect("error serializes")
        .as_object()
        .expect("object")
        .keys()
        .cloned()
        .collect();
    assert_eq!(keys, ["code", "message"]);
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    let error = mock
        .handle(BridgeRequest::new("battle", EngineCommand::SkipSiegeBattle))
        .expect_err("mock without session rejects");
    assert_eq!(error.code, BridgeErrorCode::EngineRejected);
}

#[test]
fn every_command_serializes_with_its_wire_kind_and_round_trips() {
    let commands = every_command();
    let mut covered = [false; COMMAND_KINDS.len()];
    for command in &commands {
        let index = command_index(command);
        assert!(
            index < COMMAND_KINDS.len(),
            "command_index {index} outside COMMAND_KINDS for {command:?}"
        );
        assert!(
            !covered[index],
            "duplicate sample for {}",
            COMMAND_KINDS[index]
        );
        covered[index] = true;
    }
    let missing: Vec<&str> = COMMAND_KINDS
        .iter()
        .zip(covered)
        .filter(|(_, hit)| !hit)
        .map(|(kind, _)| *kind)
        .collect();
    assert!(
        missing.is_empty(),
        "every_command misses samples: {missing:?}"
    );
    assert_eq!(
        commands.len(),
        COMMAND_KINDS.len(),
        "one sample per variant"
    );
    let mut unique_kinds = COMMAND_KINDS.to_vec();
    unique_kinds.sort_unstable();
    unique_kinds.dedup();
    assert_eq!(
        unique_kinds.len(),
        COMMAND_KINDS.len(),
        "wire kinds are unique"
    );
    for command in commands {
        let request = BridgeRequest::new("kind", command.clone());
        let encoded = serde_json::to_value(&request).expect("request serializes");
        assert_eq!(encoded["command"]["kind"], command_kind(&command));
        let decoded: BridgeRequest = serde_json::from_value(encoded).expect("request deserializes");
        assert_eq!(decoded.command, command);
    }
}

#[test]
fn new_game_catalog_query_returns_confirmed_city_state_menu_helpers() {
    use civ_engine::domain::mapgen::params;

    let map_label = "Standardowy";
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "catalog-city-states",
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: Some(map_label.to_owned()),
                start_epoch_id: None,
                world_type_menu_label: None,
                world_density_labels: None,
                city_states_count_raw: None,
                civ_matrix_civ_key: None,
                civ_start_epochs: None,
                civ_selected_epoch_id: None,
                civ_availability_batch: None,
                new_game_limits: None,
            },
        ))
        .expect("read-only catalog query succeeds");

    assert!(dispatch.events.is_empty(), "catalog query emits no events");
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    let query = &response["newGameCatalog"]["newGameQueries"];
    let expected_menu = params::miasta_panstwa_menu_for_map_label(map_label);
    assert_eq!(query["mapSizeMenuLabel"], map_label);
    assert_eq!(
        query["miastaPanstwaMenuForMapLabel"]["opts"],
        json!(expected_menu.opts)
    );
    assert_eq!(
        query["miastaPanstwaMenuForMapLabel"]["descs"],
        json!(expected_menu.descs)
    );
    assert_eq!(
        query["miastaPanstwaMenuForMapLabel"]["domyslny"],
        json!(expected_menu.domyslny)
    );
    assert_eq!(
        query["defaultMiastaPanstwaFromMapLabel"],
        params::default_miasta_panstwa_from_map_label(map_label)
    );
}

fn assert_civ_roster_query_matches_canonical_helpers(map_label: &str, epoch_id: &str) {
    use civ_engine::data::civilizations::{CivsFile, CIVS_JSON};
    use civ_engine::domain::mapgen::params;
    use civ_engine::domain::unit_epoch::CivEntryRow;

    let civs: CivsFile = serde_json::from_str(CIVS_JSON).expect("embedded civ roster parses");
    let start_epochs: Vec<Vec<&str>> = civs
        .cywilizacje
        .iter()
        .map(|civ| civ.epoki_startowe.iter().map(String::as_str).collect())
        .collect();
    let civ_roster: Vec<CivEntryRow<'_>> = civs
        .cywilizacje
        .iter()
        .zip(start_epochs.iter())
        .map(|(civ, legacy_epochs)| CivEntryRow {
            ikona_id: Some(civ.ikona_id.as_str()),
            epoka_wejscia: Some(civ.epoka_wejscia.as_str()),
            epoki_startowe: Some(legacy_epochs.as_slice()),
        })
        .collect();

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let before = bridge.adapter().state().clone();
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "catalog-civ-types",
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: Some(map_label.to_owned()),
                start_epoch_id: Some(epoch_id.to_owned()),
                world_type_menu_label: None,
                world_density_labels: None,
                city_states_count_raw: None,
                civ_matrix_civ_key: None,
                civ_start_epochs: None,
                civ_selected_epoch_id: None,
                civ_availability_batch: None,
                new_game_limits: None,
            },
        ))
        .expect("read-only roster query succeeds for a supported epoch");
    assert!(dispatch.events.is_empty(), "roster query emits no events");
    assert_eq!(
        bridge.adapter().state(),
        &before,
        "roster query does not mutate state"
    );

    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    let query = &response["newGameCatalog"]["newGameQueries"];
    assert_eq!(query["mapSizeMenuLabel"], map_label);
    assert_eq!(query["civTypes"]["startEpochId"], epoch_id);
    let expected_menu =
        params::civ_types_menu_for_map_label(map_label, Some(epoch_id), Some(&civ_roster));
    assert_eq!(
        query["civTypes"]["civTypesMenuForMapLabel"]["opts"],
        json!(expected_menu.opts)
    );
    assert_eq!(
        query["civTypes"]["civTypesMenuForMapLabel"]["descs"],
        json!(expected_menu.descs)
    );
    assert_eq!(
        query["civTypes"]["civTypesMenuForMapLabel"]["domyslny"],
        json!(expected_menu.domyslny)
    );
    assert_eq!(
        query["civTypes"]["defaultCivTypesFromMapLabel"],
        params::default_civ_types_from_map_label(map_label, Some(epoch_id), Some(&civ_roster))
    );
    assert_eq!(
        query["civTypes"]["maxCivTypesForStartEpoch"],
        params::max_civ_types_for_start_epoch(epoch_id, &civ_roster)
    );
}

#[test]
fn new_game_catalog_roster_queries_match_canonical_helpers_for_valid_inputs() {
    assert_civ_roster_query_matches_canonical_helpers("Standardowy", "braz");
}

#[test]
fn new_game_catalog_roster_queries_pass_unknown_map_label_to_canonical_helpers() {
    assert_civ_roster_query_matches_canonical_helpers("Unknown map label", "braz");
}

fn assert_world_queries_match_canonical_helpers(
    world_type_menu_label: &str,
    world_density_labels: bridge::WorldDensityLabelsInput,
) {
    use civ_engine::domain::mapgen::params;

    let expected_world_type = params::typ_swiata_from_menu_label(world_type_menu_label);
    let expected_land_fraction = params::default_land_fraction_percent_for_typ(expected_world_type);
    let expected_preset = params::world_generation_preset_from_labels(
        &world_density_labels.resources,
        &world_density_labels.rivers,
        &world_density_labels.desert,
        &world_density_labels.forest,
        world_density_labels.relief.as_deref(),
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let before = bridge.adapter().state().clone();
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "catalog-world-queries",
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: None,
                start_epoch_id: None,
                world_type_menu_label: Some(world_type_menu_label.to_owned()),
                world_density_labels: Some(world_density_labels.clone()),
                city_states_count_raw: None,
                civ_matrix_civ_key: None,
                civ_start_epochs: None,
                civ_selected_epoch_id: None,
                civ_availability_batch: None,
                new_game_limits: None,
            },
        ))
        .expect("world query returns canonical helper results");

    assert!(dispatch.events.is_empty(), "world query emits no events");
    assert_eq!(
        bridge.adapter().state(),
        &before,
        "world query does not mutate state"
    );
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    let query = &response["newGameCatalog"]["worldQueries"];
    assert_eq!(query["worldTypeMenuLabel"], world_type_menu_label);
    assert_eq!(
        query["worldDensityLabels"],
        serde_json::to_value(&world_density_labels).expect("labels serialize")
    );
    assert_eq!(query["worldType"], expected_world_type.to_string());
    assert_eq!(query["defaultLandFractionPercent"], expected_land_fraction);
    assert_eq!(
        query["worldGenerationPreset"]["resources"],
        expected_preset.resources.key()
    );
    assert_eq!(
        query["worldGenerationPreset"]["rivers"],
        expected_preset.rivers.key()
    );
    assert_eq!(
        query["worldGenerationPreset"]["desert"],
        expected_preset.desert.key()
    );
    assert_eq!(
        query["worldGenerationPreset"]["forest"],
        expected_preset.forest.key()
    );
    assert_eq!(
        query["worldGenerationPreset"]["relief"],
        expected_preset.relief.key()
    );
}

#[test]
fn new_game_catalog_world_queries_match_canonical_helpers_for_valid_inputs() {
    assert_world_queries_match_canonical_helpers(
        "Wyspy",
        bridge::WorldDensityLabelsInput {
            resources: "Normalnie".to_owned(),
            rivers: "Normalnie".to_owned(),
            desert: "Normalnie".to_owned(),
            forest: "Normalnie".to_owned(),
            relief: None,
        },
    );
}

#[test]
fn new_game_catalog_world_queries_delegate_unknown_labels_to_canonical_helpers() {
    assert_world_queries_match_canonical_helpers(
        "Unknown world label",
        bridge::WorldDensityLabelsInput {
            resources: "Unknown density".to_owned(),
            rivers: "Unknown density".to_owned(),
            desert: "Unknown density".to_owned(),
            forest: "Unknown density".to_owned(),
            relief: Some(String::new()),
        },
    );
}

#[test]
fn get_new_game_catalog_omits_absent_optional_world_inputs_on_the_wire() {
    let request = BridgeRequest::new(
        "catalog-empty-world-inputs",
        EngineCommand::GetNewGameCatalog {
            map_size_menu_label: None,
            start_epoch_id: None,
            world_type_menu_label: None,
            world_density_labels: None,
            city_states_count_raw: None,
            civ_matrix_civ_key: None,
            civ_start_epochs: None,
            civ_selected_epoch_id: None,
            civ_availability_batch: None,
            new_game_limits: None,
        },
    );
    let encoded = serde_json::to_value(&request).expect("request serializes");
    assert_eq!(encoded["command"], json!({"kind": "get_new_game_catalog"}));
}

#[test]
fn new_game_catalog_clamps_city_state_count_with_provider_default_and_remains_read_only() {
    use civ_engine::domain::mapgen::params;

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let before = bridge.adapter().state().clone();
    let raw = serde_json::Number::from_f64(3.75).expect("finite JSON number");
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "catalog-city-state-clamp",
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: None,
                start_epoch_id: None,
                world_type_menu_label: None,
                world_density_labels: None,
                city_states_count_raw: Some(raw.clone()),
                civ_matrix_civ_key: None,
                civ_start_epochs: None,
                civ_selected_epoch_id: None,
                civ_availability_batch: None,
                new_game_limits: None,
            },
        ))
        .expect("read-only clamp query succeeds");

    assert!(dispatch.events.is_empty(), "clamp query emits no events");
    assert_eq!(
        bridge.adapter().state(),
        &before,
        "clamp query does not mutate state"
    );
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    assert_eq!(
        response["newGameCatalog"]["cityStatesCountClamped"],
        json!(params::clamp_miasta_panstwa_count(
            raw.as_f64().unwrap(),
            false
        ))
    );
    assert!(response["newGameCatalog"]["newGameQueries"].is_null());
    assert!(response["newGameCatalog"]["worldQueries"].is_null());

    let zero_raw = serde_json::Number::from_f64(0.0).expect("finite JSON number");
    let zero_dispatch = bridge
        .handle(BridgeRequest::new(
            "catalog-city-state-clamp-zero",
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: None,
                start_epoch_id: None,
                world_type_menu_label: None,
                world_density_labels: None,
                city_states_count_raw: Some(zero_raw.clone()),
                civ_matrix_civ_key: None,
                civ_start_epochs: None,
                civ_selected_epoch_id: None,
                civ_availability_batch: None,
                new_game_limits: None,
            },
        ))
        .expect("default clamp query handles zero input");
    assert!(zero_dispatch.events.is_empty());
    assert_eq!(bridge.adapter().state(), &before);
    let zero_response = serde_json::to_value(&zero_dispatch.response).expect("response serializes");
    assert_eq!(
        zero_response["newGameCatalog"]["cityStatesCountClamped"],
        json!(params::clamp_miasta_panstwa_count(
            zero_raw.as_f64().unwrap(),
            false
        ))
    );
}

#[test]
fn new_game_catalog_civ_matrix_profile_matches_canonical_builder_for_known_and_unknown_keys() {
    use civ_engine::domain::civ_matrix::{load_civ_matrix, semantic};

    fn query_profile(civ_key: &str) -> serde_json::Value {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let before = bridge.adapter().state().clone();
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "catalog-civ-matrix-profile",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: None,
                    start_epoch_id: None,
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: Some(civ_key.to_owned()),
                    civ_start_epochs: None,
                    civ_selected_epoch_id: None,
                    civ_availability_batch: None,
                    new_game_limits: None,
                },
            ))
            .expect("read-only civ matrix profile query succeeds");
        assert!(dispatch.events.is_empty(), "profile query emits no events");
        assert_eq!(
            bridge.adapter().state(),
            &before,
            "profile query does not mutate state"
        );
        let response = serde_json::to_value(&dispatch.response).expect("response serializes");
        response["newGameCatalog"]["civMatrixProfile"].clone()
    }

    let data = load_civ_matrix();
    let context = semantic::SemanticContext::new(data);
    for civ_key in ["grecy", "unknown-civ-for-contract-test"] {
        let expected = semantic::build_civ_matrix_semantic_profile(&context, civ_key);
        let actual = query_profile(civ_key);
        assert_eq!(actual["civilizationId"], expected.civilization_id);
        assert_eq!(actual["civilizationName"], expected.civilization_name);
        assert_eq!(actual["parameterCount"], json!(expected.parameter_count));
        assert_eq!(actual["activeCount"], json!(expected.active_count));
        assert_eq!(actual["inactiveCount"], json!(expected.inactive_count));
        match expected.blocked_reason_pl {
            Some(reason) => assert_eq!(actual["blockedReasonPl"], reason),
            None => assert!(actual.get("blockedReasonPl").is_none()),
        }
        assert_eq!(
            actual["cells"].as_array().unwrap().len(),
            expected.cells.len()
        );
        for (actual_cell, expected_cell) in actual["cells"]
            .as_array()
            .unwrap()
            .iter()
            .zip(expected.cells.iter())
        {
            assert_eq!(
                actual_cell["paramLabel"],
                semantic::civ_matrix_parameter_label_pl(&expected_cell.parameter_id)
            );
            assert_eq!(
                actual_cell["formatted"],
                semantic::civ_matrix_formatted_value(expected_cell.raw_value, &expected_cell.unit)
            );
            assert_eq!(
                actual_cell["intensity"],
                json!(expected_cell.signed_intensity)
            );
            assert_eq!(
                actual_cell["visibleByDefault"],
                json!(semantic::status_allows_default_visibility(
                    expected_cell.consumer_status
                ))
            );
            assert_eq!(
                actual_cell["baselineFormatted"],
                semantic::civ_matrix_formatted_value(
                    expected_cell.baseline_value,
                    &expected_cell.unit
                )
            );
            assert_eq!(
                actual_cell["intensityLabel"],
                semantic::civ_matrix_intensity_label(expected_cell.signed_intensity)
            );
            assert_eq!(actual_cell["parameterId"], expected_cell.parameter_id);
            assert_eq!(actual_cell["domain"], expected_cell.domain);
            assert_eq!(
                actual_cell["consumerStatus"],
                expected_cell.consumer_status.name()
            );
            assert_eq!(actual_cell["statusLabelPl"], expected_cell.status_label_pl);
            assert_eq!(
                actual_cell["statusReasonPl"],
                expected_cell.status_reason_pl
            );
            assert_eq!(actual_cell["explanationPl"], expected_cell.explanation_pl);
            assert_eq!(actual_cell["label"], expected_cell.label.name());
            assert_eq!(actual_cell["polarity"], expected_cell.polarity.name());
        }
    }
}

#[test]
fn new_game_catalog_civ_availability_uses_only_start_epoch_list_and_matches_canonical_helper() {
    use civ_engine::data::civilizations::{CivsFile, CIVS_JSON};
    use civ_engine::domain::unit_epoch::{is_civ_available_at_game_epoch, CivEntryRow};

    fn query_availability(epoki_startowe: &[String], epoch_id: &str) -> bool {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let before = bridge.adapter().state().clone();
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "catalog-civ-availability",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: None,
                    start_epoch_id: None,
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs: Some(epoki_startowe.to_vec()),
                    civ_selected_epoch_id: Some(epoch_id.to_owned()),
                    civ_availability_batch: None,
                    new_game_limits: None,
                },
            ))
            .expect("paired availability query succeeds");
        assert!(dispatch.events.is_empty());
        assert_eq!(bridge.adapter().state(), &before);
        let response = serde_json::to_value(&dispatch.response).expect("response serializes");
        response["newGameCatalog"]["civAvailableAtEpoch"]
            .as_bool()
            .expect("availability result is a boolean")
    }

    fn canonical_availability(epoki_startowe: &[String], epoch_id: &str) -> bool {
        let epoch_refs: Vec<&str> = epoki_startowe.iter().map(String::as_str).collect();
        is_civ_available_at_game_epoch(
            CivEntryRow {
                ikona_id: None,
                epoka_wejscia: None,
                epoki_startowe: Some(&epoch_refs),
            },
            epoch_id,
        )
    }

    // Use the exact current CIVS_JSON row consumed by the catalog, but pass only its legacy list,
    // matching the frontend provider signature and deliberately omitting epokaWejscia.
    let civs: CivsFile = serde_json::from_str(CIVS_JSON).expect("embedded civ roster parses");
    let current_row = civs
        .cywilizacje
        .iter()
        .find(|civ| civ.ikona_id == "grecy")
        .expect("current roster contains the Greci row");
    let current_start_epochs = current_row.epoki_startowe.clone();
    for epoch_id in ["kamien", "braz", "zelazo", "unrecognized-epoch"] {
        assert_eq!(
            query_availability(&current_start_epochs, epoch_id),
            canonical_availability(&current_start_epochs, epoch_id),
            "current roster row at {epoch_id}"
        );
    }

    let fallback_default = ["kamien", "braz", "zelazo"].map(str::to_owned);
    for epoch_id in ["kamien", "braz", "zelazo", "unrecognized-epoch"] {
        assert_eq!(
            query_availability(&[], epoch_id),
            query_availability(&fallback_default, epoch_id),
            "empty input matches the frontend's normalized default at {epoch_id}"
        );
    }

    let out_of_order_epochs = ["zelazo", "braz"].map(str::to_owned);
    assert!(query_availability(&out_of_order_epochs, "braz"));
    assert!(!query_availability(&out_of_order_epochs, "kamien"));
    assert!(query_availability(
        &out_of_order_epochs,
        "unrecognized-epoch"
    ));
}

/// R-CLAUDE-KATALOG-K2-A-20261221 (K2): the availability batch answers the whole civilization x epoch
/// matrix in ONE call and equals the single queries (same canonical rule, transport only).
#[test]
fn new_game_catalog_civ_availability_batch_equals_single_queries_in_one_call() {
    use bridge::CivAvailabilityQueryInput;
    use civ_engine::data::civilizations::{CivsFile, CIVS_JSON};

    fn catalog_command(
        single: Option<(Vec<String>, String)>,
        batch: Option<Vec<CivAvailabilityQueryInput>>,
    ) -> EngineCommand {
        let (civ_start_epochs, civ_selected_epoch_id) = match single {
            Some((epochs, epoch)) => (Some(epochs), Some(epoch)),
            None => (None, None),
        };
        EngineCommand::GetNewGameCatalog {
            map_size_menu_label: None,
            start_epoch_id: None,
            world_type_menu_label: None,
            world_density_labels: None,
            city_states_count_raw: None,
            civ_matrix_civ_key: None,
            civ_start_epochs,
            civ_selected_epoch_id,
            civ_availability_batch: batch,
            new_game_limits: None,
        }
    }

    let civs: CivsFile = serde_json::from_str(CIVS_JSON).expect("embedded civ roster parses");
    let epochs = [
        "kamien",
        "braz",
        "zelazo",
        "starozytnosc",
        "unrecognized-epoch",
    ];
    let mut queries = Vec::new();
    for civ in &civs.cywilizacje {
        for epoch in epochs {
            queries.push(CivAvailabilityQueryInput {
                start_epochs: civ.epoki_startowe.clone(),
                selected_epoch_id: epoch.to_owned(),
            });
        }
    }
    assert!(queries.len() >= 10, "matrix is non-trivial");

    // Single queries: one bridge call (and one response) per matrix cell.
    let mut single_bytes = 0usize;
    let mut singles = Vec::new();
    for query in &queries {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "k2-single",
                catalog_command(
                    Some((query.start_epochs.clone(), query.selected_epoch_id.clone())),
                    None,
                ),
            ))
            .expect("single availability query succeeds");
        let response = serde_json::to_value(&dispatch.response).expect("response serializes");
        single_bytes += response.to_string().len();
        singles.push(
            response["newGameCatalog"]["civAvailableAtEpoch"]
                .as_bool()
                .expect("single result is a boolean"),
        );
    }

    // Batch: ONE bridge call for the whole matrix.
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let before = bridge.adapter().state().clone();
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "k2-batch",
            catalog_command(None, Some(queries.clone())),
        ))
        .expect("batch availability query succeeds");
    assert!(dispatch.events.is_empty());
    assert_eq!(bridge.adapter().state(), &before);
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    let batch_bytes = response.to_string().len();
    let batch: Vec<bool> = response["newGameCatalog"]["civAvailabilityBatch"]
        .as_array()
        .expect("batch result is an array")
        .iter()
        .map(|value| value.as_bool().expect("batch item is a boolean"))
        .collect();
    assert_eq!(batch, singles, "batch == single results for every cell");
    assert!(batch.iter().any(|v| *v) && batch.iter().any(|v| !*v));
    assert!(response["newGameCatalog"]
        .get("civAvailableAtEpoch")
        .is_none());
    eprintln!(
        "K2 pomiar: single = {} wywolan, {} B lacznie; batch = 1 wywolanie, {} B",
        queries.len(),
        single_bytes,
        batch_bytes
    );

    // Empty batch is an empty answer; absent batch keeps the field out of the wire shape.
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "k2-empty",
            catalog_command(None, Some(Vec::new())),
        ))
        .expect("empty batch succeeds");
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    assert_eq!(
        response["newGameCatalog"]["civAvailabilityBatch"],
        serde_json::json!([])
    );
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let dispatch = bridge
        .handle(BridgeRequest::new("k2-absent", catalog_command(None, None)))
        .expect("plain catalog succeeds");
    let response = serde_json::to_value(&dispatch.response).expect("response serializes");
    assert!(response["newGameCatalog"]
        .get("civAvailabilityBatch")
        .is_none());
}

#[test]
fn new_game_catalog_civ_availability_rejects_unpaired_inputs() {
    let inputs = [
        (Some(vec!["kamien".to_owned()]), None),
        (None, Some("braz".to_owned())),
    ];
    for (civ_start_epochs, civ_selected_epoch_id) in inputs {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let error = bridge
            .handle(BridgeRequest::new(
                "catalog-civ-availability-unpaired",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: None,
                    start_epoch_id: None,
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs,
                    civ_selected_epoch_id,
                    civ_availability_batch: None,
                    new_game_limits: None,
                },
            ))
            .expect_err("half-present availability inputs are rejected");
        assert_eq!(error.code, BridgeErrorCode::EngineRejected);
    }
}

#[test]
fn render_queries_through_real_adapter_answer_their_variant_without_events() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create session succeeds");
    let session_generation = created
        .response
        .session_generation
        .expect("successful create returns a session generation");
    let cases = [
        (
            EngineCommand::GetRenderLayers { seat: None },
            "RenderLayers",
            false,
        ),
        (EngineCommand::GetRenderMap, "RenderMap", true),
        (
            EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            },
            "RenderFrame",
            true,
        ),
    ];
    for (command, expected, needs_session_generation) in cases {
        let kind = command_kind(&command);
        let mut request = BridgeRequest::new(kind, command);
        if needs_session_generation {
            request = request.with_session_generation(session_generation);
        }
        let dispatch = bridge
            .handle(request)
            .unwrap_or_else(|error| panic!("{kind} succeeds: {error:?}"));
        assert!(
            dispatch.events.is_empty(),
            "{kind} emits no StateChanged ({} events)",
            dispatch.events.len()
        );
        assert_eq!(dispatch.response.request_id, kind);
        assert_eq!(dispatch.response.contract_version, CONTRACT_VERSION);
        assert_eq!(
            dispatch.response.session_generation,
            Some(session_generation)
        );
        assert_eq!(result_kind(&dispatch.response.result), expected);
    }
}

#[test]
fn session_generation_distinguishes_identical_starts_and_binds_render_reads() {
    let params = StartGameParams::default();
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());

    let first = bridge
        .handle(BridgeRequest::new(
            "start-a",
            EngineCommand::CreateSession {
                params: params.clone(),
            },
        ))
        .expect("first session starts");
    let first_generation = first
        .response
        .session_generation
        .expect("first start returns a generation");
    let first_state = state_from(&first.response.result);
    let first_session_id = first_state.session_id.clone();
    assert_eq!(first.events.len(), 1);
    match &first.events[0] {
        BridgeEvent::StateChanged {
            session_generation, ..
        } => assert_eq!(*session_generation, Some(first_generation)),
    }
    assert_eq!(
        serde_json::to_value(&first.response).expect("first response serializes")
            ["sessionGeneration"],
        first_generation
    );
    assert_eq!(
        serde_json::to_value(&first.events[0]).expect("first event serializes")
            ["sessionGeneration"],
        first_generation
    );

    let second = bridge
        .handle(BridgeRequest::new(
            "start-b",
            EngineCommand::CreateSession { params },
        ))
        .expect("second identical session starts");
    let second_generation = second
        .response
        .session_generation
        .expect("second start returns a generation");
    assert_ne!(first_generation, second_generation);
    assert_eq!(
        state_from(&second.response.result).session_id,
        first_session_id,
        "the deterministic session ID stays the same for the identical seed and civ"
    );
    assert_eq!(second.events.len(), 1);
    match &second.events[0] {
        BridgeEvent::StateChanged {
            session_generation, ..
        } => assert_eq!(*session_generation, Some(second_generation)),
    }

    let missing = bridge
        .handle(BridgeRequest::new(
            "map-without-generation",
            EngineCommand::GetRenderMap,
        ))
        .expect_err("render map refuses a request without a generation");
    assert_eq!(missing.code, BridgeErrorCode::EngineRejected);
    assert!(missing.message.contains("sessionGeneration is required"));
    let missing_frame = bridge
        .handle(BridgeRequest::new(
            "frame-without-generation",
            EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            },
        ))
        .expect_err("render frame refuses a request without a generation");
    assert_eq!(missing_frame.code, BridgeErrorCode::EngineRejected);
    assert!(missing_frame
        .message
        .contains("sessionGeneration is required"));

    let stale = bridge
        .handle(
            BridgeRequest::new("map-from-old-start", EngineCommand::GetRenderMap)
                .with_session_generation(first_generation),
        )
        .expect_err("render map refuses the superseded session generation");
    assert_eq!(stale.code, BridgeErrorCode::EngineRejected);
    assert!(stale.message.contains("stale or foreign sessionGeneration"));
    let stale_frame = bridge
        .handle(
            BridgeRequest::new(
                "frame-from-old-start",
                EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: None,
                },
            )
            .with_session_generation(first_generation),
        )
        .expect_err("render frame refuses the superseded session generation");
    assert_eq!(stale_frame.code, BridgeErrorCode::EngineRejected);
    assert!(stale_frame
        .message
        .contains("stale or foreign sessionGeneration"));

    let map = bridge
        .handle(
            BridgeRequest::new("map-for-new-start", EngineCommand::GetRenderMap)
                .with_session_generation(second_generation),
        )
        .expect("render map reads the current session");
    assert_eq!(map.response.session_generation, Some(second_generation));
    assert!(map.events.is_empty());

    let frame = bridge
        .handle(
            BridgeRequest::new(
                "frame-for-new-start",
                EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: None,
                },
            )
            .with_session_generation(second_generation),
        )
        .expect("render frame reads the current session");
    assert_eq!(frame.response.session_generation, Some(second_generation));
    assert!(frame.events.is_empty());

    let mut other_bridge = EngineBridge::new(CivEngineAdapter::default());
    let foreign_session = other_bridge
        .handle(BridgeRequest::new(
            "foreign-start",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("other bridge starts its own session");
    let foreign_generation = foreign_session
        .response
        .session_generation
        .expect("other bridge returns a generation");
    assert_ne!(foreign_generation, second_generation);
    let foreign = bridge
        .handle(
            BridgeRequest::new("map-from-other-bridge", EngineCommand::GetRenderMap)
                .with_session_generation(foreign_generation),
        )
        .expect_err("render map refuses a generation from another bridge owner");
    assert_eq!(foreign.code, BridgeErrorCode::EngineRejected);
    let foreign_frame = bridge
        .handle(
            BridgeRequest::new(
                "frame-from-other-bridge",
                EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: None,
                },
            )
            .with_session_generation(foreign_generation),
        )
        .expect_err("render frame refuses a generation from another bridge owner");
    assert_eq!(foreign_frame.code, BridgeErrorCode::EngineRejected);
}

#[test]
fn failed_create_keeps_the_previous_session_generation_and_state() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let first = bridge
        .handle(BridgeRequest::new(
            "valid-start",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("valid session starts");
    let generation = first.response.session_generation.unwrap();
    let state = state_from(&first.response.result).clone();

    let mut invalid_params = StartGameParams::default();
    invalid_params.civ_id.clear();
    let error = bridge
        .handle(BridgeRequest::new(
            "invalid-start",
            EngineCommand::CreateSession {
                params: invalid_params,
            },
        ))
        .expect_err("invalid replacement session is rejected");
    assert_eq!(error.code, BridgeErrorCode::EngineRejected);

    let current = bridge
        .handle(BridgeRequest::new("read-current", EngineCommand::GetState))
        .expect("previous session remains readable");
    assert_eq!(current.response.session_generation, Some(generation));
    assert_eq!(state_from(&current.response.result), &state);

    let map = bridge
        .handle(
            BridgeRequest::new("map-after-failed-start", EngineCommand::GetRenderMap)
                .with_session_generation(generation),
        )
        .expect("the old generation still names the unchanged session");
    assert_eq!(map.response.session_generation, Some(generation));
}

#[test]
fn request_and_response_use_the_versioned_frontend_shape() {
    let request = BridgeRequest::new(
        "req-1",
        EngineCommand::AddPlayer {
            id: 7,
            name: "Ada".to_owned(),
        },
    );
    let encoded = serde_json::to_value(&request).expect("request serializes");
    assert_eq!(
        encoded,
        json!({
            "contractVersion": CONTRACT_VERSION,
            "requestId": "req-1",
            "command": {"kind": "add_player", "id": 7, "name": "Ada"}
        })
    );
    let render_request = serde_json::to_value(
        BridgeRequest::new("map-req", EngineCommand::GetRenderMap).with_session_generation(42),
    )
    .expect("session-scoped render request serializes");
    assert_eq!(
        render_request,
        json!({
            "contractVersion": CONTRACT_VERSION,
            "requestId": "map-req",
            "command": {"kind": "get_render_map"},
            "sessionGeneration": 42
        })
    );

    let decoded: BridgeRequest = serde_json::from_value(encoded).expect("request deserializes");
    assert_eq!(decoded, request);
}

#[test]
fn non_default_frontend_start_values_deserialize_into_the_rust_dto() {
    let payload = json!({
        "civId": "grecy",
        "civName": "Grecy",
        "epoch": "Epoka Brązu",
        "epochId": "braz",
        "difficulty": "Trudny",
        "mapSize": "Mały",
        "rivals": 3,
        "speed": "Szybka",
        "worldType": "Wyspy",
        "typSwiata": "wyspy",
        "seed": 99,
        "mapQualityLabel": "Wysoka",
        "mapQuality": "high",
        "renderQualityLabel": "Wysoka",
        "renderQuality": "high",
        "mapDetailQualityLabel": "Wysoka",
        "mapDetailQuality": "high",
        "civTypesCount": 8,
        "cityStatesCount": 4,
        "worldDensity": {
            "resources": "low",
            "rivers": "high",
            "desert": "low",
            "forest": "high",
            "relief": "low"
        },
        "worldDensityLabels": {
            "resources": "Nisko",
            "rivers": "Wysoko",
            "desert": "Nisko",
            "forest": "Wysoko",
            "relief": "Nisko"
        },
        "landFractionPercent": 40,
        "advanced": {
            "barbariansLevel": "trudny",
            "battleAlwaysManual": true,
            "victoryMode": "dominacja",
            "buildingCostPace": "wysoki",
            "kosztJednostekPace": "normalny",
            "wzrostLudnosciPace": "wolny",
            "ruchSwiataPace": "dlugi",
            "landFractionPercent": 40,
            "landFractionCustom": true,
            "cityStateDifficultyOverride": "hard",
            "cityLimitBase": 20
        },
        "selectedAiCivIds": ["egipcjanie"],
        "villageRewardsEnabled": false,
        "unsupportedFeatures": ["advanced:NOT_IMPLEMENTED"]
    });
    let mut params: StartGameParams = serde_json::from_value(payload).expect("DTO deserializes");
    assert_eq!(params.civ_id, "grecy");
    assert_eq!(params.epoch_id, "braz");
    assert_eq!(params.world_type_id, "wyspy");
    assert_eq!(params.map_quality, "high");
    assert_eq!(params.world_density.rivers, "high");
    assert_eq!(params.advanced.city_limit_base, 20);
    assert_eq!(params.selected_ai_civ_ids, vec!["egipcjanie"]);
    assert!(!params.village_rewards_enabled);

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let created = bridge
        .handle(BridgeRequest::new(
            "create-selected",
            EngineCommand::CreateSession {
                params: std::mem::take(&mut params),
            },
        ))
        .expect("selected DTO starts a Rust session");
    let state = state_from(&created.response.result);
    assert_eq!(state.params.civ_id, "grecy");
    assert_eq!(state.params.epoch_id, "braz");
    assert_eq!(state.params.seed, 99);
}

#[test]
fn bridge_invokes_mock_adapter_and_emits_only_for_mutations() {
    let mut bridge = EngineBridge::new(MockEngineAdapter::default());

    let add = bridge
        .handle(BridgeRequest::new(
            "add-1",
            EngineCommand::AddPlayer {
                id: 1,
                name: "Player One".to_owned(),
            },
        ))
        .expect("add player succeeds");
    assert_eq!(add.response.request_id, "add-1");
    assert_eq!(
        state_from(&add.response.result).players[0].id,
        civ_engine::PlayerId::new(1)
    );
    assert_eq!(add.events.len(), 1);
    assert_eq!(add.events[0].channel(), EVENT_STATE_CHANGED);
    assert!(matches!(
        add.events[0],
        BridgeEvent::StateChanged { ref request_id, .. } if request_id == "add-1"
    ));
    let event_json = serde_json::to_value(&add.events[0]).expect("event serializes");
    assert_eq!(event_json["kind"], "state_changed");
    assert_eq!(event_json["contractVersion"], CONTRACT_VERSION);
    assert_eq!(event_json["requestId"], "add-1");
    assert_eq!(event_json["state"]["turn"], 1);
    assert_eq!(event_json["state"]["players"][0]["name"], "Player One");
    assert!(event_json["state"].get("map").is_some());
    let decoded_event: BridgeEvent =
        serde_json::from_value(event_json).expect("event deserializes");
    assert_eq!(decoded_event, add.events[0]);

    let read = bridge
        .handle(BridgeRequest::new("read-1", EngineCommand::GetState))
        .expect("read state succeeds");
    assert_eq!(state_from(&read.response.result).players.len(), 1);
    assert!(read.events.is_empty());
    assert_eq!(
        bridge.adapter().calls(),
        &[
            EngineCommand::AddPlayer {
                id: 1,
                name: "Player One".to_owned()
            },
            EngineCommand::GetState
        ]
    );
}

#[test]
fn real_engine_adapter_maps_domain_state_and_rejections() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());

    let created = bridge
        .handle(BridgeRequest::new(
            "create-1",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create session succeeds");
    assert_eq!(state_from(&created.response.result).turn, 1);
    assert_eq!(state_from(&created.response.result).map.width, 8);
    assert_eq!(state_from(&created.response.result).cities.len(), 1);
    assert_eq!(state_from(&created.response.result).units.len(), 1);

    let added = bridge
        .handle(BridgeRequest::new(
            "add-1",
            EngineCommand::AddPlayer {
                id: 42,
                name: "Ada".to_owned(),
            },
        ))
        .expect("add player succeeds");
    assert!(state_from(&added.response.result)
        .players
        .iter()
        .any(|player| player.name == "Ada"));

    let advanced = bridge
        .handle(BridgeRequest::new("advance-1", EngineCommand::AdvanceTurn))
        .expect("advance turn succeeds");
    assert_eq!(state_from(&advanced.response.result).turn, 2);

    let duplicate = bridge.handle(BridgeRequest::new(
        "add-duplicate",
        EngineCommand::AddPlayer {
            id: 42,
            name: "Ada II".to_owned(),
        },
    ));
    let error = duplicate.expect_err("duplicate player is rejected");
    assert_eq!(error.code, BridgeErrorCode::EngineRejected);
    assert!(error.message.contains("already exists"));
}

#[test]
fn invalid_request_is_rejected_before_the_adapter_runs() {
    let mut bridge = EngineBridge::new(MockEngineAdapter::default());
    let mut request = BridgeRequest::new("req-1", EngineCommand::GetState);
    request.contract_version = CONTRACT_VERSION + 1;

    let error = bridge
        .handle(request)
        .expect_err("version mismatch is rejected");
    assert_eq!(error.code, BridgeErrorCode::UnsupportedVersion);
    assert!(bridge.adapter().calls().is_empty());

    let error = bridge
        .handle(BridgeRequest::new("  ", EngineCommand::GetState))
        .expect_err("blank request id is rejected");
    assert_eq!(error.code, BridgeErrorCode::InvalidRequest);
    assert!(bridge.adapter().calls().is_empty());
}

#[test]
fn tauri_shell_wires_the_same_command_and_event_contract() {
    assert!(TAURI_SHELL.contains("#[tauri::command]"));
    assert!(TAURI_SHELL.contains("fn engine_command"));
    assert!(!TAURI_SHELL.contains("pub fn engine_command"));
    // CIV3: second command `render_session` (first map/frame for a created session), same shape.
    assert!(TAURI_SHELL.contains("#[tauri::command]\nfn render_session("));
    assert!(!TAURI_SHELL.contains("pub fn render_session"));
    // R-CLAUDE-R3D-SHELL-KONTRAKT-20261222: the full, explicit set of shell commands (not just a
    // count). Engine gameplay still goes through the single `engine_command` dispatch; the rest are
    // shell-only: `render_session` (first frame), map-view settings and the 3D window (`map3d`)
    // input/focus commands. None of them carries an `EngineCommand`.
    let shell_commands: Vec<&str> = TAURI_SHELL
        .split("#[tauri::command]")
        .skip(1)
        .map(|rest| {
            let after_fn = rest
                .split_once("fn ")
                .expect("#[tauri::command] followed by fn")
                .1;
            let end = after_fn
                .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
                .expect("command name end");
            &after_fn[..end]
        })
        .collect();
    assert_eq!(
        shell_commands,
        [
            "engine_command",
            "render_session",
            "get_map_view",
            "set_map_view",
            "focus_map3d",
            "gpu3d_input",
        ]
    );
    for name in &shell_commands {
        assert!(
            !TAURI_SHELL.contains(&format!("pub fn {name}")),
            "shell command {name} must stay private"
        );
    }
    // Engine commands still go through the one dispatch: only `engine_command` calls
    // `handle_request`, the shell function that calls the engine `handle`; no command calls
    // `handle` directly, and the shell-only commands never build an `EngineCommand` themselves.
    assert_eq!(TAURI_SHELL.matches("fn handle_request(").count(), 1);
    assert!(!TAURI_SHELL.contains("pub fn handle_request"));
    let handle_request = TAURI_SHELL
        .split_once("\nfn handle_request(")
        .expect("handle_request definition")
        .1;
    let handle_request = &handle_request[..handle_request.find("\n}\n").expect("body end")];
    assert!(
        handle_request.contains(".handle("),
        "handle_request dispatches to the engine"
    );
    for (name, body) in TAURI_SHELL.split("#[tauri::command]").skip(1).map(|rest| {
        let body = &rest[..rest.find("\n}\n").expect("command body end")];
        let name = shell_commands
            .iter()
            .find(|name| body.contains(&format!("fn {name}")))
            .expect("known command");
        (*name, body)
    }) {
        assert_eq!(
            body.contains("handle_request("),
            name == "engine_command",
            "only engine_command dispatches to the engine ({name})"
        );
        assert!(
            !body.contains(".handle("),
            "{name} must reach the engine through handle_request"
        );
        if name != "engine_command" && name != "render_session" {
            assert!(
                !body.contains("EngineCommand::"),
                "{name} must not issue engine commands"
            );
        }
    }
    // The handler list is parsed whitespace-insensitively (rustfmt may wrap the macro over lines).
    // Engine contract commands come first, then the explicit `settings::` language commands
    // (I18N-JEZYK-A) and the shell-only map-view / 3D window commands.
    let handlers_start = TAURI_SHELL
        .find("generate_handler![")
        .expect("generate_handler! invocation")
        + "generate_handler![".len();
    let handlers_len = TAURI_SHELL[handlers_start..]
        .find(']')
        .expect("generate_handler! closing bracket");
    let handlers: Vec<&str> = TAURI_SHELL[handlers_start..handlers_start + handlers_len]
        .split(',')
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .collect();
    assert_eq!(
        handlers,
        [
            "engine_command",
            "render_session",
            "settings::get_language_setting",
            "settings::set_language_setting",
            "settings::set_system_language",
            "get_map_view",
            "set_map_view",
            "focus_map3d",
            "gpu3d_input",
            "save_slots::list_saves",
            "save_slots::write_save",
            "save_slots::read_save",
            "save_slots::delete_save",
            "save_slots::allocate_save_slot",
            "save_slots::set_last_played",
        ]
    );
    assert!(TAURI_SHELL.contains("event.channel()"));
    // Exactly one event emission: the engine event channel (no shell-private events).
    assert_eq!(TAURI_SHELL.matches(".emit(").count(), 1);
    assert!(TAURI_SHELL.contains("app.emit(event.channel(), event)"));
    assert!(TAURI_SHELL.contains(TAURI_COMMAND));
    assert!(TAURI_SHELL.contains(EVENT_STATE_CHANGED));
}

/// R-CLAUDE-KATALOG-PAYLOAD-A-20261220 (K1): odpowiedz `get_new_game_catalog` niesie lekki stan
/// (`result.kind == "state"`), bez `map.tiles` (dla mapy 168x120 = 20 160 kafli ~13,6 MB JSON).
/// Kreator nowej gry czyta katalog, nie kafle mapy.
#[test]
fn new_game_catalog_response_is_light_without_map_tiles() {
    let catalog_request = |request_id: &str, with_queries: bool| {
        BridgeRequest::new(
            request_id,
            EngineCommand::GetNewGameCatalog {
                map_size_menu_label: with_queries.then(|| "Standardowy".to_owned()),
                start_epoch_id: None,
                world_type_menu_label: None,
                world_density_labels: None,
                city_states_count_raw: None,
                civ_matrix_civ_key: None,
                civ_start_epochs: with_queries.then(|| vec!["starozytnosc".to_owned()]),
                civ_selected_epoch_id: with_queries.then(|| "starozytnosc".to_owned()),
                civ_availability_batch: None,
                new_game_limits: None,
            },
        )
    };

    for (request_id, with_queries) in [
        ("catalog-light-start", false),
        ("catalog-light-epoch", true),
    ] {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let before = bridge.adapter().state().clone();
        let dispatch = bridge
            .handle(catalog_request(request_id, with_queries))
            .expect("catalog query succeeds");
        assert_eq!(
            bridge.adapter().state(),
            &before,
            "catalog query does not mutate the session state"
        );
        let encoded = serde_json::to_string(&dispatch.response).expect("response serializes");
        eprintln!("KATALOG-PAYLOAD {request_id}: {} B", encoded.len());
        assert!(
            encoded.len() < 200_000,
            "{request_id}: catalog response is {} B (limit 200 kB)",
            encoded.len()
        );
        let response: serde_json::Value = serde_json::from_str(&encoded).unwrap();
        assert_eq!(response["result"]["kind"], "state");
        let state = &response["result"]["state"];
        assert!(
            state.is_object(),
            "{request_id}: state stays in the contract"
        );
        assert_eq!(state["map"]["width"], before.map.width);
        assert_eq!(state["map"]["height"], before.map.height);
        let tiles = state["map"]["tiles"].as_array();
        assert!(
            tiles.is_none_or(|tiles| tiles.is_empty()),
            "{request_id}: catalog response must not carry map.tiles"
        );
        assert!(response["newGameCatalog"].is_object());
    }
}

/// R-CLAUDE-KATALOG-PAYLOAD-B-20261220 (K4, ECHO-ABC-20261220-D pkt 3): odpowiedz `create_session` i zdarzenie
/// `StateChanged` niosa `state.map` BEZ `tiles`, z `tileCount` (+ width/height). Zapis gry (save/load) zostaje
/// pelny: drut != zapis.
#[test]
fn state_wire_has_no_map_tiles_but_tile_count_and_save_stays_full() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let created = bridge
        .handle(BridgeRequest::new(
            "wire-create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create session");
    let full_tiles = match &created.response.result {
        bridge::BridgeResult::State { state } => state.map.tiles.len(),
        other => panic!("expected state, got {other:?}"),
    };
    let encoded = serde_json::to_string(&created.response).expect("response serializes");
    eprintln!("KATALOG-PAYLOAD-B create_session: {} B", encoded.len());
    assert!(
        encoded.len() < 200_000,
        "create_session wire is {} B",
        encoded.len()
    );
    let response: serde_json::Value = serde_json::from_str(&encoded).unwrap();
    let map = &response["result"]["state"]["map"];
    assert!(map.get("tiles").is_none(), "wire map has no tiles");
    assert_eq!(map["tileCount"].as_u64(), Some(full_tiles as u64));
    assert_eq!(
        map["tileCount"].as_u64(),
        Some(20_160),
        "Standardowy 168x120"
    );
    assert_eq!(
        map["tileCount"].as_u64(),
        Some(u64::from(created_dim(map, "width")) * u64::from(created_dim(map, "height")))
    );
    let event = serde_json::to_value(&created.events).expect("events serialize");
    let event_map = &event[0]["state"]["map"];
    assert!(event_map.get("tiles").is_none(), "event map has no tiles");
    assert_eq!(event_map["tileCount"], map["tileCount"]);

    // The wire still deserializes (tiles come back empty) and save -> load stays byte for byte.
    let back: bridge::BridgeResponse = serde_json::from_str(&encoded).expect("wire deserializes");
    assert!(matches!(back.result, bridge::BridgeResult::State { .. }));
    let saved = bridge
        .handle(BridgeRequest::new("wire-save", EngineCommand::SaveGame))
        .expect("save");
    let save_text = saved.response.save_game.clone().expect("save text");
    let save_json: serde_json::Value = serde_json::from_str(&save_text).unwrap();
    assert!(
        save_text.contains("\"tiles\""),
        "save keeps the full map tiles"
    );
    let _ = save_json;
    let mut other = EngineBridge::new(CivEngineAdapter::default());
    other
        .handle(BridgeRequest::new(
            "wire-load",
            EngineCommand::LoadGame {
                save: save_text.clone(),
            },
        ))
        .expect("load");
    let resaved = other
        .handle(BridgeRequest::new("wire-resave", EngineCommand::SaveGame))
        .expect("resave")
        .response
        .save_game
        .expect("save text");
    assert_eq!(resaved, save_text, "save -> load -> save is byte for byte");
}

fn created_dim(map: &serde_json::Value, key: &str) -> u16 {
    map[key].as_u64().expect("dimension") as u16
}

/// R-CLAUDE-SESJA-AI-B-20261220: `found_first_city` (web `tryFoundPlayerCityAt`, `main.ts:16445-16530`) through the
/// bridge: the wire JSON without `position` stays `{"kind":"found_first_city"}`, the first command founds the
/// capital and emits one `StateChanged`, the second command is rejected.
#[test]
fn found_first_city_command_founds_capital_and_second_is_rejected() {
    let command: EngineCommand =
        serde_json::from_str(r#"{"kind":"found_first_city"}"#).expect("command from JSON");
    assert_eq!(command, EngineCommand::FoundFirstCity { position: None });
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"found_first_city"}"#
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams {
                    seed: 11,
                    ..StartGameParams::default()
                },
            },
        ))
        .expect("create_session");
    let found = bridge
        .handle(BridgeRequest::new("found", command.clone()))
        .expect("found_first_city");
    let state = state_from(&found.response.result);
    assert!(state.cities.iter().any(|city| city.owner_id.get() == 1));
    assert!(!state.units.is_empty());
    assert_eq!(found.events.len(), 1, "StateChanged after founding");

    assert!(
        bridge.handle(BridgeRequest::new("again", command)).is_err(),
        "second command rejected by the bridge"
    );
}

/// R-CLAUDE-FIELD-POWER-DTO-A1-20261221: `get_field_power` - wire shape of the command, the response carries the
/// `fieldPower` sibling field (unchanged `State`, no event, no session generation needed), entries follow the
/// request order, an unknown id is rejected and every other response has no `fieldPower` key.
#[test]
fn get_field_power_command_wire_shape_and_response() {
    let command: EngineCommand =
        serde_json::from_str(r#"{"kind":"get_field_power","unit_ids":[1]}"#)
            .expect("command from JSON");
    assert_eq!(command, EngineCommand::GetFieldPower { unit_ids: vec![1] });
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"get_field_power","unit_ids":[1]}"#
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let unit_id = state_from(&created.response.result).units[0].id.get();
    let created_json = serde_json::to_value(&created.response).expect("json");
    assert!(
        created_json.get("fieldPower").is_none(),
        "old responses unchanged"
    );

    let dispatch = bridge
        .handle(BridgeRequest::new(
            "fp",
            EngineCommand::GetFieldPower {
                unit_ids: vec![unit_id, unit_id],
            },
        ))
        .expect("get_field_power");
    assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
    assert_eq!(
        state_from(&dispatch.response.result),
        state_from(&created.response.result),
        "state unchanged"
    );
    let json = serde_json::to_value(&dispatch.response).expect("json");
    let entries = json["fieldPower"]["units"].as_array().expect("units array");
    assert_eq!(
        entries.len(),
        2,
        "one entry per requested id, request order"
    );
    for entry in entries {
        assert_eq!(entry["unitId"], json!(unit_id));
        let power = entry["power"].as_object().expect("power object");
        let mut keys: Vec<_> = power.keys().map(String::as_str).collect();
        keys.sort_unstable();
        assert_eq!(keys, ["attack", "defense", "total"]);
        // Web vector (pin 07d2fbd72, `fieldPower` of the start Wojownik from units.json: meleeAttack 4,
        // weaponDamage 4, piercing 1, chargeBonus 2/2, missile 0 -> attack 10; meleeDefence 4, armor 2,
        // health 22/2 -> defense 17; total 27 = the `fieldPower` cache of the record).
        assert_eq!(
            entry["power"],
            json!({"attack": 10.0, "defense": 17.0, "total": 27.0})
        );
    }

    assert!(bridge
        .handle(BridgeRequest::new(
            "fp-missing",
            EngineCommand::GetFieldPower {
                unit_ids: vec![9_999_999],
            },
        ))
        .is_err());
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    assert!(
        mock.handle(BridgeRequest::new(
            "fp-mock",
            EngineCommand::GetFieldPower { unit_ids: vec![1] },
        ))
        .is_err(),
        "mock without a session rejects"
    );
}

/// R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: `get_unit_card` - wire shape of the command, the answer is the
/// `unitCard` sibling field (unchanged `State`, no event, no session generation needed); the card of the start
/// Wojownik has the web values (`unitCardCombatDisplay`, pin `07d2fbd72`); an unknown id is rejected and every other
/// response has no `unitCard` key.
#[test]
fn get_unit_card_dispatch_is_read_only_and_answers_the_card() {
    let command: EngineCommand =
        serde_json::from_str(r#"{"kind":"get_unit_card","unit_id":5}"#).expect("command from JSON");
    assert_eq!(command, EngineCommand::GetUnitCard { unit_id: 5 });
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"get_unit_card","unit_id":5}"#
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let unit_id = state_from(&created.response.result).units[0].id.get();
    let created_json = serde_json::to_value(&created.response).expect("json");
    assert!(
        created_json.get("unitCard").is_none(),
        "old responses unchanged"
    );

    let dispatch = bridge
        .handle(BridgeRequest::new(
            "uc",
            EngineCommand::GetUnitCard { unit_id },
        ))
        .expect("get_unit_card");
    assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
    assert_eq!(
        state_from(&dispatch.response.result),
        state_from(&created.response.result),
        "state unchanged"
    );
    let json = serde_json::to_value(&dispatch.response).expect("json");
    assert_eq!(json["unitCard"]["unitId"], json!(unit_id));
    assert_eq!(json["unitCard"]["unitType"], "Wojownik");
    assert_eq!(json["unitCard"]["combat"]["atakEffective"], json!(4.0));
    assert_eq!(json["unitCard"]["combat"]["hpMaxEffective"], json!(22.0));
    assert_eq!(json["unitCard"]["vitals"]["hp"], json!(22.0));
    assert!(json.get("fieldPower").is_none(), "only the sibling field");

    assert!(bridge
        .handle(BridgeRequest::new(
            "uc-missing",
            EngineCommand::GetUnitCard { unit_id: 9_999_999 },
        ))
        .is_err());
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    assert!(
        mock.handle(BridgeRequest::new(
            "uc-mock",
            EngineCommand::GetUnitCard { unit_id: 1 },
        ))
        .is_err(),
        "mock without a session rejects"
    );
}

/// R-CLAUDE-TILE-YIELD-A2-20261222: `get_tile_yield` - wire shape of the command, the response carries the
/// `tileYield` sibling field (unchanged `State`, no event, no session generation needed), the yields are the
/// ones of `domain::tile_yield_view` (the city-economy function; forest and river rows from
/// `terrain-yields.json`, not the wrong web constants), a hex off the map is rejected and every other
/// response has no `tileYield` key.
#[test]
fn get_tile_yield_command_wire_shape_and_response() {
    use civ_engine::domain::tile_yield_view::tile_yield_view;

    let command: EngineCommand = serde_json::from_str(r#"{"kind":"get_tile_yield","q":2,"r":3}"#)
        .expect("command from JSON");
    assert_eq!(command, EngineCommand::GetTileYield { q: 2, r: 3 });
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"get_tile_yield","q":2,"r":3}"#
    );
    assert!(
        serde_json::from_str::<EngineCommand>(r#"{"kind":"get_tile_yield","q":2}"#).is_err(),
        "r is required"
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let created_state = state_from(&created.response.result).clone();
    let created_json = serde_json::to_value(&created.response).expect("json");
    assert!(
        created_json.get("tileYield").is_none(),
        "old responses unchanged"
    );

    // One hex per distinct terrain and overlay of the fixture map: the bridge answer equals the engine builder.
    let mut seen = Vec::new();
    let mut forest_checked = false;
    for tile in &created_state.map.tiles {
        if seen.contains(&(tile.terrain, tile.forest)) {
            continue;
        }
        seen.push((tile.terrain, tile.forest));
        let (q, r) = (i32::from(tile.position.x()), i32::from(tile.position.y()));
        let dispatch = bridge
            .handle(BridgeRequest::new(
                format!("ty-{q}-{r}"),
                EngineCommand::GetTileYield { q, r },
            ))
            .expect("get_tile_yield");
        assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
        assert_eq!(
            state_from(&dispatch.response.result),
            &created_state,
            "state unchanged"
        );
        let json = serde_json::to_value(&dispatch.response).expect("json");
        let expected = tile_yield_view(&created_state, tile.position, None).expect("engine yield");
        assert_eq!(
            json["tileYield"],
            serde_json::to_value(&expected).expect("expected json"),
            "terrain {:?}",
            tile.terrain
        );
        let tile_yield = json["tileYield"].as_object().expect("tileYield object");
        let mut keys: Vec<_> = tile_yield.keys().map(String::as_str).collect();
        keys.sort_unstable();
        assert_eq!(keys, ["era", "hex", "parts", "production", "total"]);
        assert_eq!(json["tileYield"]["hex"], json!({"q": q, "r": r}));
        assert_eq!(json["tileYield"]["parts"][0]["kind"], json!("terrain"));
        if tile.forest {
            // The forest row is the `Las (nakładka)` modifier of `terrain-yields.json` (food -1, labor +3,
            // tax +2), not the wrong web constants of `hexContextTooltip.ts:110-111` (R-WEB).
            assert_eq!(json["tileYield"]["parts"][1]["kind"], json!("forest"));
            assert_eq!(
                json["tileYield"]["parts"][1]["delta"],
                json!({"food": -1.0, "labor": 3.0, "tax": 2.0})
            );
            forest_checked = true;
        }
    }
    assert!(seen.len() >= 2, "fixture map has several terrains");
    assert!(forest_checked, "fixture map has a forest hex");

    // Off-map and out-of-range hexes are rejected (never a silent zero yield).
    for (q, r) in [(-1, 0), (0, -1), (70_000, 0), (0, 70_000), (i32::MAX, 0)] {
        let error = bridge
            .handle(BridgeRequest::new(
                "ty-off",
                EngineCommand::GetTileYield { q, r },
            ))
            .expect_err("hex off the map");
        assert_eq!(error.code, BridgeErrorCode::EngineRejected, "({q},{r})");
        assert!(
            error.message.contains("not on the map"),
            "{}",
            error.message
        );
    }
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    assert!(
        mock.handle(BridgeRequest::new(
            "ty-mock",
            EngineCommand::GetTileYield { q: 0, r: 0 },
        ))
        .is_err(),
        "mock without a session rejects"
    );
}

/// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: `get_city_panel` is read-only (no `StateChanged`, the state is unchanged)
/// and answers the panel of an own city as the sibling field `cityPanel`; the old responses have no such key.
#[test]
fn get_city_panel_dispatch_is_read_only_and_answers_the_panel() {
    let command: EngineCommand = serde_json::from_str(r#"{"kind":"get_city_panel","city_id":5}"#)
        .expect("command from JSON");
    assert_eq!(command, EngineCommand::GetCityPanel { city_id: 5 });
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"get_city_panel","city_id":5}"#
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let created_json = serde_json::to_value(&created.response).expect("json");
    assert!(
        created_json.get("cityPanel").is_none(),
        "old responses unchanged"
    );

    let state = state_from(&created.response.result);
    let city = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == 1)
        .expect("fixture gives the active seat a city");
    let city_id = city.id.get();
    let city_name = city.name.clone();

    let dispatch = bridge
        .handle(BridgeRequest::new(
            "cp",
            EngineCommand::GetCityPanel { city_id },
        ))
        .expect("get_city_panel");
    assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
    assert_eq!(
        state_from(&dispatch.response.result),
        state_from(&created.response.result),
        "state unchanged"
    );
    let json = serde_json::to_value(&dispatch.response).expect("json");
    assert_eq!(json["cityPanel"]["cityId"], json!(city_id));
    assert_eq!(json["cityPanel"]["ownerId"], json!(1));
    assert_eq!(json["cityPanel"]["name"], json!(city_name));
    assert_eq!(json["cityPanel"]["gaps"].as_array().map(Vec::len), Some(7));
    assert!(
        json.get("unitCard").is_none(),
        "only the answer of its own command"
    );
}

/// R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (wire and dispatch of `get_city_panel`): see the unit card test above.
/// The city panel is answered for the ACTIVE seat only; the wire shape is the one the front decoder reads.
#[test]
fn get_city_panel_rejects_an_unknown_city_without_a_state_change() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let err = bridge
        .handle(BridgeRequest::new(
            "cp-unknown",
            EngineCommand::GetCityPanel { city_id: 9_999_999 },
        ))
        .expect_err("unknown city");
    assert!(err.to_string().contains("is not available"), "{err}");
    let after = bridge
        .handle(BridgeRequest::new("state", EngineCommand::GetState))
        .expect("get_state");
    assert_eq!(
        state_from(&after.response.result),
        state_from(&created.response.result),
        "state unchanged after a rejected query"
    );
}

/// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: the bridge resolves the field battle with `move_unit` commands (with attack) ->
/// `resolve_field_battle`; the state carries `fieldBattle` only while the window is open, and the response `field_battle` only after the resolution.
#[test]
fn field_battle_bridge_answers_with_state_and_outcome() {
    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::MovementPoints;
    use civ_engine::domain::PlayerId;
    use civ_engine::{
        PlayableGame, PlayableMap, PlayablePlayer, PlayableTerrain, PlayableTile, PlayableUnit,
        PlayableUnitKind, PositionDto, UnitId,
    };
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("scenariusz startowy")
        .state()
        .clone();
    let tile = |x: u16| PlayableTile {
        position: PositionDto::new(x, 0),
        terrain: PlayableTerrain::Plains,
        forest: false,
        passable: PlayableTerrain::Plains.is_passable(),
    };
    let unit = |id: u64, owner: u64, x: u16| PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, 0),
        movement: MovementPoints::new(1.0),
        movement_max: MovementPoints::new(1.0),
        selected: false,
    };
    state.map = PlayableMap {
        width: 4,
        height: 1,
        tiles: (0..4).map(tile).collect(),
        improvements: Vec::new(),
        features: Default::default(),
    };
    state.cities.clear();
    state.units = vec![unit(900, 1, 0), unit(950, 2, 2)];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(2),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.planned_marches.clear();
    state.economy = Default::default();
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(1), PlayerId::new(2)),
        Relation::new(0.0, 0.0, RelationStatus::War),
    );
    let mut game = PlayableGame::from_state(state);
    game.select_unit(900).expect("zaznaczenie");
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));

    let moved = bridge
        .handle(BridgeRequest::new(
            "march",
            EngineCommand::MoveUnit {
                unit_id: 900,
                destination: civ_engine::PositionDto::new(2, 0),
                attack_unit_id: Some(950),
            },
        ))
        .expect("move_unit with attack");
    assert!(
        moved.response.field_battle.is_none(),
        "response without a result"
    );
    let window = serde_json::to_value(state_from(&moved.response.result)).expect("json stanu");
    assert_eq!(window["fieldBattle"]["defenderUnitId"], json!(950));
    assert_eq!(window["fieldBattle"]["canRetreat"], json!(true));
    // K1 through the bridge: the march plan with force is cleared when the window opens (web `clearPlannedMarch`,
    // `force = true`, `main.ts:31051-31056`). The key is skipped when the list is empty (`skip_serializing_if`).
    assert!(
        window.get("plannedMarches").is_none(),
        "K1: the march plan is cleared when the battle window opens"
    );

    let resolved = bridge
        .handle(BridgeRequest::new(
            "resolve",
            EngineCommand::ResolveFieldBattle,
        ))
        .expect("resolve_field_battle");
    let outcome = resolved
        .response
        .field_battle
        .clone()
        .expect("battle result");
    let after = serde_json::to_value(state_from(&resolved.response.result)).expect("json stanu");
    assert!(after.get("fieldBattle").is_none(), "window closed");
    assert_eq!(after["fieldBattlesResolved"], json!(1));
    let wire = serde_json::to_value(&resolved.response).expect("json odpowiedzi");
    assert_eq!(
        wire["fieldBattle"]["winner"],
        serde_json::to_value(outcome.winner).expect("winner json")
    );

    let err = bridge
        .handle(BridgeRequest::new(
            "cancel-none",
            EngineCommand::CancelFieldBattle,
        ))
        .expect_err("no window");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
}

/// Bridge with the pre-battle window in the field (K5/K6, round 1 defence): game state with unit 900 of player 1 and enemy 950 of player 2,
/// `at_war` sets the war (web: `playerIsAtWarWith`). Without war a `MoveUnit` with attack is refused for lack of consent.
fn bridge_with_pre_battle_window(at_war: bool) -> EngineBridge<CivEngineAdapter> {
    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::MovementPoints;
    use civ_engine::domain::PlayerId;
    use civ_engine::{
        PlayableGame, PlayableMap, PlayablePlayer, PlayableTerrain, PlayableTile, PlayableUnit,
        PlayableUnitKind, PositionDto, UnitId,
    };
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("scenariusz startowy")
        .state()
        .clone();
    let tile = |x: u16| PlayableTile {
        position: PositionDto::new(x, 0),
        terrain: PlayableTerrain::Plains,
        forest: false,
        passable: PlayableTerrain::Plains.is_passable(),
    };
    let unit = |id: u64, owner: u64, x: u16| PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, 0),
        movement: MovementPoints::new(1.0),
        movement_max: MovementPoints::new(1.0),
        selected: false,
    };
    state.map = PlayableMap {
        width: 4,
        height: 1,
        tiles: (0..4).map(tile).collect(),
        improvements: Vec::new(),
        features: Default::default(),
    };
    state.cities.clear();
    state.units = vec![unit(900, 1, 0), unit(950, 2, 2)];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(2),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.planned_marches.clear();
    state.economy = Default::default();
    if at_war {
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(1), PlayerId::new(2)),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
    }
    let mut game = PlayableGame::from_state(state);
    game.select_unit(900).expect("zaznaczenie");
    EngineBridge::new(CivEngineAdapter::from_game(game))
}

/// K6 (round 1 defence, point 8): the refusal of war consent has its own machine code `war_consent_required` (not
/// `engine_rejected`), and the game state is identical before and after the refusal.
#[test]
fn move_with_attack_without_war_has_war_consent_required_code_without_state_change() {
    let mut bridge = bridge_with_pre_battle_window(false);
    let before = serde_json::to_value(state_from(
        &bridge
            .handle(BridgeRequest::new("stan-przed", EngineCommand::GetState))
            .expect("stan przed")
            .response
            .result,
    ))
    .expect("json stanu");
    let err = bridge
        .handle(BridgeRequest::new(
            "march-without-war",
            EngineCommand::MoveUnit {
                unit_id: 900,
                destination: civ_engine::PositionDto::new(2, 0),
                attack_unit_id: Some(950),
            },
        ))
        .expect_err("atak bez wojny");
    assert_eq!(err.code, BridgeErrorCode::WarConsentRequired);
    let wire = serde_json::to_value(&err).expect("error json");
    assert_eq!(wire["code"], json!("war_consent_required"));
    let after = serde_json::to_value(state_from(
        &bridge
            .handle(BridgeRequest::new("stan-po", EngineCommand::GetState))
            .expect("stan po")
            .response
            .result,
    ))
    .expect("json stanu");
    assert_eq!(before, after, "refusal does not change the state");
}

/// K5 (round 1 defence): the field pre-battle window is modal (web `showPreBattle`), so a storm from the map
/// (`StartSiegeStorm`) is refused and the window stays open.
#[test]
fn start_siege_storm_in_field_battle_window_is_refused() {
    let mut bridge = bridge_with_pre_battle_window(true);
    bridge
        .handle(BridgeRequest::new(
            "march",
            EngineCommand::MoveUnit {
                unit_id: 900,
                destination: civ_engine::PositionDto::new(2, 0),
                attack_unit_id: Some(950),
            },
        ))
        .expect("march with attack: window open");
    let err = bridge
        .handle(BridgeRequest::new(
            "storm",
            EngineCommand::StartSiegeStorm {
                city_id: 1,
                unit_id: 900,
            },
        ))
        .expect_err("storm in the field battle window");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
    let state = serde_json::to_value(state_from(
        &bridge
            .handle(BridgeRequest::new("stan", EngineCommand::GetState))
            .expect("stan")
            .response
            .result,
    ))
    .expect("json stanu");
    assert_eq!(state["fieldBattle"]["defenderUnitId"], json!(950));
}

/// K1 through the bridge (R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224, round 3 finding 7): the march with attack goes only
/// through the `MoveUnit` command. The first segment ends at distance 2 from the target, which was visible at the order
/// thanks to the human spotter on x=5 (sight 2 reaches x=3). No window is opened and the attack plan stays (web
/// `tryLaunchMarchAttack`, `main.ts:31134-31135`, checks `hexDistance <= 1` after the segment).
#[test]
fn move_unit_segment_ending_two_hexes_from_target_opens_no_window_through_the_bridge() {
    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::MovementPoints;
    use civ_engine::domain::PlayerId;
    use civ_engine::{
        PlayableGame, PlayableMap, PlayablePlayer, PlayableTerrain, PlayableTile, PlayableUnit,
        PlayableUnitKind, PositionDto, UnitId,
    };
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("start scenario")
        .state()
        .clone();
    let tile = |x: u16| PlayableTile {
        position: PositionDto::new(x, 0),
        terrain: PlayableTerrain::Plains,
        forest: false,
        passable: PlayableTerrain::Plains.is_passable(),
    };
    let unit = |id: u64, owner: u64, x: u16| PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, 0),
        movement: MovementPoints::new(1.0),
        movement_max: MovementPoints::new(1.0),
        selected: false,
    };
    state.map = PlayableMap {
        width: 6,
        height: 1,
        tiles: (0..6).map(tile).collect(),
        improvements: Vec::new(),
        features: Default::default(),
    };
    state.cities.clear();
    state.units = vec![unit(900, 1, 0), unit(950, 2, 3), unit(902, 1, 5)];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(2),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.planned_marches.clear();
    state.economy = Default::default();
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(1), PlayerId::new(2)),
        Relation::new(0.0, 0.0, RelationStatus::War),
    );
    let mut game = PlayableGame::from_state(state);
    game.select_unit(900).expect("selection");
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));

    let moved = bridge
        .handle(BridgeRequest::new(
            "march-two-hexes",
            EngineCommand::MoveUnit {
                unit_id: 900,
                destination: PositionDto::new(3, 0),
                attack_unit_id: Some(950),
            },
        ))
        .expect("move_unit with attack: target visible at the order");
    let after = state_from(&moved.response.result);
    assert!(
        after.field_battle.is_none(),
        "distance 2 after the segment: no window"
    );
    assert_eq!(
        after
            .units
            .iter()
            .find(|unit| unit.id.get() == 900)
            .map(|unit| unit.position),
        Some(PositionDto::new(1, 0)),
        "the segment ran to the end of the movement"
    );
    assert_eq!(after.planned_marches.len(), 1, "the march plan stays");
    assert_eq!(
        after.march_attack_targets.get(&UnitId::new(900)),
        Some(&UnitId::new(950)),
        "the attack target stays in the plan"
    );
    assert_eq!(moved.response.field_battle, None, "no battle result");
}

/// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: the fog switches travel through the bridge (web `toggleDevFogFull`,
/// `main.ts:13577`, and `toggleDevRevealAllLand`, `main.ts:13592`, pin `07d2fbd72`). Table of web behaviour:
/// F flips `fogOn` and F-off clears `revealAllLand`; M flips `revealAllLand` and M-on forces `fogOn`. The answer carries
/// the flags in `fogToggle`, the state is unchanged and no `StateChanged` is emitted; the next render layers read the flags.
#[test]
fn fog_switches_flip_through_the_bridge_and_answer_the_flags() {
    assert_eq!(
        serde_json::to_value(EngineCommand::ToggleDevFogFull).expect("serialize")["kind"],
        json!("toggle_dev_fog_full")
    );
    assert_eq!(
        serde_json::to_value(EngineCommand::ToggleDevRevealAllLand).expect("serialize")["kind"],
        json!("toggle_dev_reveal_all_land")
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    // Without a session the switches are refused (no fog session).
    let err = bridge
        .handle(BridgeRequest::new(
            "fog-none",
            EngineCommand::ToggleDevFogFull,
        ))
        .expect_err("no session");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);

    let created = bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create session succeeds");
    let generation = created
        .response
        .session_generation
        .expect("successful create returns a session generation");

    // Each case: (command, expected fogOn, expected revealAllLand) after the switch, and the layers fogActive.
    let cases = [
        (EngineCommand::ToggleDevFogFull, false, false),
        (EngineCommand::ToggleDevRevealAllLand, true, true),
        (EngineCommand::ToggleDevFogFull, false, false),
        (EngineCommand::ToggleDevRevealAllLand, true, true),
        (EngineCommand::ToggleDevRevealAllLand, true, false),
        (EngineCommand::ToggleDevFogFull, false, false),
        (EngineCommand::ToggleDevFogFull, true, false),
        (EngineCommand::ToggleDevRevealAllLand, true, true),
    ];
    for (command, fog_on, reveal) in cases {
        let kind = command_kind(&command);
        let dispatch = bridge
            .handle(BridgeRequest::new(kind, command).with_session_generation(generation))
            .unwrap_or_else(|error| panic!("{kind} succeeds: {error:?}"));
        assert!(dispatch.events.is_empty(), "{kind} emits no StateChanged");
        assert_eq!(dispatch.response.session_generation, Some(generation));
        let flags = dispatch.response.fog_toggle.expect("fogToggle answer");
        assert_eq!(flags.fog_on, fog_on, "{kind}: fogOn");
        assert_eq!(flags.reveal_all_land, reveal, "{kind}: revealAllLand");
        let wire = serde_json::to_value(&dispatch.response).expect("json odpowiedzi");
        assert_eq!(wire["fogToggle"]["fogOn"], json!(fog_on));
        assert_eq!(wire["fogToggle"]["revealAllLand"], json!(reveal));

        let layers = bridge
            .handle(
                BridgeRequest::new("layers", EngineCommand::GetRenderLayers { seat: None })
                    .with_session_generation(generation),
            )
            .expect("render layers");
        let BridgeResult::RenderLayers { layers } = layers.response.result else {
            panic!("render layers answer");
        };
        assert_eq!(layers.fog_active, fog_on || reveal, "{kind}: fog render");
        assert_eq!(layers.reveal.reveal_all_land, reveal, "{kind}: land reveal");
    }

    // Without sessionGeneration the switch is refused, like the other session commands.
    let err = bridge
        .handle(BridgeRequest::new(
            "fog-no-gen",
            EngineCommand::ToggleDevFogFull,
        ))
        .expect_err("sessionGeneration required");
    assert_eq!(err.code, BridgeErrorCode::EngineRejected);
}

/// R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74), K2 (wire shape only): a hand-built capture result is
/// serialized under `siegeBattle.noBattleCapture.capture.report` with camelCase keys, the `collapsible` flag only where
/// web sets it, victim rows that keep the flag by position, and no `report` key when absent. This test does NOT run the
/// engine: the real path `StartSiegeStorm` -> `apply_capture_without_battle` is covered by
/// `city_capture_without_battle_report_crosses_the_bridge` below.
#[test]
fn city_capture_report_wire_shape_under_no_battle_capture_key() {
    use civ_engine::domain::city_capture_apply::{CaptureReportRow, CityCaptureResultDto};
    use civ_engine::domain::city_capture_report_dto::build_city_capture_report_dto;
    use civ_engine::domain::siege_battle_apply::{SiegeBattlePayload, SiegeNoBattleCaptureDto};
    use civ_engine::domain::siege_capture_events::CaptureRow;

    let row = |label: &str, value: &str, group: &str, collapsible: bool| CaptureReportRow {
        row: CaptureRow {
            label: label.to_owned(),
            value: value.to_owned(),
            tone: Some("gain".to_owned()),
            group: Some(group.to_owned()),
        },
        collapsible,
    };
    let rows = vec![
        row("Population", "+5", "przejete", false),
        row("Drewno", "+30", "przejete", true),
    ];
    let capture = CityCaptureResultDto {
        captured: true,
        skipped: None,
        old_owner_id: 101,
        new_owner_id: 1,
        removed_unit_ids: Vec::new(),
        entered_unit_ids: Vec::new(),
        population_before: 6,
        population_after: 5,
        wonders_transferred: Vec::new(),
        capital_event: None,
        eliminated_owner_id: None,
        treasury_taken: 0.0,
        techs_copied: Vec::new(),
        siege_ended: true,
        not_applied: Vec::new(),
        report: Some(build_city_capture_report_dto(
            "zwykle",
            "city900",
            "M900",
            (4, 5),
            None,
            &rows,
        )),
    };
    let payload = SiegeBattlePayload::captured_without_battle(
        900,
        SiegeNoBattleCaptureDto {
            consumed_machines: Vec::new(),
            capture: capture.clone(),
        },
    );
    let encoded = serde_json::to_value(&payload).expect("payload serializes");
    let report = &encoded["noBattleCapture"]["capture"]["report"];
    assert_eq!(report["kind"], "zwykle");
    assert_eq!(report["cityId"], "city900");
    assert_eq!(report["cityName"], "M900");
    assert_eq!(report["hex"], json!({"q": 4, "r": 5}));
    assert!(
        report.get("eliminatedCivLabel").is_none(),
        "absent outside elimination"
    );
    assert!(report["rows"][0].get("collapsible").is_none());
    assert_eq!(report["rows"][1]["collapsible"], true);
    assert_eq!(report["rows"][1]["value"], "+30");
    assert_eq!(report["victimRows"][1]["value"], "\u{2212}30");
    assert_eq!(report["victimRows"][1]["collapsible"], true);
    assert_eq!(report["victimRows"][0]["tone"], "loss");

    let back: SiegeBattlePayload =
        serde_json::from_value(encoded).expect("payload deserializes back");
    assert_eq!(back, payload, "the report survives a JSON round trip");

    let mut without_report = capture;
    without_report.report = None;
    let encoded_without = serde_json::to_value(SiegeBattlePayload::captured_without_battle(
        900,
        SiegeNoBattleCaptureDto {
            consumed_machines: Vec::new(),
            capture: without_report,
        },
    ))
    .expect("payload serializes");
    assert!(
        encoded_without["noBattleCapture"]["capture"]
            .get("report")
            .is_none(),
        "no capture report means no report key on the wire"
    );
}

/// Engine state for a real capture without battle through the bridge: an enemy city (101) with a palisade, besieged,
/// no defenders, one ready siege machine, and one player unit (7001) next to it. Same pin as `p6_k5loop_wiring_b`
/// (`main.ts:36830-36834`).
fn bridge_with_capturable_city() -> EngineBridge<CivEngineAdapter> {
    use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use civ_engine::domain::playable::{
        MovementPoints, PlayableCity, PlayableReplaceUnit, PlayableSiegeMachineKind,
        PlayableTerrain,
    };
    use civ_engine::domain::PlayerId;
    use civ_engine::{
        CityId, PlayableGame, PlayablePlayer, PlayableUnit, PlayableUnitKind, PositionDto, UnitId,
    };

    let mut state = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("scenariusz startowy")
    .state()
    .clone();
    for t in &mut state.map.tiles {
        t.terrain = PlayableTerrain::Plains;
        t.forest = false;
        t.passable = true;
    }
    state.units.clear();
    state.economy.units.clear();
    state.players.push(PlayablePlayer {
        id: PlayerId::new(101),
        name: "enemy".to_owned(),
        civilization: "player-101".to_owned(),
        is_human: false,
    });
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(1), PlayerId::new(101)),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    state.cities.push(PlayableCity {
        id: CityId::new(900),
        owner_id: PlayerId::new(101),
        name: "Fortress".to_owned(),
        position: PositionDto::new(4, 3),
        is_capital: false,
        population: 3,
        culture: 0,
    });
    // A second enemy city keeps the victim alive (no elimination), and its lower id makes it the victim's capital, so
    // city 900 is a regular capture (kind `zwykle`), not a capital capture.
    state.cities.insert(
        0,
        PlayableCity {
            id: CityId::new(899),
            owner_id: PlayerId::new(101),
            name: "Capital".to_owned(),
            position: PositionDto::new(0, 0),
            is_capital: true,
            population: 1,
            culture: 0,
        },
    );
    state
        .stores
        .buildings_by_city
        .insert(900, vec!["palisada".to_owned()]);
    state.oblegane.insert(CityId::new(900));
    state
        .siege_machines_ready
        .insert(CityId::new(900), vec![PlayableSiegeMachineKind::Wieza]);
    state.units.push(PlayableUnit {
        id: UnitId::new(7001),
        owner_id: PlayerId::new(1),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(5, 3),
        movement: MovementPoints::new(1.0),
        movement_max: MovementPoints::new(1.0),
        selected: false,
    });
    state.economy.units.insert(
        7001,
        PlayableReplaceUnit {
            type_id: Some("Wojownik".to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
    EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)))
}

/// K2 through the bridge (R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101, round 2 finding 2): `StartSiegeStorm` on
/// an undefended city with a ready machine is the real capture without battle. Its response carries the engine-built
/// capture report under `siegeBattle.noBattleCapture.capture.report` with camelCase keys, and the state changes owner.
#[test]
fn city_capture_without_battle_report_crosses_the_bridge() {
    let mut bridge = bridge_with_capturable_city();
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "storm",
            EngineCommand::StartSiegeStorm {
                city_id: 900,
                unit_id: 7001,
            },
        ))
        .expect("capture without battle");
    let payload = dispatch
        .response
        .siege_battle
        .as_ref()
        .expect("siegeBattle in the StartSiegeStorm response");
    let captured = payload
        .no_battle_capture
        .as_ref()
        .expect("noBattleCapture carries the capture result");
    assert!(captured.capture.captured);
    assert_eq!(captured.capture.new_owner_id, 1);
    let report = captured
        .capture
        .report
        .as_ref()
        .expect("engine builds the capture report");
    assert_eq!(report.kind, "zwykle");
    assert!(report.eliminated_civ_label.is_none());
    assert!(!report.rows.is_empty());
    assert_eq!(report.victim_rows.len(), report.rows.len());

    let encoded = serde_json::to_value(&dispatch.response).expect("json odpowiedzi");
    let wire = &encoded["siegeBattle"]["noBattleCapture"]["capture"]["report"];
    assert_eq!(wire["kind"], "zwykle");
    assert_eq!(wire["hex"], json!({"q": 4, "r": 3}));
    assert!(wire.get("eliminatedCivLabel").is_none());
    assert!(wire["rows"].as_array().is_some_and(|rows| !rows.is_empty()));
    assert_eq!(
        wire["rows"].as_array().map(Vec::len),
        wire["victimRows"].as_array().map(Vec::len)
    );
}
