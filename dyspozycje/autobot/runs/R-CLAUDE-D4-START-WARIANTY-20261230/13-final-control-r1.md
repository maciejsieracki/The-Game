STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-WARIANTY-20261230
GOAL: start nowej gry w porcie = web (pin 07d2fbd72) dla macierzy epoka x cywilizacja gracza x trudność x ręcznie wybrani przeciwnicy: hex gracza, stolice, sloty, cywilizacje przeciwników, liczba i kolejność losowań.
ZMIANY/COMMIT: stan oceniany 43701009bf804952353c22854e6af11ce3ec7a41, merge-base z bazą c9325479e = c9325479e. Zakres: nowy tests/p6_d4_start_variants.rs, katalog _vectors (generator i JSON), tests/suites/** (generate.py), raporty runu. Diff rust-port/engine/src i Cargo.toml: 0 linii. Całość w allowliście. Final Control nie commitował i nie poprawiał kodu.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

1. NAPRAW (zarzut zasadny; poprawka już jest w 0ad87faab, nic więcej do zrobienia).
   - Pin, main.ts:44381: `startRevealRadius = startRevealRadiusForDifficulty(diff);`.
   - Pin, main.ts:12886-12895: `isInStartReveal` przekazuje `isAwaitingFirstPlayerCity()` i `startRevealRadius`. Trudność jest więc czytana przed pierwszym miastem poza mapą.
   - Pin, generator.ts:678: `targetVillageHutCount(startCityCount, genOpts?.difficulty ?? 'normal')`.
   - Port: playable.rs:1836-1844 (`PlayableFogSession::for_new_game`), tests/p4_364_bridge_layers.rs:153 (promienie 10 / 8 / 5).
   - Nowy tekst nagłówka (p6_d4_start_variants.rs:11-15) jest prawdziwy. Policzone z wektorów: 148/148 grup (epoka, cywilizacja, zestaw) ma ten sam `result` dla trzech trudności, a z pięciu skrótów mapy różni się tylko `village` (3 wartości).
2. NAPRAW (zarzut zasadny; poprawka już jest w 0ad87faab, nic więcej do zrobienia).
   - Policzone z web-start-variants.json i civs.json pinu (roster 15): dirty z cywilizacją spoza puli epoki to kamień 24/24, brąz 42/42, żelazo 0/45. Pule: 8, 14, 15.
   - Pozostałe składniki zestawu dirty (cywilizacja gracza, nieznane id, duplikat, ponad limit) występują we wszystkich 111 przypadkach dirty.
   - Nowy tekst (p6_d4_start_variants.rs:8-9) "stone and bronze only: the iron pool is the whole roster" jest prawdziwy.

## Kryteria końca (K1), zmierzone na 43701009b

Dispatch nie ma dopisków rund poza rundą 1.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Macierz opisana z uzasadnieniem, każda wartość każdej osi, pary oś-oś z różnymi gałęziami | Skrypt Python na web-start-variants.json: 470 przypadków = 444 `m-` + 18 `x-` + 8 `c-`; 444 unikalne krotki = pełny iloczyn (8+14+15) x 3 trudności x 4 zestawy (w tym 3 ręczne); uzasadnienie w nagłówku testu, linie 4-19 | spełnione |
| 2. Wektory z uruchomionego kodu pinu; identyczna mapa sprawdzona przed algorytmem | `git archive 07d2fbd72 gra/src gra/data`, esbuild we własnym katalogu, `node gen_start_variants.mjs`: 470 przypadków, 21 map, 135 wyników; `cmp` z plikiem w repo: identyczne (sha256 12e315c4...). W `check()` asercje genOpts, rozmiaru i pięciu skrótów mapy stoją przed porównaniem planu | spełnione |
| 3. Port = web na wszystkich wektorach; brak różnicy = brak zmian kodu gry | `cargo test --locked --test suite_g04 p6_d4_start_variants::`: 5 passed (liczby przypadków asertowane: 96+168+180+18+8 = 470), 22 s; `git diff c9325479e..HEAD -- rust-port/engine/src rust-port/engine/Cargo.toml`: 0 linii | spełnione |
| 4. Nowy test; mutacja co najmniej po jednej na oś czerwieni test | Cztery mutacje w src portu, każda osobno, po każdej `git checkout`. Epoka (`start_epoch_id` -> None w `build_cluster_spawn_plan`): exit 101, 3/5 czerwone. Cywilizacja gracza (`egipt` -> `rzymianie`): 4/5 czerwone. Trudność (mnożnik chatek zawsze Normal, villages.rs): 4/5 czerwone na asercji mapy. Przeciwnicy (`preferred_civ_ids` -> None): 5/5 czerwone | spełnione |
| 5. Zielone p6_d4_player_cluster, p6_d4_start_hex, p6_d4_genopts_session | `cargo test --locked --test suite_g04 <moduł>::`: 5/5 (44 s), 3/3 (38 s), 11/11 (26 s) | spełnione |

Kryteriów niemierzalnych brak.

## GOAL: liczba i kolejność losowań

Zapisany w repo test tego nie porównuje (tryb `--draws` generatora zapisuje tylko stronę web). Zmierzyłem to jednorazowo: `--draws` na pinie oraz tymczasowy licznik w `domain/rng.rs` portu, pary [ziarno strumienia, liczba wywołań] dla planu klastra. Wynik: 470/470 sekwencji identycznych, 0 różnych. Web w kodzie klastra używa wyłącznie `mulberry32` z gen-helpers, port wyłącznie `rng::Mulberry32`. Instrumentacja została cofnięta.

## TESTY (bramki, toolchain 1.100.1)

- suite_g04 pełne: 383 passed, 0 failed, 4 ignored (962 s).
- suite_g06 (z p6_m00_skeleton): 372 passed, 0 failed.
- suite_guard: 7 passed.
- `python3 tests/suites/generate.py`: "zapisano 0 plików", drzewo bez zmian.
- `cargo fmt --check`: OK. `cargo clippy --locked --all-targets -- -D warnings`: OK.
- `git diff --check c9325479e..HEAD`: OK.
- check-new-code-en (`--mode error`): 0 trafień, 1 ostrzeżenie (p6_d4_start_variants.rs:205, `.miasta`, czyli nazwa istniejącego pola portu; nie blokuje).
- Nowy test 22 s (limit 90 s), bez `#[ignore]`.
- Środowisko: jedno budowanie mutacji zostało zabite z braku pamięci (SIGKILL rustc). Powtórzone z CARGO_BUILD_JOBS=1 dało wynik podany w tabeli.

## Uwagi (nie wymagają poprawki przed integracją)

- Liczba i kolejność losowań są zgodne na dzień kontroli, ale żadna asercja w repo tego nie pilnuje. Zgodność 470 wyników chroni to tylko pośrednio.
- Gałąź origin/rust-port-wip/civ3-claude-20261220 przesunęła się od bazy (cfc5afdeb, m.in. D4-30: first_city.rs i tests/suites/**). Przy integracji trzeba wygenerować suites na nowo przez generate.py (nie scalać ręcznie) i powtórzyć nowy test na scalonym stanie. Tego Final Control nie mierzył.

BLOKADY: brak
NASTĘPNY KROK: push -fc przez kierownika, potem integracja orkiestratora. Obrona nie jest potrzebna.

Sprzątanie: własny worktree fc, katalog roboczy i CARGO_TARGET_DIR usunięte; procesów w tle brak.
