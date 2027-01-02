# 00-dispatch — R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101

TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 079d297445
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-czp26, gałąź claude-wip/d5-czp26

## GOAL
Poz. 247: po partii 26 zmierzyć czasy jobów CI z 10 przebiegów na gałęzi rust-port-wip/civ3-claude-20261220 i porównać z poz. 211. Tylko raport.

## KRYTERIA
K1: lista 10 przebiegów (id, SHA, data) i czasy jobów pobrane przez gh api REST (tylko odczyt); jeśli przebiegów po partii 26 jest mniej niż 10, podać ile i nie dopełniać starymi bez oznaczenia.
K2: tabela mediany i maksimum na job, porównanie z liczbami z raportu poz. 211 (plik wskazać), wnioski tylko z danych; przebiegi anulowane/czerwone oznaczone.
K3: brak zmian poza katalogiem runu; git diff --check czysty.
Bez rerunów, dispatchy i pushy.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK D5 (runda 2)
Kolejka CI zeszła: jest już co najmniej 10 zakończonych przebiegów po partii 26. Powtórzyć pomiar K1/K2 i uwzględnić uwagi 1-4 Evaluatora z rundy 1. Czerwone przebiegi nazwać (workflow, job, krok z błędem) bez rerunów.

## DOPISEK D5 (rozstrzygnięcie techniczne po rundzie 3)
Czas CPU (user) jest niemierzalny z danych CI — przyjęte; wystarczy czas ściany i jawna adnotacja. Nie wymagać go. Rejestr działu to dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md na gałęzi wip. Poprawka czerwonych Fixture generators to rust-port-wip/claude-d5-fcfm-fc@c7aacb0c4b (w chwili pisania nie jest na wip) — wystarczy odnotować.
