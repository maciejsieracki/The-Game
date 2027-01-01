//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2-K4): komenda `found_city { position }` - zalozenie kolejnego
//! miasta gracza (web `tryFoundPlayerCityAt`, pin `07d2fbd72`, `gra/src/main.ts:16451-16530`).
//! Testy: koszt Pracy i ludnosci z miasta-zrodla, kody odmow (stan niezmieniony), wire JSON mostu, zapis i wczytanie.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, StartGameParams};
use civ_engine::domain::terrain::city_founding::found_city_work_cost;
use civ_engine::domain::{PlayerId, PositionDto};
use civ_engine::{PlayableError, PlayableGame, PlayableState, PlayableTerrain};

const HUMAN_OWNER: u64 = 1;

fn human_cities(state: &PlayableState) -> Vec<(u64, PositionDto, u32, bool)> {
    state
        .cities
        .iter()
        .filter(|city| city.owner_id.get() == HUMAN_OWNER)
        .map(|city| {
            (
                city.id.get(),
                city.position,
                city.population,
                city.is_capital,
            )
        })
        .collect()
}

/// Nowa gra z zalozona stolica, pula Pracy 100 i populacja stolicy `capital_pop`.
fn game_with_capital(capital_pop: u32) -> (PlayableGame, u64) {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0)
        .expect("praca pool");
    game.set_city_population_for_scenario(capital, capital_pop)
        .expect("capital population");
    (game, capital)
}

/// Pierwszy heks, na ktorym komenda zaklada miasto (stan gry tej sesji tez sie zmienia).
fn founded_site(game: &mut PlayableGame) -> PositionDto {
    let tiles: Vec<PositionDto> = game
        .state()
        .map
        .tiles
        .iter()
        .map(|tile| tile.position)
        .collect();
    for position in tiles {
        if game.found_city(position).is_ok() {
            return position;
        }
    }
    panic!("no valid site on the default map");
}

fn refusal(result: Result<(), PlayableError>) -> (&'static str, String) {
    match result {
        Err(PlayableError::FoundCityRejected { code, reason }) => (code, reason),
        other => panic!("expected FoundCityRejected, got {other:?}"),
    }
}

/// K2: zalozenie drugiego miasta kosztuje Prace (`foundCityWorkCost`) i 1 ludnosci miasta-zrodla; nowe miasto
/// nie jest stolica, startuje z populacja 1, a zadna armia nie powstaje (tylko pierwsze miasto dostaje start units).
#[test]
fn found_city_charges_work_and_source_population_and_adds_non_capital() {
    let (mut game, capital) = game_with_capital(3);
    let units_before = game.state().units.len();
    let site = founded_site(&mut game);

    let cities = human_cities(game.state());
    assert_eq!(cities.len(), 2, "capital plus the new city");
    let (_, pos, pop, is_capital) = cities
        .iter()
        .copied()
        .find(|(id, _, _, _)| *id != capital)
        .expect("new city");
    assert_eq!(pos, site);
    assert_eq!(pop, 1, "new city starts with population 1");
    assert!(!is_capital, "a later city is not a capital");

    let capital_pop = cities.iter().find(|c| c.0 == capital).expect("capital").2;
    assert_eq!(capital_pop, 2, "source city pays population cost 1");
    let praca = game
        .state()
        .economy
        .praca_pool_by_owner
        .get(&HUMAN_OWNER)
        .copied()
        .expect("praca pool");
    assert_eq!(
        praca,
        100.0 - found_city_work_cost(),
        "work cost deducted once"
    );
    assert_eq!(
        game.state().units.len(),
        units_before,
        "no start units for a later city"
    );
    assert!(game.state().status.contains("założone"));
}

/// K2/K4: odmowa `canFoundCity` - heks stolicy (odleglosc 0) -> `too_close`; stan (miasta, Praca, populacja) bez zmian.
#[test]
fn found_city_refuses_too_close_and_keeps_state() {
    let (mut game, capital) = game_with_capital(3);
    let before = human_cities(game.state());
    let capital_pos = before.iter().find(|c| c.0 == capital).expect("capital").1;

    let (code, reason) = refusal(game.found_city(capital_pos));
    assert_eq!(code, "too_close");
    assert!(!reason.is_empty());
    assert_eq!(
        human_cities(game.state()),
        before,
        "refusal leaves cities unchanged"
    );
    assert_eq!(
        game.state()
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied(),
        Some(100.0),
        "refusal leaves the work pool unchanged"
    );
}

