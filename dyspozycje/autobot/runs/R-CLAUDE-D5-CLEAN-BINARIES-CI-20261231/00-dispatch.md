# 00-dispatch — R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231

TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 99b3709d27
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-clean-ci, gałąź claude-wip/d5-clean-ci

## GOAL
PILNE: CI "Tools tests" czerwone na 99b3709d2 (run 52967370443): krok "Test clean-test-binaries.sh (as root)" 65 ok, 17 FAIL na runnerze ubuntu26 (Ubuntu 26.04). Naprawić bez wyłączania i osłabiania testów.

## ROZPOZNANIE (do potwierdzenia)
1) tools/clean-test-binaries.test.sh kopiuje /bin/sleep jako "held-..." ; na Ubuntu 26.04 coreutils to uutils (multicall, nazwa programu z argv[0]), kopia kończy się od razu -> "kill: No such process". Poprawka: proces trzymający z binarki, która działa pod dowolną nazwą (np. kopia bash czekająca na wbudowanym read), nie zależnie od coreutils.
2) Log: "sudo: preserving the entire environment is not supported, '-E' is ignored" (sudo-rs) -> HOME/RUSTUP_HOME/CARGO_HOME giną i prawdziwy cargo build nie startuje. Poprawka w .github/workflows/tools-testy.yml: przekazać je jawnie przez sudo env.

## KRYTERIA
K1: przyczyny potwierdzone odtworzeniem (multicall: np. symulacja binarki zależnej od argv[0]; sudo: env -i). K2: test jako root 0 FAIL, 0 SKIP; --mutations wszystkie zabite. K3: tools/*.test.mjs zielone, actionlint, shellcheck, git diff --check. K4: opisać, czego bez runnera 26.04 nie zmierzono.

## ALLOWLISTA
tools/clean-test-binaries.test.sh, .github/workflows/tools-testy.yml, tools/*.test.mjs tylko jeśli sprawdzają treść tego kroku, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
