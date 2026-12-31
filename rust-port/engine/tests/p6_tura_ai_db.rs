//! R-CLAUDE-TURA-AI-D-B-20261222 (B1): profil cywilizacji, ranga mocy, moc wlascicieli i straz marszu w turze AI.
//!
//! Wektory `p6_tura_ai_db_vectors/vectors.json` = wynik `decideAITurn` weba z pinu `07d2fbd72` (generator
//! `p6_tura_ai_db_gen.mjs` WYKONUJE kod weba) z opcjami, ktore `main.ts:40941-41054` dodaje do wywolania:
//! `civAiProfile`, `powerRank` + `currentTurn`, `powerOfOwner`, `marchGuard` (`createAiMarchGuard`).
//! Test sprawdza ROWNOSC calej listy komend per scenariusz i klase (`guard`, `guardrand`, `power`, `powerrand`,
//! `profile`, `profilerand`) oraz tabele profili `civAiProfileForTyp` (`profiles`) przez `owner_ai_profile`.

use std::collections::BTreeMap;

use civ_engine::domain::ai_march_guard::AiMarchGuard;
use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_core::{
    decide_ai_turn_core, decide_ai_turn_session, decide_ai_turn_session_with,
};
use civ_engine::domain::ai_turn_profile::{owner_ai_profile, AiCivProfile, AiTurnOpts};
use civ_engine::domain::diplomacy::{
    ActiveDeal, CivilizationPair, Relation, RelationStatus, TreatyKind,
};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_tura_ai_db_vectors/vectors.json");

fn pos(q: i64, r: i64) -> PositionDto {
    PositionDto::new(q as u16, r as u16)
}

fn player(id: u64, human: bool, civilization: &str) -> PlayablePlayer {
    PlayablePlayer {
        id: PlayerId::new(id),
        name: format!("Gracz {id}"),
        civilization: civilization.to_owned(),
        is_human: human,
    }
}

/// Stan sesji ze scenariusza wektora (siatka `grid` P/H/F/W, gracz 1 = czlowiek, reszta AI).
fn state_of(sc: &Value) -> PlayableState {
    let grid: Vec<&str> = sc["grid"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| row.as_str().unwrap())
        .collect();
    let mut state = PlayableState::empty();
    state.map.width = grid[0].len() as u16;
    state.map.height = grid.len() as u16;
    for (y, row) in grid.iter().enumerate() {
        for (x, ch) in row.chars().enumerate() {
            let forest = ch == 'F';
            let terrain = match ch {
                'P' | 'F' => PlayableTerrain::Plains,
                'H' => PlayableTerrain::Hills,
                'W' => PlayableTerrain::Water,
                other => panic!("nieznany teren {other}"),
            };
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x as u16, y as u16),
                terrain,
                forest,
                passable: terrain != PlayableTerrain::Water,
            });
        }
    }
    state.turn = sc["turn"].as_u64().unwrap() as u32;
    let ai = sc["ai"].as_u64().unwrap();
    let capitals: Vec<u64> = sc["capitals"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_u64().unwrap())
        .collect();
    let mut owners = std::collections::BTreeSet::new();
    for u in sc["units"].as_array().unwrap() {
        let u = u.as_array().unwrap();
        let (id, owner, ty) = (
            u[0].as_u64().unwrap(),
            u[1].as_u64().unwrap(),
            u[2].as_str().unwrap(),
        );
        owners.insert(owner);
        let ruch = if ty == "Zwiadowca" { 3.0 } else { 2.0 };
        state.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(owner),
            kind: PlayableUnitKind::Warrior,
            position: pos(u[3].as_i64().unwrap(), u[4].as_i64().unwrap()),
            movement: MovementPoints::new(ruch),
            movement_max: MovementPoints::new(ruch),
            selected: false,
        });
        if ty != "Wojownik" {
            state.economy.units.insert(
                id,
                PlayableReplaceUnit {
                    type_id: Some(ty.to_owned()),
                    ..PlayableReplaceUnit::default()
                },
            );
        }
    }
    for c in sc["cities"].as_array().unwrap() {
        let c = c.as_array().unwrap();
        owners.insert(c[1].as_u64().unwrap());
        state.cities.push(PlayableCity {
            id: CityId::new(c[0].as_u64().unwrap()),
            owner_id: PlayerId::new(c[1].as_u64().unwrap()),
            name: format!("Miasto {}", c[0]),
            position: pos(c[2].as_i64().unwrap(), c[3].as_i64().unwrap()),
            is_capital: capitals.contains(&c[0].as_u64().unwrap()),
            population: c[4].as_u64().unwrap() as u32,
            culture: 0,
        });
    }
    for (id, list) in sc["built"].as_object().unwrap() {
        state.stores.buildings_by_city.insert(
            id.parse().unwrap(),
            list.as_array()
                .unwrap()
                .iter()
                .map(|v| v.as_str().unwrap().to_owned())
                .collect(),
        );
    }
    state.params.epoch_id = sc["epoch"].as_str().unwrap().to_owned();
    for enemy in sc["war"].as_array().unwrap() {
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(ai), PlayerId::new(enemy.as_u64().unwrap())),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
    }
    for treaty in sc["treaties"].as_array().unwrap() {
        let t = treaty.as_array().unwrap();
        let kind = match t[0].as_str().unwrap() {
            "MilitaryMarch" => TreatyKind::MilitaryMarch,
            "DefensiveAlliance" => TreatyKind::DefensiveAlliance,
            "FullAlliance" => TreatyKind::FullAlliance,
            "OpenBorders" => TreatyKind::OpenBorders,
            other => panic!("nieznany traktat {other}"),
        };
        state.war.diplomacy.deals.push(ActiveDeal::new(
            kind,
            PlayerId::new(t[1].as_u64().unwrap()),
            PlayerId::new(t[2].as_u64().unwrap()),
            1,
            None,
        ));
    }
    let techs: std::collections::BTreeSet<String> = sc["techs"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_str().unwrap().to_owned())
        .collect();
    state.stores.researched_techs_by_owner.insert(ai, techs);
    let praca = sc["praca"].as_f64().unwrap();
    if praca > 0.0 {
        state.economy.praca_pool_by_owner.insert(ai, praca);
    }
    owners.insert(1);
    for owner in owners {
        state.players.push(player(owner, owner == 1, "Rzymianie"));
    }
    state
}

