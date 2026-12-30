STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (rejestr D5 poz. 74), runda 2, obrona
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekracza próg, zanim job zbliża się do limitu. Ta runda: odpowiedź na zarzuty 1-6 Evaluatora r2 (15-evaluator-r2.md) i poprawki tam, gdzie zarzut jest trafny i mieści się w allowliście.
ZMIANY/COMMIT: jeden commit na gałęzi claude-wip/d5-gpu3d-wolne, po bazie d107102dff8a66c81253cf7300dea838544f059a. Pełny SHA jest w polu commit wyniku (plik raportu jest częścią tego commita, więc nie zapisuje własnego SHA). Pliki w commicie: .github/workflows/tauri-gpu3d.yml (komentarz kroku testów 170-173, komunikat podsumowania 233); tools/gpu3d-czasy.mjs (nagłówek 7-11, tylko komentarz); dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225/16-obrona-r2.md. Nie dodano 15-evaluator-r2.md (plik untracked, nie jest częścią tej obrony). Nie zmieniano: frontend-v2.yml, rust-engine.yml, rust-renderer.yml, src-tauri/, rust-port/, gra/, Cargo.toml.
TESTY (po poprawkach, w worktree d107102dff + zmiany obrony):
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- node --test tools/gpu3d-czasy.test.mjs: 22/22 pass.
- node --test tools/rust-testy-po-lint.test.mjs: 29/29 pass.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 387 pass, 0 fail, 0 skipped.
- node tools/rust-testy-po-lint.mjs: violations=0, jobs=28, rc 0.
- node tools/i18n/check-new-code-en.mjs --base 9acda14d3: 0 trafień, 947 linii w 9 plikach, rc 0.
- git diff --check: rc 0.
- Zachowanie zmierz po EPIPE (zarzut 4): node tools/gpu3d-czasy.mjs zmierz < próbka 300000 linii | head -1 -> rc=1 z "Error: write EPIPE". Kod zachowania nie zmieniony; zmieniony jest tylko opis.
- Cargo nie był uruchamiany (zmiany nie dotykają src-tauri ani rust-port); CARGO_TARGET_DIR nie powstał. Nie uruchamiano natywnej aplikacji Tauri ani rerunów CI.
- Symulacja kroku "Check the reads of the node steps against paths" (zarzut 1), skrypt tools/check-frontend-ci-paths.mjs żyje w src-tauri/frontend-v2/tools/, nie w tools/ root:
  A) checkout ok, cwd = katalog główny repo (proponowane working-directory: .): "Cannot find module .../tools/check-frontend-ci-paths.mjs", MODULE_NOT_FOUND, rc 1.
  B) checkout padł, cwd bez src-tauri (domyślny cwd joba): MODULE_NOT_FOUND, rc 1.
  C) katalog główny repo, ścieżka src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs, pusty log: skrypt działa, wynik "no reads outside frontend-v2 recorded ... rc=1" (zgodny z D).
  D) obecna konfiguracja, cwd = src-tauri/frontend-v2: ten sam wynik co C. Skrypt wyznacza katalog repo ze swojej lokalizacji (import.meta.url), więc nie zależy od cwd, jeśli ścieżka do pliku jest poprawna.

ODPOWIEDZI NA ZARZUTY (numer odpowiedzi = numer zarzutu):

