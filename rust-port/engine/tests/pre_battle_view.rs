//! R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: podgląd bitwy (`GetPreBattle`) porównany z KODEM WEBA (pin `07d2fbd72`).
//!
//! `pre_battle_vectors.json` to wynik prawdziwych funkcji `gra/src/main.ts` (generator `pre_battle_gen_web_vectors.mjs`).
//! `pre_battle_dto.json` to odpowiedzi silnika na te same scenariusze; czyta je też test frontu
//! (`src-tauri/frontend-v2/src/controller/preBattleInfo.test.mjs`), który składa z nich teksty i porównuje z webem.
//! Odświeżenie: `PRE_BATTLE_WRITE=1 cargo test --test suite_gNN pre_battle_view::`.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use std::path::PathBuf;

use bridge::{
    BridgeDispatch, BridgeError, BridgeErrorCode, BridgeRequest, BridgeResult, CivEngineAdapter,
    EngineBridge, EngineCommand, PreBattleTarget, StartGameParams,
};
use civ_engine::domain::battle_setup_units::Side;
use civ_engine::domain::diplomacy::{
    ActiveDeal, CivilizationPair, Relation, RelationStatus, TreatyKind,
};
use civ_engine::domain::playable::{
    PlayableAiOwner, PlayableCity, PlayableFort, PlayableFortKind, PlayableGame,
    PlayableHexImprovement, PlayablePlayer, PlayableReplaceUnit, PlayableSiegeMachineKind,
    PlayableStartPlan, PlayableState, PlayableTerrain, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::playable_owner_labels::PlayableOwnerLabel;
use civ_engine::domain::pre_battle_view::{
    auto_battle_win_pct, field_pre_battle, incoming_pre_battle, storm_pre_battle, PreBattleError,
};
use civ_engine::domain::siege_battle_adapter::{stat_rows_from_json, unit_def_index, RosterUnit};
use civ_engine::domain::siege_battle_adapter_unit::{
    roster_to_battle_units, OwnerContext, RosterBattleCtx, UnitDefFallback,
};
use civ_engine::domain::siege_battle_apply::{spawn_commander_title, SiegeBattleErrorDto};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_view_model::{
    validate_pre_battle, PreBattleDto, PreBattleModifierDto, PreBattleModifierKind,
    PreBattlePlaceKind, PreBattleSideDto, KNOWN_PRE_BATTLE_GAPS,
};
use serde_json::{json, Value};

const HUMAN: PlayerId = PlayerId::new(1);

fn vectors() -> Value {
    serde_json::from_str(include_str!("pre_battle_vectors.json")).expect("vectors")
}

fn scenario(name: &str) -> Value {
    vectors()["scenarios"]
        .as_array()
        .expect("scenarios")
        .iter()
        .find(|s| s["input"]["name"] == name)
        .unwrap_or_else(|| panic!("no scenario {name}"))["input"]
        .clone()
}

fn list(v: &Value) -> &[Value] {
    v.as_array().map_or(&[], Vec::as_slice)
}

fn id(v: &Value) -> u64 {
    v.as_u64().expect("id")
}

fn pos(q: &Value, r: &Value) -> PositionDto {
    PositionDto::new(
        u16::try_from(id(q)).expect("q"),
        u16::try_from(id(r)).expect("r"),
    )
}

fn set_status(state: &mut PlayableState, a: u64, b: u64, status: RelationStatus) {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(a), PlayerId::new(b)),
        Relation::new(50.0, 50.0, status),
    );
}

