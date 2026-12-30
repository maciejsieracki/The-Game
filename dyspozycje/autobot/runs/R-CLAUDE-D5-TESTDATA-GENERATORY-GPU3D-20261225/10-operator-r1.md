# 10-operator-r1 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT:
- 883ded8fb (kod i testy, gałąź claude-wip/d5-testdata-gen):
  - `src-tauri/frontend-v2/tools/testdata-gen.test.mjs` (nowy; test Node bez zależności),
  - `src-tauri/frontend-v2/tools/testdata-gen.registry.json` (nowy; rejestr generatorów i JSON-ów),
  - `.github/workflows/frontend-v2.yml` (nowy krok po instalacji Playwright; `three@0.169.0` dopisane do istniejącej linii `npm install` tego kroku, poza repo),
  - `tools/bramki-przed-push.map.json` (bramka `testdata-gen-testy`, reguła wzorców, wpis w `lokalne` workflow `frontend-v2.yml`).
- Commit tego raportu: kolejny commit na tej gałęzi (SHA w polu `commit` wyniku operatora; to jest HEAD gałęzi).
- Nie zmieniano: `src-tauri/src/gpu3d/`, `src-tauri/frontend-v2/public/`, `gra/`, żadnego generatora ani JSON-a, `package.json`, `package-lock.json`.
- Lokalizacja testu: `src-tauri/frontend-v2/tools/` (dozwolone w allowliście). Powód: `esbuild`, `jsdom` i `typescript` są w `node_modules` frontend-v2, a krok CI „Testy frontend-v2” (`find src tools -name '*.test.mjs'`) zabiera plik sam.
- Komentarze i treści kodu po angielsku (bramka i18n-kod-en: 0 trafień).

TESTY:
- PRZED (pomiar generatorów przed zmianami, te same wejścia; na 4 rdzeniach równolegle z innymi tematami):
  - battle-bars: real 0,54 s, user 0,95 s
  - battle-city-keys: real 1,01 s, user 1,19 s
  - battle-mouse: real 0,03 s, user 0,02 s
  - key-layouts: real 0,09 s, user 0,06 s
  - map-drag: real 0,09 s, user 0,07 s
  - map3d-input: real 0,02 s, user 0,01 s
  - mouse-buttons (Chromium 159 przez Playwright 1.63): real 27,26 s, user 5,00 s, sys 1,36 s
  - Wyniki PRZED: 7 z 8 generatorów bajt w bajt jak w repo; battle-panels czeka na wejście z cargo (wykonane poniżej).
- PO (po zmianach; generatory niezmienione; każdy uruchomiony dwa razy):
  - battle-bars: real 0,54 / 0,50 s, user 0,83 / 0,91 s
  - battle-city-keys: real 0,94 / 1,00 s, user 1,13 / 1,22 s
  - battle-mouse: real 0,02 s; key-layouts: real 0,08 / 0,07 s; map-drag: real 0,08 s; map3d-input: real 0,02 s
  - battle-panels (na wejściu z cargo): real 0,09 s, user 0,07 s
  - mouse-buttons: real 26,65 / 26,63 s, user 4,47 / 4,23 s, sys 1,31 / 1,19 s
  - Deterministyczność: wszystkie 8 generatorów daje identyczny wynik w dwóch biegach.
  - Wynik porównania z repo: 8 z 8 bajt w bajt identycznych.
- Test w trybie domyślnym (bez zmiennych zewnętrznych): 10 zaliczonych, 2 pominięte z komunikatem, real 1,37 s, user 1,46 s.
- Test w trybie zewnętrznym (`CIV_TESTDATA_EXTERNAL=1`, `PLAYWRIGHT_DIR` na lokalny Playwright 1.63, `CIV_THREE_DIR` na three@0.169.0 zainstalowany w katalogu scratch): 12 z 12 zaliczonych, real 28,37 s, user 6,74 s, sys 1,65 s.
- Wejście `battle-panels`: `cargo test --features gpu3d --lib the_panels_show_what_the_web_counts` z `CIV_BATTLE_PANELS_WRITE` (CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, debug wyłączony) przeszedł; storms.json 13 845 B; generator na tym wejściu daje plik identyczny z repo. Czas kompilacji nie został zmierzony. `.target` usunięty po bramkach.

D1 — SPIS (rejestr w `testdata-gen.registry.json`):

Generatorów jest 8, a nie 7 jak podaje dispatch. Wszystkie wypisane poniżej:

| generator | wyjście | czyta | deterministyczny |
|---|---|---|---|
| gen-battle-bars.cjs | battle-bars.json | `git show 07d2fbd72` battleScene.ts; three 0.169.0 i typescript jako argumenty | tak |
| gen-battle-city-keys.cjs | battle-city-keys.json | `git show 07d2fbd72` (battleScene, cityUxFrame, main, escapeOverlayStack, camera); żywe input.js i cameraKeys.ts; **city-panel.json (zapisany JSON, ręczny)** | tak |
| gen-battle-mouse.cjs | battle-mouse.json | żywe input.js; stała klasa Web skopiowana w skrypcie | tak |
| gen-battle-panels.cjs | battle-panels.json | plik storms z testu cargo (`CIV_BATTLE_PANELS_WRITE`); `git show 07d2fbd72` battleScene | tak |
| gen-key-layouts.cjs | key-layouts.json | żywe input.js i cameraKeys.ts (esbuild); stałe skopiowane | tak |
| gen-map-drag.cjs | map-drag.json | `git show 07d2fbd72` render/camera.ts; żywe input.js | tak |
| gen-map3d-input.cjs | map3d-input.json | żywe input.js; dpr 1,5 w skrypcie | tak |
| gen-mouse-buttons.cjs | mouse-buttons.json | `git show 07d2fbd72` battleScene, main.ts, camera.ts; żywe input.js; Chromium przez Playwright | tak |

JSON-y bez generatora (15, wpisy „ręczny” z powodem w rejestrze): arrival, battle-keys, city-attack, city-panel, city-panel-keys, city-panel-march, city-pick, main-keys, map-click, map-keys, map-press, map-ui, state-event, ui-focus, siege-end.
- Sprawdzono grepem całego repo: dla 14 z nich nie ma ani generatora, ani pisarza w Rust.
- Jedyny pisarz: siege-end.json zapisuje `siege_tests.rs:1561` przy `CIV_SIEGE_END_WRITE=1` (to nie generator tego katalogu; wpis w rejestrze to mówi).

Reguła przeciw samooszukiwaniu:
- `gen-battle-city-keys.cjs:180` czyta `city-panel.json`, czyli zapisany, ręczny JSON. Wynik battle-city-keys zależy od tego pliku. Test node wykryje rozjazd battle-city-keys.json z city-panel.json, ale nie sprawdzi, czy city-panel.json odpowiada grze. Tę zgodność sprawdza tylko Rust (`map_click.rs`, który odgrywa ten plik na prawdziwym silniku). Rejestr zapisuje to w `reads_json`, a test wymaga, by taki wejściowy JSON był wpisem ręcznym.
- `gen-battle-panels.cjs` czyta storms z testu cargo. Ten test porównuje zapisany JSON ze stanem silnika przy każdym biegu (asercje przy braku `CIV_BATTLE_PANELS_WRITE`). Drift łapie więc cargo, nie test node.
- Pozostałe generatory czytają tylko żywy kod sieci (input.js, cameraKeys.ts) albo pin przez git. Nie znaleziono innego generatora, który czytałby zapisany JSON.

D2 — ODTWARZANIE BAJT W BAJT:
- Odtwarza się 8 z 8: battle-bars, battle-city-keys, battle-mouse, battle-panels (wejście cargo), key-layouts, map-drag, map3d-input, mouse-buttons (Chromium).
- Różnic: 0. Nieaktualnych danych nie znaleziono. Żaden JSON nie został poprawiony.
- Wyjątek w rejestrze: tylko battle-panels w trybie `excluded`, bo wejście pochodzi z cargo. To nie jest rozbieżność danych.
- Node v22.24.0. three 0.169.0 z npm (zainstalowany w katalogu scratch). Kopia three z `/root/.cache/civ-web-compare-lokalnie` zniknęła w trakcie pracy, więc nie była użyta.