1. DO DECYZJI CZŁOWIEKA — fakt zarzutu jest prawdziwy, ale proponowana poprawka jest błędna, więc jej nie zastosowano.
   - Fakt: .github/workflows/frontend-v2.yml:262-266 (krok "Check the reads of the node steps against paths", if: always(), run: node tools/check-frontend-ci-paths.mjs --dynamic ...) nie ma working-directory, więc dziedziczy src-tauri/frontend-v2 z joba (linia 89). Przy nieudanym checkoutcie (linia 93) ten katalog nie istnieje (symulacja B i błąd runnera z dispatchu).
   - Krok jest sprzed tego tematu: `git diff --stat 9acda14d3 HEAD -- .github/workflows/frontend-v2.yml` jest puste, czyli plik i krok są identyczne jak w bazie. Plik jest poza allowlistą rundy 2 (dispatch: tauri-gpu3d.yml, tools/, bramki map i test, katalog runu).
   - ODRZUCAM proponowane `working-directory: .` (wzór frontend-v2.yml:254): dla kroku z obecnym poleceniem `node tools/check-frontend-ci-paths.mjs` jest to złamanie przy udanym checkoutcie. Dowód: symulacja A (MODULE_NOT_FOUND), a w drzewie repo nie ma tools/check-frontend-ci-paths.mjs (git ls-files: tylko src-tauri/frontend-v2/tools/check-frontend-ci-paths{,.probe,.test}.mjs). Wzór z :254 działa dla tools/check-web-pins-ci.mjs, który leży w root tools/, a nie dla tego skryptu.
   - Poprawka, która zachowuje cel decyzji (krok nie zależy od src-tauri), wymaga decyzji orkiestratora: `working-directory: ${{ github.workspace }}` oraz polecenie `node src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs --dynamic "$CI_PATHS_PROBE_LOG"` (symulacja C). Sam taki zmiana nie usuwa drugiego błędu przy nieudanym checkoutcie (wtedy brakuje samego skryptu, "Cannot find module"); pełne wyciszenie wymagałoby strażnika jak w podsumowaniu (linie 226-236 tauri-gpu3d.yml), czyli zmiany zachowania bramki pokrycia ścieżek — to już decyzja, nie poprawka. Zmiana frontend-v2.yml wymaga też rozszerzenia allowlisty albo osobnego tematu.
   - Rekomendacja: osobny temat (poza D5-74), z poprawką w tym kroku i ewentualnie z guardem, zgodnie z ustaleniem 1 Evaluatora. Ten temat nie jest blokowany przez tę pozycję: jego krok zegara i podsumowanie nie zależą od frontend-v2.yml.

2. PRZYJMUJĘ — zarzut trafny co do faktu, nie naprawiany w tej rundzie (zgodnie z oczekiwaną poprawką: osobny temat).
   - Dowód: w bazie 9acda14d3 i w HEAD ta sama konstrukcja. .github/workflows/rust-engine.yml: name w liniach 103 (Clippy), 107 (Benchmark profile compile), 149 (Clippy (i18n)), 219 (Clippy), 223 (Benchmark profile compile); warunek `if: success() || failure()` w liniach 104, 108, 150, 220, 224, bez steps.rust.outcome. .github/workflows/rust-renderer.yml: name w liniach 337 (Web compare at quality high) i 354 (Missing llvmpipe driver ...); `if: success() || failure()` w liniach 338 i 355. Diff rust-engine.yml względem bazy jest pusty, więc to pre-existing. rust-renderer.yml różni się od bazy tylko przez merge wip (7d6f06116).
   - Brak zmian w kodzie tej rundy. Proponowany osobny temat: dodać warunek steps.<checkout>.outcome albo working-directory: . w tych pięciu krokach rust-engine i dwóch rust-renderer.

3. PRZYJMUJĘ — informacja dla integracji, bez zmian w temacie. Stan sprawdzony na dziś:
   - Względem wip e26650494 (tip z momentu zarzutu): 5 z 6 plików identyczne z HEAD (`git diff e26650494 HEAD -- ...`: tylko dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md, 10 dodanych / 10 usuniętych). Zarzut mówi "identyczne z tipem wip e26650494" dla wszystkich 6, więc ta część jest nieprecyzyjna: ZADANIA-DZIALOW.md różni się także od e26650494 (wip jest nowszy, jak wskazuje ustalenie Evaluatora).
   - Wip ruszył od tego czasu: origin/rust-port-wip/civ3-claude-20261220 = aef7678ded (fetch 2026-12-25 przesunął 8cfaeb70f6..aef7678ded). e26650494 jest jego przodkiem. Względem aktualnego tipa różnią się 2 z 6 plików: .github/workflows/rust-renderer.yml (94 linie) i dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md (24 linie); pozostałe 4 (.github/scripts/web-pins.tsv, .github/workflows/msrv.yml, rust-port/engine/tests/p6_forced_war_g2.rs, tools/web-compare-pin.test.mjs) są identyczne z aef7678ded.
   - Oczekiwana poprawka: brak w temacie. Orkiestrator liczy zakres integracji względem aktualnego wip (aef7678ded), a nie względem bazy 9acda14d3.

