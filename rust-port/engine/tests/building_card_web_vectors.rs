//! R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231: wektory karty budynku z kodu weba na pinie `07d2fbd72`.
//!
//! Vectors: `building_card_web_vectors.json` (generator `building_card_gen_web_vectors.mjs`, calls 1:1 with
//! `buildingAdapter.ts` at the pin). The comparison is exact (bit for bit for numbers) and independent of the JSON key
//! order; the map order (display order of the resources) is checked by a separate test on one building.

use std::collections::BTreeMap;

use civ_engine::domain::building_card_view::{
    building_card_rules, BuildingCardError, BuildingCardQuery,
};
use civ_view_model::{validate_building_card_rules, BuildingCardRulesDto};
use serde_json::Value;

const VECTORS: &str = include_str!("building_card_web_vectors.json");

fn as_map(value: &Value) -> BTreeMap<String, Value> {
    value
        .as_object()
        .expect("expected object")
        .iter()
        .map(|(k, v)| (k.clone(), v.clone()))
        .collect()
}

fn assert_number_map(field: &str, got: &[(String, f64)], expect: &Value) {
    let expect = as_map(expect);
    assert_eq!(got.len(), expect.len(), "{field}: key count");
    for (key, value) in got {
        let want = expect
            .get(key)
            .and_then(Value::as_f64)
            .unwrap_or_else(|| panic!("{field}: missing web key {key}"));
        assert_eq!(*value, want, "{field}[{key}]");
    }
}

fn assert_case(case: &Value, dto: &BuildingCardRulesDto) {
    let exp = &case["expect"];
    let id = case["id"].as_str().unwrap();
    let ctx = format!(
        "{id} L{} hasCity={} pace={} diff={} owner={}",
        case["displayLevel"],
        case["hasCity"],
        case["buildCostPace"],
        case["difficulty"],
        case["ownerId"]
    );
    assert_number_map(
        &format!("{ctx} yieldAtDisplayLevel"),
        &dto.yield_at_display_level.0,
        &exp["yieldAtDisplayLevel"],
    );
    let scale_expect = as_map(&exp["yieldScale"]);
    assert_eq!(
        dto.yield_scale.0.len(),
        scale_expect.len(),
        "{ctx} yieldScale keys"
    );
    for (key, values) in &dto.yield_scale.0 {
        let want: Vec<f64> = scale_expect[key]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_f64().unwrap())
            .collect();
        assert_eq!(values, &want, "{ctx} yieldScale[{key}]");
    }
    assert_eq!(
        dto.zadowolenie_at_display_level,
        exp["zadowolenieAtDisplayLevel"].as_f64(),
        "{ctx} zadowolenieAtDisplayLevel"
    );
    let zad_scale: Vec<f64> = exp["zadowolenieScale"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_f64().unwrap())
        .collect();
    assert_eq!(dto.zadowolenie_scale, zad_scale, "{ctx} zadowolenieScale");
    assert_eq!(
        dto.mnoznik_role.as_deref(),
        exp["mnoznikRole"].as_str(),
        "{ctx} mnoznikRole"
    );
    assert_eq!(
        dto.cumulative_mnoznik,
        exp["cumulativeMnoznik"].as_f64().unwrap(),
        "{ctx} cumulativeMnoznik"
    );
    assert_eq!(
        dto.structural_defense_line.as_deref(),
        exp["structuralDefenseLine"].as_str(),
        "{ctx} structuralDefenseLine"
    );
    assert_eq!(
        dto.work_cost,
        exp["workCost"].as_f64().unwrap(),
        "{ctx} workCost"
    );
    assert_number_map(
        &format!("{ctx} stockCost"),
        &dto.stock_cost.0,
        &exp["stockCost"],
    );
    assert_eq!(
        dto.upkeep_gold,
        exp["upkeepGold"].as_f64().unwrap(),
        "{ctx} upkeepGold"
    );
    assert_number_map(
        &format!("{ctx} upkeepResources"),
        &dto.upkeep_resources.0,
        &exp["upkeepResources"],
    );
    let labels = as_map(&exp["resourceLabels"]);
    assert_eq!(
        dto.resource_labels.0.len(),
        labels.len(),
        "{ctx} resourceLabels keys"
    );
    for (key, label) in &dto.resource_labels.0 {
        assert_eq!(
            Some(label.as_str()),
            labels[key].as_str(),
            "{ctx} resourceLabels[{key}]"
        );
    }
}

