//! Save slots kept on disk (R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224).
//!
//! Port of the slot rules of the web game (`gra/src/game/save.ts` at pin 07d2fbd72):
//! named slots, a small meta header per slot, the last-played pointer and the choice
//! of a new unique slot id. The logic works on a directory passed in, so it is
//! testable without Tauri; the `#[tauri::command]` functions at the bottom only
//! resolve the directory and check the calling window.
//!
//! Layout inside `<app data dir>/saves/`:
//! - `<slot>.save`      the save text, stored byte for byte as the engine produced it;
//! - `<slot>.meta.json` the slot meta header (web `SaveSlotMeta`, `save.ts:194`), with the
//!   label and time given by the frontend and the hash of the save text it describes;
//! - `_last-played`     id of the last played slot, plain text.
//!
//! A slot exists when its `.save` file exists. Names starting with `_` are not slots
//! (web `listSaves`, `save.ts:974`).

use std::fs;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use icu_normalizer::DecomposingNormalizer;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Manager, Runtime, Webview};

/// Directory inside the app data directory that holds the slots.
pub const SAVES_DIR: &str = "saves";
/// The only window that may use the save commands.
pub const MAIN_WINDOW: &str = "main";

/// Web `slotSlugFromLabel` keeps at most 40 characters (`save.ts:1089`).
const SLUG_MAX_LEN: usize = 40;
/// Longest accepted slot id: slug, `-` and a base-36 timestamp.
const SLOT_MAX_LEN: usize = 64;
/// Longest accepted save label, in characters. The web has no limit; the shell refuses a
/// longer label instead of cutting the player's text.
const LABEL_MAX_CHARS: usize = 120;
const SAVE_SUFFIX: &str = ".save";
const META_SUFFIX: &str = ".meta.json";
const LAST_PLAYED_FILE: &str = "_last-played";

/// Error returned to the frontend by the save commands.
///
/// `code`: `invalid_slot`, `not_found`, `corrupt`, `invalid_content`, `invalid_meta`,
/// `forbidden_window`, `permission_denied` or `io`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SaveSlotError {
    pub code: &'static str,
    pub message: String,
}

impl SaveSlotError {
    fn new(code: &'static str, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }

    fn io(context: &str, error: std::io::Error) -> Self {
        let code = if error.kind() == ErrorKind::PermissionDenied {
            "permission_denied"
        } else {
            "io"
        };
        Self::new(code, format!("{context}: {error}"))
    }

    fn not_found(slot: &str) -> Self {
        Self::new("not_found", format!("no save in slot {slot:?}"))
    }

    fn corrupt(slot: &str, why: &str) -> Self {
        Self::new(
            "corrupt",
            format!("save in slot {slot:?} is unreadable: {why}"),
        )
    }
}

/// Web `SaveSlotMeta` (`save.ts:214`): the fields the load dialog shows, without
/// parsing the whole save. Stored as `<slot>.meta.json`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSlotMeta {
    pub label: String,
    pub tura: u64,
    pub saved_at: String,
    pub map_size: String,
    /// Raw world type key (for example `kontynenty`); the label is resolved in the UI.
    pub world_type: String,
    pub civ_id: String,
    pub units_count: u64,
    pub cities_count: u64,
    pub seed: u64,
    /// `playtest` or an empty string.
    pub save_origin: String,
}

/// Frontend `SaveSlotMetaDto` (`viewmodel/types.ts:1754`): the slot id plus the meta.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSlotMetaDto {
    pub slot_id: String,
    #[serde(flatten)]
    pub meta: SaveSlotMeta,
}

/// On-disk slot header (`<slot>.meta.json`): the meta plus the hash of the save text it was
/// written for. A header whose hash does not match the save on disk is stale and is not used,
/// so a failure between the save write and the header write never shows another save's label.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MetaFile {
    #[serde(flatten)]
    meta: SaveSlotMeta,
    content_hash: String,
}

/// Web `FSA_SLOT_PREFIX` (`save.ts:163`): the slot id prefix of disk saves.
pub const DISK_SLOT_PREFIX: &str = "fsa:";

