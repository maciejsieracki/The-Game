# 00-dispatch — R-CLAUDE-D5-BRAMKI-SCALENIE-PARTIA21-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-SCALENIE-PARTIA21-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: a6fa323598
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bp21, gałąź claude-wip/d5-bp21

GOAL: Zlecenie orkiestratora (priorytet): scalić świeży wip (partia 21, 319f33ba49 lub nowszy tip) oraz claude-d5-bsr-fc@21d2edbcf6 do bdsm-fc@a6fa323598 i oddać jedno SHA po Final Control z testami na połączeniu.
KRYTERIA:
K1. git merge (bez rebase) obu; konflikty (m.in. tools/i18n/check-new-code-en.test.mjs, tools/bramki-przed-push.test.mjs) rozwiązane jako suma obu stron: żaden test/wpis nie ginie, bez duplikatów (porównać listy nazw testów i wpisów mapy baza/strony/wynik).
K2. node --test tools/*.test.mjs tools/i18n/*.test.mjs oraz pełny krok jak w tools-testy (pliki rekurencyjnie, każdy osobno) zielone; cofnięcie sprzątania i kontrole negatywne K2 bramek nadal czerwienieją.
K3. git diff --check czysto w liniach własnych; bramka języka 0 trafień w liniach własnych (treść z wip/bsr nie do przepisywania).
ALLOWLISTA: tools/**, katalog runu. Treść z wip i bsr wchodzi scaleniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
