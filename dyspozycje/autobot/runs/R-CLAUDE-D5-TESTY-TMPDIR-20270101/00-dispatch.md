# 00-dispatch — R-CLAUDE-D5-TESTY-TMPDIR-20270101

TEMAT: R-CLAUDE-D5-TESTY-TMPDIR-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: d39dbc684a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-tmpd, gałąź claude-wip/d5-tmpd

## GOAL
Poz. 238: testy tools zostawiają w TMPDIR katalogi rust-testy-po-lint-* i fixtures-repro-ref-cache (uwaga z poz. 228). Po przebiegu testów TMPDIR ma zostać czysty.

## KRYTERIA
K1: pomiar PRZED: uruchomienie wszystkich tools/*.test.mjs i tools/i18n/*.test.mjs z pustym prywatnym TMPDIR i lista pozostałości z przyczyną (plik:linia).
K2: po poprawce prywatny TMPDIR pusty (także gdy test nie przejdzie — sprzątanie w after/finally); pozostałości, których nie da się usunąć, opisane z powodem.
K3: testy zielone, liczba testów nie maleje, asercje nieosłabione; git diff --check czysty; bramka języka 0.
Uwaga: fixtures-repro.mjs zmienia też otwarta gałąź rust-port-wip/claude-d5-fcfx-fc (usunięcie cache pinów); jeśli trzeba ruszać te pliki, bazuj zmianę tak, by scalała się z fcfx bez konfliktu (sprawdź git merge-tree i zapisz wynik).

## ALLOWLISTA
tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
