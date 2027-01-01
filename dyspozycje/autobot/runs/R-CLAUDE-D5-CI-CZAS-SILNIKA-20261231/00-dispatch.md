# 00-dispatch — R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231

TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 61d616a9fb
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-czas, gałąź claude-wip/d5-czas

## GOAL
Poz. 164: czas joba Rust engine: rozbicie na kroki (z gh api, tylko odczyt) i podział na równoległe części bez pomijania testów.

## KRYTERIA
K1: tabela czasów kroków z ostatnich przebiegów (Linux, Windows). K2: podział na joby tak, by zbiór testów był ten sam (dowód: lista celów przed i po; strażnik suite/mapy bramek zielony); oczekiwany czas ścienny z liczb. K3: actionlint, tools/*.test.mjs, rust-testy-po-lint, suite_guard, git diff --check. Koszt minut CI opisać.

## ALLOWLISTA
.github/workflows/rust-engine.yml, .github/scripts/**, tools/**, rust-port/engine/tests/{suite_guard.rs,suites/**}, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
