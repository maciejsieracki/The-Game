//! R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223: zaznaczenie jednostki po szturmie na miasto (`selectedId` w webie
//! @ `07d2fbd72`) dla wyników: zdobycie, wygrana bez wylomu, zwycięstwo obrońcy, remis. Scenariusze i stan
//! z wektorów zdobycia miasta (pin `07d2fbd72`); wynik zastosowywany przez `siege_battle_apply::apply_finished_outcome`.
//! Porzucenie szturmu nie zmienia stanu (`finish` zwraca `AbortRequested` przed zastosowaniem), bez testu tutaj.

use std::collections::BTreeSet;

use civ_engine::domain::battle_setup_units::Side;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableCity, PlayableFort, PlayableFortKind, PlayableGame, PlayableMap, PlayablePlacedWonder,
    PlayablePlayer, PlayableReplaceUnit, PlayableSiegeMachineKind, PlayableState, PlayableTerrain,
    PlayableTile, PlayableUnit, PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::siege_battle_adapter::RosterUnit;
use civ_engine::domain::siege_battle_apply::{apply_finished_outcome, ApplyRosters};
use civ_engine::domain::siege_battle_session::{OutcomeUnit, SessionOutcome};
use civ_engine::domain::siege_tactics_loop::LoopWinner;
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_zdobycie_miasta_a_vectors/vectors.json");
const HUMAN: u64 = 1;
const ENEMY: u64 = 101;

fn vectors() -> Value {
    serde_json::from_str(VECTORS).expect("wektory")
}

fn f(v: &Value) -> f64 {
    v.as_f64().expect("liczba")
}

fn u(v: &Value) -> u64 {
    v.as_u64().expect("u64")
}

fn p16(v: &Value) -> u16 {
    u16::try_from(u(v)).expect("u16")
}

fn machine(s: &str) -> PlayableSiegeMachineKind {
    match s {
        "taran" => PlayableSiegeMachineKind::Taran,
        "wieza" => PlayableSiegeMachineKind::Wieza,
        other => panic!("machina {other}"),
    }
}

fn roster(list: &Value) -> Vec<RosterUnit> {
    list.as_array()
        .expect("roster")
        .iter()
        .map(|r| {
            RosterUnit::new(
                r["id"].as_str().expect("id"),
                r["ownerId"].as_i64().expect("owner"),
                r["typeId"].as_str().expect("type"),
                r["category"].as_str().expect("category"),
                r["q"].as_i64().expect("q"),
                r["r"].as_i64().expect("r"),
            )
        })
        .collect()
}

fn city(id: u64, owner: u64, q: u16, r: u16, pop: u32, capital: bool) -> PlayableCity {
    PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("M{id}"),
        position: PositionDto::new(q, r),
        is_capital: capital,
        population: pop,
        culture: 0,
    }
}

