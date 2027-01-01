# 00-dispatch — R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231

TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: c519f10448
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hka, gałąź claude-wip/d5-hka

## GOAL
Poz. 144: naprawić czerwone harnessy run-k01a..k05b z src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, wpiąć do CI i usunąć wyjątki. Jeśli ich czerwień wynika z różnicy zachowania gry (nie harnessu), opisać i zgłosić, nie zmieniać oczekiwań na ślepo.

## KRYTERIA
K1: lista tych harnessów z przyczyną czerwieni (plik:linia). K2: naprawione przechodzą w CI-owym wywołaniu (frontend-v2.yml) i nie mają wyjątku; mutacja czerwieni. K3: npm run check, tools/*.test.mjs, actionlint, git diff --check. Bez npm run build/dev w gra/.

## ALLOWLISTA
src-tauri/frontend-v2/{tools/**,package.json,src/**}, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
