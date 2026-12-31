//! App settings persisted in the Tauri app config directory (`settings.json`).
//!
//! Part A of the language selection (R-CLAUDE-I18N-JEZYK-A-20261221): only the
//! stored language is handled here.  The file is NOT part of the save game and
//! NOT frontend `localStorage`.  Absence of the file or of the value means
//! "no choice yet" (`None`); the frontend then falls back to the system
//! language and finally to EN.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

use civ_i18n::SUPPORTED_LANGS;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use tauri::{AppHandle, Manager, Runtime};

/// File name inside the app config directory.
pub const SETTINGS_FILE: &str = "settings.json";
const LANGUAGE_KEY: &str = "language";
const MAP_VIEW_KEY: &str = "mapView";

/// Error returned to the frontend by the settings commands.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SettingsError {
    /// `unsupported_language`, `unsupported_map_view` or `io`.
    pub code: &'static str,
    pub message: String,
}

impl SettingsError {
    fn unsupported(requested: &str) -> Self {
        Self {
            code: "unsupported_language",
            message: format!(
                "unsupported language {requested:?}; available: {}",
                SUPPORTED_LANGS.join(", ")
            ),
        }
    }

    fn io(context: &str, error: impl std::fmt::Display) -> Self {
        Self {
            code: "io",
            message: format!("{context}: {error}"),
        }
    }
}

/// Reads the whole settings object; a missing or corrupt file yields an empty
/// map (corruption is logged).
fn read_settings(dir: &Path) -> Map<String, Value> {
    let path = dir.join(SETTINGS_FILE);
    let text = match fs::read_to_string(&path) {
        Ok(text) => text,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Map::new(),
        Err(error) => {
            log::warn!("cannot read {}: {error}", path.display());
            return Map::new();
        }
    };
    match serde_json::from_str::<Value>(&text) {
        Ok(Value::Object(map)) => map,
        Ok(_) => {
            log::warn!("{} is not a JSON object; ignoring it", path.display());
            Map::new()
        }
        Err(error) => {
            log::warn!(
                "{} is not valid JSON ({error}); ignoring it",
                path.display()
            );
            Map::new()
        }
    }
}

/// Stored language, or `None` when the file/value is missing, corrupt or names
/// a language that is no longer available.
pub fn read_language(dir: &Path) -> Option<String> {
    let map = read_settings(dir);
    let value = map.get(LANGUAGE_KEY)?;
    match value.as_str() {
        Some(lang) if SUPPORTED_LANGS.contains(&lang) => Some(lang.to_owned()),
        _ => {
            log::warn!("stored language {value} is not available; ignoring it");
            None
        }
    }
}

/// Validates and stores the language atomically (temp file + rename); other
/// keys of an existing valid settings file are preserved.
pub fn write_language(dir: &Path, language: &str) -> Result<String, SettingsError> {
    let lang = SUPPORTED_LANGS
        .iter()
        .copied()
        .find(|supported| *supported == language)
        .ok_or_else(|| SettingsError::unsupported(language))?;
    write_key(dir, LANGUAGE_KEY, Value::String(lang.to_owned()))?;
    Ok(lang.to_owned())
}

/// Language of the system, reported once by the frontend at start
/// ([`set_system_language`]). It is not a choice and is never written to
/// `settings.json`; it lives only for this process.
static SYSTEM_LANGUAGE: Mutex<Option<&'static str>> = Mutex::new(None);

fn system_language() -> Option<&'static str> {
    *SYSTEM_LANGUAGE
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
}

/// Language of the native windows: the stored choice; without one the system
/// language; EN (the fallback) when neither is known.
fn window_language_for(language: Option<&str>, system: Option<&str>) -> &'static str {
    civ_i18n::negotiate(language.or(system).unwrap_or(civ_i18n::FALLBACK_LANG))
}

fn window_language(language: Option<&str>) -> &'static str {
    window_language_for(language, system_language())
}

/// Window title from a key of `locales/*/common.ftl`, in the stored language
/// or, without a choice, in the system language (EN when unknown).
#[must_use]
pub fn window_title(language: Option<&str>, key: &str) -> String {
    window_title_for(language, system_language(), key)
}

fn window_title_for(language: Option<&str>, system: Option<&str>, key: &str) -> String {
    civ_i18n::Localizer::new(window_language_for(language, system)).t(key, &[])
}

/// Script that sets `lang` of the page's `<html>` element to the stored language.
#[must_use]
pub fn set_document_lang_script(language: Option<&str>) -> String {
    let lang = serde_json::to_string(window_language(language)).unwrap_or_else(|_| "\"en\"".into());
    format!("document.documentElement.lang = {lang};")
}

