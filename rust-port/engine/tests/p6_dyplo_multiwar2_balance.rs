//! R-RUSTPORT-P6-DYPLOMACJA-MULTIWAR-2-Q1 (runda 5, domkniecie wyceny `price` z webu): `balanceFor`,
//! `requiredPn` i `tolerancePn` z `price(winner, loser)` (main.ts) zgodne z URUCHOMIONYM webem.
//! Wektory: `tests/p6_dyplo_multiwar2_balance_data/balance.json`, generator
//! `dyspozycje/autobot/runs/R-RUSTPORT-P6-DYPLOMACJA-MULTIWAR-2-Q1/gen-balance.mts`
//! (origin/main 5dd53e60f, `peaceOfferAiOwnBilans` / `peaceOfferAiRequestPn` / `aiOfferPwSurplusTolerance`).
//! Pokrycie: bazy {0,-10,1,2,333,500,1000,2000,500=pokoj}, relacje -50..300 (w tym granice clamp +-90 i 100),
//! trzy trudnosci, pokrycie {0,1,5.5,100,777.25,-3,1234}.
//! Runda 5 (domkniecie zarzutu FC): dodane bazy +Infinity/-Infinity/NaN i relacja NaN (3276 wektorow z weba).
//! Wartosci nieskonczone sa zapisane jako stringi "Infinity"/"-Infinity"/"NaN" (JSON.stringify daje null).

use civ_engine::domain::diplomacy_ai_forced_peace::{
    is_ai_ai_peace_balance_allowed, PeaceBalanceShape, AI_AI_PEACE_MIN_BALANCE,
};
use civ_engine::domain::diplomacy_war_weariness_tick::*;
use serde_json::Value;

const BALANCE: &str = include_str!("p6_dyplo_multiwar2_balance_data/balance.json");
const QUOTE_TO_FIXED: &str = include_str!("p6_dyplo_multiwar2_balance_data/quote-to-fixed.json");

fn num(v: &Value) -> f64 {
    match v {
        Value::Number(n) => n.as_f64().expect("liczba"),
        Value::String(s) => match s.as_str() {
            "-0" => -0.0,
            "NaN" => f64::NAN,
            "Infinity" => f64::INFINITY,
            "-Infinity" => f64::NEG_INFINITY,
            other => panic!("nieznana liczba {other}"),
        },
        other => panic!("oczekiwano liczby, jest {other}"),
    }
}

fn difficulty(s: &str) -> WebDifficulty {
    match s {
        "easy" => WebDifficulty::Easy,
        "normal" => WebDifficulty::Normal,
        "hard" => WebDifficulty::Hard,
        other => panic!("nieznana trudnosc {other}"),
    }
}

fn same(actual: f64, expected: f64, ctx: &str) {
    let ok = (actual.is_nan() && expected.is_nan()) || actual == expected;
    assert!(ok, "{ctx}: rust={actual} web={expected}");
}

#[test]
fn quote_to_fixed_matches_current_web_pin() {
    let vectors: Value = serde_json::from_str(QUOTE_TO_FIXED).unwrap();
    let quote = &vectors["quote"];
    let base = num(&quote["base"]);
    let relation = num(&quote["total"]);
    assert_eq!(web_rel_mod_pct(relation), num(&quote["modifier"]));
    assert_eq!(
        web_effective_treaty_pn_required(base, relation),
        num(&quote["effective"])
    );

    let price = PeacePriceQuote::from_web_ai_ai(
        base,
        relation,
        difficulty(quote["effectiveDifficulty"].as_str().unwrap()),
    );
    assert_eq!(price.required_pn, num(&quote["required"]));
    assert_eq!(price.tolerance_pn, num(&quote["tolerance"]));
    assert_eq!(AI_AI_PEACE_MIN_BALANCE, num(&quote["minBalance"]));
    for point in quote["points"].as_array().unwrap() {
        let covered = num(&point["covered"]);
        let receiver = price.balance_for(covered);
        // These integer vectors use the symmetric relation and opposite cash flow.
        let payer = web_balance_for(base, relation, -covered);
        assert_eq!(receiver, num(&point["receiver"]), "receiver at {covered}");
        assert_eq!(payer, num(&point["payer"]), "payer at {covered}");
        assert_eq!(
            is_ai_ai_peace_balance_allowed(receiver, Some(payer), AI_AI_PEACE_MIN_BALANCE),
            point["allowed"].as_bool().unwrap(),
            "balance gate at {covered}"
        );
    }

    for point in vectors["modifiers"].as_array().unwrap() {
        let total = num(&point["total"]);
        let expected = num(&point["modifier"]);
        let actual = web_rel_mod_pct(total);
        if expected.is_nan() {
            assert!(actual.is_nan(), "relation total {total}");
        } else {
            assert_eq!(
                actual.to_bits(),
                expected.to_bits(),
                "relation total {total}"
            );
        }
    }
}

