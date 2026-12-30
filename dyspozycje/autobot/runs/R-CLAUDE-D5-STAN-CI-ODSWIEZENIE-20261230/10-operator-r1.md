STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.
ZMIANY/COMMIT: allowlista = dyspozycje/autobot/workflow/STAN-CI.md + katalog runu. Zmieniono: nagłówek „Jak czytać liczby” (odczyt 2026-12-30T18:11:22Z, próba 337 przebiegów 2026-12-24T15:07:11Z–2026-12-30T18:11:08Z); (a) tabela stanu z wynikiem narzędzia + nowa podsekcja (a1) z czasami jobów z 3 ostatnich zielonych przebiegów każdego workflow (numery przebiegów); (c) nowa lista 10 czerwonych przebiegów z przyczynami z logów (kody N1–N3) i stanem naprawy, anulowane (60) z hipotezą; stara sekcja (c) zachowana jako „Historia”; (d) koszt: szacunek per push i suma przebiegów z JSON, z porównaniem do odczytu 2026-12-24; (e) nota z aktualnymi medianami. Dodano ten raport. Nie zmieniano gra/, workflow, kodu, WERSJE.md. Commit w worktree tematu (SHA w polu commit wyniku), `git add` tylko dwóch plików.
TESTY:
- PRZED: odczyt z 2026-12-24T05:43:08Z (stara tabela w STAN-CI.md, 337 przebiegów, zielone 170, czerwone 112, anulowane 54).
- PO: `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337` (2026-12-30T18:11:22Z): wall 4 min 50,8 s, user 20,7 s, sys 6,0 s (cztery rdzenie współdzielone z innymi tematami). Próba: 337, zakończone 336, w toku 1; zielone 266, czerwone 10, anulowane 60.
- Ten sam pomiar z `--json` (2026-12-30T18:18:00Z) do kosztu sumarycznego. Czas tego przebiegu nie mierzono.
- Koszt per push (mediana, tekst narzędzia): Linux 167,4 min, Windows 59,2 min, macOS 0, inne 0.
- Koszt sumaryczny (JSON): Linux 10037 min, Windows 3552,5 min; poprzedni odczyt 5669 / 3207 min (inne okno, przylegające, 337 przebiegów każde).
- Y1: 37 zielonych przebiegów, 94 joby, wszystkie success; czasy m:ss z `completed_at − started_at`, numery przebiegów w tabeli (a1). Obejmuje wszystkie workflow z przebiegami zielonymi na gałęzi, poza tauri-windows.yml, który ma jeden przebieg (nr 3, workflow_dispatch).
- Y2: 10 czerwonych przebiegów, wszystkie po poprzednim odczycie; przyczyna z logu joba dla każdego (N1 bridge contract x4: lista handlerów `save_slots::*` niezgodna z EXPECTED_TAURI_HANDLERS; N2 frontend-v2 x5: check-frontend-ci-paths „read outside paths: src-tauri/src/lib.rs”; N3 x1: clippy `manually filling a slice` w gpu_web_compare). Stan naprawy: poprawki fba0026e82, 669cadd722 sprawdzone w historii git (ancestry) i w późniejszych zielonych przebiegach; commit dla N3 nieustalony.
- Y3: koszt policzony jawnie (dwie metody, opisane w (d)).
- Y4: git diff --check zielone; git status: tylko STAN-CI.md (+ raport w runs).
- Testy narzędzia: `node --test tools/ci-raport.test.mjs`: 24 pass, 0 fail (bez sieci).
- Cargo: nie uruchamiano; prywatny CARGO_TARGET_DIR nie powstał, nic do usunięcia. Natywna aplikacja Tauri nie była uruchamiana. npm ci: nie było potrzebne.
BLOKADY:
- Brak dla wykonania. Ograniczenia danych: (1) anulowane 60 przebiegów — przyczyna per przebieg nieustalona; 13/13 plików workflow ma cancel-in-progress, co jest hipotezą; (2) workflow diag-apt.yml, diag-newgame.yml i z1-native-tauri.yml są na gałęzi, ale nie mają wierszy w tabeli (a) w tej próbie — nie zmierzono; (3) Y3 nie ma wartości z tej samej metody dla poprzedniego odczytu (metoda 1), porównanie tylko sumaryczne i przy innym oknie; (4) czasy w (a1) to 3 przebiegi na workflow, a cztery przebiegi (actionlint 52810260805, cargo-locked 52810260843, code-language 52810262987, tools-testy 52810260836) pojawiły się po zamknięciu próby tabeli (a) o 18:11:08Z.
- Rozbieżność w poleceniu: zlecenie mówi „Runda 1/10”, a 00-dispatch.md „RUNDA: 1/5” z limitem 5 rund. Operator przyjął 1/5 wg dispatcha, do decyzji orkiestratora.
RUNDY: 1/5 (zlecenie 1/10; rozbieżność zgłoszona w BLOKADY). Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: nie.
NASTĘPNY KROK: Evaluator (haiku/high) — weryfikacja liczb z numerami przebiegów, zgodności kodów N1–N3 z logami i z historią git, oraz zgodności Y1–Y4. Potem Obrona/Final Control.
DEPLOY/PUSH: NIE WYKONANO