/// Stan gry ze scenariusza generatora (te same id, heksy i typy co w webie).
fn state_of(s: &Value) -> PlayableState {
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    state.turn = 1;
    state.params.difficulty = match s["difficulty"].as_str() {
        Some("easy") => "Łatwy",
        Some("hard") => "Trudny",
        _ => "Normalny",
    }
    .to_owned();
    for tile in &mut state.map.tiles {
        tile.terrain = PlayableTerrain::Plains;
        tile.passable = true;
    }
    state.map.improvements.clear();
    state.units.clear();
    state.economy.units.clear();
    state.cities.clear();
    state.players.clear();
    state.owner_labels.clear();
    let mut plan = PlayableStartPlan::from_cluster_plan(PositionDto::new(1, 1), None);
    for owner in list(&s["owners"]) {
        let owner_id = PlayerId::new(id(&owner["id"]));
        let civ = owner["civ"].as_str().expect("civ").to_owned();
        let is_city_state = list(&s["cityStates"]).contains(&owner["id"]);
        if owner_id != HUMAN {
            plan.ai_owners.push(PlayableAiOwner {
                owner_id,
                civ_id: civ.clone(),
                display_name: String::new(),
            });
            if is_city_state {
                plan.simplified_diplomacy_owners.push(owner_id);
            } else {
                plan.cluster_capital_owner_ids.push(owner_id);
            }
        }
        state.owner_labels.push(PlayableOwnerLabel {
            owner_id,
            base_name: String::new(),
            label: format!("<owner:{owner_id}>"),
            is_city_state,
        });
        state.players.push(PlayablePlayer {
            id: owner_id,
            name: format!("p{owner_id}"),
            civilization: civ,
            is_human: owner_id == HUMAN,
        });
    }
    state.start_plan = Some(plan);
    for pair in list(&s["wars"]) {
        set_status(&mut state, id(&pair[0]), id(&pair[1]), RelationStatus::War);
    }
    for pair in list(&s["alliances"]) {
        state.war.diplomacy.add_deal(ActiveDeal::new(
            TreatyKind::FullAlliance,
            PlayerId::new(id(&pair[0])),
            PlayerId::new(id(&pair[1])),
            1,
            None,
        ));
    }
    let hex = |key: &str| {
        let (q, r) = key.split_once(',').expect("q,r");
        PositionDto::new(q.parse().expect("q"), r.parse().expect("r"))
    };
    for (key, terrain) in s["terrain"].as_object().expect("terrain") {
        let position = hex(key);
        let tile = state
            .map
            .tiles
            .iter_mut()
            .find(|t| t.position == position)
            .expect("tile");
        tile.terrain = match terrain.as_str() {
            Some("wzgorza") => PlayableTerrain::Hills,
            other => panic!("terrain {other:?}"),
        };
    }
    for (key, kind) in s["improvements"].as_object().into_iter().flatten() {
        state.map.improvements.push(PlayableHexImprovement {
            position: hex(key),
            ulepszenie: kind.as_str().map(str::to_owned),
            ulepszenia: None,
        });
    }
    for c in list(&s["cities"]) {
        let city_id = id(&c["id"]);
        state.cities.push(PlayableCity {
            id: CityId::new(city_id),
            owner_id: PlayerId::new(id(&c["owner"])),
            name: c["name"].as_str().expect("name").to_owned(),
            position: pos(&c["q"], &c["r"]),
            is_capital: false,
            population: u32::try_from(id(&c["population"])).expect("population"),
            culture: 0,
        });
        state.stores.buildings_by_city.insert(
            city_id,
            list(&c["built"])
                .iter()
                .map(|b| b.as_str().expect("building").to_owned())
                .collect(),
        );
        let machines: Vec<_> = list(&c["machines"])
            .iter()
            .map(|m| match m.as_str() {
                Some("taran") => PlayableSiegeMachineKind::Taran,
                Some("wieza") => PlayableSiegeMachineKind::Wieza,
                other => panic!("machine {other:?}"),
            })
            .collect();
        if !machines.is_empty() {
            state
                .siege_machines_ready
                .insert(CityId::new(city_id), machines);
        }
    }
    for u in list(&s["units"]) {
        let unit_id = id(&u["id"]);
        state.units.push(PlayableUnit {
            id: UnitId::new(unit_id),
            owner_id: PlayerId::new(id(&u["owner"])),
            kind: PlayableUnitKind::Warrior,
            position: pos(&u["q"], &u["r"]),
            movement: 1u8.into(),
            movement_max: 1u8.into(),
            selected: false,
        });
        state.economy.units.insert(
            unit_id,
            PlayableReplaceUnit {
                type_id: u["type"].as_str().map(str::to_owned),
                hp: u["hp"].as_f64(),
                battles_survived: u["battlesSurvived"].as_f64(),
                parametry_bonus_proc: u["parametryBonusProc"].as_f64(),
                ..PlayableReplaceUnit::default()
            },
        );
    }
    // Atak kończący marsz (web `tryLaunchMarchAttack`, `main.ts:31132`).
    if s["marched"] == true {
        state.march_attack_targets.insert(
            UnitId::new(id(&s["unitId"])),
            UnitId::new(id(&s["targetId"])),
        );
    }
    state
}