/// Frontend `SaveSlotsDto` (`viewmodel/types.ts:1770`).
///
/// `autosaves` is always empty in the shell: the web lists disk saves only from a
/// directory handle the player picked (`fsa-autosave.ts:432`, `listFsaAutosaveFiles`
/// returns `[]` without `liveDirHandle`), and the shell has no such handle.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSlotsDto {
    pub slots: Vec<SaveSlotMetaDto>,
    pub last_played: Option<String>,
    pub autosaves: Vec<SaveSlotMetaDto>,
    pub storage_available: bool,
    pub disk_slot_prefix: &'static str,
}

/// ECMAScript `String.prototype.trim` whitespace set (used by the web `trim()`).
fn is_js_space(c: char) -> bool {
    matches!(
        c,
        '\t' | '\n' | '\u{0b}' | '\u{0c}' | '\r' | ' ' | '\u{a0}' | '\u{1680}' | '\u{2000}'
            ..='\u{200a}'
                | '\u{2028}'
                | '\u{2029}'
                | '\u{202f}'
                | '\u{205f}'
                | '\u{3000}'
                | '\u{feff}'
    )
}

fn js_trim(text: &str) -> &str {
    text.trim_matches(is_js_space)
}

/// Label as the web stores it (`buildSaveSlotMeta`, `save.ts:250`): trimmed. Too long or
/// containing control characters is refused, before anything is written.
fn checked_label(label: &str) -> Result<String, SaveSlotError> {
    let trimmed = js_trim(label);
    if trimmed.chars().count() > LABEL_MAX_CHARS || trimmed.chars().any(char::is_control) {
        return Err(SaveSlotError::new(
            "invalid_meta",
            format!(
                "save label must be at most {LABEL_MAX_CHARS} characters without control characters"
            ),
        ));
    }
    Ok(trimmed.to_owned())
}

