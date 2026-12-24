# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Operator · runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: commit `3454f60efea21689eea6de9dcdcd040866d8f7d9` na gałęzi `claude-wip/d5-parity-ci` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-parity-ci`, baza 7f9244c16 = dispatch na a997a2781). Allowlista: tylko `.github/workflows/frontend-v2.yml` (+40/−29). `package.json`, `locales/`, `tools/i18n-*`, `gra/`: bez zmian. Raport nie jest w commicie (untracked w runs/).

## Zmiany w `.github/workflows/frontend-v2.yml`
1. Krok `Fetch web pin objects (testy i check)` przeniesiony przed testy (dotąd krok newgame był po harnessach) i rozszerzony o piny: `86d510c` (newgame, web86), `9b019a7d` (pin repin-ui3), `dde5e903` (portBase repin-ui3, bramka DELTA), `edb8fb56` (pin-manifest). Każdy: `git fetch --depth=1` + `git cat-file -e <pin>^{commit}`; newgame dalej sprawdzany przez `cat-file -e …:gra/src/ui/newGameFlow.ts`.
2. Krok `Testy frontend-v2 (node --test, wszystkie *.test.mjs)`: `mapfile -t files < <(find src tools -name '*.test.mjs' | sort)`; pusta lista = `::error::` i exit 1; potem `node --test "${files[@]}"`. Zastąpił trzy kroki: `npm run test:i18n`, `node --test` z 8 plikami i `cameraFocus.test.mjs`. Skrypt `test:i18n` w package.json zostaje (działa lokalnie).
3. Krok `Bramki statyczne (npm run check)`: dotąd `npm run check` nie biegł w żadnym workflow.
4. Filtry `paths` (push i pull_request): dodano fixture'y czytane przez testy, których wcześniej nie było w filtrze: `src-tauri/src/gpu3d/testdata/main-keys.json` (main.cameraKeys.test), `src-tauri/src/gpu3d/testdata/map3d-input.json` (map3dInput.test), `rust-port/engine/data/terrain-improvements.json` (hexTileYield.test).

Kontrola: `actionlint` 1.7.12 na wszystkich `.github/workflows/*.yml` exit 0 (pierwsza wersja dawała SC2086 na `node --test $files`, poprawione na tablicę); `git diff --check` exit 0; `node tools/cargo-locked-check.mjs` naruszeń=0.

## Pomiar PRZED
Stan bazy 7f9244c16. Lokalnie: pełne drzewo worktree z `npm ci`. Płytko: klon `--depth 1` + `origin` na GitHubie + dociągnięte piny (warunki CI).

- Frontend CI przed zmianą uruchamiał **10 z 38** plików `*.test.mjs` z `src/` i `tools/` frontend-v2, czyli **64 testy**: `src/i18n/i18n.test.mjs` (yml:57, `npm run test:i18n`), 8 plików w `node --test` (yml:61–69), `src/controller/cameraFocus.test.mjs` (yml:73).
- **28 plików frontend-v2 nie biegło w żadnym workflow**, w tym `tools/i18n-parity.test.mjs` (9 testów, zielony lokalnie i płytko). Zero odwołań do `i18n-parity` w `.github/`.
- Root `tools/*.test.mjs`: jeden plik, `tools/cargo-locked-check.test.mjs` (18 testów), biegnie w `cargo-locked.yml:45`, poza frontendem.
- Łącznie 39 plików `*.test.mjs` (38 + 1 root). Dispatch podawał 39 dla frontend-v2 i tools; poprawnie: 38 w `src/`+`tools/` frontendu i 1 w root `tools/`.
- `npm run check`: lokalnie exit 0 (22 s wall, 18 s user). Na płytkim klonie z pinami `86d510c`, `9b019a7d`, `edb8fb56` bez `dde5e903`: **exit 1**, `DELTA portDomUI3B sprawdzone 0/5 (brak historii git — git fetch / pełny klon)`. Bez wszystkich pinów: exit 1, `GIT NIE_ZMIERZONO … (brak obiektu)`. Z czterema pinami: exit 0 (17 s wall).
- Wyniki testów przed zmianą, 39 plików: 298 testów, 0 fail, **0 skipped**, lokalnie i płytko (identyczne podsumowania per plik).
- Zależności testów: `node_modules` (npm ci), obiekty git pinów (verify-repin-*, check), `locales/` i wymienione fixture'y. Brak odwołań do `/opt/node-tools`, `/opt/pw-browsers`, Playwright i cargo. `/opt/node22/bin/node` to tylko interpreter.

