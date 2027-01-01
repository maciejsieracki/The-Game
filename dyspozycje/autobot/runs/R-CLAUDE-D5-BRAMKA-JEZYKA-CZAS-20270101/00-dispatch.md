# 00-dispatch — R-CLAUDE-D5-BRAMKA-JEZYKA-CZAS-20270101

TEMAT: R-CLAUDE-D5-BRAMKA-JEZYKA-CZAS-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 922d79d4b3c4afda1018ee65627c04fbfface7a1
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bjcz, gałąź claude-wip/d5-bjcz

GOAL: Poz. 227: skrócić bramkę i18n-kod-en w bramkach przed pushem (po poz. 202: 0,45 s -> ok. 56 s z --unlinted-ref) bez zmiany wyniku.
KRYTERIA:
K1. Zmierzyć przed (real i user, liczba tipów claude-*), wskazać, gdzie idzie czas (plik:linia).
K2. Przyspieszyć bez zmiany semantyki i bez zmiany argumentów względem CI: wynik (kod wyjścia, trafienia, ostrzeżenia, liczby linii) identyczny przed i po na co najmniej 3 zakresach, w tym scalenie claude-* z polską linią (czerwone). Cache tylko jeśli bezpieczny wobec zmiany refów (kontrola negatywna). Jeśli nie da się bezpiecznie — raport z dowodem, bez zmian.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