fn days_in_month(year: u32, month: u32) -> u32 {
    match month {
        2 if year.is_multiple_of(4) && (!year.is_multiple_of(100) || year.is_multiple_of(400)) => {
            29
        }
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

/// Accepts only the form the web writes with `new Date().toISOString()`:
/// `YYYY-MM-DDTHH:MM:SS.mmmZ` (24 characters), with a real calendar date and time.
fn checked_saved_at(saved_at: &str) -> Result<(), SaveSlotError> {
    let bytes = saved_at.as_bytes();
    let shape_ok = bytes.len() == 24
        && bytes.iter().enumerate().all(|(index, &byte)| match index {
            4 | 7 => byte == b'-',
            10 => byte == b'T',
            13 | 16 => byte == b':',
            19 => byte == b'.',
            23 => byte == b'Z',
            _ => byte.is_ascii_digit(),
        });
    // The shape check makes every byte ASCII, so the slices below sit on character boundaries.
    let number = |range: std::ops::Range<usize>| -> u32 {
        saved_at
            .get(range)
            .and_then(|text| text.parse().ok())
            .unwrap_or(0)
    };
    let (year, month, day) = (number(0..4), number(5..7), number(8..10));
    let (hour, minute, second) = (number(11..13), number(14..16), number(17..19));
    let valid = shape_ok
        && (1..=12).contains(&month)
        && (1..=days_in_month(year, month)).contains(&day)
        && hour <= 23
        && minute <= 59
        && second <= 59;
    if valid {
        Ok(())
    } else {
        Err(SaveSlotError::new(
            "invalid_meta",
            "save time must be an ISO UTC time such as 2026-12-24T10:00:00.000Z",
        ))
    }
}

/// FNV-1a over the bytes, with the length, as text. It only tells a header written for other
/// save text apart from this one; it is not a security check.
fn content_hash(bytes: &[u8]) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for &byte in bytes {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
    }
    format!("{hash:016x}-{}", bytes.len())
}

/// Accepts only a plain slot id: `[a-z0-9-]`, 1..=64 bytes, not a Windows reserved
/// device name. Separators, `..`, drive prefixes, `_` and uppercase are all refused,
/// so the id can never leave the saves directory.
pub fn validate_slot(slot: &str) -> Result<(), SaveSlotError> {
    let charset_ok = slot
        .bytes()
        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
    if !slot.is_empty() && slot.len() <= SLOT_MAX_LEN && charset_ok && !is_reserved(slot) {
        Ok(())
    } else {
        Err(SaveSlotError::new(
            "invalid_slot",
            format!("invalid save slot id {slot:?}"),
        ))
    }
}

/// Windows device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9`).
/// The slot charset is lowercase, so only the lowercase forms can occur.
fn is_reserved(name: &str) -> bool {
    let bytes = name.as_bytes();
    matches!(name, "con" | "prn" | "aux" | "nul")
        || (bytes.len() == 4
            && (name.starts_with("com") || name.starts_with("lpt"))
            && matches!(bytes[3], b'1'..=b'9'))
}

/// Web `slotSlugFromLabel` (`save.ts:1089`), in the same order of steps: trim, NFD,
/// drop the combining marks U+0300..U+036F, lowercase, every run of characters
/// outside `[a-z0-9]` becomes one `-`, outer `-` removed, at most 40 characters.
/// An empty result becomes `zapis-<now_ms>` (the web `zapis-${Date.now()}`).
#[must_use]
pub fn slot_slug_from_label(label: &str, now_ms: u64) -> String {
    let fallback = || format!("zapis-{now_ms}");
    let trimmed = js_trim(label);
    if trimmed.is_empty() {
        return fallback();
    }
    let nfd = DecomposingNormalizer::new_nfd().normalize(trimmed);
    let mut slug = String::new();
    let mut pending_dash = false;
    for c in nfd
        .chars()
        .filter(|c| !('\u{300}'..='\u{36f}').contains(c))
        .flat_map(char::to_lowercase)
    {
        if c.is_ascii_lowercase() || c.is_ascii_digit() {
            if pending_dash && !slug.is_empty() {
                slug.push('-');
            }
            pending_dash = false;
            slug.push(c);
        } else {
            pending_dash = true;
        }
    }
    let base: String = slug.chars().take(SLUG_MAX_LEN).collect();
    if base.is_empty() {
        fallback()
    } else {
        base
    }
}

/// Web `uniqueSlotIdFromLabel` (`save.ts:1106`): slug, `-`, base-36 timestamp. When the
/// id is already taken the timestamp moves forward by one millisecond (web has no
/// such check; it only relies on the timestamp).
pub fn allocate_slot_id(dir: &Path, label: &str, now_ms: u64) -> Result<String, SaveSlotError> {
    let slug = slot_slug_from_label(label, now_ms);
    let mut stamp = now_ms;
    loop {
        let id = format!("{slug}-{}", to_base36(stamp));
        if !save_path(dir, &id)?.exists() {
            return Ok(id);
        }
        stamp += 1;
    }
}

fn to_base36(mut value: u64) -> String {
    const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if value == 0 {
        return "0".to_owned();
    }
    let mut out = Vec::new();
    while value > 0 {
        out.push(DIGITS[(value % 36) as usize]);
        value /= 36;
    }
    out.reverse();
    String::from_utf8(out).unwrap_or_default()
}

fn save_path(dir: &Path, slot: &str) -> Result<PathBuf, SaveSlotError> {
    validate_slot(slot)?;
    Ok(dir.join(format!("{slot}{SAVE_SUFFIX}")))
}

fn meta_path(dir: &Path, slot: &str) -> Result<PathBuf, SaveSlotError> {
    validate_slot(slot)?;
    Ok(dir.join(format!("{slot}{META_SUFFIX}")))
}

/// Builds the meta header from a parsed save. Web order (`save.ts` `extractSaveContextFields`):
/// `meta.newGameParams`, then the port session parameters, then the legacy `load*` keys.
/// The seed is the top-level `seed` (web) or `playable.state.params.seed` (port). Fields no
/// save carries get the web fallbacks: `—` for map size and civ, `''` for world type, `0`.
#[must_use]
pub fn derive_meta(save: &Value) -> SaveSlotMeta {
    let meta = save.get("meta");
    let params = meta.and_then(|m| m.get("newGameParams"));
    let first_text = |candidates: &[Option<&Value>], fallback: &str| -> String {
        candidates
            .iter()
            .find_map(|c| c.and_then(Value::as_str))
            .unwrap_or(fallback)
            .to_owned()
    };
    let state = save.get("state");
    // Port saves keep the start parameters of the session here (`SavedPlayableSession.state.params`,
    // `StartGameParams`, serialized camelCase). The web keeps `seed` at the top level of the save.
    let session = save
        .get("playable")
        .and_then(|p| p.get("state"))
        .and_then(|s| s.get("params"));
    let count = |key: &str| {
        state
            .and_then(|s| s.get(key))
            .and_then(Value::as_array)
            .map_or(0, |items| items.len() as u64)
    };
    let meta_text = |key: &str| meta.and_then(|m| m.get(key));
    SaveSlotMeta {
        label: js_trim(meta_text("label").and_then(Value::as_str).unwrap_or("")).to_owned(),
        tura: state
            .and_then(|s| s.get("turn"))
            .and_then(Value::as_u64)
            .unwrap_or(0),
        saved_at: first_text(&[meta_text("savedAt")], ""),
        map_size: first_text(
            &[
                params.and_then(|p| p.get("mapSize")),
                session.and_then(|p| p.get("mapSize")),
                meta_text("loadMapSize"),
            ],
            "—",
        ),
        world_type: first_text(
            &[
                params.and_then(|p| p.get("worldType")),
                params.and_then(|p| p.get("typSwiata")),
                session.and_then(|p| p.get("typSwiata")),
                session.and_then(|p| p.get("worldType")),
                meta_text("loadTypSwiata"),
            ],
            "",
        ),
        civ_id: first_text(
            &[
                params.and_then(|p| p.get("civId")),
                session.and_then(|p| p.get("civId")),
                meta_text("loadCivId"),
            ],
            "—",
        ),
        units_count: count("units"),
        cities_count: count("cities"),
        seed: save
            .get("seed")
            .and_then(Value::as_u64)
            .or_else(|| session.and_then(|p| p.get("seed")).and_then(Value::as_u64))
            .unwrap_or(0),
        save_origin: if meta_text("saveOrigin").and_then(Value::as_str) == Some("playtest") {
            "playtest".to_owned()
        } else {
            String::new()
        },
    }
}

/// Writes `bytes` to `path` through a temporary file and a rename, so a failed write
/// leaves the previous file in place and no temporary file behind.
fn write_atomic(path: &Path, bytes: &[u8], context: &str) -> Result<(), SaveSlotError> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| SaveSlotError::io(context, error))?;
    }
    let mut tmp_name = path.as_os_str().to_owned();
    tmp_name.push(".tmp");
    let tmp = PathBuf::from(tmp_name);
    let write = || -> std::io::Result<()> {
        let mut file = fs::File::create(&tmp)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        fs::rename(&tmp, path)
    };
    write().map_err(|error| {
        let _ = fs::remove_file(&tmp);
        SaveSlotError::io(context, error)
    })
}

