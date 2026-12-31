//! R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223: zaznaczenie jednostki po szturmie na miasto (`selectedId` w webie
//! @ `07d2fbd72`) dla wyników: zdobycie, wygrana bez wylomu, zwycięstwo obrońcy, remis, porzucenie.
//!
//! Każdy wynik idzie przez komendy bitwy oblężniczej gry: `start_siege_storm` → `skip_siege_battle` →
//! `finish_siege_battle` (porzucenie: `request_abort` przed `finish_siege_battle`). Zaznaczenie wchodzi przez
//! `select_unit` (komenda wyboru), nie przez wpis do stanu. Te testy używają wyłącznie publicznego API gry, więc
//! kompilują się na bazie i pokazują różnicę względem niej.
//!
//! Scenariusze (ziarno, machina, obrońca) wybrane eksploracją silnika na pinie gry; atakujący to stała załoga
//! (cztery wojowników, łucznik, osadnik), palisada w mieście, kotwica `ANCHOR` = pierwszy wojownik.

#![allow(dead_code)]

use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    PlayableCity, PlayableGame, PlayablePlannedMarch, PlayablePlayer, PlayableReplaceUnit,
    PlayableSiegeMachineKind, PlayableState, PlayableTerrain, PlayableUnit, PlayableUnitKind,
    StartGameParams,
};
use civ_engine::domain::siege_battle_apply::{
    SiegeBattleError, SiegeBattlePayload, SiegeBattleResultDto,
};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_view_model::battle::BattleWinner;

const HUMAN: u64 = 1;
const ENEMY: u64 = 101;
const CITY: u64 = 900;
const CITY_POS: (u16, u16) = (4, 3);
const ANCHOR: u64 = 7001;
/// Jednostka gracza poza sceną szturmu (daleko od miasta, nie w rosterze bitwy).
const FAR_UNIT: u64 = 7900;
const WOJ: &str = "Wojownik";
const LUC: &str = "Łucznik";
const OSA: &str = "Osadnik";

/// Ziarno, przy którym atakujący (załoga z taranem) zdobywa miasto (wynik `Atakujacy`, wyłom, hak zdobycia).
const SEED_ZDOBYCIE: u32 = 1;
/// Ziarno, przy którym mur stoi, a atakujący wygrywa (wieża oblężnicza: `capture_blocked`).
const SEED_BEZ_WYLOMU: u32 = 1;
/// Ziarno, przy którym obrońca wygrywa (taran).
const SEED_OBRONCA: u32 = 4;
/// Ziarno, przy którym bitwa kończy się remisem (bez machiny).
const SEED_REMIS: u32 = 1;

#[derive(Clone, Copy)]
enum Machina {
    Brak,
    Taran,
    Wieza,
}

fn add_unit(st: &mut PlayableState, id: u64, owner: u64, pos: (u16, u16), ty: &str) {
    st.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(pos.0, pos.1),
        movement: 1u8.into(),
        movement_max: 1u8.into(),
        selected: false,
    });
    st.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(ty.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
}

/// Jedna mapa startowa na wątek testu (`PlayableGame::new` jest kosztowne w debug).
fn base_state() -> PlayableState {
    thread_local! {
        static BASE: PlayableState = PlayableGame::new(StartGameParams::default())
            .expect("start")
            .state()
            .clone();
    }
    BASE.with(PlayableState::clone)
}

/// Gracz (1) oblega palisadowane miasto wroga (101) na `CITY_POS`; atakujący stoją przy murze.
fn scenario(seed: u32, machina: Machina, obrona: &[&str]) -> PlayableState {
    let mut st = base_state();
    st.params.seed = seed;
    for t in &mut st.map.tiles {
        t.terrain = PlayableTerrain::Plains;
        t.forest = false;
        t.passable = true;
    }
    st.units.clear();
    st.economy.units.clear();
    st.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "wrog".into(),
        civilization: "rzymianie".into(),
        is_human: false,
    });
    st.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    st.cities.push(PlayableCity {
        id: CityId::new(CITY),
        owner_id: PlayerId::new(ENEMY),
        name: "Twierdza".into(),
        position: PositionDto::new(CITY_POS.0, CITY_POS.1),
        is_capital: false,
        population: 3,
        culture: 0,
    });
    st.stores
        .buildings_by_city
        .insert(CITY, ["palisada"].iter().map(|b| (*b).to_owned()).collect());
    st.oblegane.insert(CityId::new(CITY));
    match machina {
        Machina::Brak => {}
        Machina::Taran => {
            st.siege_machines_ready
                .insert(CityId::new(CITY), vec![PlayableSiegeMachineKind::Taran]);
        }
        Machina::Wieza => {
            st.siege_machines_ready
                .insert(CityId::new(CITY), vec![PlayableSiegeMachineKind::Wieza]);
        }
    }
    let atak = [WOJ, WOJ, WOJ, WOJ, LUC, OSA];
    for (i, ty) in atak.iter().enumerate() {
        add_unit(
            &mut st,
            ANCHOR + i as u64,
            HUMAN,
            (CITY_POS.0 + 1, CITY_POS.1),
            ty,
        );
    }
    for (i, ty) in obrona.iter().enumerate() {
        add_unit(&mut st, 8001 + i as u64, ENEMY, CITY_POS, ty);
    }
    st
}

