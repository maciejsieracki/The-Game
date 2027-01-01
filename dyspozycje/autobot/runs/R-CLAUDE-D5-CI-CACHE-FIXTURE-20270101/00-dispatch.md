# 00-dispatch — R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101

TEMAT: R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 993da216e1432056c2a3d0e19ab3f1141bf55ec6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cfix, gałąź claude-wip/d5-cfix

GOAL: Poz. 218: skrócić job Fixture generators (mediana 218 s, max 450 s, poz. 211) przez cache; pomiar przed i po.
KRYTERIA:
K1. Rozbić czas przed na kroki z gh api (checkout, apt, pobranie Chromium, reprodukcja). Cache tylko tam, gdzie faktycznie skraca (np. Playwright Chromium, klucz z wersją); apt i reprodukcja bez zmian zakresu.
K2. Akcje przypięte po SHA, te same sprawdzenia i wyniki bajtowe (żaden krok testowy nie pominięty przy trafieniu cache); strażniki CI zielone z kontrolą negatywną, jeśli dodawane. Pomiar PO dopiero po wejściu na wip — opisać jak zmierzyć, nie podawać szacunku jako pomiaru.
K3. Wszystkie tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; actionlint 0; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: .github/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
