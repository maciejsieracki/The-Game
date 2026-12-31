STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-WARIANTY-20261230
GOAL: dla macierzy epoka x cywilizacja gracza x trudność x ręcznie wybrani przeciwnicy start w porcie = web (hex gracza, stolice, sloty, cywilizacje przeciwników, liczba i kolejność losowań).

ZMIANY/COMMIT: e44d6d812057e644c5c04fab3046306925afd1b2 (baza c9325479e). Różnic port/web nie znaleziono, więc kod gry (`rust-port/engine/src/**`) i `gra/` bez zmian.
- `rust-port/engine/tests/p6_d4_start_variants.rs` (nowy, 5 testów, 470 przypadków);
- `rust-port/engine/tests/p6_d4_start_variants_vectors/gen_start_variants.mjs` i `web-start-variants.json`;
- `rust-port/engine/tests/suites/{README.md,g04..g12.rs}` z `generate.py` (nowy moduł w g04 przesuwa po jednym module do kolejnych grup); `Cargo.toml` bez zmian.

MACIERZ I POKRYCIE
- `m-*`, 444 przypadki: pełny iloczyn epoka (3) x cywilizacja dostępna w epoce (8 + 14 + 15 = 37) x trudność (3) x zestaw przeciwników (4). Jedna mapa Malenki/kontynenty, seed 1234. Każda wartość każdej osi występuje z każdą wartością pozostałych, więc wszystkie pary oś-oś są ujęte.
- Zestawy przeciwników: `auto` (brak wyboru); `picked` (wybór od końca puli do limitu, przez `sanitizeAiCivSelection` weba); `one` (jeden wybór); `dirty` (surowa lista: cywilizacja gracza, cywilizacja spoza epoki, nieznane id, duplikat, więcej niż limit; kreator weba takiej nie wyśle).
- `x-*`, 18 przypadków: wyspy, pangea, ziemia, różne seedy i liczby miast-państw, trzy epoki, auto i picked.
- `c-*`, 8 przypadków: suwak cywilizacji na maksimum epoki (8, 14, 15) i 15 w epoce kamienia (gałąź `min(żądane, pula)`).
- Trudność przed pierwszym miastem web czyta przy mapie tylko dla liczby wiosek (`generator.ts:678`): wynik klastrów nie zależy od trudności (148 z 148 grup), mapa zależy (148 z 148).
- 21 różnych map, 135 różnych wyników.

WEKTORY Z PINU 07d2fbd72f758705f8e1d59cc4968027ffbafe75
- `applyMenuParams`, argumenty `generujSwiatAsync` i `buildClusterStartPlan` wycięte dosłownie z `main.ts` po kotwicach (jak w `gen_player_cluster.mjs`); źródła weba dla wektorów niezmienione.
- Drugie uruchomienie zacommitowanego generatora dało plik identyczny bajt w bajt (`cmp`).
- Wejście sprawdzane przed algorytmem: `genOpts` sesji, wymiary i skróty mapy (teren, las, rzeki, złoża, wioski).

POMIAR PRZED (kod bez zmian): port = web na 470/470 przypadków (klastry, centra, miasta, oczekujące heksy, sloty z nazwami, pełny plan startu sesji: start, właściciele AI, miasta, grupy obcych typów, zbiory dyplomacji, stolice klastrów, miasta-państwa gracza).
POMIAR PO: ten sam, bo `src/**` się nie zmienił.

LICZBA I KOLEJNOŚĆ LOSOWAŃ (pomiar jednorazowy, nie asercja testu)
- Web: `--draws` w generatorze owija `mulberry32` przy bundlowaniu. Port: tymczasowy licznik w `domain/rng.rs::Mulberry32`, po pomiarze cofnięty (`git checkout`), razem z tymczasowym testem zrzutu.
- Log na przypadek = ciąg par [seed strumienia, liczba wywołań] dla samego planu spawnu (bez generatora mapy).
- 470/470 logów identycznych; 1247 do 22357 wywołań na przypadek, do 140 segmentów, 69 różnych seedów strumieni.
- Test w repo tego nie pilnuje: port nie ma punktu odczytu licznika, a dodanie go w `src/` jest poza allowlistą bez udowodnionej różnicy.

MUTACJE (tymczasowe w `playable_map_gen.rs`, wszystkie cofnięte)
| oś | mutacja | wynik |
|---|---|---|
| epoka | sesja przekazuje `start_epoch_id: "kamien"` | 4 z 5 testów czerwone (kamień zielony, zgodnie z oczekiwaniem) |
| cywilizacja gracza | `player_typ: "rzymianie"` | 5 z 5 czerwone |
| trudność | `Hard -> Normal` w `session_web_gen_options` | 4 z 5 czerwone na `genOpts` (`c-*` ma tylko Normalny) |
| trudność | generator sesji dostaje zawsze `Normal` | 4 z 5 czerwone na skrócie wiosek mapy |
| przeciwnicy | sesja pomija wybór (`preferred = None`) | 5 z 5 czerwone |

TESTY (RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR, usunięty po bramkach)
- nowy test: 5/5, 22 s (limit 90 s), bez `#[ignore]`;
- `suite_g04` (nowy test oraz `p6_d4_player_cluster`, `p6_d4_start_hex`, `p6_d4_genopts_session`): 383 passed, 0 failed, 4 ignored (istniejące), 518 s;
- `suite_g06` (z `p6_m00_skeleton`): 372 passed, 0 failed;
- `suite_guard`: 7 passed;
- `generate.py --check`: OK; `test_generate.py`: 7 OK;
- `cargo fmt --check`: OK; `cargo clippy --all-targets -- -D warnings`: OK; `git diff --check`: OK;
- `check-new-code-en.mjs` (komenda z dispatchu): 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`, nazwa istniejącego pola portu).
- `suite_g04`/`g06` uruchomione przed złamaniem jednej linii przez `rustfmt` w nowym teście (zmiana tylko białych znaków); clippy już po niej.

UWAGI
1. Nie uruchomione: `suite_g05` i `suite_g07` do `suite_g12` (zmienił się w nich tylko przydział modułów; kompilację sprawdził clippy `--all-targets`).
2. Poza pomiarem: premie trudności po założeniu pierwszego miasta (jednostki, kolonie AI, `first_city.rs` poza allowlistą), drugi fotel hot-seat, rozmiary większe niż Malenki (mapy Standardowe i mniejsze sprawdza `p6_d4_start_hex`; tu za wolne dla limitu 90 s).
3. Obserwacja z czytania kodu, niesprawdzona uruchomieniem, poza GOAL: DTO bez `civTypesCount` daje w porcie domyślną liczbę dla mapy Standardowej (`StartGameParams::default`, `#[serde(default)]`), a w webie dla wybranego rozmiaru (`main.ts`, `applyMenuParams`). Kreator weba zawsze wysyła to pole.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
