# 00-dispatch — R-CLAUDE-D5-CI-BRAMKI-REPIN-20261231

TEMAT: R-CLAUDE-D5-CI-BRAMKI-REPIN-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 31236b43b4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repinb, gałąź claude-wip/d5-repinb

## GOAL
Poz. 129: src-tauri/frontend-v2/tools verify-repin-render3-scope.mjs i selftest-verify-repin-ui3... (w tym ui3d) nie są w npm run check ani w workflow. Ustalić, które weryfikacje/selftesty repin są poza CI, i wpiąć te, które przechodzą; czerwone opisać z przyczyną.

## KRYTERIA
K1: lista skryptów verify/selftest repin: w check / w workflow / poza. K2: wpięte przechodzą; mutacja czerwieni przynajmniej jeden z każdego rodzaju. K3: npm run check, tools/*.test.mjs, actionlint, git diff --check. Bez npm run build/dev w gra/.

## ALLOWLISTA
src-tauri/frontend-v2/{package.json,tools/**}, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
