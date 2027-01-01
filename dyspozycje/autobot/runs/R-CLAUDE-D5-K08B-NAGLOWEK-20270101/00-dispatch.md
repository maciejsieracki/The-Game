# 00-dispatch — R-CLAUDE-D5-K08B-NAGLOWEK-20270101

TEMAT: R-CLAUDE-D5-K08B-NAGLOWEK-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 1e1ab75e1e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8hd, gałąź claude-wip/d5-k8hd

## GOAL
Poz. 244: nagłówek skryptu verify-k08b-copies wymienia tylko partie rail|title, a skrypt ma 4 partie (uwaga z poz. 212). Opis w nagłówku i w README narzędzi ma zgadzać się z kodem.

## KRYTERIA
K1: nagłówek wymienia wszystkie partie dokładnie tak, jak przyjmuje je kod (pokazać plik:linia). Inne miejsca opisujące te partie (README, workflow) sprawdzone.
K2: bez zmiany zachowania (diff tylko komentarze/dokumentacja); verify uruchomiony przed i po z tym samym wynikiem.
K3: tools/*.test.mjs i tools/i18n/*.test.mjs zielone; git diff --check czysty; bramka języka 0.

## ALLOWLISTA
plik skryptu verify-k08b-copies (tylko komentarze), tools/README.md, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK D5 (rozstrzygnięcie techniczne po rundzie 1)
Allowlista rozszerzona: komunikat usage w verify-k08b-copies.mjs (tekst stderr, kod wyjścia bez zmian; to dozwolony wyjątek od K2) oraz komentarz nagłówka w tools/dom-harness/gen-k08b-port.mjs (linie 9-10, tylko komentarz; jeśli w tym pliku jest też komunikat usage z tą samą listą, popraw go tak samo). Bez innych zmian. README z partiami nie istnieje, więc nic tam nie dodawać.
