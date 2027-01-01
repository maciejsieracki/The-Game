# 00-dispatch — R-CLAUDE-D5-CI-AKCJE-SHA-20261231

TEMAT: R-CLAUDE-D5-CI-AKCJE-SHA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 53342442ca
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-akcje, gałąź claude-wip/d5-akcje

## GOAL
Poz. 118: akcje GitHub przypięte ruchomymi tagami (np. tauri-windows.yml, checkout@v5 itd.) przypiąć do pełnego SHA z komentarzem wersji i sprawdzać testem. SHA ustalić przez gh api (tag -> commit, dla tagów adnotowanych rozwinąć).

## KRYTERIA
K1: każde uses: w .github/workflows i akcjach lokalnych ma 40-znakowy SHA; wyjątki (np. dtolnay/rust-toolchain@<wersja>, gdzie ref niesie wersję) opisane i obsłużone jawnie (przy SHA podać input toolchain). K2: test node czerwieni na ruchomym tagu; istniejące strażniki (node24, msrv, persist, inne czytające uses:) zielone. K3: actionlint, wszystkie tools/*.test.mjs, git diff --check. Wersje akcji bez zmian (ten sam commit co tag dziś).

## ALLOWLISTA
.github/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
