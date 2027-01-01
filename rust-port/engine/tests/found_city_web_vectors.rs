//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K3): porownanie zakladania kolejnego miasta z KODEM WEBA, pin
//! `07d2fbd72` (`gra/src/game/city-founding.ts`, `gra/src/main.ts:16451-16530`).
//!
//! Oczekiwane wartosci to WYJSCIE uruchomionego kodu weba: `found_city_gen_web_vectors.mjs` (transpilacja
//! `city-founding.ts` w Node, `git show` pinu, bez gra/ na dysku). Plik `found_city_web_vectors.json` jest jego
//! zrzutem; zaden numer nie jest wpisany recznie. Regeneracja:
//! `node rust-port/engine/tests/found_city_gen_web_vectors.mjs > rust-port/engine/tests/found_city_web_vectors.json`.

use civ_engine::domain::terrain::city_founding::{
    evaluate_found_city_affordance, found_city_population_cost, found_city_work_cost,
    FoundCitySourceCity,
};
use civ_engine::domain::PositionDto;
use civ_engine::{PlayableGame, PlayableState, StartGameParams};

const WEB_VECTORS: &str = include_str!("found_city_web_vectors.json");
const HUMAN_OWNER: u64 = 1;

fn vectors() -> serde_json::Value {
    let value: serde_json::Value = serde_json::from_str(WEB_VECTORS).expect("web vectors parse");
    assert_eq!(
        value["pin"], "07d2fbd72",
        "vectors come from the pinned web"
    );
    value
}

fn cities_of(case: &serde_json::Value) -> Vec<FoundCitySourceCity> {
    case["cities"]
        .as_array()
        .expect("cities")
        .iter()
        .map(|c| FoundCitySourceCity {
            id: c["id"].as_str().expect("id").to_owned(),
            owner_id: c["ownerId"].as_i64().expect("ownerId"),
            population: c["population"].as_f64().expect("population"),
        })
        .collect()
}

/// Koszty: port (`found_city_work_cost` / `found_city_population_cost`) = web (`foundCityWorkCost` /
/// `foundCityPopulationCost` z `miasto-params.json` pinu).
#[test]
fn costs_match_web() {
    let v = vectors();
    assert_eq!(
        found_city_work_cost(),
        v["costs"]["workCost"].as_f64().expect("workCost")
    );
    assert_eq!(
        found_city_population_cost(),
        v["costs"]["populationCost"]
            .as_f64()
            .expect("populationCost")
    );
}

/// Dopuszczalnosc, koszt, miasto-zrodlo i stan po zalozeniu: kazdy scenariusz z generatora.
#[test]
fn affordance_and_result_match_web_on_every_case() {
    let v = vectors();
    let cases = v["cases"].as_array().expect("cases");
    assert!(cases.len() >= 10, "generator output has every scenario");
    for case in cases {
        let name = case["name"].as_str().expect("name");
        let praca = case["praca"].as_f64().expect("praca");
        let owner = case["owner"].as_i64().expect("owner");
        let cities = cities_of(case);
        let web = &case["web"];

        let port = evaluate_found_city_affordance(praca, &cities, owner, &mut || 0.0);
        assert_eq!(port.ok, web["ok"].as_bool().expect("ok"), "{name}: ok");
        assert_eq!(
            port.reason.as_deref(),
            web["reason"].as_str(),
            "{name}: reason"
        );
        assert_eq!(
            port.koszt_praca,
            web["kosztPraca"].as_f64().expect("kosztPraca"),
            "{name}: kosztPraca"
        );
        assert_eq!(
            port.koszt_ludnosc,
            web["kosztLudnosc"].as_f64().expect("kosztLudnosc"),
            "{name}: kosztLudnosc"
        );
        assert_eq!(
            port.source_city_id.as_deref(),
            web["sourceCityId"].as_str(),
            "{name}: source"
        );

        if port.ok {
            assert_eq!(
                Some(praca - port.koszt_praca),
                web["praca_after"].as_f64(),
                "{name}: praca after founding"
            );
            if let Some(source_id) = port.source_city_id.as_deref() {
                let source = cities
                    .iter()
                    .find(|c| c.id == source_id)
                    .expect("source city");
                let after = (source.population - port.koszt_ludnosc).max(1.0);
                assert_eq!(
                    Some(after),
                    web["source_pop_after"].as_f64(),
                    "{name}: source pop after"
                );
            }
        }
    }
}

fn human_cities(state: &PlayableState) -> Vec<(PositionDto, u32)> {
    state
        .cities
        .iter()
        .filter(|city| city.owner_id.get() == HUMAN_OWNER)
        .map(|city| (city.position, city.population))
        .collect()
}

/// Wynik end-to-end przez komende gry (`PlayableGame::found_city`) dla dwoch scenariuszy z generatora:
/// pula Pracy i ludnosc stolicy jak w wektorze, po zalozeniu praca i ludnosc zrodla = wartosci weba.
#[test]
fn found_city_command_result_matches_web_for_generator_scenarios() {
    let v = vectors();
    let cases = v["cases"].as_array().expect("cases");
    for name in ["dokladnie-20-pracy", "zrodlo-pop-2-granica"] {
        let case = cases
            .iter()
            .find(|c| c["name"] == name)
            .unwrap_or_else(|| panic!("scenario {name}"));
        let praca = case["praca"].as_f64().expect("praca");
        let source_pop = case["cities"][0]["population"]
            .as_u64()
            .expect("population") as u32;
        let web = &case["web"];

        let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
        game.found_first_city(None).expect("first city");
        let capital = game
            .state()
            .cities
            .iter()
            .find(|c| c.owner_id.get() == HUMAN_OWNER)
            .expect("capital")
            .id
            .get();
        game.set_owner_praca_pool(HUMAN_OWNER, praca)
            .expect("praca pool");
        game.set_city_population_for_scenario(capital, source_pop)
            .expect("capital population");

        let tiles: Vec<PositionDto> = game.state().map.tiles.iter().map(|t| t.position).collect();
        let founded = tiles
            .into_iter()
            .find(|position| game.found_city(*position).is_ok())
            .unwrap_or_else(|| panic!("{name}: no valid site"));

        let cities = human_cities(game.state());
        assert_eq!(cities.len(), 2, "{name}: new city founded");
        assert!(
            cities.iter().any(|(pos, pop)| *pos == founded && *pop == 1),
            "{name}: new city pop 1"
        );
        let praca_after = game
            .state()
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied();
        assert_eq!(
            praca_after,
            web["praca_after"].as_f64(),
            "{name}: praca after"
        );
        let source_after = cities
            .iter()
            .find(|(pos, _)| *pos != founded)
            .map(|(_, pop)| f64::from(*pop));
        assert_eq!(
            source_after,
            web["source_pop_after"].as_f64(),
            "{name}: source pop after"
        );
    }
}
