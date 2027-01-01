# 00-dispatch — R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231

TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 7a578196ce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hkbm, gałąź claude-wip/d5-hkbm

## GOAL
PILNE. (1) rust-port-wip/claude-d5-hkb-fc@220c2ad3ce konfliktuje z wip i z lcw-fc (baza tej gałęzi) w .github/workflows/frontend-v2.yml: scalić go tutaj. (2) src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68 zakłada dwucyfrowy dzień w dacie pl-PL i jest czerwony w dniach 1-9 miesiąca (dziś 1.01.2027: CI czerwone): naprawić.

## KRYTERIA
K1: `git merge --no-ff origin/rust-port-wip/claude-d5-hkb-fc` w worktree; obie strony zachowane w całości (kroki K-series z run-logged.sh, uploady logów, wolne joby, bramki).
K2: test daty przechodzi dla dnia i miesiąca jedno- i dwucyfrowego (udowodnij ze sztuczną datą, np. 1.01 i 15.11) i nadal czerwienieje przy braku daty albo złym formacie. Sprawdź web przy pinie (jak formatuje datę) i nie zmieniaj produktu, jeśli port robi to samo. Poszukaj innych testów zależnych od daty/dnia w frontend-v2 i tools.
K3: guard logów, actionlint, wszystkie tools/**/*.test.mjs, src-tauri/frontend-v2 testy (src i tools, po npm ci) zielone; harnessy K-series z CI EXIT 0; bramki-przed-push nie traci sprawdzeń (każdy krok CI ma bramkę albo udokumentowaną różnicę).
K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów.

## ALLOWLISTA
.github/**, tools/**, src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/i18n/*.test.mjs, pliki wchodzące z merge, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
