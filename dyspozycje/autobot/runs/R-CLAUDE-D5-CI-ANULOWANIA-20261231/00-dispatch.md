# 00-dispatch — R-CLAUDE-D5-CI-ANULOWANIA-20261231

TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: f36de2b143
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-anul, gałąź claude-wip/d5-anul

## GOAL
Poz. 163: częste pushe na wip anulują przebiegi (np. 9b951a538d): sprawdzić concurrency i zapewnić, że ostatni pełny przebieg gałęzi roboczej się kończy. Wiadomo: cancel-in-progress na wip jest już warunkowe (claude-d5-ci-cancel-fc); sprawdzić, czy wszystkie workflow na wip to mają (także nowe) i skąd są anulowania po tej zmianie (np. limit 1 oczekującego przebiegu w grupie, grupy bez ref, ręczne anulowania) - z gh api (tylko odczyt).

## KRYTERIA
K1: tabela anulowanych przebiegów na wip po scaleniu ci-cancel z przyczyną. K2: poprawka (jeśli potrzebna) tak, by każdy push na wip albo ostatni z serii dostawał pełny przebieg; test pilnuje; mutacja czerwieni. K3: actionlint, tools/*.test.mjs, git diff --check. Opisać ograniczenia GitHub.

## ALLOWLISTA
.github/workflows/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
