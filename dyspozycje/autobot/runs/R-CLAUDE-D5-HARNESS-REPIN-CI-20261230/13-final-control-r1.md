# 13-final-control-r1: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez repin-ui2c/3b/3c/3d czerwieni CI, a porównanie z bazą różnic ma własny test jednostkowy.
ZMIANY/COMMIT: Stan weryfikowany: d34ff3897a581879569163160d1908344424f98b (gałąź claude-wip/d5-repin-ci). Baza merge-base: b26a56325f2764beceadc4d986d2fb9e2ebfb7b9. Zakres zmian (git diff --stat): 8 plików, wszystkie w allowliście lub w katalogu runu (src-tauri/frontend-v2/tools/dom-harness/{run-repin-ui3b.mjs, baseline-compare.mjs, baseline-compare.test.mjs, expected-repin-ui3b-diffs.json}, .github/workflows/frontend-v2.yml, katalog runu). Poza allowlistą: brak. Zmian w gra/: brak. Zmian w kodzie aplikacji: brak. package.json, web-pins.tsv i bramki-przed-push.map.json nie zmienione (dozwolone, nieużyte). `git diff --check b26a563..HEAD`: czysto.
TESTY: patrz tabela K1 niżej. Worktree weryfikacyjny usunięty; logi: /tmp/claude-0/s/978716030049/scratchpad/fc-logs-r1/.
BLOKADY: brak blokad technicznych. Pomiary niemożliwe lokalnie (wymagają logów probe z CI): `check-frontend-ci-paths.mjs --dynamic` i `check-web-pins-ci.mjs --job frontend-v2 --log`. Ich testy jednostkowe przechodzą.
RUNDY: 1/10 wg nagłówka dispatchu; uwaga: procedura naprawcza tego samego dispatchu mówi „po 5 rundach LIMIT-5-EXCEEDED” (sprzeczność, do wyjaśnienia przez orkiestratora, nie wpływa na werdykt).
NASTĘPNY KROK: integracja orkiestratora po Final Control (nie FC). Po pierwszym przebiegu CI: korekta progu kroku „Harnesy repin” (12 min) i joba (25 min) z czasu z logu.
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (kryteria z dispatchu Z1–Z5; dopisków rund brak poza rundą 1)

