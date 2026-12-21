//! R-CLAUDE-TURA-AI-A-20261221: tura AI w `advance_turn` (adapter + wykonawca podstawowych komend).
//!
//! Wektory: `p6_tura_ai_a_vectors/vectors.json` = wynik `decideAITurn` z pinu `07d2fbd72` (generator
//! `p6_tura_ai_a_gen.mjs` WYKONUJE kod weba). Test porownuje komendy planisty portu z komendami weba
//! scenariusz po scenariuszu. Rozbieznosci sa JAWNE (tabela `PARITY`): planista portu to uproszczony
//! planista v0.1, nie `decideAITurnCore`; scenariusze oznaczone `false` maja przypiete (regresja) wlasne
//! komendy portu i opis przyczyny, a ich wynik nie jest podawany jako parytet.

use civ_engine::domain::ai_turn::{plan_ai_turn, AiCommand};
use civ_engine::domain::ai_turn_exec::{
    ai_owner_list, build_ai_turn_input, execute_ai_commands, run_ai_phase,
};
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

/// Stan sesji ze scenariusza wektora (rownina `size` x `size`, gracz 1 = czlowiek, reszta AI).
fn state_of(sc: &Value) -> PlayableState {
    let size = sc["size"].as_u64().unwrap() as u16;
    let mut state = PlayableState::empty();
    state.map.width = size;
    state.map.height = size;
    for y in 0..size {
        for x in 0..size {
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain: PlayableTerrain::Plains,
                passable: true,
            });
        }
    }
    state.turn = sc["turn"].as_u64().unwrap() as u32;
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
            is_capital: false,
            population: c[4].as_u64().unwrap() as u32,
            culture: 0,
        });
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
    plan_ai_turn(&build_ai_turn_input(&state, owner)).into_commands()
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
fn parytet_komend_z_webem_tam_gdzie_zadeklarowany() {
    // Scenariusz `c`: sasiedni wrog -> atak jest pierwsza decyzja wojskowa w obu planistach; budowa
    // (web: `Zwiadowca` z pierwszenstwem skauta, port: wlasny scoring) rozni sie, wiec porownujemy
    // komendy ruchu/ataku (czesc deterministyczna wspolna), a rozbieznosc budowy jest pinowana nizej.
    let all = vectors();
    let c = by_name(&all, "c_sasiedni_wrog");
    let pick = |cmds: Vec<AiCommand>| -> Vec<AiCommand> {
        cmds.into_iter()
            .filter(|cmd| matches!(cmd, AiCommand::Attack { .. } | AiCommand::EndTurn))
            .collect()
    };
    assert_eq!(pick(rust_commands(c)), pick(web_commands(c)));
}

/// Komendy planisty portu przypiete na wektorach (regresja) i ich zgodnosc z webem. `true` = identyczne z
/// webem co do calej listy. Pomiar R-CLAUDE-TURA-AI-A-20261221: 0/7 pelnych zgodnosci; zgodne cząstkowo:
/// `Attack` w scenariuszu `c`. Przyczyny: (1) web w fazie wczesnej buduje `Zwiadowca` (priorytet skauta
/// 320+, `computeEarlyScoutProductionScore` ai.ts:1316), planista portu go nie modeluje; (2) web wybiera
/// budynki z `availableProduction` (tech/surowce), katalog portu to uproszczenie; (3) `Move` weba niesie
/// cel i jest wykonywany do wyczerpania ruchu, port zwraca pierwszy krok; (4) web trzyma jednostki w
/// miescie w fazie lokalnej ekspansji (`isLocalExpansionPhase`), port rozsyla je do wiosek/domu.
const PINNED: &[(&str, bool, &str)] = &[
    ("a_jedno_miasto_wojownik_w_miescie", false, "[Build { city_id: CityId(10), building_id: \"Łucznik\" }, Move { unit_id: 1, to_q: 5, to_r: 6 }, EndTurn]"),
    ("b_ze_zwiadowca", false, "[Build { city_id: CityId(10), building_id: \"Łucznik\" }, Move { unit_id: 1, to_q: 5, to_r: 6 }, EndTurn]"),
    ("c_sasiedni_wrog", false, "[Build { city_id: CityId(10), building_id: \"Wojownik\" }, Attack { unit_id: 1, target_unit_id: 2 }, EndTurn]"),
    ("d_trzy_miasta_pop5", false, "[Build { city_id: CityId(10), building_id: \"Wojownik\" }, Build { city_id: CityId(12), building_id: \"Wojownik\" }, Build { city_id: CityId(13), building_id: \"Wojownik\" }, Move { unit_id: 1, to_q: 5, to_r: 6 }, EndTurn]"),
    ("e_bez_wroga_ze_zwiadowca", false, "[Build { city_id: CityId(10), building_id: \"Łucznik\" }, EndTurn]"),
    ("f_wojownik_z_dala_od_domu", false, "[Build { city_id: CityId(10), building_id: \"Wojownik\" }, Move { unit_id: 1, to_q: 9, to_r: 10 }, EndTurn]"),
    ("g_miasto_pop3_tura30", false, "[Build { city_id: CityId(10), building_id: \"Łucznik\" }, EndTurn]"),
];

