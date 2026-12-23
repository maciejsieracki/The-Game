//! R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223 (K1): the map unit model by type, era
//! and culture, against the web table (pin `07d2fbd72`).
//!
//! Web rule (`gra/src/render/units.ts` at `07d2fbd72`):
//! - the map token is `buildUnitModel(cat, ownerColor, typeId)`
//!   (`units.ts:6139,6157`), `cat` = `categoryOf` (`units/setup.ts:239`);
//! - the model follows the unit NAME, "NOT by epoch/category"
//!   (`units.ts:1101-1106`): there is no era input, the era of a model is the
//!   `Epoka` of its `units.json` row;
//! - the culture overlay comes from the name (`cultureFromName`,
//!   `units.ts:1016-1036`), the owner only tints (`ownerColor`,
//!   `units.ts:239-252`).
//!
//! The web rows (`Epoka`, `Kultura`, `categoryOf`) are the `records` of
//! `tests/fixtures/unit_core/unit_core.json` (generated from the pin).

#[path = "unit_core_json.rs"]
mod json;

use civ_renderer::models::unit_core::routing::Culture;
use civ_renderer::models::unit_core::{build_model, legacy_route, model_for, Base, UnitTypeId};
use json::fixture;
use std::collections::{BTreeMap, BTreeSet};

/// `(Epoka, Jednostka, categoryOf, expected builder, expected culture)` of the
/// units shown by the `units_era` / `units_era_b` / `units_era_c` web_compare
/// scenes (`tests/gpu_web_compare.rs` `UNITS_ERA*`). Builders: the named web
/// functions reached by `buildNamedUnit` (`units.ts:1500-1790`), the super
/// branch (`units.ts:1094-1126`, `SUPER_Z_MODELEM_NAZWANYM` `:1083-1084`,
/// `buildSuperUnit` `:4815`).
const ERA_TABLE: [(&str, &str, &str, Base, Culture); 12] = [
    (
        "Kamie\u{144}",
        "Wojownik",
        "miecznik",
        Base::WojownikOpus5,
        Culture::Neutral,
    ),
    (
        "Kamie\u{144}",
        "\u{141}ucznik egipski",
        "lucznik",
        Base::EgyptianArcher,
        Culture::Neutral,
    ),
    (
        "Kamie\u{144}",
        "Oszczepnik Zulu (Izijula)",
        "oszczepnik",
        Base::ZuluJavelineer,
        Culture::Neutral,
    ),
    (
        "Kamie\u{144}",
        "Taran",
        "obleznicza",
        Base::BatteringRam,
        Culture::Neutral,
    ),
    (
        "Br\u{105}z",
        "W\u{142}\u{f3}cznik",
        "wlocznik",
        Base::WlocznikBrazOpus5,
        Culture::Neutral,
    ),
    (
        "Br\u{105}z",
        "Rydwan egipski",
        "rydwan",
        Base::EgyptianChariot,
        Culture::Neutral,
    ),
    (
        "Br\u{105}z",
        "Hu Ben Wei (Gwardia Tygrysa)",
        "super",
        Base::HuBenWei,
        Culture::Neutral,
    ),
    (
        "Br\u{105}z",
        "Wojownik myke\u{144}ski",
        "miecznik",
        Base::MycenaeanWarrior,
        Culture::Neutral,
    ),
    (
        "\u{17b}elazo",
        "Falanga",
        "falanga",
        Base::Falangita,
        Culture::Neutral,
    ),
    (
        "\u{17b}elazo",
        "Hastati",
        "legionista",
        Base::HastatiOpus5,
        Culture::Neutral,
    ),
    (
        "\u{17b}elazo",
        "Katapulta",
        "obleznicza",
        Base::Catapult,
        Culture::Neutral,
    ),
    (
        "\u{17b}elazo",
        "Evocati",
        "super",
        Base::SuperRome,
        Culture::Neutral,
    ),
];

