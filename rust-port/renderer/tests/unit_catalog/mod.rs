//! The units of the scenes `unit_set_a` to `unit_set_e`, shared by the scenes
//! (`tests/gpu_web_compare/unit_sets.rs`) and the data test (`tests/unit_catalog.rs`).
//!
//! The list is written out, so that a new unit moves no other one, and the data
//! test compares it with `units.json` of the engine: a unit without a scene fails.

#![allow(dead_code)]

/// Columns and rows of the patch of hexes of one scene.
pub const COLUMNS: usize = 4;
pub const ROWS: usize = 4;

/// Unit types (`units.json` `Jednostka`, the type ids of the map; `Osadnik` and
/// `Robotnik` are the civilians without a row there), one kind of unit per scene
/// where possible. The first four stand in the back row, about 1.6 times smaller than the
/// front one, where the stat plate leaves the whole model visible: machines whose owner
/// colour is at the top stand there, units told apart by a few pixels do not.
pub const UNIT_SETS: [(&str, &[&str]); 5] = [
    (
        "unit_set_a",
        &[
            "Wojownik",
            "Wojownik z mieczem i tarcz\u{105}",
            "Wojownik myke\u{144}ski",
            "Wojownik Sherden",
            "Wojownik z khopesh",
            "Wojownik z \u{17c}elaznym khopesh",
            "Halabardnik Shang",
            "Gaesatae",
            "Soldurii",
            "Miecznik galijski",
            "Berserker germa\u{144}ski",
            "Dru\u{17c}ynnik",
            "Garnizon Harappy",
            "Gwardia hetycka",
            "Gwardia Ishtar",
            "Wojownik babilo\u{144}ski",
        ],
    ),
    (
        "unit_set_b",
        &[
            "Piechota neobabilo\u{144}ska",
            "Tyrski miecznik",
            "Wojownik fenicki",
            "Gwardia Tyre\u{144}ska",
            "W\u{142}\u{f3}cznik",
            "Impi",
            "iButho z iklwa",
            "W\u{142}\u{f3}cznik sumeryjski",
            "Mur tarcz (Sargonid)",
            "Wojownik szekelesz",
            "Stra\u{17c}nik bram Harappy",
            "Piechota induska",
            "Piechota hetycka",
            "Thorakites",
            "Falanga",
            "Hastati",
        ],
    ),
    (
        "unit_set_c",
        &[
            "Hieros Lochos (\u{15a}wi\u{119}ty Zast\u{119}p)",
            "Triari",
            "Evocati",
            "Hu Ben Wei (Gwardia Tygrysa)",
            "uThulwana (Bia\u{142}e Tarcze)",
            "Kr\u{f3}lewska Gwardia",
            "Med\u{17c}aj (Gwardia Faraona)",
            "Gwardia Kr\u{f3}lewska Sumeru",
            "Wojownik germa\u{144}ski",
            "Wojownik z maczug\u{105} (Chaska)",
            "Gwardzista z champi",
            "Wojownik z toporem",
            "Wojownik tyrre\u{144}ski",
            "Zwiadowca",
            "Osadnik",
            "Robotnik",
        ],
    ),
    (
        "unit_set_d",
        &[
            "\u{141}ucznik asyryjski",
            "Taran okuty",
            "Katapulta",
            "Wie\u{17c}a obl\u{119}\u{17c}nicza",
            "Taran",
            "Oszczepnik",
            "Oszczepnik Zulu (Izijula)",
            "Procarz",
            "Procarz (Huaracoc)",
            "Oszczepnik (Est\u{f3}lica)",
            "\u{141}ucznik",
            "\u{141}ucznik akadyjski",
            "\u{141}ucznik egipski",
            "\u{141}ucznik nubijski",
            "\u{141}ucznik sumeryjski",
        ],
    ),
    (
        "unit_set_e",
        &[
            "Rydwan konny",
            "Rydwan Kapadokijski",
            "Konnica",
            "Je\u{17a}dziec chi\u{144}ski",
            "Rydwan (wo\u{142}y)",
            "Konnica \u{142}ucznicza asyryjska",
            "Konnica lancowa asyryjska",
            "Galera",
            "Rydwan sumeryjski",
            "Rydwan Shang",
            "Rydwan egipski",
            "Rydwan celtycki",
            "Je\u{17a}dziec z oszczepami",
            "Rydwan myke\u{144}ski",
        ],
    ),
];

/// One unit of `tests/fixtures/unit_catalog/unit_catalog.json`: the model the web
/// map builds for it at the pin.
pub fn web_units() -> Vec<serde_json::Value> {
    catalog()["units"].as_array().expect("units").clone()
}

/// The whole reference file.
pub fn catalog() -> serde_json::Value {
    let text = include_str!("../fixtures/unit_catalog/unit_catalog.json");
    serde_json::from_str(text).expect("unit_catalog.json")
}

/// `categoryOf` of the web for `type_id`.
pub fn web_category(units: &[serde_json::Value], type_id: &str) -> String {
    let row = units.iter().find(|u| u["pl"] == type_id);
    let row = row.unwrap_or_else(|| panic!("{type_id}: not in unit_catalog.json"));
    row["category"].as_str().expect("category").to_owned()
}