#[test]
fn building_card_rules_match_pinned_web_vectors() {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors JSON");
    assert_eq!(file["pin"].as_str(), Some("07d2fbd72"));
    let cases = file["cases"].as_array().expect("cases");
    assert!(
        cases.len() >= 300,
        "vector table too small: {}",
        cases.len()
    );
    for case in cases {
        let level = u32::try_from(case["displayLevel"].as_u64().unwrap()).unwrap();
        let query = BuildingCardQuery {
            building_id: case["id"].as_str().unwrap(),
            display_level: level,
            has_city: case["hasCity"].as_bool().unwrap(),
            owner_id: case["ownerId"].as_i64().unwrap(),
        };
        let dto = building_card_rules(
            query,
            case["civKey"].as_str(),
            case["difficulty"].as_str().unwrap(),
            case["buildCostPace"].as_str().unwrap(),
        )
        .expect("building card rules");
        assert_case(case, &dto);
        validate_building_card_rules(&dto).expect("validator accepts the answer");
    }
}

#[test]
fn stock_and_upkeep_keep_the_web_key_order() {
    // Web: `buildingStockCost` and `buildingResourceUpkeep` iterate over the data keys in file order
    // (`koszt_surowce`: drewno, kamien, cegla; `utrzymanie_surowce` before them). The card lists them in that order.
    let dto = building_card_rules(
        BuildingCardQuery {
            building_id: "spichlerz_ii",
            display_level: 1,
            has_city: true,
            owner_id: 0,
        },
        None,
        "normal",
        "niski",
    )
    .unwrap();
    let stock: Vec<&str> = dto.stock_cost.0.iter().map(|(k, _)| k.as_str()).collect();
    assert_eq!(stock, vec!["drewno", "kamien", "cegla"]);
    let upkeep: Vec<&str> = dto
        .upkeep_resources
        .0
        .iter()
        .map(|(k, _)| k.as_str())
        .collect();
    assert_eq!(upkeep, vec!["ceramika", "drewno", "kamien", "cegla"]);
    let json = serde_json::to_string(&dto).unwrap();
    assert!(json.find("\"drewno\"").unwrap() < json.find("\"kamien\"").unwrap());
}

#[test]
fn answer_has_no_gap_and_round_trips_through_json() {
    let dto = building_card_rules(
        BuildingCardQuery {
            building_id: "koszary",
            display_level: 2,
            has_city: true,
            owner_id: 0,
        },
        None,
        "hard",
        "wysoki",
    )
    .unwrap();
    assert!(
        dto.gaps.is_empty(),
        "every web card field is carried by the engine"
    );
    let json = serde_json::to_string(&dto).unwrap();
    let back: BuildingCardRulesDto = serde_json::from_str(&json).unwrap();
    assert_eq!(back, dto);
}

#[test]
fn unknown_building_and_unknown_setting_are_rejected() {
    let unknown = building_card_rules(
        BuildingCardQuery {
            building_id: "nie_ma_takiego",
            display_level: 1,
            has_city: false,
            owner_id: 0,
        },
        None,
        "normal",
        "niski",
    );
    assert_eq!(
        unknown,
        Err(BuildingCardError::UnknownBuilding(
            "nie_ma_takiego".to_owned()
        ))
    );
    let bad_difficulty = building_card_rules(
        BuildingCardQuery {
            building_id: "koszary",
            display_level: 1,
            has_city: true,
            owner_id: 0,
        },
        None,
        "impossible",
        "niski",
    );
    assert!(matches!(
        bad_difficulty,
        Err(BuildingCardError::UnknownSetting(_))
    ));
}

#[test]
fn civ_building_cost_premium_changes_the_work_cost_only_for_its_civ() {
    // Web: `civBonusyForOwnerId` -> `buildingWorkCost` reads `prod_koszt_budynku_proc`. 'rzymianie' has 0.2 (koszary
    // 50 -> 40); 'zulusi' has no building-cost parameter (unit cost and recruitment only), so it stays at the neutral 50.
    // Removing the premium from the civ bonus list makes this test fail.
    let query = BuildingCardQuery {
        building_id: "koszary",
        display_level: 1,
        has_city: true,
        owner_id: 0,
    };
    let neutral = building_card_rules(query, None, "normal", "niski").unwrap();
    let rome = building_card_rules(query, Some("rzymianie"), "normal", "niski").unwrap();
    let zulu = building_card_rules(query, Some("zulusi"), "normal", "niski").unwrap();
    assert_eq!(neutral.work_cost, 50.0);
    assert_eq!(rome.work_cost, 40.0);
    assert_eq!(zulu.work_cost, neutral.work_cost);
    let unknown =
        building_card_rules(query, Some("nie_ma_takiej_cywilizacji"), "normal", "niski").unwrap();
    assert_eq!(unknown.work_cost, neutral.work_cost);
}