/// Init script of a page: sets `lang` before its scripts run, whether or not
/// `<html>` exists yet when the script starts. With a stored choice it also
/// marks `<html data-civ-lang>`, so the page keeps the choice. Without a choice
/// it does nothing: the page then takes the language of the system itself
/// (`navigator.languages`), as the main window does.
#[must_use]
pub fn document_lang_init_script(language: Option<&str>) -> String {
    if language.is_none() {
        return String::new();
    }
    let set = set_document_lang_script(language);
    format!(
        "(function () {{ function apply() {{ {set} \
         document.documentElement.setAttribute('data-civ-lang', document.documentElement.lang); }} \
         if (document.documentElement) {{ apply(); }} \
         else {{ document.addEventListener('DOMContentLoaded', apply); }} }})();"
    )
}

/// Stores one key atomically (temp file + rename), keeping the other keys of
/// an existing valid settings file.
fn write_key(dir: &Path, key: &str, value: Value) -> Result<(), SettingsError> {
    let mut map = read_settings(dir);
    map.insert(key.to_owned(), value);
    let mut json = serde_json::to_string_pretty(&Value::Object(map))
        .map_err(|error| SettingsError::io("cannot serialize settings", error))?;
    json.push('\n');

    fs::create_dir_all(dir)
        .map_err(|error| SettingsError::io("cannot create config dir", error))?;
    let final_path = dir.join(SETTINGS_FILE);
    let tmp_path = dir.join(format!("{SETTINGS_FILE}.tmp"));
    let write = || -> std::io::Result<()> {
        let mut file = fs::File::create(&tmp_path)?;
        file.write_all(json.as_bytes())?;
        file.sync_all()?;
        fs::rename(&tmp_path, &final_path)
    };
    write().map_err(|error| {
        let _ = fs::remove_file(&tmp_path);
        SettingsError::io("cannot write settings", error)
    })
}

/// Map view of the `main` window (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221):
/// the 2D SVG map or the native 3D window `map3d` (feature `gpu3d`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MapView {
    #[serde(rename = "2d")]
    TwoD,
    #[serde(rename = "3d")]
    ThreeD,
}

impl MapView {
    /// Wire/settings value (`"2d"` / `"3d"`).
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::TwoD => "2d",
            Self::ThreeD => "3d",
        }
    }

    /// Parses the wire/settings value; anything else is `None`.
    #[must_use]
    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "2d" => Some(Self::TwoD),
            "3d" => Some(Self::ThreeD),
            _ => None,
        }
    }

    /// View actually shown: 3D needs a working 3D window; with none the game
    /// falls back to 2D. Without a stored choice 3D is the default when available.
    #[must_use]
    pub fn effective(stored: Option<Self>, available: bool) -> Self {
        if available {
            stored.unwrap_or(Self::ThreeD)
        } else {
            Self::TwoD
        }
    }
}

/// Stored map view, or `None` when missing, corrupt or unknown.
pub fn read_map_view(dir: &Path) -> Option<MapView> {
    let map = read_settings(dir);
    let value = map.get(MAP_VIEW_KEY)?;
    let parsed = value.as_str().and_then(MapView::parse);
    if parsed.is_none() {
        log::warn!("stored map view {value} is not valid; ignoring it");
    }
    parsed
}

/// Validates and stores the map view; returns the stored value.
pub fn write_map_view(dir: &Path, view: &str) -> Result<MapView, SettingsError> {
    let parsed = MapView::parse(view).ok_or_else(|| SettingsError {
        code: "unsupported_map_view",
        message: format!("unsupported map view {view:?}; available: 2d, 3d"),
    })?;
    write_key(dir, MAP_VIEW_KEY, Value::String(parsed.as_str().to_owned()))?;
    Ok(parsed)
}

/// App config directory (`settings.json` lives here).
pub fn config_dir_of<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, SettingsError> {
    config_dir(app)
}

fn config_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, SettingsError> {
    app.path()
        .app_config_dir()
        .map_err(|error| SettingsError::io("cannot resolve app config dir", error))
}

/// Returns the stored language (`"pl"` / `"en"`) or `null` when none was chosen.
#[tauri::command]
pub fn get_language_setting<R: Runtime>(
    app: AppHandle<R>,
) -> Result<Option<String>, SettingsError> {
    Ok(read_language(&config_dir(&app)?))
}

