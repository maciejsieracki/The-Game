TEMAT: R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/medium (praca nie-3D)

## WYZWALACZ
Pozycja 43 sekcji D4 w ZADANIA-DZIALOW.md.

## KONTEKST
Pin webu 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Przy starcie w późniejszej epoce technologie wcześniejszych epok dostaje tylko człowiek (rust-port/engine/src/domain/playable.rs ok. 2110-2117); web daje je każdemu AI (gra/src/main.ts:2582-2594), także rywalom i miastom powstającym po pierwszym mieście.

## GOAL
Każdy AI (rywale i miasta-państwa, także powstające po pierwszym mieście) dostaje przy starcie w późniejszej epoce technologie wcześniejszych epok jak w webie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Najpierw web: komu i kiedy, z plik:linia (pin).
2. Zbiór technologii każdego właściciela = web dla każdej epoki startu (wektory z uruchomionego kodu pinu albo dane z pinu z uzasadnieniem).
3. Sejw round-trip zachowuje technologie AI; start w epoce kamienia bez zmian.
4. Mutacja (usunięcie nadania dla AI) czerwieni test.

## ALLOWLISTA
rust-port/engine/src/domain/playable.rs i pliki domain/** bezpośrednio potrzebne (uzasadnić); rust-port/engine/tests/p6_d4_ai_start_techs*; tests/suites/** i Cargo.toml tylko z generate.py; dyspozycje/autobot/runs/R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231/**.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-ai-techy, gałąź claude-wip/d4-ai-techy, baza 8db43d0c2c. Inne tematy działają równolegle; nie dotykaj ich plików ani procesów. Procesy tylko po własnym PID; bez pkill, killall, kill po wzorcu. Mało pamięci (4 rdzenie, 15 GB bez swapu): CARGO_BUILD_JOBS=1, jeden ciężki pomiar naraz. Commit po każdym etapie. Na końcu etapu bez procesów w tle i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowe testy, pełne cargo test silnika, client i view-model, generate.py, cargo fmt --check, clippy -D warnings, git diff --check, diff = allowlista. W gra/ bez build i dev. KOD-EN: komentarze i nazwy testów po angielsku, dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Limit 10 rund.
