# W9 A r3/5 — Obrona zarzutu 1

Data: 2026-12-02
Kandydat: `eb038e48ca78d9882454f73165bdce1ac6c2f2ea` (detached)
Podstawa zarzutu: `7eae7e39f770c005f20efe87536f4df589a90c9c` i lokalny raport Evaluatora `evaluator/02-evaluator-r3.md`.
Zakres Obrony: wyłącznie `rust-port/engine/tests/p6_k5loop_wiring_b.rs`; brak zmian produkcyjnych.

## Korekta dowodu

W teście mostu dodano obserwacje przed i po dwóch odmowach/retry dla obu wyników bez obrońców:

- `NoDefendersCaptureRequested` z gotowym Taranem w rosterze;
- `NoDefendersWallIntact` bez machiny.

Dla każdej próby rzeczywisty `StepSiegeBattle` zwraca typed `NoActiveBattle`. Po odmowie i po kroku stan mapy oraz gotowe machiny pozostają równe snapshotowi. `SaveGame` przed i po sekwencji daje identyczny tekst, a pole `playable.siegeBattlesStarted` pozostaje `0`. Zachowano przypadki: machina poza rosterem, obca machina, brak machiny, gotowa machina i dotychczasowe asercje stanu.

## Weryfikacja

| Bramka | Komenda | Exit | Wynik | SHA-256 logu |
|---|---|---:|---|---|
| format | `cargo fmt --all -- --check` | 0 | pass | `ae83a3ae13d7b3bd00ee127bc7bdb3a9fa0a2ca71b3490011b0c284069ed243f` |
| celowany | `cargo test --offline --locked --test p6_k5loop_wiring_b puste_miasto_kwalifikuje_machiny_z_faktycznego_rosteru_przez_most -- --exact` | 0 | 1 passed | `98c5b5be428ce0c027be969a679ff5c5fb72b2454634c9a0425f40edaf66f4d1` |
| cała binarka | `cargo test --offline --locked --test p6_k5loop_wiring_b` | 0 | 16 passed | `7d420896d3aaf03ec6cffc746e1d1ddb3b6cb705b99ae2ef05abdfd833b65c34` |
| Clippy | `cargo clippy --offline --locked --all-targets -- -D warnings` | 0 | pass | `112211892b1a7251ade035d006c03699c56ab7a14542c35afd18a48dc1c251a9` |

Standalone `rustfmt --edition 2021 --check` i `git diff --check` również przechodzą. Toolchain: cargo 1.97.0 (`c980f4866`), rustc 1.97.0 (`2d8144b78`). Ustawienia: `CARGO_BUILD_JOBS=2`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_INCREMENTAL=0`, `CARGO_HTTP_MULTIPLEXING=false`, dedykowane Cargo home i target z katalogu `w9-a-r3-artifacts`.

## Zakres i zachowanie wcześniejszego dowodu

`git diff --name-only` wskazuje wyłącznie `rust-port/engine/tests/p6_k5loop_wiring_b.rs` (`65` dodanych i `3` usunięte linie). Diff poza tym plikiem jest pusty (exit 0). Produkcyjny `siege_battle_apply.rs` nadal ma blob `b832cd36113f004689717e2bb379412b046ff134`, taki sam jak bazowy kandydat. Pozostałe tracked pliki nie zmieniły się, więc wcześniejszy pełny dowód 4,440 passed / 0 failed / 1 ignored na tym kandydacie pozostaje nienaruszony. Pełnej powtórki wszystkich 563 targetów nie uruchamiano; decyzja o niej pozostaje osobna po ocenie zakresu test-only.

Patch: `operator-diff.patch`, SHA-256 `b6e656143872fe730d044d2e3db2157abe966a2ef5c728f1148bf552ff621743`.
