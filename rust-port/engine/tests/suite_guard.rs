//! Strażnik rejestracji testów silnika (D5 TESTY-ENGINE-BINARKI, K6).
//!
//! Każdy plik `tests/*.rs` musi być albo samodzielnym celem `[[test]]` w
//! Cargo.toml, albo modułem jednej z grup `tests/suites/gNN.rs`
//! (`#[path = "../<plik>.rs"]`). Plik bez rejestracji, rejestracja wskazująca
//! brakujący plik i grupa bez celu w Cargo.toml czerwienią ten test.
//! Naprawa: `python3 tests/suites/generate.py` z katalogu rust-port/engine.

use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::Path;

const FIX: &str = "naprawa: python3 tests/suites/generate.py (z katalogu rust-port/engine)";

/// Stan rejestracji odczytany z drzewa plików i Cargo.toml.
#[derive(Debug, Default, Clone)]
struct Layout {
    /// Stemy plików `tests/*.rs` (bez podkatalogów).
    top_level: BTreeSet<String>,
    /// Ścieżki z sekcji `[[test]]`, np. `tests/ai_turn.rs`, `tests/suites/g01.rs`.
    cargo_paths: BTreeSet<String>,
    /// Ścieżka grupy (`tests/suites/g01.rs`) -> stemy jej modułów.
    group_members: BTreeMap<String, BTreeSet<String>>,
}

fn check(layout: &Layout) -> Result<(), String> {
    let mut problems: Vec<String> = Vec::new();

    let standalone: BTreeSet<String> = layout
        .cargo_paths
        .iter()
        .filter_map(|p| p.strip_prefix("tests/")?.strip_suffix(".rs"))
        .filter(|s| !s.contains('/'))
        .map(str::to_owned)
        .collect();
    let grouped: BTreeSet<String> = layout.group_members.values().flatten().cloned().collect();

    for stem in &layout.top_level {
        let is_standalone = standalone.contains(stem);
        let is_grouped = grouped.contains(stem);
        if !is_standalone && !is_grouped {
            problems.push(format!(
                "tests/{stem}.rs nie ma rejestracji (ani [[test]], ani w grupie tests/suites)"
            ));
        }
        if is_standalone && is_grouped {
            problems.push(format!("tests/{stem}.rs zarejestrowany dwa razy"));
        }
    }
    for stem in standalone.iter().filter(|s| !layout.top_level.contains(*s)) {
        problems.push(format!("[[test]] wskazuje brakujący tests/{stem}.rs"));
    }
    for stem in grouped.iter().filter(|s| !layout.top_level.contains(*s)) {
        problems.push(format!("grupa wskazuje brakujący tests/{stem}.rs"));
    }
    for group in layout.group_members.keys() {
        if !layout.cargo_paths.contains(group) {
            problems.push(format!("{group} nie ma celu [[test]] w Cargo.toml"));
        }
    }

    if problems.is_empty() {
        Ok(())
    } else {
        Err(format!("{}\n{FIX}", problems.join("\n")))
    }
}

fn read_layout(root: &Path) -> Layout {
    let mut layout = Layout::default();

    for entry in fs::read_dir(root.join("tests")).expect("tests/ czytelne") {
        let path = entry.expect("wpis katalogu").path();
        if path.is_file() && path.extension().is_some_and(|e| e == "rs") {
            if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                layout.top_level.insert(stem.to_owned());
            }
        }
    }

    let cargo = fs::read_to_string(root.join("Cargo.toml")).expect("Cargo.toml czytelny");
    let mut in_test_table = false;
    for line in cargo.lines() {
        let t = line.trim();
        if t.starts_with('[') {
            in_test_table = t == "[[test]]";
            continue;
        }
        if in_test_table && t.starts_with("path") {
            if let Some(value) = t.split('"').nth(1) {
                layout.cargo_paths.insert(value.to_owned());
            }
        }
    }

    for entry in fs::read_dir(root.join("tests/suites")).expect("tests/suites czytelne") {
        let path = entry.expect("wpis katalogu").path();
        if !path.extension().is_some_and(|e| e == "rs") {
            continue;
        }
        let name = path
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or_default();
        let key = format!("tests/suites/{name}");
        let text = fs::read_to_string(&path).expect("grupa czytelna");
        let members = layout.group_members.entry(key).or_default();
        for line in text.lines() {
            if let Some(start) = line.find("\"../") {
                let rest = &line[start + 4..];
                if let Some(file) = rest.split('"').next() {
                    if let Some(stem) = file.strip_suffix(".rs") {
                        if !stem.contains('/') {
                            members.insert(stem.to_owned());
                        }
                    }
                }
            }
        }
    }
    layout
}

fn set(items: &[&str]) -> BTreeSet<String> {
    items.iter().map(|s| (*s).to_owned()).collect()
}

fn consistent() -> Layout {
    let mut group_members = BTreeMap::new();
    group_members.insert("tests/suites/g01.rs".to_owned(), set(&["a", "b"]));
    Layout {
        top_level: set(&["a", "b", "solo"]),
        cargo_paths: set(&["tests/solo.rs", "tests/suites/g01.rs"]),
        group_members,
    }
}

#[test]
fn guard_accepts_consistent_layout() {
    assert_eq!(check(&consistent()), Ok(()));
}

#[test]
fn guard_rejects_unregistered_new_file() {
    let mut layout = consistent();
    layout.top_level.insert("nowy".to_owned());
    let err = check(&layout).expect_err("plik bez rejestracji musi czerwienić");
    assert!(err.contains("tests/nowy.rs nie ma rejestracji"), "{err}");
    assert!(err.contains("tests/suites/generate.py"), "{err}");
}

#[test]
fn guard_rejects_stale_standalone_registration() {
    let mut layout = consistent();
    layout.cargo_paths.insert("tests/usuniety.rs".to_owned());
    let err = check(&layout).expect_err("wpis do nieistniejącego pliku musi czerwienić");
    assert!(err.contains("brakujący tests/usuniety.rs"), "{err}");
}

#[test]
fn guard_rejects_stale_group_member() {
    let mut layout = consistent();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("zniknal".to_owned());
    let err = check(&layout).expect_err("moduł grupy bez pliku musi czerwienić");
    assert!(err.contains("brakujący tests/zniknal.rs"), "{err}");
}

#[test]
fn guard_rejects_group_without_cargo_target() {
    let mut layout = consistent();
    layout.cargo_paths.remove("tests/suites/g01.rs");
    let err = check(&layout).expect_err("grupa bez celu [[test]] musi czerwienić");
    assert!(err.contains("tests/suites/g01.rs nie ma celu"), "{err}");
}

#[test]
fn guard_rejects_double_registration() {
    let mut layout = consistent();
    layout
        .group_members
        .get_mut("tests/suites/g01.rs")
        .expect("grupa g01")
        .insert("solo".to_owned());
    let err = check(&layout).expect_err("podwójna rejestracja musi czerwienić");
    assert!(
        err.contains("tests/solo.rs zarejestrowany dwa razy"),
        "{err}"
    );
}

#[test]
fn real_tree_is_fully_registered() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let layout = read_layout(root);
    assert!(
        !layout.group_members.is_empty(),
        "brak grup tests/suites/*.rs"
    );
    if let Err(err) = check(&layout) {
        panic!("rejestracja testów niekompletna:\n{err}");
    }
}
