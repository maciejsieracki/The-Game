# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: e8a3b6a290
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty, gałąź claude-wip/d5-teksty

## GOAL
Poz. 141: komunikaty/błędy silnika -> klucze Fluent (Q76). Poz. 43 (I18N-TEKSTY-SILNIK) była już robiona: najpierw ustalić, co zrobiono, i zmierzyć, co zostało (lista plik:linia). Zmieniać tylko to, co trafia do gracza.

## KRYTERIA
K1: lista pozostałych tekstów silnika widocznych dla gracza (plik:linia) i które przeniesiono. K2: tekst PL bez zmian znak w znak, EN dodany. K3: testy silnika dotknięte zmianą, frontend node tests, check, clippy/fmt 1.100.1, git diff --check, check-new-code-en. Gdy nic nie zostało: sam raport. Zmiany w src silnika tylko gdy konieczne i małe; inaczej raport.

## ALLOWLISTA
rust-port/engine/{src,tests}/**, rust-port/i18n/**, locales/**, src-tauri/frontend-v2/{src,tools}/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
