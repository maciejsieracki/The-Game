# 00-dispatch — R-CLAUDE-D5-CI-VERIFY-K08B-20270101

TEMAT: R-CLAUDE-D5-CI-VERIFY-K08B-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: e48ea4ddc090ff4d1734a144bd939577fade9f00
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-civk, gałąź claude-wip/d5-civk

GOAL: Poz. 212: wpiąć verify-k08b-copies (4 partie: rail, title, owned, purchase) w CI (frontend-v2), tak by rozjazd kopii czerwienił CI. Baza = claude-d5-k8bv-fc (naprawiona bramka, jeszcze nie na wip).
KRYTERIA:
K1. Krok CI uruchamia wszystkie partie na tym samym przypiętym pinie co harnessy K08B (z web-pins.tsv), zgodnie ze strażnikami (check-web-pins-ci, check-frontend-ci-paths, check-dom-harness-ci, ci-wyzwalacze, ci-logi). Bez zmiany progów.
K2. Lokalna bramka w tools/bramki-przed-push.map.json odpowiada krokowi CI. Kontrola negatywna: zmieniona kopia czerwieni dokładnie ten krok (uruchomiony lokalnie tym samym poleceniem).
K3. node --test tools/*.test.mjs i testy strażników zielone; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Nie uruchamiać CI.
ALLOWLISTA: .github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
