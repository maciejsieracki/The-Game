# 00-dispatch — R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 06de08b323c26c2fd6643027e11b2d6b63054866
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bsr, gałąź claude-wip/d5-bsr

GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie te same bramki co CI (strażnik języka, wolne cele silnika, renderer, klient, src-tauri, node tools, frontend, clippy, harness), z opisem w README narzędzi.
KRYTERIA:
K1. Najpierw inwentarz: co już robi tools/bramki-przed-push.mjs (i bramki-dlugie.mjs) — nie dublować; jeśli to on jest tym skryptem, uzupełnić luki wobec .github/workflows (tabela: job CI -> bramka lokalna -> pokryte/brak z powodem) i README.
K2. Każdy job CI ma bramkę lokalną albo jawny powód braku; test automatyczny czerwienieje, gdy w CI dojdzie krok testowy bez odpowiednika (kontrola negatywna). Bez zmiany progów i bez zmian .github.
K3. node --test tools/*.test.mjs zielone; git diff --check czysto; bramka języka 0 trafień. Długich buildów nie uruchamiać, jeśli wolnego < 8 GB.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
