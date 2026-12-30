# 00-dispatch — R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230

TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 4/10 (dopisek działu 2026-12-30: limit 10; wcześniejsze 1/5 było nieaktualne)
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: ede6ee32fca9381e641a77b2bce81d551b6f3f1c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-stan-ci, gałąź claude-wip/d5-stan-ci

## WYZWALACZ
Rejestr D5 poz. 96. Odczyt w STAN-CI.md jest z 2026-12-24 05:43; od tego czasu zmieniły się m.in. czasy gpu3d, testy klienta w CI i web_compare.

## GOAL
STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.

## KRYTERIA
- Y1: dla każdego workflow w .github/workflows: czasy jobów z co najmniej 3 ostatnich zielonych przebiegów na wip (gh api, tylko odczyt), numery przebiegów.
- Y2: czerwone i anulowane przebiegi od poprzedniego odczytu z przyczyną z logu albo „nie ustalono”.
- Y3: koszt (minuty runnerów na typ systemu) policzony jawnie; porównanie z poprzednim odczytem.
- Y4: żadnych zmian poza STAN-CI.md i katalogiem runu; git diff --check zielone.

## ALLOWLISTA
Istniejący plik STAN-CI.md (dyspozycje/autobot/workflow/STAN-CI.md), katalog runu.

## PLAN TESTÓW
Odczyt gh api; liczby sprawdzalne z numerów przebiegów.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Żadnej liczby bez numeru przebiegu; brak danych to „nie zmierzono”.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU 2026-12-30, RUNDA 4 (decyzja techniczna działu)
- Y2 (zmiana kryterium przez dział): przyczyna z logu albo „nie ustalono” per przebieg obowiązuje dla CZERWONYCH. Dla anulowanych wystarcza jedna zbiorcza pozycja: liczba, sposób policzenia, „przyczyny nie ustalono” (bez hipotezy jako faktu).
- Y3: tabela kosztu i sumy mają pochodzić z jednego, zapisanego zbioru przebiegów. Zapisz pobrany JSON do pliku w scratchpadzie, policz wszystkie liczby skryptem z tego jednego pliku, podaj w dokumencie granice zbioru i liczbę przebiegów. Nie poprawiaj liczb ręcznie.
- Liczba rund: limit 10 (nagłówek dispatchu z „1/5” jest nieaktualny).
- Wymaganie prostoty: usuń powtórzone i nieaktualne objaśnienia zamiast dopisywać kolejne zastrzeżenia.

## DOPISEK DZIAŁU 2026-12-30, RUNDA 6 (decyzja techniczna działu)
Y1 (zmiana kryterium przez dział): dla workflow, który ma na wip mniej niż 3 zielone przebiegi, podaje się wszystkie dostępne z adnotacją „tylko N zielonych przebiegów”; to spełnia Y1. Dotyczy tauri-windows.yml (1). Usuń oznaczenie DECISION_REQUIRED z tego wiersza. Reszty nie zmieniaj. Model rundy 6: sonnet, effort medium (zasada eskalacji).
