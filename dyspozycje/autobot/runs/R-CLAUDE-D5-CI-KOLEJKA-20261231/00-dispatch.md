# 00-dispatch — R-CLAUDE-D5-CI-KOLEJKA-20261231

TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 4d028de011
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kolejka, gałąź claude-wip/d5-kolejka

## GOAL
Poz. 174: czas oczekiwania jobów w kolejce (renderer, MSRV, lint i inne) i propozycja skrócenia bez utraty pokrycia.

## KRYTERIA
K1: liczby z `gh api` (tylko odczyt, REST): dla ostatnich co najmniej 30 przebiegów na gałęzi rust-port-wip/civ3-claude-20261220 czas w kolejce (created_at → started_at joba) i czas pracy, per job: mediana i maksimum; numery przebiegów w raporcie.
K2: przyczyna oczekiwania (limit równoległych jobów, concurrency, zależności needs) z dowodem plik:linia; czego nie da się ustalić, nazwać.
K3: propozycje z szacowanym zyskiem i kosztem. Zmiany w workflowach tylko, gdy nie zmniejszają pokrycia i nie zmieniają progów; wtedy actionlint i tools/**/*.test.mjs zielone. Zmiany w rust-engine.yml tylko jako propozycja (trwa tam osobne scalenie).

## ALLOWLISTA
.github/workflows/** (poza rust-engine.yml), tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
