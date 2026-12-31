# 00-dispatch — R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231

TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6d91bd9568
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cb-ci, gałąź claude-wip/d5-cb-ci

## GOAL
PILNE: "Tools tests" nadal czerwone na ad37b028e5 (run 52981838051, Ubuntu 26.04): 84 ok, 1 FAIL "prawdziwy cargo build: proces build-script-build wystartowal" (tools/clean-test-binaries.test.sh ok. l. 399-404; pgrep -f "$ROOT/debug/build/.*/build-script-build", czeka 30 s). Pozostałe asercje T10d zielone.

## ROZPOZNANIE (do potwierdzenia, nie zakładać)
Możliwe: układ katalogów build nowszego cargo na runnerze (inna ścieżka procesu), albo kompilacja build.rs >30 s. Potwierdzić odtworzeniem (np. cargo z innym build-dir, CARGO_BUILD_BUILD_DIR, inne toolchainy) i logiem. Poprawka ma nadal sprawdzać, że proces build.rs żyje, i że stop_cargo go sprząta (CARGO_PATS). Przy porażce test ma wypisać diagnostykę (ps drzewa cargo), żeby następny log CI rozstrzygał.

## KRYTERIA
K1: test jako root 85/0/0, mutacje 15/15. K2: asercja nieosłabiona (czerwieni, gdy build.rs nie startuje). K3: shellcheck 0.9 i >=0.11, tools tests, git diff --check.

## ALLOWLISTA
tools/clean-test-binaries.test.sh, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