fn read_bytes(path: &Path, slot: &str) -> Result<Vec<u8>, SaveSlotError> {
    match fs::read(path) {
        Ok(bytes) => Ok(bytes),
        Err(error) if error.kind() == ErrorKind::NotFound => Err(SaveSlotError::not_found(slot)),
        Err(error) => Err(SaveSlotError::io("cannot read save", error)),
    }
}

fn to_text(bytes: Vec<u8>, slot: &str) -> Result<String, SaveSlotError> {
    String::from_utf8(bytes).map_err(|_| SaveSlotError::corrupt(slot, "not UTF-8"))
}

/// Parses a save text; anything that is not a JSON object is corrupt.
fn parse_save(text: &str, slot: &str) -> Result<Value, SaveSlotError> {
    match serde_json::from_str::<Value>(text) {
        Ok(value @ Value::Object(_)) => Ok(value),
        Ok(_) => Err(SaveSlotError::corrupt(slot, "not a JSON object")),
        Err(error) => Err(SaveSlotError::corrupt(slot, &error.to_string())),
    }
}

fn write_meta(
    dir: &Path,
    slot: &str,
    meta: &SaveSlotMeta,
    content_hash: String,
) -> Result<(), SaveSlotError> {
    let file = MetaFile {
        meta: meta.clone(),
        content_hash,
    };
    let json = serde_json::to_vec(&file)
        .map_err(|error| SaveSlotError::new("io", format!("cannot serialize meta: {error}")))?;
    write_atomic(&meta_path(dir, slot)?, &json, "cannot write save meta")
}

