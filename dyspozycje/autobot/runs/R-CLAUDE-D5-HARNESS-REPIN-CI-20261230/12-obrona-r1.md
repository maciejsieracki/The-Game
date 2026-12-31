# 12-obrona-r1 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez harnessy repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ci, gałąź claude-wip/d5-repin-ci, baza 551960f038 (runda 1). Commit rundy 2: patrz pole `commit` w odpowiedzi strukturalnej.
Allowlista rundy (3 pliki zmienione, wszystkie w allowliście tematu):
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs` — op `start` (klik „Utwórz grę”, tylko strona portu), dopisany do 7 scenariuszy kończących się startem (`START`, linie 421–422, 436–446 zakresu NG_SCEN; obsługa w NG_DRIVER ~l.462–464).
- `src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json` — przeklasyfikowane wpisy startu (21 usuniętych RUST_START_STEP, 17 nowych), zaktualizowane `purpose` i opisy kategorii RUST_START_STEP / NOT_IMPLEMENTED_DISABLED.
- `.github/workflows/frontend-v2.yml` — tylko komentarze (l.266–272): cytat z nagłówka run-repin-ui2c.mjs (przyczyna 557 nieustalona) i zastrzeżenie, że progi czasu nie są zweryfikowane na ubuntu-latest.
- Brak zmian w `gra/`, w kodzie aplikacji (`src/ui/**`), w `package.json`, `web-pins.tsv`, `bramki-przed-push.map.json`. Plik `11-evaluator-r1.md` pozostaje nieśledzony (nie jest mój wytwór).

## Odpowiedzi na zarzuty Evaluatora r1

1. PRZYJMUJĘ — Z4 (parametry startu) wykonane, nie tylko opisane.
   - Poprawka: `run-repin-ui3b.mjs`, nowy op `start` w `NG_DRIVER` (strona portu): klika przycisk `.nb.next` o tekście „Utwórz grę” (= `t('ng-create-session')`, `newGameFlow.ts` l.2489), wywołując onStart portu. Na stronie weba op jest pominięty (web nie ma kroku podsumowania). Dopisany do 7 scenariuszy, których ostatnim krokiem jest start: ng-k4-start-domyslne, ng-k4-autobuild-wl-start, ng-k4-autobuild-2x-start, ng-k4-autobuild-lewo-start, ng-prefs-wl, ng-prefs-zle, ng-k4-wl-wstecz-dalej.
   - Dowód, że porównanie parametrów działa: baza ng przed zmianą (kod HEAD 551960f) nie widzi onStart portu. Po zmianie port log wypisuje `autoBuildEnabled` i jest porównywany z webem.
   - Przeklasyfikowanie (`expected-repin-ui3b-diffs.json`): usunięto 21 wpisów RUST_START_STEP (start-domyslne/wl-start/2x-start/lewo-start/prefs-wl/prefs-zle/wstecz-dalej, DOM #0–#2). Dodano 17 wpisów:
     - NOT_IMPLEMENTED_DISABLED, DOM #0 (3 wpisy: ng-k4-autobuild-wl-start, ng-k4-autobuild-lewo-start, ng-k4-wl-wstecz-dalej): web po kliknięciu w strzałkę „Automatyzacja budowy” ma `autoBuildEnabled:true`, port `autoBuildEnabled:false`. Port blokuje ten wiersz (`newGameFlow.ts` l.1856 `auto_build_enabled: 'ng-unsupported-auto-build'`, kategoria NOT_IMPLEMENTED_DISABLED w bazie), więc kliknięcie nie zmienia wartości startu. Pozostałe cztery scenariusze startowe (domyslne, 2x-start, prefs-wl, prefs-zle) dają zgodny log startu (wpis #0 zniknął z bazy, bo nie ma różnicy).
     - RUST_START_STEP, DOM #1 i #2 (14 wpisów, 7 scenariuszy): po onStart stub harnessu nie przełącza kroku, więc port zostaje na „Podsumowanie nowej gry”, a web pokazuje „Generowanie świata…”. Różnica dotyczy ekranu po starcie, nie parametrów (opis kategorii zaktualizowany).
   - Ograniczenie dowodu: zapis różnic w harnessie obcina web/port do 240 znaków, więc że jedyną różnicą w #0 jest `autoBuildEnabled` wynika z obciętego zapisu i z opisu kategorii, a nie z porównania pełnej treści. Hash (SHA-256 pełnej treści) różni się tylko tam, gdzie zmiana jest widoczna w tej części.
   - Mutacje N1 i N4 (poz. 54, `mutate-repin-ui3b.mjs` indeksy 15 i 18, `--kinds ng`, pliki `src/ui/newGameFlow.ts` l.2360):
     - PRZED (kod HEAD 551960f, baza HEAD): N1 PRZEŻYŁA (EXIT=0, vs baseline new=0 removed=0); N4 PRZEŻYŁA (EXIT=0, new=0 removed=0). Wynik: `mutate-repin-ui3b: zakres=[15,19) z 27 mutacji=4 wykrytych=2 przeżyło=2`. Log poza repo: `/tmp/claude-0/s/978716030049/scratchpad/repin-ci-r2/mut-N-before.log`.
     - PO (kod rundy 2): N1 WYKRYTA (EXIT=1, new=10: NIEOCZEKIWANA ng-k4-start-domyslne DOM #0 i inne #0 startu); N4 WYKRYTA (EXIT=1, new=10); N2 WYKRYTA (new=33); N3 WYKRYTA (new=24). Wynik: `zakres=[15,19) z 27 mutacji=4 wykrytych=4 przeżyło=0`. Log: `repin-ci-r2/mut-N.log`. Każda mutacja przywrócona bajtowo (harness sprawdza).
     - Uwaga: mutanty uruchomiono przed ostatnią zmianą wyłącznie komentarzy w `run-repin-ui3b.mjs` (zmiana nie wpływa na semantykę).

2. PRZYJMUJĘ — nit o przyczynie czerwieni ui2c. Poprawka: w `.github/workflows/frontend-v2.yml` l.266–268 zapisano cytat zamiast twierdzenia: „the cause is NOT established, see the header of run-repin-ui2c.mjs”, a pomiar na 9b019a7d8 podano jako „measured, EXIT 0”. Nagłówek `run-repin-ui2c.mjs` l.17–21 mówi: „The cause of the change 15 -> 0 is NOT established … do not treat 15 as current”, a 557 różnic na 86d510c66 jest opisane jako pomiar, nie jako wyjaśnione. Zmiana pinu w CI jest uzasadniona pomiarem: `repin-ci-r2/full-ui3b.log` i `s3-ng.log` (0 różnic na 9b019a7d8 po zmianach); wcześniejszy pomiar operatora w `repin-ci-pre/` (`post-run-repin-ui2c-r1.log`, `r2.log`). W raporcie r1 słowo „ustalona” było nadmierne.

3. PRZYJMUJĘ — nit o progach czasu. Poprawka: komentarz YAML l.270–272 nad krokiem „Harnesy repin” mówi, że 12 min (step) i 25 min (job) są oparte na pomiarze na 4-rdzeniowej maszynie deweloperskiej pod obciążeniem (suma REAL ≈ 5,2 min) i NIE są zweryfikowane na ubuntu-latest (2 vCPU); do korekty według czasu z logu pierwszego przebiegu CI. Dodatkowo: ta zmiana komentarza nie zmienia wartości progów.

## Pomiary i bramki (runda 2)

- ng, baseline po zmianach (`--kinds ng`, `repin-ci-r2/s3-ng.log`): EXIT 0, `BAZA-ODSTEPSTW: zaobserwowano=32 dopasowano=32 nieoczekiwanych=0 nieaktualnych=0`.
- Pełny ui3b (wszystkie rodzaje, `repin-ci-r2/full-ui3b.log`): EXIT 0, `BAZA-ODSTEPSTW: zaobserwowano=35 dopasowano=35 nieoczekiwanych=0 nieaktualnych=0` (przed rundą 2: 39, różnica 39−21+17=35 zgadza się z przeklasyfikowaniem).
- Mutacje N1–N4: patrz pkt 1. Przed: 2/4 przeżyło; po: 4/4 wykryte.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (root): 683/683 PASS.
- `node --test tools/dom-harness/*.test.mjs` (src-tauri/frontend-v2): 53/53 PASS; w tym `baseline-compare.test.mjs` 8/8 PASS.
- `node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs`: 26/26 PASS; `tools/check-dom-harness-ci.mjs`: `ok; harness files reached from CI: 12`.
- `actionlint .github/workflows/*.yml`: EXIT 0. `git diff --check`: EXIT 0.
- Nie uruchomiono ponownie probe odczytów ścieżek (`check-frontend-ci-paths.probe.mjs --dynamic`) ani `check-web-pins-ci` z logiem: runda 2 nie dodaje żadnego nowego odczytu pliku ani pinu git (zmiana to klik w DOM na już czytanych modułach). Dynamiczna bramka ścieżek z rundy 1 (0 odczytów spoza paths) pozostaje ważna dla tych samych modułów; nie jest to dowód dla CI po zmianie. Brak blokady, ale wymaga potwierdzenia w CI.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9` → 0 hit(s), 139 linii in-scope, 3 dopuszczenia `i18n-allow` (trzy linie fixture z polskimi etykietami UI, jak w pozostałych wierszach scenariuszy; selektor przycisku po polskiej etykiecie). Wynik po ostatnim commicie.

## Zakres poza tą rundą (świadomie)

- `harness:newgame` (`run-newgame.mjs`, `expected-newgame-diffs.json`): nie zmieniano. Ten harness ma własny driver startu (`s4`, `.nb.next`, `data-seat-ready`) i własną bazę (topic R-CLAUDE-HARNESS-NEWGAME-B-20261220). Mutacje N1 i N4 z poz. 54 należą do `mutate-repin-ui3b.mjs` (rodzaj ng), nie do harnessu newgame, więc kryterium Z4 jest spełnione dla ui3b. Wpisy RUST_START_STEP w bazie newgame pozostają i są opisane jako osobny temat.
- Brak uruchomienia na GitHub Actions (wymaga pushu, zakazanego w temacie). Próg 12 min nieweryfikowany (pkt 3).

## Po commicie

- Ostatnie uruchomienie ng po komentarzach: `BAZA-ODSTEPSTW: zaobserwowano=32 dopasowano=32 nieoczekiwanych=0 nieaktualnych=0`, EXIT 0.
- Worktree tematu nie usunięto. Katalog `.target` (Cargo) nie został utworzony (Cargo niepotrzebne w tym temacie).

BLOKADY: brak blokad technicznych. Nie zweryfikowano na GitHub Actions (wymaga pushu). Próg czasu kroku nieweryfikowany w CI. Dynamiczna bramka ścieżek nie była ponownie uruchomiona po zmianie drivera.
RUNDY: 2/5 (obrona r1 = ta runda; numer zgodny z kontraktem: 12-obrona-r1)
NASTĘPNY KROK: Evaluator r2 — sprawdzić pkt 1 (przed/po N1 i N4, przeklasyfikowanie 17/21), pkt 2–3 (cytaty komentarzy), zakres newgame; potem Final Control. Bez integracji przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
