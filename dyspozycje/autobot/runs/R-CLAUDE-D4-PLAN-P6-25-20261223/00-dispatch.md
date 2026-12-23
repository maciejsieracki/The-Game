TEMAT: R-CLAUDE-D4-PLAN-P6-25-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: PROCESS
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (przydział działu D4)

## WYZWALACZ
Pozycja 16 sekcji D4 w ZADANIA-DZIALOW.md („aktualizacja numerów linii tabeli mapgen w planie (dokument)”).

## KONTEKST
Plan P6.25 przypisuje zakresy linii webu do modułów M00-M18. Tabela w drzewie: dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt; czyta ją test rust-port/engine/tests/p6_m00_skeleton.rs. Dokument źródłowy P6-25-MAPA-GAP.md nie ma go w drzewie wip, jest w historii: commit ae36d9ded, ścieżka dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/00-dispatch.md
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/01-operator-report.md
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/02-final-control-report.md
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/backlog.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/build_gap.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/callgraph-computeclusters.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/callgraph-rivals.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/callgraph-spawnplan.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/callgraph-startscoring.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/callgraph_ast.cjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/cmp_generate_map_vs_web.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/cmp_generate_map_vs_web.rs.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/decl-spans.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/decl_spans.cjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/earth_mask_compare.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/earth_mask_compare.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gap-rows.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-clippy.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-fc-clippy.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-fc-fmt.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-fc-test.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-fmt.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/gate-test.log
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/imports.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/imports_map.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/inventory_map.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/loader-hooks.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/loader-register.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/p6-0-6b-excerpt.md
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/rust-name-hits.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/rust_name_hits.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/sweep.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/sweep_rust.rs.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/sweep_web.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/usage.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/usage_map.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/verify_gap.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/verify_gap.py
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web-exports.tsv
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_data_check.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_data_check.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_pure_check.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_pure_check.out.txt
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_runtime_check.mjs
dyspozycje/autobot/runs/R-RUSTPORT-P6-25-MAPA-GAP-Q1/web_runtime_check.out.txt
dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md. Numery linii pochodzą ze starszego webu; w pinie 07d2fbd72 pliki są dłuższe (według STAN-MAPGEN: gen-helpers.ts 12561 → 12771, clusters.ts 4250 → 4373, generator.ts 848 → 856). Aktualne położenie funkcji i ich odpowiedniki w porcie podaje STAN-MAPGEN.md (dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/).

## GOAL
W repo jest aktualny dokument planu P6.25 dla generatora map: tabela modułów M00-M18 z zakresami linii webu z pinu 07d2fbd72, stanem wykonania i miejscem w porcie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Nowy plik dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md ma wiersz dla każdego modułu z tabeli historycznej: stary zakres, nowy zakres w pinie, pliki portu, stan (zrobiony / częściowy / otwarty) z dowodem (SHA na wip albo numer pozycji D4).
2. Nowe zakresy wyznacza powtarzalny skrypt (w katalogu runu), który dopasowuje granice modułów po funkcjach lub treści linii między starym webem tabeli i pinem, nie przez stałe przesunięcie. Skrypt sprawdza, że zakresy nie nachodzą na siebie i pokrywają te same funkcje; wyjątki są wymienione.
3. Funkcje dodane albo usunięte w pinie wobec starego webu są wymienione i przypisane do modułu.
4. Pliki historyczne (tabela w runie P6-M00, dawny dokument) pozostają bez zmian, a nowy dokument mówi, że je zastępuje i gdzie leżą. Test p6_m00_skeleton jest zielony bez zmiany testu.
5. Wybiórcza kontrola: dla co najmniej 15 losowych funkcji z różnych modułów numery linii w dokumencie zgadzają się z git show pinu.

## ALLOWLISTA
dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md, dyspozycje/autobot/runs/R-CLAUDE-D4-PLAN-P6-25-20261223/**

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Przesunięcie o stałą liczbę linii nie jest aktualizacją. Stan „zrobiony” wymaga dowodu w kodzie, a nie tylko statusu w rejestrze.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-plan-p6-25, gałąź claude-wip/d4-plan-p6-25, baza a10691f043266e8d050438450dea9eceb604975b. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID.

## BRAMKI
Kontrole skryptu; p6_m00_skeleton (CARGO_BUILD_JOBS=2, maszyna jest obciążona, inne testy i clippy zbędne, bo kod się nie zmienia); git diff --check; diff wobec bazy = allowlista.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez zmian kodu, gra/, bez merge, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.
