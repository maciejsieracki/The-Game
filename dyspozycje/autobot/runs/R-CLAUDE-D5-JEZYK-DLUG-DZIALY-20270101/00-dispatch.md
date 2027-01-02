# 00-dispatch — R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101

TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: b2830a7fef
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-jddz, gałąź claude-wip/d5-jddz

## GOAL
Uzupełnienie poz. 243 (decyzje orkiestratora): (1) partię U09 rozbić na części po ok. 400 trafień; (2) właściciel długu idzie za katalogiem kodu, nie za regułą domyślną bramki: renderer D1, okno D2, DTO/most D3, mapgen D4, rozgrywka D6; D5 zostają tools, CI i i18n. Sprawdzić pod tym kątem trafienia przypisane D5 regułą domyślną (ok. 8348) i podać podział. Tylko raport; zadań innym działom nie dopisywać.
Materiał: gałąź origin/rust-port-wip/claude-d5-jdlp-fc, katalog dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/ (raport i d5-partie.sh).

## KRYTERIA
K1: odtwarzalny skrypt w katalogu runu; suma po działach = suma wyjściowa; każdy przypisany katalog ma uzasadnienie (DZIALY.md albo treść plików, plik:linia); sporne oznaczone jako sporne, nie zgadywane.
K2: U09 rozbite na rozłączne części po maks. ok. 400 trafień (zakresy linii), suma = 851 lub aktualna liczba.
K3: zmiany tylko w katalogu runu; skrypt i komentarze po angielsku; git diff --check czysty; bramka języka 0.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