fn preview(s: &Value, state: &PlayableState) -> Result<PreBattleDto, PreBattleError> {
    let unit = id(&s["unitId"]);
    match s["route"].as_str() {
        Some("field") => field_pre_battle(state, HUMAN, unit, id(&s["targetId"]), true),
        Some("incoming") => incoming_pre_battle(state, HUMAN, unit, id(&s["targetId"])),
        Some("storm") => storm_pre_battle(state, HUMAN, id(&s["cityId"]), unit, true),
        other => panic!("route {other:?}"),
    }
}

/// Linia `warunki` weba z modyfikatora DTO: (`tekst`, `wartosc`).
fn web_line(line: &PreBattleModifierDto) -> (String, Option<String>) {
    let units = |affected: u32, total: u32| format!("{affected} z {total} jednostek");
    let (text, value) = match &line.modifier {
        PreBattleModifierKind::GarrisonFortify {
            pct,
            affected,
            total,
        } => (
            format!(
                "Garnizon (Ufortyfikuj) +{pct}% Obrony — {}",
                units(*affected, *total)
            ),
            None,
        ),
        PreBattleModifierKind::Veteran {
            pct,
            affected,
            total,
        } => (
            format!(
                "Premia weterana +{pct}% Obrony — {}",
                units(*affected, *total)
            ),
            None,
        ),
        PreBattleModifierKind::CivBonus {
            param_id,
            affected,
            total,
        } => (
            format!(
                "Bonus cywilizacji obrońcy: Matrix:{param_id} — {}",
                units(*affected, *total)
            ),
            None,
        ),
        PreBattleModifierKind::Difficulty { pct } => (
            "Bonus trudności (Trudny)".to_owned(),
            Some(format!("+{pct}% Atak/Obrona")),
        ),
    };
    let prefix = line
        .owner_label
        .as_ref()
        .map_or_else(String::new, |label| format!("{label}: "));
    (format!("{prefix}{text}"), value)
}

fn assert_side(name: &str, web: &Value, side: &PreBattleSideDto) {
    let at = |what: &str| format!("{name}: {what}");
    assert_eq!(json!(side.owner_id), web["ownerId"], "{}", at("ownerId"));
    assert_eq!(json!(side.civ_id), web["civId"], "{}", at("civId"));
    assert_eq!(
        json!(side.civ_label),
        web["cywilizacja"],
        "{}",
        at("cywilizacja")
    );
    assert_eq!(json!(side.leader_name), web["wodz"], "{}", at("wodz"));
    assert_eq!(Some(side.era), web["era"].as_f64(), "{}", at("era"));
    assert_eq!(
        json!(side.is_city_state),
        web["isCityState"],
        "{}",
        at("isCityState")
    );
    let chips: Vec<String> = side
        .bonus_param_ids
        .iter()
        .map(|p| format!("Matrix:{p}"))
        .collect();
    assert_eq!(json!(chips), web["chips"], "{}", at("chips"));
    let units = list(&web["units"]);
    assert_eq!(side.units.len(), units.len(), "{}", at("units"));
    for (i, (unit, w)) in side.units.iter().zip(units).enumerate() {
        let at = |what: &str| format!("{name}: unit {i} {what}");
        assert_eq!(json!(unit.unit_type), w["nazwa"], "{}", at("nazwa"));
        assert_eq!(json!(unit.category), w["kategoria"], "{}", at("kategoria"));
        for (what, value, key) in [
            ("hp", unit.hp, "hp"),
            ("maxHp", unit.max_hp, "maxHp"),
            ("atak", unit.attack, "atak"),
            ("moc", unit.field_power, "moc"),
        ] {
            assert_eq!(Some(value), w[key].as_f64(), "{}", at(what));
        }
        let badge = w["veteranBadge"].as_str().unwrap_or("");
        assert_eq!(
            usize::from(unit.veteran_stars),
            badge.matches('★').count(),
            "{}",
            at("stars")
        );
        if unit.veteran_stars > 0 {
            assert!(
                badge.ends_with(&format!("+{}%", unit.veteran_bonus_pct)),
                "{}",
                at("badge")
            );
        }
    }
}

