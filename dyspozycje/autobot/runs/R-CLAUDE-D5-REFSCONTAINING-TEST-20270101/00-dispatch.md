# 00-dispatch — R-CLAUDE-D5-REFSCONTAINING-TEST-20270101

TEMAT: R-CLAUDE-D5-REFSCONTAINING-TEST-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 1e1ab75e1e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rfct, gałąź claude-wip/d5-rfct

## GOAL
Poz. 239: test regresyjny dla funkcji refsContaining w strażniku języka (uwaga Final Control poz. 227).

## KRYTERIA
K1: test buduje tymczasowe repo git i sprawdza refsContaining dla commitu obecnego w gałęzi, w tagu/refie zdalnym i w żadnym refie; katalogi tymczasowe sprzątane.
K2: test czerwienieje po mutacji funkcji (pokazać co najmniej jedną mutację).
K3: wszystkie tools/*.test.mjs i tools/i18n/*.test.mjs zielone; test uruchamiany przez istniejącą bramkę/CI (pokazać którą); git diff --check czysty; bramka języka 0.

## ALLOWLISTA
tools/i18n/*.test.mjs (ewentualnie wyłącznie export funkcji w module strażnika, bez zmiany zachowania), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
