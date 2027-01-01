# 00-dispatch — R-CLAUDE-D5-CI-CZASY-PO-PODZIALE-20270101

TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PODZIALE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 505b8c6fd01dcab5e81a40b5e778269ab1589c80
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cpp, gałąź claude-wip/d5-cpp

GOAL: Poz. 219: po wejściu poz. 214 na wip (partia 22, wip b818d9cfa5): czasy jobów bridge-contract i bridge-probe oraz trafienia cache, porównanie z 993 s (job) / 905 s (krok testu) z przebiegu 53128574614.
KRYTERIA:
K1. Dane z gh api (tylko odczyt, bez rerunów i anulowań): wszystkie zakończone przebiegi workflow bridge contract na wip od b818d9cfa5; czasy obu jobów i kroków, z logów trafienie/brak i rozmiar cache. Jeśli przebieg jeszcze trwa, poczekać najwyżej 20 minut, potem zaraportować stan.
K2. Porównanie przed/po uczciwie: pierwszy przebieg bez cache osobno od kolejnych; czas do zielonego całego workflow (max z jobów). Czerwień = przyczyna plik:linia. Tylko raport.
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
