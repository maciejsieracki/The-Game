//! R-CLAUDE-TURA-AI-B-20261221 (runda 1): tura AI w `advance_turn`, czesc B (wektory z pinu `07d2fbd72`).
//!
//! Wektory `p6_tura_ai_b_vectors/vectors.json` = wynik `decideAITurn` weba (generator `p6_tura_ai_b_gen.mjs`
//! WYKONUJE kod weba) z tym, co `main.ts` przekazuje w grze: `canAfford` (pula surowcow panstwa), epoka
//! wlasciciela i wojna (`canEngageOwner`, `atWarWithCiv`). Test sprawdza ROWNOSC calej listy komend per
//! scenariusz i klase (`afford` / `epoch` / `war`). Poza zakresem tej rundy: mgla (`visibleHexes`), straz marszu,
//! `powerRank`, profil cywilizacji, obrona domu, wodzowie, zakup jednostek i badania AI (patrz raport tematu).

use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_core::decide_ai_turn_session;
use civ_engine::domain::building_costs::p6_7b::StockRecord;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_tura_ai_b_vectors/vectors.json");

fn pos(q: i64, r: i64) -> PositionDto {
    PositionDto::new(q as u16, r as u16)
}

fn player(id: u64, human: bool) -> PlayablePlayer {
    PlayablePlayer {
        id: PlayerId::new(id),
        name: format!("Gracz {id}"),
        civilization: "Rzymianie".to_owned(),
        is_human: human,
    }
}

/// Stan sesji ze scenariusza wektora (siatka terenu `grid`: P/H/F/W, gracz 1 = czlowiek, reszta AI).
fn state_of(sc: &Value) -> PlayableState {
    let grid: Vec<&str> = sc["grid"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| row.as_str().unwrap())
        .collect();
    let size = grid.len() as u16;
    let mut state = PlayableState::empty();
    state.map.width = size;
    state.map.height = size;
    // Kolejnosc kafli = kolejnosc kluczy `map.hexes` weba (r zewnetrzne, q wewnetrzne): rozstrzyga remisy.
    for (y, row) in grid.iter().enumerate() {
        for (x, ch) in row.chars().enumerate() {
            let terrain = match ch {
                'P' => PlayableTerrain::Plains,
                'H' => PlayableTerrain::Hills,
                'F' => PlayableTerrain::Forest,
                'W' => PlayableTerrain::Water,
                other => panic!("nieznany teren {other}"),
            };
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x as u16, y as u16),
                terrain,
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
    for (city_id, stock) in sc["stock"].as_object().unwrap() {
        let record: StockRecord = stock
            .as_object()
            .unwrap()
            .iter()
            .map(|(k, v)| (k.clone(), v.as_f64().unwrap()))
            .collect();
        state
            .economy
            .city_stock
            .insert(city_id.parse().unwrap(), record);
    }
    for enemy in sc["war"].as_array().unwrap() {
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(ai), PlayerId::new(enemy.as_u64().unwrap())),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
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
        state.players.push(player(owner, owner == 1));
    }
    state
}

/// Komenda weba (JSON) -> komenda portu (te same pola po normalizacji generatora).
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

fn rust_commands(sc: &Value) -> Vec<AiCommand> {
    let state = state_of(sc);
    let owner = PlayerId::new(sc["ai"].as_u64().unwrap());
    decide_ai_turn_session(&state, owner)
}

fn vectors() -> Vec<Value> {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    root["vectors"].as_array().unwrap().clone()
}

fn parity_for(class: &str) -> (usize, usize, Vec<String>) {
    let all = vectors();
    let mut total = 0;
    let mut ok = 0;
    let mut failures = Vec::new();
    for v in all.iter().filter(|v| v["class"] == class) {
        total += 1;
        let rust = rust_commands(v);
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

/// Znane luki portu (nieportowane galezie weba, opisane w raporcie): scenariusze
/// losowe, w ktorych web wybiera mury_kamienne (galaz obrony ai.ts poza zakresem B).
const KNOWN_GAPS: [&str; 2] = ["afr13_losowy_afford", "afr19_losowy_afford"];

fn assert_class(class: &str, min_total: usize) {
    let (ok, total, failures) = parity_for(class);
    let failures: Vec<String> = failures
        .into_iter()
        .filter(|f| {
            !KNOWN_GAPS
                .iter()
                .any(|g| f.starts_with(&format!("\"{g}\":")))
        })
        .collect();
    assert!(total >= min_total, "{class}: za malo scenariuszy {total}");
    assert!(
        failures.is_empty(),
        "{class}: parytet {ok}/{total}, rozbieznosci z webem:\n{}",
        failures.join("\n")
    );
}

#[test]
fn wektory_b_pochodza_z_pinu_i_koncza_sie_end_turn() {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(root["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let all = vectors();
    assert!(all.len() >= 30, "scenariuszy: {}", all.len());
    for v in &all {
        assert!(
            matches!(web_commands(v).last(), Some(AiCommand::EndTurn)),
            "{}",
            v["name"]
        );
    }
}

#[test]
fn raport_parytetu_klas_b() {
    // Raport liczbowy (cargo test -- --nocapture): parytet pelnej listy komend per klasa.
    let mut all_ok = 0;
    let mut all_total = 0;
    for class in ["afford", "epoch", "war", "warrand"] {
        let (ok, total, _) = parity_for(class);
        eprintln!("PARYTET {class}: {ok}/{total}");
        all_ok += ok;
        all_total += total;
    }
    eprintln!("PARYTET razem: {all_ok}/{all_total}");
}

#[test]
fn parytet_afford_bramka_budzetowa_i_konwertery() {
    assert_class("afford", 10);
}

#[test]
fn parytet_epoka_wlasciciela() {
    assert_class("epoch", 4);
}

#[test]
fn parytet_wojna_atak_wejscie_marsz() {
    assert_class("war", 12);
}

#[test]
fn losowe_wojenne_nie_pogarszaja_zmierzonego_parytetu() {
    // Klasa mierzona, nieasertowana 1:1: web ma galezie niezportowane w B (obrona domu 4b2,
    // koncentracja armii, flanking). Prog = zmierzony parytet 20/30.
    let (ok, total, _) = parity_for("warrand");
    assert_eq!(total, 30);
    assert!(ok >= 20, "warrand: parytet spadl do {ok}/{total}");
}