#[test]
fn balance_required_and_tolerance_match_web_vectors() {
    let doc: Value = serde_json::from_str(BALANCE).unwrap();
    assert_eq!(
        num(&doc["pokojBase"]),
        500.0,
        "baza pokoju z acceptance-points.json"
    );
    let rows = doc["rows"].as_array().unwrap();
    assert_eq!(rows.len(), 3276, "liczba wektorow");
    for r in rows {
        let base = num(&r["base"]);
        let rel = num(&r["rel"]);
        let d = difficulty(r["diff"].as_str().unwrap());
        let cov = num(&r["cov"]);
        let ctx = format!("base={base} rel={rel} diff={d:?} cov={cov}");
        // Funkcje czyste (port 1:1 `peaceOfferAiOwnBilans` / `peaceOfferAiRequestPn`), bez posrednictwa wyceny.
        same(
            web_balance_for(base, rel, cov),
            num(&r["balance"]),
            &format!("web_balance_for {ctx}"),
        );
        same(
            web_required_pn(base, rel, d),
            num(&r["required"]),
            &format!("web_required_pn {ctx}"),
        );
        let q = PeacePriceQuote::from_web(base, rel, d);
        // Postac liniowa wyceny z modulu pokoju AI (`PeaceBalanceShape::Linear`) = closure weba.
        let shape = PeaceBalanceShape::Linear {
            balance0: q.balance0,
            slope: q.slope,
        };
        same(
            shape.balance_for(cov),
            num(&r["balance"]),
            &format!("PeaceBalanceShape::Linear {ctx}"),
        );
        same(
            q.balance_for(cov),
            num(&r["balance"]),
            &format!("balanceFor {ctx}"),
        );
        same(
            q.balance_for(0.0),
            num(&r["balance0"]),
            &format!("balanceFor(0) {ctx}"),
        );
        same(
            q.required_pn,
            num(&r["required"]),
            &format!("requiredPn {ctx}"),
        );
        same(
            q.tolerance_pn,
            num(&r["tol"]),
            &format!("tolerancePn {ctx}"),
        );
    }
}

#[test]
fn zero_base_is_constant_zero_balance_even_for_nan_coverage() {
    // Web: `if (basePn <= 0) return 0` - stala 0 niezaleznie od pokrycia.
    let q = PeacePriceQuote::from_web(0.0, 100.0, WebDifficulty::Normal);
    assert_eq!(q.balance_for(777.0), 0.0);
    assert_eq!(q.balance_for(f64::NAN), 0.0);
    assert_eq!(q.required_pn, 0.0);
}

#[test]
fn easy_difficulty_targets_no_required_pn_and_infinite_tolerance() {
    let q = PeacePriceQuote::from_web(500.0, 0.0, WebDifficulty::Easy);
    assert_eq!(q.required_pn, 0.0);
    assert!(q.tolerance_pn.is_infinite() && q.tolerance_pn > 0.0);
}

#[test]
fn non_finite_base_matches_web_rules() {
    // Web (origin/main 5dd53e60f, peaceOfferAiRequestPn): Lagodny nie celuje w zero bilansu -> 0 nawet dla bazy
    // +Infinity / NaN. Normalny/Trudny: bilans = Infinity-Infinity = NaN -> requiredPn = NaN (NIE 0).
    // Zabija mutant `||`->`&&` w web_required_pn (L117): dla Lagodnego zwracal wtedy NaN.
    assert_eq!(
        web_required_pn(f64::INFINITY, 0.0, WebDifficulty::Easy),
        0.0
    );
    assert_eq!(
        web_required_pn(f64::INFINITY, 100.0, WebDifficulty::Easy),
        0.0
    );
    assert_eq!(web_required_pn(f64::NAN, 0.0, WebDifficulty::Easy), 0.0);
    assert_eq!(web_required_pn(f64::NAN, 100.0, WebDifficulty::Easy), 0.0);
    assert!(web_required_pn(f64::INFINITY, 0.0, WebDifficulty::Normal).is_nan());
    assert!(web_required_pn(f64::INFINITY, 0.0, WebDifficulty::Hard).is_nan());
    assert!(web_required_pn(f64::NAN, 0.0, WebDifficulty::Normal).is_nan());
    for d in [
        WebDifficulty::Easy,
        WebDifficulty::Normal,
        WebDifficulty::Hard,
    ] {
        assert_eq!(web_required_pn(f64::NEG_INFINITY, 0.0, d), 0.0);
    }
    assert_eq!(web_pw_surplus_tolerance(WebDifficulty::Easy), f64::INFINITY);
}

#[test]
fn balance_slope_is_one_for_positive_base() {
    // Bilans AI jest przesunieciem o pokrycie: N-1 / N / N+1 wokol typowej wartosci.
    let q = PeacePriceQuote::from_web(500.0, 100.0, WebDifficulty::Normal);
    let b0 = q.balance_for(0.0);
    assert_eq!(q.balance_for(9.0) - b0, 9.0);
    assert_eq!(q.balance_for(10.0) - b0, 10.0);
    assert_eq!(q.balance_for(11.0) - b0, 11.0);
}
