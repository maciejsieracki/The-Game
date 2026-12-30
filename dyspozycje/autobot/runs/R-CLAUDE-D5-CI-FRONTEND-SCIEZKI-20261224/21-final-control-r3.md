# 21-final-control-r3 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki `.github/workflows/frontend-v2.yml` uruchamia ten workflow; test pilnuje tego na przyszłość.
ZMIANY/COMMIT: badany stan 8edacf5f925e34b713c1b4d015e68afcff0d8103 (gałąź claude-wip/d5-frontend-sciezki). Baza 290eb9f81 (merge-base = baza). Final Control nie zmienia kodu i nie commituje. Zakres 16 plików, wszystkie w allowliście (patrz niżej). Worktree FC usunięty.
TESTY: patrz tabela K1 i sekcja „Bramki” poniżej.
BLOKADY: brak blokad FC. F6 (przebieg CI po pushu) — NIE WYKONANO (brak pushu z zakazu; nie jest to DECISION_REQUIRED). Cargo nie był uruchamiany (bramka cargo-locked jest tekstowa; katalog CARGO_TARGET_DIR nie powstał).
RUNDY: 3/5 (Final Control r3). Limit nie przekroczony.
NASTĘPNY KROK: integracja orkiestratora (po akceptacji FC) z zachowaniem granic; osobna autoryzacja na push. Po pierwszym przebiegu CI sprawdzić czas kroku testów z probe'em (uwaga N4) i wynik kroku „Check test reads against paths”.
DEPLOY/PUSH: NIE WYKONANO

## 0. Zakres i założenia FC

- Dispatch na gałęzi (plik 00-dispatch.md) nie zmienił się między ec9250ef0 a 8edacf5f9 (0 linii różnicy), więc nie ma dodatkowych kryteriów z „dopisków rund” poza zarzutami i odpowiedziami. Kryteria końca: F1–F6, reguła „zero odczytów = czerwień”, bramki z sekcji BRAMKI dispatchu.
- Katalogu raportów runs/ nie czytano (poza wymienieniem plików w `git diff --stat`).
- Allowlista (dispatch): workflow (`paths` i krok testów), nowy test i wyjątki w `src-tauri/frontend-v2/tools/`, `tools/bramki-przed-push.map.json` i jego test, raporty w `runs/`. Zmienione pliki (16): `.github/workflows/frontend-v2.yml`; `src-tauri/frontend-v2/tools/check-frontend-ci-paths.{mjs,test.mjs,exceptions.json,probe.mjs,probe-hooks.mjs}`; `tools/bramki-przed-push.{map.json,test.mjs}`; 8 plików w `runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/`. Poza allowlistą: nic, poza odstępstwem z zarzutu 3 (rozstrzygniętym niżej). Nie zmieniono `gra/`, `locales/`, `actionlint.yml` (`git diff --stat` puste).
- Hunki w workflow: linie 3–62 (komentarz i `paths`), 121–125 (env w kroku „Testy frontend-v2”), 128 (wyzerowanie logu), 138–145 (nowy krok dynamiczny). Kroki „Fetch web pin objects” (103–115) i Playwright (175–184) bez zmian.

## 1. Werdykty zarzutów

1. **NAPRAW** (zarzut uznany; poprawka wykonana w 8edacf5f9 i zweryfikowana).
   - `grep cargo-locked .github/workflows/frontend-v2.yml`: 0 trafień.
   - W drzewie frontend-v2 jedyne odniesienia to łańcuchy w fixturach `check-frontend-ci-paths.test.mjs` (linie 492–493, 508, 561, 616, 685–686). Numery linii w zarzucie (618, 687–688) są o 2 przesunięte; teza „tylko fixtury” jest prawdziwa.
   - Log probe'a z przebiegu testów zawiera 6 wierszy `cargo-locked-check` (fixtury w /tmp, poza repo).
   - Żaden z 100 commitów wip nie dotyka `tools/cargo-locked-check.mjs`.
   - Wpisy `tools/cargo-locked-check*` w mapie zostały w innych regułach (linie 42–43, 218), zgodnie z odpowiedzią.
   - Uwaga: liczby „37/100” z odpowiedzi nie udało się odtworzyć (mój pomiar: 35/100 dla nowych paths, 23/100 dla bazy). Różnica nie zmienia tezy „wpływ 0 z wpisem i bez”. Patrz N1.
