STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230
GOAL: Port upraszcza dekor i rzeki przy tych samych progach liczby heksów co web i pilnuje tego stała kontrola.
RUNDY: 1/10 (Obrona po ocenie FAIL na 966145de9)

## Wynik w skrócie

Wszystkie 4 zarzuty przyjęte i poprawione; `rust-port/renderer/src` bez zmian.
Paczka 128 zamiast 32 jest teraz pilnowana przez test danych, a wartości decymacji przez asercję opcji.
Trzy rzeczy pozostają bez kontroli, bo nie zmieniają geometrii na siatce heksów: podłączenie decymacji do wstęg, dedup ujść i `scene_build_fast`. Są zapisane w `tests/fixtures/large_maps/README.md`.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. `large_map` dostaje rodzaj rzek bocznych jako parametr: test danych bierze `Medium` (`tests/large_map_simplify.rs`, `case_map`), sceny zostają przy `Tributary` / `Short` (`tests/gpu_web_compare.rs`). `vectors.json` wygenerowane od nowa przez `gen.mjs` z `buildScene` pinu, sha256 `10cce39976f66033ad85898d121033bf86b966342ef56b7c47afaef6f1ad2a5b` (wpisany w README). Meshe lądowe 31999 / 32000: 4 / 3, co jest asercją w `each_threshold_changes_what_the_web_draws`. Negatyw 128 na 32: baza rc 0, mutacja rc 101 (`high_32000 rivers` i `land_river_options_are_the_web_ones`). Mapy scen bez zmian: 6 klatek `rust.png` identycznych bajtowo z 966145de9 w medium i high.
2. PRZYJMUJĘ. Komentarz modułu `tests/fixtures/large_maps/mod.rs` opisuje teraz, co sprawdza test danych (paczka), czego nie sprawdzają sceny (rzeki `tributary` / `short` się nie rysują) i że decymacja niczego nie usuwa.
3. PRZYJMUJĘ. Nowy test `land_river_options_are_the_web_ones` porównuje `scene_land_river_opts` z literałami `scene.ts:2905-2912` (128, `R*0.10`, `R*0.065`; bez opcji 32 i brak decymacji). Mutacje 0.10 na 0.065, 0.065 na 0.05, decymacja `None` i paczka 32: wszystkie rc 101. Dedupu i `scene_build_fast` nie da się sprawdzić geometrią. Jednorazowy pomiar (tymczasowy test, usunięty) po wszystkich ścieżkach 2-8 sąsiednich heksów, także z wodą: najmniejszy odstęp punktów wstęgi lądowej 0.2598 R (13 418 940 odcinków) przy decymacji najwyżej 0.10 R, a łańcucha ujścia 0.0600 R (3 839 496 odcinków) przy dedupie najwyżej 0.045 R. Mutacje `scene_build_fast: false` i dedup `R*0.02` dają rc 0, zgodnie z zapisem w README („What no check sees").
4. PRZYJMUJĘ. `tools/web_compare/README.md`: zdanie zastąpione. Pisze, które mutacje czerwienią też sceny, a że 3000 na 3001, 32000 na 31999 i paczkę 32 łapie tylko test danych.

## Negatywy (test danych na nowych wektorach, każda mutacja cofnięta z kopii; `git diff src` pusty)

| mutacja | rc | co czerwone |
|---|---|---|
| baza | 0 | - |
| paczka 128 na 32 | 101 | `high_32000 rivers`, opcje |
| 0.10 na 0.065 | 101 | opcje |
| 0.065 na 0.05 | 101 | opcje |
| decymacja `None` | 101 | opcje |
| 8000 na 8001 | 101 | `high_8001` |
| 8000 na 7999 | 101 | `high_8000` |
| 3000 na 3001 | 101 | `medium_3001` |
| 3000 na 2999 | 101 | `medium_3000` |
| 32000 na 32001 | 101 | `high_32000 rivers` |
| 32000 na 31999 | 101 | `high_31999 rivers` |
| `robloxLite` wyłączone | 101 | 3001, 8001, 31999, 32000 |
| szybki tor rzek wyłączony | 101 | `high_32000 rivers` |
| `scene_build_fast: false` | 0 | nic (niepilnowane, opisane) |
| dedup ujść `R*0.02` | 0 | nic (niepilnowane, opisane) |

Negatywów scen nie powtarzałem: mapy scen i `src` są bez zmian, a klatki identyczne; obowiązują wyniki z `10-operator-r1.md` i `11-evaluator-r1.md`.

## Uwagi

- Port w teście danych bierze trasy z `fixture::render_paths`, które naśladuje tylko trasy `main`. Sześć map danych zgadza się z webem bit w bit (także z rzekami `medium`), inne mapy nie muszą. Zapisane w README.
- Kryterium 3 dla dedupu i `scene_build_fast` nie ma czerwonego negatywu, bo ich wyłączenie nie zmienia tego, co się rysuje.
- Kolejność rysowania nieprzezroczystych meshy (`src/gpu/draw.rs`) pozostaje poza tematem, do decyzji orkiestratora.

ZMIANY/COMMIT: 38a9f1496cc544438993d245bd8e03b59681eb8b (gałąź claude-wip/d1-mapa-duza, na 966145de9).
- `rust-port/renderer/tests/fixtures/large_maps/{mod.rs,README.md,vectors.json}`
- `rust-port/renderer/tests/large_map_simplify.rs`, `tests/gpu_web_compare.rs`
- `rust-port/renderer/tools/web_compare/README.md`

TESTY (lokalnie, lavapipe / SwiftShader):
- `cargo test --locked --all-targets`: rc 0, 857/0 (przed: 856/0).
- `cargo test --locked --all-targets --features gpu -- --test-threads=1`: rc 0, 1001/0, 0 SKIPPED (przed: 1000/0).
- `cargo +1.100.1 clippy -D warnings` (bez cech i z gpu), `fmt --check`, `cargo +1.88 check --features gpu`: rc 0.
- `run.sh`, 6 scen dużych map, medium i high: rc 0, klatki identyczne bajtowo z bazą 966145de9. Pełnego `run.sh all` nie powtarzałem (w `gpu_web_compare.rs` zmieniło się tylko wywołanie `large_map`).
- `actionlint` rc 0, `check-web-compare-high.mjs` 67/67, `i18n` kod-en 0 trafień (2 ostrzeżenia o wariancie `Brak`), `rust-testy-po-lint` 0 naruszeń, `cargo-locked-check`, `rust-lint-coverage`, `msrv-spojnosc`, `web-compare-pin.test` zielone, `git diff --check fd154cdf9` rc 0.
- Nie uruchomione: src-tauri i client (bez zmian), `bramki-przed-push.mjs` w całości, CI, aplikacja natywna.

BLOKADY: brak.
NASTĘPNY KROK: ponowna ocena Evaluatora.
DEPLOY/PUSH: NIE WYKONANO
