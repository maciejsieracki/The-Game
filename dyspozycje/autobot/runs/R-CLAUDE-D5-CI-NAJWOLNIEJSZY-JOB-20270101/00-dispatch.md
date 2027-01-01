# 00-dispatch — R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101

TEMAT: R-CLAUDE-D5-CI-NAJWOLNIEJSZY-JOB-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6ffc27538e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-njob, gałąź claude-wip/d5-njob

## GOAL
Poz. 200: skrócenie najwolniejszego joba CI bez wyłączania testów, z pomiarem przed i po.

## KRYTERIA
K1: z gh api (tylko odczyt) czasy jobów na wip; najwolniejszy i rozbicie na kroki (podział slow z poz. 164 jest już na wip).
K2: zmiana bez utraty poleceń testowych (inwentarz przed i po), progów i pokrycia; grupy concurrency, logi i strażniki zachowane. Jeśli bez utraty pokrycia się nie da, pokaż to liczbami i opisz koszt wariantów. Nie uruchamiaj CI.
K3: actionlint, tools/**/*.test.mjs, strażniki CI zielone; bramka języka 0 trafień.

## ALLOWLISTA
.github/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