Pomiary na d34ff3897a. Web: `git archive 9b019a7d89090c7491a4c2ad75278a7a60d42a90 gra/src gra/data` (pin repin-ui3-9b019a7d z web-pins.tsv). Chromium HeadlessChrome/159 z /opt/pw-browsers. Wall czasy na maszynie FC pod obciążeniem innych tematów.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Z1: czas, wynik i piny każdego harnessu na bazie | ui2c: EXIT 0, różnic=0, 39 s, sha e8441162…; ui3b: EXIT 0, BAZA 35/35 (0 nieoczekiwanych, 0 nieaktualnych), 157 s, sha 08e0c960…; ui3c: EXIT 0, 46 s, sha eda1732d…; ui3d: EXIT 0, 77 s, sha c4b75cfa…. Suma ≈ 319 s (≈ 5,3 min). Piny: web-pins.tsv repin-ui3-9b019a7d → 9b019a7d89… | spełnione |
| Z1: determinizm (2 przebiegi) | Każdy z czterech harnessów uruchomiony 2 razy: EXIT 0 oba razy, webVectorsSha256 identyczne w każdej parze (ui2c: e8441162…, ui3b: 08e0c960…, ui3c: eda1732d…, ui3d: c4b75cfa…) | spełnione |
| Z1: harness czerwony na bazie → przyczyna nazwana | Na 9b019a7d8 żaden harness nie jest czerwony. Na pinie 86d510c66 ui2c daje EXIT 1, 557 różnic (zmierzone, zgodne z komentarzem workflow). Przyczyna zmiany 15→0 pozostaje nieustalona, zgodnie z nagłówkiem run-repin-ui2c.mjs | spełnione (brak czerwieni na bazie; przyczyna zmiany 15→0 nieustalona i oznaczona jako taka) |
| Z2: krok/job z progiem uzasadnionym pomiarem | Krok „Harnesy repin” w frontend-v2.yml (ok. l.264–290), timeout-minutes 12; job 15→25. Zmierzone 5,3 min; margines 2,3× | spełnione (próg nieweryfikowany na ubuntu-latest, opisane w komentarzu) |
| Z2: paths obejmują to, co czytają | Blok `paths:` obejmuje src-tauri/frontend-v2/**, gra/**, .github/workflows/**, .github/scripts/web-pins.{sh,tsv}, tools/check-web-pins-ci*. Blok nie zmieniony przez ten temat | spełnione statycznie |
| Z2: strażnik check-frontend-ci-paths zielony | `node tools/check-frontend-ci-paths.mjs` bez argumentu: usage, exit 2 (wymaga probe z CI). Test jednostkowy: `node --test tools/check-frontend-ci-paths.test.mjs` pass | NIEMIERZALNE LOKALNIE (wymaga logu probe z CI); testy spełnione |
| Z2: strażnik web-pins zielony | `bash .github/scripts/web-pins.test.sh`: „web-pins tests: all passed”, exit 0; `check-web-pins-ci.test.mjs` pass (w zbiorze 683). Guard z `--log`: wymaga logu z CI | NIEMIERZALNE LOKALNIE w części z logiem; testy spełnione |
| Z3: test porównania z bazą (wpis nieaktualny i różnica spoza listy czerwienią) | `node --test tools/dom-harness/baseline-compare.test.mjs`: 8/8 pass. Przypadki czerwone: „difference outside the baseline is unexpected (red)”, „baseline entry without an observed difference is stale (red)” | spełnione |
| Z4: porównanie parametrów startu; mutacje N1, N4 czerwienią po zmianie | Po zmianie: `node tools/dom-harness/mutate-repin-ui3b.mjs --web-dir <W> --from 15 --to 19` → N1 WYKRYTA (new=10), N2 WYKRYTA (new=33), N3 WYKRYTA (new=24), N4 WYKRYTA (new=10); „wykrytych=4 przeżyło=0”. Przed zmianą (b26a563): N1 PRZEŻYŁA (new=0), N4 PRZEŻYŁA (new=0), N2 WYKRYTA (new=34), N3 WYKRYTA (new=24) | spełnione |
| Z4: baza po zmianie | `run-repin-ui3b` pełny: 35/35 dopasowano, 0 różnic, EXIT 0; `--kinds ng` (mutate, baseline): EXIT 0, differences=0 | spełnione |
| Z5: node --test tools/*.test.mjs tools/i18n/*.test.mjs | (katalog główny repo) tests 683, pass 683, fail 0, skipped 0 | spełnione |
| Z5: testy frontendu zmienionych narzędzi | `node --test tools/dom-harness/*.test.mjs` (src-tauri/frontend-v2, po `npm ci`): tests 53, pass 53, fail 0. Przed `npm ci` 11 testów padało z powodu braku @fluent/bundle w worktree (środowisko, nie kod) | spełnione |
| Z5: strażniki workflow | `node tools/check-dom-harness-ci.mjs`: ok, 12 plików harnessu osiągalnych z CI; `check-dom-harness-ci.test.mjs` pass (w zbiorze 26 testów strażników, 0 fail) | spełnione |
| Z5: mapa bramek | `tools/bramki-przed-push.test.mjs` pass (w zbiorze 683); mapa nie zmieniona | spełnione |
| Z5: actionlint | `actionlint .github/workflows/frontend-v2.yml`: exit 0 | spełnione |
| Z5: KOD-EN z --base | `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9`: 0 hit(s), 0 warning(s), 139 linii w 4 plikach, exit 0 | spełnione |
| Z5: git diff --check | `git diff --check b26a563..d34ff38`: bez wyjścia, exit 0 | spełnione |
| Nie mierzone | Testy src/**/*.test.mjs (CI: find src tools): poza zakresem, bez zmian w src/. `check-web-pins-ci --log` i `check-frontend-ci-paths --dynamic`: wymagają logów CI | wymienione osobno |