#[test]
fn every_scenario_matches_the_web_pre_battle_info() {
    let vectors = vectors();
    let scenarios = list(&vectors["scenarios"]);
    assert_eq!(scenarios.len(), 23, "all generated scenarios are read");
    let mut answers = Vec::new();
    for case in scenarios {
        let (input, web) = (&case["input"], &case["expected"]);
        let name = input["name"].as_str().expect("name");
        let state = state_of(input);
        let before = state.clone();
        let dto = preview(input, &state).unwrap_or_else(|e| panic!("{name}: {e}"));
        validate_pre_battle(&dto).unwrap_or_else(|e| panic!("{name}: {e}"));
        assert_eq!(state, before, "{name}: read only");
        assert_eq!(
            json!(dto.attacker_win_pct),
            web["szanseAtkPct"],
            "{name}: szanse"
        );
        assert_eq!(json!(dto.terrain), web["teren"], "{name}: teren");
        assert_eq!(json!(dto.turn), web["tura"], "{name}: tura");
        assert_eq!(
            json!(dto.can_retreat),
            web["canRetreat"],
            "{name}: canRetreat"
        );
        assert_side(name, &web["atakujacy"], &dto.attacker);
        assert_side(name, &web["obronca"], &dto.defender);
        let lines: Vec<_> = dto.defense_modifiers.iter().map(web_line).collect();
        let expected: Vec<_> = list(&web["warunki"])
            .iter()
            .map(|w| {
                (
                    w["tekst"].as_str().expect("tekst").to_owned(),
                    w["wartosc"].as_str().map(str::to_owned),
                )
            })
            .collect();
        assert_eq!(lines, expected, "{name}: warunki");
        answers.push(json!({ "name": name, "preBattle": dto }));
    }
    let text = format!(
        "{}\n",
        serde_json::to_string_pretty(&answers).expect("json")
    );
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/pre_battle_dto.json");
    if std::env::var_os("PRE_BATTLE_WRITE").is_some() {
        std::fs::write(&path, &text).expect("write fixture");
    }
    let fixture = std::fs::read_to_string(&path).expect("fixture");
    assert_eq!(
        fixture.replace("\r\n", "\n"),
        text,
        "pre_battle_dto.json is the current answer (PRE_BATTLE_WRITE=1 refreshes it)"
    );
}

#[test]
fn win_chance_matches_the_web_formula() {
    let vectors = vectors();
    let chances = list(&vectors["chances"]);
    assert_eq!(chances.len(), 12);
    for c in chances {
        let (a, d) = (
            c["mAtk"].as_f64().expect("mAtk"),
            c["mDef"].as_f64().expect("mDef"),
        );
        assert_eq!(json!(auto_battle_win_pct(a, d)), c["pct"], "{a} vs {d}");
    }
}

#[test]
fn place_kinds_cover_the_web_places() {
    for (name, kind) in [
        ("rowne-sily", PreBattlePlaceKind::Field),
        ("przy-miescie", PreBattlePlaceKind::NearCity),
        ("cel-w-miescie-z-murem", PreBattlePlaceKind::CityAttack),
        (
            "przychodzacy-obrona-miasta",
            PreBattlePlaceKind::CityDefense,
        ),
        ("szturm-palisada", PreBattlePlaceKind::Storm),
    ] {
        let s = scenario(name);
        let dto = preview(&s, &state_of(&s)).expect(name);
        assert_eq!(dto.place.kind, kind, "{name}");
    }
}

// ---- odmowy i tajność ----

fn field(state: &PlayableState, unit: u64, target: u64) -> Result<PreBattleDto, PreBattleError> {
    field_pre_battle(state, HUMAN, unit, target, true)
}

