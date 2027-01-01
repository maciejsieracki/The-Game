# 00-dispatch — R-CLAUDE-D5-PINY-TOKEN-20261231

TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ad37b028e5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny, gałąź claude-wip/d5-piny

## GOAL
Poz. 162: job fixtures-generatory pobiera piny z origin bez tokenu (działa tylko, bo repo publiczne). Obsłużyć token z env w CI i dać jasny błąd, gdy pobranie bez tokenu się nie uda (repo prywatne). Token nigdy w logach, argumentach procesu ani w .git/config.

## KRYTERIA
K1: bez tokenu w repo publicznym zachowanie bez zmian. K2: z tokenem pobranie go używa (test z atrapą remote). K3: brak tokenu i odmowa -> czytelny komunikat, kod != 0. K4: test sprawdza, że token nie trafia do wyjścia; persist-credentials: false zostaje; strażnik persist zielony. K5: tools/*.test.mjs, actionlint, git diff --check, check-new-code-en.

## ALLOWLISTA
tools/**, .github/workflows/tools-testy.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
