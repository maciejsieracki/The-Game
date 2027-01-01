# 00-dispatch — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 0f451c4675
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logi, gałąź claude-wip/d5-logi

## GOAL
Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba).

## KRYTERIA
K1: lista jobów z testami (cargo test, node --test, harnessy). K2: ich wyjście zapisywane do pliku (tee, z pipefail, kod wyjścia zachowany) i upload-artifact tylko przy failure(); akcja przypięta jak inne (SHA, jeśli wip już przypina). K3: test/strażnik dla reguły, actionlint, tools/*.test.mjs, git diff --check; rust-testy-po-lint zielony. Bez zmian, co i jak jest testowane.

## ALLOWLISTA
.github/workflows/**, .github/scripts/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
