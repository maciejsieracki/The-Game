# 00-dispatch — R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231

TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 042e469dbd
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rejestr-rust, gałąź claude-wip/d5-rejestr-rust

## GOAL
Poz. 149: wpisy do dyspozycje/rust-port/REJESTR-RUST.md: MSRV renderera (plik wpis-REJESTR-RUST.md w runie R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230, szukaj na gałęziach rust-port-wip/claude-d5-msrv-no-run-fc) i wyłączenie 3D na macOS (run R-CLAUDE-P4-3D-DOMYSLNIE).

## KRYTERIA
K1: oba wpisy w formacie pliku, każde twierdzenie z plik:linia lub SHA sprawdzonym komendą (git merge-base --is-ancestor dla "scalone"). K2: tylko dopisanie, bez zmian istniejących wpisów. K3: git diff --check.

## ALLOWLISTA
dyspozycje/rust-port/REJESTR-RUST.md, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5: decyzja orkiestratora (2026-12-31)
Wariant A: REJESTR-RUST.md wchodzi na wip jako kopia z claude/rust-sivvrn@92945f2e22 plus 14 linii z dwoma wpisami. Status "nowy plik" w diffie jest zamierzony; zarzut o K2 zamknięty. Od scalenia kanoniczny jest plik na wip.
