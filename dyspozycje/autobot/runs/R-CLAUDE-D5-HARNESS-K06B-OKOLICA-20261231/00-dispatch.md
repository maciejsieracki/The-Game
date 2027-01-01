# 00-dispatch — R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231

TEMAT: R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 5a6e10c489
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-okol, gałąź claude-wip/d5-okol

## GOAL
Poz. 190: karta okolicy (buildOkolicaDetailCard) w run-k06b-units rzuca TypeError "trim" po obu stronach (pin i port), więc harness porównuje ją tylko częściowo. Harness ma porównywać kartę w całości.

## KRYTERIA
K1: przyczyna z plik:linia (atrapa czy kod); po poprawce brak TypeError, pełny HTML karty porównany; różnice z pinem tylko przez rejestr odstępstw (k-odstepstwa.mjs), inaczej port 1:1 (jeśli poza allowlistą, zgłoś).
K2: mutacja tekstu w dalszej części karty czerwieni (wcześniej przeżywała: pokaż PRZED i PO).
K3: tools/*.test.mjs, npm run check, check-dom-harness-ci zielone; wszystkie K-series z CI EXIT 0.

## ALLOWLISTA
src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
