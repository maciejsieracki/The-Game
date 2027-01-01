# 00-dispatch — R-CLAUDE-D5-KOD-EN-HARNESSY-20270101

TEMAT: R-CLAUDE-D5-KOD-EN-HARNESSY-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: f2d8a01ccc
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kodh, gałąź claude-wip/d5-kodh

## GOAL
PILNE (orkiestrator): CI "Code language" czerwone na wip 7e0ef22df2 (run 53102623758): 52 trafienia polskiego w nowych liniach w src-tauri/frontend-v2/tools/dom-harness/: run-k08c-owned-purchase-pin.mjs (33), mutate-k08c-literals.mjs (6), run-k06b-units.mjs (6), prove-k08c-owned-39-rownowaznosc.mjs (5), k-odstepstwa.mjs (2). Poprawić.

## KRYTERIA
K1: odtworzyć bramkę lokalnie (tools/i18n/check-new-code-en.mjs w trybie jak CI, zakres obejmujący te linie) i pokazać 52 trafienia PRZED, 0 PO (na tym samym zakresie) oraz 0 na zakresie własnych commitów.
K2: komentarze, komunikaty i nazwy po angielsku; literały, które MUSZĄ być po polsku (dane porównywane z webem), z "i18n-allow: <powód>" wg zasad skryptu, bez hurtowego wyłączania plików.
K3: zachowanie bez zmian: harnessy K-series z CI EXIT 0 z tym samym wynikiem liczbowym przed i po, mutacje k08c/k06b jak przed, tools/**/*.test.mjs i frontend-v2 tools testy zielone.

## ALLOWLISTA
src-tauri/frontend-v2/tools/dom-harness/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
