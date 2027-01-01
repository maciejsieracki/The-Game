# 00-dispatch — R-CLAUDE-D5-HARNESS-K05B-CI-20270101

TEMAT: R-CLAUDE-D5-HARNESS-K05B-CI-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 0643efaac2351bed4008dba49d67c360999d00c0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k5ci, gałąź claude-wip/d5-k5ci

GOAL: Poz. 225: wpiąć harnessy K05B (dto, units, copies) w CI (frontend-v2) i lokalną bramkę.
KRYTERIA:
K1. Kroki CI uruchamiają run-k05b-dto, run-k05b-units i verify-k05b-copies na pinie 07d2fbd72 dodanym zgodnie z web-pins.tsv i strażnikami; usunąć przestarzałe wyjątki. Czerwień każdego czerwieni CI (kontrola negatywna lokalnie).
K2. Lokalna bramka w mapie odpowiada krokom; długość bramki: jeśli Chromium/długa, zgodnie z regułą D5-165 w tools/bramki-dlugie.test.mjs (nie osłabiać). Mutanty K05B nie muszą być w CI.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno, testy strażników frontendu, actionlint 0, git diff --check czysto, bramka języka 0 trafień.
ALLOWLISTA: .github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (po Obronie r1) — rozstrzygnięcia techniczne
1. Wybór bramek harnesy-k/-kb/-kc przy zmianie frontend-v2.yml: stan sprzed tematu dla -k/-kb, poza zakresem; kc działa tak samo jak kb. Bez zmian (do meldunku orkiestratorowi).
2. Raporty etapów dołącza do gałęzi -fc sesja działu po Final Control. Nie jest to wada commita.