#[test]
fn komendy_planisty_portu_przypiete_a_parytet_z_webem_zmierzony() {
    let all = vectors();
    assert_eq!(all.len(), PINNED.len());
    for (name, parity, pinned) in PINNED {
        let v = by_name(&all, name);
        let rust = rust_commands(v);
        assert_eq!(
            &format!("{rust:?}"),
            pinned,
            "{name}: zmiana planisty portu"
        );
        assert_eq!(rust == web_commands(v), *parity, "{name}: parytet z webem");
    }
    let full = PINNED.iter().filter(|(_, parity, _)| *parity).count();
    assert_eq!(full, 0, "pelny parytet listy komend: 0/{}", PINNED.len());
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
    // Cudze miasto i jednostka (zakup - czesc B) nie zmieniaja kolejki.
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
    assert_eq!(foreign.deferred, 1);
    assert!(!state.city_prod_by_city.contains_key(&CityId::new(11)));
    assert!(!state.city_prod_by_city.contains_key(&CityId::new(12)));
}

#[test]
fn wykonawca_rusza_jednostke_o_krok_z_kosztem_ruchu_i_odrzuca_zle_ruchy() {
    let all = vectors();
    let mut state = state_of(by_name(&all, "f_wojownik_z_dala_od_domu"));
    let owner = PlayerId::new(2);
    let report = execute_ai_commands(
        &mut state,
        owner,
        &[AiCommand::Move {
            unit_id: 1,
            to_q: 8,
            to_r: 9,
        }],
    );
    assert_eq!(report.moved, 1);
    let unit = state.units.iter().find(|u| u.id.get() == 1).unwrap();
    assert_eq!(unit.position, pos(8, 9));
    assert_eq!(unit.movement.get(), 1.0, "rownina kosztuje 1 z 2 pkt ruchu");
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
fn planista_zaklada_miasto_tylko_gdy_stac_wlasciciela() {
    let all = vectors();
    let owner = PlayerId::new(2);
    let mut state = state_of(by_name(&all, "d_trzy_miasta_pop5"));
    let cmds = plan_ai_turn(&build_ai_turn_input(&state, owner)).into_commands();
    assert!(!cmds
        .iter()
        .any(|c| matches!(c, AiCommand::FoundCityAt { .. })));
    state.economy.praca_pool_by_owner.insert(owner.get(), 20.0);
    let cmds = plan_ai_turn(&build_ai_turn_input(&state, owner)).into_commands();
    let found: Vec<&AiCommand> = cmds
        .iter()
        .filter(|c| matches!(c, AiCommand::FoundCityAt { .. }))
        .collect();
    assert_eq!(found.len(), 1, "max 1 zalozenie na ture (web krok 1b)");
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
    let mut state = state_of(by_name(&all, "c_sasiedni_wrog"));
    state.players.retain(|p| p.is_human);
    let before = state.clone();
    let report = run_ai_phase(&mut state);
    assert!(report.owners.is_empty());
    assert_eq!(state, before);
}