/// Stores the language of the system, reported once by the frontend at start.
/// It is not a choice: `settings.json` is not touched. Returns the language
/// used (`pl` / `en`). The 3D window is built before the frontend starts, so
/// its title is updated here when there is no stored choice.
#[tauri::command]
pub fn set_system_language<R: Runtime>(app: AppHandle<R>, language: String) -> String {
    let lang = civ_i18n::negotiate(&language);
    *SYSTEM_LANGUAGE
        .lock()
        .unwrap_or_else(PoisonError::into_inner) = Some(lang);
    #[cfg(feature = "gpu3d")]
    crate::gpu3d::system_language_changed(&app);
    #[cfg(not(feature = "gpu3d"))]
    let _ = app;
    lang.to_owned()
}

/// Stores the language; rejects anything that is not in `locales/`.  Returns the stored value.
#[tauri::command]
pub fn set_language_setting<R: Runtime>(
    app: AppHandle<R>,
    language: String,
) -> Result<String, SettingsError> {
    write_language(&config_dir(&app)?, &language)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_dir() -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "civ-settings-test-{}-{}",
            std::process::id(),
            COUNTER.fetch_add(1, Ordering::SeqCst)
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn missing_file_yields_none() {
        let dir = temp_dir();
        assert_eq!(read_language(&dir), None);
        assert_eq!(read_language(&dir.join("does-not-exist")), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn write_then_read_round_trips_and_creates_dir() {
        let dir = temp_dir().join("nested");
        assert_eq!(write_language(&dir, "pl").unwrap(), "pl");
        assert_eq!(read_language(&dir), Some("pl".to_owned()));
        assert!(!dir.join("settings.json.tmp").exists());
        fs::remove_dir_all(dir.parent().unwrap()).unwrap();
    }

    #[test]
    fn overwrite_replaces_value_and_keeps_other_keys() {
        let dir = temp_dir();
        fs::write(dir.join(SETTINGS_FILE), r#"{"other": 7, "language": "pl"}"#).unwrap();
        write_language(&dir, "en").unwrap();
        assert_eq!(read_language(&dir), Some("en".to_owned()));
        let map = read_settings(&dir);
        assert_eq!(map.get("other"), Some(&Value::from(7)));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn corrupt_json_yields_none_and_can_be_overwritten() {
        let dir = temp_dir();
        fs::write(dir.join(SETTINGS_FILE), "{ not json").unwrap();
        assert_eq!(read_language(&dir), None);
        write_language(&dir, "en").unwrap();
        assert_eq!(read_language(&dir), Some("en".to_owned()));
        fs::write(dir.join(SETTINGS_FILE), "[1,2]").unwrap();
        assert_eq!(read_language(&dir), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn stored_unknown_or_non_string_language_yields_none() {
        let dir = temp_dir();
        fs::write(dir.join(SETTINGS_FILE), r#"{"language": "de"}"#).unwrap();
        assert_eq!(read_language(&dir), None);
        fs::write(dir.join(SETTINGS_FILE), r#"{"language": 5}"#).unwrap();
        assert_eq!(read_language(&dir), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn unknown_language_is_rejected_without_touching_the_file() {
        let dir = temp_dir();
        write_language(&dir, "pl").unwrap();
        for bad in ["de", "", "PL", "pl-PL", "en "] {
            let error = write_language(&dir, bad).unwrap_err();
            assert_eq!(error.code, "unsupported_language", "{bad:?}");
            assert!(error.message.contains("pl, en"));
        }
        assert_eq!(read_language(&dir), Some("pl".to_owned()));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn window_titles_follow_the_stored_language() {
        assert_eq!(
            window_title(Some("pl"), "window-title-map3d"),
            "Civ The Game - mapa 3D"
        );
        assert_eq!(
            window_title(Some("pl"), "window-title-battle-panels"),
            "Civ The Game - panele bitwy"
        );
        assert_eq!(
            window_title(Some("en"), "window-title-map3d"),
            "Civ The Game - 3D map"
        );
        assert_eq!(
            window_title(Some("en"), "window-title-battle-panels"),
            "Civ The Game - battle panels"
        );
    }

    #[test]
    fn without_a_choice_or_with_an_unknown_one_the_window_is_english() {
        assert_eq!(
            window_title(None, "window-title-map3d"),
            "Civ The Game - 3D map"
        );
        assert_eq!(
            window_title(Some("de"), "window-title-map3d"),
            "Civ The Game - 3D map"
        );
        assert_eq!(
            set_document_lang_script(None),
            "document.documentElement.lang = \"en\";"
        );
        assert_eq!(
            set_document_lang_script(Some("de")),
            "document.documentElement.lang = \"en\";"
        );
    }

    #[test]
    fn without_a_choice_the_window_title_follows_the_system_language() {
        let map = "window-title-map3d";
        let panels = "window-title-battle-panels";
        assert_eq!(
            window_title_for(None, Some("pl"), map),
            "Civ The Game - mapa 3D"
        );
        assert_eq!(
            window_title_for(None, Some("pl"), panels),
            "Civ The Game - panele bitwy"
        );
        assert_eq!(
            window_title_for(None, Some("en"), map),
            "Civ The Game - 3D map"
        );
        assert_eq!(
            window_title_for(None, Some("en"), panels),
            "Civ The Game - battle panels"
        );
        // No system language known: EN, as before.
        assert_eq!(window_title_for(None, None, map), "Civ The Game - 3D map");
        // A stored choice wins over the system language, in both directions.
        assert_eq!(
            window_title_for(Some("en"), Some("pl"), map),
            "Civ The Game - 3D map"
        );
        assert_eq!(
            window_title_for(Some("pl"), Some("en"), map),
            "Civ The Game - mapa 3D"
        );
    }

    #[test]
    fn page_language_script_names_the_stored_language() {
        assert_eq!(
            set_document_lang_script(Some("pl")),
            "document.documentElement.lang = \"pl\";"
        );
        assert_eq!(
            set_document_lang_script(Some("en")),
            "document.documentElement.lang = \"en\";"
        );
        let init = document_lang_init_script(Some("pl"));
        assert!(
            init.contains("document.documentElement.lang = \"pl\";"),
            "{init}"
        );
        assert!(init.contains("DOMContentLoaded"), "{init}");
        assert!(!init.contains("\"en\""), "{init}");
        assert!(init.contains("data-civ-lang"), "{init}");
    }

    #[test]
    fn without_a_choice_the_init_script_leaves_the_language_to_the_page() {
        // The page reads `navigator.languages` itself (public/map3d/index.html).
        assert_eq!(document_lang_init_script(None), "");
    }

    #[test]
    fn io_failure_is_reported_and_leaves_no_temp_file() {
        let dir = temp_dir();
        // A regular file where the config dir should be: create_dir_all fails.
        let blocker = dir.join("blocker");
        fs::write(&blocker, "x").unwrap();
        let error = write_language(&blocker, "en").unwrap_err();
        assert_eq!(error.code, "io");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn map_view_round_trips_keeps_language_and_rejects_unknown() {
        let dir = temp_dir();
        assert_eq!(read_map_view(&dir), None);
        write_language(&dir, "pl").unwrap();
        assert_eq!(write_map_view(&dir, "2d").unwrap(), MapView::TwoD);
        assert_eq!(read_map_view(&dir), Some(MapView::TwoD));
        assert_eq!(read_language(&dir), Some("pl".to_owned()));
        for bad in ["", "3D", "2d ", "svg"] {
            let error = write_map_view(&dir, bad).unwrap_err();
            assert_eq!(error.code, "unsupported_map_view", "{bad:?}");
        }
        assert_eq!(read_map_view(&dir), Some(MapView::TwoD));
        fs::write(dir.join(SETTINGS_FILE), r#"{"mapView": "4d"}"#).unwrap();
        assert_eq!(read_map_view(&dir), None);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn stored_choice_decides_the_view_after_a_restart() {
        use MapView::{ThreeD, TwoD};
        let dir = temp_dir();
        // No choice yet: 3D with `gpu3d`, 2D without it.
        assert_eq!(MapView::effective(read_map_view(&dir), true), ThreeD);
        assert_eq!(MapView::effective(read_map_view(&dir), false), TwoD);
        for (wire, with_3d) in [("2d", TwoD), ("3d", ThreeD), ("2d", TwoD)] {
            write_map_view(&dir, wire).unwrap();
            let stored = read_map_view(&dir);
            assert_eq!(stored.map(MapView::as_str), Some(wire));
            assert_eq!(MapView::effective(stored, true), with_3d);
            assert_eq!(MapView::effective(stored, false), TwoD);
        }
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn effective_view_defaults_to_3d_and_falls_back_to_2d() {
        use MapView::{ThreeD, TwoD};
        assert_eq!(MapView::effective(None, true), ThreeD);
        assert_eq!(MapView::effective(Some(TwoD), true), TwoD);
        assert_eq!(MapView::effective(Some(ThreeD), true), ThreeD);
        assert_eq!(MapView::effective(None, false), TwoD);
        assert_eq!(MapView::effective(Some(ThreeD), false), TwoD);
        assert_eq!(serde_json::to_value(ThreeD).unwrap(), Value::from("3d"));
    }
}
