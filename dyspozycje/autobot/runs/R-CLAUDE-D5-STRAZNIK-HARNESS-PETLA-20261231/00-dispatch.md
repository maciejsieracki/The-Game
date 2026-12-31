# 00-dispatch — R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231

TEMAT: R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: e1fd0a42ab
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-petla, gałąź claude-wip/d5-petla

## GOAL
Poz. 128: harnessy ui2c/3b/3c/3d biegną pętlą w frontend-v2.yml, a są na liście wyjątków; check-dom-harness-ci.mjs nie widzi wywołania z pętli. Naprawić strażnika, usunąć zbędne wyjątki. Jeśli strażnika nie ma na bazie (zależy od poz. 124-126), zgłosić i opisać, na której gałęzi jest.

## KRYTERIA
K1: strażnik rozpoznaje wywołanie w pętli, test z mutacją. K2: wyjątki tylko dla faktycznie poza CI. K3: tools/*.test.mjs, actionlint, git diff --check, check-new-code-en.

## ALLOWLISTA
tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
