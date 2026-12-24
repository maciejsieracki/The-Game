# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Evaluator · runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: ocenany commit `15cedd7e75df6449662be18d83f4ec008a26a58d` (gałąź `claude-wip/d5-parity-ci`). Diff względem bazy `a997a2781`: `.github/workflows/frontend-v2.yml` (jedyny plik kodu) oraz pliki `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/` (00, 10, 12, 14, 16, 18). `src-tauri/frontend-v2/package.json`, `tools/`, `locales/`, `gra/`, Rust: bez zmian. Allowlista zachowana. Ewaluator niczego nie commitował ani nie zmieniał w worktree operatora. Świeży worktree ewaluatora `eval--I18N-PARITY-CI-20261223-r3` (detached, 15cedd7e7) usunięty po pomiarach.
Metoda: płytki klon (`git clone --depth=1` z commita, `origin` ustawione na GitHub), 4 piny dociągnięte jak w kroku CI, `npm ci` w `src-tauri/frontend-v2`. Bez katalogów kontenera w ścieżce testów (zob. TESTY).

## Kryteria końca (ocena ewaluatora)

- K1 SPEŁNIONE. `i18n-parity.test.mjs` jest w kroku find-based (38 plików, lista zawiera ten plik). Mutacje na realnych plikach w płytkim klonie (przywracane przez `cp`, `git status` czysty po przywróceniu):
  - usunięty `turn-counter` z `locales/en/common.ftl` → rc=1, `K1 turn-counter: tylko w pl (common.ftl:2)`, `# fail 3`;
  - usunięty `turn-counter` z `locales/pl/common.ftl` → rc=1, `K1 turn-counter: tylko w en (common.ftl:2)`, `# fail 3`;
  - po przywróceniu: `# pass 9, # fail 0`.
- K2 SPEŁNIONE. Przed: krok `npm run test:i18n` (= `src/i18n/i18n.test.mjs`), jawna lista 8 plików w `node --test` oraz krok `cameraFocus.test.mjs` = 10 plików, 64 testy. Zmierzone ponownie w tym klonie: `# tests 64, pass 64, fail 0, skipped 0`. Wszystkie 10 plików należy do 38 plików wyszukanych przez `find`. Stare kroki usunięte z workflow (diff potwierdza), żaden inny workflow nie uruchamia tych plików (`git grep` w `.github`, poza `frontend-v2.yml`, pusty). Po: `Testy: 38 plików`, `# tests 280, pass 280, fail 0, skipped 0`. Pusty wynik = błąd (warunek obecny). Uwaga o luce w strażniku: ustalenie 1 poniżej.
- K3 SPEŁNIONE. `npm run check` w płytkim klonie z 4 pinami: rc=0 (wszystkie bramki: `verify-pin-copies`, `verify-repin-ui2-copies`, `verify-repin-ui3-copies` z DELTA portDomUI3B, `verify-repin-r4-exclusions`). Bez pinów: rc=1 z jawnymi błędami (`fatal: not a tree object`, `GIT NIE_ZMIERZONO`, `KBLOK CONTENT git archive ... Command failed`). Krok `Fetch web pin objects (testy i check)` dociąga 4 piny (86d510c, 9b019a7d, dde5e903, edb8fb56) i weryfikuje `gra/src/ui/newGameFlow.ts` w 86d510c. Żaden inny SHA z `tools/` nie jest czytany przez test ani check (pozostałe SHA to bloby w `verify-repin-ui2-copies.mjs:202` lub harness poza krokiem).
- K4 SPEŁNIONE (lista kandydatów zgodna z repo). Korzeń `tools/` ma dwa pliki testowe: `tools/cargo-locked-check.test.mjs` (uruchamiany przez `.github/workflows/cargo-locked.yml:45`, nie kandydat) oraz `tools/clean-test-binaries.test.sh` (brak odwołań w `.github/` i w `package.json`, `git grep` na HEAD; kandydat). Lokalny wynik `85 ok` dla `clean-test-binaries.test.sh` NIE został odtworzony przez ewaluatora: skrypt uruchamia prawdziwe procesy i cargo, więc nie uruchamiano go w tej ocenie. Przyjmuję wynik operatora bez potwierdzenia.
- K5 SPEŁNIONE na poziomie filtrów; czas to szacunek. Testy i checki czytające pliki poza `src-tauri/frontend-v2/**` (grep po `readFileSync`, `new URL`, `spawnSync`): `locales/**` (i18n, languageSetting, localizedError, hexTileYield, i18n-overlay, i18n-parity), `rust-port/engine/data/ui-params.json` (`tools/i18n-data-coverage.test.mjs:10`, w filtrze), `rust-port/engine/data/terrain-improvements.json` (`src/ui/hexTileYield.test.mjs:191`, dodany do filtra), `src-tauri/src/gpu3d/testdata/ui-focus.json` (w filtrze), `main-keys.json` (`src/main.cameraKeys.test.mjs:34`, dodany), `map3d-input.json` (`src/map3d/map3dInput.test.mjs:16`, dodany). Pozostałe odczyty repo idą przez `git show/archive` na pinach (krok fetch). Brak odwołań do `gra/` w working tree. Szacunek czasu: baza ok. 3,5 min (dispatch) + pobranie pinów ok. 1,7 min (pomiar operatora) + krok testów (ewaluator: 84 s wall / 55 s user; 96 s wall / 69 s user w czystym env, maszyna współdzielona) + `npm run check` (ewaluator: 25 s wall / 18,5 s user). Razem ok. 7–8 min, poniżej `timeout-minutes: 15`. Czasu na runnerze GitHub nie zmierzono (K6).
- K6 NIE WYKONANO (po stronie działu, bez pushu; zgodnie z dispatchem).

