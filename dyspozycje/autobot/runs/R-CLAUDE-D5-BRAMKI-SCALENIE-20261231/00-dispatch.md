# 00-dispatch — R-CLAUDE-D5-BRAMKI-SCALENIE-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-SCALENIE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 02f7587644
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bsc, gałąź claude-wip/d5-bsc

## GOAL
Gałęzie rust-port-wip/claude-d5-ren3-fc (baza tej; zawiera hkbm) i claude-d5-kbp-fc@26d5e6ef31 (zawiera bskr) konfliktują w tools/bramki-przed-push.map.json. Scalić kbp tutaj oraz claude-d5-okol-fc@56d8fba45c, aby orkiestrator scalał jedną gałąź.

## KRYTERIA
K1: `git merge --no-ff` origin/rust-port-wip/claude-d5-kbp-fc, potem origin/rust-port-wip/claude-d5-okol-fc; obie strony zachowane (bramka repin-render3, strażnik harness, --wszystkie).
K2: nowy strażnik „K2 harness” przechodzi na scalonym workflow (każdy krok dom-harness w łańcuchu albo z wyjątkiem); tools/**/*.test.mjs, frontend-v2 testy (po npm ci), actionlint, check-dom-harness-ci, K-series z CI zielone.
K3: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów.

## ALLOWLISTA
tools/**, .github/**, src-tauri/frontend-v2/tools/**, pliki z merge, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