/// Szturm przez komendy: start, pomiń do końca, zastosuj wynik.
fn play_storm(g: &mut PlayableGame) -> SiegeBattlePayload {
    g.start_siege_storm(CITY, ANCHOR).expect("start szturmu");
    g.skip_siege_battle().expect("pomin do wyniku");
    g.finish_siege_battle().expect("zastosowanie wyniku")
}

fn wynik(p: &SiegeBattlePayload) -> &SiegeBattleResultDto {
    p.result.as_ref().expect("wynik bitwy")
}

fn owner_of_city(st: &PlayableState) -> u64 {
    st.cities
        .iter()
        .find(|c| c.id == CityId::new(CITY))
        .expect("miasto")
        .owner_id
        .get()
}

/// Stan przed wynikiem: zaznaczony jest dokładnie `ANCHOR` (warunek wstępny każdego testu zaznaczenia).
fn assert_selected_anchor(st: &PlayableState) {
    assert_eq!(
        st.selected_unit_id,
        Some(ANCHOR),
        "warunek wstępny: zaznaczony ANCHOR"
    );
    assert!(
        st.units.iter().any(|u| u.id.get() == ANCHOR && u.selected),
        "warunek wstępny: flaga selected kotwicy"
    );
}

fn assert_cleared(st: &PlayableState, what: &str) {
    assert_eq!(st.selected_unit_id, None, "{what}: selected_unit_id");
    assert!(
        st.units.iter().all(|x| !x.selected),
        "{what}: flaga selected jednostki zostala ustawiona"
    );
}

/// Wynik 1 (web: zdobycie): atakujący człowiek zdobywa miasto; podsumowanie → `clearBattleUiState`.
#[test]
fn zdobycie_przez_gracza_odznacza_jednostke() {
    let mut g = PlayableGame::from_state(scenario(SEED_ZDOBYCIE, Machina::Taran, &[WOJ]));
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    assert_selected_anchor(g.state());
    let p = play_storm(&mut g);
    let r = wynik(&p);
    assert_eq!(r.winner, BattleWinner::Atakujacy);
    assert!(
        r.wall_breached && r.capture_requested.is_some(),
        "zdobycie: wyłom i hak"
    );
    assert_eq!(owner_of_city(g.state()), HUMAN, "zdobycie musi zajść");
    assert_cleared(g.state(), "zdobycie");
}

/// Wynik 2 (web: wygrana bez wylomu): mur stoi, atakujący wygrywa, miasto nie zmienia właściciela.
#[test]
fn wygrana_bez_wylomu_przez_gracza_odznacza_jednostke() {
    let mut g = PlayableGame::from_state(scenario(SEED_BEZ_WYLOMU, Machina::Wieza, &[WOJ]));
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    assert_selected_anchor(g.state());
    let p = play_storm(&mut g);
    let r = wynik(&p);
    assert_eq!(r.winner, BattleWinner::Atakujacy);
    assert!(r.capture_blocked && !r.wall_breached, "wygrana bez wylomu");
    assert_eq!(
        owner_of_city(g.state()),
        ENEMY,
        "miasto nie zmienia właściciela"
    );
    assert_cleared(g.state(), "wygrana bez wylomu");
}

/// Wynik 3 (web: obrońca wygrywa): `if (mapWinner === 'obronca') selectedId = null` (`main.ts:34713`).
#[test]
fn zwyciestwo_obroncy_odznacza_jednostke() {
    let mut g = PlayableGame::from_state(scenario(SEED_OBRONCA, Machina::Taran, &[WOJ]));
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    assert_selected_anchor(g.state());
    let p = play_storm(&mut g);
    assert_eq!(wynik(&p).winner, BattleWinner::Obronca);
    assert_cleared(g.state(), "zwycięstwo obrońcy");
}

/// Wynik 4 (web: remis): `endMapSiege` nie rusza zaznaczenia; podsumowanie gracza zamyka je jak każdy wynik.
#[test]
fn remis_przez_gracza_odznacza_jednostke() {
    let mut g = PlayableGame::from_state(scenario(SEED_REMIS, Machina::Brak, &[WOJ]));
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    assert_selected_anchor(g.state());
    let p = play_storm(&mut g);
    let r = wynik(&p);
    assert_eq!(r.winner, BattleWinner::Remis);
    assert!(r.siege_ended, "remis kończy oblężenie");
    assert_cleared(g.state(), "remis");
}

