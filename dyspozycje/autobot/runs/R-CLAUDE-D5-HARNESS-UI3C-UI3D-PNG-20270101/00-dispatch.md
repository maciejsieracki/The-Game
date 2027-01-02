# 00-dispatch — R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101

TEMAT: R-CLAUDE-D5-HARNESS-UI3C-UI3D-PNG-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-02
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: b6eb6d60e0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-upng, gałąź claude-wip/d5-upng

## GOAL
Poz. 112: PNG ui3c i ui3d przełączono na raport (bez bramkowania) bez dowodu z CI. Na podstawie przebiegów CI (tylko odczyt) przywrócić bramkowanie tam, gdzie obraz jest stabilny.

## KRYTERIA
K1: wskazać plik:linia, gdzie PNG jest report-only, i zebrać z CI (gh api, logi i artefakty, bez rerunów) wyniki porównań PNG z co najmniej 10 przebiegów; podać stabilność per scena.
K2: bramkowanie przywrócone tylko dla scen stabilnych w danych (próg i decyzje produktowe bez zmian); czerwienieje przy różnicy (kontrola negatywna); niestabilne zostają z powodem. Gdy danych brak, nic nie zmieniać i napisać to.
K3: tools/*.test.mjs, tools/i18n/*.test.mjs i tools/dom-harness/*.test.mjs zielone; git diff --check czysty; bramka języka 0.
Uwaga: równolegle temat poz. 246 zmienia harnessy ui2* i package.json (skrypty) — nie ruszaj plików ui2*.

## ALLOWLISTA
src-tauri/frontend-v2/tools/** (ui3c/ui3d), .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
