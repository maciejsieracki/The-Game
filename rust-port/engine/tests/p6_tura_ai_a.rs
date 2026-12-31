//! R-CLAUDE-TURA-AI-A-20261221: tura AI w `advance_turn` (planista `ai_turn_core` + wykonawca).
//!
//! Wektory: `p6_tura_ai_a_vectors/vectors.json` = wynik `decideAITurn` z pinu `07d2fbd72` (generator
//! `p6_tura_ai_a_gen.mjs` WYKONUJE kod weba, w pokoju: `canEngageOwner = false`). Testy sprawdzaja ROWNOSC
//! calej listy komend (build/move/foundCityAt/endTurn) dla kazdego scenariusza oraz symulacje N-turowe
//! (decyzja -> wykonanie -> odnowienie ruchu) na terenie z ziaren 11/7/42: komendy, pozycje jednostek,
//! liczba miast i kolejki budowy po kazdej turze musza byc identyczne z webem. Atak, zakup, badania i
//! dyplomacja AI to czesc B (poza zakresem wektorow).

use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_core::decide_ai_turn_core;
use civ_engine::domain::ai_turn_exec::{ai_owner_list, execute_ai_commands, run_ai_phase};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_tura_ai_a_vectors/vectors.json");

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
    decide_ai_turn_core(&state, owner)
}

fn vectors() -> Vec<Value> {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    root["vectors"].as_array().unwrap().clone()
}

fn by_name<'a>(all: &'a [Value], name: &str) -> &'a Value {
    all.iter().find(|v| v["name"] == name).unwrap()
}

