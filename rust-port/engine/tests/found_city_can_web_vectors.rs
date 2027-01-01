//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K3): port `canFoundCity` (`state::p6_6b::cities::can_found_city`)
//! compared with vectors from the RUNNING WEB CODE on pin `07d2fbd72` (`gra/src/game/cities.ts:1262`).
//! Generator: `found_city_can_gen_web_vectors.mjs` (esbuild on a `git archive` of the pin). Checked: ok, exact reason
//! text, order and number of `withinTerritory` calls.

use std::cell::RefCell;
use std::collections::BTreeSet;

use civ_engine::domain::pathfinding::ruch_jednostek::{
    RuchHex, RuchMapa, TerenBazowy as RuchTeren,
};
use civ_engine::domain::terrain::city_founding::p6_6b::cities::{
    can_found_city, CanFoundCityOpts, City, GameConfig,
};
use serde_json::Value;

const VECTORS: &str = include_str!("found_city_can_web_vectors.json");

fn int_key(x: f64) -> String {
    format!("{}", x as i64)
}

fn map_from(v: &Value) -> RuchMapa {
    let mut map = RuchMapa::new();
    for hex in v.as_array().expect("map") {
        let q = hex["q"].as_i64().expect("q") as i32;
        let r = hex["r"].as_i64().expect("r") as i32;
        let teren = hex["teren"].as_str().expect("teren");
        let teren = RuchTeren::from_web(teren).unwrap_or_else(|| panic!("teren {teren}"));
        let mut h = RuchHex::new(teren);
        h.las = hex["las"].as_bool().unwrap_or(false);
        map.insert((q, r), h);
    }
    map
}

fn cities_from(v: &Value) -> Vec<City> {
    v.as_array()
        .expect("cities")
        .iter()
        .map(|c| City {
            id: c["id"].as_str().expect("id").to_owned(),
            owner_id: c["ownerId"].as_i64().expect("owner"),
            q: c["q"].as_f64().expect("q"),
            r: c["r"].as_f64().expect("r"),
            start_city_state: c.get("startCityState").and_then(Value::as_bool),
            founded_by_owner: c.get("foundedByOwner").and_then(Value::as_bool),
            ..City::default()
        })
        .collect()
}

#[test]
fn can_found_city_matches_web_at_pin_07d2fbd72() {
    let d: Value = serde_json::from_str(VECTORS).expect("json");
    assert_eq!(d["pin"].as_str(), Some("07d2fbd72"));
    let scenarios = d["scenarios"].as_array().expect("scenarios");
    assert!(scenarios.len() >= 30, "{}", scenarios.len());

    let mut mismatches = Vec::new();
    let mut reasons_seen = BTreeSet::new();
    for s in scenarios {
        let name = s["name"].as_str().expect("name");
        let map = map_from(&s["map"]);
        let cities = cities_from(&s["cities"]);

        // withinTerritory: the allowed-hex list from JSON; every call is recorded (web order).
        let calls: RefCell<Vec<(String, String)>> = RefCell::new(Vec::new());
        let allowed: Option<BTreeSet<String>> =
            s.get("within").and_then(Value::as_array).map(|pairs| {
                pairs
                    .iter()
                    .map(|p| format!("{},{}", p[0].as_i64().unwrap(), p[1].as_i64().unwrap()))
                    .collect()
            });
        let within_fn: Option<Box<dyn Fn(f64, f64) -> bool + '_>> = allowed.as_ref().map(|set| {
            let calls = &calls;
            Box::new(move |q: f64, r: f64| {
                let key = format!("{},{}", int_key(q), int_key(r));
                calls.borrow_mut().push((int_key(q), int_key(r)));
                set.contains(&key)
            }) as Box<dyn Fn(f64, f64) -> bool + '_>
        });

        let game_config = s.get("gameConfig").map(|g| GameConfig {
            city_limit_base: g.get("cityLimitBase").and_then(Value::as_f64),
        });
        let opts = CanFoundCityOpts {
            within_territory: within_fn.as_deref(),
            founding_city_state: s.get("foundingCityState").and_then(Value::as_bool),
            cluster_start_slot: s.get("clusterStartSlot").and_then(Value::as_bool),
            owner_id: s.get("ownerId").and_then(Value::as_i64),
            owner_era: s.get("ownerEra").and_then(Value::as_f64),
            game_config,
        };

        let got = can_found_city(
            s["q"].as_f64().expect("q"),
            s["r"].as_f64().expect("r"),
            &cities,
            &map,
            Some(&opts),
        );
        let web = &s["web"];
        let want_ok = web["ok"].as_bool().expect("ok");
        let want_reason = web["reason"].as_str().expect("reason");
        let want_calls: Vec<(String, String)> = web["withinCalls"]
            .as_array()
            .expect("calls")
            .iter()
            .map(|c| {
                (
                    int_key(c[0].as_f64().unwrap()),
                    int_key(c[1].as_f64().unwrap()),
                )
            })
            .collect();

        if !want_reason.is_empty() {
            reasons_seen.insert(want_reason.to_owned());
        }
        if got.ok != want_ok || got.reason != want_reason || *calls.borrow() != want_calls {
            mismatches.push(format!(
                "{name}: port ok={} reason={:?} calls={:?}; web ok={} reason={:?} calls={:?}",
                got.ok,
                got.reason,
                calls.borrow(),
                want_ok,
                want_reason,
                want_calls
            ));
        }
    }
    assert!(
        mismatches.is_empty(),
        "mismatches with the web:\n{}",
        mismatches.join("\n")
    );
    // Coverage: every canFoundCity refusal reason occurs in the vectors.
    for reason in [
        "poza mapa",
        "morze",
        "gory",
        "za blisko innego miasta",
        "poza terytorium",
        "limit miast na tej epoce",
    ] {
        assert!(reasons_seen.contains(reason), "no scenario for: {reason}");
    }
}
