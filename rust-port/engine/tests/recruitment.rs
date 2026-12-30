use std::collections::BTreeMap;

use civ_engine::domain::recruitment::{
    self, can_afford_recruitment, canonical_recruitment_costs, recruitment_for, spend_recruitment,
    total_resource_upkeep, RecruitmentError, ResourceStock,
};

fn stock(entries: &[(&str, u32)]) -> ResourceStock {
    entries
        .iter()
        .map(|(resource, amount)| ((*resource).to_owned(), *amount))
        .collect()
}

#[test]
fn canonical_unit_record_keeps_purchase_and_upkeep_separate() {
    let warrior = recruitment_for("Wojownik").expect("canonical warrior");

    // Values from gra/data/units.json (Wojownik: koszt 5, Drewno 13, utrzymanie 1 + Drewno 3).
    // Previously hard-coded 10 / 50 / 10 (see P3-17 audit, Wojownik row).
    // P3-19 runda 3: Wojownik is Epoka Kamień (x1) for cost; gold upkeep is 1 x4 (FALA1 x FALA2,
    // economy-upkeep.ts:976). Former runtime value 1 was the raw JSON without the web x4.
    assert_eq!(warrior.gold_cost, 5);
    assert_eq!(warrior.stock_cost("drewno"), Some(13));
    assert_eq!(warrior.resource_upkeep("drewno"), Some(3));
    assert_eq!(warrior.gold_upkeep, 4);

    // REPIN-DATA-JEDNOSTKI D6 (pin 07d2fbd72): `Konnica` is in the Iron era (x4, previously Bronze x2).
    // Bronze stock 25 -> 100; the Mount type adds horse stock 25 -> 100 (building-stock-cost.ts:368-369,
    // 415-417); Bronze resource upkeep 5 -> 20 (economy-upkeep.ts:784-797). Source: unit-stock-costs.json.
    let cavalry = recruitment_for("Konnica").expect("canonical cavalry");
    assert_eq!(cavalry.stock_cost("braz"), Some(100));
    assert_eq!(cavalry.stock_cost("kon"), Some(100));
    assert_eq!(cavalry.resource_upkeep("braz"), Some(20));

    // Rydwan (woły) is the only Mount exempt from the horse surcharge (building-stock-cost.ts:371).
    // REPIN-DANE-Q1 r2: web 91dc998a - Rydwan (woły) Epoka Kamien, Surowiec Drewno 25 (units.json);
    // stara wartosc Braz 50 dotyczyla pinu edb8fb56. Kon nadal None (wyjatek Mount).
    let ox_chariot = recruitment_for("Rydwan (woły)").expect("canonical ox chariot");
    assert_eq!(ox_chariot.stock_cost("drewno"), Some(25));
    assert_eq!(ox_chariot.stock_cost("kon"), None);
}

#[test]
fn recruitment_affordability_checks_only_the_one_time_purchase_stock() {
    let warrior = recruitment_for("Wojownik").expect("canonical warrior");
    let spearman = recruitment_for("Włócznik").expect("canonical spearman");

    assert!(can_afford_recruitment(&stock(&[("drewno", 13)]), &warrior));
    assert!(!can_afford_recruitment(&stock(&[("drewno", 12)]), &warrior));
    assert!(!can_afford_recruitment(
        &stock(&[("drewno", 57), ("kamien", 999)]),
        &spearman
    ));
    // Włócznik: Epoka Brąz, Surowiec Brąz 25 -> 50 (P3-19 derived table).
    assert!(can_afford_recruitment(&stock(&[("braz", 50)]), &spearman));
    assert!(!can_afford_recruitment(&stock(&[("braz", 49)]), &spearman));
}

#[test]
fn successful_recruitment_spends_purchase_stock_but_not_future_upkeep() {
    let warrior = recruitment_for("Wojownik").expect("canonical warrior");
    let available = stock(&[("drewno", 57), ("zloto", 40)]);

    let result = spend_recruitment(&available, &warrior).expect("purchase is affordable");

    assert_eq!(
        result.remaining_stock,
        stock(&[("drewno", 44), ("zloto", 40)])
    );
    assert_eq!(warrior.resource_upkeep("drewno"), Some(3));
}

