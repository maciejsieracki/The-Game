# 00-dispatch — R-CLAUDE-D5-SYMULACJA-100-TUR-20261231

TEMAT: R-CLAUDE-D5-SYMULACJA-100-TUR-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 13f85d4a02
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sym100, gałąź claude-wip/d5-sym100

## GOAL
Poz. 142: test silnika (rust-port/engine) — symulacja 100 tur AI vs AI bez paniki, deterministyczny seed, statystyki. Najpierw sprawdzić, czy taki test już istnieje (rozszerzyć zamiast dublować).

## KRYTERIA
K1: test przechodzi 100 tur; panika czerwieni test (dowód mutacją, cofniętą z kopii). K2: dwa przebiegi z tym samym seedem dają identyczne statystyki. K3: czas (CPU user) zmierzony; test >60 s dopisać wg reguły grup testów (tests/suites/generate.py). K4: cargo +1.100.1 test/clippy, fmt, suite_guard, check-new-code-en, git diff --check. Bez zmian zachowania silnika; błąd silnika wykryty testem -> zgłosić.

## ALLOWLISTA
rust-port/engine/tests/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
