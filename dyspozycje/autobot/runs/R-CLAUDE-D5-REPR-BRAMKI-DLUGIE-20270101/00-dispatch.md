# 00-dispatch — R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101

TEMAT: R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 776679320ada980a54be693c22d055d74eb9a7d7
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rpfx, gałąź claude-wip/d5-rpfx

GOAL: Pilne (orkiestrator, ok. 1 h do pushu partii 23): na claude-d5-repr-fc@776679320a czerwienieje `node --test tools/bramki-dlugie.test.mjs` ("no long frontend group", D5-165). Naprawić i oddać nowe SHA po Final Control.
KRYTERIA:
K1. Odtworzyć czerwień (komenda, komunikat, plik:linia). Przypuszczenie orkiestratora: nowa bramka frontend-v2-harnesy-repin w tools/bramki-przed-push.map.json bez szybka:true (ok. 2,6 min) — sprawdzić regułę D5-165 w teście i historii, nie zgadywać.
K2. Naprawa zgodna z intencją reguły D5-165 bez osłabiania testu i bez zmiany progów; bramka nadal uruchamia te same 5 harnessów; strażniki i bramki-przed-push testy zielone.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone oraz pliki rekurencyjnie każdy osobno; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Nie uruchamiać pełnych harnessów repin, jeśli nie są potrzebne.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (runda 2) — decyzja orkiestratora: wariant A
W tools/bramki-dlugie.test.mjs dopuścić jawnie (po pełnej nazwie) tylko frontend-v2-harnesy-repin; każda inna bramka frontend-* nadal musi być szybka (kontrola negatywna: inna długa frontend-* czerwieni). Nie zmieniać map.json. To nie jest osłabienie bez zgody: zakres zatwierdzony.
