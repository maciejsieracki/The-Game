# 00-dispatch — R-CLAUDE-D5-VITE-8-20261231

TEMAT: R-CLAUDE-D5-VITE-8-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ca97ea0c65
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite8, gałąź claude-wip/d5-vite8

## GOAL
Wybór właściciela: wariant B — src-tauri/frontend-v2 na vite 8.4.6 + esbuild 0.28.2. Baza: gałąź z wariantem A (claude-d5-vite6-fc). Analiza: rust-port-wip/claude-d5-vite-analiza-fc. gra/ bez zmian.

## KRYTERIA
K1: package.json i lock na tych wersjach; npm audit bez zgłoszeń vite/esbuild. K2: build.target zostaje es2020 (minimum webview nie rośnie), dowód na zbudowanym dist (składnia JS i CSS; uwaga: vite 8 ma rolldown i inny minifikator CSS — porównać CSS). K3: typecheck, check, test:i18n, node --test, vite build poza repo, harness:i18n, harness:newgame, dev server GET 200; Node w CI spełnia ^20.19 || >=22.12. Bez npm run build/dev w gra/.

## ALLOWLISTA
src-tauri/frontend-v2/{package.json,package-lock.json,vite.config.ts}, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
