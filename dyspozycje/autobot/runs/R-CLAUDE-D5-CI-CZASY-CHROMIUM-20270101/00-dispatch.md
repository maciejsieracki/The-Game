# 00-dispatch — R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101

TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-02
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: f94577c20f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-czch, gałąź claude-wip/d5-czch

## GOAL
Poz. 232: zmierzyć czas kroków Chromium w workflow frontend-v2 po wejściu poz. 126/127 i zaproponować podział bez utraty testów. Tylko raport (bez zmiany workflow).

## KRYTERIA
K1: lista przebiegów (id, SHA, data, wynik) i czasy kroków pobrane gh api REST, tylko odczyt; bez rerunów; anulowane/czerwone oznaczone.
K2: tabela mediana/maksimum na krok Chromium; propozycja podziału z wyliczonym czasem ściany i kosztem minut; lista kroków w propozycji równa liście dziś (żaden test nie ginie), sprawdzona poleceniem.
K3: zmiany tylko w katalogu runu; git diff --check czysty.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK D5 (rozstrzygnięcie techniczne po rundzie 2)
Czas CPU (user) jest niemierzalny z danych CI; rezygnacja z tego wymogu w tym temacie (wariant b). Wystarczy czas ściany i jawna adnotacja.
