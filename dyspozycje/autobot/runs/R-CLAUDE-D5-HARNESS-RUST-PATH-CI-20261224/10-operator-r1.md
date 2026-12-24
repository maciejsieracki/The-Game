# 10-operator-r1 — R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224
GOAL: Harness `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs` biegnie w CI przy każdej zmianie frontendu i czerwieni się po zepsuciu kreatora lub zmianie tekstu.

ZMIANY/COMMIT:
- Gałąź `claude-wip/d5-rust-path-ci`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-rust-path-ci`. Baza `49fc0717b`, dispatch `b82a3df96`.
- Commit 1: `c6427f54d` — harness, skrypt npm, krok CI, strażnik z testem i listą wyjątków.
- Commit 2: `997d661a1bce4a1ceab877283856d50c42b2a25d` (HEAD) — komunikaty, nazwy przypadków i logi nowego kodu po angielsku (poprawka po kontroli check-new-code-en).
- Allowlista, zmienione pliki (6, +394/−20): `.github/workflows/frontend-v2.yml` (+12), `src-tauri/frontend-v2/package.json` (+1), `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs`, nowe: `src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs`, `src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs`, `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json`.
- `gra/`: 0 zmian. `src/`, `locales/`, Rust: 0 zmian (zmiany w mutacjach cofnięte i zweryfikowane sumą SHA-256).
- Ten raport jest niezacommitowany (untracked).

TESTY:

Kryteria H1–H8:
- H1 OK. Skrypt `harness:newgame-rust-path` (wymaga `--pin-dir`). Krok „Harness Start Rust kreatora nowej gry (jsdom)” w istniejącym jobie `frontend-v2`, przed instalacją Playwright. Pin `edb8fb56` rozpakowany przez `git archive` z obiektu dociąganego krokiem „Fetch web pin objects”. Polecenie kroku wykonane lokalnie w świeżym płytkim klonie gałęzi (`git clone --depth 1`, `git fetch --depth=1` pinu, `npm ci`): exit 0, 24 przypadki, 0 niespełnionych. Uwaga: w replayu pominięto `rm -rf "$pin_dir"` z kroku, bo katalog był świeży (no-op); w workflow krok zostaje.
- H2 OK. Teksty oczekiwane czytane z `locales/pl/*.ftl` przez `@fluent/bundle` (`useIsolating: false`, jak `src/i18n/core.ts`). Liczba przypadków: **locale=7** (ładowanie, komunikat błędu, „Ponów odczyt danych”, „Wróć”, komunikat błędu z HTML, „Start zablokowany”, „Utwórz grę”), **brzmienie=2** dosłownie z uzasadnieniem (notatka „Niedostępne w tej wersji: ”, ostrzeżenie „Podgląd startu niedostępny w tej wersji gry.”: deklaracje ograniczeń produktu, zmiana kopii ma czerwienić), **dane=6** (wejścia dosłowne, bez kopii), **strukturalne=9** (klasy, role, typy, stan disabled). Razem 24. Liczby drukuje harness w linii „rodzaje oczekiwań”.
- H3 OK. 24 przypadki zielone (23 + 1 nowy, uzasadnienie: „kreator: przycisk „Utwórz grę” aktywny bez blokady”, bez niego mutacja M2 nie byłaby wykryta). Trzy przebiegi pod rząd: exit 0, 24/0 za każdym razem; czas real 1,70 / 1,73 / 1,94 s (user 1,43–1,45 s).
- H4 OK. Mutacje na kopiach (przywracanie z kopii, weryfikacja SHA-256):
  - M1 usunięty klucz `ng-retry` z `locales/pl/newgame.ftl` → exit 1 („error: retry button text…”).
  - M2 przycisk tworzenia gry zablokowany (`start.disabled = true` w `newGameFlow.ts`) → exit 1 („wizard: create-game button is enabled without a block”).
  - M3 zmieniona kolejność kroków (krok 3 przeskakuje krok 4, ustawienia) → exit 1, 4 niespełnione (brak `.btn-adv`, brak `.adv-close`, brak notatki, brak przycisku „Utwórz grę”).
  - Zmiana helpera `click()`: brakujący element to teraz asercja (exit 1), a nie wyjątek (exit 2). Przed zmianą M3 dawała exit 2.
- H5 OK (częściowo sprawdzone). Brak `--pin-dir` → usage, exit 2. Nieistniejący pin → „missing input pin: gra/src …”, exit 2. Brak `locales/pl` ma ścieżkę exit 2 z komunikatem, nie była wykonana. Brak przeglądarki nie dotyczy (jsdom).
- H6 OK. Strażnik `tools/check-dom-harness-ci.mjs` + test `tools/check-dom-harness-ci.test.mjs` (11 testów, zielone, w `find src tools -name '*.test.mjs'`). Osiągalność z CI: skrypty `npm run` w workflowach oraz importy i nazwy w cudzysłowie (komentarze się nie liczą). Z CI osiągalne 4 pliki `run-*.mjs`: `run-mapa-duza`, `run-newgame-current`, `run-newgame-rust-path`, `run-repin-ui2f` (ostatni przez `run-newgame-current`). Pozostałe 58 w `dom-harness-ci-exceptions.json` z uzasadnieniem. Mutacje strażnika: usunięcie kroku CI → exit 1; nowy niepodłączony `run-zz-probe.mjs` → exit 1; usunięty wpis → exit 1. Pliki przywrócone, identyczne z przed mutacją.
- H7 OK (stan końcowy, `997d661a1`):
  - `node --test` (wszystkie `*.test.mjs` w `src` i `tools`): 599 testów, 598 pass, 0 fail, 1 skip (ten sam co przed zmianą).
  - `npm run check` exit 0. `npm run typecheck` exit 0. `npm run typecheck:harness` exit 0.
  - `npm run test:i18n` exit 0 i `npm run harness:i18n` exit 0 oraz `harness:i18n:mutate` exit 0 (przebiegi przed zmianą języka; ścieżki niezmienione).
  - `npm run harness:newgame` exit 0 (Chromium, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`). Przebieg po pierwszym commicie; poprawka języka nie dotyka jego wejść (`src/`, `locales/`, pin).
  - `actionlint .github/workflows/*.yml` exit 0. `tools/cargo-locked-check.mjs`: naruszeń 0 (workflow=12, komend cargo=49, Cargo.lock=8).
  - `tools/i18n/check-new-code-en.mjs --base 49fc0717b`: exit 0 (tryb warn). 2 trafienia: dwa dosłowne teksty kopii PL z pkt H2 (brzmienie), świadomie.
  - `git diff --check`: exit 0.
- H8 NIE WYKONANO. Push i przebieg CI po stronie działu. Nie jest to powód DECISION_REQUIRED.

Pomiary PRZED / PO (ta sama maszyna, równoległe tematy obciążają CPU; porównuj czas `user`):

| Bramka | PRZED real / user (s) | PO real / user (s) |
|---|---|---|
| harness rust-path (3 przebiegi) | 2,19 / 1,44; 2,23 / 1,45; 1,95 / 1,30 (23 przyp.) | 1,70 / 1,45; 1,73 / 1,43; 1,94 / 1,44 (24 przyp.) |
| node --test (wszystkie) | 119,6 / 99,0 (588 testów) | 80,2 / 92,8 (599 testów) |
| npm run check | 21,6 / 16,1 | 19,6 / 15,0 |
| typecheck | 5,8 / 6,2 | 5,7 / 5,8 |
| typecheck:harness | 4,4 / 4,3 | 4,0 / 4,1 |
| test:i18n | 0,6 / 0,3 | 0,6 / 0,4 |
| harness:i18n | 3,6 / 2,7 | 3,5 / 2,6 |
| harness:i18n:mutate | 87,1 / 79,6 | 90,9 / 77,0 |
| harness:newgame (Chromium) | 71,9 / 19,1 | 67,8 / 19,4 |
| actionlint | 0,43 / — | 0,27 / — |
| cargo-locked-check | 1,6 / 0,7 | 1,1 / 0,6 |
| check-new-code-en | 0,09 | 0,05 |
| strażnik dom-harness (nowy) | — | 0,04 |

BLOKADY:
1. Blokada bezpieczeństwa: polecenie `rm -rf` z zmiennymi w `bash -c` zostało zatrzymane przez wbudowaną kontrolę. Nic nie usunięto. Użyto nowych katalogów bez usuwania. Pozostawione w scratchpadzie do ręcznego usunięcia przez właściciela: `fresh-rp-clone-1798103961`, `fresh-runner-temp-1798103961`, `fresh-rp-clone-final-*`, `fresh-runner-temp-final-*`, `pin-rust-path-edb8fb56`, `mut-rp/` (kopie zapasowe mutacji), `rp-*.json`, `rp-logs-*`.
2. Podpis commitów: dispatch wskazywał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano linię z reguły atrybucji systemu: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, plus `Claude-Session`. Do decyzji orkiestratora, jeśli dispatch jest wiążący.
3. Dwa trafienia check-new-code-en to celowe dosłowne teksty kopii PL (H2, brzmienie). Pozostają w trybie warn; po przejściu KOD-EN-BLOKADA (poz. 59) trzeba będzie je wyjątkowo dopuścić.
4. 58 harnessów `run-*.mjs` nie jest uruchamianych w CI (lista poniżej, z uzasadnieniem w pliku wyjątków). Podłączenie to osobny temat.
5. Cargo: nie budowano (brak wymagań po stronie Rust). `CARGO_TARGET_DIR` nie powstał, więc nie było czego usuwać.
6. Nie uruchamiano natywnej aplikacji Tauri. Nie pushowano, nie tworzono PR, nie zmieniano `gra/`.

Lista 58 harnessów spoza CI (wpisy w `dom-harness-ci-exceptions.json`):
run-c4, run-cityux, run-cycles, run-hud-empire, run-k01a, run-k01b, run-k02-breakdown, run-k02-styles, run-k02-units, run-k03-units, run-k03, run-k04-units-b2, run-k04-units, run-k04b-units, run-k04c-units, run-k04d-units, run-k05a-units, run-k05b-dto, run-k05b-units, run-k06a-units, run-k06a-wiring, run-k06b-units, run-k07a-units, run-k07b-units, run-k08a-units, run-k08b-rail, run-k08b-title-pin, run-k08b-title, run-k08c-owned-purchase-pin, run-k08c-podzial-pin, run-k08c-praca-pin, run-k08c-wiring, run-k08d-handel-pin, run-k08d-religia-pin, run-k08d-wealth-pin, run-k08d-wiring, run-k08e-pin, run-k08e-wiring, run-k09a-deps, run-k09a-pin, run-k09a-wiring, run-k09b-wiring, run-level1a, run-level2, run-newgame, run-repin-ui2a, run-repin-ui2b, run-repin-ui2c, run-repin-ui2d, run-repin-ui2e-cycles, run-repin-ui2e, run-repin-ui2g, run-repin-ui3a, run-repin-ui3b, run-repin-ui3c, run-repin-ui3d, run-repin-ui3e, run-tile-yield.

RUNDY: 1/5 (runda 1).

NASTĘPNY KROK: Evaluator (`11-evaluator-r1.md`) na commit `997d661a1bce4a1ceab877283856d50c42b2a25d`. Ma niezależnie przejść H1–H7, zwłaszcza klasyfikację H2 (brzmienie vs locale) i kompletność listy H6. Następnie Final Control i integracja orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
