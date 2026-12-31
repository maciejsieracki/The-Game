# 00-dispatch — R-CLAUDE-D5-CI-CANCEL-WIP-20261231

TEMAT: R-CLAUDE-D5-CI-CANCEL-WIP-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 5c0d709ef8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-cancel, gałąź claude-wip/d5-ci-cancel

## GOAL
PILNE (orkiestrator): cancel-in-progress: true (np. tools-testy.yml ok. l. 46-48) anuluje przebiegi na rust-port-wip/civ3-claude-20261220 przy każdym pushu. Na tym ref trwający przebieg ma dobiegać do końca (cancel-in-progress warunkowe po github.ref); na innych gałęziach zachowanie bez zmian. Sprawdzić wszystkie workflow.

## KRYTERIA
K1: lista wszystkich workflow z concurrency i ich grup; każdy uruchamiany na wip poprawiony. K2: test node (tools/*.test.mjs) pilnuje reguły i czerwienieje po mutacji. K3: actionlint, wszystkie tools/*.test.mjs, git diff --check. K4: opisać, że GitHub trzyma najwyżej 1 oczekujący przebieg w grupie (pośrednie SHA nadal mogą nie dostać przebiegu).

## ALLOWLISTA
.github/workflows/**, tools/*.test.mjs i ewentualny strażnik w tools/, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
