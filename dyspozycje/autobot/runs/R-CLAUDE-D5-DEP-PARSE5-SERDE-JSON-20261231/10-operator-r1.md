STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-PARSE5-SERDE-JSON-20261231
GOAL: Usunąć podatności z poz. 134 (parse5 high, pośrednia przez jsdom w src-tauri/frontend-v2) i 135 (serde_json, RUSTSEC-2026-0649/0650/0659) podbiciem wyłącznie w zgodnym zakresie (bez major, bez zmian manifestów, bez zmiany zachowania gry).

ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-deps-patch, gałąź claude-wip/d5-deps-patch, baza 9cab19ed6b (commit tematu: patrz sekcja COMMIT poniżej).
- Allowlista: **/Cargo.lock poza gra*, src-tauri/frontend-v2/package-lock.json, katalog runu.
- Zmienione (7 plików, 14+/14-):
  - rust-port/client/Cargo.lock, rust-port/engine/Cargo.lock, rust-port/renderer/Cargo.lock, rust-port/renderer/tools/web_compare/engine_inputs/Cargo.lock, rust-port/view-model/Cargo.lock, src-tauri/Cargo.lock: serde_json 1.0.154 -> 1.0.157 (checksum debc07d7...).
  - rust-port/spike-gpu-embed/Cargo.lock: serde_json 1.0.151 -> 1.0.157 (checksum debc07d7...).
  - src-tauri/Cargo.lock: nagłówek `version = 3` zostawiony (cargo 1.97 chciał zapisać 4; przywrócono ręcznie, cargo metadata --locked przechodzi).
- Frontend package-lock.json: BEZ ZMIAN. Próba `npm update parse5` (parse5 8.0.1 -> 8.1.1) cofnięta, patrz BLOKADY.
- Wybrana wersja: 1.0.157 (pierwsza łata dla wszystkich trzech advisories: 0649 i 0650 `>= 1.0.157`, 0659 `>= 1.0.156`). Nie wybrano 1.0.158 (najnowsza), by zmiana była minimalna.
- Brak zmian w gra/, manifestach (Cargo.toml, package.json), WERSJE.md, Cargo.toml.

TESTY:
PRZED (K1):
- npm audit --package-lock-only (src-tauri/frontend-v2): total 3 = critical 1 (vite <=6.4.5, fix tylko major 8.4.6), high 1 (parse5 7.0.0-8.1.0, pośrednia, isDirect false, fixAvailable true), moderate 1 (esbuild <=0.24.2, fix tylko major 0.28.2).
- cargo audit: narzędzie niezainstalowane (`no such command: audit`), instalacji nie wykonano (cztery rdzenie współdzielone z innymi tematami). Zamiast tego ręczne sprawdzenie: pobrano z raw.githubusercontent.com pliki advisory RUSTSEC-2026-0649/0650/0659 (crates/serde_json/); wszystkie trzy: patched >= 1.0.157 (0659: >= 1.0.156). Wersje w lockach PRZED: 1.0.154 (6 locków), 1.0.151 (spike-gpu-embed).
- Plik .github/workflows/dependency-audit.yml nie istnieje w tym drzewie; listę lockfile'ów wzięto z git ls-files.

PO (K3):
- npm audit: parse5 NADAL high (lock frontendu niezmieniony). esbuild i vite bez zmian (fix tylko major, poza zakresem). Wynik: total 3, jak przed.
- serde_json: wszystkie 7 locków = 1.0.157 (grep `^name = "serde_json"`); usunięte z zakresu 0649/0650/0659 wg zakresów advisory.
- cargo audit nadal niedostępny; ręczna weryfikacja jak wyżej.

