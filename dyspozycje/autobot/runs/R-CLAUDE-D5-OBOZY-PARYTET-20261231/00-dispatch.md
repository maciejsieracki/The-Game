# 00-dispatch — R-CLAUDE-D5-OBOZY-PARYTET-20261231

TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: b8c6bb409e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-obozy, gałąź claude-wip/d5-obozy

## GOAL
Poz. 152: rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, game/barbarians.ts), różnice z plik:linia. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować). Wiadomo z D5-155: obozy nie są w PlayableState ani w zapisie (naprawa D6) - testować funkcje domain/barbarians.rs.

## KRYTERIA
K1: wektory z pinu wygenerowane skryptem zapisanym w repo testów; porównanie spawn i tick na kilku seedach. K2: każda różnica z plik:linia po obu stronach; naprawa silnika nie należy do tematu. K3: mutacja czerwieni; clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en (nowe nazwy i komentarze po angielsku).

## ALLOWLISTA
rust-port/engine/tests/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
