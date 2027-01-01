# 00-dispatch — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 5018a5b10b1cd78d7a332805e673d8b38171631d
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-flms, gałąź claude-wip/d5-flms

GOAL: Poz. 217: niestabilność src-tauri/frontend-v2/src/main.mapState.test.mjs z poz. 198 (nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.
KRYTERIA:
K1. Z raportów poz. 198 (gałąź claude-d5-tdat-fc) odtworzyć opis błędu i warunki. Uruchomić test co najmniej 20 razy w tych warunkach i 20 razy pod obciążeniem; tabela wyników.
K2. Jeśli odtworzone: przyczyna (plik:linia) i poprawka testu bez osłabiania asercji, z dowodem przed/po. Jeśli nie: raport z dowodem i analizą możliwych źródeł niedeterminizmu w kodzie testu, bez zmian kodu.
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/src/main.mapState.test.mjs, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