/// Stores a save: the text unchanged, then its meta header with the label and the time the
/// caller gives (web `buildSaveSlotMeta`, `save.ts:250`; the engine does not carry either).
/// The label and the time are checked before anything is written. A failed meta write is
/// not an error for the save (web `saveToLocal`, `save.ts:810`): the stale meta is removed,
/// and a header that is left over is ignored by the list because its hash does not match.
pub fn store_save(
    dir: &Path,
    slot: &str,
    content: &str,
    label: &str,
    saved_at: &str,
) -> Result<SaveSlotMetaDto, SaveSlotError> {
    let path = save_path(dir, slot)?;
    let value = serde_json::from_str::<Value>(content)
        .ok()
        .filter(Value::is_object)
        .ok_or_else(|| {
            SaveSlotError::new("invalid_content", "save content is not a JSON object")
        })?;
    let label = checked_label(label)?;
    checked_saved_at(saved_at)?;
    write_atomic(&path, content.as_bytes(), "cannot write save")?;
    let mut meta = derive_meta(&value);
    meta.label = label;
    meta.saved_at = saved_at.to_owned();
    if let Err(error) = write_meta(dir, slot, &meta, content_hash(content.as_bytes())) {
        log::warn!("save meta for slot {slot} not written: {}", error.message);
        let _ = fs::remove_file(meta_path(dir, slot)?);
    }
    Ok(SaveSlotMetaDto {
        slot_id: slot.to_owned(),
        meta,
    })
}

/// Returns the save text exactly as stored. Missing slot → `not_found`; a file that
/// is not a JSON object → `corrupt`.
pub fn load_save(dir: &Path, slot: &str) -> Result<String, SaveSlotError> {
    let text = to_text(read_bytes(&save_path(dir, slot)?, slot)?, slot)?;
    parse_save(&text, slot)?;
    Ok(text)
}

fn remove_if_exists(path: &Path, context: &str) -> Result<bool, SaveSlotError> {
    match fs::remove_file(path) {
        Ok(()) => Ok(true),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(false),
        Err(error) => Err(SaveSlotError::io(context, error)),
    }
}

/// Removes the save and its meta. `not_found` when the slot had no save.
pub fn remove_save(dir: &Path, slot: &str) -> Result<(), SaveSlotError> {
    let removed_save = remove_if_exists(&save_path(dir, slot)?, "cannot delete save")?;
    remove_if_exists(&meta_path(dir, slot)?, "cannot delete save meta")?;
    if removed_save {
        Ok(())
    } else {
        Err(SaveSlotError::not_found(slot))
    }
}

/// Reads the meta header of a slot whose save hashes to `content_hash`. A missing, corrupt or
/// stale header (written for other save text) is `None`; the caller then reads the full save.
fn read_meta(dir: &Path, slot: &str, content_hash: &str) -> Option<SaveSlotMeta> {
    let path = meta_path(dir, slot).ok()?;
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(error) if error.kind() == ErrorKind::NotFound => return None,
        Err(error) => {
            log::warn!("cannot read save meta {}: {error}", path.display());
            return None;
        }
    };
    match serde_json::from_str::<MetaFile>(&text) {
        Ok(file) if file.content_hash == content_hash => Some(file.meta),
        Ok(_) => {
            log::warn!(
                "save meta {} does not match its save; ignored",
                path.display()
            );
            None
        }
        Err(error) => {
            log::warn!("save meta {} is corrupt: {error}", path.display());
            None
        }
    }
}

/// One slot for the list. A valid header is used as it is; otherwise the full save gives the
/// meta, with the label and the time taken from the save as the web does (`save.ts:250`).
fn entry_for(dir: &Path, slot: &str) -> Result<SaveSlotMetaDto, SaveSlotError> {
    let bytes = read_bytes(&save_path(dir, slot)?, slot)?;
    if let Some(meta) = read_meta(dir, slot, &content_hash(&bytes)) {
        return Ok(SaveSlotMetaDto {
            slot_id: slot.to_owned(),
            meta,
        });
    }
    let value = parse_save(&to_text(bytes, slot)?, slot)?;
    Ok(SaveSlotMetaDto {
        slot_id: slot.to_owned(),
        meta: derive_meta(&value),
    })
}

/// Lists the slots sorted by id (web `listSaves`). A slot with a valid meta header is
/// listed from it; otherwise from the full save. A damaged slot is skipped with a log
/// line and does not stop the list. A missing directory is an empty list.
pub fn list_entries(dir: &Path) -> Result<Vec<SaveSlotMetaDto>, SaveSlotError> {
    let entries = match fs::read_dir(dir) {
        Ok(entries) => entries,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(SaveSlotError::io("cannot list saves", error)),
    };
    let mut slots = Vec::new();
    for entry in entries.flatten() {
        let is_file = entry.file_type().is_ok_and(|kind| kind.is_file());
        let name = entry.file_name();
        let Some(slot) = name.to_str().and_then(|n| n.strip_suffix(SAVE_SUFFIX)) else {
            continue;
        };
        // Names that are not slot ids are refused by `entry_for` (through `save_path`) before any
        // read, so they are logged and skipped there; no second check is needed here.
        if is_file {
            slots.push(slot.to_owned());
        }
    }
    slots.sort();
    Ok(slots
        .iter()
        .filter_map(|slot| match entry_for(dir, slot) {
            Ok(entry) => Some(entry),
            Err(error) => {
                log::warn!("skipping save slot {slot}: {}", error.message);
                None
            }
        })
        .collect())
}