## TESTY (ewaluator, płytki klon z commita 15cedd7e7)

- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `git diff --check a997a2781 HEAD`: rc=0.
- Krok testów z workflow (`find src tools -name '*.test.mjs' | sort` + `node --test`), `bash -eo pipefail`: `Testy: 38 plików`, 280 testów, 280 pass, 0 fail, 0 skipped, rc=0; także w czystym env (`env -i`, bez `NODE_PATH`): 280/280, rc=0. Nie ma odwołań do `/opt/*` w testach ani w `check`. `three` występuje tylko jako ciąg w `tools/check-no-logic-imports.mjs`, nie jako import.
- `npm run typecheck`: rc=0.
- `node tools/cargo-locked-check.mjs` (korzeń): rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`; `node --test tools/cargo-locked-check.test.mjs`: 18 pass, 0 fail, 0 skipped.
- Cargo: nie uruchamiano (brak zmian w Rust, brak `CARGO_TARGET_DIR` do usunięcia).
- Nie uruchamiano natywnej aplikacji Tauri ani `harness:*` (poza zakresem kroku testów).

## Ustalenia

1. `.github/workflows/frontend-v2.yml:81` (krok „Testy frontend-v2”): `mapfile -t files < <(find src tools -name '*.test.mjs' | sort)` ignoruje status `find`. Strażnik `[ "${#files[@]}" -eq 0 ]` (linie 82–85) łapie tylko pusty wynik. Sprawdzone w ewaluacji: `find srcX tools ...` (brak katalogu `src`) wypisuje błąd, zwraca 8 plików zamiast 38 i krok przechodzi z rc=0. Czyli przeniesienie/zmiana nazwy `src/` cicho wyłącza 30 plików testowych, a to narusza GOAL („każdy test z repo działa w CI”). Poprawka (Obrona): złapać wynik `find` przez przypisanie, np. `files_list=$(find src tools -name '*.test.mjs' | sort)` (pod `-eo pipefail`, domyślnym dla `run:` w GitHub Actions, błąd `find` przerywa krok), potem `mapfile -t files <<< "$files_list"` i strażnik pustości zostaje; opcjonalnie `test -d src && test -d tools` przed wyszukiwaniem. Dopisać w komentarzu, że pusty lub błędny wynik kończy krok. Waga: nit, nie blokuje K1–K6.

## Notatki (nie są ustaleniami do naprawy w tym temacie)

- Atrybucja commita `15cedd7e7` to `Co-Authored-By: Claude Haiku 5.5` i `Claude-Session`, a nie `Co-Authored-By: Claude` z dispatchu. Operator zgłosił rozbieżność w `18-operator-r3.md`; decyzja orkiestratora, nie wada techniczna.
- `00-dispatch.md` nadal nagłówkowo „RUNDA: 1/5” (plik z commita 7f9244c16, nie zmieniany); numer rundy wzięty z zlecenia.
- Pozycje z BLOKAD operatora (automatyzacja pinów w yml vs manifesty `tools/repin-*`; test `verify-repin-ui3-copies.test.mjs` przechodzi 21/21 bez obiektu `dde5e903`, pokrywa to `npm run check`; nit w `verify-repin-ui3-copies.mjs:517` z komunikatem „pełny klon”) są poza zakresem tej oceny i nie zostały zweryfikowane osobno poza tym, że bramka DELTA portDomUI3B czerwienieje bez `dde5e903` w ramach `npm run check`.
- Kandydaci K4 (`clean-test-binaries.test.sh`, `selftest-verify-repin-ui3d.mjs`, `verify-repin-render3-scope.mjs --self-test`) nie są uruchamiani w CI; render3 wymagałby `rust-port/renderer/**` w filtrze, jeśli trafi do CI (ustalenie operatora 4, potwierdzone grepem).

## BLOKADY

Brak blokad technicznych w ocenie. K6 NIE WYKONANO (wymaga pushu przez dział; agenci nie pushują).

RUNDY: 3/5
NASTĘPNY KROK: Obrona r3 poprawia ustalenie 1 (strażnik `find`) i ewentualnie dopisuje komentarz; potem Final Control r3 sprawdza zmieniony krok (ten sam ID, ten sam kontrakt). Następnie integracja orkiestratora. Push i rerun CI wyłącznie przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO
