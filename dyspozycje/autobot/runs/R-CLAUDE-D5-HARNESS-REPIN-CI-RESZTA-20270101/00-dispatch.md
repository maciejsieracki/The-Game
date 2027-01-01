# 00-dispatch — R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101

TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 95d9b53029ddbd337e25bf2a0302ed7d37582652
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repr, gałąź claude-wip/d5-repr

GOAL: Poz. 127: run-repin-ui2a/2b/2d/2e/2e-cycles/2g/3a/3e są poza CI (src-tauri/frontend-v2/tools). Wpiąć w CI te, które są zielone lub dają się naprawić wg weba.
KRYTERIA:
K1. Dla każdego: obecny stan (komenda, wynik, pin) i powód z pliku wyjątków. Już wpięte = dowód.
K2. Zielone na przypiętym pinie (web-pins.tsv) dodać do kroku CI i lokalnej bramki; usunąć przestarzałe wyjątki. Czerwonych nie dodawać bez naprawy (bez osłabiania asercji, bez src/controller, Rust, gra/) — zostaje wyjątek z dokładnym powodem.
K3. Strażniki i node --test zielone; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Podać czas dodanych kroków (real i user).
UWAGA: równolegle temat p5ci (poz. 126) zmienia ten sam krok CI i mapę — dodawać w osobnym kroku, by scalenie było proste.
ALLOWLISTA: .github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