/// K2: za mala pula Pracy -> `no_work`, bez zmiany stanu (miasto-zrodlo i pula zostaja).
#[test]
fn found_city_refuses_without_work_and_keeps_state() {
    let (mut donor, _) = game_with_capital(3);
    let site = founded_site(&mut donor);

    let (mut game, capital) = game_with_capital(3);
    game.set_owner_praca_pool(HUMAN_OWNER, 0.0)
        .expect("praca pool");
    let before = human_cities(game.state());
    let (code, _) = refusal(game.found_city(site));
    assert_eq!(code, "no_work");
    assert_eq!(human_cities(game.state()), before);
    assert!(
        before.iter().any(|c| c.0 == capital && c.2 == 3),
        "source population untouched"
    );
}

/// K2: miasto-zrodlo z populacja ponizej kosztu +1 (stolica = 1) -> `no_source_city`, bez zmiany stanu.
#[test]
fn found_city_refuses_without_source_city_and_keeps_state() {
    let (mut donor, _) = game_with_capital(3);
    let site = founded_site(&mut donor);

    let (mut game, _) = game_with_capital(1);
    let before = human_cities(game.state());
    let (code, reason) = refusal(game.found_city(site));
    assert_eq!(code, "no_source_city");
    assert!(!reason.is_empty());
    assert_eq!(human_cities(game.state()), before);
    assert_eq!(
        game.state()
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied(),
        Some(100.0)
    );
}

/// K2: bez pierwszego miasta komenda odmawia z kodem `first_city_missing` (wtedy `found_first_city`) na heksie
/// startu (w kregu, lad). Kolejnosc jak web: powod `canFoundCity` (np. morze na (5,5)) wygrywa przed kregiem startu.
#[test]
fn found_city_refuses_before_first_city() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = human_cities(game.state());
    let start = game.state().start_plan.as_ref().expect("plan startu").player_start_hex;
    let (code, _) = refusal(game.found_city(start));
    assert_eq!(code, "first_city_missing");
    assert_eq!(human_cities(game.state()), before);
    let (sea_code, _) = refusal(game.found_city(PositionDto::new(5, 5)));
    assert_eq!(sea_code, "sea", "base canFoundCity przed kregiem startu (web main.ts:12928-12940)");
}

/// Zarzut 1 (runda 3): przed pierwszym miastem `found_city` stosuje krag startu jak web `validateFirstPlayerCityPlacement`
/// (`first-player-city.ts:36-48`). Heks spoza kregu -> `first_city_start_reveal_denied` (tekst webowy), heks w kregu
/// (start) -> `first_city_missing` (pierwsze miasto idzie przez `found_first_city`). Stan bez zmian przy kazdej odmowie.
#[test]
fn found_city_before_first_city_checks_start_reveal() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = human_cities(game.state());
    let plan_start = game.state().start_plan.as_ref().expect("plan startu").player_start_hex;
    let radius = game.fog_session().start_reveal_radius;
    let start_q = f64::from(i32::from(plan_start.x()));
    let start_r = f64::from(i32::from(plan_start.y()));
    // Kilka lądowych heksow poza kregiem (odleglosc > promien), wczesniej odrzucanych przez canFoundCity.
    let outside: Vec<PositionDto> = game
        .state()
        .map
        .tiles
        .iter()
        .filter(|t| {
            !matches!(
                t.terrain,
                PlayableTerrain::Water | PlayableTerrain::ShallowWater | PlayableTerrain::Mountains
            )
        })
        .map(|t| t.position)
        .filter(|p| {
            civ_engine::domain::start_reveal::hex_distance(
                f64::from(i32::from(p.x())),
                f64::from(i32::from(p.y())),
                start_q,
                start_r,
            ) > radius
        })
        .take(6)
        .collect();
    let mut codes = std::collections::BTreeSet::new();
    for position in outside {
        if let Err(PlayableError::FoundCityRejected { code, reason }) = game.found_city(position) {
            if code == "first_city_start_reveal_denied" {
                assert_eq!(reason, "Nie można założyć: poza oświetlonym obszarem startu");
            }
            codes.insert(code);
        }
        assert_eq!(human_cities(game.state()), before, "stan bez zmian przy odmowie");
    }
    assert!(
        codes.contains("first_city_start_reveal_denied"),
        "heks poza kregiem startu odmawia tekstem webowym; kody: {codes:?}"
    );
    let (start_code, _) = refusal(game.found_city(plan_start));
    assert_eq!(start_code, "first_city_missing", "heks w kregu startu -> first_city_missing");
    assert_eq!(human_cities(game.state()), before, "stan bez zmian przy odmowie");
}

