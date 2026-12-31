# 00-dispatch — R-CLAUDE-D5-PARTIA10-BRAMKA-20261231

TEMAT: R-CLAUDE-D5-PARTIA10-BRAMKA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 2aed55901
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p10, gałąź claude-wip/d5-p10

## GOAL
PILNE (orkiestrator): partia 10 ma czerwony test tools/bramki-przed-push.test.mjs, K2 (nr 50): "frontend-v2.yml: job frontend-v2 runs node tools/dom-harness/run-k01b.mjs --pin-dir $pin_dir in src-tauri/frontend-v2: no local gate of this workflow and no documented difference". Kroki doszły z rust-port-wip/claude-d5-hka-fc@f6f6ab21b. Sprawdź też K02-styles i K05A.

## KRYTERIA
K1: najpierw `git merge --no-ff f6f6ab21b` (merge w worktree; konflikt rozwiązać z zachowaniem obu stron), odtworzyć czerwień i wypisać WSZYSTKIE kroki bez bramki.
K2: każdy krok ma lokalną bramkę (preferowane, gdy da się uruchomić lokalnie) albo udokumentowaną różnicę z powodem, zgodnie z istniejącym mechanizmem; bez osłabiania testu.
K3: wszystkie tools/**/*.test.mjs zielone, testy tools frontend-v2 i check-dom-harness-ci zielone, actionlint rc=0; mutacja (usunięta bramka/wpis) czerwieni test.

## ALLOWLISTA
tools/**, .github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/**, katalogi runów tego tematu i z merge.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