#[test]
fn field_refusals_follow_the_attack_order_gates() {
    let s = scenario("rowne-sily");
    let state = state_of(&s);
    let refused = |r: Result<PreBattleDto, PreBattleError>| r.expect_err("refused");

    assert_eq!(
        refused(field(&state, 999, 21)),
        PreBattleError::AttackerNotAvailable(999)
    );
    assert_eq!(
        refused(field(&state, 21, 21)),
        PreBattleError::AttackerNotAvailable(21),
        "a foreign attacker is answered like an unknown one"
    );
    assert_eq!(
        refused(field(&state, 11, 999)),
        PreBattleError::TargetNotAvailable(999)
    );
    assert_eq!(
        refused(field(&state, 11, 11)),
        PreBattleError::TargetNotAvailable(11)
    );
    assert_eq!(
        refused(field_pre_battle(&state, HUMAN, 11, 21, false)),
        PreBattleError::TargetNotAvailable(21),
        "a hidden target is answered like an unknown one"
    );

    let mut far = state.clone();
    far.units[0].position = PositionDto::new(6, 3);
    assert_eq!(
        refused(field(&far, 11, 21)),
        PreBattleError::NotAdjacent {
            unit_id: 11,
            target_id: 21
        }
    );

    let mut tired = state.clone();
    tired.units[0].movement = 0u8.into();
    assert_eq!(
        refused(field(&tired, 11, 21)),
        PreBattleError::NoMovement(11)
    );
    tired
        .march_attack_targets
        .insert(UnitId::new(11), UnitId::new(21));
    field(&tired, 11, 21).expect("an attack at the end of a march needs no movement left");

    let mut peace = state.clone();
    set_status(&mut peace, 1, 2, RelationStatus::Peace);
    assert_eq!(
        refused(field(&peace, 11, 21)),
        PreBattleError::NotAtWar { target_id: 21 }
    );
}

#[test]
fn incoming_preview_needs_a_foreign_attacker_and_an_own_target() {
    let s = scenario("przychodzacy-pole");
    let state = state_of(&s);
    assert_eq!(
        incoming_pre_battle(&state, HUMAN, 11, 21),
        Err(PreBattleError::AttackerNotAvailable(11))
    );
    assert_eq!(
        incoming_pre_battle(&state, HUMAN, 21, 22),
        Err(PreBattleError::TargetNotAvailable(22))
    );
}

fn game_bridge(state: PlayableState) -> EngineBridge<CivEngineAdapter> {
    EngineBridge::new(CivEngineAdapter::from_game(PlayableGame::from_state(state)))
}

fn send(
    bridge: &mut EngineBridge<CivEngineAdapter>,
    command: EngineCommand,
) -> Result<BridgeDispatch, BridgeError> {
    bridge.handle(BridgeRequest::new("pb", command))
}

fn ask_unit(unit_id: u64, target: u64) -> EngineCommand {
    EngineCommand::GetPreBattle {
        unit_id,
        target: PreBattleTarget::Unit { unit_id: target },
    }
}

fn ask_city(unit_id: u64, city_id: u64) -> EngineCommand {
    EngineCommand::GetPreBattle {
        unit_id,
        target: PreBattleTarget::City { city_id },
    }
}

/// Cel na heksie obcego miasta: web kieruje klik do miasta (`cityClick` z wykonanego `resolveEnemyCityClick`), więc
/// podgląd jednostki odmawia, z murem i bez. Wyjątek: atak kończący marsz na ten cel.
#[test]
fn a_unit_inside_a_foreign_city_is_not_a_field_target() {
    let vectors = vectors();
    for (name, click) in [
        ("cel-w-miescie-z-murem", "attack_choice"),
        ("szturm-garnizon-i-milicja", "attack_choice"),
        ("cel-w-miescie-bez-muru", "field_battle"),
    ] {
        let case = list(&vectors["scenarios"])
            .iter()
            .find(|c| c["input"]["name"] == name)
            .expect(name);
        assert_eq!(case["cityClick"], click, "{name}: the web acts on the city");
        let mut state = state_of(&case["input"]);
        state.march_attack_targets.clear();
        assert_eq!(
            field(&state, 11, 21),
            Err(PreBattleError::TargetInCity {
                target_id: 21,
                city_id: 900
            }),
            "{name}"
        );
        let error = send(&mut game_bridge(state.clone()), ask_unit(11, 21)).expect_err(name);
        assert_eq!(error.code, BridgeErrorCode::EngineRejected, "{name}");
        assert_eq!(
            error.message, "get_pre_battle: unit 21 stands in city 900: the city is the target",
            "{name}"
        );

        // Pytanie o miasto: szturm z murem, odmowa rozkazu bez muru (luka `miastoBezMuru`).
        let city = send(&mut game_bridge(state.clone()), ask_city(11, 900));
        if click == "attack_choice" {
            assert!(city.expect(name).response.pre_battle.is_some(), "{name}");
        } else {
            let refused = city.expect_err(name);
            let ordered = send(&mut game_bridge(state.clone()), storm(900, 11)).expect_err(name);
            assert!(refused.siege_battle.is_some(), "{name}");
            assert_eq!(refused, ordered, "{name}");
        }

        // Marsz na inny cel nie otwiera miasta; marsz na ten cel tak.
        let march = |target: u64| {
            let mut marched = state.clone();
            marched
                .march_attack_targets
                .insert(UnitId::new(11), UnitId::new(target));
            send(&mut game_bridge(marched), ask_unit(11, 21))
        };
        march(77).expect_err(name);
        assert!(march(21).expect(name).response.pre_battle.is_some());
    }
}

