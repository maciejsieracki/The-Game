# 00-dispatch — R-CLAUDE-D5-TESTY-LOCALE-20270101

TEMAT: R-CLAUDE-D5-TESTY-LOCALE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ddca2bbeeb6030f1cf8e72ca79c1256546edefa6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-locl, gałąź claude-wip/d5-locl

GOAL: Poz. 203: testy node uruchomione pod locale pl_PL.UTF-8 i en_US.UTF-8 (niesprawdzone w poz. 198); naprawić testy/narzędzia zależne od locale.
KRYTERIA:
K1. Uruchomić wszystkie testy node (tools/**/*.test.mjs, src-tauri/frontend-v2/tools/*.test.mjs i inne pakiety testów node z CI) pod oboma locale (LANG, LC_ALL) i osobno z domyślnym locale ICU; podać liczby pass/fail dla każdego. Sprawdzić, czy locale faktycznie zadziałało (Intl.DateTimeFormat().resolvedOptions().locale).
K2. Każdą różnicę naprawić w teście lub narzędziu (nie w zachowaniu gry, nie w gra/), bez osłabiania asercji. Jeśli różnic nie ma — raport z dowodem i bez zmian kodu.
K3. git diff --check czysto, bramka języka 0 trafień.
ALLOWLISTA: tools/**, src-tauri/frontend-v2/tools/**, testy node, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