fn web_commands(sc: &Value) -> Vec<AiCommand> {
    sc["web"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| match c["type"].as_str().unwrap() {
            "build" => AiCommand::Build {
                city_id: CityId::new(c["cityId"].as_u64().unwrap()),
                building_id: c["buildingId"].as_str().unwrap().to_owned(),
            },
            "move" => AiCommand::Move {
                unit_id: c["unitId"].as_u64().unwrap(),
                to_q: c["toQ"].as_i64().unwrap() as i32,
                to_r: c["toR"].as_i64().unwrap() as i32,
            },
            "attack" => AiCommand::Attack {
                unit_id: c["unitId"].as_u64().unwrap(),
                target_unit_id: c["targetUnitId"].as_u64().unwrap(),
            },
            "foundCityAt" => AiCommand::FoundCityAt {
                q: c["q"].as_i64().unwrap() as i32,
                r: c["r"].as_i64().unwrap() as i32,
            },
            "endTurn" => AiCommand::EndTurn,
            other => panic!("nieznana komenda weba {other}"),
        })
        .collect()
}

/// Opcje B1 ze scenariusza: profil, ranga, mapa mocy i (przy wojnie z cywilizacja) straz marszu.
fn opts_of(sc: &Value, state: &PlayableState, owner: PlayerId) -> AiTurnOpts {
    let civ_profile = sc
        .get("profile")
        .filter(|p| !p.is_null())
        .map(|p| AiCivProfile {
            expansiveness: p["expansiveness"].as_f64().unwrap(),
            conquest_inclination: p["conquest"].as_f64().unwrap(),
            military_priority: p["military"].as_f64().unwrap(),
            economy_priority: p["economy"].as_f64().unwrap(),
            science_priority: p["science"].as_f64().unwrap(),
        });
    let power_rank = sc
        .get("powerRank")
        .filter(|v| !v.is_null())
        .map(|v| v.as_u64().unwrap() as u32);
    let power_of_owner: Option<BTreeMap<i64, f64>> =
        sc.get("power").filter(|v| !v.is_null()).map(|map| {
            map.as_object()
                .unwrap()
                .iter()
                .map(|(k, v)| (k.parse().unwrap(), v.as_f64().unwrap()))
                .collect()
        });
    let march_guard = if sc["guard"].as_bool().unwrap_or(false) {
        AiMarchGuard::for_owner(state, owner)
    } else {
        None
    };
    AiTurnOpts {
        civ_profile,
        power_rank,
        power_of_owner,
        march_guard,
        ..AiTurnOpts::default()
    }
}

