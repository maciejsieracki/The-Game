# 00-dispatch — R-CLAUDE-D5-WEB-COMPARE-SCALENIE-20270101

TEMAT: R-CLAUDE-D5-WEB-COMPARE-SCALENIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 50724eca9222d1da42d4d8aab44b6163c7822ee0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wcms, gałąź claude-wip/d5-wcms

GOAL: PILNE: scalić bieżący wip (bb3a62e584) do claude-d5-wcmp-fc; konflikt w .github/workflows/rust-renderer.yml. Jedno SHA po FC.
KRYTERIA:
K1. git merge (bez rebase); konflikt rozwiązany jako suma obu stron: każda zmiana z wip w jobie web-compare (kroki, sceny, env, limity) trafia do właściwych jobów po podziale (medium/high-1/high-2/low/summary); nowe sceny z wip są w SCENES i w dokładnie jednym shardzie high. Dowód: lista scen i kroków wip vs wynik.
K2. check-web-compare-high i wszystkie tools/*.test.mjs, tools/i18n zielone osobno; actionlint 0; numery linii w mapie bramek zgodne.
K3. git diff --check i bramka języka 0 w liniach własnych.
ALLOWLISTA: .github/**, tools/**, katalog runu; treść z wip wchodzi scaleniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
