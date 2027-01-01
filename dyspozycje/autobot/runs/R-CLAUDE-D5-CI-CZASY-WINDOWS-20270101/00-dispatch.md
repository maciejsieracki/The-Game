# 00-dispatch — R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101

TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ace58ef7248491ab0ec8e76b85c3f3023e9d70b5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cwin, gałąź claude-wip/d5-cwin

GOAL: Poz. 220: czasy jobów windows z przebiegów CI na wip; czy poz. 200 (claude-d5-njob-fc: CARGO_BUILD_JOBS 2 -> 4 w rust-engine windows, repin równolegle) dała zysk.
KRYTERIA:
K1. Ustalić z gita, od którego commita wip zmiana poz. 200 jest na wip; zebrać z gh api (tylko odczyt) czasy jobów windows i kroków przed i po (min/mediana/max, run ID, SHA, liczba prób); anulowane i czerwone osobno z przyczyną plik:linia.
K2. Uczciwy wniosek: zysk, brak zysku albo za mało danych (podać n); sprawdzić z logu faktyczną liczbę vCPU runnera, jeśli tam jest. Tylko raport.
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
