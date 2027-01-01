# 00-dispatch — R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101

TEMAT: R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6cce108f0f086af5675d342e035b0498a04b9ec7
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rwci, gałąź claude-wip/d5-rwci

GOAL: Poz. 223: przegląd src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json po poz. 124-128: co zostało poza CI i dlaczego. Tylko raport.
KRYTERIA:
K1. Tabela wszystkich wpisów: plik, powód z pliku, czy powód nadal prawdziwy na tej bazie (uruchomić tanie harnessy; drogich nie — oznaczyć jako niezmierzone), proponowany następny krok i właściciel; odnieść do trwającej poz. 224.
K2. check-dom-harness-ci zielony; wpisy przestarzałe lub z nieaktualnym powodem wymienić plik:linia (bez zmian w pliku).
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