4. PRZYJMUJĘ — trafne (nit), naprawione w komentarzach.
   - Reprodukcja: zmierz z wyjściem zamkniętym przez odbiorcę (EPIPE) kończy się rc=1 ze stack trace "Error: write EPIPE" (node tools/gpu3d-czasy.mjs zmierz < próbka 300000 linii | head -1). Zatem stwierdzenie "exit code is always 0" było nieprawdziwe.
   - Poprawka (komentarze, zachowanie bez zmian): tools/gpu3d-czasy.mjs:7-11 (nagłówek trybu zmierz): "Its exit code is 0 unless the reader closes its stdout early (EPIPE: node prints a stack trace and exits 1). Then pipefail fails the step; otherwise the exit code of cargo ... is the one that counts." .github/workflows/tauri-gpu3d.yml:170-173: "exits 0 on its own measurement errors. A closed output pipe (EPIPE, the reader died; checked locally) makes it exit 1; then pipefail fails this step, so it never turns a red result green."
   - Komentarz z linii 214 (krok podsumowania) nie jest błędny: mówi "It never fails the job (continue-on-error)" i dotyczy kroku podsumowania, który ma `continue-on-error: true` (linia 223). Nie zmieniano go.
   - Zmiana nie zamienia czerwonego w zielone: pipefail (linia 174) przenosi niezerowy kod node na krok testów.

5. PRZYJMUJĘ — naprawione. .github/workflows/tauri-gpu3d.yml:233: "Timing summary skipped: node is not on PATH." Test tools/gpu3d-czasy.test.mjs ani żaden inny test nie zawiera starego tekstu (grep "node is not" w tools/: brak trafień po zmianie). Wszystkie testy zielone (sekcja TESTY).

6. PRZYJMUJĘ — pozycja do weryfikacji po pierwszym przebiegu CI, bez zmian w kodzie i bez rerunu przez agentów. Nie da się jej zamknąć lokalnie:
   (a) $GITHUB_WORKSPACE przed checkoutem: niesprawdzalne lokalnie; krok zegara ma working-directory: ${{ github.workspace }} (linie 144-146).
   (b) always() po anulowaniu przez timeout-minutes: niesprawdzalne lokalnie.
   (c) always() po nieudanym checkoutie: niesprawdzalne lokalnie; krok podsumowania ma working-directory: ${{ github.workspace }} (linia 222) i sprawdza brak skryptu i węzła (linie 226-236).
   Wartości w nagłówku workflow (linie 25-80) są oznaczone jako PREDICTED i zostają takie do pierwszego przebiegu.

BLOKADY: brak blokad tematu. Otwarta decyzja poza tematem: zarzut 1 (frontend-v2.yml, poza allowlistą i poza tematem; proponowana poprawka jest błędna). Pozycje 2 i 6 wymagają osobnego tematu lub pierwszego przebiegu CI.
RUNDY: 2/5 (obrona r2).
NASTĘPNY KROK: orkiestrator: decyzja w sprawie zarzutu 1 (osobny temat albo rozszerzenie allowlisty z poprawioną ścieżką), potem Final Control rundy 2. Przy integracji liczyć zakres względem aktualnego wip aef7678ded (ustalenie 3).
DEPLOY/PUSH: NIE WYKONANO
