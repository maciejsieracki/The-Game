//! R-RUSTPORT-P6-WIRE-WAR-SIEGE-AIAI-TURN-Q1 (W7): testy skladania tikow oblezenia i AI<->AI
//! na wektorach z URUCHOMIONEGO weba, pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75.
//!
//! Wektory: `tests/p6_wire_war_siege_aiai_vectors/vectors.json`, generator
//! `tests/p6_wire_war_siege_aiai_gen.mjs` (opis zrodel web w jego naglowku).
//! Sekcje:
//! * `siege`  - [`siege_city_turn`] vs `siegeStarvationState` z bundla web + transkrypcja bloku N3 z main.ts (400 przypadkow);
//! * `peace`  - [`run_ai_ai_peace_turn`] vs `runAiAiPeaceTick` z bundla web z `peaceAllowed` (300 przypadkow);
//! * `pairs`  - [`ai_ai_war_pairs`] vs transkrypcja petli `tickAiAiWarWeariness` (200 przypadkow).
//!
//! Poza wektorami: bramki wejścia bez par i aktywny wrapper zmęczenia z wektorami
//! `p6_wire_w7_weariness_vectors.json` z tego samego pinu.

use std::cell::{Cell, RefCell};
use std::collections::{HashMap, HashSet};

use civ_engine::domain::diplomacy_multiwar_peace::{
    PeaceAsset, PeaceAssetKind, PeacePaymentPlan, WarWearinessPairState, WarWearinessStore,
};
use civ_engine::domain::diplomacy_war_weariness_tick::{
    AssetsFn, PeacePriceQuote as WearinessPriceQuote, WearinessAction, WearinessTickEnv,
    WearinessTickEnvV2, WearinessWarInfo, WebDifficulty,
};
use civ_engine::domain::siege_starvation::{SiegeGarrisonUnit, SiegeStarvationCity};
use civ_engine::domain::siege_turn::{siege_city_turn, SiegeTurnDecision};
use civ_engine::domain::war_turn_ai_ai::{
    ai_ai_war_pairs, peace_allowed_for_turns, run_ai_ai_weariness_turn, weariness_tick_should_run,
    PEACE_PROPOSAL_MIN_WAR_TURNS,
};
use serde_json::{json, Value};

const DATA: &str = include_str!("p6_wire_war_siege_aiai_vectors/vectors.json");

fn vectors() -> Value {
    serde_json::from_str(DATA).expect("wektory JSON")
}

fn opt_f64(v: &Value) -> Option<f64> {
    v.as_f64()
}

fn key(a: i64, b: i64) -> String {
    format!("{a},{b}")
}

// ---------------------------------------------------------------------------
// Sekcja 1: siege
// ---------------------------------------------------------------------------

fn unit_of(v: &Value) -> SiegeGarrisonUnit {
    SiegeGarrisonUnit {
        hp: opt_f64(&v["hp"]),
        hp_max: opt_f64(&v["hpMax"]),
        type_id: v["typeId"].as_str().map(|s| s.to_string()),
    }
}

fn units_of(v: &Value) -> Vec<SiegeGarrisonUnit> {
    v.as_array()
        .expect("tablica jednostek")
        .iter()
        .map(unit_of)
        .collect()
}

fn city_of(v: &Value) -> SiegeStarvationCity {
    SiegeStarvationCity {
        oblegane: v["oblegane"].as_bool(),
        siege_capitulation_pending: v["siegeCapitulationPending"].as_bool(),
        siege_starve_start_max_hp: opt_f64(&v["siegeStarveStartMaxHp"]),
    }
}

fn food_of(v: &Value) -> f64 {
    match v {
        Value::String(s) if s == "NaN" => f64::NAN,
        other => other.as_f64().expect("food"),
    }
}

