STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry. Runda 2: tytuł okna 3D bez wybranego języka idzie za językiem systemu (wariant A, decyzja orkiestratora z DOPISKU 2026-12-31, RUNDA 2).
ZMIANY/COMMIT: kod: c2491a2e2a (gałąź claude-wip/d5-okna-3d, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-okna-3d; baza kodu 62a2ddbdfd1ae9d53909383af6607dfab17ebea6). Commit raportu tej rundy: SHA w polu commit (ostatni commit gałęzi). Allowlista użyta: src-tauri/src/settings.rs (SYSTEM_LANGUAGE, window_title_for, komenda set_system_language, testy); src-tauri/src/gpu3d/mod.rs (system_language_changed: aktualizacja tytułu już zbudowanego okna i okna paneli, tylko gdy brak wyboru); src-tauri/src/lib.rs (jedna linia: rejestracja settings::set_system_language w generate_handler!); tests/bridge_contract.cjs i rust-port/engine/tests/bridge_contract.rs (lista komend, +1 wpis); src-tauri/frontend-v2/src/controller/commands.ts (stała TAURI_SET_SYSTEM_LANGUAGE); src-tauri/frontend-v2/src/controller/languageSetting.ts (reportSystemLanguage, nie rzuca); src-tauri/frontend-v2/src/controller/languageSetting.test.mjs (2 testy); src-tauri/frontend-v2/src/main.ts (wywołanie reportSystemLanguage przed createLanguageSetting().load(), import). Cargo.toml i Cargo.lock NIE zmienione. gra/ NIE zmienione. Nowa komenda NIE zapisuje wyboru gracza (settings.json bez zmian; test languageSetting „never stored as the choice” i brak write_key w ścieżce komendy).
TESTY:
- cargo +1.100.1 test --locked --lib settings:: : 15 passed, 0 failed (bez cechy gpu3d).
- cargo +1.100.1 test --locked --lib --features gpu3d settings:: : 15 passed, 0 failed.
- Test tytułu dla braku wyboru z językiem systemu: without_a_choice_the_window_title_follows_the_system_language (system PL → „Civ The Game - mapa 3D” / „panele bitwy”; system EN → EN; brak systemu → EN; wybór gracza wygrywa w obu kierunkach).
- Mutacja czerwieni: window_language_for ignorujące język systemu (negotiate(language.unwrap_or(FALLBACK))) → 1 FAILED (without_a_choice_the_window_title_follows_the_system_language); plik przywrócony, 15/15 zielone.
- cargo +1.100.1 clippy --locked --lib -- -D warnings : rc=0; z --features gpu3d -- -D warnings : rc=0.
- cargo +1.100.1 fmt --check (settings.rs, gpu3d/mod.rs, lib.rs) : rc=0.
- node --test tests/bridge_contract.cjs : PASS (kontrakt komend, 15 wpisów w obu listach; sonda behawioralna shella PASS). Czas ~17 min (kompilacja tymczasowej kopii).
- frontend-v2: npm run typecheck rc=0; npm run check rc=0 (verify-port-completeness bez_wpisu=0); node --test src/controller/languageSetting.test.mjs src/main.language.test.mjs: 14/14; node --test src/battlePanels/*.test.mjs src/map3d/*.test.mjs (razem z powyższymi): 56 pass, 0 fail.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs : 715 pass, 0 fail.
- node tools/i18n/check-new-code-en.mjs --base 62a2ddbdfd1ae9d53909383af6607dfab17ebea6 : 0 hit(s) (błąd znaleziony i naprawiony: polski komentarz w commands.ts, poprawiony w commicie przez --amend), 2 ostrzeżenia (nieblokujące: literał testowy „Civ The Game - panele bitwy” w settings.rs, oczekiwana wartość tytułu PL).
- git diff --check : czysto.
- NIE SPRAWDZONO: uruchomienie natywnej aplikacji Tauri i zmiana języka w działającym oknie (zakaz dispatchu); testy gpu3d:: z adapterem GPU (14 ignorowanych, jak w rundzie 1 – pomiary wydajności, bez wpływu na tytuły); mutacja po stronie frontendu (reportSystemLanguage) nie wykonana osobno.
BLOKADY: brak blokad bramek. Ryzyka do oceny przez Evaluatora:
  1. Kolejność startu: okno 3D powstaje w setup() (gpu3d::setup), zanim frontend wyśle set_system_language. Dlatego komenda od razu aktualizuje istniejące okno (set_title + eval lang) przez gpu3d::system_language_changed, tylko gdy brak zapisanego wyboru. Nie zweryfikowano w działającym oknie (zakaz); dowód to kod i testy kontraktu.
  2. Język strony map3d bez wyboru ustawia skrypt strony z navigator.languages (bez zmian z rundy 1/obrony); set_system_language dodatkowo ustawia lang przez eval set_document_lang_script(None) – zgodnie z systemem, nie nadpisuje wyboru.
  3. Panele bitwy: panel_window::set_language(app, None) wywoływane przy każdej komendzie set_system_language, ale tylko gdy nie ma wyboru; nie zmienia desk.language (było None).
  4. Ostrzeżenia KOD-EN (2) dotyczą literału testowego z polskim tytułem – zgodnie z regułą, nieblokujące.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator (runda 2): weryfikacja DOPISKU RUNDA 2 (lib.rs tylko 1 linia; brak zmian Cargo; nowa komenda nie zapisuje wyboru; test PL/EN dla braku wyboru z mutacją; kontrakt komend zielony), następnie Final Control. Decyzja właściciela z rundy 1 (pkt 1) rozstrzygnięta przez orkiestratora jako wariant A.
DEPLOY/PUSH: NIE WYKONANO
