# 00-dispatch — R-CLAUDE-D5-HARNESS-K-CI-A-20261231

TEMAT: R-CLAUDE-D5-HARNESS-K-CI-A-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: efba908e7198d4899d14549e9e9d1bf1f01650b8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-ka, gałąź claude-wip/d5-harness-ka

## GOAL
Harnessy run-k01a…run-k05b (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte.

## KRYTERIA KOŃCA
- K1: spis harnessów k01a…k05b z listy wyjątków i lokalny wynik każdego PRZED (kod wyjścia, czas).
- K2: każdy zielony harness biegnie w istniejącym jobie frontend-v2 (jawne wywołanie, które widzi check-dom-harness-ci.mjs); jego wyjątek usunięty. Czerwonego nie "naprawiać" zmianą progu ani oczekiwań: zostaje wyjątek z dokładnym powodem i linią błędu.
- K3: dodatkowy czas joba zmierzony; timeout joba z zapasem.
- K4: node tools/check-dom-harness-ci.mjs i jego test, actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, check-new-code-en --base <BAZA> (komentarze i nazwy kroków po angielsku), git diff --check.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, src-tauri/frontend-v2/package.json (tylko skrypty), tools/bramki-przed-push.map.json, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
