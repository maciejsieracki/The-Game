# 00-dispatch — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 8a8d6d0ba0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wioski, gałąź claude-wip/d5-wioski

## GOAL
Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).

## KRYTERIA
K1: lista rodzajów nagród z web (plik:linia) i pokrycie każdego testem wektorowym. K2: różnice port vs web opisane z plik:linia; naprawa silnika nie należy do tematu (zgłosić D6). K3: mutacja czerwieni; clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en.

## ALLOWLISTA
rust-port/engine/tests/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5 (po r3)
Ustalenie 3 (K1c) rozstrzygnięte technicznie: kotwice G1-G10 gałęzi web wystarczają. Port nie wykonuje nagród, więc wektory zachowania dla nieistniejącego kodu należą do tematu implementacji (D6). K1 uznaje się za spełnione w tym zakresie.