fn rust_commands(sc: &Value) -> (Vec<AiCommand>, Option<[u32; 6]>) {
    let state = state_of(sc);
    let owner = PlayerId::new(sc["ai"].as_u64().unwrap());
    let opts = opts_of(sc, &state, owner);
    let commands = decide_ai_turn_session_with(&state, owner, &opts);
    let stats = opts.march_guard.as_ref().map(|guard| {
        let s = guard.stats();
        [
            s.detours,
            s.routed,
            s.deferred,
            s.destination_blocked,
            s.exit_exceptions,
            s.requests,
        ]
    });
    (commands, stats)
}

fn web_stats(sc: &Value) -> Option<[u32; 6]> {
    let s = sc.get("webGuardStats").filter(|v| !v.is_null())?;
    let g = |k: &str| s[k].as_u64().unwrap() as u32;
    Some([
        g("detours"),
        g("routed"),
        g("deferred"),
        g("destinationBlocked"),
        g("exitExceptions"),
        g("requests"),
    ])
}

fn vectors() -> Vec<Value> {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    root["vectors"].as_array().unwrap().clone()
}

fn parity_for(class: &str) -> (usize, usize, Vec<String>) {
    let mut total = 0;
    let mut ok = 0;
    let mut failures = Vec::new();
    for v in vectors().iter().filter(|v| v["class"] == class) {
        total += 1;
        let (rust, _) = rust_commands(v);
        let web = web_commands(v);
        if rust == web {
            ok += 1;
        } else {
            failures.push(format!(
                "{}:\n  web  = {web:?}\n  rust = {rust:?}",
                v["name"]
            ));
        }
    }
    (ok, total, failures)
}

fn assert_class(class: &str, min_total: usize) {
    let (ok, total, failures) = parity_for(class);
    assert!(total >= min_total, "{class}: za malo scenariuszy {total}");
    assert!(
        failures.is_empty(),
        "{class}: parytet {ok}/{total}, rozbieznosci z webem:\n{}",
        failures.join("\n")
    );
}

