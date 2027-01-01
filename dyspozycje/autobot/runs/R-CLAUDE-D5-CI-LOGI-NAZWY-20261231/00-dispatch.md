# 00-dispatch — R-CLAUDE-D5-CI-LOGI-NAZWY-20261231

TEMAT: R-CLAUDE-D5-CI-LOGI-NAZWY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 02f7587644
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lnaz, gałąź claude-wip/d5-lnaz

## GOAL
Poz. 191: strażnik logów (tools/ci-logi-guard.mjs) nie sprawdza unikalności nazw logów składanych w czasie działania (pętle harnessów, np. dom-repin-$h). Dwa kroki o tej samej nazwie nadpisują sobie log.

## KRYTERIA
K1: lista wszystkich miejsc z nazwą dynamiczną (plik:linia) i czy dziś gdzieś się powtarzają.
K2: strażnik czerwienieje przy kolizji nazw statycznych i rozwiniętych z pętli o stałej liście; przypadki nierozwiązywalne statycznie: run-logged.sh sam nie nadpisuje po cichu (dopisuje albo błąd) z testem.
K3: mutacje czerwienią; actionlint, tools/**/*.test.mjs zielone.

## ALLOWLISTA
tools/**, .github/scripts/**, .github/workflows/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
