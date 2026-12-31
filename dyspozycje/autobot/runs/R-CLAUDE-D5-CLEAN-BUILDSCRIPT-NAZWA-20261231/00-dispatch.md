# 00-dispatch — R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231

TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-NAZWA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 14f628afb0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cb2, gałąź claude-wip/d5-cb2

## GOAL
PILNE: Tools tests czerwone (run 53014496653, wip 546483fb5d): "proces build-script-build wystartowal". Diagnostyka z logu CI rozstrzyga: cargo na runnerze (stable) nazywa proces `.../debug/build/livecrate/<hash>/out/build_script_build` (podkreślenia), a test szuka `build-script-build`. Dopasować obie nazwy.

## KRYTERIA
K1: wykrywanie łapie obie nazwy (build-script-build i build_script_build), w tym diagnostyka i stop_cargo; odtworzenie: np. proces o nazwie z podkreśleniami (nowszy toolchain przez rustup, jeśli dostępny, albo test funkcji build_script_alive na atrapie). K2: test jako root 85/0/0, mutacje 15/15, asercja nieosłabiona. K3: usunąć szum "/proc/N/cmdline: No such file" w diagnostyce. shellcheck 0.9 i >=0.11, git diff --check.

## ALLOWLISTA
tools/clean-test-binaries.test.sh, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