/// Prawdziwa gra nie ma etykiety człowieka w `owner_labels`, więc jego `civLabel` to nazwa cywilizacji.
#[test]
fn the_human_without_an_owner_label_is_named_by_the_civilization() {
    let game = PlayableGame::new(StartGameParams::default()).expect("start");
    assert!(!game.state().owner_labels.is_empty());
    assert!(game
        .state()
        .owner_labels
        .iter()
        .all(|l| l.owner_id != HUMAN));

    for name in ["rowne-sily", "przychodzacy-pole", "szturm-palisada"] {
        let s = scenario(name);
        let mut state = state_of(&s);
        state.owner_labels.retain(|l| l.owner_id != HUMAN);
        let dto = preview(&s, &state).expect(name);
        let (human, ai) = if name == "przychodzacy-pole" {
            (dto.defender, dto.attacker)
        } else {
            (dto.attacker, dto.defender)
        };
        assert_eq!(human.owner_id, 1, "{name}");
        assert_eq!(human.civ_label.as_deref(), Some("Grecy"), "{name}");
        assert_eq!(ai.civ_label.as_deref(), Some("<owner:2>"), "{name}");
    }
}

/// Fort i posterunek z `state.forts` liczą się jak wpis w `improvements` (te same odpowiedzi co wektory weba).
#[test]
fn forts_kept_in_the_state_give_the_web_structure_bonus() {
    for (name, kind) in [
        ("wzgorza-i-fort", PlayableFortKind::Fort),
        ("posterunek", PlayableFortKind::Posterunek),
    ] {
        let s = scenario(name);
        let state = state_of(&s);
        let expected = preview(&s, &state).expect(name);
        let mut bare = state.clone();
        bare.map.improvements.clear();
        let mut forts = bare.clone();
        forts.forts = vec![PlayableFort {
            q: 4,
            r: 3,
            owner_id: PlayerId::new(2),
            kind,
            contested_useless: None,
            built_at_turn: None,
            seq: None,
        }];
        assert_eq!(preview(&s, &forts).expect(name), expected, "{name}");
        assert_ne!(
            preview(&s, &bare).expect(name).attacker_win_pct,
            expected.attacker_win_pct,
            "{name}: the structure matters"
        );
    }
}

/// Las stanu to nakładka na równinie (web czyta `terenBazowy`), więc nie daje premii obronnej.
#[test]
fn a_target_in_a_forest_fights_on_the_plain() {
    let s = scenario("rowne-sily");
    let plain = state_of(&s);
    let mut forest = plain.clone();
    forest
        .map
        .tiles
        .iter_mut()
        .find(|t| t.position == PositionDto::new(4, 3))
        .expect("tile")
        .terrain = PlayableTerrain::Forest;
    let dto = preview(&s, &forest).expect("forest");
    assert_eq!(dto.terrain, "rownina");
    assert_eq!(dto, preview(&s, &plain).expect("plain"));
}

fn storm(city_id: u64, unit_id: u64) -> EngineCommand {
    EngineCommand::StartSiegeStorm { city_id, unit_id }
}

