# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Operator · runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: commit na gałęzi `claude-wip/d5-parity-ci` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-parity-ci`, parent 54c05e929). Allowlista tej rundy: tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/14-operator-r2.md` (nowy plik). Kod (`.github/workflows/frontend-v2.yml`, treści testów, `package.json`, `locales/`, `tools/i18n-*`, `gra/`): bez zmian. SHA: pole `commit` wyniku. `10-operator-r1.md` zostaje bez zmian jako historia rundy 1; poprawiona treść jest w `14-operator-r2.md`. `11-evaluator-r1.md` i `13-final-control-r1.md` są nieśledzone i nie wchodzą do commita.

## Poprawki wg ustaleń Final Control r1

1. **K4, kandydaci z korzenia `tools/` (ustalenie 1) — NAPRAWIONE.** Dopisano `tools/clean-test-binaries.test.sh` (test powłoki, tryb `--mutations`) jako kandydata do osobnego workflow. Dowody: `ls tools/*.test.*` w worktree daje dwa pliki: `tools/cargo-locked-check.test.mjs` i `tools/clean-test-binaries.test.sh`; `grep -rn "clean-test-binaries" .github package.json src-tauri/frontend-v2/package.json` → brak trafień (rc=2). Glob `*.test.mjs` go nie obejmuje. Kod bez zmian. `tools/cargo-locked-check.test.mjs` nie jest kandydatem, bo uruchamia go workflow (poniżej).

2. **Wiersz `cargo-locked-check` i odwołania do workflow (ustalenie 2) — NAPRAWIONE.**
   - Wiersz `tools/cargo-locked-check.test.mjs` (root `tools/`) w kolumnie „uruchamia workflow”: `.github/workflows/cargo-locked.yml:45` (`node --test tools/cargo-locked-check.test.mjs`); strażnik na repozytorium: `:48` (`node tools/cargo-locked-check.mjs`). Dowód: `git show 54c05e929:.github/workflows/cargo-locked.yml | sed -n '45p;48p'` zwraca obie linie; te same numery w bazie 7f9244c16.
   - Dla 28 plików spoza bazy 7f9244c16 kolumna wskazuje krok w 54c05e929: `.github/workflows/frontend-v2.yml:81` (`mapfile -t files < <(find src tools -name '*.test.mjs' | sort)`) i `:87` (`node --test "${files[@]}"`). Dowód: `git show 54c05e929:.github/workflows/frontend-v2.yml | sed -n '81p;87p'`.
   - Dla 10 plików z bazy zostają odwołania bazowe (`yml:57`, `61–69`, `73` w 7f9244c16), z dopiskiem, że w 54c05e929 są objęte tym samym krokiem find (`:81`, `:87`).
   - Pomiar pomocniczy tej rundy: `node --test tools/cargo-locked-check.test.mjs` → 18/18 pass, 0 fail, 0 skipped, rc=0 (duration 717 ms).

Kontrola: `git diff --check` rc=0 (przed zapisem i po zapisie raportu).

## Pomiar PRZED i PO (bez zmiany — dane z rundy 1)

Stan bazy 7f9244c16. Frontend CI przed zmianą uruchamiał **10 z 38** plików `*.test.mjs` z `src/` i `tools/` frontend-v2, czyli **64 testy**. 28 plików frontend-v2 nie biegło w żadnym workflow, w tym `tools/i18n-parity.test.mjs`. Root `tools/`: jeden plik `*.test.mjs` (cargo-locked-check, 18 testów), uruchamiany przez `cargo-locked.yml:45`. Po zmianie (54c05e929, krok find-based, `frontend-v2.yml:81` i `:87`): 38 plików, **280 testów**, 280 pass, 0 fail, 0 skipped; `npm run check` exit 0 z czterema pinami; bez pinów exit 1 z jawnym `NIE_ZMIERZONO`. Wszystkie 10 plików z bazy jest w liście po zmianie; żaden test nie wypadł (zob. runda 1).

