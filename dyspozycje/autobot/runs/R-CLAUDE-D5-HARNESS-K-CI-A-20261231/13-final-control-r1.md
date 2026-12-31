STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-A-20261231
GOAL: Harnessy run-k01a…run-k05b (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte (zielone); czerwone zostają z powodem i linią błędu.
ZMIANY/COMMIT: Final Control nic nie zmienił i nic nie commitował. Badany stan: 48a2566be09d20d03bcfdf83d6fb04d3571659f2 (gałąź claude-wip/d5-harness-ka). Merge-base z bazą efba908e7198d4899d14549e9e9d1bf1f01650b8 = efba908e (baza). Zakres diff vs baza (6 plików), wszystkie w allowliście: .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json; tools/bramki-przed-push.map.json; katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Poza zakresem: brak zmian w gra/, w tools/dom-harness/ i w src-tauri/frontend-v2/package.json.
TESTY: zob. tabela K1-K4 niżej. Pomiary na świeżym worktree --detach 48a2566 (usunięty po przeglądzie). node_modules: symlink do node_modules worktree operatora przy identycznym package-lock.json (cmp). Cargo nie uruchamiano (CARGO_TARGET_DIR nie tworzono). Natywnej aplikacji Tauri nie uruchamiano. Pin: `bash .github/scripts/web-pins.sh sha pin-manifest` = edb8fb56115e9dec0a58614dfb23ca6173d60c9a.

## Tabela kryteriów końca (K1-K4, z 00-dispatch.md; brak dopisków rund z kryteriami)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis harnessów k01a…k05b z listy wyjątków i lokalny wynik każdego (kod wyjścia, czas) | Ponowny pomiar na 48a2566, pin-dir = git archive edb8fb56 gra/src gra/data. Czerwone (rc, czas real): run-k01a rc=2 (0,42 s; usage, wymaga --sel-pin-dir, zgodne z powodem); run-k01b rc=1 (18,9 s; F wartosci+DOM, roznice 35, ADAPT-2 32); run-k02-styles rc=1 (1,26 s; asercji=14 roznic=4, dlugosc CSS 103530/105748); run-k03-units rc=1 (0,99 s; asercji=34 roznic=11); run-k04b-units rc=1 (0,71 s; PRZYPADKI=98 OK=94 ROZNICA=4); run-k04c-units rc=1 (0,82 s; wektory=84 zielone=80 bledne=4); run-k04d-units rc=1 (0,79 s; wektory=80 zielone=79 bledne=1); run-k05a-units rc=2 (0,13 s; esbuild: brak loadera .svg?raw, src/ui/icons/brandAssets.ts:18:26, scienceOwlIcon.ts:6:25); run-k05b-dto rc=2 (0,18 s; TypeError font_scale); run-k05b-units rc=1 (0,72 s; pin cities.ts:552 != HANDEL_PCT_STEP). Zielone (rc=0, czas real/user): run-k03 0,63/0,68 s; run-k02-breakdown 0,79/0,84 s; run-k02-units 1,37/1,77 s (asercji=50 roznic=0); run-k04-units 0,18/0,15 s (przypadkow=22 OK=21 ROZNICA_ZALOZONA=1 exit=0); run-k04-units-b2 0,07/0,06 s. Liczby i linie błędów zgodne z wpisami w exceptions. | SPEŁNIONE (co do spisu, wyników i powodów). Część "PRZED": NIE MIERZONO osobno na bazie efba908 (wymagałoby drugiego worktree); kod harnessów nie zmienił się względem bazy (git diff: brak plików tools/dom-harness/), więc wyniki harnessów są te same z definicji. |
| K2: zielone harnessy biegną w istniejącym jobie frontend-v2 (jawne wywołanie widoczne dla check-dom-harness-ci.mjs); ich wyjątki usunięte; czerwone zostają z powodem i linią błędu, bez zmiany progów/oczekiwań | `node tools/check-dom-harness-ci.mjs` (w src-tauri/frontend-v2): "ok; harness files reached from CI: 18; run-*.mjs outside CI with an entry: 53", rc=0. Test: `node --test tools/check-dom-harness-ci.test.mjs`: 15/15 pass. Krok CI (frontend-v2.yml linie 201-220) wywołuje run-k03 (bez pin-dir, zgodnie z naturą kontraktowego harnessu: nagłówek mówi "NIE porownanie z pinem"), run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2 z --pin-dir. Wyjątki usunięte dokładnie dla tych 5 (base 58 wpisów, head 53; w headzie brak ich nazw). Czerwone 10 zachowane z powodami zgodnymi z pomiarem K1. Diff tools/dom-harness/ pusty: progi i oczekiwania nietknięte. | SPEŁNIONE |
| K3: dodatkowy czas joba zmierzony; timeout joba z zapasem | Krok K: `timeout-minutes: 3` (frontend-v2.yml linia 202); job: `timeout-minutes: 25` (linia 88, bez zmian). Pomiar na tym boksie, sekwencyjnie, 5 harnessów: real 3,04 s, user 3,50 s (osobno: powtórzony replay z sondą odczytów nie był czasowany). Zapas ok. 58x względem limitu kroku. Czas na ubuntu-latest nie jest zmierzony (wymaga runu CI po autoryzowanym pushu). | SPEŁNIONE lokalnie; potwierdzenie na CI po pushu (nota dla integracji) |
| K4: node tools/check-dom-harness-ci.mjs i jego test; actionlint; node --test tools/*.test.mjs tools/i18n/*.test.mjs; check-new-code-en --base <BAZA>; git diff --check | check-dom-harness-ci.mjs: ok, rc=0; jego test 15/15 pass. actionlint (repo root, -no-color): rc=0. `node --test tools/*.test.mjs` (frontend-v2, 20 plików): tests 207, pass 202, skipped 5, fail 0, rc=0 (50 s real). `node --test tools/i18n/check-new-code-en.test.mjs` (root): pass 122, fail 0. `node tools/i18n/check-new-code-en.mjs --mode error --base efba908e7198d4899d14549e9e9d1bf1f01650b8`: 0 hit, 0 warning, 22 linii dodanych w 1 pliku sprawdzonych, rc=0. `git diff --check efba908e7198d4899d14549e9e9d1bf1f01650b8 48a2566be0`: rc=0. | SPEŁNIONE |

Kryteria nieweryfikowalne: brak (poza częścią "PRZED" K1, opisaną w tabeli).

## Pomiar dodatkowy: pokrycie odczytów (zarzut 3)

Replay pięciu zielonych harnessów z sondą odczytów (NODE_OPTIONS=--import=src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs, CI_PATHS_PROBE_LOG=..., GITHUB_WORKSPACE=worktree): log 5070 linii; `node tools/check-frontend-ci-paths.mjs --dynamic <log>`: "repo files read outside frontend-v2: 53; not covered by paths: 0", "ok", rc=0. Pełnego zestawu testów z sondą nie powtarzano (poza kryteriami K1-K4). Bramka zależy od "not covered: 0", więc liczby 54/57/55 z zarzutu nie wpływają na wynik.

## Werdykty per zarzut

1. ODDAL. Zarzut nie wskazuje wady. Potwierdzono K1-K4 i allowlistę (pomiary w tabeli). Bez zmian w kodzie.
2. ODDAL, nota dla integracji. Czas lokalny 3,04 s (5 harnessów) przy limicie kroku 3 min (180 s) i joba 25 min. Potwierdzenie czasu na ubuntu-latest wymaga pierwszego runu CI po autoryzowanym pushu. Nie blokuje integracji.
3. ODDAL. Rozbieżność liczby odczytów w pełnym zestawie testów nie wpływa na bramkę (warunkiem jest "not covered: 0"). Dla kroków K: 53 odczyty, 0 niepokrytych.
4. ODDAL. Pin edb8fb56 = pin-manifest (potwierdzone). Pięć harnessów zielonych jest na edb8fb56. run-k01b (rc=1, F wartosci+DOM, roznice 35) i run-k02-styles (rc=1, roznice 4, dlugosc CSS 103530/105748) są czerwone na tym pinie, zgodnie z powodami w exceptions. Zmiana pinu tych dwóch byłaby zmianą oczekiwań, co dispatch zakazuje. Ewentualny osobny temat.

## Uwagi (nie blokują)

- Krok CI K nie ustawia pin-dir dla run-k03; to zgodne z nagłówkiem harnessu (kontrakt v2, bez porównania z pinem). Sprawdzone w źródle.
- Pomiar czasu: sekwencyjnie, na współdzielonym boksie, bez sond NODE_OPTIONS (sondy dokładają narzut, nie czasowany).
- Worktree przeglądu usunięto, symlink node_modules usunięto przed usunięciem worktree, katalogi tymczasowe w scratchpad usunięto. Nie pushowano, nie mergowano, nie tworzono PR, nie uruchamiano rerunów CI.

RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po Final Control) z notą: pierwszy run CI po autoryzowanym pushu potwierdza czas kroku K3. READY_FOR_DEPLOY wystawia wyłącznie orkiestrator po faktycznej integracji.
DEPLOY/PUSH: NIE WYKONANO
