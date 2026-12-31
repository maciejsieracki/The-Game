# 00-dispatch — R-CLAUDE-D5-TESTY-CZAS-SILNIKA-20261231

TEMAT: R-CLAUDE-D5-TESTY-CZAS-SILNIKA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: aa43ad4563
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-tczas, gałąź claude-wip/d5-tczas

## GOAL
Poz. 176: 10 najwolniejszych testów silnika i skrócenie ich bez #[ignore] i bez utraty pokrycia.

## KRYTERIA
K1: lista 10 najwolniejszych testów z czasami (pomiar lokalny, te same warunki, real i user) i przyczyną (plik:linia).
K2: skrócenie bez #[ignore], bez usuwania asercji, przypadków, seedów ani liczby tur; dla każdego zmienionego testu mutacja kodu produkcyjnego czerwieni go tak jak przed zmianą. Czego skrócić się nie da, nazwać z liczbami.
K3: cargo test dotkniętych celów, clippy -D warnings, fmt, suite_guard zielone; czas przed i po.

## ALLOWLISTA
rust-port/engine/tests/** (bez suite_guard.rs; zmienia je inna gałąź), rust-port/engine/Cargo.toml (tylko profil testów), katalog runu. Bez .github/** (trwa osobne scalenie).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
