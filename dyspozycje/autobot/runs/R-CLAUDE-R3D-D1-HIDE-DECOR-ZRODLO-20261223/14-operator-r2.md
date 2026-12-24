# OPERATOR, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie (do przebudowy sceny).

**Wynik:** blokada z rundy 1 usunięta. Trzy testy klienta oczekują teraz zachowania weba, a bramki z dispatchu rundy 2 są zielone. Uwaga: `cargo clippy --all-targets` w kliencie jest czerwony przez kod spoza tematu (niżej).

## ZMIANY/COMMIT

Commit `c0fa2ff2c10bfef1cadbc68c1a8eb3c54a1828af`, baza rundy `45cf9820e`. Jeden plik: `rust-port/client/tests/decor_hidden_improvements.rs` (+16/−7), gotowa łatka nałożona bez zmian, tylko oczekiwania trzech wskazanych testów. Kod portu, `gra/`, silnik i DTO bez zmian w tej rundzie.

## KRYTERIA RUNDY 2

**R2-1, spełnione.** Komplet testów klienta: 239 zielonych, 0 czerwonych. Mutacje (cofnięte przez kopię pliku, `git status` czysty):

| mutacja | czerwone testy w `decor_hidden_improvements` |
|---|---|
| `DecorHiddenHexes::advance` bierze tylko zbiór klatki | wszystkie 3 zmienione testy |
| `SessionObjects` zaczyna zbiór od nowa w każdej klatce | 1 (`engine_farm_hides_the_forest_clump`) |

**R2-2, spełnione.**
- Scalenie `17d19bc72` było czyste: `git show --remerge-diff` jest pusty. Pliki kodu i testów z rundy 1 są po nim takie same jak w `d244ebec`. Lokalny wip (`017eafde0`) zawiera się w gałęzi.
- Przejrzałem wszystkie użycia zbioru w `renderer/src`, `client/src`, `view-model/src` i `src-tauri/src`. Trwały zbiór mają tylko `MapScene` (`view/frame.rs:528`) i `SessionObjects` (`session_map/objects.rs:136`), po jednym na scenę.
- Zbiór jednej klatki (`FrameInputs::decor_hidden`) czyta w kodzie produkcyjnym tylko `advance` (`view/frame.rs:598`). `map_hexes` liczy go nadal, ale wołają go tylko testy.
- Nowy kod z wip, D1-9 i D1-28+31 (`token_signs.rs`, `effects.rs`, `map_click.rs`, `state_event.rs`, `runtime.rs`) nie czyta ani nie liczy tego zbioru.

**R2-3, spełnione.** Klatki Rust porównane bajtowo z `d329edf1c`, którego klatki wyrenderowałem u siebie z osobnej kopii:

| jakość | `run.sh all` | identyczne z bazą |
|---|---|---|
| medium | rc=0, 46/46 PASS | 46/46 |
| high | rc=0, 46/46 PASS | 46/46 |

## TESTY

| bramka | wynik |
|---|---|
| renderer `fmt --check`, clippy bez cech i z gpu | czyste |
| renderer `cargo test --all-targets` | 843 zielone, 0 czerwonych, 2 ignored |
| renderer z gpu, `--test-threads=1` | 977 zielonych, 0 czerwonych, 3 ignored, 0 SKIPPED |
| src-tauri `fmt --check`, clippy `--all-targets` z gpu3d | czyste |
| src-tauri `cargo test --locked --features gpu3d --lib` | 203 zielone, 0 czerwonych, 4 ignored |
| klient `fmt --check`, `cargo test --locked` | czysty; 239 zielonych, 0 czerwonych |
| klient clippy, tylko `--test decor_hidden_improvements` | czysty |
| klient clippy `--all-targets` (poza listą bramek) | **CZERWONY**, patrz UWAGI |
| `git diff --check` | czysto |

Nie powtarzałem pomiaru kosztu klatki 168x120 ani mutacji renderera i okna z rundy 1: pliki tematu się od nich nie zmieniły.

## UWAGI

- `cargo clippy --locked --all-targets -- -D warnings` w `rust-port/client` kończy się błędem `incompatible_msrv` w `rust-port/engine/src/bridge.rs:35` (`try_update` wymaga Rust 1.95, a MSRV klienta to 1.87). Kilka testów klienta włącza ten plik przez ścieżkę. Błąd nie pochodzi z tego tematu: `rust-port/engine` jest identyczny z `d329edf1c`, a ta linia jest w repo od 2026-12-22. Ten sam krok jest w CI (zadanie `civ-client (fmt, clippy)`), więc przy tej wersji narzędzi (Rust 1.97) będzie tam czerwony. Naprawa wymaga osobnego tematu, silnik jest poza allowlistą.
- Uwaga z rundy 1 o zmianie jakości mapy w trakcie sesji (nowa scena, więc pusty zbiór) pozostaje bez zmian.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator rundy 2, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
