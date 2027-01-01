# 00-dispatch — R-CLAUDE-D5-HARNESS-P5-CI-20270101

TEMAT: R-CLAUDE-D5-HARNESS-P5-CI-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 4263d5993111bc7b6c06805b9360738dc47e4486
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p5ci, gałąź claude-wip/d5-p5ci

GOAL: Poz. 126: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-cityux są poza CI (src-tauri/frontend-v2/tools). Wpiąć w CI te, które są zielone lub dają się naprawić wg weba.
KRYTERIA:
K1. Dla każdego: obecny stan (komenda, wynik, pin) i powód z pliku wyjątków dom-harness. Jeśli któryś jest już w CI, raport z dowodem.
K2. Zielone na przypiętym pinie (web-pins.tsv) dodać do kroku CI i lokalnej bramki; usunąć przestarzałe wyjątki. Czerwonych nie dodawać bez naprawy; naprawa bez osłabiania asercji i bez zmian src/controller, Rust, gra/ — inaczej zostaje wyjątek z dokładnym powodem.
K3. Strażniki i node --test zielone; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Podać czas dodanych kroków (real i user).
ALLOWLISTA: .github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
