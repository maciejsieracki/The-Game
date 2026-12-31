# 00-dispatch — R-CLAUDE-D5-CI-WINDOWS-CHUNKS-20261231

TEMAT: R-CLAUDE-D5-CI-WINDOWS-CHUNKS-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 11e9d4f7a3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-winch, gałąź claude-wip/d5-winch

## GOAL
Poz. 147: po integracji D5-59 sprawdzić w CI Windows gałęzie cfg(windows) niezmierzone w D5-59. Tylko odczyt gh api (bez rerunów). Najpierw potwierdzić, czy claude-d5-chunks-fc jest już w wip (merge-base --is-ancestor).

## KRYTERIA
K1: SHA integracji; przebiegi Windows (Rust engine parity, Tauri Windows cargo check) z wynikiem i id. K2: czerwone -> linia logu i właściciel; brak zakończonego przebiegu -> jasno napisać. K3: lista miejsc cfg(windows) dotkniętych D5-59 (git diff) i czy któryś job je kompiluje.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
