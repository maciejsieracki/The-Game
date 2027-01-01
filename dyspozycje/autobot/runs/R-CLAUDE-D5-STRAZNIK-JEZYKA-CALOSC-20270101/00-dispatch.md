# 00-dispatch — R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101

TEMAT: R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 505ab8542a820b8c1406a947f7ec3d50a3e32f44
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sjca, gałąź claude-wip/d5-sjca

GOAL: Poz. 210: nieblokujący tryb raportu strażnika języka (tools/i18n/check-new-code-en.mjs) dla całego drzewa: lista pozostałych polskich linii wg działu; porównać z długiem ok. 44 linii (orkiestrator, baza partii 18: tools/dom-harness*, run-k08c, p6_k5loop_wiring_a_pin i inne).
KRYTERIA:
K1. Tryb raportu obejmuje całe śledzone drzewo w zakresie strażnika, kończy się kodem 0 także przy trafieniach; dotychczasowe tryby i progi bez zmian. Te same reguły wykrywania i dopuszczenia co tryb blokujący.
K2. Raport: liczba linii i lista plik:linia pogrupowana wg działu (zasada przypisania opisana i jawnie oznaczona, gdy niepewna); porównanie z ok. 44 i wyjaśnienie różnicy. Test automatyczny z kontrolą negatywną.
K3. node --test tools/*.test.mjs tools/i18n/*.test.mjs zielone; git diff --check czysto; bramka języka 0 trafień we własnych liniach.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
