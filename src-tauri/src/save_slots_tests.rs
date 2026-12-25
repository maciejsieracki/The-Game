//! Tests of `save_slots` on temporary directories (never on real saves).

use super::*;
use crate::bridge::{BridgeDispatch, BridgeRequest, EngineBridge, EngineCommand};
use crate::CivEngineAdapter;
use serde_json::Value;
use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

/// Fresh temporary root; the slots live in `<root>/saves`, so `<root>` is outside them.
fn temp_root() -> PathBuf {
    let root = std::env::temp_dir().join(format!(
        "civ-save-slots-test-{}-{}",
        std::process::id(),
        COUNTER.fetch_add(1, Ordering::SeqCst)
    ));
    let _ = fs::remove_dir_all(&root);
    fs::create_dir_all(&root).unwrap();
    root
}

fn saves_of(root: &Path) -> PathBuf {
    root.join(SAVES_DIR)
}

fn sample_save(label: &str, turn: u64) -> String {
    serde_json::json!({
        "version": 1,
        "state": {
            "turn": turn,
            "units": [{"id": 1}, {"id": 2}],
            "cities": [{"id": 1}]
        },
        "meta": {
            "label": label,
            "savedAt": "2026-12-24T10:00:00.000Z",
            "newGameParams": {"mapSize": "mala", "worldType": "kontynenty", "civId": "rzym"}
        }
    })
    .to_string()
}

fn code_of<T: std::fmt::Debug>(result: Result<T, SaveSlotError>) -> &'static str {
    result.expect_err("expected an error").code
}

const FIXED_SAVED_AT: &str = "2026-12-24T10:00:00.000Z";

/// Stores a save the way the shell does. The label and the time are taken from the save's own
/// meta when it has them, otherwise the label is empty and the time is `FIXED_SAVED_AT`.
fn store(dir: &Path, slot: &str, content: &str) -> Result<SaveSlotMetaDto, SaveSlotError> {
    let own = serde_json::from_str::<Value>(content).ok();
    let field = |key: &str, default: &str| {
        own.as_ref()
            .and_then(|value| value["meta"][key].as_str())
            .unwrap_or(default)
            .to_owned()
    };
    store_save(
        dir,
        slot,
        content,
        &field("label", ""),
        &field("savedAt", FIXED_SAVED_AT),
    )
}

#[test]
fn slug_matches_the_web_vectors_from_the_pinned_source() {
    let file: Value = serde_json::from_str(include_str!("save_slots_slug_vectors.json")).unwrap();
    assert_eq!(file["pin"], "07d2fbd72");
    let vectors = file["vectors"].as_array().unwrap();
    assert!(vectors.len() >= 40, "too few vectors: {}", vectors.len());
    for vector in vectors {
        let label = vector["label"].as_str().unwrap();
        let now = vector["nowMs"].as_u64().unwrap();
        let expected = vector["slug"].as_str().unwrap();
        assert_eq!(
            slot_slug_from_label(label, now),
            expected,
            "label {label:?}"
        );
    }
}

#[test]
fn every_web_slug_is_a_valid_slot_id() {
    let file: Value = serde_json::from_str(include_str!("save_slots_slug_vectors.json")).unwrap();
    for vector in file["vectors"].as_array().unwrap() {
        let slug = vector["slug"].as_str().unwrap();
        assert!(
            validate_slot(slug).is_ok(),
            "slug {slug:?} must be a slot id"
        );
    }
}

#[test]
fn empty_label_falls_back_to_the_timestamp_like_the_web() {
    assert_eq!(slot_slug_from_label("  ", 42), "zapis-42");
    assert_eq!(slot_slug_from_label("!!!", 42), "zapis-42");
    assert_eq!(slot_slug_from_label("", 42), "zapis-42");
}