/// Zarzut 3 (runda 3): pomiar komentarza w `found_city.rs` - po `found_first_city` kolejki rywali sa puste
/// (`spawnPendingSameTypeRivals`/`ForeignClusters`, web `main.ts:16501-16502`), a `found_city` dodaje dokladnie jedno miasto.
#[test]
fn found_first_city_drains_rival_queues() {
    // Stan PRZED found_first_city: kolejki rywali musza byc niepuste, inaczej pomiar "opróżnia" nic nie dowodzi.
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = game.state().start_plan.clone().expect("plan startu");
    let queued_before = !before.spawn_cities.is_empty()
        || before.pending_same_type_rivals > 0
        || !before.pending_same_type_rival_owner_ids.is_empty();
    assert!(queued_before, "przed found_first_city kolejki rywali niepuste (warunek pomiaru)");

    // Helper zaklada stolice przez `found_first_city(None)` i ustawia pule Pracy.
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0).expect("praca pool");
    game.set_city_population_for_scenario(capital, 3).expect("capital population");

    let plan = game.state().start_plan.clone().expect("plan startu");
    assert!(plan.spawn_cities.is_empty(), "kolejka klastrow obcych pusta po found_first_city");
    assert_eq!(plan.pending_same_type_rivals, 0, "kolejka rywali tego samego typu pusta");
    assert!(plan.pending_same_type_rival_owner_ids.is_empty());

    let cities_before = game.state().cities.len();
    founded_site(&mut game);
    assert_eq!(game.state().cities.len(), cities_before + 1, "found_city dodaje dokladnie jedno miasto");
    let plan_after = game.state().start_plan.clone().expect("plan startu");
    assert!(plan_after.spawn_cities.is_empty());
    assert_eq!(plan_after.pending_same_type_rivals, 0);
}

/// K2: heks morski -> `sea`, gorski -> `mountains` (kody z `canFoundCity`), stan bez zmian.
#[test]
fn found_city_refuses_sea_and_mountains() {
    let (mut game, _) = game_with_capital(3);
    let tiles: Vec<(PositionDto, PlayableTerrain)> = game
        .state()
        .map
        .tiles
        .iter()
        .map(|tile| (tile.position, tile.terrain))
        .collect();
    let sea = tiles
        .iter()
        .find(|(_, t)| matches!(t, PlayableTerrain::Water | PlayableTerrain::ShallowWater))
        .map(|(p, _)| *p)
        .expect("default map has water");
    let mountain = tiles
        .iter()
        .find(|(_, t)| *t == PlayableTerrain::Mountains)
        .map(|(p, _)| *p)
        .expect("default map has mountains");
    let before = human_cities(game.state());

    assert_eq!(
        refusal(game.found_city(sea)),
        ("sea", "Nie można założyć: morze".to_owned())
    );
    assert_eq!(
        refusal(game.found_city(mountain)),
        ("mountains", "Nie można założyć: gory".to_owned())
    );
    assert_eq!(human_cities(game.state()), before);
}

