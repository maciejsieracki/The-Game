# 00-dispatch — R-CLAUDE-D5-K01A-SCALENIE-PARTIA18-20270101

TEMAT: R-CLAUDE-D5-K01A-SCALENIE-PARTIA18-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 2dde9830c6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k1p18, gałąź claude-wip/d5-k1p18

GOAL: Scalić wip = 6a3be04a59 (partia 18: kodh, k04r, poprawka D4) do gałęzi k01a (rust-port-wip/claude-d5-k01a-fc@2dde9830c6) i oddać jedno SHA po Final Control. Zlecenie orkiestratora, priorytet.
KRYTERIA:
K1. git merge 6a3be04a59 (bez rebase); konflikty w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json i tools/bramki-przed-push.map.json rozwiązane jako suma obu stron: żaden wpis k01a ani wip nie ginie, brak duplikatów. Dowód: porównanie zbiorów wpisów baza/k01a/wip/wynik.
K2. Harnessy k01a-k03 oraz k04 (z k04r) zielone na pinie 07d2fbd72; strażniki dom-harness (check-dom-harness-ci), check-web-pins-ci, check-frontend-ci-paths i node --test tools/*.test.mjs oraz src-tauri/frontend-v2/tools/*.test.mjs zielone. Mutacje/kontrole negatywne nadal czerwienieją.
K3. git diff --check czysto; bramka języka: 0 trafień w liniach własnych (linii wniesionych z wip nie przepisywać).
ALLOWLISTA: pliki konfliktów i to, czego wymaga ich poprawne scalenie (src-tauri/frontend-v2/tools/**, tools/**, .github/**), katalog runu. Treść z wip wchodzi scaleniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (po rundzie 1 Operatora) — rozstrzygnięcia techniczne
1. K2: "pin 07d2fbd72" w dispatchu to mój błąd. Obowiązują piny z mapy bramek i CI (edb8fb56, 9b019a7d8); przepinanie tych harnessów na 07d2fbd72 jest poza tym scaleniem (osobna pozycja).
2. K1: usunięcie 3 przestarzałych wpisów wyjątków (run-k01a, run-k03-units, run-k04b-units), bo CI po scaleniu je uruchamia, jest poprawne i nie jest utratą wpisu.
