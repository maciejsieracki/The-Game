# 00-dispatch — R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231

TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 7a578196ce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kgal, gałąź claude-wip/d5-kgal

## GOAL
Poz. 186 (zgoda orkiestratora): push na gałęziach rust-port-wip/claude-* nie uruchamia pełnego CI. CI na rust-port-wip/civ3-claude-20261220 zostaje bez zmian, każdy workflow da się uruchomić ręcznie (workflow_dispatch).

## KRYTERIA
K1: lista wszystkich workflowów z ich wyzwalaczami przed i po (plik:linia). Dla każdego: push na claude-* nie uruchamia; push na civ3-claude-20261220 uruchamia jak przedtem (te same paths); pull_request i schedule bez zmian; inne gałęzie (main, parity-v2, autobot/*) bez zmian zachowania.
K2: workflow_dispatch obecny wszędzie; sprawdź, czy kroki działają przy ręcznym uruchomieniu (github.event.before, zakresy diff w code-language i podobnych, warunki if: github.event_name) — nigdy fałszywa zieleń.
K3: strażnik w tools/ z mutacją: nowy workflow z pushem obejmującym claude-* albo bez workflow_dispatch czerwieni.
K4: actionlint rc=0, wszystkie tools/**/*.test.mjs i src-tauri/frontend-v2/tools/*.test.mjs (po npm ci) zielone; ci-logi-guard rc=0.
Uwaga w raporcie: od kiedy działa (GitHub czyta workflow z wypychanej gałęzi, więc stare gałęzie bez tej zmiany dalej uruchamiają CI).

## ALLOWLISTA
.github/workflows/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
