# 00-dispatch — R-CLAUDE-D5-WYZWALACZE-NOWYCH-BRAMEK-20270101

TEMAT: R-CLAUDE-D5-WYZWALACZE-NOWYCH-BRAMEK-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: b82ed483fa55f71cb1a738368930176c7b087282
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wnb, gałąź claude-wip/d5-wnb

GOAL: Poz. 235: sprawdzić, czy ścieżki czytane przez nowe kroki CI (poz. 126, 127, 212, 225) są w paths wyzwalaczy; strażnik z kontrolą negatywną.
KRYTERIA:
K1. Dla każdego nowego kroku lista czytanych plików/katalogów repo (z kodu, plik:linia) i czy paths w workflow je obejmują; kroki jeszcze nieobecne na tej bazie wymienić.
K2. Luki dopisać do paths; istniejące strażniki (check-frontend-ci-paths, ci-wyzwalacze) rozszerzyć tylko jeśli luka przechodzi przez nie niezauważona; test czerwienieje po usunięciu wpisu. Jeśli luk brak — raport z dowodem bez zmian.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; testy strażników frontendu; actionlint 0; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: .github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