#[test]
fn siege_turn_matches_web_vectors() {
    let v = vectors();
    let cases = v["siege"].as_array().expect("siege");
    assert!(
        cases.len() >= 400,
        "za mało przypadków siege: {}",
        cases.len()
    );
    let mut mismatches: Vec<String> = Vec::new();
    for (idx, c) in cases.iter().enumerate() {
        let city = city_of(&c["city"]);
        let garrison_before = units_of(&c["garrisonBefore"]);
        let garrison_after = units_of(&c["garrisonAfter"]);
        let table = c["getMaxHp"].as_object().expect("getMaxHp");
        let get_max_hp = |t: &str| -> f64 { table.get(t).and_then(|x| x.as_f64()).unwrap_or(0.0) };
        let food = food_of(&c["food"]);
        let got: SiegeTurnDecision =
            siege_city_turn(&city, &garrison_before, food, &get_max_hp, || {
                garrison_after.clone()
            });
        let e = &c["expected"];
        let exp_start = opt_f64(&e["startMaxHp"]);
        let ok = got.record_start == e["recordStart"].as_bool().unwrap()
            && got.start_max_hp == exp_start
            && got.attrition_applied == e["attrition"].as_bool().unwrap()
            && got.legacy_pending == e["legacy"].as_bool().unwrap()
            && got.surrender == e["surrender"].as_bool().unwrap();
        if !ok {
            mismatches.push(format!("przypadek {idx}: got={got:?} expected={e}"));
        }
    }
    assert!(
        mismatches.is_empty(),
        "rozjazdy siege ({}): {:?}",
        mismatches.len(),
        &mismatches[..mismatches.len().min(5)]
    );
}

#[test]
fn siege_vectors_cover_all_branches() {
    // Sprawdza, ze wektory faktycznie pokrywaja galezie (inaczej test zgodnosci bylby pusty).
    let v = vectors();
    let mut seen = [false; 5];
    for c in v["siege"].as_array().unwrap() {
        let e = &c["expected"];
        seen[0] |= e["recordStart"].as_bool().unwrap();
        seen[1] |= e["attrition"].as_bool().unwrap();
        seen[2] |= e["legacy"].as_bool().unwrap();
        seen[3] |= e["surrender"].as_bool().unwrap();
        seen[4] |= e["attrition"].as_bool().unwrap() && e["surrender"].as_bool().unwrap();
    }
    assert!(seen.iter().all(|x| *x), "brak pokrycia galezi: {seen:?}");
}

// ---------------------------------------------------------------------------
// Sekcja 3: pairs + bramka wojny
// ---------------------------------------------------------------------------

#[test]
fn war_pairs_match_web_vectors() {
    let v = vectors();
    let cases = v["pairs"].as_array().expect("pairs");
    assert!(cases.len() >= 200);
    for (idx, c) in cases.iter().enumerate() {
        let majors: Vec<i64> = c["majors"]
            .as_array()
            .unwrap()
            .iter()
            .map(|x| x.as_i64().unwrap())
            .collect();
        let table: HashMap<String, bool> = c["warTable"]
            .as_object()
            .unwrap()
            .iter()
            .map(|(k, x)| (k.clone(), x.as_bool().unwrap()))
            .collect();
        let at_war = |a: i64, b: i64| *table.get(&key(a, b)).unwrap_or(&false);
        let got = ai_ai_war_pairs(&majors, &at_war);
        let exp: Vec<(i64, i64)> = c["expected"]
            .as_array()
            .unwrap()
            .iter()
            .map(|p| (p[0].as_i64().unwrap(), p[1].as_i64().unwrap()))
            .collect();
        assert_eq!(got, exp, "przypadek pairs {idx}");
    }
}

