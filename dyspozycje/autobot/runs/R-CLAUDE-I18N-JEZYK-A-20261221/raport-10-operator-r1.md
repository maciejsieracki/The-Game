STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-JEZYK-A-20261221
GOAL: komendy Tauri get_language_setting / set_language_setting; język w settings.json w app_config_dir; None gdy brak; walidacja pl/en; zapis atomowy; rejestracja + typy frontu (sam kontrakt)
ZMIANY/COMMIT: 10e5afeb5723331a684e81cd0c450969530b7b37 (worktree /tmp/claude-0/s/652261097068/op-jez-wt, gałąź claude-wip/jezyk-a)
 - src-tauri/src/settings.rs (nowy): read_language/write_language (logika na katalogu), SettingsError{code: unsupported_language|io, message}, komendy. Walidacja wg civ_i18n::SUPPORTED_LANGS (dokładne dopasowanie, bez normalizacji wielkości liter). Zapis: settings.json.tmp + sync_all + rename; zachowuje inne klucze poprawnego pliku; uszkodzony/nie-obiekt/nieznany język w pliku -> None + log::warn.
 - src-tauri/src/lib.rs: pub mod settings + 2 komendy w generate_handler!.
 - src-tauri/Cargo.toml: civ-i18n (path), log 0.4; Cargo.lock (+148 linii: drzewo fluent z civ-i18n, bez --locked-upgrade innych crate'ów; generowane offline).
 - frontend-v2 controller/bridgeTypes.ts (SettingsError, SettingsErrorCode, GetLanguageSettingResponse, SetLanguageSettingArgs, SetLanguageSettingResponse), commands.ts (stałe TAURI_GET/SET_LANGUAGE_SETTING + re-eksport typów).
TESTY:
 PRZED: cargo test --locked (src-tauri): lib 11 passed.
 PO: cargo test --locked: lib 18 passed (7 nowych: brak pliku, round-trip+tworzenie katalogu, nadpisanie+zachowanie kluczy, uszkodzony JSON/nie-obiekt, nieznany/nie-string w pliku, odrzucenie "de","","PL","pl-PL","en " bez zmiany pliku, błąd IO bez pliku tmp). cargo clippy --locked --all-targets -D warnings: czysto. cargo fmt --check: OK (po rustfmt settings.rs).
 tsc --noEmit (frontend-v2): 3 błędy TS2307 w src/i18n/core.ts (brak @fluent/bundle, @fluent/langneg w symlinkowanym node_modules) — istniejące, niezwiązane (plik z INFRA-B); zero błędów w plikach zmienionych. NIE_ZMIERZONO tsc czystego (brak pakietów w środowisku).
 Target cargo (jezyk-target) usunięty po bramce.
BLOKADY: brak. Uwaga: komendy Tauri (AppHandle/app_config_dir) nie mają testu integracyjnego bez uruchamiania aplikacji (zakaz); pokryta logika na katalogu, cienka warstwa komend nietestowana jednostkowo. Brak wpisu w capabilities (core:default wystarcza dla własnych komend w tej konfiguracji, jak engine_command).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