#[test]
fn command_answers_read_only_for_a_unit_and_for_a_city() {
    for (name, command) in [
        ("rowne-sily", ask_unit(11, 21)),
        ("szturm-mur-wzgorza-machiny", ask_city(11, 900)),
    ] {
        let s = scenario(name);
        let mut bridge = game_bridge(state_of(&s));
        let before = bridge.adapter().state().clone();
        let save = |b: &mut EngineBridge<CivEngineAdapter>| {
            send(b, EngineCommand::SaveGame)
                .expect("save")
                .response
                .save_game
        };
        let saved = save(&mut bridge);
        let dispatch = send(&mut bridge, command).expect(name);
        assert!(dispatch.events.is_empty(), "{name}: no StateChanged");
        let dto = dispatch.response.pre_battle.expect("preBattle");
        assert_eq!(dto, preview(&s, &before).expect(name), "{name}");
        assert_eq!(dto.gaps, KNOWN_PRE_BATTLE_GAPS, "{name}");
        match dispatch.response.result {
            BridgeResult::State { state } => assert_eq!(state, before, "{name}"),
            other => panic!("{name}: {other:?}"),
        }
        assert_eq!(bridge.adapter().state(), &before, "{name}: state unchanged");
        assert_eq!(save(&mut bridge), saved, "{name}: whole session unchanged");
    }
}

/// Podgląd nie zużywa generatora losowego: szturm po podglądzie przebiega i kończy się tak samo jak bez podglądu.
#[test]
fn preview_does_not_touch_the_battle_randomness() {
    let s = scenario("szturm-palisada");
    let run = |with_preview: bool| {
        let mut bridge = game_bridge(state_of(&s));
        if with_preview {
            for _ in 0..3 {
                send(&mut bridge, ask_city(11, 900)).expect("preview");
            }
        }
        let start = send(&mut bridge, storm(900, 11)).expect("start").response;
        let skip = send(&mut bridge, EngineCommand::SkipSiegeBattle)
            .expect("skip")
            .response;
        (start.siege_battle, skip.siege_battle)
    };
    assert_eq!(run(true), run(false));
}

/// Szturm: podgląd odmawia dokładnie tym błędem, którym odmawia rozkaz.
#[test]
fn storm_refusals_are_the_errors_of_the_order() {
    type Change = fn(&mut PlayableState);
    let cases: [(&str, u64, u64, Change); 8] = [
        ("unknown city", 999, 11, |_| {}),
        ("unknown unit", 900, 999, |_| {}),
        ("foreign unit", 900, 21, |_| {}),
        ("no movement", 900, 11, |s| {
            s.units[0].movement = 0u8.into();
        }),
        ("not adjacent", 900, 11, |s| {
            s.units[0].position = PositionDto::new(6, 3);
        }),
        ("peace", 900, 11, |s| {
            set_status(s, 1, 2, RelationStatus::Peace);
        }),
        ("no wall", 900, 11, |s| {
            s.stores.buildings_by_city.insert(900, Vec::new());
        }),
        ("no defenders", 900, 11, |s| {
            s.units.retain(|u| u.owner_id == HUMAN);
        }),
    ];
    for (name, city_id, unit_id, change) in cases {
        let mut state = state_of(&scenario("szturm-palisada"));
        change(&mut state);
        let asked =
            send(&mut game_bridge(state.clone()), ask_city(unit_id, city_id)).expect_err(name);
        let ordered = send(&mut game_bridge(state), storm(city_id, unit_id)).expect_err(name);
        assert!(asked.siege_battle.is_some(), "{name}: typed refusal");
        assert_eq!(asked, ordered, "{name}");
    }
}

#[test]
fn preview_is_refused_during_a_siege_battle() {
    let mut bridge = game_bridge(state_of(&scenario("szturm-palisada")));
    send(&mut bridge, storm(900, 11)).expect("start");
    for command in [ask_city(11, 900), ask_unit(11, 21)] {
        let error = send(&mut bridge, command).expect_err("in progress");
        assert_eq!(
            error.siege_battle,
            Some(SiegeBattleErrorDto::BattleInProgress { city_id: 900 })
        );
    }
}