## Zarzuty

1. ODDAL. Z4 jest wykonane i zmierzone niezależnie: przed zmianą N1 i N4 przeżywają (new=0), po zmianie są wykryte (new=10 i new=10), 4/4 wykryte. Przeklasyfikowanie bazy potwierdzone: w expected-repin-ui3b-diffs.json 21 wpisów RUST_START_STEP usunięto, 17 dodano (3×#0 NOT_IMPLEMENTED_DISABLED, 14×#1/#2 RUST_START_STEP); baza 35 wpisów, pełny przebieg 35/35. Uwaga (nie blokuje): trzy wpisy NOT_IMPLEMENTED_DISABLED #0 (ng-k4-autobuild-wl-start, ng-k4-autobuild-lewo-start, ng-k4-wl-wstecz-dalej) przyjmują realną rozbieżność parametru: web autoBuildEnabled:true, port false. Etykieta NOT_IMPLEMENTED_DISABLED jest oceną operatora (w porcie przycisk ustawienia ma disabled). Harness wykrywa każdą zmianę tej rozbieżności przez hash, ale jej nie gateuje jako regresji. Zastrzeżenie z odpowiedzi (wynik z obciętego zapisu, 240 znaków) jest uczciwe; pełna treść różnicy nie była weryfikowana osobno.

2. NAPRAW (w wytworze). Komentarz workflow (ok. l.266–268) cytuje „the cause is NOT established, see the header of run-repin-ui2c.mjs”. Nagłówek run-repin-ui2c.mjs l.19 zawiera „15 -> 0 is NOT established … do not treat 15 as current” (zakres 17–21 zgadza się). Pomiar 0 różnic na 9b019a7d8 potwierdzony dwukrotnie dziś (EXIT 0, sha e8441162 identyczne). Uwaga (nit, nie blokuje): liczba w nagłówku ui2c („base 562, WIP 560”, „about 560”) jest nieaktualna względem 557 zmierzonych dziś na 86d510c66 i na komentarzu workflow. Treść raportu operatora (10-operator-r1.md) nie była czytana, zgodnie z zasadą katalogu raportów; oceniany jest wytwór.

3. NAPRAW (w wytworze). Komentarz nad krokiem „Harnesy repin” (ok. l.270–273) zaznacza, że progi 12 min / 25 min są z pomiaru na 4-rdzeniowej maszynie (suma ≈ 5,2–5,3 min) i NIE są zweryfikowane na ubuntu-latest (2 vCPU). Korekta po pierwszym przebiegu CI została zapisana w komentarzu. Ryzyko (nit): na 2 vCPU czas może wzrosnąć wielokrotnie w części CPU; margines 12 min jest wystarczający tylko przy wzroście poniżej ok. 2,3×. Zmierzone dziś: 319 s łącznie.

## Ustalenia dodatkowe
- Dispatch: nagłówek „Runda 1/10” sprzeczny z procedurą „po 5 rundach LIMIT-5-EXCEEDED”. Do wyjaśnienia przez orkiestratora.
- Job-level timeout 15→25 (l.88) jest częścią Z2; uzasadnienie w komentarzu, zaakceptowane.

## Wynik
PASS-WITH-NOTES. Kryteria Z1–Z5 zmierzone na d34ff38 i spełnione, z wyjątkiem pomiarów wymagających logów probe z CI (wymienione osobno). Zarzuty 1–3 rozstrzygnięte: ODDAL (1), NAPRAW w wytworze (2, 3). Brak ustaleń wymagających poprawki przed integracją. defenseNeeded=false.
