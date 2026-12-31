# 00-dispatch — R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231

TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: ad37b028e5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-zlote, gałąź claude-wip/d5-zlote

## GOAL
Poz. 156: czas testów złotych map (w tym z D5 poz. 32) w CI silnika; skrócić bez #[ignore] i bez usuwania przypadków, z pomiarem przed/po (wall i CPU user). Bez zmian zachowania silnika.

## KRYTERIA
K1: lista testów złotych map z czasami przed. K2: po zmianie ta sama liczba przypadków i asercji; mutacja oczekiwanej wartości czerwieni. K3: suite_guard, clippy, fmt 1.100.1, git diff --check. Jeśli nie da się skrócić bez osłabienia: raport z liczbami.

## ALLOWLISTA
rust-port/engine/tests/**, rust-port/engine/Cargo.toml (tylko profil testowy), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
