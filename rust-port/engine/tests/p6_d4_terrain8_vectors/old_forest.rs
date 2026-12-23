//! Expected form of a state saved before R-CLAUDE-D4-TERENY-8-20261223: the only difference is the forest,
//! a web overlay (`types/hex.ts` `Nakladka.Las`), which the old saves held as the terrain `"Forest"`.
#![allow(dead_code)]

use serde_json::Value;

/// The old JSON with every `"Forest"` tile as plains with the forest overlay.
pub fn migrated(old: &str) -> Value {
    let mut state: Value = serde_json::from_str(old).expect("json");
    let mut forests = 0;
    for tile in state["map"]["tiles"].as_array_mut().expect("tiles") {
        if tile["terrain"] == "Forest" {
            tile["terrain"] = "Plains".into();
            tile["forest"] = true.into();
            forests += 1;
        }
    }
    assert!(forests > 0, "the old state has a forest");
    state
}

/// [`migrated`] as text for a file with sorted keys (`to_string_pretty` of a `Value`).
pub fn migrated_sorted_text(old: &str) -> String {
    let old = old.trim_end_matches('\n');
    let value: Value = serde_json::from_str(old).expect("json");
    assert_eq!(serde_json::to_string_pretty(&value).expect("pretty"), old);
    serde_json::to_string_pretty(&migrated(old)).expect("pretty")
}

/// [`migrated`] as text for a pretty file in struct field order.
pub fn migrated_struct_text(old: &str) -> String {
    old.trim_end_matches('\n').replace(
        "\"terrain\": \"Forest\",\n",
        "\"terrain\": \"Plains\",\n        \"forest\": true,\n",
    )
}
