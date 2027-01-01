# 00-dispatch — R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: f28b2ee05c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-slow, gałąź claude-wip/d5-slow

## GOAL
Poz. 201 (po czerwonym CI partii 16): tools/bramki-przed-push przy zmianach silnika uruchamia też cele wolne (suite_slow, p6_d4_relief_seeds).

## KRYTERIA
K1: pokaż PRZED (zmiana w rust-port/engine/src wybiera bramki bez celów wolnych) i PO.
K2: polecenia zgodne z jobami linux-slow w rust-engine.yml; strażnik czerwienieje, gdy cel wolny z CI nie ma lokalnej bramki (mutacja). Czas bramki podany (ok. 50 min: oznacz jako długą; --bez-dlugich pokazuje POMINIĘTE).
K3: tools/**/*.test.mjs zielone. Pełnych celów wolnych nie musisz uruchamiać (dowód z planu wyboru), chyba że tanio.

## ALLOWLISTA
tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