Bramki (K4):
- node tools/cargo-locked-check.mjs: rc 0, workflow=13 komend-cargo=51 Cargo.lock=8 naruszeń=0. node --test tools/cargo-locked-check.test.mjs: pass.
- npm ci --ignore-scripts w src-tauri/frontend-v2 (worktree), potem npm run check: rc 0 (wszystkie kroki check, verify-port-completeness: bez_wpisu=0).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 715, pass 715, fail 0.
- git diff --check: rc 0.
- cargo +1.100.1 test --locked --all-targets --no-fail-fast oraz cargo +1.100.1 clippy --locked --all-targets -- -D warnings, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, prywatny CARGO_TARGET_DIR=.../wt-deps-patch/.target usuwany po każdym crate:
  - rust-port/engine: test rc 0 (5986 passed, 0 failed), clippy rc 0
  - rust-port/view-model: test rc 0 (passed, 0 failed), clippy rc 0
  - rust-port/client: test rc 0 (passed, 0 failed), clippy rc 0
  - rust-port/i18n (bez zmiany locka, uruchomione dla porządku): test rc 0, clippy rc 0
  - src-tauri: test rc 0 (85 passed, 0 failed), clippy rc 0
  - rust-port/renderer: test rc 0 (866 passed, 0 failed), clippy rc 0
  - rust-port/renderer/tools/web_compare/engine_inputs: test rc 0, clippy rc 0
  - rust-port/spike-gpu-embed: test rc 0 (44 passed, 0 failed), clippy rc 0
- Czas: cała seria 08:35-10:15 (ok. 1 h 40 min), przy obciążeniu load ~8-10 na 4 rdzeniach (inne tematy). Czasów CPU per crate nie zmierzono (pomiar TIMEFORMAT nie trafił do logu). Dysk: po każdym crate usunięto .target, wolne miejsce ok. 9-13 GB.
- Brak zmian zachowania gry: testy parytetu (parity_suite, p6_*) przeszły w engine.
- Nie uruchamiano harnessów jsdom ani natywnej aplikacji Tauri (zakaz z dispatchu).

BLOKADY:
1. parse5 (poz. 134) NIE NAPRAWIONE, wymaga decyzji właściciela. Najmniejsze podbicie parse5 w zakresie ^8.0.1 to 8.1.0/8.1.1 (8.1.0 nadal w zakresie podatnym `7.0.0 - 8.1.0`, więc potrzebne 8.1.1). Parse5 8.1.1 wymaga `entities ^9.0.0` (dziś entities 8.1.0), czyli MAJOR transitywny. Jedynym konsumentem entities w tym locku jest parse5 (sprawdzone), a cała ścieżka to łańcuch devDependencies (jsdom 29.1.1 -> parse5). `npm update parse5 --package-lock-only` dało: parse5 8.0.1 -> 8.1.1, entities 8.1.0 -> 9.0.0 (w lock: 7 linii). Zgodnie z K2 („wymagany major: zostawić i zgłosić”) zmiana cofnięta z kopii (`package-lock.json` == HEAD).
   Decyzja do podjęcia: (a) zaakceptować major entities 8 -> 9 wyłącznie w devDependencies (dev-tooling testów jsdom, nie w bundlu gry; trzeba wtedy ponownie uruchomić npm run check i node --test oraz harnessy jsdom, których nie uruchamiałem), albo (b) poczekać na jsdom wydający parse5 8.1.x z entities 8, albo (c) pozostawić podatność (dev-only, nie w runtime Tauri). Operator nie przyjmuje tej decyzji samodzielnie.
2. esbuild (moderate) i vite (critical) — poza tym tematem, fix wymaga major (esbuild 0.28.2, vite 8.4.6). Zgłoszone, nietknięte.
3. cargo audit niezainstalowany — weryfikacja serde_json ręczna z plików advisory. Jeśli wymagany jest oficjalny wynik narzędzia, trzeba `cargo install cargo-audit` (osobny krok, nie wykonany).

RUNDY: 1/10 (dispatch podawał 1/5; treść zadania: 1/10). Decyzja wymagana po tej rundzie: parse5 (blokada 1).

NASTĘPNY KROK: właściciel rozstrzyga blokadę 1 (a/b/c). Po decyzji (a): podbicie parse5 8.1.1 + entities 9.0.0 w src-tauri/frontend-v2/package-lock.json, pełne bramki frontendu i harnessy jsdom, potem Evaluator/Final Control. Po decyzji (c): zamknięcie pozycji 134 z adnotacją dev-only.

COMMIT: git -c user.name=Claude -c user.email=noreply@anthropic.com commit na claude-wip/d5-deps-patch, pliki: 7 Cargo.lock + katalog runu (git add konkretnych plików, bez -A). Trailery commit message zgodne z atrybucją systemową sesji: Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS.

DEPLOY/PUSH: NIE WYKONANO