2. **ODDAL** (nit, nie blokuje). Deduplikacja została wykonana i jest widoczna w kodzie: `check-frontend-ci-paths.probe.mjs:23` (`const seen = new Set()`), `:30–31` (zapis raz na ścieżkę na proces). Potwierdzenie: log przebiegu ma 67 942 wiersze, czyli zgodnie z odpowiedzią. Nie zmierzono w tej rundzie rozmiaru sprzed deduplikacji ani narzutu CPU w równych warunkach (inne tematy obciążały 4 rdzenie; mój przebieg z probe'em: real 3m09s, user 2m43s). Narzut ~20% na kroku testów to koszt pomiarowy; patrz N4.
3. **ODDAL** (odstępstwo od allowlisty zaakceptowane przez FC, zgodnie z dispatchem). Zmiana to dwie zmienne środowiskowe w istniejącym kroku „Testy frontend-v2” (`CI_PATHS_PROBE_LOG`, `NODE_OPTIONS=--import=./tools/check-frontend-ci-paths.probe.mjs`). Są konieczne: probe musi działać w procesach `node --test`, a krok dynamiczny (linie 140–144) czyta log. Krok ten uruchamia nowy test (find → `*.test.mjs` obejmuje guard), nie dodaje testów ani nie zmienia ich zbioru. Moduły `probe.mjs` i `probe-hooks.mjs` leżą w `src-tauri/frontend-v2/tools/` i są częścią nowego testu. Zapis odstępstwa w rejestrze procesu zalecany, nie blokuje integracji.

## 2. Tabela kryteriów końca (K1) — pomiar na 8edacf5f925e34b713c1b4d015e68afcff0d8103

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| F1a: `paths` push = pull_request, obejmują każdy plik z listy | Skrypt Python na pliku workflow: 26 globów w push, 26 w pull_request, listy identyczne (True). Guard: brak komunikatu „paths of push and pull_request differ”. | spełnione |
| F1b: każdy odczyt spoza frontend-v2 objęty `paths` | `node tools/check-frontend-ci-paths.mjs` (statyczny, 452 pliki): „reads outside frontend-v2: 153”, „ok”, exit 0. Dynamiczny: replika kroku testów (`find src tools -name '*.test.mjs'`, 74 pliki, `CI_PATHS_PROBE_LOG` + `NODE_OPTIONS=--import=…probe.mjs`): 702 testów, 701 pass, 1 skipped, 0 fail, exit 0; potem `node tools/check-frontend-ci-paths.mjs --dynamic <log>`: „dynamic reads outside frontend-v2: 153; not covered by paths: 0”, exit 0. Zbiory statyczny i dynamiczny równe po 153 istniejących plikach (0 różnic). Niezależna weryfikacja Pythonem: 1140 istniejących plików z logu, 0 nieobjętych przez paths. | spełnione |
| F1c: `src-tauri/src/gpu3d/testdata/**` w całości | Wpis `src-tauri/src/gpu3d/testdata/**` w push i pull_request. Realne odczyty: `cityAttack.test.mjs`, `siegeEnd.test.mjs`, `main.mapState.test.mjs`, `main.cameraKeys.test.mjs`, `map3dInput.test.mjs`, `cameraFocus.test.mjs` (arrival, city-attack, city-pick, siege-end, state-event, map-press, ui-focus i inne). | spełnione |
| F1d: wybór dla `rust-port/engine/data`, powód i wpływ na liczbę uruchomień (100 commitów wip) | Wybrano katalog `rust-port/engine/data/**` (dynamicznie odczytywane pliki, 9 szt.). Wpływ: `git log --first-parent -n100` na rust-port-wip/civ3-claude-20261220 (3564318b): uruchomienia wg bazy 23/100, wg nowych paths 35/100, dodatkowo 12, utracone 0. Wszystkie 12 dodatkowych trafień przez wpisy `.github/workflows/*` (odczytywane przez testy). Trafień przez `gra/**`, `rust-port/engine/data/**` ani `testdata/**` w tym oknie nie było. | spełnione (liczba 35 vs 37 z zarzutu: patrz N1) |
| F2: test wykrywa ścieżki budowane typowymi sposobami; nierozstrzygalne → czerwień albo wpis z powodem | `node --test tools/check-frontend-ci-paths.test.mjs`: 49/49 pass. Skaner: 567 wywołań nierozstrzygniętych, wszystkie pokryte 445 wpisami wyjątków w 81 plikach; każdy powód ≥40 znaków (0 krótszych); 41 celów odczytu repo z wyjątków, wszystkie objęte `paths` (0 nieobjętych). Mutacja M3 (nowy plik testu: `join(ROOT,'README.md')` oraz `new URL('../../../README.md', import.meta.url)`): exit 1, „read outside the paths of frontend-v2.yml: README.md”. Mutacja M4 (`readFileSync(process.env.FC_UNKNOWN_PATH)`): exit 1, „path not resolved by the scanner”. | spełnione |
| F3a: usunięcie testdata z `paths` czerwieni | M1 (wpisy testdata usunięte z push i pull_request): statyczny exit 1 („violations: 49”, m.in. arrival.json, city-attack.json); dynamiczny exit 1 („not covered by paths: 15”). Plik workflow przywrócony, cmp identyczny. | spełnione |
| F3b: odczyt nowego pliku spoza `paths` w teście frontendu czerwieni | M3 i M4 (nowy plik testu w `src-tauri/frontend-v2/tools/`): exit 1. Plik mutacji usunięty. | spełnione |
| F3c: różnica push vs pull_request czerwieni | M2 (`gra/**` usunięte tylko z push): exit 1, „paths of push and pull_request differ” (łącznie 66 naruszeń). Przywrócono, cmp identyczny. | spełnione |
| F4: test w istniejącym kroku, bez dodatkowych pobrań; strażnik i wyjątki w `paths` | Guard jest w 74 plikach `*.test.mjs` uruchamianych przez krok „Testy frontend-v2” (find z `src tools`). Importy guarda: wyłącznie `node:fs`, `node:path`, `node:url` i `./check-dom-harness-ci.mjs` (w repo). Guard, probe, probe-hooks i wyjątki leżą w `src-tauri/frontend-v2/**`, objętym `paths`. `npm ci`: 53 pakiety, exit 0. | spełnione |
| F5: mapa lokalnych bramek i jej test zgodne z workflow | `node --test tools/bramki-przed-push.test.mjs`: 46/46 pass. `node tools/bramki-przed-push.mjs --plan --base 290eb9f81…`: dla `.github/workflows/frontend-v2.yml` wybrane lokalne bramki: frontend-v2-typecheck, frontend-ci-sciezki-testy (`node --test tools/check-frontend-ci-paths.test.mjs`), actionlint, cargo-locked, rust-lint-coverage. | spełnione |
| F6: przebieg CI po pushu przez dział | Niemierzalne w tej rundzie: brak pushu (zakaz FC). Powód: nie wykonywano przebiegu zdalnego. | NIE WYKONANO (nie DECISION_REQUIRED) |
| Reguła: zero odczytów = czerwień; liczba wypisana | Test realnego repo `assert.ok(result.readCount > 0)` (linia 75) i test dynamiczny „no dynamic reads” (linia 607). Skaner wypisuje „reads outside frontend-v2: 153”. | spełnione |

## 3. Bramki z dispatchu

| Bramka | Wynik |
|---|---|
| `node --test` nowego testu | `src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 49/49 |
| `node --test tools/bramki-przed-push.test.mjs` | 46/46 |
| actionlint (`actionlint .github/workflows/*.yml`, 1.7.12) | exit 0 |
| `node tools/cargo-locked-check.mjs` | „workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0”, exit 0; test `tools/cargo-locked-check.test.mjs`: 18/18 |
| `git diff --check 290eb9f81 8edacf5f9` | exit 0 |
| `node tools/i18n/check-new-code-en.mjs --base 290eb9f81 --head 8edacf5f9 --mode error` | 0 trafień; 1782 dodane linie w 6 plikach; exit 0 |
| `npm run typecheck` (frontend-v2) | `tsc --noEmit`, exit 0 |
| `npm run check` (frontend-v2) | exit 0 (m.in. `verify-port-completeness: bez_wpisu=0`); pinów z `git cat-file` obecne lokalnie |

## 4. Uwagi (bez wymogu poprawki przed integracją)

- N1. Liczba uruchomień: moja metoda (pierwszy rodzic, globy jak w GitHub, 100 commitów) daje 23 → 35 (+12). Odpowiedź podaje 37/100 dla obu wariantów; nie odtworzyłem jej. Teza „wpływ wpisu cargo-locked = 0” jest prawdziwa. Dla pełnej jasności przy następnym przeglądzie warto dopisać metodę do raportu operatora.
- N2. Probe dynamiczny widzi tylko wywołania synchroniczne fs i ładowanie modułów w kroku testów; nie widzi `fs/promises`, odczytów przez samego gita ani fs przez deskryptory (opisane w nagłówku probe'a). Kroki harnessów (mapa-duza, newgame, i18n) są objęte wyłącznie skanem statycznym. Zakres jest jawnie opisany w komentarzu workflow.
- N3. Nadmiar `paths` nie jest wykrywany przez guard (skaner sprawdza tylko odczyty ⊆ paths). Sprawdziłem ręcznie, że każdy wpis ma co najmniej jeden odczyt: `.github/workflows/*` (12 plików), 7 wpisów `dyspozycje/...`, `diplo_list.rs`, `turn_events.rs`, `gra/**`, `locales/**`, `testdata/**`, `rust-port/engine/data/**` (9 plików).
- N4. Narzut probe'a na kroku testów (nit z zarzutu 2) nie został zmierzony w równych warunkach. Pierwszy przebieg CI po pushu (F6) powinien pokazać realny czas kroku.
- N5. Usunięty blok `wyjatki` dla `frontend-v2.yml` w mapie nie zmniejszył zestawu lokalnych bramek dla pliku workflow (plan potwierdza actionlint, cargo-locked, rust-lint-coverage).
- N6. Skaner ma 567 nierozstrzygniętych wywołań pokrytych 445 wpisami wyjątków. Wyjątki dla kroków innych niż testy są sprawdzane tylko statycznie (patrz N2). Ryzyko resztkowe, nie defekt.

## 5. Ustalenia do naprawy

Brak. Defense nie jest potrzebna (defenseNeeded=false).
