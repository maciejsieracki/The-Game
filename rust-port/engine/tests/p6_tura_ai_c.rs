//! R-CLAUDE-TURA-AI-C-20261221 (runda 1): wykonanie `Attack` i zdobycie pustego miasta w turze AI.
//!
//! - Wzor `resolveAutoBattleByPower` = wektory z pinu `07d2fbd72` (`p6_tura_ai_c_vectors/resolve.json`,
//!   generator `p6_tura_ai_c_gen.mjs` WYKONUJE kod weba).
//! - Reszta (sklady, straty HP, bramki wojny/fortyfikacji, zdobycie miasta ruchem) = testy zachowania wg
//!   czytania kodu weba (`main.ts:42600-42684`, `ai-city-capture-executor.ts`); wektory z calej gry
//!   NIE_ZMIERZONO (web wymaga DOM/mapy; patrz raport).

use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_attack::{
    exec_ai_attack, resolve_auto_battle_by_power, try_capture_empty_city, AttackOutcome,
    AutoWinner, CaptureOutcome,
};
use civ_engine::domain::ai_turn_exec::execute_ai_commands;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_tura_ai_c_vectors/resolve.json");

fn pos(q: u16, r: u16) -> PositionDto {
    PositionDto::new(q, r)
}

fn base_state() -> PlayableState {
    let mut state = PlayableState::empty();
    state.map.width = 8;
    state.map.height = 8;
    for y in 0..8u16 {
        for x in 0..8u16 {
            state.map.tiles.push(PlayableTile {
                position: pos(x, y),
                terrain: PlayableTerrain::Plains,
                forest: false,
                passable: true,
            });
        }
    }
    for id in 1..=3u64 {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(id),
            name: format!("Gracz {id}"),
            civilization: "Rzymianie".to_owned(),
            is_human: false,
        });
    }
    state
}

fn set_war(state: &mut PlayableState, a: u64, b: u64) {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(a), PlayerId::new(b)),
        Relation::new(0.0, 0.0, RelationStatus::War),
    );
}

fn add_unit(state: &mut PlayableState, id: u64, owner: u64, ty: &str, q: u16, r: u16) {
    state.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: pos(q, r),
        movement: MovementPoints::new(2.0),
        movement_max: MovementPoints::new(2.0),
        selected: false,
    });
    state.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(ty.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
}

fn add_city(state: &mut PlayableState, id: u64, owner: u64, q: u16, r: u16) {
    state.cities.push(PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("Miasto {id}"),
        position: pos(q, r),
        is_capital: false,
        population: 3,
        culture: 0,
    });
}

fn hp_of(state: &PlayableState, id: u64) -> Option<f64> {
    if !state.units.iter().any(|u| u.id.get() == id) {
        return None;
    }
    state.economy.units.get(&id).and_then(|e| e.hp)
}

#[test]
fn wzor_rozstrzygniecia_zgodny_z_webem_na_wektorach_z_pinu() {
    let rows: Vec<Value> = serde_json::from_str(VECTORS).unwrap();
    assert!(rows.len() >= 18, "wektory z pinu niekompletne");
    for row in &rows {
        let (a, d, r) = (
            row["a"].as_f64().unwrap(),
            row["d"].as_f64().unwrap(),
            row["r"].as_f64().unwrap(),
        );
        let mut rng = || r;
        let got = resolve_auto_battle_by_power(a, d, &mut rng);
        let winner = match got.winner {
            AutoWinner::Attacker => "attacker",
            AutoWinner::Defender => "defender",
            AutoWinner::Tie => "tie",
            AutoWinner::None => "none",
        };
        assert_eq!(winner, row["winner"].as_str().unwrap(), "zwyciezca {row}");
        assert!(
            (got.ratio - row["ratio"].as_f64().unwrap()).abs() < 1e-9,
            "ratio {row}"
        );
        assert!(
            (got.loss_atk_pct - row["lossAtk"].as_f64().unwrap()).abs() < 1e-9,
            "strata atakujacego {row}"
        );
        assert!(
            (got.loss_def_pct - row["lossDef"].as_f64().unwrap()).abs() < 1e-9,
            "strata obroncy {row}"
        );
        assert_eq!(got.upset, row["upset"].as_bool().unwrap(), "upset {row}");
    }
}

#[test]
fn atak_w_stanie_wojny_zadaje_straty_i_jest_deterministyczny() {
    let build = || {
        let mut s = base_state();
        set_war(&mut s, 2, 1);
        add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
        add_unit(&mut s, 11, 2, "Wojownik", 2, 3);
        add_unit(&mut s, 12, 2, "Wojownik", 3, 2);
        add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
        s
    };
    let mut a = build();
    let mut b = build();
    let out = exec_ai_attack(&mut a, PlayerId::new(2), 10, 20);
    let AttackOutcome::Resolved(report) = out else {
        panic!("oczekiwano rozstrzygniecia: {out:?}");
    };
    assert!(
        report.m_atk > report.m_def,
        "3 wojownikow vs 1: przewaga atakujacego"
    );
    assert_eq!(report.winner, AutoWinner::Attacker);
    let def_after = hp_of(&a, 20);
    assert!(
        def_after.is_none() || def_after.unwrap() < 100.0,
        "obronca musi stracic HP albo zginac: {def_after:?}"
    );
    // Powtorzenie na identycznym stanie = identyczny wynik (RNG ziarnowany tura/atakujacy/cel).
    let again = exec_ai_attack(&mut b, PlayerId::new(2), 10, 20);
    assert_eq!(again, AttackOutcome::Resolved(report));
    assert_eq!(a, b);
}

#[test]
fn atak_bez_wojny_jest_odrzucony_bez_zmiany_stanu() {
    let mut s = base_state();
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
    let before = s.clone();
    let out = exec_ai_attack(&mut s, PlayerId::new(2), 10, 20);
    assert!(matches!(out, AttackOutcome::Rejected(_)), "{out:?}");
    assert_eq!(s, before);
}

#[test]
fn atak_cudzej_jednostki_i_brak_celu_sa_odrzucone() {
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
    let before = s.clone();
    assert!(matches!(
        exec_ai_attack(&mut s, PlayerId::new(3), 10, 20),
        AttackOutcome::Rejected(_)
    ));
    assert!(matches!(
        exec_ai_attack(&mut s, PlayerId::new(2), 10, 999),
        AttackOutcome::Rejected(_)
    ));
    assert_eq!(s, before);
}

#[test]
fn atak_na_ufortyfikowane_miasto_jest_odroczony() {
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    s.stores
        .buildings_by_city
        .insert(1, vec!["mury".to_owned()]);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
    let before = s.clone();
    let out = exec_ai_attack(&mut s, PlayerId::new(2), 10, 20);
    assert!(matches!(out, AttackOutcome::Deferred(_)), "{out:?}");
    assert_eq!(s, before);
}

#[test]
fn puste_miasto_gracza_zdobywa_sasiednia_jednostka_wojskowa_ai() {
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    let out = try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3);
    assert_eq!(out, CaptureOutcome::Captured);
    let city = s.cities.iter().find(|c| c.id.get() == 1).unwrap();
    assert_eq!(city.owner_id, PlayerId::new(2), "miasto przeszlo na AI");
}

#[test]
fn zdobycie_przez_komende_move_liczy_sie_w_raporcie() {
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    let report = execute_ai_commands(
        &mut s,
        PlayerId::new(2),
        &[AiCommand::Move {
            unit_id: 10,
            to_q: 4,
            to_r: 3,
        }],
    );
    assert_eq!(report.captured, 1, "{report:?}");
    assert_eq!(report.rejected, 0);
}

#[test]
fn miasto_bez_wojny_z_obroncami_lub_z_murem_nie_jest_zdobywane() {
    // bez wojny
    let mut s = base_state();
    add_city(&mut s, 1, 1, 4, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    assert_eq!(
        try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3),
        CaptureOutcome::NotApplicable
    );
    // obronca na heksie miasta
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
    assert_eq!(
        try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3),
        CaptureOutcome::NotApplicable
    );
    // mur
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    s.stores
        .buildings_by_city
        .insert(1, vec!["palisada".to_owned()]);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    assert_eq!(
        try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3),
        CaptureOutcome::NotApplicable
    );
    // niesasiednie
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 6, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    assert_eq!(
        try_capture_empty_city(&mut s, PlayerId::new(2), 10, 6, 3),
        CaptureOutcome::NotApplicable
    );
}

#[test]
fn cywil_nie_zdobywa_miasta() {
    let mut s = base_state();
    set_war(&mut s, 2, 1);
    add_city(&mut s, 1, 1, 4, 3);
    add_unit(&mut s, 10, 2, "Osadnik", 3, 3);
    assert_eq!(
        try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3),
        CaptureOutcome::NotApplicable
    );
}

#[test]
fn zdobycie_miasta_ai_przeciw_ai_jest_odrzucone_bez_zmiany_stanu() {
    let mut s = base_state();
    set_war(&mut s, 2, 3);
    add_city(&mut s, 1, 3, 4, 3);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    let before = s.clone();
    let out = try_capture_empty_city(&mut s, PlayerId::new(2), 10, 4, 3);
    assert!(matches!(out, CaptureOutcome::Failed(_)), "{out:?}");
    assert_eq!(s, before, "D-ZMA-7: stan bez zmian");
}

// ---------------------------------------------------------------- badania AI (runda 2)

const RESEARCH_VECTORS: &str = include_str!("p6_tura_ai_c_vectors/research.json");

#[test]
fn choose_ai_research_replays_web_sequences() {
    use civ_engine::data::buildings_tech::{parse_buildings, parse_tech};
    use civ_engine::domain::ai_turn_research::{
        choose_ai_research, AiResearchOpts, EmpireResearchGate,
    };
    use civ_engine::domain::player::PlayerRules;
    use std::collections::BTreeSet;

    let rules = PlayerRules::load().expect("rules");
    let techs = parse_tech().expect("tech").technologie;
    let blds = parse_buildings().expect("buildings");
    let all_ids: BTreeSet<String> = blds.iter().map(|b| b.id.clone()).collect();
    let scenarios: Vec<Value> = serde_json::from_str(RESEARCH_VECTORS).expect("research.json");
    assert_eq!(scenarios.len(), 32);
    let mut total = 0usize;
    for sc in &scenarios {
        let cities = sc["cities"].as_u64().unwrap() as usize;
        let threat = sc["threat"].as_bool().unwrap();
        let built_mode = sc["builtMode"].as_str().unwrap();
        let gate_mode = sc["gateMode"].as_str().unwrap();
        let built: Vec<String> = if built_mode == "none" {
            vec![]
        } else {
            vec!["spichlerz".to_owned(), "cegielnia".to_owned()]
        };
        let gate = (gate_mode != "off").then(|| EmpireResearchGate {
            built_ids: if gate_mode == "empty" {
                BTreeSet::new()
            } else {
                all_ids.clone()
            },
            buildings: blds
                .iter()
                .map(|b| (b.id.clone(), b.nazwa.clone()))
                .collect(),
            improvement_keys: if gate_mode == "full+impr" {
                [
                    "tartak",
                    "kopalnia_miedzi",
                    "farma",
                    "kamieniolom",
                    "kopalnia",
                ]
                .iter()
                .map(|s| (*s).to_owned())
                .collect()
            } else {
                BTreeSet::new()
            },
        });
        let expected: Vec<&str> = sc["seq"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_str().unwrap())
            .collect();
        let mut done = BTreeSet::new();
        let mut got = Vec::new();
        for _ in 0..80 {
            let opts = AiResearchOpts {
                my_cities_count: Some(cities),
                under_threat: threat,
                all_built_buildings: built.clone(),
                gate: gate
                    .as_ref()
                    .map(|g| g as &dyn civ_engine::domain::player::ResearchGate),
            };
            match choose_ai_research(&rules, &techs, &done, &opts) {
                Some(t) => {
                    done.insert(t.clone());
                    got.push(t);
                }
                None => break,
            }
        }
        assert_eq!(got, expected, "scenariusz {sc}");
        total += got.len();
    }
    assert!(total > 500);
}

#[test]
fn ai_phase_records_research_choice_per_owner() {
    use civ_engine::domain::ai_turn_exec::run_ai_phase_session;
    let mut state = base_state();
    add_city(&mut state, 1, 2, 3, 3);
    add_unit(&mut state, 10, 2, "Wojownik", 3, 4);
    let _ = run_ai_phase_session(&mut state);
    let chosen = state.stores.ai_research_current_by_owner.get(&2).cloned();
    assert!(
        chosen.is_some(),
        "AI owner 2 powinien miec wybrana technologie"
    );
    // wybor jest stabilny miedzy turami (web badanaStillValid)
    let again = run_ai_phase_session(&mut state);
    let _ = again;
    assert_eq!(
        state.stores.ai_research_current_by_owner.get(&2).cloned(),
        chosen
    );
    // czlowiek (id 1) nie jest objety wyborem AI
    assert!(!state.stores.ai_research_current_by_owner.contains_key(&1));
}

#[test]
fn atak_na_jednostke_czlowieka_jest_odroczony_do_recznej_bitwy() {
    let mut s = base_state();
    s.players[0].is_human = true;
    set_war(&mut s, 2, 1);
    add_unit(&mut s, 10, 2, "Wojownik", 3, 3);
    add_unit(&mut s, 20, 1, "Wojownik", 4, 3);
    let before = s.clone();
    let out = exec_ai_attack(&mut s, PlayerId::new(2), 10, 20);
    assert!(matches!(out, AttackOutcome::Deferred(_)), "{out:?}");
    assert_eq!(s, before, "stan bez zmian");
}
