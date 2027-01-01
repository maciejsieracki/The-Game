# 00-dispatch — R-CLAUDE-D5-HARNESS-JEZYK-DLUG-20270101

TEMAT: R-CLAUDE-D5-HARNESS-JEZYK-DLUG-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: a108aa25c70114099595354538366c5df4a4ba5a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hjd, gałąź claude-wip/d5-hjd

GOAL: Poz. 207: przełożyć na angielski zaległe polskie linie (kod, komentarze, komunikaty, nazwy testów) w harnessach D5: src-tauri/frontend-v2/tools/dom-harness*, run-k08c i sąsiednie pliki z listy czerwieni CI "Code language".
KRYTERIA:
K1. Lista plik:linia przed i po (strażnik w trybie raportu, jeśli dostępny na tej bazie, albo te same reguły); linie będące danymi z gry/weba (literały porównywane) zostają i dostają i18n-allow z powodem.
K2. Zachowanie harnessów bez zmian: te same wyniki przed i po (liczby przypadków, różnic, mutanty), node --test zielone. Żadnych zmian asercji ani progów.
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, tools/**, katalog runu. Nie ruszać silnika (linie silnika idą osobno).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (runda 2) — zawężenie (rozstrzygnięcie techniczne; zakres od orkiestratora to zaległe ok. 44 linie, nie całe drzewo)
Zakres: WYŁĄCZNIE linie frontendowe (ok. 34, w src-tauri/frontend-v2/tools/**, m.in. dom-harness-run-helpers.test.mjs, dom-harness/approved-text.mjs, pin-label.mjs, run.mjs, run-k08c*) zgłoszone jako ##[error] w przebiegu CI "Code language (blocking)" 53110145028, job 164462053192 (gh api repos/maciejsieracki/the-game/actions/jobs/164462053192/logs, tylko odczyt). Linii silnika (rust-port/**) nie ruszać. Tryb raportu strażnika jest na gałęzi origin/rust-port-wip/claude-d5-sjca-fc (można uruchomić kopię narzędzia ze scratchpadu, nie commitować). npm ci w worktree i Chromium z /opt/pw-browsers są dozwolone. K1 liczyć na tej liście; K2 na harnessach, których pliki zmieniono.