/// Mgła: cel, którego fotel nie widzi, daje tę samą odmowę co nieistniejący, bez jego danych w tekście. Atak
/// przychodzący (cudzy atakujący) nie jest dostępny przez komendę.
#[test]
fn command_does_not_reveal_hidden_or_incoming_forces() {
    let mut state = state_of(&scenario("szturm-palisada"));
    let hidden = PositionDto::new(20, 12);
    state.units[2].position = hidden;
    state.cities[0].position = hidden;
    let mut bridge = game_bridge(state);
    let refused = |bridge: &mut EngineBridge<CivEngineAdapter>, command| {
        let error = send(bridge, command).expect_err("refused");
        assert_eq!(error.code, BridgeErrorCode::EngineRejected);
        error.message
    };
    let known = refused(&mut bridge, ask_unit(11, 21));
    let unknown = refused(&mut bridge, ask_unit(11, 77));
    assert_eq!(known.replace("21", "77"), unknown);
    let known = refused(&mut bridge, ask_city(11, 900));
    let unknown = refused(&mut bridge, ask_city(11, 777));
    assert_eq!(known.replace("900", "777"), unknown);

    let mut bridge = game_bridge(state_of(&scenario("przychodzacy-pole")));
    let foreign = refused(&mut bridge, ask_unit(21, 11));
    let unknown = refused(&mut bridge, ask_unit(77, 11));
    assert_eq!(foreign.replace("21", "77"), unknown);
}

/// Odpowiedź niesie tylko pola webowego `PreBattleInfo`: bez mocy M stron, id jednostek, bonusu muru i terenu w %.
#[test]
fn answer_has_only_the_fields_the_web_window_gets() {
    let s = scenario("szturm-mur-wzgorza-machiny");
    let dto = serde_json::to_value(preview(&s, &state_of(&s)).expect("preview")).expect("json");
    let keys =
        |v: &Value| -> Vec<String> { v.as_object().expect("object").keys().cloned().collect() };
    let mut top = keys(&dto);
    top.sort();
    assert_eq!(
        top,
        [
            "attacker",
            "attackerWinPct",
            "canRetreat",
            "defender",
            "defenseModifiers",
            "gaps",
            "place",
            "route",
            "terrain",
            "turn",
            "viewerOwnerId"
        ]
    );
    let mut unit = keys(&dto["defender"]["units"][0]);
    unit.sort();
    assert_eq!(
        unit,
        [
            "attack",
            "category",
            "fieldPower",
            "hp",
            "maxHp",
            "unitType",
            "veteranBonusPct",
            "veteranStars"
        ]
    );
}

// ---- nazwa wodza w bitwie (D3-47) ----

/// Stan nie zna generałów, więc żadna jednostka sceny nie dostaje tytułu wodza, a JSON nie ma pola.
#[test]
fn battle_units_never_get_an_invented_commander_title() {
    let mut bridge = game_bridge(state_of(&scenario("szturm-garnizon-i-milicja")));
    let setup = send(&mut bridge, storm(900, 11))
        .expect("start")
        .response
        .siege_battle
        .expect("battle")
        .setup
        .expect("setup");
    assert_eq!(setup.units.len(), 5);
    assert!(setup.units.iter().all(|u| u.commander_title.is_none()));
    let json = serde_json::to_string(&setup).expect("json");
    assert!(!json.contains("commanderTitle"));
}

/// Reguła weba `runtimeToBattleUnit` (`main.ts:33167-33169`) na wstrzykniętym generale: „Wódz”, z Akademią „Generał”,
/// zwykła jednostka bez tytułu; model zostaje typem jednostki.
#[test]
fn commander_title_follows_the_web_rule_when_a_general_is_known() {
    let rows = stat_rows_from_json(
        &serde_json::from_str(include_str!("../data/units.json")).expect("units.json"),
    )
    .expect("rows");
    let index = unit_def_index(&rows);
    let title = |general: bool, built: &[&str]| {
        let mut unit = RosterUnit::new("1", 1, "Wojownik", "domyslny", 4, 3);
        unit.is_general = general;
        let owners = [(
            1,
            OwnerContext {
                built_ids: built.iter().map(|b| (*b).to_owned()).collect(),
                civ_bonusy: Vec::new(),
                army_hungry: false,
                gold_deficit: false,
                difficulty_combat_mult: 1.0,
            },
        )]
        .into();
        let units = roster_to_battle_units(
            &[unit],
            Side::Def,
            &RosterBattleCtx {
                rows: &rows,
                index: &index,
                militia_defs: &[],
                owners: &owners,
                fallback: UnitDefFallback::Error,
            },
        )
        .expect("battle unit");
        spawn_commander_title(&units[0])
    };
    assert_eq!(title(true, &[]).as_deref(), Some("Wódz"));
    assert_eq!(
        title(true, &["akademia_wojskowa"]).as_deref(),
        Some("Generał")
    );
    assert_eq!(title(false, &["akademia_wojskowa"]), None);
}