/// K4: miasto zalozone przez `found_city` zostaje po zapisie i wczytaniu: `save_json` -> `load_json` daje te same
/// miasta (nowe miasto, populacja stolicy po kosztcie), a zapis przez most po `LoadGame` jest bajt w bajt taki sam.
#[test]
fn found_city_survives_save_and_load_through_bridge() {
    let (mut game, capital) = game_with_capital(3);
    let site = founded_site(&mut game);
    let save = game.save_json().expect("save game");

    let (loaded, _) = PlayableGame::load_json(&save).expect("load game");
    let cities = human_cities(loaded.state());
    assert_eq!(cities.len(), 2, "capital and the new city survive the save");
    assert!(cities.iter().any(|c| c.1 == site && c.2 == 1 && !c.3));
    assert!(cities.iter().any(|c| c.0 == capital && c.2 == 2));

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle(BridgeRequest::new(
            "load",
            EngineCommand::LoadGame { save: save.clone() },
        ))
        .expect("load through bridge");
    let resaved = bridge
        .handle(BridgeRequest::new("resave", EngineCommand::SaveGame))
        .expect("save through bridge")
        .response
        .save_game
        .expect("save text");
    assert_eq!(resaved, save, "save -> load -> save is byte for byte");
}

/// K2: wire JSON komendy `found_city` (pozycja obowiazkowa) i odpowiedz mostu na odmowe.
#[test]
fn found_city_command_wire_shape() {
    let command: EngineCommand =
        serde_json::from_str(r#"{"kind":"found_city","position":{"x":4,"y":2}}"#).expect("command");
    assert_eq!(
        command,
        EngineCommand::FoundCity {
            position: PositionDto::new(4, 2)
        }
    );
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"found_city","position":{"x":4,"y":2}}"#
    );
    assert!(
        serde_json::from_str::<EngineCommand>(r#"{"kind":"found_city"}"#).is_err(),
        "position is required"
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
    assert!(
        bridge.handle(BridgeRequest::new("early", command)).is_err(),
        "bridge refuses found_city before the first city"
    );
}

/// Zarzut 1 (runda 1): zalozenie kolejnego miasta NIE kasuje eksploracji, `fog_on`, `reveal_all_land` ani fotela
/// aktywnego; kotwica startu mgly zostaje stolica. Web `refreshFog` (`main.ts:13475`) eksploracji nie resetuje.
#[test]
fn found_city_keeps_exploration() {
    let (mut game, _capital) = game_with_capital(3);
    let anchor_before = game.fog_session().player_start_hex_by_owner.clone();
    let explored_before = {
        let (_, fog) = game.fog_session_parts();
        let seat = fog.active_seat;
        fog.explored_by_human
            .entry(seat)
            .or_default()
            .extend([(0, 0), (3, 4), (-2, 7)]);
        fog.fog_on = false;
        fog.reveal_all_land = true;
        fog.explored_by_human.clone()
    };
    // Zarzut 2 (runda 3): kotwica przed zalozeniem jest celowo zepsuta (przesunieta o 1000 w q), wiec asercja
    // nizej dowodzi, ze `refresh_start_anchor` ja przywrocil do stanu po mutacji, a nie tylko zachowal stara wartosc.
    {
        let (_, fog) = game.fog_session_parts();
        for anchor in fog.player_start_hex_by_owner.values_mut() {
            *anchor = (anchor.0 + 1000, anchor.1);
        }
    }
    assert_ne!(
        game.fog_session().player_start_hex_by_owner,
        anchor_before,
        "kotwica zepsuta przed zalozeniem"
    );

    founded_site(&mut game);

    assert_eq!(human_cities(game.state()).len(), 2, "miasto zalozone");
    let fog = game.fog_session();
    assert_eq!(
        fog.explored_by_human, explored_before,
        "eksploracja zostaje"
    );
    assert!(!fog.fog_on, "przelacznik mgly zostaje");
    assert!(fog.reveal_all_land, "revealAllLand zostaje");
    assert_eq!(
        fog.active_seat,
        PlayerId::new(HUMAN_OWNER),
        "fotel aktywny zostaje"
    );
    assert_eq!(
        fog.player_start_hex_by_owner, anchor_before,
        "kotwica odswiezona do stolicy po zalozeniu (refresh_start_anchor)"
    );

    let save = game.save_json().expect("save game");
    let (loaded, _) = PlayableGame::load_json(&save).expect("load game");
    assert_eq!(
        loaded.fog_session().explored_by_human,
        explored_before,
        "eksploracja przezywa zapis i wczytanie"
    );
}

/// Zarzut 1 (runda 1), wariant pierwszego miasta: `found_first_city` nie kasuje eksploracji ani przelacznikow.
#[test]
fn found_first_city_keeps_exploration() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let explored_before = {
        let (_, fog) = game.fog_session_parts();
        let seat = fog.active_seat;
        fog.explored_by_human
            .entry(seat)
            .or_default()
            .extend([(1, 1), (2, 5)]);
        fog.fog_on = false;
        fog.reveal_all_land = true;
        fog.explored_by_human.clone()
    };

    game.found_first_city(None).expect("first city");

    let fog = game.fog_session();
    assert_eq!(fog.explored_by_human, explored_before);
    assert!(!fog.fog_on);
    assert!(fog.reveal_all_land);
}

