# 00-dispatch — R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231

TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: f0a3bb73e2
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-dbaz, gałąź claude-wip/d5-dbaz

## GOAL
Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.

Znajdź źródło: raporty Final Control D6 53+54 w dyspozycje/autobot/runs/** (także na gałęziach origin/rust-port-wip/claude-d6-*-fc).

## KRYTERIA
K1: lista 6 różnic z poleceniem odtworzenia i przyczyną plik:linia.
K2: naprawa błędów harnessu w allowliście; różnice portu od weba (pin właściwy dla harnessu) poza allowlistą: nazwać i wskazać właściciela. Zatwierdzone odstępstwa tylko przez rejestr (k-odstepstwa.mjs).
K3: tools/*.test.mjs, check-dom-harness-ci, npm run check zielone; mutacja czerwieni.

## ALLOWLISTA
src-tauri/frontend-v2/tools/**, katalog runu. Bez .github/** i tools/ w korzeniu (trwa scalenie).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r2 (orkiestrator, po partii 15)
dom-harness-run-helpers.test.mjs miał literał 156, a po merge z wip rejestr ma 158 par: test czerwony. Zrobione: merge wip, usunięty literał (zostaje porównanie z liczbą policzoną z rejestru i warunek > 0). Sprawdź na scalonym stanie: wszystkie frontend-v2 testy, tools/*.test.mjs, check-dom-harness-ci, npm run check, mutacja (zgubiona para czerwieni), merge-tree z wip.