#[test]
fn wektory_db_pochodza_z_pinu_i_koncza_sie_end_turn() {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(root["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let all = vectors();
    assert!(all.len() >= 100, "scenariuszy: {}", all.len());
    for v in &all {
        assert!(
            matches!(web_commands(v).last(), Some(AiCommand::EndTurn)),
            "{}",
            v["name"]
        );
    }
}

#[test]
fn raport_parytetu_klas_db() {
    // Raport liczbowy (cargo test -- --nocapture): parytet pelnej listy komend per klasa i statystyk strazy.
    let mut all_ok = 0;
    let mut all_total = 0;
    for class in [
        "guard",
        "guardrand",
        "power",
        "powerrand",
        "profile",
        "profilerand",
    ] {
        let (ok, total, _) = parity_for(class);
        eprintln!("PARYTET {class}: {ok}/{total}");
        all_ok += ok;
        all_total += total;
    }
    eprintln!("PARYTET razem: {all_ok}/{all_total}");
    // PRZED (bez opcji B1: tak planowal port przed tym tematem): ile scenariuszy rozni sie od weba.
    let mut before_ok = 0;
    let mut before_total = 0;
    for v in vectors() {
        before_total += 1;
        let state = state_of(&v);
        let owner = PlayerId::new(v["ai"].as_u64().unwrap());
        if decide_ai_turn_session(&state, owner) == web_commands(&v) {
            before_ok += 1;
        }
    }
    eprintln!("PARYTET bez opcji B1 (stan przed tematem): {before_ok}/{before_total}");
    let (mut stats_ok, mut stats_total) = (0, 0);
    for v in vectors().iter().filter(|v| v["guard"] == true) {
        if let Some(web) = web_stats(v) {
            stats_total += 1;
            let (_, rust) = rust_commands(v);
            if rust == Some(web) {
                stats_ok += 1;
            } else {
                eprintln!("STRAZ {}: web={web:?} rust={rust:?}", v["name"]);
            }
        }
    }
    eprintln!("PARYTET statystyki strazy: {stats_ok}/{stats_total}");
}

#[test]
fn parytet_straz_marszu_trzecia_cywilizacja() {
    assert_class("guard", 10);
}

#[test]
fn parytet_straz_marszu_losowe() {
    assert_class("guardrand", 20);
}

#[test]
fn parytet_cel_marszu_wg_mocy_wlasciciela() {
    assert_class("power", 5);
}

#[test]
fn parytet_cel_marszu_wg_mocy_losowe() {
    assert_class("powerrand", 20);
}

#[test]
fn parytet_profil_cywilizacji_i_ranga_mocy() {
    assert_class("profile", 10);
}

#[test]
fn parytet_profil_cywilizacji_i_ranga_mocy_losowe() {
    assert_class("profilerand", 30);
}

#[test]
fn straz_marszu_zmienia_trase_wzgledem_braku_straznika() {
    // g01: bez straznika marsz idzie prosto przez teren trzeciej cywilizacji; ze straznikiem - objazd.
    let all = vectors();
    let sc = all
        .iter()
        .find(|v| v["name"] == "g01_objazd_trzecia_cywilizacja_bez_umowy")
        .unwrap();
    let state = state_of(sc);
    let owner = PlayerId::new(2);
    let without = decide_ai_turn_core(&state, owner);
    let (with, stats) = rust_commands(sc);
    assert_ne!(without, with, "straznik nie zmienil trasy");
    assert_eq!(with, web_commands(sc));
    assert!(stats.is_some());
}

#[test]
fn straz_marszu_nie_istnieje_w_pokoju() {
    let all = vectors();
    let sc = all
        .iter()
        .find(|v| v["name"] == "g14_brak_wojny_brak_straznika")
        .unwrap();
    let state = state_of(sc);
    assert!(AiMarchGuard::for_owner(&state, PlayerId::new(2)).is_none());
}

#[test]
fn profil_cywilizacji_z_macierzy_jak_web() {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    let profiles = root["profiles"].as_array().unwrap();
    assert!(profiles.len() >= 30, "profili: {}", profiles.len());
    for p in profiles {
        let mut state = PlayableState::empty();
        state.params.difficulty = p["difficulty"].as_str().unwrap().to_owned();
        state
            .players
            .push(player(2, false, p["typ"].as_str().unwrap()));
        let got = owner_ai_profile(&state, PlayerId::new(2))
            .unwrap_or_else(|| panic!("brak profilu {p}"));
        let f = |k: &str| p[k].as_f64().unwrap();
        assert_eq!(got.expansiveness, f("expansiveness"), "{p}");
        assert_eq!(got.conquest_inclination, f("conquest"), "{p}");
        assert_eq!(got.military_priority, f("military"), "{p}");
        assert_eq!(got.economy_priority, f("economy"), "{p}");
        assert_eq!(got.science_priority, f("science"), "{p}");
    }
}

#[test]
fn faza_ai_sesji_nie_wprowadza_wojska_na_teren_trzeciej_cywilizacji() {
    use civ_engine::domain::ai_turn_exec::{execute_ai_commands, run_ai_phase_session};
    use civ_engine::domain::dto_bridge::engine_territory_nodes;
    use civ_engine::domain::territory::territory_owner_at;

    let all = vectors();
    let mut sc = all
        .iter()
        .find(|v| v["name"] == "g01_objazd_trzecia_cywilizacja_bez_umowy")
        .unwrap()
        .clone();
    // Wrogie miasto 1 na wschodzie, miasto trzeciej cywilizacji (3) tuz przed jednostka AI (2).
    sc["cities"] = serde_json::json!([[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 9, 4, 5]]);
    sc["units"] = serde_json::json!([[1, 2, "Wojownik", 5, 4]]);
    let unit_hex = |state: &PlayableState| {
        let unit = state.units.iter().find(|u| u.id == UnitId::new(1)).unwrap();
        (i32::from(unit.position.x()), i32::from(unit.position.y()))
    };
    let owner_at = |state: &PlayableState, hex: (i32, i32)| {
        let nodes = engine_territory_nodes(state).unwrap();
        territory_owner_at(hex.0, hex.1, &nodes)
    };

    // Faza sesji (straznik aktywny): jednostka nie konczy tury na terenie trzeciej cywilizacji.
    let mut guarded = state_of(&sc);
    let report = run_ai_phase_session(&mut guarded);
    let owner_report = report.owners.iter().find(|r| r.owner == 2).unwrap();
    assert!(owner_report.guard_stats.is_some(), "brak statystyk strazy");
    assert_ne!(owner_at(&guarded, unit_hex(&guarded)), Some(3));

    // Ten sam plan wykonany bez strazy (stary egzekutor) wchodzi na teren trzeciej cywilizacji.
    let mut plain = state_of(&sc);
    let commands = decide_ai_turn_core(&plain, PlayerId::new(2));
    execute_ai_commands(&mut plain, PlayerId::new(2), &commands);
    let plain_hex = unit_hex(&plain);
    assert_eq!(
        owner_at(&plain, plain_hex),
        Some(3),
        "scenariusz nie rozroznia strazy: {plain_hex:?}"
    );
}

#[test]
fn straz_marszu_ignoruje_wojne_z_graczem_bez_miast() {
    // Web `atWarWithCivFor` (main.ts:35014) liczy tylko wlascicieli POSIADAJACYCH miasta.
    let all = vectors();
    let sc = all
        .iter()
        .find(|v| v["name"] == "g01_objazd_trzecia_cywilizacja_bez_umowy")
        .unwrap();
    let owner = PlayerId::new(2);
    let state = state_of(sc);
    assert!(AiMarchGuard::for_owner(&state, owner).is_some());
    // Wszyscy przeciwnicy w stanie wojny tracą miasta (zlikwidowani): straznika nie ma.
    let at_war: Vec<PlayerId> = state
        .players
        .iter()
        .map(|p| p.id)
        .filter(|&id| {
            id != owner
                && state
                    .war
                    .diplomacy
                    .relation(owner, id)
                    .is_some_and(civ_engine::domain::diplomacy::is_relation_at_war)
        })
        .collect();
    assert!(!at_war.is_empty());
    let mut no_cities = state.clone();
    no_cities.cities.retain(|c| !at_war.contains(&c.owner_id));
    assert!(AiMarchGuard::for_owner(&no_cities, owner).is_none());
}

#[test]
fn faza_sesji_liczy_ranga_moc_i_profil_z_realnego_stanu() {
    use civ_engine::domain::ai_turn_profile::AiPhaseInputs;

    let all = vectors();
    let sc = all
        .iter()
        .find(|v| v["name"] == "g01_objazd_trzecia_cywilizacja_bez_umowy")
        .unwrap();
    let state = state_of(sc);
    let ai_owners: Vec<PlayerId> = state
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| p.id)
        .collect();
    assert!(!ai_owners.is_empty());
    let inputs = AiPhaseInputs::new(&state, &ai_owners);
    let power = inputs
        .power
        .as_ref()
        .expect("brak mapy mocy z realnego stanu");
    assert!(!power.is_empty());
    for &owner in &ai_owners {
        let rank = inputs.power_rank(owner).expect("brak rangi mocy");
        assert!((1..=ai_owners.len() as u32).contains(&rank), "ranga {rank}");
        let opts = inputs.opts_for(&state, owner);
        assert_eq!(opts.power_rank, Some(rank));
        assert_eq!(opts.power_of_owner.as_ref(), Some(power));
        assert!(opts.civ_profile.is_some(), "brak profilu owner {owner:?}");
        assert_eq!(
            opts.civ_profile.as_ref().map(|p| p.military_priority),
            owner_ai_profile(&state, owner).map(|p| p.military_priority)
        );
    }
}