/// Odleglosc heksowa w ukladzie osiowym (`hexDistance`, `units/setup.ts:354`): `max(|dq|, |dr|, |ds|)`.
fn hex_dist(a: PositionDto, b: PositionDto) -> i32 {
    let (dq, dr) = (
        i32::from(a.x()) - i32::from(b.x()),
        i32::from(a.y()) - i32::from(b.y()),
    );
    dq.abs().max(dr.abs()).max((dq + dr).abs())
}

/// Heksy mapy od najdalszego do najblizszego stolicy (kolejnosc deterministyczna).
fn sites_far_to_near(game: &PlayableGame, capital: PositionDto) -> Vec<PositionDto> {
    let mut sites: Vec<PositionDto> = game.state().map.tiles.iter().map(|t| t.position).collect();
    sites.sort_by_key(|p| std::cmp::Reverse((hex_dist(*p, capital), p.x(), p.y())));
    sites
}

/// Zalozenie kolejnego miasta przy wyczerpanym limicie miast na epoke (web `canFoundCity`: `limit miast na tej
/// epoce`, `cities.ts:1316-1327`): `cityLimitBase` = 1, stolica zajmuje limit. Odmowa `city_limit`, stan bez zmian.
#[test]
fn found_city_refuses_at_city_limit_and_keeps_state() {
    let mut params = StartGameParams::default();
    params.advanced.city_limit_base = 1;
    let mut game = PlayableGame::new(params).expect("new game");
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0)
        .expect("praca pool");
    // Powiekszona stolica: terytorium siega dalej, wiec heksy w zasiegu trafiaja w kontrole limitu.
    game.set_city_population_for_scenario(capital, 12)
        .expect("capital population");
    let before = human_cities(game.state());
    let capital_pos = before[0].1;

    let mut limit_hits = 0;
    for site in sites_far_to_near(&game, capital_pos) {
        match game.found_city(site) {
            Err(PlayableError::FoundCityRejected {
                code: "city_limit", ..
            }) => {
                limit_hits += 1;
                break;
            }
            Err(PlayableError::FoundCityRejected { .. }) => {}
            other => panic!("ponad limit miast nie wolno zalozyc: {other:?}"),
        }
    }
    assert!(limit_hits > 0, "brak heksu w terytorium, ktory trafilby w limit");
    assert_eq!(human_cities(game.state()), before, "odmowa nie zmienia miast");
}

/// Zalozenie poza terytorium miast gracza (web `withinTerritory` -> `poza terytorium`, `cities.ts:1285`): odmowa
/// `outside_territory` bez zmiany stanu. Heksy sprawdzane od najdalszego, wiec pierwsze trafienie to poza zasiegiem.
#[test]
fn found_city_refuses_outside_territory_and_keeps_state() {
    let (mut game, capital) = game_with_capital(1);
    let before = human_cities(game.state());
    let capital_pos = before[0].1;
    let _ = capital;

    let mut refused = false;
    for site in sites_far_to_near(&game, capital_pos) {
        match game.found_city(site) {
            Err(PlayableError::FoundCityRejected {
                code: "outside_territory",
                ..
            }) => {
                refused = true;
                break;
            }
            Err(PlayableError::FoundCityRejected { .. }) => {}
            other => panic!("heks poza terytorium nie powinien byc dopuszczony: {other:?}"),
        }
    }
    assert!(refused, "brak odmowy poza terytorium");
    assert_eq!(human_cities(game.state()), before, "odmowa nie zmienia miast");
}