D3 — TEST (`testdata-gen.test.mjs`, Node, bez zależności):
- Każdy gen-*.cjs uruchamiany do pamięci (stdout), wejścia z git do katalogu tymczasowego, usuwanego w `finally`. Nic nie zapisuje w repo.
- Komunikat rozbieżności: `<plik>: not the output of <gen>. First difference at byte N (line L, column C): committed "...", generated "...". Reproduce with: <polecenie>`.
- Nowy `gen-*.cjs` bez wpisu w rejestrze: czerwono (test rejestru nr 1).
- Nowy JSON bez generatora i bez wpisu ręcznego: czerwono (test rejestru nr 2). Wpis ręczny wymaga powodu.
- Generator z pinem weba: test sprawdza wiersz w `.github/scripts/web-pins.tsv` (`repin-r4-07d2fbd7`, SHA `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, joby `frontend-v2,rust-engine`) i obecność SHA w kodzie generatora.
- Generatory z three i Chromium działają tylko z `CIV_TESTDATA_EXTERNAL=1`. Bez zmiennej są pomijane z komunikatem (`# SKIP`), a nie cicho zaliczane.

D4 — CI:
- Test wchodzi sam do istniejącego joba `frontend-v2` (krok „Testy frontend-v2”, `find src tools`). Ścieżki `paths` już obejmują `src-tauri/frontend-v2/**` i `src-tauri/src/gpu3d/**`, więc nie zmieniano `paths`.
- Nowy krok `Generatory danych testow gpu3d (three, Chromium)` po kroku „Instalacja Playwright”. Ustawia `CIV_TESTDATA_EXTERNAL=1`, `CIV_THREE_DIR`, `PLAYWRIGHT_DIR`, ma `NODE_OPTIONS` z probe (wymaga tego strażnik `frontend-v2.yml`).
- Pin: generatory korzystające z weba używają `repin-r4-07d2fbd7` z `web-pins.tsv`; krok „Fetch web pin objects” pobiera go przed testami.
- Czas (pomiar lokalny, nie w CI): krok node około 1,4 s; krok zewnętrzny około 28 s realnie (user 6,7 s), z tego mouse-buttons w Chromium 26,6 s. Czasu instalacji three w CI nie zmierzono (lokalnie około 1 s).
- actionlint `frontend-v2.yml`: kod 0.

D5 — STRAŻNICY (zielone):
- `check-frontend-ci-paths.mjs --dynamic` na logu z biegu testu z probe'ami (51 linii): 34 pliki repo spoza frontend-v2, 0 bez pokrycia w `paths`.
- `check-frontend-ci-paths.test.mjs`: 11 z 11.
- `check-web-pins-ci.mjs --job frontend-v2 --log`: 2 procesy node, 1 wywołanie git z pinem; pin na liście joba frontend-v2.
- `check-web-pins-ci.test.mjs`: 9 z 9; `web-pins.test.sh`: zielone.

D6 — MUTACJE (każda cofnięta kopią z pliku zapasowego, potwierdzona `cmp`):
- M1: `map3d-input.json`, jedna wartość `"x": 150` → `151`. Czerwony test `gen-map3d-input.cjs -> map3d-input.json`; komunikat: bajt 52, linia 5, kolumna 10.
- M2: `public/map3d/input.js` linia 117, `deltaY: e.deltaY` → `deltaY: -e.deltaY`. Czerwone trzy testy: battle-mouse, map-drag, map3d-input.
- M3: usunięty wpis `gen-map3d-input.cjs` z rejestru. Czerwone testy rejestru nr 1 (generator bez wpisu) i nr 2 (JSON bez właściciela).
- Brak mutacji battle-panels: wejście z cargo, node tego generatora nie uruchamia.

D7 — BRAMKI:
- `actionlint .github/workflows/frontend-v2.yml`: kod 0.
- `node --test tools/bramki-przed-push.test.mjs`: 63 z 63.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (root): 356 z 356.
- Frontend: `testdata-gen.test.mjs` 10 zaliczonych + 2 pominięte bez zmiennych; 12 z 12 z `CIV_TESTDATA_EXTERNAL=1`.
- `check-frontend-ci-paths.test.mjs`: 11 z 11; `check-dom-harness-ci.test.mjs`: 15 z 15.
- `npm run typecheck`: kod 0.
- `node tools/i18n/check-new-code-en.mjs --base 525a3215...`: 0 trafień, 188 linii dodanych w 2 plikach, 2 własne commity.
- `git diff --check 525a3215...`: kod 0 (także z nowymi plikami).
- `bramki-przed-push.mjs --base 525a3215... --plan`: wybiera bramkę `testdata-gen-testy` dla zmian w testdata, w `frontend-v2.yml` i w rejestrze. Długa bramka `frontend-v2-testy-node` nie była uruchomiona (wymaga `--pelne`); nowy test jest w jej liście plików.

BLOKADY / UWAGI:
1. `battle-panels` nie jest uruchamiany w node, bo jego wejście to wyjście cargo. Wpis `excluded` w rejestrze podaje powód. Drift wykrywa test Rust `the_panels_show_what_the_web_counts`, nie node.
2. Generatory z three i Chromium są pomijane w zwykłym biegu node (`# SKIP`). W CI działają krokiem zewnętrznym; lokalna bramka `testdata-gen-testy` bez zmiennej ich nie uruchamia. Czerwień tych dwóch generatorów widać tylko w CI albo przy ręcznym `CIV_TESTDATA_EXTERNAL=1`.
3. `battle-city-keys` czyta ręczny `city-panel.json` (opis w D1). Zgodność tego pliku z grą sprawdza tylko Rust.
4. Dispatch mówi „siedem generatorów”, w repo jest osiem. Dispatch mówi „Cargo niepotrzebne”, ale wejście battle-panels wymaga cargo; uruchomiono je raz, tylko do pomiaru.
5. Atrybucja commitu: reguła systemowa wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a dispatch podaje `Claude <noreply@anthropic.com>`. Użyto wersji z reguły systemowej; linia `Claude-Session` jest taka sama.
6. Nie zmieniano `package.json` ani `package-lock.json`. Three trafia do `pw-tool` (poza repo), tak jak Playwright.
7. Pliki testowe i zapasowe w katalogu scratch, nie w repo. `.target` (cargo) usunięty.

RUNDY: 1/5; ostatni werdykt: PASS-WITH-NOTES (Evaluator R1, 11-evaluator-r1.md); decyzja właściciela: nie wymagana. Linia dopisana przy poprawce Obrony R1 (zarzut Evaluatora 4).
NASTĘPNY KROK: Evaluator R1 (przegląd kodu i testów w worktree `claude-wip/d5-testdata-gen`, commit 883ded8fb i commit raportu). Następnie Final Control. Bez deployu i pusha.
DEPLOY/PUSH: NIE WYKONANO