/// Wynik 5 (web: porzucenie): `onCancel` sceny nie zapisuje `selectedId`; stan i zaznaczenie zostają.
#[test]
fn porzucenie_szturmu_zostawia_stan_i_zaznaczenie() {
    let mut g = PlayableGame::from_state(scenario(SEED_ZDOBYCIE, Machina::Taran, &[WOJ]));
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    assert_selected_anchor(g.state());
    let przed = g.state().clone();
    g.start_siege_storm(CITY, ANCHOR).expect("start szturmu");
    g.siege_battle()
        .expect("bitwa trwa")
        .request_abort()
        .expect("porzucenie w trwającej bitwie jest dozwolone");
    let err = g
        .finish_siege_battle()
        .expect_err("porzucona bitwa nie daje wyniku");
    assert!(
        matches!(err, SiegeBattleError::Aborted { city_id: CITY, .. }),
        "porzucenie = Aborted, było {err:?}"
    );
    assert!(g.siege_battle().is_none(), "bitwa zamknięta");
    assert_eq!(g.state(), &przed, "porzucenie: stan bez zmian");
    assert_selected_anchor(g.state());
}

/// K3 (web: `clearPlayerUnitSelection` nie sprawdza udziału w bitwie): zaznaczona jednostka spoza sceny też znika.
#[test]
fn jednostka_spoza_sceny_tez_odznaczona() {
    let mut st = scenario(SEED_ZDOBYCIE, Machina::Taran, &[WOJ]);
    add_unit(&mut st, FAR_UNIT, HUMAN, (0, 0), WOJ);
    let mut g = PlayableGame::from_state(st);
    g.select_unit(FAR_UNIT)
        .expect("wybór jednostki spoza sceny");
    let p = play_storm(&mut g);
    assert!(
        !p.units.iter().any(|u| u.unit_id == FAR_UNIT.to_string()),
        "jednostka spoza sceny nie bierze udziału w bitwie"
    );
    assert_eq!(wynik(&p).winner, BattleWinner::Atakujacy);
    assert_cleared(g.state(), "jednostka spoza sceny");
}

/// Plan marszu odznaczanej jednostki (web: `clearPlayerUnitSelection(false)` → `clearPlannedMarch(selectedId, false)`,
/// `main.ts:7090-7097`, `:31050-31067`): zwykły plan kotwicy znika, plan innej jednostki zostaje.
#[test]
fn zwykly_plan_marszu_odznaczanej_jednostki_znika() {
    let mut st = scenario(SEED_ZDOBYCIE, Machina::Taran, &[WOJ]);
    let plan = |unit: u64| PlayablePlannedMarch {
        unit_id: UnitId::new(unit),
        dest_q: 2,
        dest_r: 3,
        attack_unit_id: None,
        general_target_id: None,
    };
    st.planned_marches.push(plan(ANCHOR));
    st.planned_marches.push(plan(ANCHOR + 1));
    let mut g = PlayableGame::from_state(st);
    g.select_unit(ANCHOR).expect("wybór kotwicy");
    let p = play_storm(&mut g);
    assert_eq!(wynik(&p).winner, BattleWinner::Atakujacy);
    let ids: Vec<u64> = g
        .state()
        .planned_marches
        .iter()
        .map(|m| m.unit_id.get())
        .collect();
    assert!(!ids.contains(&ANCHOR), "plan kotwicy usunięty: {ids:?}");
    assert!(
        ids.contains(&(ANCHOR + 1)),
        "plan innej jednostki zostaje: {ids:?}"
    );
    assert_cleared(g.state(), "plan marszu");
}

/// K4: po szturmie stan po zapisie i odczycie jest taki sam, a zaznaczenia nie ma ani w pamięci, ani po wczytaniu.
#[test]
fn zapis_i_odczyt_po_szturmie_maja_ten_sam_stan() {
    for (seed, machina, obrona, winner) in [
        (SEED_ZDOBYCIE, Machina::Taran, WOJ, BattleWinner::Atakujacy),
        (SEED_REMIS, Machina::Brak, WOJ, BattleWinner::Remis),
    ] {
        let mut g = PlayableGame::from_state(scenario(seed, machina, &[obrona]));
        g.select_unit(ANCHOR).expect("wybór kotwicy");
        let p = play_storm(&mut g);
        assert_eq!(wynik(&p).winner, winner);
        assert_cleared(g.state(), "przed zapisem");
        let po = g.state().clone();
        let tekst = g.save_json().expect("zapis");
        let (wczytana, _) = PlayableGame::load_json(&tekst).expect("odczyt");
        assert_cleared(wczytana.state(), "po odczycie");
        assert_eq!(
            wczytana.state(),
            &po_odczycie(po),
            "stan po zapisie i odczycie"
        );
        assert_eq!(wczytana.save_json().expect("ponowny zapis"), tekst);
    }
}

/// Wg `expected_after_load` z `p4_save_load_bridge`: pola niezapisywane przez web są czyszczone przy wczytaniu.
fn po_odczycie(mut st: PlayableState) -> PlayableState {
    st.selected_unit_id = None;
    for u in &mut st.units {
        u.selected = false;
    }
    st.march_stop_notified.clear();
    st.march_stop_detail.clear();
    st.moved_by_player_this_turn.clear();
    st.capture_events = Default::default();
    st
}