#[test]
fn weariness_entry_gate_skips_closures_when_no_pairs_and_no_store() {
    assert!(!weariness_tick_should_run(0, 0));
    assert!(weariness_tick_should_run(0, 1));
    assert!(weariness_tick_should_run(2, 0));

    let mut store: WarWearinessStore = HashMap::new();
    let pk = |_: i64, _: i64| -> String { panic!("nie wolano") };
    let wi = |_: i64, _: i64| -> WearinessWarInfo { panic!("nie wolano") };
    let sh = |_: i64, _: i64| -> f64 { panic!("nie wolano") };
    let cc = |_: i64| -> f64 { panic!("nie wolano") };
    let pr = |_: i64, _: i64| -> WearinessPriceQuote { panic!("nie wolano") };
    let asf: &AssetsFn =
        &|_: i64, _: i64, _: &HashSet<String>| -> Vec<PeaceAsset> { panic!("nie wolano") };
    let cco = |_: &str, _: i64, _: i64| false;
    let env = WearinessTickEnv {
        pair_key: &pk,
        war_info: &wi,
        share_of: &sh,
        city_count_of: &cc,
        price: &pr,
        assets: asf,
        city_cession_ok: &cco,
        battle_pending: false,
    };
    let active_env = WearinessTickEnvV2 {
        base: env,
        loser_balance_for: &|_, _, _| panic!("nie wolano"),
    };
    let no_war = |_: i64, _: i64| false;
    let out = run_ai_ai_weariness_turn(
        &mut store,
        12.0,
        &[0, 1, 2],
        &no_war,
        &active_env,
        |_: i64, _: i64, _: &PeacePaymentPlan| {},
        |_: i64, _: i64, _: f64| {},
        |_: &str| {},
    );
    assert!(out.is_empty());
}

#[test]
fn peace_allowed_threshold_matches_web_constant() {
    assert_eq!(PEACE_PROPOSAL_MIN_WAR_TURNS, 10.0);
    assert!(peace_allowed_for_turns(PEACE_PROPOSAL_MIN_WAR_TURNS));
}

#[test]
fn weariness_ai_ai_quotes_require_nonnegative_receiver_balance() {
    let historical = WearinessPriceQuote::from_web(10.0, 200.0, WebDifficulty::Hard);
    let active = WearinessPriceQuote::from_web_ai_ai(10.0, 200.0, WebDifficulty::Hard);
    assert_eq!(historical.required_pn, 7.0);
    assert_eq!(active.required_pn, 9.0);
    assert_eq!(active.balance_for(active.required_pn), 0.0);
    assert!(
        WearinessPriceQuote::from_web_ai_ai(10.0, f64::NAN, WebDifficulty::Easy)
            .required_pn
            .is_nan()
    );
}

fn weariness_number(value: &Value) -> f64 {
    if value == "NaN" {
        f64::NAN
    } else {
        value.as_f64().expect("liczba z wektora zmęczenia")
    }
}

fn weariness_scalar(number: f64) -> Value {
    if number.is_nan() {
        json!("NaN")
    } else {
        json!(number)
    }
}

fn weariness_state(value: &Value) -> WarWearinessPairState {
    WarWearinessPairState {
        war_start: weariness_number(&value["warStart"]),
        peak: weariness_number(&value["peak"]),
        stage: value["stage"].as_i64().unwrap(),
        rejected_offers: value["rejectedOffers"].as_i64().unwrap(),
        last_offer_turn: weariness_number(&value["lastOfferTurn"]),
    }
}

fn weariness_state_json(state: &WarWearinessPairState) -> Value {
    json!({
        "warStart": weariness_scalar(state.war_start),
        "peak": weariness_scalar(state.peak),
        "stage": state.stage,
        "rejectedOffers": state.rejected_offers,
        "lastOfferTurn": weariness_scalar(state.last_offer_turn),
    })
}

fn same_weariness_json(actual: &Value, expected: &Value) -> bool {
    match (actual, expected) {
        (Value::Number(a), Value::Number(b)) => {
            (a.as_f64().unwrap() - b.as_f64().unwrap()).abs() < 1e-12
        }
        (Value::Array(a), Value::Array(b)) => {
            a.len() == b.len() && a.iter().zip(b).all(|(a, b)| same_weariness_json(a, b))
        }
        (Value::Object(a), Value::Object(b)) => {
            a.len() == b.len()
                && a.iter()
                    .all(|(k, a)| b.get(k).is_some_and(|b| same_weariness_json(a, b)))
        }
        _ => actual == expected,
    }
}

