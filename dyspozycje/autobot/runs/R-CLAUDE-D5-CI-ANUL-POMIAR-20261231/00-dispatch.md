# 00-dispatch — R-CLAUDE-D5-CI-ANUL-POMIAR-20261231

TEMAT: R-CLAUDE-D5-CI-ANUL-POMIAR-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: d4782530dc
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-apom, gałąź claude-wip/d5-apom

## GOAL
Poz. 173: D5-163 (grupa concurrency z github.sha na wip) jest na wip od partii 10: czy przebiegi na rust-port-wip/civ3-claude-20261220 nie są już anulowane; liczby z gh api (tylko odczyt).

## KRYTERIA
K1: dla commitów wip przed i po wejściu zmiany: liczba przebiegów per workflow i per conclusion/status, z numerami przebiegów i zapytaniem; dane w katalogu runu (tsv).
K2: każde anulowanie po zmianie wyjaśnione (kto/dlaczego, na tyle, na ile API pozwala) albo nazwane jako niewyjaśnione. Niczego nie anuluj i nie uruchamiaj ponownie.
K3: jeśli zostaje przyczyna w workflowach: opisz propozycję, bez zmian.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
