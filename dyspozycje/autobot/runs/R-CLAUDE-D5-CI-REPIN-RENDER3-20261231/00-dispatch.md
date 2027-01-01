# 00-dispatch — R-CLAUDE-D5-CI-REPIN-RENDER3-20261231

TEMAT: R-CLAUDE-D5-CI-REPIN-RENDER3-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 41ff601ac5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ren3, gałąź claude-wip/d5-ren3

## GOAL
Od D1 przez orkiestratora: wpiąć verify:repin-render3 (+ :mutate) w job frontend-v2 z pobraniem refów webu (d1-render3-scope jest już na wip).

## KRYTERIA
K1: oba polecenia w .github/workflows/frontend-v2.yml (run-logged.sh), z pobraniem potrzebnych obiektów git; w czystym płytkim klonie kroki przechodzą (udowodnij), a bez pobrania czerwienią się, nie pomijają.
K2: bramka lokalna w tools/bramki-przed-push.map.json albo udokumentowana różnica; strażniki (web pins, reads, logi, wyzwalacze) zielone.
K3: actionlint, tools/**/*.test.mjs, frontend-v2 tools zielone; mutacja czerwieni; merge-tree z wip bez konfliktów (albo nazwane).

## ALLOWLISTA
.github/workflows/frontend-v2.yml, .github/scripts/**, tools/**, src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/package.json (tylko scripts), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