#[test]
fn wektory_pinu_sa_kompletne_i_pochodza_z_pinu() {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(root["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let all = vectors();
    assert!(all.len() >= 5);
    for v in &all {
        let web = web_commands(v);
        assert!(
            matches!(web.last(), Some(AiCommand::EndTurn)),
            "{}",
            v["name"]
        );
    }
}

#[test]
fn parytet_komend_z_webem_rownosc_calej_listy_dla_kazdego_scenariusza() {
    let all = vectors();
    assert!(all.len() >= 15, "za malo scenariuszy: {}", all.len());
    let mut failures = Vec::new();
    for v in &all {
        let rust = rust_commands(v);
        let web = web_commands(v);
        if rust != web {
            failures.push(format!(
                "{}:\n  web  = {web:?}\n  rust = {rust:?}",
                v["name"]
            ));
        }
    }
    assert!(
        failures.is_empty(),
        "rozbieznosci z webem {}/{}:\n{}",
        failures.len(),
        all.len(),
        failures.join("\n")
    );
}

#[test]
fn scenariusze_pokrywaja_budowe_ruch_zakladanie_i_koniec_tury() {
    let all = vectors();
    let mut kinds = std::collections::BTreeSet::new();
    for v in &all {
        for cmd in web_commands(v) {
            kinds.insert(match cmd {
                AiCommand::Build { .. } => "build",
                AiCommand::Move { .. } => "move",
                AiCommand::FoundCityAt { .. } => "found",
                AiCommand::EndTurn => "end",
                AiCommand::Attack { .. } => "attack",
                AiCommand::FoundCity { .. } => "foundCity",
            });
        }
    }
    for needed in ["build", "move", "found", "end"] {
        assert!(kinds.contains(needed), "brak komendy {needed}: {kinds:?}");
    }
    // Wlasny zwiadowca-priorytet i budynki z `availableProduction` sa w wektorach weba.
    let built: Vec<String> = all
        .iter()
        .flat_map(web_commands)
        .filter_map(|c| match c {
            AiCommand::Build { building_id, .. } => Some(building_id),
            _ => None,
        })
        .collect();
    for needed in ["Zwiadowca", "Wojownik", "studnia", "spichlerz"] {
        assert!(
            built.iter().any(|b| b == needed),
            "brak {needed}: {built:?}"
        );
    }
}

#[test]
fn symulacje_n_turowe_zgodne_z_webem_ziarna_11_7_42() {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    let sims = root["sims"].as_array().unwrap();
    let seeds: Vec<u64> = sims.iter().map(|s| s["seed"].as_u64().unwrap()).collect();
    assert_eq!(seeds, vec![11, 7, 42]);
    for sim in sims {
        let name = sim["name"].as_str().unwrap();
        let mut state = state_of(sim);
        let ai = sim["ai"].as_u64().unwrap();
        let first_turn = sim["turn"].as_u64().unwrap() as u32;
        let log = sim["log"].as_array().unwrap();
        assert_eq!(log.len(), sim["turns"].as_u64().unwrap() as usize);
        for (t, entry) in log.iter().enumerate() {
            for unit in state.units.iter_mut() {
                unit.movement = unit.movement_max;
            }
            state.turn = first_turn + t as u32;
            let report = run_ai_phase(&mut state);
            let planned = &report.owners[0].planned;
            assert_eq!(report.owners[0].owner, ai);
            assert_eq!(planned, &web_commands(entry), "{name} tura {t}: komendy");
            let mut rust_units: Vec<(u64, i64, i64)> = state
                .units
                .iter()
                .filter(|u| u.owner_id.get() == ai)
                .map(|u| {
                    (
                        u.id.get(),
                        i64::from(u.position.x()),
                        i64::from(u.position.y()),
                    )
                })
                .collect();
            rust_units.sort_unstable();
            let mut web_units: Vec<(u64, i64, i64)> = entry["units"]
                .as_array()
                .unwrap()
                .iter()
                .map(|u| {
                    let u = u.as_array().unwrap();
                    (
                        u[0].as_u64().unwrap(),
                        u[1].as_i64().unwrap(),
                        u[2].as_i64().unwrap(),
                    )
                })
                .collect();
            web_units.sort_unstable();
            assert_eq!(rust_units, web_units, "{name} tura {t}: pozycje jednostek");
            let rust_cities = state
                .cities
                .iter()
                .filter(|c| c.owner_id.get() == ai)
                .count();
            assert_eq!(
                rust_cities,
                entry["cities"].as_u64().unwrap() as usize,
                "{name} tura {t}: liczba miast AI"
            );
            let rust_queues: std::collections::BTreeMap<String, Vec<String>> = state
                .city_prod_by_city
                .iter()
                .filter(|(_, p)| !p.kolejka.is_empty())
                .map(|(id, p)| {
                    (
                        id.get().to_string(),
                        p.kolejka.iter().map(|i| i.id.clone()).collect(),
                    )
                })
                .collect();
            let web_queues: std::collections::BTreeMap<String, Vec<String>> = entry["queues"]
                .as_object()
                .unwrap()
                .iter()
                .filter(|(_, q)| !q.as_array().unwrap().is_empty())
                .map(|(id, q)| {
                    (
                        id.clone(),
                        q.as_array()
                            .unwrap()
                            .iter()
                            .map(|i| i.as_str().unwrap().to_owned())
                            .collect(),
                    )
                })
                .collect();
            assert_eq!(rust_queues, web_queues, "{name} tura {t}: kolejki budowy");
        }
    }
}

#[test]
fn lista_wlascicieli_ai_w_kolejnosci_weba_bez_czlowieka() {
    let all = vectors();
    let mut state = state_of(by_name(&all, "d_trzy_miasta_pop5"));
    // Jednostki najpierw (owner 2), potem miasta; czlowiek (1) pominiety.
    assert_eq!(ai_owner_list(&state), vec![PlayerId::new(2)]);
    state.players.push(player(3, false));
    state.cities.push(PlayableCity {
        id: CityId::new(99),
        owner_id: PlayerId::new(3),
        name: "Obce".to_owned(),
        position: pos(0, 13),
        is_capital: false,
        population: 1,
        culture: 0,
    });
    assert_eq!(
        ai_owner_list(&state),
        vec![PlayerId::new(2), PlayerId::new(3)]
    );
}

#[test]
fn wykonawca_buduje_budynek_w_kolejce_pracy_i_nie_dubluje() {
    let all = vectors();
    let mut state = state_of(by_name(&all, "d_trzy_miasta_pop5"));
    let owner = PlayerId::new(2);
    let commands = vec![
        AiCommand::Build {
            city_id: CityId::new(10),
            building_id: "targowisko".to_owned(),
        },
        AiCommand::EndTurn,
    ];
    let report = execute_ai_commands(&mut state, owner, &commands);
    assert_eq!(report.built, 1);
    let queue = &state.city_prod_by_city[&CityId::new(10)].kolejka;
    assert_eq!(queue.len(), 1);
    assert_eq!(queue[0].id, "targowisko");
    // Drugi raz ta sama pozycja: odrzucona (web `alreadyQueued` -> `continue`).
    let again = execute_ai_commands(&mut state, owner, &commands);
    assert_eq!(again.built, 0);
    assert_eq!(again.rejected, 1);
    // Cudze miasto i jednostka (zakup bez skarbca) nie zmieniaja kolejki.
    let foreign = execute_ai_commands(
        &mut state,
        owner,
        &[
            AiCommand::Build {
                city_id: CityId::new(11),
                building_id: "targowisko".to_owned(),
            },
            AiCommand::Build {
                city_id: CityId::new(12),
                building_id: "Wojownik".to_owned(),
            },
        ],
    );
    assert_eq!(foreign.rejected, 1);
    // R-CLAUDE-TURA-AI-D-A-20261221: the unit is now bought for gold; without a treasury the purchase is
    // declined (state untouched) instead of being deferred.
    assert_eq!(foreign.deferred, 0);
    assert_eq!(foreign.purchase_declined, 1);
    assert!(!state.city_prod_by_city.contains_key(&CityId::new(11)));
    assert!(!state.city_prod_by_city.contains_key(&CityId::new(12)));
}

#[test]
fn wykonawca_przechodzi_trase_do_wyczerpania_ruchu_i_odrzuca_zle_ruchy() {
    let all = vectors();
    let mut state = state_of(by_name(&all, "f_wojownik_z_dala_od_domu"));
    let owner = PlayerId::new(2);
    // Cel 4 heksy dalej: web wykonuje trase do wyczerpania budzetu (2 pkt = 2 heksy rownin) w jednej komendzie.
    let report = execute_ai_commands(
        &mut state,
        owner,
        &[AiCommand::Move {
            unit_id: 1,
            to_q: 5,
            to_r: 5,
        }],
    );
    assert_eq!(report.moved, 1);
    let unit = state.units.iter().find(|u| u.id.get() == 1).unwrap();
    assert_eq!(unit.position, pos(8, 8), "2 heksy po trasie do (5,5)");
    assert_eq!(
        unit.movement.get(),
        0.0,
        "web: ruch = 0 po wykonanym marszu"
    );
    // Cudza jednostka, jednostka bez ruchu i heks poza mapa: odrzucone, stan bez zmian.
    let before = state.clone();
    let bad = execute_ai_commands(
        &mut state,
        owner,
        &[
            AiCommand::Move {
                unit_id: 777,
                to_q: 1,
                to_r: 1,
            },
            AiCommand::Move {
                unit_id: 1,
                to_q: 99,
                to_r: 99,
            },
        ],
    );
    assert_eq!(bad.rejected, 2);
    assert_eq!(state, before);
}

#[test]
fn zalozenie_miasta_wymaga_pracy_i_miasta_zrodla_z_ludnoscia_3() {
    let all = vectors();
    let owner = PlayerId::new(2);
    let found = [AiCommand::FoundCityAt { q: 12, r: 6 }];
    // pop 1 + brak Pracy: odrzucone (stan portu nie symuluje wzrostu: znana luka calego portu).
    let mut poor = state_of(by_name(&all, "a_jedno_miasto_wojownik_w_miescie"));
    let report = execute_ai_commands(&mut poor, owner, &found);
    assert_eq!((report.founded, report.rejected), (0, 1));
    // pop 5 + 20 Pracy: miasto powstaje, zrodlo traci 1 ludnosci, pula Pracy spada o koszt (20).
    let mut rich = state_of(by_name(&all, "d_trzy_miasta_pop5"));
    rich.economy.praca_pool_by_owner.insert(owner.get(), 50.0);
    let city_count = rich.cities.len();
    let report = execute_ai_commands(&mut rich, owner, &found);
    assert_eq!(report.founded, 1);
    assert_eq!(rich.cities.len(), city_count + 1);
    assert_eq!(rich.economy.praca_pool_by_owner[&owner.get()], 30.0);
    let pops: Vec<u32> = rich
        .cities
        .iter()
        .filter(|c| c.owner_id == owner)
        .map(|c| c.population)
        .collect();
    assert_eq!(pops.iter().filter(|p| **p == 4).count(), 1, "{pops:?}");
    assert!(rich.player_ever_owned_city.contains(&owner));
    // Za blisko innego miasta: odrzucone mimo spelnionej afordancji.
    let report = execute_ai_commands(&mut rich, owner, &[AiCommand::FoundCityAt { q: 12, r: 6 }]);
    assert_eq!(report.rejected, 1);
}

#[test]
fn planista_zaklada_pierwsze_miasto_tylko_gdy_stac_wlasciciela() {
    // Web `planCityFounding`: skarbiec - rezerwa 10 Pracy musi pokryc koszt (pierwsze miasto: 0).
    let all = vectors();
    let owner = PlayerId::new(2);
    let found = |cmds: &[AiCommand]| -> Vec<AiCommand> {
        cmds.iter()
            .filter(|c| matches!(c, AiCommand::FoundCityAt { .. }))
            .cloned()
            .collect()
    };
    let rich = state_of(by_name(&all, "k_pierwsze_miasto_bez_miast"));
    let cmds = decide_ai_turn_core(&rich, owner);
    assert_eq!(found(&cmds).len(), 1, "{cmds:?}");
    let mut poor = rich.clone();
    poor.economy.praca_pool_by_owner.insert(owner.get(), 9.0);
    assert!(found(&decide_ai_turn_core(&poor, owner)).is_empty());
    // Posiadajac miasta z ludnoscia 5 i 50 Pracy planista nie znajduje heksu o wyniku >= 3 (jak web).
    let mut state = state_of(by_name(&all, "d_trzy_miasta_pop5"));
    state.economy.praca_pool_by_owner.insert(owner.get(), 50.0);
    let cmds = decide_ai_turn_core(&state, owner);
    assert!(found(&cmds).is_empty(), "{cmds:?}");
    assert!(matches!(cmds.last(), Some(AiCommand::EndTurn)));
}

#[test]
fn faza_ai_jest_deterministyczna_dwa_przebiegi_daja_ten_sam_stan() {
    let all = vectors();
    let run = || {
        let mut state = state_of(by_name(&all, "b_ze_zwiadowca"));
        let first = run_ai_phase(&mut state);
        let second = run_ai_phase(&mut state);
        (state, first, second)
    };
    assert_eq!(run(), run());
}

fn fresh_game(name: &str) -> PlayableGame {
    let all = vectors();
    PlayableGame::from_state(state_of(by_name(&all, name)))
}

#[test]
fn advance_turn_wykonuje_ture_ai_i_zwraca_ok() {
    let mut game = fresh_game("b_ze_zwiadowca");
    let units_before: Vec<_> = game
        .state()
        .units
        .iter()
        .map(|u| (u.id, u.position))
        .collect();
    game.advance_turn().expect("advance_turn z AI nadal Ok");
    let report = game.last_ai_phase();
    assert_eq!(report.owners.len(), 1);
    assert_eq!(report.owners[0].owner, 2);
    assert!(matches!(
        report.owners[0].planned.last(),
        Some(AiCommand::EndTurn)
    ));
    // Czlowiek (wlasciciel 1) nie dostaje komend AI: jego miasto bez zmian, brak kolejki Pracy.
    assert!(game
        .state()
        .city_prod_by_city
        .keys()
        .all(|id| id.get() == 10));
    assert!(game.state().cities.iter().any(|c| c.owner_id.get() == 1));
    assert_eq!(game.state().turn, 4);
    // Ruch odnowiony na koniec tury (jak dotad), a AI faktycznie ruszyl zwiadowce.
    let moved = game.state().units.iter().any(|u| {
        units_before
            .iter()
            .any(|(id, p)| *id == u.id && *p != u.position)
    });
    assert!(moved, "zwiadowca AI powinien ruszyc");
    assert!(game
        .state()
        .units
        .iter()
        .all(|u| u.movement == u.movement_max));
}

#[test]
fn zapis_wczytanie_zapis_bajt_w_bajt_po_turach_ai() {
    let mut game = fresh_game("e_bez_wroga_ze_zwiadowca");
    for _ in 0..3 {
        game.advance_turn().unwrap();
    }
    let first = game.save_json().expect("zapis po turach AI");
    let (loaded, _) = PlayableGame::load_json(&first).expect("wczytanie");
    let second = loaded.save_json().expect("ponowny zapis");
    assert_eq!(first, second);
}

#[test]
fn faza_ai_bez_graczy_ai_nic_nie_zmienia() {
    // Stan sprzed SESJA-AI-C (AI poza `players`): faza AI jest pusta, stan jak dotad.
    let all = vectors();
    let mut state = state_of(by_name(&all, "c_sasiedni_wrog_tylko_budowa"));
    state.players.retain(|p| p.is_human);
    let before = state.clone();
    let report = run_ai_phase(&mut state);
    assert!(report.owners.is_empty());
    assert_eq!(state, before);
}
