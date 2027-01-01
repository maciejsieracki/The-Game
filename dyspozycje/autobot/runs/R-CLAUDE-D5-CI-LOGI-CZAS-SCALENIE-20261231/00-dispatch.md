# 00-dispatch — R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231

TEMAT: R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: a325efa147
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logiczas, gałąź claude-wip/d5-logiczas

## GOAL
Gałęzie -fc poz. 164 (baza tej: nowe joby linux-slow i windows-slow w rust-engine.yml) i poz. 167 (origin/rust-port-wip/claude-d5-logi-fc@1072f86eeb: logi testów jako artefakt) konfliktują w .github/workflows/rust-engine.yml. Przygotować gałąź, która zawiera obie i scala się bez konfliktu.

## KRYTERIA
K1: `git merge --no-ff origin/rust-port-wip/claude-d5-logi-fc` (merge w worktree, bez rebase), konflikt rozwiązany: obie zmiany zachowane w całości.
K2: nowe joby linux-slow i windows-slow mają polecenia testów owinięte run-logged.sh, upload przy failure() jako ostatni krok, na windows `shell: bash`; guard tools/ci-logi-guard.mjs rc=0.
K3: actionlint rc=0, wszystkie tools/**/*.test.mjs zielone, rust-testy-po-lint i ci-persist-credentials 0 naruszeń, suite_guard zielony; bramki-przed-push nie traci żadnego polecenia (porównaj liczbę sprawdzeń z sumą obu gałęzi); zbiór poleceń cargo taki sam jak na gałęzi czas.
K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów.

## ALLOWLISTA
.github/**, tools/**, rust-port/engine/tests/suite_guard.rs, katalogi runów obu tematów i tego.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
