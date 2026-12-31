STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-WARIANTY-20261230
GOAL: dla macierzy epoka x cywilizacja gracza x trudność x ręcznie wybrani przeciwnicy start w porcie = web (hex gracza, stolice, sloty, cywilizacje przeciwników, liczba i kolejność losowań).

ZMIANY/COMMIT: 0ad87faabda5318c0ed32d049fa3882cd4bd0f03 (poprawka, baza 60697ba86536093289dacfddb580bee5fe2c8cae). Zmieniony tylko komentarz nagłówkowy `rust-port/engine/tests/p6_d4_start_variants.rs` (kod testu, wektory, `src/**` i `gra/` bez zmian). Osobny commit dodaje raporty `11-evaluator-r1.md` i `12-obrona-r1.md`.

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ — zdanie o jedynym miejscu czytania trudności przed pierwszym miastem było nieprawdziwe: pin `gra/src/main.ts:44381` ustawia `startRevealRadius = startRevealRadiusForDifficulty(diff)`, a `isInStartReveal` (`main.ts:12886-12895`) przekazuje go do `computeHexInStartReveal` razem z `isAwaitingFirstPlayerCity()`; port ma to w `domain/playable.rs` (`PlayableFogSession::for_new_game`), a test `promien_startu_z_trudnosci_wg_pinu` w `p4_364_bridge_layers.rs:153` sprawdza promienie 10/8/5. Poprawione w `p6_d4_start_variants.rs:11-15`: "Of the results compared here, the map depends on the difficulty (village count of the generator, `generator.ts:678`); the spawn plan and the session start plan do not. The start reveal radius also depends on it (`main.ts:44381`, used before the first city at `:12886-12895`) and is outside this test." Niezależność planów potwierdzona na wektorach: 148 ze 148 grup (epoka, cywilizacja, zestaw) ma ten sam `result` dla trzech trudności; skrót wiosek ma w każdej 3 różne wartości, a pozostałe skróty mapy są takie same.
2. PRZYJMUJĘ — policzone z `web-start-variants.json`: przypadki `dirty` z cywilizacją spoza puli epoki to kamień 24 z 24, brąz 42 z 42, żelazo 0 z 45 (pula 15 z 15). Poprawione w `p6_d4_start_variants.rs:8-9`: "a civ outside the epoch pool (stone and bronze only: the iron pool is the whole roster)".

TESTY (po poprawce; RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR, usunięty po bramkach)
- `cargo test --locked --test suite_g04 p6_d4_start_variants`: 5 passed, 0 failed (382 odfiltrowane), 23,49 s;
- `cargo fmt --check`: OK;
- `cargo clippy --locked --test suite_g04 -- -D warnings`: OK;
- `git diff --check`: OK;
- `check-new-code-en.mjs` (komenda z dispatchu): 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`, istniejące pole portu);
- nie powtarzałem pełnych `suite_g04`, `suite_g06`, `suite_guard` ani `generate.py`: zmiana dotyczy tylko linii `//!`; wyniki sprzed poprawki są w `11-evaluator-r1.md`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
