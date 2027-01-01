# 00-dispatch — R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101

TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6038e763699e6f99cc717fc1489d1b537623fc6c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8ln, gałąź claude-wip/d5-k8ln

GOAL: Poz. 230: nieaktualne numery linii pinu w komentarzach harnessu run-k08b-rail (uwaga poz. 213) i w sąsiednich harnessach K08B.
KRYTERIA:
K1. Lista plik:linia z błędnym numerem i właściwy numer na pinie 9b019a7d8 (git show, dowód treści linii). Na bazie może brakować zmian poz. 213 (claude-d5-kpin-fc) — jeśli nie są na bazie, wziąć je pod uwagę, by nie tworzyć konfliktu.
K2. Tylko komentarze; harnessy K08B i verify-k08b-copies z identycznym wynikiem przed i po.
K3. git diff --check czysto; bramka języka 0 trafień (zmienione komentarze po angielsku).
ALLOWLISTA: src-tauri/frontend-v2/tools/dom-harness/*k08b*, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
