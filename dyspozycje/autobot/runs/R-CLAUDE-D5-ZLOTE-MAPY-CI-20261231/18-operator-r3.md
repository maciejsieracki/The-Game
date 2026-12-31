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
- K1 (zarzut 1 Evaluatora r3, PRZYJMUJĘ): definicja zakresu „testy złotych map” = każdy test silnika, który generuje mapę generatora albo porównuje jej twarde hashe/wektory (golden). Przeszukanie `grep -li golden tests/*.rs`: pliki p4_1h_move_model.rs, p4_1h_move_q6.rs, p4_1j_planned_march_state.rs, parity_suite.rs, view_overlays_siege_wonder_save.rs zawierają „golden” tylko dla stanu zapisu/ruchu (serde, bajty JSON), bez mapy generatora, więc są poza zakresem (uzasadnienie: brak generacji mapy i brak hashy mapy).
  Zmierzone PRZED (base = HEAD ad37b028e5 / 8442250a15, bez zmian w kodzie, `--exact`, `--test-threads=1`, jeden przebieg na test; dane: `16e-pomiar-mapgen-r3.tsv`, wszystkie 67 testów rc=0, passed=True):
  | binarka (CI) | testów | wall s | user s | gdzie w CI |
  |---|---|---|---|---|
  | suite_g11: map_generator (6) + mapgen_gen_opts (6) | 12 | 0,37 | 0,35 | krok główny `--all-targets` (grupa g11) |
  | suite_g04: playable_mapgen_d1b (9) | 9 | 31,08 | 30,46 | krok główny (grupa g04) |
  | p6_d4_biome_stats (17) | 17 | 43,16 | 41,94 | krok główny: standalone `[[test]]` bez `test = false` (Cargo.toml:81-82) |
  | p6_d4_deposit_stats (5) | 5 | 33,25 | 32,60 | krok główny: standalone, bez `test = false` (Cargo.toml:85-86) |
  | p6_d4_relief_seeds (24, w tym 3 testy rand_* i 1 kontrola wektorów) | 24 | 269,42 | 264,71 | własny krok CI `--test p6_d4_relief_seeds` (rust-engine.yml:109, 242); `test = false` (Cargo.toml:90-92) |
  Suma nowo zmierzonych: 67 testów, wall 377,28 s / user 370,06 s. Uwaga: relief_seeds zmierzono 269 s, a generate.py podaje 230 s (pomiar z 2026-12-24, inne obciążenie); to różnica warunków, nie zmiana kodu.
  Łącznie z poprzednimi pomiarami: 105 testów PRZED (38 z rund 2-3 + 67 powyżej); kontrole bez generacji są nazwane wprost.
  Mapowanie na CI (zarzut 1, drugie pytanie): `p6_d4_relief_seeds` ma własny krok (rust-engine.yml:109 i 242, `cargo test --test suite_slow --test p6_d4_relief_seeds`); `p6_d4_biome_stats` i `p6_d4_deposit_stats` biegną w kroku głównym `cargo test --all-targets` (rust-engine.yml:101 i 234), bo nie mają `test = false`.
- K2: nie dotyczy, bo nie zmieniono kodu testów ani asercji (rust-port bez zmian od ad37b028e5); mutacja nie była potrzebna.
- K3 (bramki z FC r2, potwierdzone na 8442250; w tej rundzie zmieniono wyłącznie dokumentację): cargo +1.100.1 clippy --locked --all-targets -- -D warnings exit 0; cargo +1.100.1 test --locked --test suite_guard 36 passed; cargo +1.100.1 fmt --all -- --check exit 0; python3 tests/suites/generate.py --check exit 0; git diff --check exit 0 (potwierdzone ponownie w tej rundzie po edycji dokumentów).
- Prywatny CARGO_TARGET_DIR (.target w worktree) usunięty po pomiarach. Worktree tematu nie usunięto.
BLOKADY:
1. Cel skrócenia nie został osiągnięty bez osłabienia testów. Jedyny zmierzony kandydat (civ-engine opt-level = 3 w profilu testowym) dał -7,1 % user dla 15 przypadków map. Wynik jest nierozstrzygnięty: jeden przebieg na wariant, współdzielone 4 rdzenie, rozrzut między przebiegami NIEZMIERZONY, więc nie wiadomo, czy -7 % to zysk, czy szum pomiaru. Kandydat odrzucony, nie wchodzi do commita (brak dowiedzionego zysku, a zmiana profilu nie była celem bez dowodu). Warianty V2 i V3 dały wyniki gorsze od bazy o ok. 25-30 %; nie wnioskuję z nich o wielkości rozrzutu. Zgodnie z dispatchem: raport z liczbami.
2. Pomiar PO dla trzech testów start-city nie został wykonany (brak zmiany do zmierzenia). Pomiar PO dla 35 testów z rundy 2 zrobiono tylko dla kandydata, który został odrzucony.
3. Rozrzut między przebiegami nie jest zmierzony (tylko hipoteza). Wymaga wielokrotnych przebiegów w czystych warunkach; to zadanie techniczne, nie decyzja właściciela.
4. Zakres K1 domknięty w tej rundzie: definicja „testy złotych map” podana, 105 testów zmierzonych PRZED (w tym map_generator, mapgen_gen_opts, playable_mapgen_d1b, p6_d4_biome_stats, p6_d4_deposit_stats, p6_d4_relief_seeds), wyjątki nazwane z uzasadnieniem. Brak decyzji właściciela: DECISION_REQUIRED nie zgłaszam (warianty profilu z allowlisty zmierzone, próg testów nie jest zmieniany).
RUNDY: 3/10 (ten sam ID i gałąź claude-wip/d5-zlote; poprawka Final Control r2 pkt 1-6)
NASTĘPNY KROK: Evaluator r3 weryfikuje: 16d-pomiar-start-city-r3.tsv, sumy 38 testów w 16-obrona-r2.md (korekta rundy 3), adnotacje w 14-operator-r2.md, brak zmian w rust-port i Cargo.toml. Następnie Final Control r3.
DEPLOY/PUSH: NIE WYKONANO