/// Stan gry z wejścia wektora (te same pola co klej generatora).
fn state_for(inp: &Value) -> PlayableState {
    let mut st = PlayableGame::new(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    let (w, h) = (p16(&inp["w"]), p16(&inp["h"]));
    let mut tiles = Vec::new();
    for y in 0..h {
        for x in 0..w {
            tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain: PlayableTerrain::Plains,
                passable: true,
            });
        }
    }
    st.map = PlayableMap {
        width: w,
        height: h,
        tiles,
        improvements: Vec::new(),
        features: Default::default(),
    };
    st.turn = u32::try_from(u(&inp["turn"])).unwrap();
    st.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "wrog".into(),
        civilization: "rzymianie".into(),
        is_human: false,
    });
    let status = if inp["peace"].as_bool().unwrap() {
        RelationStatus::Peace
    } else {
        RelationStatus::War
    };
    st.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(50.0, 50.0, status),
    );
    let capitals: BTreeSet<u64> = inp["capitals"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| u(&c[1]))
        .collect();
    let c = &inp["city"];
    let cid = CityId::new(u(&c["id"]));
    st.cities = vec![city(
        u(&c["id"]),
        u(&c["ownerId"]),
        p16(&c["q"]),
        p16(&c["r"]),
        u32::try_from(u(&c["pop"])).unwrap(),
        capitals.contains(&u(&c["id"])),
    )];
    for x in inp["cities"].as_array().unwrap() {
        st.cities.push(city(
            u(&x["id"]),
            u(&x["ownerId"]),
            p16(&x["q"]),
            p16(&x["r"]),
            u32::try_from(u(&x["pop"])).unwrap(),
            capitals.contains(&u(&x["id"])),
        ));
    }
    if let Some(from) = inp["capturedFrom"].as_u64() {
        st.captured_from_owner_by_city
            .insert(cid, PlayerId::new(from));
    }
    st.oblegane.clear();
    st.oblegane.insert(cid);
    st.siege_machines_ready.clear();
    let ms: Vec<PlayableSiegeMachineKind> = inp["machines"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| machine(m.as_str().unwrap()))
        .collect();
    if !ms.is_empty() {
        st.siege_machines_ready.insert(cid, ms);
    }
    st.economy.treasury = 0.0;
    for t in inp["treasury"].as_array().unwrap() {
        let (o, v) = (u(&t[0]), f(&t[1]));
        if o == HUMAN {
            st.economy.treasury = v;
        } else {
            st.economy.ai_treasury_by_owner.insert(o, v);
        }
    }
    for t in inp["praca"].as_array().unwrap() {
        st.economy.praca_pool_by_owner.insert(u(&t[0]), f(&t[1]));
    }
    for t in inp["techs"].as_array().unwrap() {
        st.stores.researched_techs_by_owner.insert(
            u(&t[0]),
            t[1].as_array()
                .unwrap()
                .iter()
                .map(|s| s.as_str().unwrap().to_owned())
                .collect(),
        );
    }
    st.placed_world_wonders = inp["wonders"]
        .as_array()
        .unwrap()
        .iter()
        .map(|w| PlayablePlacedWonder {
            wonder_id: w["wonderId"].as_str().unwrap().to_owned(),
            q: i32::try_from(w["q"].as_i64().unwrap()).unwrap(),
            r: i32::try_from(w["r"].as_i64().unwrap()).unwrap(),
            owner_id: PlayerId::new(u(&w["ownerId"])),
        })
        .collect();
    st.forts = inp["forts"]
        .as_array()
        .unwrap()
        .iter()
        .map(|x| PlayableFort {
            q: i32::try_from(x["q"].as_i64().unwrap()).unwrap(),
            r: i32::try_from(x["r"].as_i64().unwrap()).unwrap(),
            owner_id: PlayerId::new(u(&x["ownerId"])),
            kind: PlayableFortKind::Fort,
            contested_useless: None,
            built_at_turn: x["builtAtTurn"].as_i64(),
            seq: x["seq"].as_i64(),
        })
        .collect();
    st.war.opaque.remove("diplomacyPairMeta");
    if !inp["pairMeta"].is_null() {
        st.war.opaque.insert(
            "diplomacyPairMeta".into(),
            serde_json::json!([["1-101", inp["pairMeta"].clone()]]),
        );
    }
    st.units.clear();
    st.economy.units.clear();
    for x in inp["units"].as_array().unwrap() {
        let id = u(&x["id"]);
        st.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(u(&x["ownerId"])),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(p16(&x["q"]), p16(&x["r"])),
            movement: f(&x["ruchLeft"]).into(),
            movement_max: f(&x["ruch"]).into(),
            selected: false,
        });
        st.economy.units.insert(
            id,
            PlayableReplaceUnit {
                type_id: Some(x["typeId"].as_str().unwrap().to_owned()),
                hp: Some(f(&x["hp"])),
                ..PlayableReplaceUnit::default()
            },
        );
    }
    st
}

fn outcome(inp: &Value) -> SessionOutcome {
    let winner = match inp["winner"].as_str().unwrap() {
        "atakujacy" => LoopWinner::Attacker,
        "obronca" => LoopWinner::Defender,
        _ => LoopWinner::Draw,
    };
    let mut units = Vec::new();
    for (key, side) in [("atk", Side::Atk), ("def", Side::Def)] {
        for x in inp["scene"][key].as_array().unwrap() {
            units.push(OutcomeUnit {
                roster_id: x["id"].as_str().unwrap().to_owned(),
                side,
                hp: f(&x["hp"]),
                max_hp: 0.0,
                dead: x["dead"].as_bool().unwrap(),
                routed: x["routed"].as_bool().unwrap(),
                removed: false,
            });
        }
    }
    SessionOutcome {
        winner,
        round_no: 0,
        units,
        consumed_machines: Vec::new(),
        wall_ever_breached: inp["breached"].as_bool().unwrap(),
        unported: Vec::new(),
        rolls_drawn: 0,
    }
}

