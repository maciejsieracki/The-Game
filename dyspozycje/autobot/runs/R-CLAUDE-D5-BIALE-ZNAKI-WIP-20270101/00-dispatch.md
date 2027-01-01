# 00-dispatch — R-CLAUDE-D5-BIALE-ZNAKI-WIP-20270101

TEMAT: R-CLAUDE-D5-BIALE-ZNAKI-WIP-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 9d26067210c0aea61bde2d7dcf3c776ed49dc049
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bzn, gałąź claude-wip/d5-bzn

GOAL: Poz. 222: git diff --check czerwony na wip (zgłoszenie D3-41): usunąć w plikach D5, listę pozostałych przekazać orkiestratorowi.
KRYTERIA:
K1. Ustalić, w czym dokładnie czerwienieje (komenda i zakres: porównanie z origin/main lub poprzednią partią; podać). Lista plik:linia z działem właściciela.
K2. Poprawić tylko pliki D5 (tools/**, .github/**, src-tauri/frontend-v2/tools/**, katalogi runów D5): wyłącznie białe znaki; git diff -w pusty. Plików, w których białe znaki są treścią (fixtures, złote dane, porównywane bajtowo), nie zmieniać bez sprawdzenia testów.
K3. git diff --check na zmienionych plikach czysto; testy narzędzi zielone; bramka języka 0 trafień (jeśli zmiana końca linii powoduje, że strażnik liczy starą polską linię, nie tłumaczyć — opisać i zostawić).
ALLOWLISTA: tools/**, .github/**, src-tauri/frontend-v2/tools/**, dyspozycje/autobot/runs/R-CLAUDE-D5-*/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