struct Row {
    pl: String,
    category: String,
    era: Option<String>,
}

fn rows() -> Vec<Row> {
    fixture()
        .at("records")
        .arr()
        .iter()
        .map(|r| Row {
            pl: r.at("pl").s().to_owned(),
            category: r.at("category").s().to_owned(),
            era: r
                .get("epoka")
                .filter(|e| !e.is_null())
                .map(|e| e.s().to_owned()),
        })
        .collect()
}

#[test]
fn era_table_matches_the_web_rows_and_routing() {
    let rows = rows();
    for (era, pl, cat, base, culture) in ERA_TABLE {
        let row = rows
            .iter()
            .find(|r| r.pl == pl)
            .unwrap_or_else(|| panic!("{pl}: not a units.json row"));
        assert_eq!(row.era.as_deref(), Some(era), "{pl}: Epoka");
        assert_eq!(row.category, cat, "{pl}: categoryOf");
        let id = model_for(&UnitTypeId::new(pl)).expect("in the rule table");
        assert_eq!((id.base, id.culture), (base, culture), "{pl}: model");
        assert_eq!(
            id,
            legacy_route(cat, Some(pl)),
            "{pl}: = buildUnitModel(cat, _, name)"
        );
        build_model(id, 0x00d0_3030).unwrap_or_else(|e| panic!("{pl}: {e:?}"));
    }
}

#[test]
fn every_era_has_its_own_models_and_era_is_never_an_input() {
    // Every units.json row: the type routes to the web model (name-driven,
    // `units.ts:1101-1106`), independent of the era it sits in.
    let mut by_era: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
    let mut models_by_era: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
    for r in rows() {
        let id = model_for(&UnitTypeId::new(r.pl.as_str())).expect("in the rule table");
        assert_eq!(id, legacy_route(&r.category, Some(&r.pl)), "{}", r.pl);
        let Some(era) = r.era else { continue };
        by_era.entry(era.clone()).or_default().insert(r.pl.clone());
        models_by_era
            .entry(era)
            .or_default()
            .insert(format!("{id:?}"));
    }
    let eras: Vec<&str> = by_era.keys().map(String::as_str).collect();
    assert_eq!(
        eras,
        ["Br\u{105}z", "Kamie\u{144}", "\u{17b}elazo"],
        "the three web eras"
    );
    // Within one era every type has its own model (D-MOD-9 = A), so the era
    // scenes can tell each unit apart.
    for (era, types) in &by_era {
        assert_eq!(
            types.len(),
            models_by_era[era].len(),
            "{era}: one model per type"
        );
    }
    // The base warrior line changes model with the era (Kamień → Brąz →
    // Żelazo), as the web rows do.
    let warrior = |pl: &str| model_for(&UnitTypeId::new(pl)).unwrap().base;
    let line = [
        warrior("Wojownik"),
        warrior("Wojownik z mieczem i tarcz\u{105}"),
        warrior("Miecznik galijski"),
    ];
    assert!(line[0] != line[1] && line[1] != line[2] && line[0] != line[2]);
}

#[test]
fn culture_follows_the_name_not_the_owner() {
    // `cultureFromName` (`units.ts:1016-1036`) on the era scene units: the
    // culture is part of the type's model, the owner is not an input of
    // `model_for` at all (only the tint at build time).
    use civ_renderer::models::unit_core::routing::culture_from_name;
    let cases = [
        ("Hu Ben Wei (Gwardia Tygrysa)", Culture::Chiny),
        ("Oszczepnik Zulu (Izijula)", Culture::Zulu),
        ("Evocati", Culture::Rzym),
        ("Hastati", Culture::Rzym),
        ("Falanga", Culture::Grecja),
        ("\u{141}ucznik egipski", Culture::Egipt),
        ("Wojownik", Culture::Neutral),
    ];
    for (pl, c) in cases {
        assert_eq!(culture_from_name(Some(pl)), c, "{pl}");
    }
}