## Pomiar PO (commit 3454f60e, płytki klon z `npm ci` i pinami z kroku)
Kroki z YAML uruchomione skryptem (`parity-r1/run-ci-steps.py`) w świeżym klonie `--depth 1`:
- `Fetch web pin objects (testy i check)`: exit 0.
- `Testy frontend-v2 …`: **„Testy: 38 plików”, 280 testów, 280 pass, 0 fail, 0 skipped**, exit 0.
- `Bramki statyczne (npm run check)`: exit 0 (verify-pin-copies 0, repin-ui2 0, repin-ui3 0, r4 0 niezgodnych).
- Testy w CI: **64 → 280** (38 plików). Żaden z 10 dotychczasowych plików nie wypadł. Porównanie per plik (39 plików, PRZED vs PO): podsumowania identyczne, zero utraconych testów.
- Bez pinów (klon bez fetch): `npm run check` exit 1 z jawnymi komunikatami `NIE_ZMIERZONO`; dwa pliki verify-repin (ui3 i r4): 25 fail, 13 pass, zero SKIP.
- `npm run typecheck` exit 0 (8.5 s); `npm run typecheck:harness` exit 0.

### K1: dowód czerwieni i18n-parity (mutacje na kopii klonu, przywrócone `cp`)
- Bazowo `node --test tools/i18n-parity.test.mjs`: exit 0.
- Usunięty klucz `turn-counter` z `locales/en/common.ftl`: exit 1, `K1 turn-counter: tylko w pl (common.ftl:2)`.
- Usunięty klucz `map-view-switch-to-2d` z `locales/pl/common.ftl`: exit 1, `K1 map-view-switch-to-2d: tylko w en (common.ftl:9)`.
- Po przywróceniu `git status` czysty.

### K2: lista przed/po
Przed: 10 plików, 64 testy (lista wyżej). Po: krok find-based, 38 plików, 280 testów. Tabela per plik poniżej.

### K3: npm run check w CI
Dodany krok. Na płytkim klonie: bez `dde5e903` exit 1 (jawny błąd DELTA), z czterema pinami exit 0. Potwierdzone krokiem uruchomionym z YAML.

### K4: kandydaci w root `tools/` nieuruchamiani przez workflow (tylko wypisane, bez zmian)
- `tools/clean-test-binaries.test.sh` (test powłoki, tryb `--mutations`): zero odwołań w `.github/` i w package.json. Kandydat do osobnego workflow.
- `tools/cargo-locked-check.test.mjs`: nie kandydat, biegnie w `cargo-locked.yml:45`.

### K5: filtry i czas joba
- Filtry: dodano trzy fixture'y (patrz Zmiany pkt 4). Pozostałe zależności testów są w `src-tauri/frontend-v2/**`, `locales/**` albo w filtrze już istniejącym (`ui-focus.json`, `ui-params.json`). Pliki `gra/` są czytane przez piny git, nie z drzewa, więc nie wchodzą do filtra.
- Czas (pomiar orientacyjny; maszyna 4 rdzenie współdzielone z innymi tematami, PO wall ok. 2× PRZED nawet na plikach niezmienionych, więc porównuj kolumnę user/CPU): `node --test` na 38 plikach łącznie: **wall 89 s, user 58.6 s**; `npm run check`: wall 23 s, user 15 s; najcięższe: `verify-repin-ui3-copies` 22–49 s wall, `verify-repin-r4-exclusions` 8–12 s.
- Szacunek joba: ostatni przebieg 3,5 min + testy ok. 1,5 min + check ok. 0,4 min + piny ok. 0,2 min − usunięte kroki ok. 0,25 min ≈ **5–6 min**, poniżej limitu 15 min. To szacunek, nie pomiar na runnerze GitHub.

### K6: przebieg CI na gałęzi
NIE WYKONANO (push i rerun CI robi dział; agenci nie pushują).

## Tabela per plik (PRZED = płytki klon ze wszystkimi pinami, PO = commit 3454f60e)

Korekta Obrony r1 (zarzut 1): tabela ma kolumny „uruchamia workflow (plik:linia)” i „wymagania” oraz obejmuje wszystkie 39 plików (ostatni wiersz: root `tools/`). Linie `plik:linia` dotyczą pliku bazowego 7f9244c16 `.github/workflows/frontend-v2.yml`: `npm run test:i18n` w linii 57; krok `node --test` ma nagłówek w linii 61, a pliki listy w liniach 62–69; `cameraFocus` w linii 73. W 3454f60e te linie zostały zastąpione krokiem find-based.

Legenda wymagań: „bez node_modules” znaczy, że test i jego lokalne importy (rekurencyjnie) nie wczytują pakietów z `node_modules`; „pin git” to `git show <pin>:<src>` w teście lub w module przez niego importowanym (`verify-repin-r4-exclusions.mjs:72`). Żaden z 39 plików nie używa Playwright ani sieci (grep: brak `playwright`; łańcuchy `https://example.invalid` i `http://localhost/` to fixture i JSDOM, nie żądania). Cargo wymaga wyłącznie plik root `cargo-locked-check.test.mjs`.

