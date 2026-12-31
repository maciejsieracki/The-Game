STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Brak zmian w kodzie silnika, testach i Cargo.toml (rust-port/ bez zmian względem ad37b028e5; gra/ nietknięte). Zmiany tej rundy wyłącznie w katalogu runu:
  - 16-obrona-r2.md: poprawiona liczba testów rundy 2 (35, nie 34; 6 + 19 + 5 + 5 = 35, zgodnie z 16c-pomiar-r2.tsv); dopisana korekta K1 o trzech testach p6_d4_start_city_names; doprecyzowany rozrzut ±25-30 % jako HIPOTEZA (jeden przebieg na wariant, nie zmierzony rozrzut); korekta numerów linii pozostaje (13-14 = #![allow(dead_code)], wektory 35-37, golden 38-39 w p6_d4_gen_progress.rs).
  - 14-operator-r2.md: adnotacja, że BLOKADA 5 i NASTĘPNY KROK (eskalacja do właściciela) są zastąpione przez 16-obrona-r2.md; wszystkie warianty profilu z allowlisty zostały zmierzone.
  - 16d-pomiar-start-city-r3.tsv (nowy): pomiar PRZED trzech testów p6_d4_start_city_names.
  - 18-operator-r3.md (nowy): ten raport.
  Nieśledzone 11-evaluator-r1.md i 13-final-control-r1.md nie wchodzą do commita (git add konkretnych plików, bez git add -A).
  Commit: patrz pole commit w odpowiedzi strukturalnej.
TESTY:
- Punkt 1 FC r2 (p6_d4_start_city_names, suite_slow, tests/suites/slow.rs:15-16): zbadane w pliku. `generated_map` (linie 99-106) wywołuje `generate()`; wywołania w liniach 199 (`cluster_plan_names_match_web`) i 274 (`session_start_city_names_match_web`). Trzeci test `vectors_cover_overlapping_name_pools` (linie 181-192) nie generuje mapy, to kontrola wektorów `web-start-city-names.json`, a nie zestaw złoty. Pomiar PRZED wykonany w tej rundzie na HEAD 8442250a15 (rust-port identyczny z ad37b028e5): binarka `suite_slow` zbudowana w prywatnym CARGO_TARGET_DIR (CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, toolchain 1.100.1, `--locked`, 3m 44s), uruchomienie `--exact --test-threads=1`, czas wall/user/sys z bash `time`, jeden przebieg na test:
  | test | wall s | user s | sys s | rc | passed |
  |---|---|---|---|---|---|
  | vectors_cover_overlapping_name_pools (kontrola, bez generacji) | 0,006 | 0,007 | 0,000 | 0 | tak |
  | cluster_plan_names_match_web (generuje mapy) | 37,841 | 37,793 | 0,016 | 0 | tak |
  | session_start_city_names_match_web (generuje mapy) | 78,905 | 78,448 | 0,084 | 0 | tak |
  Dane: dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16d-pomiar-start-city-r3.tsv. Wyniki są zgodne z pomiarem FC na 8442250 (wall 79,6 s i 40,3 s) w granicach rozrzutu obciążenia (load ok. 5 na 4 rdzeniach).
  Pomiar PO dla tych trzech testów nie został wykonany: kandydat profilu nie wszedł do commita, więc nie ma zmiany do zmierzenia (zgodnie z FC r2, pkt 1: „z pomiarem PRZED”).
- Liczby po korekcie (wyłącznie PRZED, base):
  - zmierzono 38 testów (35 z rundy 2 + 3 start-city); generujących mapy 34 (15 golden suite_g01/g06/slow + 17 gen_progress + 2 start-city); kontrole bez generacji 4 (golden vectors, gen_progress vectors, gen_progress rounding, start-city vectors);
  - suma PRZED 38 testów: wall 439,19 s / user 429,18 s;
  - suma PRZED 34 testów generujących mapy: wall 439,17 s / user 429,17 s;
  - suma PRZED 35 testów z rundy 2 (bez start-city): wall 322,43 s / user 312,93 s (zgodnie z 16c-pomiar-r2.tsv, suma przeliczona skryptem awk).
- Punkt 2 FC r2 (liczba 34 vs 35): poprawione w 16-obrona-r2.md (tabela, zakres wniosku, akapit PO, korekta w rundzie 3). Tabela i 16c-pomiar-r2.tsv: 35 wierszy base i 35 cand.
- Punkt 3 FC r2 (V2-V5 w 14-operator-r2.md): dopisana adnotacja przy BLOKADZIE 5 i NASTĘPNYM KROKU, że są zastąpione przez 16-obrona-r2.md (warianty V2-V5 zmierzone, eskalacja niepotrzebna).
- Punkt 4 FC r2 (rozrzut ±25-30 %): w 16-obrona-r2.md oznaczone jako HIPOTEZA z jednego przebiegu każdego wariantu, nie zmierzony rozrzut. Zawężenie wniosku do zmierzonego kandydata utrzymane.
- Punkty 5 i 6 FC r2 (PO user kandydata, nazwy linii): bez zmian, zgodnie z FC r2.
- K1 (poprawka rundy 4 na zarzuty 1 i 2 Final Control r3; ta treść zastępuje K1 z rundy 3):
  Definicja (zawężona): test złotej mapy = `#[test]`, którego domknięcie wywołań (helpery z tego samego pliku oraz moduły włączone przez `#[path]`) (a) wywołuje generator map (`generate`, `generate_map*`, `generate_session_*`, `session_generated_*`) ORAZ (b) porównuje wynik z zapisanym oczekiwaniem: plikiem golden/web/CSV/JSON (`include_str!`, `include_bytes!`, `read_to_string`), stałą hashu (fnv, `0x` + co najmniej 8 cyfr hex) albo pinem/wektorem (`golden`, `vector`, `pin`). Testy wyłącznie determinizmu, spójności dwóch przebiegów generatora, wymiarów lub mapowania etykiet nie są złotymi mapami.
  Klasyfikacja komendą (drzewo 8a326c5c3d, katalog `rust-port/engine/tests`): `python3 -I dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16f-klasyfikacja-r4.py rust-port/engine/tests` (wynik: `16f-klasyfikacja-r4.tsv`). Wynik: 4773 testów bez generatora, 22 z generatorem bez zapisanego oczekiwania, 72 złote (GOLDEN). Wykluczenia: `16f-wykluczone-r4.tsv` (11 pozycji, uzasadnienie niżej). Wszystkie 72 GOLDEN są zmierzone PRZED.
  Ograniczenie klasyfikatora i jego sprawdzenie: klasyfikator nie rozwija makr. Ręcznie sprawdzone: `web_case!` w `p6_d4_relief_seeds.rs:55-66` (20 przypadków, `assert_equal_to_web`, czyli porównanie z zapisanym web/hashem) to złote, zmierzone w 16e; `macro_rules!` w `p6_m12_spawn.rs` to tylko makro asercyjne `eq!` (testy tego pliku nie wołają generatora). Spośród 13 plików `tests/` z `macro_rules!` tylko te dwa łączą makro z generatorem.
  Pomiar PRZED nowych 34 testów (`16f-pomiar-golden-r4-PRZED.tsv`, `--exact`, `--test-threads=1`, jeden przebieg, rc=0 i passed we wszystkich 34 wierszach; baza = drzewo rust-port bez zmian od ad37b028e5):
  | binarka (CI) | testów | wall s | user s |
  |---|---|---|---|
  | parity_suite: `map_generator_golden_vector_matches_the_public_wire_contract` (parity_suite.rs:66; w CI rust-engine.yml:95, :228) | 1 | 0,003 | 0,003 |
  | suite_g06: p6_m18_b_generate (wszystkie 5) | 5 | 31,553 | 31,466 |
  | suite_g08: p6_d4_genopts_session (9) + p6_d4_player_cluster (5) | 14 | 109,469 | 109,099 |
  | suite_g10: p6_d4_land_modes (4) + p6_d4_start_hex (3) | 7 | 88,509 | 88,127 |
  | suite_g11: p6_d4_start_variants (5) + p6_d4_civ_capacity::d4_capacity_control_cells (1) | 6 | 46,757 | 46,620 |
  | suite_g12: p6_d4_rival_distance | 1 | 8,376 | 8,344 |
  | razem runda 4 | 34 | 284,667 | 283,659 |
  Łącznie zmierzone PRZED w K1: 139 testów (105 z rund 2-3 + 34 z rundy 4). Dla rundy 3 (16e, 67 testów): suma wall 377,294 s, zapisana w tekście jako 377,29 s (poprzednio 377,28 s); user 370,06 s.
  Wykluczone (generator bez zapisanego oczekiwania, nie mierzone; plik po pliku):
  - `p6_d4_civ_capacity.rs`: `d4_capacity_map_time` (:827), `d4_capacity_counts_do_not_change_map` (:851), `d4_capacity_measure` (:768), `d4_capacity_session_check` (:1015) są już oznaczone `#[ignore]`, nie biegną w CI. Pozostały test tego pliku, `d4_capacity_control_cells`, porównuje z CSV i jest zmierzony.
  - `playable_map_generation.rs`: `plan_sesji_jest_czysta_funkcja_parametrow` (dwa wywołania `generate_session_map` porównane ze sobą); `sesja_ma_wymiary_i_teren_z_generatora_dla_tego_samego_seeda` (wymiary stałe 76x52 i spójność kafelków z terenem generatora, bez wektora mapy); `stolica_to_wynik_find_best_player_start_hex_weba` (stolica porównana z wynikiem algorytmu portu liczonym na żywo, :134-151); `typ_swiata_z_kreatora_trafia_do_generatora` (różnica map pangea i wyspy oraz zgodność z `faithful()` liczonym na żywo, :162-183).
  - `session_map_features.rs`: `new_session_168x120_has_generator_rivers_in_render_dto` i `session_features_match_generator_and_render_paths_match_full_terrain` (oczekiwanie = `generate()` wywołane w tym samym teście, `expected_world` :29-40).
  - `p6_sesja_ai_a.rs`: `stan_sesji_rowna_sie_planowi_klastra_po_przesunieciu_id` (stan sesji porównany z planem liczonym na żywo z `session_generated_map`, :95-109).
  Mapowanie na CI (poza listą wykluczeń, tylko informacyjnie): `p6_d4_relief_seeds` ma własny krok (rust-engine.yml:109, :242, `test = false` w Cargo.toml:90-92); `p6_d4_biome_stats` i `p6_d4_deposit_stats` biegną w kroku `--all-targets` (rust-engine.yml:101, :234); suite_g06/g08/g10/g11/g12 i parity_suite są w CI jako cele Cargo (`[[test]]` lub grupy generowane; `autotests = false`).
- K2: nie dotyczy, bo nie zmieniono kodu testów ani asercji (rust-port bez zmian od ad37b028e5); mutacja nie była potrzebna.
- K3 (bramki z FC r2, potwierdzone na 8442250; w tej rundzie zmieniono wyłącznie dokumentację): cargo +1.100.1 clippy --locked --all-targets -- -D warnings exit 0; cargo +1.100.1 test --locked --test suite_guard 36 passed; cargo +1.100.1 fmt --all -- --check exit 0; python3 tests/suites/generate.py --check exit 0; git diff --check exit 0 (potwierdzone ponownie w tej rundzie po edycji dokumentów).
- Prywatny CARGO_TARGET_DIR (.target w worktree) usunięty po pomiarach. Worktree tematu nie usunięto.
BLOKADY:
1. Cel skrócenia nie został osiągnięty bez osłabienia testów. Jedyny zmierzony kandydat (civ-engine opt-level = 3 w profilu testowym) dał -7,1 % user dla 15 przypadków map. Wynik jest nierozstrzygnięty: jeden przebieg na wariant, współdzielone 4 rdzenie, rozrzut między przebiegami NIEZMIERZONY, więc nie wiadomo, czy -7 % to zysk, czy szum pomiaru. Kandydat odrzucony, nie wchodzi do commita (brak dowiedzionego zysku, a zmiana profilu nie była celem bez dowodu). Warianty V2 i V3 dały wyniki gorsze od bazy o ok. 24-28 % (user: V2 +27,8 %, V3 +23,9 %; wall: +26,6 %, +26,5 %); nie wnioskuję z nich o wielkości rozrzutu. Zgodnie z dispatchem: raport z liczbami.
2. Pomiar PO dla trzech testów start-city nie został wykonany (brak zmiany do zmierzenia). Pomiar PO dla 35 testów z rundy 2 zrobiono tylko dla kandydata, który został odrzucony.
3. Rozrzut między przebiegami nie jest zmierzony (tylko hipoteza). Wymaga wielokrotnych przebiegów w czystych warunkach; to zadanie techniczne, nie decyzja właściciela.
4. Zakres K1 domknięty w tej rundzie: definicja „testy złotych map” podana, 139 testów zmierzonych PRZED (105 z rund 2-3 i 34 z rundy 4) (w tym map_generator, mapgen_gen_opts, playable_mapgen_d1b, p6_d4_biome_stats, p6_d4_deposit_stats, p6_d4_relief_seeds), wyjątki nazwane z uzasadnieniem. Brak decyzji właściciela: DECISION_REQUIRED nie zgłaszam (warianty profilu z allowlisty zmierzone, próg testów nie jest zmieniany).
RUNDY: 3/10 (ten sam ID i gałąź claude-wip/d5-zlote; poprawka Final Control r2 pkt 1-6)
NASTĘPNY KROK: Evaluator r3 weryfikuje: 16d-pomiar-start-city-r3.tsv, sumy 38 testów w 16-obrona-r2.md (korekta rundy 3), adnotacje w 14-operator-r2.md, brak zmian w rust-port i Cargo.toml. Następnie Final Control r3.
DEPLOY/PUSH: NIE WYKONANO