Legenda: „node_modules” — test (lub jego lokalne importy) wymaga pakietów z `src-tauri/frontend-v2/node_modules`; „bez node_modules” — tylko moduły `node:*`; „pin git” — `git show <pin>:<src>` w teście lub module przez niego importowanym. Żaden z 39 plików nie używa Playwright ani sieci. Czasy wall / user w sekundach, pomiar w rundzie 1 na maszynie współdzielonej (porównuj kolumnę user).

## Tabela per plik (poprawiona)

| Plik (względem `src-tauri/frontend-v2`; ostatni wiersz: root `tools/`) | Uruchamia workflow (plik:linia) | Wymagania | PRZED wall / user [s] | PO wall / user [s] |
|---|---|---|---:|---:|
| `src/controller/cameraFocus.test.mjs` | baza 7f9244c16: yml:73; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom); pliki w repo: src-tauri/src/gpu3d/testdata/ | 1.15 / 1.21 | 1.96 / 1.50 |
| `src/controller/cityIdAdapter.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.10 / 0.08 | 0.20 / 0.10 |
| `src/controller/cityPanelGuards.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.10 / 0.09 | 0.22 / 0.13 |
| `src/controller/fieldPower.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.23 / 0.13 |
| `src/controller/foundFirstCity.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.71 / 0.83 | 1.19 / 0.90 |
| `src/controller/languageSetting.test.mjs` | baza 7f9244c16: yml:62; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom); pliki w repo: locales/ | 0.88 / 1.00 | 1.40 / 0.99 |
| `src/controller/localizedError.test.mjs` | baza 7f9244c16: yml:64; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg); pliki w repo: locales/ | 0.16 / 0.15 | 0.30 / 0.16 |
| `src/controller/mapView.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (jsdom) | 0.56 / 0.59 | 0.83 / 0.60 |
| `src/controller/newGameCatalog.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.13 / 0.11 | 0.23 / 0.12 |
| `src/controller/newGameQueries.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.12 / 0.12 | 0.27 / 0.13 |
| `src/controller/saveLoad.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.66 / 0.73 | 1.18 / 0.78 |
| `src/controller/sessionEvents.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.11 / 0.09 | 0.24 / 0.09 |
| `src/controller/startParams.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.20 / 0.09 |
| `src/i18n/i18n.test.mjs` | baza 7f9244c16: yml:57 (`npm run test:i18n`); 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, esbuild); pliki w repo: locales/ | 0.35 / 0.34 | 0.71 / 0.36 |
| `src/main.cameraFocus.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom) | 2.60 / 1.34 | 3.67 / 1.47 |
| `src/main.cameraKeys.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom); pliki w repo: src-tauri/src/gpu3d/testdata/ | 0.87 / 0.89 | 1.42 / 1.01 |
| `src/main.language.test.mjs` | baza 7f9244c16: yml:63; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom) | 0.89 / 0.91 | 1.33 / 0.99 |
| `src/main.mapView.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom) | 1.19 / 1.29 | 1.96 / 1.34 |
| `src/main.session-render.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (typescript) | 0.37 / 0.38 | 0.65 / 0.45 |
| `src/map3d/map3dInput.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*); pliki w repo: src-tauri/src/gpu3d/testdata/ | 0.08 / 0.07 | 0.17 / 0.11 |
| `src/rendering/hexPick.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (jsdom) | 0.66 / 0.74 | 1.09 / 0.73 |
| `src/rendering/renderPayload.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.11 / 0.09 | 0.25 / 0.10 |
| `src/rendering/visibleMap.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.11 / 0.10 | 0.16 / 0.09 |
| `src/rendering/visibleMapSvg.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (jsdom) | 0.67 / 0.76 | 1.15 / 0.74 |
| `src/ui/diploUiSkin.kolorhex.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild) | 0.22 / 0.20 | 0.52 / 0.19 |
| `src/ui/hexInfoPanel.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.63 / 0.84 | 1.23 / 0.88 |
| `src/ui/hexTileYield.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom); pliki w repo: locales/, rust-port/engine/data/ | 0.66 / 0.83 | 1.47 / 1.12 |
| `src/ui/i18nValues.test.mjs` | baza 7f9244c16: yml:69; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild, jsdom) | 1.13 / 1.25 | 1.92 / 1.31 |
| `src/ui/newGameFlow.kolorhex.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (esbuild) | 0.21 / 0.18 | 0.47 / 0.20 |
| `src/ui/viewErrors.test.mjs` | baza 7f9244c16: yml:68; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg, jsdom) | 0.62 / 0.77 | 1.16 / 0.89 |
| `tools/i18n-data-coverage.test.mjs` | baza 7f9244c16: yml:65; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, @fluent/langneg); pliki w repo: rust-port/engine/data/ | 0.14 / 0.13 | 0.26 / 0.15 |
| `tools/i18n-overlay.test.mjs` | baza 7f9244c16: yml:66; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 1.90 / 2.45 | 3.83 / 2.65 |
| `tools/i18n-parity.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 1.23 / 1.96 | 2.81 / 2.42 |
| `tools/i18n-visible-text.test.mjs` | baza 7f9244c16: yml:67; 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, typescript); pliki w repo: locales/ | 0.84 / 1.42 | 1.83 / 1.53 |
| `tools/native-harness/detect-devurl.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*) | 0.09 / 0.08 | 0.16 / 0.06 |
| `tools/native-harness/gpu3d-proba-lib.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | bez node_modules (tylko node:*); bash (`run-gpu3d-proba.sh --dry-run`); node (proces potomny) | 0.16 / 0.12 | 0.30 / 0.13 |
| `tools/verify-repin-r4-exclusions.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, typescript); pin git: `git show <pin>:<src>` (`verify-repin-r4-exclusions.mjs:72`, obiekty z kroku „Fetch web pin objects”); pliki w repo: locales/ | 8.30 / 4.99 | 12.06 / 5.46 |
| `tools/verify-repin-ui3-copies.test.mjs` | 54c05e929: frontend-v2.yml:81 (find) i :87 (node --test) | node_modules (@fluent/bundle, typescript); pin git: `git show <pin>:<src>` (`:46`, `git -C FE show`); pliki w repo: locales/ | 21.79 / 25.04 | 48.63 / 26.71 |
| root `tools/`: `cargo-locked-check.test.mjs` (poza frontend-v2) | `.github/workflows/cargo-locked.yml:45` (`node --test tools/cargo-locked-check.test.mjs`); strażnik na repo: `cargo-locked.yml:48` | bez node_modules (tylko node:*); cargo (`generate-lockfile` w katalogu tymczasowym, `cargo-locked-check.test.mjs:137` i `:150`, helper `runCargo` `:163`) | n/d (plik niezmieniony w 3454f60e) | 0.52 / 0.18 (18/18 pass, exit 0) |

Liczba wierszy: 39 (38 w `src-tauri/frontend-v2` + root `tools/`). Liczby testów uruchamianych w CI (nie liczba istniejących testów): przed zmianą 64 testy frontendu (10 plików z bazy, `frontend-v2.yml`) + 18 testów root `tools/` (`cargo-locked.yml:45`), razem 82; po zmianie 280 testów frontendu (krok find, `frontend-v2.yml:81` i `:87`) + 18 testów root (bez zmian, `cargo-locked.yml:45`), razem 298. Liczba 298 jest więc sumą uruchamianych testów po zmianie, a nie wynikiem „przed i po”.

## Kandydaci poza workflow (K4, wypisane, bez zmian w kodzie)

- `tools/clean-test-binaries.test.sh` (root `tools/`): test powłoki, tryb `--mutations`; zero odwołań w `.github/` i w `package.json`. Kandydat do osobnego workflow.
- `src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs`: nie pasuje do globu `*.test.mjs`, nie wołany przez workflow (jedyne odwołanie: `src-tauri/frontend-v2/package.json:62`, skrypt `verify:repin-ui3d:self-test`). Poza K4 (nie jest plikiem `*.test.*`), wpisany dla kompletności.
- `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs --self-test` (npm `verify:repin-render3:mutate`, `src-tauri/frontend-v2/package.json:49`): nie biegnie w żadnym workflow (brak trafień `render3` w `.github/`). Czyta `rust-port/renderer/src/` (`verify-repin-render3-scope.mjs:151–153`), a ta ścieżka nie jest w filtrze paths. Przy dopisaniu do CI trzeba dodać `rust-port/renderer/**`. Pomiar lokalny (płytki klon `7e800645`): `self-test: 20/20`, rc=0, 3,1 s wall. Kandydat, bez zmian w kodzie.
- `tools/cargo-locked-check.test.mjs`: NIE kandydat (uruchamia go `cargo-locked.yml:45`).

## K5 — czas joba (szacunek, nie pomiar)

- Ta runda nie podaje czasu joba jako faktu. Jedyny zapis czasu joba jest w `10-operator-r1.md:56`, oznaczony tam jako „szacunek, nie pomiar na runnerze GitHub”; ta sekcja go zastępuje dla rundy 2.
- Pomiary lokalne (płytki klon `7e800645`, nie runner GitHub, maszyna współdzielona; wall / user):
  - krok testów (find + `node --test`, 38 plików): Ewaluator r2 49,7 s / 55,5 s (`15-evaluator-r2.md`); Obrona r2 65,8 s / 57,1 s; wynik 280 pass, 0 fail, 0 skipped, rc=0;
  - `npm run check` z czterema pinami: Ewaluator r2 18,4 s / 15,2 s; Obrona r2 17,5 s / 16,9 s; rc=0;
  - pobranie pinów (`git fetch --depth=1`, 4 obiekty): nie mierzone.
- Szacunek joba: bazowy przebieg 3,5 min (z dispatchu, nie mierzony w tej rundzie) + dodane kroki testów i check (zmierzone lokalnie, razem 1,1–1,4 min wall) + pobranie pinów (nie mierzone) − usunięte kroki (nie mierzone). Razem około 5 min, poniżej limitu 15 min. To szacunek, nie pomiar na runnerze GitHub.

## BLOKADY

Brak blokad technicznych. Pozycje do decyzji właściciela (nie blokują K1–K6):

1. **Automatyzacja pinów** (`.github/workflows/frontend-v2.yml:68–71`): cztery SHA na sztywno; manifesty `tools/repin-*` używają tych samych pinów. Nowy pin w manifeście bez dopisania w yml daje czerwień `NIE_ZMIERZONO` (nie cichy pass). Decyzja: ten temat czy follow-up.
2. **Luka w `verify-repin-ui3-copies.test.mjs`**: test przechodzi 21/21 bez obiektu `dde5e903` (bramka DELTA portDomUI3B); pokrywa ją `npm run check` w CI. Naprawa wymaga zmiany treści testu zamrożonej w dispatchu i pliku poza allowlistą. Decyzja: odmrozić w tym temacie czy w osobnym.
3. **Trailer commita (rozbieżność z treścią zlecenia rundy 2)**: zlecenie wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Reguła atrybucji sesji (system reminder) wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`; zgodnie z nią commit ma dokładnie te dwa trailery (zgodnie z commitem 3454f60e). Zlecenie nie wprowadza zmiany w atrybucji, a dodanie trzeciej linii byłoby sprzeczne z regułą. Decyzja orkiestratora, jeśli zlecenie ma pierwszeństwo.

RUNDY: 2/5
NASTĘPNY KROK: Final Control r2 (ten sam ID, nowy commit; FC sprawdza tylko zmieniony raport). Potem integracja orkiestratora. Push i rerun CI wyłącznie przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO
