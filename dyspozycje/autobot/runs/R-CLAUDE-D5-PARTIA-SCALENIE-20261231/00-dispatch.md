# 00-dispatch — R-CLAUDE-D5-PARTIA-SCALENIE-20261231

TEMAT: R-CLAUDE-D5-PARTIA-SCALENIE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ffec6a0cd3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-part, gałąź claude-wip/d5-part

## GOAL
Jedna gałąź działu D5 do scalenia przez orkiestratora, bez konfliktów: baza claude-d5-bsc-fc + kolejno `git merge --no-ff` origin/rust-port-wip/claude-d5-k04cd-fc, claude-d5-lnaz-fc, claude-d5-sond-fc, claude-d5-kenz-fc oraz aktualny origin/rust-port-wip/civ3-claude-20261220 na końcu (jeśli któraś gałąź nie zawiera hkbm-fc, wejdzie przez k04cd).

## KRYTERIA
K1: wszystkie zmiany wszystkich stron zachowane (szczególnie tools/bramki-przed-push.map.json: sondy z sond, repin-render3, wyjatkiHarness, kroki k04c/k04d, reguła paths).
K2: tools/**/*.test.mjs, frontend-v2 testy src i tools (po npm ci), actionlint, check-dom-harness-ci, ci-logi-guard, ci-wyzwalacze, K-series A i B (także przez bramkę kb z sondami), verify:repin-render3 (+mutate) zielone.
K3: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów.

## ALLOWLISTA
tools/**, .github/**, src-tauri/frontend-v2/tools/**, pliki z merge, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
