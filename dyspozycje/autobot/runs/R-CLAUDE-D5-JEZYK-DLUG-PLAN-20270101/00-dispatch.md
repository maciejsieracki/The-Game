# 00-dispatch — R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101

TEMAT: R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ac5363bd7b
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-jdlp, gałąź claude-wip/d5-jdlp

## GOAL
Poz. 243: plan spłaty długu językowego D5. Na podstawie trybu raportowego strażnika języka (tools/i18n/check-new-code-en.mjs --report lub odpowiednik) podzielić trafienia należące do D5 na katalogi i partie do tłumaczenia, z priorytetem. Tylko raport.

## KRYTERIA
K1: polecenie raportu i liczby odtwarzalne; suma partii = suma trafień D5; opisane, jak przypisano trafienie do D5.
K2: tabela partii (katalog, pliki, liczba trafień, rodzaj: komentarz/nazwa testu/tekst), priorytet z uzasadnieniem, partie rozłączne i małe na jeden temat; oznaczone, co jest tekstem zależnym od zachowania (nie tłumaczyć mechanicznie).
K3: brak zmian poza katalogiem runu; git diff --check czysty.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
