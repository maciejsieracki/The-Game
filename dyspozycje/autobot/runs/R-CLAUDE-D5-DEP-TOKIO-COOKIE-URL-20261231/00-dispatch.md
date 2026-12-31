# 00-dispatch — R-CLAUDE-D5-DEP-TOKIO-COOKIE-URL-20261231

TEMAT: R-CLAUDE-D5-DEP-TOKIO-COOKIE-URL-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 29c525b6ce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-deps-tcu, gałąź claude-wip/d5-deps-tcu

## GOAL
Usunąć podatności z poz. 136 (tokio 1.54.0, RUSTSEC-2026-0384, rust-port/renderer), 137 (cookie 0.18.2, RUSTSEC-2026-0594) i 138 (url 2.5.8, RUSTSEC-2026-0592) podbiciem w Cargo.lock w zgodnym zakresie (cargo update -p ... --precise).

## KRYTERIA
K1: wersje przed/po i treść advisory (patched) sprawdzone dla wszystkich Cargo.lock. K2: tylko linie podbijanych pakietów i ich wymagane zależności; major, zmiana manifestu, gra/ albo zachowania -> nie robić, zgłosić. K3: cargo metadata --locked i clippy/test --locked dla każdego zmienionego locka; node tools/cargo-locked-check.mjs; git diff --check.

## ALLOWLISTA
**/Cargo.lock poza gra*, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