#[test]
fn failed_recruitment_is_atomic_and_reports_the_missing_resource() {
    let warrior = recruitment_for("Wojownik").expect("canonical warrior");
    let available = stock(&[("drewno", 12), ("zloto", 40)]);

    assert_eq!(
        spend_recruitment(&available, &warrior),
        Err(RecruitmentError::InsufficientStock {
            resource: "drewno".to_owned(),
            required: 13,
            available: 12,
        })
    );
    assert_eq!(available, stock(&[("drewno", 12), ("zloto", 40)]));
}

#[test]
fn upkeep_totals_are_grouped_by_resource_and_ignore_unknown_units() {
    let total = total_resource_upkeep(&[
        "Wojownik",
        "Wojownik",
        "Włócznik",
        "unit-that-does-not-exist",
    ]);

    // Wojownik x2: Kamień (x1) drewno 3 + 3; Włócznik: Brąz (x2) braz 5 -> 10 (P3-19 derived table).
    assert_eq!(total, stock(&[("braz", 10), ("drewno", 6)]));
}

#[test]
fn canonical_catalog_matches_units_json_for_all_75_rows() {
    let records = civ_engine::data::units_combat::parse_units().expect("units.json parses");
    assert_eq!(records.len(), 75);

    let catalog = canonical_recruitment_costs();
    assert_eq!(catalog.len(), records.len());

    let derived =
        civ_engine::data::derived::parse_unit_stock_costs().expect("derived table parses");
    let derived_units: std::collections::BTreeMap<&str, &civ_engine::data::derived::UnitStockRow> =
        derived
            .wiersze
            .iter()
            .map(|row| (row.jednostka.as_str(), row))
            .collect();

    let gold_file = civ_engine::data::derived::parse_unit_gold_costs().expect("gold table parses");
    let gold_units: std::collections::BTreeMap<&str, &civ_engine::data::derived::UnitGoldRow> =
        gold_file
            .wiersze
            .iter()
            .map(|row| (row.jednostka.as_str(), row))
            .collect();

    for record in &records {
        let unit = recruitment_for(&record.jednostka)
            .unwrap_or_else(|| panic!("missing canonical row {}", record.jednostka));
        let id = record.jednostka.as_str();

        assert_eq!(unit.unit_type, record.typ, "Typ of {id}");
        // P3-19 runda 3: gold cost and gold upkeep are wired from the editable derived table
        // `unit-gold-costs.json` (wiring check only; values are owner-editable).
        let gold_row = gold_units
            .get(id)
            .unwrap_or_else(|| panic!("derived gold row missing for {id}"));
        assert_eq!(
            unit.gold_cost, gold_row.pieniadz_koszt,
            "Pieniądz (koszt) of {id}"
        );
        assert_eq!(
            unit.gold_upkeep, gold_row.utrzymanie_pieniadz_ture,
            "Utrzymanie (Pieniądz/turę) of {id}"
        );

        // P3-19: stock and upkeep are wired from the editable derived table. This checks the
        // wiring only; the numbers are owner-editable and are not recomputed from a formula.
        let row = derived_units
            .get(id)
            .unwrap_or_else(|| panic!("derived row missing for {id}"));
        assert_eq!(unit.stock_cost, row.surowiec, "Surowiec of {id}");
        assert_eq!(
            unit.resource_upkeep, row.utrzymanie_surowiec,
            "Utrzymanie surowiec of {id}"
        );

        assert_eq!(
            unit.super_unit,
            record.super_jednostka == "TAK",
            "Super-jednostka of {id}"
        );
    }
}

#[test]
fn canonical_catalog_contains_all_unit_rows_and_round_trips() {
    let catalog = canonical_recruitment_costs();
    assert_eq!(catalog.len(), 75);

    let ids: std::collections::BTreeSet<_> =
        catalog.iter().map(|unit| unit.unit_id.as_str()).collect();
    assert_eq!(ids.len(), catalog.len());

    let encoded = serde_json::to_string(&catalog).expect("catalog serializes");
    let decoded: Vec<recruitment::UnitRecruitment> =
        serde_json::from_str(&encoded).expect("catalog deserializes");
    assert_eq!(decoded, catalog);
}

#[test]
fn empty_purchase_cost_is_affordable_and_keeps_stock_unchanged() {
    let free = recruitment::UnitRecruitment::new("free", "Swordsman", 0, 0)
        .with_stock_cost("drewno", 0)
        .with_resource_upkeep("drewno", 10);
    let available = BTreeMap::new();

    assert!(can_afford_recruitment(&available, &free));
    let result = spend_recruitment(&available, &free).expect("zero purchase cost");
    assert!(result.remaining_stock.is_empty());
}
