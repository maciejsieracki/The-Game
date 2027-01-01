//! R-CLAUDE-P3-DANE-PIN: the `data/*.json` files must not drift from web pin `07d2fbd72` beyond the exception list.
//!
//! The manifest (`p3_dane_pin/manifest.json`) is built from `git show` of the pin by `p3_dane_pin/gen_manifest.py`
//! (`--check` verifies that the manifest matches the pin and the files). Exceptions: the `id` layer in `resources`,
//! `society-params` and `tech` (field paths are in the manifest) and 12 files with no counterpart in `data/` (`missing`);
//! five of them have tables in `data/derived/`, and those are compared value by value (`derived`).

use serde_json::Value;
use std::path::Path;

const MANIFEST: &str = include_str!("p3_dane_pin/manifest.json");

fn fnv1a(data: &[u8]) -> String {
    let h = data.iter().fold(0xCBF2_9CE4_8422_2325_u64, |h, b| {
        (h ^ u64::from(*b)).wrapping_mul(0x0100_0000_01B3)
    });
    format!("{h:016x}")
}

/// Canonical form as in the generator: sorted keys, no spaces.
fn canonical(v: &Value, out: &mut String) {
    match v {
        Value::Object(map) => {
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort();
            out.push('{');
            for (i, k) in keys.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                out.push_str(&serde_json::to_string(k).expect("key"));
                out.push(':');
                canonical(&map[k.as_str()], out);
            }
            out.push('}');
        }
        Value::Array(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                canonical(item, out);
            }
            out.push(']');
        }
        other => out.push_str(&serde_json::to_string(other).expect("scalar")),
    }
}

/// Removes the port field `.../key` given by a JSON Pointer path; a missing field is an error.
fn remove_port_id(root: &mut Value, pointer: &str) {
    let (parent, key) = pointer.rsplit_once('/').expect("sciezka");
    let target = root
        .pointer_mut(parent)
        .and_then(Value::as_object_mut)
        .unwrap_or_else(|| panic!("brak obiektu {parent}"));
    assert!(target.remove(key).is_some(), "brak pola portu {pointer}");
}

/// Usuwa komentarze (`_*`) oraz `opis`/`sekcja`, jak `values_only` w generatorze.
fn values_only(v: &mut Value) {
    match v {
        Value::Object(map) => {
            map.retain(|k, _| !k.starts_with('_') && k != "opis" && k != "sekcja");
            map.values_mut().for_each(values_only);
        }
        Value::Array(items) => items.iter_mut().for_each(values_only),
        _ => {}
    }
}

#[test]
fn engine_data_matches_the_web_pin_except_listed_exceptions() {
    let manifest: Value = serde_json::from_str(MANIFEST).expect("manifest");
    assert_eq!(manifest["pin"], "07d2fbd72");
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("data");
    let files = manifest["files"].as_object().expect("files");
    let missing = manifest["missing"].as_array().expect("missing");
    assert_eq!(
        files.len() + missing.len(),
        usize::try_from(manifest["pin_json_count"].as_u64().expect("count")).expect("count")
    );
    for name in missing {
        let name = name.as_str().expect("name");
        assert!(!data.join(name).exists(), "{name}: dopisz do manifestu");
    }
    for (name, hash) in manifest["derived"].as_object().expect("derived") {
        let raw = std::fs::read(data.join("derived").join(name))
            .unwrap_or_else(|e| panic!("derived/{name}: {e}"));
        let mut value: Value = serde_json::from_slice(&raw).expect("json");
        values_only(&mut value);
        let mut text = String::new();
        canonical(&value, &mut text);
        assert_eq!(
            fnv1a(text.as_bytes()),
            hash.as_str().expect("hash"),
            "derived/{name}: rozjazd wartosci z pinem"
        );
    }
    for (name, rule) in files {
        let raw = std::fs::read(data.join(name)).unwrap_or_else(|e| panic!("{name}: {e}"));
        if let Some(hash) = rule.get("bytes") {
            assert_eq!(
                fnv1a(&raw),
                hash.as_str().expect("hash"),
                "{name}: rozjazd z pinem"
            );
        } else {
            let mut value: Value = serde_json::from_slice(&raw).expect("json");
            for pointer in rule["port_ids"].as_array().expect("port_ids") {
                remove_port_id(&mut value, pointer.as_str().expect("pointer"));
            }
            let mut text = String::new();
            canonical(&value, &mut text);
            assert_eq!(
                fnv1a(text.as_bytes()),
                rule["canonical"].as_str().expect("hash"),
                "{name}: rozjazd z pinem poza polami id"
            );
        }
    }
}