#[test]
fn weariness_turn_agrees_with_pinned_protection_and_bilateral_balances() {
    let vectors: Value =
        serde_json::from_str(include_str!("p6_wire_w7_weariness_vectors.json")).unwrap();
    assert_eq!(vectors["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let mut mismatches = Vec::new();
    for vector in vectors["vectors"].as_array().unwrap() {
        let input = &vector["input"];
        let mut store = WarWearinessStore::new();
        if !input["prior"].is_null() {
            store.insert("2-3".to_owned(), weariness_state(&input["prior"]));
        }
        let unexpected = WarWearinessPairState {
            war_start: 7.0,
            peak: 0.0,
            stage: 0,
            rejected_offers: 0,
            last_offer_turn: -1.0,
        };
        store.insert("stale".to_owned(), unexpected);
        let shares = Cell::new(0);
        let prices = RefCell::new(Vec::new());
        let giver = RefCell::new(Vec::new());
        let mut paid = Vec::new();
        let mut finalized = Vec::new();
        let env = WearinessTickEnv {
            pair_key: &|a, b| format!("{a}-{b}"),
            war_info: &|a, b| {
                assert_eq!((a, b), (2, 3));
                WearinessWarInfo {
                    war_start: weariness_number(&input["warStart"]),
                    turns_at_war: weariness_number(&input["turns"]),
                    lost_a: weariness_number(&input["lostA"]),
                    lost_b: weariness_number(&input["lostB"]),
                    turns_since_city_change: weariness_number(&input["turns"]),
                }
            },
            share_of: &|_, _| {
                shares.set(shares.get() + 1);
                weariness_number(&input["share"])
            },
            city_count_of: &|_| weariness_number(&input["cities"]),
            price: &|winner, loser| {
                prices.borrow_mut().push((winner, loser));
                WearinessPriceQuote {
                    required_pn: weariness_number(&input["required"]),
                    tolerance_pn: 5.0,
                    balance0: weariness_number(&input["winner0"]),
                    slope: 1.0,
                }
            },
            assets: &|_, _, _| {
                let gold = weariness_number(&input["gold"]);
                vec![PeaceAsset {
                    kind: PeaceAssetKind::Zloto,
                    id: "zloto".to_owned(),
                    amount: gold,
                    pn: gold,
                    forbidden: false,
                }]
            },
            city_cession_ok: &|_, _, _| panic!("nieoczekiwana cesja"),
            battle_pending: false,
        };
        let active_env = WearinessTickEnvV2 {
            base: env,
            loser_balance_for: &|winner, loser, covered| {
                assert_eq!(
                    prices.borrow().last(),
                    Some(&(winner, loser)),
                    "perspektywa dawcy w \"{}\"",
                    vector["id"].as_str().unwrap()
                );
                giver.borrow_mut().push(covered);
                weariness_number(&input["loser0"]) - covered
            },
        };
        let out = run_ai_ai_weariness_turn(
            &mut store,
            200.0,
            &[3, 2],
            &|_, _| true,
            &active_env,
            |loser, winner, plan| paid.push((loser, winner, plan.covered_pn)),
            |loser, winner, lock| finalized.push((loser, winner, lock)),
            |_| {},
        );
        let [out] = out.as_slice() else {
            panic!("{}: jeden wynik pary, otrzymano {out:?}", vector["id"]);
        };
        let action = match out.action {
            WearinessAction::None => "none",
            WearinessAction::MutualPeace => "mutual_peace",
            WearinessAction::OfferAccepted => "offer_accepted",
            WearinessAction::OfferRejected => "offer_rejected",
        };
        let actual = json!({
            "action": action,
            "level": weariness_scalar(out.level),
            "stage": out.stage,
            "covered": out.plan.as_ref().map(|plan| plan.covered_pn),
            "state": store.get("2-3").map(weariness_state_json),
            "stalePurged": !store.contains_key("stale"),
            "calls": {
                "shares": shares.get(),
                "prices": prices.into_inner(),
                "giver": giver.into_inner(),
                "paid": paid,
                "finalized": finalized,
            },
        });
        let expected = &vector["expected"];
        if !same_weariness_json(&actual, expected) {
            mismatches.push(format!("{}: {actual} != {expected}", vector["id"]));
        }
    }
    assert!(mismatches.is_empty(), "{}", mismatches.join("\n"));
}