#[test]
fn allocated_slot_id_is_unique_and_never_overwrites() {
    let root = temp_root();
    let dir = saves_of(&root);
    // 36 * 36 in base 36 is "100"; the same label then moves to "101".
    let first = allocate_slot_id(&dir, "Grecja", 36 * 36).unwrap();
    assert_eq!(first, "grecja-100");
    store(&dir, &first, &sample_save("Grecja", 1)).unwrap();
    let second = allocate_slot_id(&dir, "Grecja", 36 * 36).unwrap();
    assert_eq!(second, "grecja-101");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn slot_charset_and_reserved_names() {
    let max = "a".repeat(64);
    let too_long = "a".repeat(65);
    let huge = "a".repeat(300);
    for ok in [
        "autosave",
        "grecja-100",
        "a",
        "com10",
        "zapis-1700000000000",
        max.as_str(),
    ] {
        assert!(validate_slot(ok).is_ok(), "{ok:?} should be accepted");
    }
    for bad in [
        "",
        "../x",
        "a/b",
        "a\\b",
        "C:x",
        "CON",
        "con",
        "NUL",
        "com1",
        "lpt9",
        "_x",
        "Grecja",
        "a b",
        "a.save",
        "zażółć", // i18n-allow: test data, non-ASCII slot labels from the web vectors
        too_long.as_str(),
        huge.as_str(),
    ] {
        assert_eq!(
            code_of(validate_slot(bad)),
            "invalid_slot",
            "{bad:?} must be refused"
        );
    }
}

#[test]
fn write_then_read_returns_the_same_bytes() {
    let root = temp_root();
    let dir = saves_of(&root);
    // Deliberately awkward text: Polish letters, escapes, spacing, no final newline.
    let content = format!("{}\n\n  ", sample_save("Zażółć \"gęślą\" jaźń", 7)); // i18n-allow: test data, non-ASCII slot labels from the web vectors
    store(&dir, "zazolc", &content).unwrap();
    assert_eq!(load_save(&dir, "zazolc").unwrap(), content);
    assert_eq!(
        fs::read(dir.join("zazolc.save")).unwrap(),
        content.as_bytes()
    );
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn store_returns_the_meta_header() {
    let root = temp_root();
    let dir = saves_of(&root);
    let dto = store(&dir, "rzym", &sample_save("Rzym", 12)).unwrap();
    assert_eq!(dto.slot_id, "rzym");
    assert_eq!(dto.meta.label, "Rzym");
    assert_eq!(dto.meta.tura, 12);
    assert_eq!(dto.meta.saved_at, "2026-12-24T10:00:00.000Z");
    assert_eq!(dto.meta.map_size, "mala");
    assert_eq!(dto.meta.world_type, "kontynenty");
    assert_eq!(dto.meta.civ_id, "rzym");
    assert_eq!(dto.meta.units_count, 2);
    assert_eq!(dto.meta.cities_count, 1);
    assert_eq!(
        dto.meta.seed, 0,
        "the port save has no seed: web fallback 0"
    );
    assert_eq!(dto.meta.save_origin, "");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn invalid_content_is_refused_and_keeps_the_previous_save() {
    let root = temp_root();
    let dir = saves_of(&root);
    let good = sample_save("Legacy", 3);
    store(&dir, "slot", &good).unwrap();
    for bad in ["not json", "[1, 2]", "42", ""] {
        assert_eq!(
            code_of(store(&dir, "slot", bad)),
            "invalid_content",
            "{bad:?}"
        );
    }
    assert_eq!(load_save(&dir, "slot").unwrap(), good);
    assert!(!dir.join("slot.save.tmp").exists());
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn read_reports_missing_and_corrupt_slots_by_name() {
    let root = temp_root();
    let dir = saves_of(&root);
    fs::create_dir_all(&dir).unwrap();
    assert_eq!(code_of(load_save(&dir, "missing")), "not_found");
    fs::write(dir.join("uszkodzony.save"), "{ not json").unwrap();
    assert_eq!(code_of(load_save(&dir, "uszkodzony")), "corrupt");
    fs::write(dir.join("lista.save"), "[1,2]").unwrap();
    assert_eq!(code_of(load_save(&dir, "lista")), "corrupt");
    fs::write(dir.join("binarny.save"), [0xff_u8, 0xfe, 0x00]).unwrap();
    assert_eq!(code_of(load_save(&dir, "binarny")), "corrupt");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn delete_removes_save_and_meta_then_reports_not_found() {
    let root = temp_root();
    let dir = saves_of(&root);
    store(&dir, "removed", &sample_save("Removed", 1)).unwrap();
    assert!(dir.join("removed.meta.json").is_file());
    remove_save(&dir, "removed").unwrap();
    assert!(!dir.join("removed.save").exists());
    assert!(!dir.join("removed.meta.json").exists());
    assert_eq!(code_of(remove_save(&dir, "removed")), "not_found");
    assert_eq!(code_of(load_save(&dir, "removed")), "not_found");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn escape_attempts_touch_nothing_on_disk() {
    let root = temp_root();
    let dir = saves_of(&root);
    fs::create_dir_all(&dir).unwrap();
    // `<root>/outside.save` is where `../outside` would land; it must stay untouched.
    let sentinel = root.join("outside.save");
    fs::write(&sentinel, "SENTINEL").unwrap();
    let valid = sample_save("X", 1);
    let huge = "x".repeat(300);
    for bad in [
        "../outside",
        "a/b",
        "a\\b",
        "C:x",
        "CON",
        "",
        "..",
        "_hidden",
        huge.as_str(),
    ] {
        assert_eq!(
            code_of(store(&dir, bad, &valid)),
            "invalid_slot",
            "store {bad:?}"
        );
        assert_eq!(
            code_of(load_save(&dir, bad)),
            "invalid_slot",
            "load {bad:?}"
        );
        assert_eq!(
            code_of(remove_save(&dir, bad)),
            "invalid_slot",
            "remove {bad:?}"
        );
        assert_eq!(
            code_of(store_last_played(&dir, bad)),
            "invalid_slot",
            "pointer {bad:?}"
        );
    }
    assert_eq!(fs::read_to_string(&sentinel).unwrap(), "SENTINEL");
    assert!(!dir.join("a").exists(), "a/b must not create a directory");
    assert!(list_entries(&dir).unwrap().is_empty());
    let names: Vec<String> = fs::read_dir(&root)
        .unwrap()
        .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
        .collect();
    assert_eq!(
        names.len(),
        2,
        "only the saves dir and the sentinel: {names:?}"
    );
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn list_is_sorted_skips_hidden_and_damaged_slots() {
    let root = temp_root();
    let dir = saves_of(&root);
    store(&dir, "c", &sample_save("C", 3)).unwrap();
    store(&dir, "a", &sample_save("A", 1)).unwrap();
    store(&dir, "b", &sample_save("B", 2)).unwrap();
    // Hidden (underscore), not a valid slot id, and a damaged save without meta.
    fs::write(dir.join("_hidden.save"), sample_save("H", 9)).unwrap();
    fs::write(dir.join("Upper.save"), sample_save("U", 9)).unwrap();
    fs::write(dir.join("d.save"), "{ broken").unwrap();
    // Legacy save without meta: listed from the full save.
    fs::write(dir.join("old.save"), sample_save("Legacy", 5)).unwrap();
    // Corrupt meta: listed from the full save.
    store(&dir, "e", &sample_save("E", 4)).unwrap();
    fs::write(dir.join("e.meta.json"), "{").unwrap();
    // Valid header over a save changed under it: the header hash no longer matches, so the
    // damaged save itself is read, and it is skipped. (The web would list it from the header.)
    store(&dir, "f", &sample_save("F", 6)).unwrap();
    fs::write(dir.join("f.save"), "{ broken").unwrap();

    let slots: Vec<String> = list_entries(&dir)
        .unwrap()
        .into_iter()
        .map(|entry| entry.slot_id)
        .collect();
    assert_eq!(slots, ["a", "b", "c", "e", "old"]);
    let old = list_entries(&dir)
        .unwrap()
        .into_iter()
        .find(|e| e.slot_id == "old")
        .unwrap();
    assert_eq!(old.meta.label, "Legacy");
    assert_eq!(old.meta.tura, 5);
    let e = list_entries(&dir)
        .unwrap()
        .into_iter()
        .find(|e| e.slot_id == "e")
        .unwrap();
    assert_eq!(e.meta.label, "E");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn list_of_missing_directory_is_empty() {
    let root = temp_root();
    assert!(list_entries(&saves_of(&root)).unwrap().is_empty());
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn restoring_a_slot_replaces_its_meta() {
    let root = temp_root();
    let dir = saves_of(&root);
    store(&dir, "slot", &sample_save("Pierwsza", 1)).unwrap();
    store(&dir, "slot", &sample_save("Druga", 2)).unwrap();
    let entry = list_entries(&dir).unwrap().remove(0);
    assert_eq!(entry.meta.label, "Druga");
    assert_eq!(entry.meta.tura, 2);
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn failed_write_leaves_no_temp_file_and_reports_io() {
    let root = temp_root();
    let dir = saves_of(&root);
    fs::create_dir_all(dir.join("blok.save")).unwrap(); // a directory where the save file goes
    assert_eq!(code_of(store(&dir, "blok", &sample_save("B", 1))), "io");
    assert!(!dir.join("blok.save.tmp").exists());
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn failed_write_keeps_the_previous_save_byte_for_byte() {
    let root = temp_root();
    let dir = saves_of(&root);
    let previous = sample_save("Previous", 1);
    store(&dir, "slot", &previous).unwrap();
    fs::create_dir_all(dir.join("slot.save.tmp")).unwrap(); // a directory where the temporary file goes
    assert_eq!(code_of(store(&dir, "slot", &sample_save("Nowa", 2))), "io");
    assert_eq!(
        fs::read(dir.join("slot.save")).unwrap(),
        previous.as_bytes()
    );
    assert_eq!(load_save(&dir, "slot").unwrap(), previous);
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn derive_meta_uses_web_fallbacks() {
    let bare = serde_json::json!({"state": {"turn": 4, "units": [], "cities": []}});
    let meta = derive_meta(&bare);
    assert_eq!(meta.label, "");
    assert_eq!(meta.tura, 4);
    assert_eq!(meta.map_size, "—");
    assert_eq!(meta.civ_id, "—");
    assert_eq!(meta.world_type, "");
    assert_eq!(meta.units_count, 0);

    let legacy = serde_json::json!({
        "state": {"turn": 1},
        "meta": {"label": "  Stara  ", "loadMapSize": "duza", "loadTypSwiata": "wyspy",
                 "loadCivId": "egipt", "saveOrigin": "playtest"}
    });
    let meta = derive_meta(&legacy);
    assert_eq!(meta.label, "Stara");
    assert_eq!(meta.map_size, "duza");
    assert_eq!(meta.world_type, "wyspy");
    assert_eq!(meta.civ_id, "egipt");
    assert_eq!(meta.save_origin, "playtest");
}

#[test]
fn last_played_points_only_at_an_existing_save() {
    let root = temp_root();
    let dir = saves_of(&root);
    assert_eq!(read_last_played(&dir), None);
    assert_eq!(code_of(store_last_played(&dir, "missing")), "not_found");
    store(&dir, "ostatni", &sample_save("O", 1)).unwrap();
    store_last_played(&dir, "ostatni").unwrap();
    assert_eq!(read_last_played(&dir).as_deref(), Some("ostatni"));
    assert!(list_entries(&dir)
        .unwrap()
        .iter()
        .all(|e| e.slot_id != "_last-played"));
    remove_save(&dir, "ostatni").unwrap();
    assert_eq!(read_last_played(&dir), None);
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn listing_dto_uses_the_frontend_field_names() {
    let root = temp_root();
    let dir = saves_of(&root);
    store(&dir, "rzym", &sample_save("Rzym", 2)).unwrap();
    store_last_played(&dir, "rzym").unwrap();
    let value = serde_json::to_value(slots_dto(&dir).unwrap()).unwrap();
    assert_eq!(value["lastPlayed"], "rzym");
    assert_eq!(value["storageAvailable"], true);
    assert_eq!(value["autosaves"], serde_json::json!([]));
    assert_eq!(value["diskSlotPrefix"], "fsa:");
    let slot = &value["slots"][0];
    assert_eq!(slot["slotId"], "rzym");
    for key in [
        "label",
        "tura",
        "savedAt",
        "mapSize",
        "worldType",
        "civId",
        "unitsCount",
        "citiesCount",
        "seed",
        "saveOrigin",
    ] {
        assert!(slot.get(key).is_some(), "missing {key}");
    }
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn derive_meta_reads_the_port_session_parameters_and_seed() {
    let port = serde_json::json!({
        "state": {"turn": 7, "units": [{"id": 1}], "cities": []},
        "playable": {"state": {"params": {
            "civId": "rzymianie",
            "mapSize": "Standardowy",
            "worldType": "Kontynenty",
            "typSwiata": "kontynenty",
            "seed": 13732
        }}}
    });
    let meta = derive_meta(&port);
    assert_eq!(meta.tura, 7);
    assert_eq!(meta.seed, 13732);
    assert_eq!(meta.map_size, "Standardowy");
    assert_eq!(meta.civ_id, "rzymianie");
    assert_eq!(meta.world_type, "kontynenty");
}

/// Standard session with the start parameters of the bridge tests in `lib.rs`; `seed` picks the map
/// (13732 in the bridge tests). Another seed gives another map and another session state.
fn standard_session(engine: &mut EngineBridge<CivEngineAdapter>, seed: u64) {
    let request: BridgeRequest = serde_json::from_value(serde_json::json!({
        "contractVersion": 1,
        "requestId": "slots-standard",
        "command": {"kind": "create_session", "params": {
            "civId": "rzymianie", "civName": "Rzymianie", "epoch": "Epoka Kamienia",
            "epochId": "kamien", "difficulty": "Normalny", "mapSize": "Standardowy",
            "speed": "Standardowa", "worldType": "Kontynenty", "typSwiata": "kontynenty",
            "seed": seed, "mapQuality": "medium", "renderQuality": "medium",
            "mapDetailQuality": "medium", "civTypesCount": 7, "cityStatesCount": 6,
            "landFractionPercent": 30
        }}
    }))
    .expect("create_session request");
    engine.handle(request).expect("CreateSession");
}

fn response_json(dispatch: &BridgeDispatch) -> Value {
    serde_json::to_value(&dispatch.response).expect("response as JSON")
}

#[test]
fn engine_save_round_trips_through_the_slot_files() {
    let mut engine = EngineBridge::new(CivEngineAdapter::default());
    standard_session(&mut engine, 13732);
    let saved = engine
        .handle(BridgeRequest::new("slots-save", EngineCommand::SaveGame))
        .expect("SaveGame");
    let saved_json = response_json(&saved);
    let text = saved_json["saveGame"]
        .as_str()
        .expect("save text in the SaveGame response")
        .to_owned();
    let saved_state = saved_json["result"]["state"].clone();
    assert!(saved_state.is_object(), "state of the saved session");

    let root = temp_root();
    let dir = saves_of(&root);
    let stored = store(&dir, "rzym", &text).expect("store the engine save");
    assert_eq!(stored.meta.seed, 13732, "seed of the port session");
    assert_eq!(stored.meta.map_size, "Standardowy");
    assert_eq!(stored.meta.civ_id, "rzymianie");
    assert_eq!(stored.meta.world_type, "kontynenty");
    let read_back = load_save(&dir, "rzym").expect("read the slot back");
    assert_eq!(read_back, text, "the slot returns the save byte for byte");

    // Replace the saved session with another one (another seed, so another map), so that a
    // LoadGame which keeps the current game cannot pass as a restore.
    standard_session(&mut engine, 13733);
    let other = engine
        .handle(BridgeRequest::new("slots-other", EngineCommand::SaveGame))
        .expect("SaveGame of the other session");
    let other_json = response_json(&other);
    assert_ne!(
        other_json["saveGame"], saved_json["saveGame"],
        "the other session is not the saved one"
    );
    assert_ne!(
        other_json["result"]["state"], saved_state,
        "the other session has another state before LoadGame"
    );

    let loaded = engine
        .handle(BridgeRequest::new(
            "slots-load",
            EngineCommand::LoadGame { save: read_back },
        ))
        .expect("LoadGame of the slot text");
    let loaded_json = response_json(&loaded);
    assert_eq!(
        loaded_json["result"]["state"], saved_state,
        "LoadGame restores the saved state"
    );
    assert_ne!(
        loaded_json["sessionGeneration"], other_json["sessionGeneration"],
        "LoadGame starts a new session generation"
    );

    let resaved = engine
        .handle(BridgeRequest::new("slots-resave", EngineCommand::SaveGame))
        .expect("SaveGame after load");
    assert_eq!(
        response_json(&resaved)["saveGame"].as_str(),
        Some(text.as_str()),
        "saving after the load gives back the slot text"
    );
    fs::remove_dir_all(root).unwrap();
}

const SAVE_COMMANDS: [&str; 6] = [
    "list_saves",
    "write_save",
    "read_save",
    "delete_save",
    "allocate_save_slot",
    "set_last_played",
];

/// Source check: each of the six commands calls `ensure_main_window` on its own window.
/// A test that invokes the commands from another window needs Tauri's mock runtime, which
/// this crate does not enable (`tauri` has no `test` feature here).
#[test]
fn every_save_command_checks_the_calling_window() {
    let source = include_str!("save_slots.rs");
    // The module doc also names the attribute, inline; only the attribute on its own line starts a command.
    let commands: Vec<&str> = source.split("#[tauri::command]\n").skip(1).collect();
    assert_eq!(commands.len(), SAVE_COMMANDS.len(), "six save commands");
    for command in commands {
        let signature = command
            .lines()
            .find(|line| line.starts_with("pub fn"))
            .unwrap_or("<no signature>");
        assert!(
            command.contains("ensure_main_window(window.label())?;"),
            "save command without the window check: {signature}"
        );
    }
}

/// Routing of the 3D window guard: the page window refuses every save command, the `map3d`
/// window reaches the command and is refused there by `ensure_main_window`.
#[cfg(feature = "gpu3d")]
#[test]
fn battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command() {
    use crate::gpu3d::panel_window::{call_of, Call};
    for command in SAVE_COMMANDS {
        assert_eq!(
            call_of("battle-panels", command),
            Call::Refused,
            "{command}"
        );
        assert_eq!(call_of("main", command), Call::App, "{command}");
        assert_eq!(call_of("map3d", command), Call::App, "{command}");
    }
    assert_eq!(code_of(ensure_main_window("map3d")), "forbidden_window");
    assert_eq!(
        code_of(ensure_main_window("battle-panels")),
        "forbidden_window"
    );
}

/// The arm of `Call::Refused` in `guarded` (panel_window.rs), up to the end of the arm.
fn refused_arm(source: &str) -> &str {
    let start = source
        .find("Call::Refused =>")
        .expect("guarded has a Call::Refused arm");
    let body = source[start + "Call::Refused =>".len()..].trim_start();
    if !body.starts_with('{') {
        return body.split(',').next().unwrap_or(body);
    }
    let mut depth = 0usize;
    for (index, character) in body.char_indices() {
        match character {
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth == 0 {
                    return &body[..=index];
                }
            }
            _ => {}
        }
    }
    panic!("the Call::Refused arm is not closed");
}

/// Structural check of the 3D window guard (it runs only with the `gpu3d` feature, so the
/// test reads its source): the page window's refusal must reject the call, never pass it on.
/// `call_of` alone does not cover this; the arm itself is what keeps the page out.
/// Limitation: the test matches source text. Moving the arm into a helper function would
/// pass it while the behaviour changes; the only check of the real behaviour is the manual
/// mutation (`next(invoke)` in the refused arm) recorded in the report.
#[test]
fn guard_rejects_the_panel_page_on_any_command_but_its_own() {
    let source = include_str!("gpu3d/panel_window.rs");
    assert!(
        source.contains("match call_of(message.webview_ref().label(), message.command())"),
        "guarded must dispatch on call_of"
    );
    let arm = refused_arm(source);
    assert!(
        arm.contains("invoke.resolver.reject("),
        "the refused arm must reject the call: {arm}"
    );
    assert!(
        !arm.contains("next("),
        "the refused arm must not pass the call on: {arm}"
    );
}

#[test]
fn only_the_main_window_may_use_the_commands() {
    assert!(ensure_main_window("main").is_ok());
    for other in ["battle-panels", "map3d", "", "Main", "main "] {
        assert_eq!(
            code_of(ensure_main_window(other)),
            "forbidden_window",
            "{other:?}"
        );
    }
}

/// Mapping only: a `PermissionDenied` error becomes `permission_denied`, any other becomes `io`.
/// The effect on disk is checked by the next test.
#[test]
fn permission_errors_are_named_permission_denied() {
    let denied = SaveSlotError::io(
        "cannot write save",
        std::io::Error::from(ErrorKind::PermissionDenied),
    );
    assert_eq!(denied.code, "permission_denied");
    let other = SaveSlotError::io("cannot write save", std::io::Error::from(ErrorKind::Other));
    assert_eq!(other.code, "io");
}

/// On disk: a read-only saves directory refuses the save and the caller gets `permission_denied`.
/// Where the directory stays writable (root ignores the mode bits) the check is skipped with a
/// message; it then needs a non-root run to count as checked.
#[cfg(unix)]
#[test]
fn permission_denied_on_disk_when_the_saves_directory_is_read_only() {
    use std::os::unix::fs::PermissionsExt;
    let root = temp_root();
    let dir = saves_of(&root);
    fs::create_dir_all(&dir).unwrap();
    fs::set_permissions(&dir, fs::Permissions::from_mode(0o500)).unwrap();
    let probe = dir.join("probe");
    if fs::write(&probe, b"x").is_ok() {
        let _ = fs::remove_file(&probe);
        eprintln!("SKIPPED on-disk permission check: the saves directory stays writable (root?)");
        fs::set_permissions(&dir, fs::Permissions::from_mode(0o700)).unwrap();
        fs::remove_dir_all(root).unwrap();
        return;
    }
    let result = store(&dir, "rzym", &sample_save("denied", 1));
    fs::set_permissions(&dir, fs::Permissions::from_mode(0o700)).unwrap();
    let error = result.expect_err("a read-only saves directory refuses the save");
    assert_eq!(error.code, "permission_denied");
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn errors_serialize_with_code_and_message() {
    let value = serde_json::to_value(SaveSlotError::not_found("x")).unwrap();
    assert_eq!(value["code"], "not_found");
    assert!(value["message"].as_str().unwrap().contains("\"x\""));
}

#[test]
fn label_is_trimmed_and_kept_in_the_header() {
    let root = temp_root();
    let dir = saves_of(&root);
    let label = "Rzym \u{141}\u{f3}d\u{17a}";
    let padded = format!("  {label}\n\t");
    let dto = store_save(
        &dir,
        "rzym",
        &sample_save("own", 1),
        &padded,
        FIXED_SAVED_AT,
    )
    .unwrap();
    assert_eq!(dto.meta.label, label, "trimmed like the web `label.trim()`");
    assert_eq!(list_entries(&dir).unwrap()[0].meta.label, label);
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn invalid_label_or_time_is_refused_and_keeps_the_saved_slot() {
    let root = temp_root();
    let dir = saves_of(&root);
    let original = sample_save("Original", 2);
    store_save(&dir, "keep", &original, "Original", FIXED_SAVED_AT).unwrap();
    let long = "a".repeat(LABEL_MAX_CHARS + 1);
    let refused_labels = [long.as_str(), "two\nlines", "tab\there"];
    for label in refused_labels {
        assert_eq!(
            code_of(store_save(
                &dir,
                "keep",
                &sample_save("New", 3),
                label,
                FIXED_SAVED_AT
            )),
            "invalid_meta",
            "{label:?}"
        );
    }
    let refused_times = [
        "",
        "2026-12-24",
        "2026-12-24 10:00:00.000Z",
        "2026-12-24T10:00:00Z",
        "2026-12-24T10:00:00.000+01:00",
        "2026-02-30T10:00:00.000Z",
        "2026-02-29T10:00:00.000Z",
        "2026-13-01T10:00:00.000Z",
        "2026-12-24T24:00:00.000Z",
        "2026-12-24T10:60:00.000Z",
        "2026-12-24T10:00:60.000Z",
    ];
    for saved_at in refused_times {
        assert_eq!(
            code_of(store_save(
                &dir,
                "keep",
                &sample_save("New", 3),
                "New",
                saved_at
            )),
            "invalid_meta",
            "{saved_at:?}"
        );
    }
    // Refused before anything is written: the old save and its header are untouched.
    assert_eq!(load_save(&dir, "keep").unwrap(), original);
    let entry = list_entries(&dir).unwrap().remove(0);
    assert_eq!(
        (entry.meta.label.as_str(), entry.meta.tura),
        ("Original", 2)
    );
    assert!(!dir.join("keep.save.tmp").exists());

    // The exact limit is accepted, and so are leap days and the last second of a year.
    let exact = "a".repeat(LABEL_MAX_CHARS);
    assert!(store_save(&dir, "exact", &original, &exact, FIXED_SAVED_AT).is_ok());
    for saved_at in [
        "2028-02-29T23:59:59.999Z",
        "2000-02-29T00:00:00.000Z",
        "2026-12-31T23:59:59.999Z",
    ] {
        assert!(
            store_save(&dir, "time", &original, "T", saved_at).is_ok(),
            "{saved_at}"
        );
    }
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn missing_or_damaged_header_leaves_label_and_time_empty() {
    let root = temp_root();
    let dir = saves_of(&root);
    // A save with no label or time in its own meta, as the port writes it.
    let bare =
        serde_json::json!({"state": {"turn": 6, "units": [{"id": 1}], "cities": []}}).to_string();
    let damaged_headers = [None, Some("{ broken"), Some("{\"label\":\"Rzym\"}")];
    for header in damaged_headers {
        store_save(&dir, "bare", &bare, "Rzym", FIXED_SAVED_AT).unwrap();
        if let Some(text) = header {
            fs::write(dir.join("bare.meta.json"), text).unwrap();
        } else {
            fs::remove_file(dir.join("bare.meta.json")).unwrap();
        }
        let entry = list_entries(&dir).unwrap().remove(0);
        assert_eq!(
            (entry.meta.label.as_str(), entry.meta.saved_at.as_str()),
            ("", ""),
            "{header:?}"
        );
        assert_eq!(
            (entry.meta.tura, entry.meta.units_count),
            (6, 1),
            "{header:?}"
        );
    }
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn a_header_of_another_save_is_never_shown() {
    let root = temp_root();
    let dir = saves_of(&root);
    let next = serde_json::json!({"state": {"turn": 9, "units": [], "cities": []}}).to_string();

    // Failure after the save write and before the header write: the old header stays on disk.
    store_save(
        &dir,
        "slot",
        &sample_save("Alfa", 1),
        "Alfa",
        FIXED_SAVED_AT,
    )
    .unwrap();
    write_atomic(&save_path(&dir, "slot").unwrap(), next.as_bytes(), "test").unwrap();
    assert!(
        dir.join("slot.meta.json").is_file(),
        "the old header is still there"
    );
    let entry = list_entries(&dir).unwrap().remove(0);
    assert_eq!(
        entry.meta.label, "",
        "the label of the other save is not shown"
    );
    assert_eq!((entry.meta.tura, entry.meta.saved_at.as_str()), (9, ""));

    // Failure in the header write itself: a directory where the temporary header goes.
    store_save(
        &dir,
        "slot",
        &sample_save("Alfa", 1),
        "Alfa",
        FIXED_SAVED_AT,
    )
    .unwrap();
    fs::create_dir_all(dir.join("slot.meta.json.tmp")).unwrap();
    let stored = store_save(&dir, "slot", &next, "Beta", "2026-12-24T11:00:00.000Z");
    assert!(stored.is_ok(), "the save itself is stored");
    assert_eq!(load_save(&dir, "slot").unwrap(), next);
    let entry = list_entries(&dir).unwrap().remove(0);
    assert_eq!((entry.meta.label.as_str(), entry.meta.tura), ("", 9));
    fs::remove_dir_all(root).unwrap();
}

#[test]
fn end_to_end_allocate_write_list_and_reopen() {
    let root = temp_root();
    let label = "Rzym \u{141}\u{f3}d\u{17a} 1";
    let slot = allocate_slot_id(&saves_of(&root), label, 1_800_000_000_000).unwrap();
    assert!(slot.starts_with("rzym-"), "{slot}");
    let content = serde_json::json!({
        "state": {"turn": 5, "units": [{"id": 1}], "cities": [{"id": 1}]}
    })
    .to_string();
    let written = store_save(&saves_of(&root), &slot, &content, label, FIXED_SAVED_AT).unwrap();
    assert_eq!(written.slot_id, slot);

    // Listed right away, then again after the directory is opened afresh.
    for round in ["first listing", "after reopening"] {
        let dir = saves_of(&root);
        let dto = slots_dto(&dir).unwrap();
        assert_eq!(dto.slots.len(), 1, "{round}");
        let entry = &dto.slots[0];
        assert_eq!(entry.slot_id, slot, "{round}");
        assert_eq!(entry.meta.label, label, "{round}");
        assert_eq!(entry.meta.saved_at, FIXED_SAVED_AT, "{round}");
        assert_eq!((entry.meta.tura, entry.meta.units_count), (5, 1), "{round}");
        assert_eq!(load_save(&dir, &slot).unwrap(), content, "{round}");
    }
    fs::remove_dir_all(root).unwrap();
}