/// The last played slot, only when it still names an existing save.
pub fn read_last_played(dir: &Path) -> Option<String> {
    let text = fs::read_to_string(dir.join(LAST_PLAYED_FILE)).ok()?;
    let slot = text.trim();
    let path = save_path(dir, slot).ok()?;
    path.is_file().then(|| slot.to_owned())
}

/// Stores the last played slot; the slot must hold a save.
pub fn store_last_played(dir: &Path, slot: &str) -> Result<(), SaveSlotError> {
    if !save_path(dir, slot)?.is_file() {
        return Err(SaveSlotError::not_found(slot));
    }
    write_atomic(
        &dir.join(LAST_PLAYED_FILE),
        slot.as_bytes(),
        "cannot write last played slot",
    )
}

/// Slot listing for the frontend (`SaveSlotsDto`).
pub fn slots_dto(dir: &Path) -> Result<SaveSlotsDto, SaveSlotError> {
    Ok(SaveSlotsDto {
        slots: list_entries(dir)?,
        last_played: read_last_played(dir),
        autosaves: Vec::new(),
        storage_available: true,
        disk_slot_prefix: DISK_SLOT_PREFIX,
    })
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| {
            u64::try_from(elapsed.as_millis()).unwrap_or(u64::MAX)
        })
}

/// Only the `main` window may use the save commands; every other window is refused.
pub fn ensure_main_window(label: &str) -> Result<(), SaveSlotError> {
    if label == MAIN_WINDOW {
        Ok(())
    } else {
        Err(SaveSlotError::new(
            "forbidden_window",
            format!("save commands are not for window {label:?}"),
        ))
    }
}

fn saves_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, SaveSlotError> {
    app.path()
        .app_data_dir()
        .map(|dir| dir.join(SAVES_DIR))
        .map_err(|error| SaveSlotError::new("io", format!("cannot resolve app data dir: {error}")))
}

/// Lists the slots (`SaveSlotsDto`).
#[tauri::command]
pub fn list_saves<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
) -> Result<SaveSlotsDto, SaveSlotError> {
    ensure_main_window(window.label())?;
    slots_dto(&saves_dir(&app)?)
}

/// Stores the save text in a slot with its label and time (ISO UTC, given by the frontend as
/// the web does); returns the new meta header.
#[tauri::command]
pub fn write_save<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
    slot: String,
    content: String,
    label: String,
    saved_at: String,
) -> Result<SaveSlotMetaDto, SaveSlotError> {
    ensure_main_window(window.label())?;
    store_save(&saves_dir(&app)?, &slot, &content, &label, &saved_at)
}

/// Returns the save text of a slot, byte for byte as stored.
#[tauri::command]
pub fn read_save<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
    slot: String,
) -> Result<String, SaveSlotError> {
    ensure_main_window(window.label())?;
    load_save(&saves_dir(&app)?, &slot)
}

/// Deletes a slot.
#[tauri::command]
pub fn delete_save<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
    slot: String,
) -> Result<(), SaveSlotError> {
    ensure_main_window(window.label())?;
    remove_save(&saves_dir(&app)?, &slot)
}

/// Returns a new unique slot id for a label.
#[tauri::command]
pub fn allocate_save_slot<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
    label: String,
) -> Result<String, SaveSlotError> {
    ensure_main_window(window.label())?;
    allocate_slot_id(&saves_dir(&app)?, &label, now_ms())
}

/// Stores the last played slot.
#[tauri::command]
pub fn set_last_played<R: Runtime>(
    app: AppHandle<R>,
    window: Webview<R>,
    slot: String,
) -> Result<(), SaveSlotError> {
    ensure_main_window(window.label())?;
    store_last_played(&saves_dir(&app)?, &slot)
}

#[cfg(test)]
#[path = "save_slots_tests.rs"]
mod tests;