fn scene_ids(inp: &Value) -> [Vec<String>; 2] {
    let ids = |k: &str| {
        inp["scene"][k]
            .as_array()
            .unwrap()
            .iter()
            .map(|x| x["id"].as_str().unwrap().to_owned())
            .collect::<Vec<_>>()
    };
    [ids("atk"), ids("def")]
}

/// Zaznaczenie przed wynikiem (`selectedId`, lustro flag `PlayableUnit::selected`).
fn select(st: &mut PlayableState, id: Option<u64>) {
    st.selected_unit_id = id;
    for x in &mut st.units {
        x.selected = Some(x.id.get()) == id;
    }
}

/// Wejście wektora szturmu z ewentualnym innym zwycięzcą i zaznaczeniem; wynik przez `apply_finished_outcome`
/// (ta sama sekwencja co `siege_battle_apply::finish` po zamknięciu sesji).
fn finish_storm(sc_name: &str, winner: Option<&str>, sel: Option<u64>) -> PlayableState {
    let sc = vectors()["scenarios"]
        .as_array()
        .expect("scenariusze")
        .iter()
        .find(|s| s["name"] == sc_name)
        .expect("scenariusz")
        .clone();
    let mut inp = sc["input"].clone();
    if let Some(w) = winner {
        inp["winner"] = Value::from(w);
    }
    let mut st = state_for(&inp);
    select(&mut st, sel);
    let atk = roster(&inp["atkRoster"]);
    let def = roster(&inp["defRoster"]);
    let rosters = ApplyRosters {
        city_id: u(&inp["city"]["id"]),
        anchor_unit_id: atk[0].id.parse().unwrap(),
        atk_roster: &atk,
        def_roster: &def,
    };
    apply_finished_outcome(&mut st, &rosters, &outcome(&inp), &scene_ids(&inp))
        .expect("zastosowanie");
    st
}

fn assert_cleared(st: &PlayableState, what: &str) {
    assert_eq!(st.selected_unit_id, None, "{what}: selected_unit_id");
    assert!(
        st.units.iter().all(|x| !x.selected),
        "{what}: flaga selected jednostki zostala ustawiona"
    );
}

/// Wynik 1 (web: zdobycie): atakujący człowiek zdobywa miasto → po zamknięciu podsumowania `clearBattleUiState`.
#[test]
fn zdobycie_przez_gracza_odznacza_jednostke() {
    let st = finish_storm("zwykle_miasto", None, Some(7001));
    let city = st
        .cities
        .iter()
        .find(|c| c.id == CityId::new(900))
        .expect("miasto");
    assert_eq!(
        city.owner_id,
        PlayerId::new(HUMAN),
        "zdobycie musi zajsc w tym scenariuszu"
    );
    assert_cleared(&st, "zdobycie");
}

/// Wynik 2 (web: wygrana bez wylomu): mur stoi, miasto nie zmienia właściciela.
#[test]
fn wygrana_bez_wylomu_przez_gracza_odznacza_jednostke() {
    let st = finish_storm("bez_wylomu_brak_zdobycia", None, Some(7001));
    assert_cleared(&st, "wygrana bez wylomu");
}

/// Wynik 3 (web: obrońca wygrywa): `if (mapWinner === 'obronca') selectedId = null` (`main.ts:34713`).
#[test]
fn zwyciestwo_obroncy_odznacza_jednostke() {
    let st = finish_storm("obronca_wygrywa", None, Some(7001));
    assert_cleared(&st, "zwyciestwo obroncy");
}

/// Wynik 4 (web: remis): `endMapSiege` nie rusza zaznaczenia, a podsumowanie gracza zamyka je jak każdy inny wynik.
#[test]
fn remis_przez_gracza_odznacza_jednostke() {
    let st = finish_storm("zwykle_miasto", Some("remis"), Some(7001));
    assert_cleared(&st, "remis");
}

/// K3: zaznaczona jednostka spoza sceny szturmu (7005 jest w rosterze, nie w scenie) też jest odznaczana,
/// bo `clearBattleUiState` nie sprawdza udziału w bitwie.
#[test]
fn jednostka_spoza_sceny_tez_odznaczona() {
    let st = finish_storm("zwykle_miasto", None, Some(7005));
    assert_cleared(&st, "jednostka spoza sceny");
}
