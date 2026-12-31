# 00-dispatch — R-CLAUDE-D5-SEJW-STAN-MAPY-20261231

TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6d91bd9568
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sejw, gałąź claude-wip/d5-sejw

## GOAL
Poz. 155: sejw round-trip całego stanu mapy po turach (złoża, era złóż, wioski, obozy, barbarzyńcy, auto-eksploracja); stary sejw bez tych pól nadal się wczytuje. Najpierw sprawdzić istniejące testy (rozszerzyć zamiast dublować).

## KRYTERIA
K1: test: zapis -> odczyt po N turach daje identyczny stan każdej z wymienionych części (osobne asercje, niepuste dane). K2: stary sejw bez pól wczytuje się z domyślnymi. K3: mutacja (pole pominięte w zapisie) czerwieni. K4: clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en. Błąd silnika -> zgłosić, nie zmieniać zachowania bez zgłoszenia.

## ALLOWLISTA
rust-port/engine/tests/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5: decyzja orkiestratora (2026-12-31), runda 2
Wariant B. Testy zostają jak są; #[ignore] z powodem i wskazaniem naprawy (zlecona działowi D6). Obozy barbarzyńców: luka opisana w komentarzu testu i w raporcie, naprawa też D6. Bez zmian w src/. K1 dla auto-eksploracji i obozów wyłączone z tego tematu. Uruchomić też suite_guard i check-new-code-en.
