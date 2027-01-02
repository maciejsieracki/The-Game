# 00-dispatch — R-CLAUDE-D5-REJESTR-STATUSY-20270101

TEMAT: R-CLAUDE-D5-REJESTR-STATUSY-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 38f59befa5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rjst, gałąź claude-wip/d5-rjst

## GOAL
Poz. 234: sprawdzić statusy pozycji sekcji D5 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md względem stanu faktycznego (gałęzie rust-port-wip/claude-d5-*-fc i to, co jest już w wip). Tylko raport z listą rozjazdów i proponowanym brzmieniem statusów; rejestru nie zmieniać (robi to sesja D5).

## KRYTERIA
K1: każda pozycja D5 w tabeli: status w rejestrze, dowód (SHA gałęzi -fc, czy scalona do wip: git merge-base --is-ancestor lub treść), wniosek; bez dowodu oznaczyć jako niesprawdzone.
K2: lista pozycji niepodjętych i zablokowanych (z powodem), sprawdzona z treścią pozycji.
K3: zmiany tylko w katalogu runu; git diff --check czysty.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