| Plik (względem `src-tauri/frontend-v2`; ostatni wiersz: root `tools/`) | Uruchamia workflow (plik:linia, baza 7f9244c16) | Wymagania | PRZED wall / user [s] | PO wall / user [s] |
|---|---|---|---:|---:|
| `src/controller/cameraFocus.test.mjs` | yml:73 | node_modules (esbuild, jsdom); pliki w repo: src-tauri/src/gpu3d/testdata/ | 1.15 / 1.21 | 1.96 / 1.50 |
| `src/controller/cityIdAdapter.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.10 / 0.08 | 0.20 / 0.10 |
| `src/controller/cityPanelGuards.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.10 / 0.09 | 0.22 / 0.13 |
| `src/controller/fieldPower.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.23 / 0.13 |
| `src/controller/foundFirstCity.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.71 / 0.83 | 1.19 / 0.90 |
| `src/controller/languageSetting.test.mjs` | yml:62 | node_modules (@fluent/bundle, @fluent/langneg, jsdom); pliki w repo: locales/ | 0.88 / 1.00 | 1.40 / 0.99 |
| `src/controller/localizedError.test.mjs` | yml:64 | node_modules (@fluent/bundle, @fluent/langneg); pliki w repo: locales/ | 0.16 / 0.15 | 0.30 / 0.16 |
| `src/controller/mapView.test.mjs` | brak (poza frontend-v2.yml) | node_modules (jsdom) | 0.56 / 0.59 | 0.83 / 0.60 |
| `src/controller/newGameCatalog.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.13 / 0.11 | 0.23 / 0.12 |
| `src/controller/newGameQueries.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.12 / 0.12 | 0.27 / 0.13 |
| `src/controller/saveLoad.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.66 / 0.73 | 1.18 / 0.78 |
| `src/controller/sessionEvents.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.11 / 0.09 | 0.24 / 0.09 |
| `src/controller/startParams.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.20 / 0.09 |
| `src/i18n/i18n.test.mjs` | yml:57 (`npm run test:i18n`) | node_modules (@fluent/bundle, esbuild); pliki w repo: locales/ | 0.35 / 0.34 | 0.71 / 0.36 |
| `src/main.cameraFocus.test.mjs` | brak (poza frontend-v2.yml) | node_modules (esbuild, jsdom) | 2.60 / 1.34 | 3.67 / 1.47 |
| `src/main.cameraKeys.test.mjs` | brak (poza frontend-v2.yml) | node_modules (esbuild, jsdom); pliki w repo: src-tauri/src/gpu3d/testdata/ | 0.87 / 0.89 | 1.42 / 1.01 |
| `src/main.language.test.mjs` | yml:63 | node_modules (esbuild, jsdom) | 0.89 / 0.91 | 1.33 / 0.99 |
| `src/main.mapView.test.mjs` | brak (poza frontend-v2.yml) | node_modules (esbuild, jsdom) | 1.19 / 1.29 | 1.96 / 1.34 |
| `src/main.session-render.test.mjs` | brak (poza frontend-v2.yml) | node_modules (typescript) | 0.37 / 0.38 | 0.65 / 0.45 |
| `src/map3d/map3dInput.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*); pliki w repo: src-tauri/src/gpu3d/testdata/ | 0.08 / 0.07 | 0.17 / 0.11 |
| `src/rendering/hexPick.test.mjs` | brak (poza frontend-v2.yml) | node_modules (jsdom) | 0.66 / 0.74 | 1.09 / 0.73 |
| `src/rendering/renderPayload.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.11 / 0.09 | 0.25 / 0.10 |
| `src/rendering/visibleMap.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.16 / 0.09 |
| `src/rendering/visibleMapSvg.test.mjs` | brak (poza frontend-v2.yml) | node_modules (jsdom) | 0.67 / 0.76 | 1.15 / 0.74 |
| `src/ui/diploUiSkin.kolorhex.test.mjs` | brak (poza frontend-v2.yml) | node_modules (esbuild) | 0.22 / 0.20 | 0.52 / 0.19 |
| `src/ui/hexInfoPanel.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.63 / 0.84 | 1.23 / 0.88 |
| `src/ui/hexTileYield.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, @fluent/langneg, jsdom); pliki w repo: locales/; pliki w repo: rust-port/engine/data/ | 0.66 / 0.83 | 1.47 / 1.12 |
| `src/ui/i18nValues.test.mjs` | yml:69 | node_modules (esbuild, jsdom) | 1.13 / 1.25 | 1.92 / 1.31 |
| `src/ui/newGameFlow.kolorhex.test.mjs` | brak (poza frontend-v2.yml) | node_modules (esbuild) | 0.21 / 0.18 | 0.47 / 0.20 |
| `src/ui/viewErrors.test.mjs` | yml:68 | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.62 / 0.77 | 1.16 / 0.89 |
| `tools/i18n-data-coverage.test.mjs` | yml:65 | node_modules (@fluent/bundle, @fluent/langneg); pliki w repo: rust-port/engine/data/ | 0.14 / 0.13 | 0.26 / 0.15 |
| `tools/i18n-overlay.test.mjs` | yml:66 | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 1.90 / 2.45 | 3.83 / 2.65 |
| `tools/i18n-parity.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 1.23 / 1.96 | 2.81 / 2.42 |
| `tools/i18n-visible-text.test.mjs` | yml:67 | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 0.84 / 1.42 | 1.83 / 1.53 |
| `tools/native-harness/detect-devurl.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*) | 0.09 / 0.08 | 0.16 / 0.06 |
| `tools/native-harness/gpu3d-proba-lib.test.mjs` | brak (poza frontend-v2.yml) | bez node_modules (tylko node:*); bash (`run-gpu3d-proba.sh --dry-run`); node (proces potomny) | 0.16 / 0.12 | 0.30 / 0.13 |
| `tools/verify-repin-r4-exclusions.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, typescript); pin git: `git show <pin>:<src>` (obiekty pinów z kroku „Fetch web pin objects”); pliki w repo: locales/ | 8.30 / 4.99 | 12.06 / 5.46 |
| `tools/verify-repin-ui3-copies.test.mjs` | brak (poza frontend-v2.yml) | node_modules (@fluent/bundle, typescript); pin git: `git show <pin>:<src>` (obiekty pinów z kroku „Fetch web pin objects”); git (`git -C FE show`, test.mjs:46); pliki w repo: locales/ | 21.79 / 25.04 | 48.63 / 26.71 |
| `tools/cargo-locked-check.test.mjs` (root `tools/`, poza frontend-v2) | cargo-locked.yml:45 (`node --test tools/cargo-locked-check.test.mjs`) | bez node_modules (tylko node:*); cargo (`generate-lockfile` w katalogu tymczasowym, cargo-locked-check.test.mjs:137 i :150, helper `runCargo` :163) | n/d (plik niezmieniony w 3454f60e) | 0.52 / 0.18 (pomiar Obrony r1, 18/18 pass, exit 0) |

Uwaga: tabela obejmuje wszystkie 39 plików (38 frontend-v2 + root `tools/cargo-locked-check.test.mjs`, 18 testów). Suma testów 39 plików: 298 przed i po (280 + 18).

## BLOKADY
Brak blokad technicznych. Uwagi do decyzji orkiestratora:
1. **Trailery commita (korekta Obrony r1, zarzut 2).** Poprzednia wersja tego punktu twierdziła, że dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>`. Stwierdzenie nieprawdziwe: `00-dispatch.md` w commicie 7f9244c16 nie zawiera tego trailera (`git show 7f9244c16:dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/00-dispatch.md | grep -c Co-Authored` → 0). Commit 3454f60e zawiera trailery z reguł atrybucji sesji: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`; zostaje bez zmiany (bez amend).
2. **Obserwacja poza zakresem (nie zmieniano).** `tools/verify-repin-ui3-copies.test.mjs` przechodzi 21/21 także bez obiektu portBase `dde5e903` (pomiar płytki PRZED), a `npm run check` z tym samym brakiem jest czerwony. Bramka DELTA nie jest więc pokryta testem; w CI pokrywa ją teraz krok pinów. Kandydat na osobny temat.
3. Raport nie jest w commicie; jeśli ma wejść do gałęzi, potrzebny osobny commit.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (ten sam ID, commit 3454f60e) → Final Control → integracja. Po akceptacji push i rerun CI przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO

## Artefakty (absolutne ścieżki)
- Tabela: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/tabela-per-plik.md`
- Logi PRZED lokalnie: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/pre-local/` (table.tsv, check.log)
- Logi PRZED płytko: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/pre-shallow/` (table.tsv, check.log, check-after-dde5-fetch.log)
- Logi PO płytko: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/post-shallow/` (table.tsv, combined-node-test.log, check.log); kroki YAML: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/post-ci-steps.log`
- Mutacje K1: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/mutation/last.log`
- Bez pinów: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/nopin-check.log`, `nopin-verify-tests.log`
- Skrypty: `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/measure-tests.sh`, `/tmp/claude-0/s/978716030049/scratchpad/parity-r1/run-ci-steps.py`
- Klon PO użyty do pomiarów został usunięty po raporcie (zwolnienie dysku, ok. 3 GB); odtwarzalny z commita 3454f60e: `git clone --depth 1 -b claude-wip/d5-parity-ci`, `origin` na GitHubie, `git fetch --depth=1 origin <pin>` dla czterech pinów.
