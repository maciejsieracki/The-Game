STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: mapa portu identyczna z mapą webu (pin 07d2fbd72) także na seedach zgłoszonych jako rozbieżne, udowodniona testem z tymi seedami. Runda 3: znacznik generatora 1 zamrożony (dawny strumień dokładnego u32), znacznik 2 na strumieniu webu, szybki test strumienia wokół wywołania 4917759, przegląd innych miejsc portu zastępujących mulberry32.

ZMIANY/COMMIT: commit na gałęzi claude-wip/d4-relief-seedy w worktree /tmp/claude-0/s/130721666475/scratchpad/wt-relief-seedy (SHA: pole `commit` w StructuredOutput). Diff rundy 3 względem HEAD (d9d583357) to trzy pliki z allowlisty oraz ten raport:
- rust-port/engine/src/domain/mapgen/generate.rs (allowlista): `GenRng` trzyma `RandStream::Exact(map_generator::Mulberry32)` albo `RandStream::Web(WebMulberry32)`. `GenRng::new` (strumień webu, znacznik 2, `generate`) i nowy `GenRng::new_exact` (dokładne u32 sprzed rundy 2, znacznik 1, `generate_keeping_deleted_deposits`). `GenVariant { Current, KeepingDeletedDeposits }` wiąże strumień z flagą `sync_deleted_deposits`, więc oba wybory są w jednym miejscu. `generate_until_coast` zachowuje publiczną sygnaturę (używa `Current`). Dodany moduł `#[cfg(test)]` z testem wiązania wariantów.
- rust-port/engine/tests/p6_d4_relief_seeds.rs (allowlista): trzy nowe testy strumienia (opisane niżej).
- rust-port/engine/tests/p6_d4_relief_seeds_vectors/rand-1548-window.txt (nowy, allowlista `p6_d4_relief_seeds_vectors/**`): 101 wierszy, wywołania 4917700..4917800 z kolumnami web i port (dokładne u32), przepisane z r2-evidence.
- dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/18-operator-r3.md (ten raport).
Nie zmieniano gra/, plików playable*.rs, map_generator.rs ani innych plików mapgen. Diff rundy 3 nie dotyka cluster_compute.rs; ta zmiana względem bazy 950d8474 pochodzi z commitu 34dd27207 innego tematu (NAZWY-MIAST-KLASTER), wniesionego przez merge wip.
Po zgłoszeniu zmiany pliku generate.rs na dysku sprawdzono diff: zawiera wyłącznie opisane edycje tej rundy. Sam plik nie został cofnięty.

Znacznik 0 nie korzysta z GenRng: `generate_map_opts` (map_generator.rs:389, własny `Mulberry32::new(effective_seed)` na linii 407). GenRng jest tworzony tylko w generate.rs (prepare_and_classify), a znacznik 0 nie wchodzi do `mapgen::generate`.

TESTY:
- Punkt 2 (zamrożenie znacznika 1, dowód przed/po progu bez liczenia mapy): test `rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it` liczy oba strumienie dla seeda 1548 do wywołania 4917859 i sprawdza, że pierwsza różnica jest dokładnie w 4917759 (zgodność dla 1..4917758). Test jednostkowy `each_marker_variant_picks_its_rand_stream_and_deposit_sync` (lib) sprawdza, że znacznik 2 dostaje `RandStream::Web`, znacznik 1 `RandStream::Exact`, a tylko znacznik 2 synchronizuje nazwy skasowanych złóż. Wynik: ok, ok.
- Punkt 3 (szybki test strumienia wokół 4917759): `rand_web_stream_1548_matches_the_web_around_call_4917759` (GenRng::new vs kolumna web, 101 wywołań, przed/w punkcie/po) oraz `rand_exact_stream_1548_matches_the_marker_1_stream_around_call_4917759` (GenRng::new_exact vs kolumna portu sprzed poprawki). Wynik: 3/3 ok, 0.25 s.
- Uwaga do porównania: dowody r2 zapisują wartości z 17 miejscami po przecinku, a nie z 17 cyframi znaczącymi. Poniżej 0,1 to tylko 16 cyfr, więc parsowanie do f64 daje rozjazd o 1 ULP (np. wywołanie 4917705: 0.01811756798997521). Testy porównują więc tekst `format!("{value:.17}")` z plikiem. Ta sama wartość, bez osłabienia asercji. Rozjazd wykryto podczas tej rundy i naprawiono w teście, nie w kodzie.
- Regresja (kryterium 6 rundy 2 i zestaw z dispatchu), wszystkie RC=0:
  - p6_d4_relief_seeds 24/24 (suite 239 s; obejmuje mapę 1548; r2 zmierzyło ją osobno na 183 s, ścieżka webowa bez zmian),
  - p6_d4_golden_maps 6/6, p6_d4_golden_maps_108x74 5/5,
  - p6_d4_genopts_session 11/11 (znaczniki 0 i 1 bez zmian map, w tym `old_markers_regenerate_the_maps_from_before_the_change` i `marker_1_save_affected_by_deposit_deletion_keeps_its_map`),
  - p6_m18_a_generate 4/4, p6_m18_b_generate 5/5,
  - p6_m05a_cover 6/6, p6_m05a_masses 8/8, p6_m05a_relief 3/3, p6_m05a_tables 10/10,
  - p6_m05b_grow 3/3, p6_m05b_helpers 3/3, p6_m05b_tables 5/5,
  - p6_m00_skeleton 5/5.
- `cargo fmt --check`: rc=0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): rc=0.
- `git diff --check`: rc=0.
- Bramki uruchomione sekwencyjnie (jeden proces cargo naraz, CARGO_BUILD_JOBS=2). Katalog `.target` tego worktree usunięto po bramkach. Nie zatrzymywano żadnych procesów (własnych nie zostało; cudze procesy cargo z innych tematów nie były dotykane).

Punkt 4 (inne miejsca portu zastępujące mulberry32 webu, tylko raport). Jedyny mulberry32 webu bez zawijania stanu to gen-helpers.ts:57-64 (`s += 0x6d2b79f5` bez `>>> 0`). Inne PRNG webu zawijają stan (`| 0`, `>>> 0`: battle-terrain.ts:90, culture-religion.ts:978, civ-roster.ts:13, villages.ts:93). Ich odpowiedniki w porcie nie mają problemu progu. Odpowiedniki mulberry32 z gen-helpers.ts w porcie (szacunki z kodu, nie pomiary; liczby dla typowych map Malenki 76x52 i największego 168x120):
  - generate.rs `GenRng`, znacznik 2 (generator.ts:170): 11 057 450 wywołań dla 1548 (zmierzone w r2), rząd 10^7 dla dużych kontynentów. Próg przekroczony. Naprawione w tej rundzie dla znacznika 2.
  - generate.rs `GenRng`, znacznik 1: ten sam strumień, celowo zamrożony na dokładnym u32. Próg przekroczony, nienaprawiane z zamrożenia (patrz BLOKADY 2).
  - deposits.rs:413 `place_deposits_counted` (gen-helpers.ts:12232 `placeDeposits`, seed ^ 0x9e3779b9): jeden rzut na parę (heks, pasująca reguła), 11 reguł. Szacunek: 10^4-4*10^4 dla 76x52, do ~2,2*10^5 dla 168x120. Próg nieosiągalny.
  - mapgen/starts.rs (gen-helpers.ts:12730 `computeStartPositions`, seed ^ 0x85ebca6b): tasowanie lądu, n_land-1 wywołań. Szacunek: 10^3-2*10^4. Próg nieosiągalny.
  - mapgen/cluster_compute.rs:427 (`Mulberry32::new(seed)`, sąsiedztwo komentarza `minDystMiastaPanstwa` wskazuje clusters.ts:3501 `mulberry32(seed)`; mapowanie wg kontekstu, nie linia po linii): tasowanie lądu `shuffle_in_place` (linia 555) i wybory. Szacunek: 10^3-2*10^4. Próg nieosiągalny.
  - mapgen/cluster_compute.rs:1455 (`player_pick`, seed ^ xor, cluster-spawn.ts:284/305): nowy strumień na każdy wybór, rzędu kilkudziesięciu do kilkuset wywołań. Próg nieosiągalny.
  - mapgen/cluster_rivals.rs:313 (HUB_CHAIN_SEED_XOR = 0x9e3779b9, clusters.ts:2023): tasowanie kandydatów (linia 365) i pętla linia 151, rzędu liczby hubów * liczby kandydatów. Szacunek: 10^3-10^5. Próg nieosiągalny.
  - start_position.rs:270 (SECOND_HUMAN_SEED_XOR = 0x5eed2f00, cluster-spawn.ts:505): jedno wywołanie. Brak ryzyka.
  - map_generator.rs:407 (`generate_map_opts`, znacznik 0, legacy): dokładne u32, port-only, bez odpowiednika w webie. Szacunek: 10^4-10^5. Próg nie dotyczy zgodności z webem.
  - villages.rs (LCG `>>> 0` w villages.ts:93) i battle_setup_terrain.rs (`| 0` w battle-terrain.ts:90, nowy strumień na hash kafelka): wartości dokładne, progu brak.
  - civ_names.rs, order_effects_culture.rs (civ-roster.ts:13 `>>> 0`, culture-religion.ts:978 `| 0`): dokładne, małe liczby wywołań, progu brak.
Wniosek punktu 4: poza strumieniem generatora (`GenRng`) żadne miejsce portu nie zbliża się do 4,9 mln wywołań dla obecnych rozmiarów map. Szacunki nie są pomiarami poza `GenRng`.

BLOKADY:
1. Trailer commita: zlecenie żądało `Co-Authored-By: Claude Opus 5.6`, a atrybucja systemowa tej sesji to `Claude Haiku 5.5`. Zastosowano Haiku 5.5 zgodnie z regułą systemową dla commitów (tak samo jak w rundzie 1 i 2). Do decyzji orkiestratora.
2. Konsekwencja zamrożenia (wymóg punktu 2 zlecenia): sesje znacznika 1 z mapą powyżej ~4,9 mln wywołań rand pozostają rozbieżne z webem, bo tak wymaga zachowanie ich zapisów. To świadoma decyzja, nie błąd testu. Do potwierdzenia przez kierownika działu lub Final Control.
3. Punkt 5 rundy 2 (przegląd 6 map kontynenty 60-80%) przeniesiony do pozycji 15 WYDAJNOSC-GEN, zgodnie z dispatchem: nie wykonywany w tym temacie.
4. Czas samej mapy 1548 nie był mierzony w tej rundzie (r2: 183 s; suite relief_seeds 239 s). Ścieżka generatora webowego nie zmieniła się.

RUNDY: 3/5

NASTĘPNY KROK: Evaluator (runda 3, ten sam ID), potem Final Control. Decyzja o trailerze commita po stronie orkiestratora (BLOKADY 1).

DEPLOY/PUSH: NIE WYKONANO
