# 00-dispatch — R-CLAUDE-D5-BRAMKI-DYSK-SCALENIE-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-SCALENIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 7a0cea910f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bdsm, gałąź claude-wip/d5-bdsm

GOAL: Scalić bieżący wip (3e8faf5f73) do gałęzi poz. 199 (claude-d5-bdsk-fc@7a0cea910f); konflikt w tools/bramki-przed-push.test.mjs. Jedno SHA po Final Control.
KRYTERIA:
K1. git merge 3e8faf5f73 (bez rebase); konflikt rozwiązany jako suma obu stron: wszystkie testy obu stron zostają, bez duplikatów nazw (porównać listy nazw testów baza/bdsk/wip/wynik).
K2. node --test tools/*.test.mjs tools/i18n/*.test.mjs zielone; cofnięcie sprzątania nadal czerwieni.
K3. git diff --check czysto; bramka języka 0 trafień w liniach własnych (linii z wip nie przepisywać).
ALLOWLISTA: tools/**, katalog runu. Treść z wip wchodzi scaleniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
