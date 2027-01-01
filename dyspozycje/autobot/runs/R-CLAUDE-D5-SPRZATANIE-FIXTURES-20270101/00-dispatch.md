# 00-dispatch — R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101

TEMAT: R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 87ef82c76c04a00af23546a7cfb91bdc745c2fc4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sfix, gałąź claude-wip/d5-sfix

GOAL: Poz. 228: podłączyć fixtures-generatory/repro i check-new-code-en do trackera sprzątania (tools/sprzatanie-biegu.mjs, poz. 199).
KRYTERIA:
K1. Sprawdzić, co już jest podłączone na tej bazie (check-new-code-en był podłączony w poz. 199/bp21); wskazać, które katalogi tymczasowe nadal zostają po przerwaniu (pomiar).
K2. Brakujące podłączyć tak, by usuwane były tylko ścieżki utworzone w biegu; współdzielonych cache (fixtures-repro-ref-cache, pin cache) nie usuwać. Test z kontrolą negatywną dla każdego podłączenia (cofnięcie czerwieni).
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; git diff --check czysto; bramka języka 0 trafień. Nie usuwać cudzych katalogów w /tmp.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
