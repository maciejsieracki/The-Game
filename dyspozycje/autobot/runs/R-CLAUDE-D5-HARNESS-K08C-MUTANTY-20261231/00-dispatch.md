# 00-dispatch — R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231

TEMAT: R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 220c2ad3ce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mut, gałąź claude-wip/d5-mut

## GOAL
Poz. 189: 19 przeżytych mutantów k08b-owned/k08b-purchase (lista z plik:linia i powodem w src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-przezycia.json, klucz owned): dopisać wektory do harnessu k08c-owned albo udowodnić równoważność.

## KRYTERIA
K1: każdy z 19: zabity nowym wektorem/asercją (porównanie z webem przy pinie harnessu, nie z samym portem) albo dowód równoważności.
K2: mutate-k08c-literals --batch owned: przeżyłe tylko udowodnione równoważne lub z nazwaną przeszkodą; run-k08c-owned-purchase-pin EXIT 0; praca bez regresu.
K3: tools/*.test.mjs, npm run check, check-dom-harness-ci zielone. Różnica portu od weba spoza rejestru: popraw port 1:1 tylko jeśli w allowliście, inaczej zgłoś.

## ALLOWLISTA
src-tauri/frontend-v2/tools/**, katalog runu. Bez workflowów (trwa scalenie).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r2 (rozstrzygnięcie D5, po DECISION_REQUIRED z r1)
1. Wariant (a): mutanty nazw znaczników owned:78 i :80 pozostają NIEZMIERZONE z nazwaną przeszkodą (K2 to dopuszcza). Nie zmieniamy semantyki harnessu.
2. Pinem tego tematu jest 9b019a7d8 (pin harnessu i markerów portu); wcześniejsze „07d2fbd72” w tekście ogólnym nie dotyczy tego harnessu.
