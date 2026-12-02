use civ_engine::domain::diplomacy::{CityResourceState, ValueCatalog};
use civ_engine::domain::diplomacy_multiwar_peace::{
    plan_escalated_peace_payment, plan_peace_payment, PeaceAsset, PeaceAssetKind, PeaceHistogram,
    PeacePaymentPlan,
};
use civ_engine::domain::diplomacy_peace_payment_assets::liquid_peace_payment_assets;
use civ_engine::domain::PlayerId;
use serde_json::Value;

const FIXTURE: &str = include_str!("p6_w7_liquid_payment_assets_data/liquid-payment.json");

fn fixture_assets(rows: &Value) -> Vec<PeaceAsset> {
    rows.as_array()
        .unwrap()
        .iter()
        .map(|row| PeaceAsset {
            kind: match row["kind"].as_str().unwrap() {
                "zloto" => PeaceAssetKind::Zloto,
                "surowiec_ilosc" => PeaceAssetKind::SurowiecIlosc,
                kind => panic!("unexpected liquid asset kind {kind}"),
            },
            id: row["id"].as_str().unwrap().to_owned(),
            amount: row["amount"].as_f64().unwrap(),
            pn: row["pn"].as_f64().unwrap(),
            forbidden: false,
        })
        .collect()
}

#[test]
fn liquid_payment_assets_and_plans_match_current_web_pin() {
    let vectors: Value = serde_json::from_str(FIXTURE).unwrap();
    let catalog = ValueCatalog::default();
    for row in vectors["cases"].as_array().unwrap() {
        let context = row["id"].as_str().unwrap();
        let owner = PlayerId::new(row["ownerId"].as_u64().unwrap());
        let cities: Vec<_> = row["cities"]
            .as_array()
            .unwrap()
            .iter()
            .map(|city| {
                let id = city["id"].as_str().unwrap();
                let owner = PlayerId::new(city["ownerId"].as_u64().unwrap());
                let mut typed = CityResourceState::new(id, owner);
                if let Some(stock) = city["surowce"].as_object() {
                    typed.resources = stock
                        .iter()
                        .map(|(key, value)| (key.clone(), value.as_f64().unwrap()))
                        .collect();
                }
                typed
            })
            .collect();
        let treasury = row["resolvedTreasury"].as_f64().unwrap();
        let assets = liquid_peace_payment_assets(owner, treasury, &cities, &catalog);
        assert_eq!(assets, fixture_assets(&row["assets"]), "{context}: assets");

        let plan = &row["plan"];
        let expected = PeacePaymentPlan {
            items: fixture_assets(&plan["items"]),
            covered_pn: plan["covered"].as_f64().unwrap(),
            shortfall_pn: plan["shortfall"].as_f64().unwrap(),
            full: plan["full"].as_bool().unwrap(),
            histogram: PeaceHistogram {
                zloto: plan["hist"][0].as_i64().unwrap(),
                surowiec_ilosc: plan["hist"][1].as_i64().unwrap(),
                miasto: plan["hist"][2].as_i64().unwrap(),
            },
        };
        let demand = row["demand"].as_f64().unwrap();
        assert_eq!(plan_peace_payment(demand, &assets), expected, "{context}");
        assert_eq!(
            plan_escalated_peace_payment(demand, &assets, 0.0),
            expected,
            "{context}: weariness"
        );
    }
}
