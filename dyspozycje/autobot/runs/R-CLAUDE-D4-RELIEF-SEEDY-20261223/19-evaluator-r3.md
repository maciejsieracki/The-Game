STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: mapa portu identyczna z mapą webu (pin 07d2fbd72) także na seedach zgłoszonych jako rozbieżne, udowodniona testem z tymi seedami. Runda 3: znacznik generatora 1 zamrożony (dokładne u32 sprzed rundy 2), znacznik 2 na strumieniu webu, szybki test strumienia wokół wywołania 4917759, przegląd innych miejsc portu zastępujących mulberry32 (tylko raport).
ZMIANY/COMMIT: ocena commita 058c5530ad5d0e63e6f280f864fed2bbf60f04f5 (gałąź claude-wip/d4-relief-seedy, rodzic d9d583357). Diff rundy 3 (d9d583357..058c5530a) to 4 pliki, wszystkie w allowliście:
- rust-port/engine/src/domain/mapgen/generate.rs (allowlista src): RandStream {Exact(Mulberry32), Web(WebMulberry32)}, GenRng::new (web, znacznik 2), GenRng::new_exact (u32, znacznik 1), GenVariant {Current, KeepingDeletedDeposits} wiąże strumień z sync_deleted_deposits, moduł #[cfg(test)] z testem wiązania. Przeczytano cały diff; zmiany poza opisanym zakresem nie wystąpiły. Zmiana pliku nie dotyka playable*.rs, gra/ ani innych plików mapgen.
- rust-port/engine/tests/p6_d4_relief_seeds.rs (allowlista): +77 linii, 3 nowe testy, zero usuniętych asercji, zero #[ignore] (sprawdzono grep).
- rust-port/engine/tests/p6_d4_relief_seeds_vectors/rand-1548-window.txt (nowy, allowlista vectors/**): 101 wierszy 4917700..4917800.
- dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/18-operator-r3.md (allowlista runu).
Ocena allowlisty: 4/4 pliki w allowliście, gra/ bez zmian (git diff pusty), git diff --check rc=0.
Uwaga procesowa (nie wada rundy 3): skumulowany diff względem bazy 950d8474 ma 592 pliki, bo gałąź zawiera scalone wip innych tematów (ec0e2aa95 scala 7f1d495c7; w historii m.in. 34dd27207 NAZWY-MIAST-KLASTER dający zmianę cluster_compute.rs). Dosłowne kryterium "diff wobec bazy = allowlista" nie może więc być spełnione dla całej gałęzi; dotyczy to zakresu commitów tematu: b7da85f3d (9 plików, wszystkie w allowliście) i 058c5530a (4 pliki, wszystkie w allowliście).

TESTY (własny świeży worktree na 058c5530a, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, katalog .target usunięty po bramkach, worktree usunięty):
- cargo fmt --check: rc=0.
- cargo clippy --locked --all-targets -- -D warnings (rust-port/engine): rc=0.
- cargo test --locked --lib each_marker_variant_picks_its_rand_stream_and_deposit_sync: 1/1 ok.
- cargo test --locked --test p6_d4_relief_seeds rand_: 3/3 ok (rand_web_stream_1548..., rand_exact_stream_1548..., rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it), 0,40 s.
- cargo test --locked --test p6_d4_relief_seeds (pełny, zawiera mapę 1548): 24/24 ok, 556 s na tej maszynie pod obciążeniem (operator podał 239 s; czas zależy od obciążenia, nie jest to niezgodność).
- p6_d4_golden_maps 6/6 ok; p6_d4_golden_maps_108x74 5/5 ok; p6_d4_genopts_session 11/11 ok (66 s; w tym old_markers_regenerate_the_maps_from_before_the_change i marker_1_save_affected_by_deposit_deletion_keeps_its_map, czyli znaczniki 0 i 1 bez zmian map).
- p6_m00_skeleton 5/5; p6_m18_a_generate 4/4; p6_m18_b_generate 5/5; p6_m05a_cover 6/6; p6_m05a_masses 8/8; p6_m05a_relief 3/3; p6_m05a_tables 10/10; p6_m05b_grow 3/3; p6_m05b_helpers 3/3; p6_m05b_tables 5/5. Wszystkie zielone.

Niezależna weryfikacja wektorów (poza testami Rust): skrypt node (w scratchpad, nie w repo) symuluje web mulberry32 z gen-helpers.ts pinu 07d2fbd72 (s += 0x6d2b79f5 na double, bez zawijania) i dokładne u32; porównano z kolumnami rand-1548-window.txt przy formacie %.17f:
- kolumna web: 0 niezgodności na 101 wierszach; kolumna exact: 0 niezgodności na 101 wierszach.
- pierwsza różnica wartości web vs exact dla seeda 1548: dokładnie wywołanie 4917759 (potwierdza uzasadnienie progu 2^53 ~ 4917758,997).
- r2-evidence (R-values-web/port-calls-4917200-4917850.txt, 651 wierszy) zgodne tekstowo z wektorem dla wszystkich 101 wierszy (0 rozbieżności).
- kod pinu: generator.ts:170 `const rand = mulberry32(effectiveSeed)`, mulberry32 z gen-helpers.ts:57-64 (bez >>> 0 na s) — zgodnie z rozumowaniem.
- Znacznik 0 nie korzysta z GenRng: generate_map_opts używa własnego Mulberry32::new (map_generator.rs:407); GenRng tworzony tylko w generate.rs (prepare_and_classify). Potwierdzone grepem.

Przegląd kodu (sceptyczny), wynik: brak wady w zakresie tematu.
- GenRng::next_f64 dla Exact: calls++ przed dopasowaniem, Mulberry32::next_f64 = f64(u32)/2^32 zgodne z web `(t^(t>>>14))>>>0 / 4294967296`.
- Znacznik 1 (generate_keeping_deleted_deposits -> GenVariant::KeepingDeletedDeposits) dostaje Exact i sync_deleted_deposits=false; znacznik 2 (generate -> Current) dostaje Web i sync=true. Routing w playable_map_gen.rs:287 (SESSION_MAP_GENERATOR_FAITHFUL -> generate_keeping_deleted_deposits) zgodny.
- generate_inner: sync_deleted_deposits = variant.syncs_deleted_deposits() daje ten sam wynik co dawny parametr bool (true=Current, false=KeepingDeletedDeposits). Zachowanie znacznika 2 bez zmian poza strumieniem (już web od rundy 2).
- Test strumienia nie liczy całej mapy; porównuje tekst %.17f z kolumnami, a test podziału sprawdza pierwszą różnicę dokładnie w 4917759 i równość liczników calls.

Punkty dispatchu rundy 3 — status:
1. Punkt 5 rundy 2 przeniesiony do pozycji 15 WYDAJNOSC-GEN: zgodnie z dispatchem, nie blokuje (nie oceniane).
2. Zamrożenie znacznika 1: zrealizowane (GenRng::new_exact, Exact). Dowód przed/po progu: test rand_streams_..._split_at_it oraz test wiązania wariantów (lib). Zgodne z wymogiem.
3. Szybki test strumienia wokół 4917759: zrealizowany (rand_web_stream_1548_matches_the_web_around_call_4917759, rand_exact_stream_1548_matches_the_marker_1_stream_around_call_4917759), wartości zweryfikowane niezależnie (sekcja wyżej).
4. Przegląd innych miejsc mulberry32 (tylko raport): operator wymienił miejsca z numerami linii. Sprawdzone: deposits.rs:413 (Mulberry32::new), starts.rs (0x85ebca6b w pliku), cluster_compute.rs:427 i :1455, cluster_rivals.rs:313, start_position.rs:270, battle_setup_terrain.rs:142/177, civ_names.rs:330, order_effects_culture.rs:460 — istnieją. Szacunki liczby wywołań są oznaczone przez operatora jako szacunki, nie pomiary; nie wykonywałem pomiarów (poza GenRng), więc przyjmuję je jako raport bez dowodu, zgodnie z charakterem punktu.

Ustalenia (liczba 1-n) — brak wad wymagających poprawki przed FC.

Notatki (nie wymagają poprawki w tej rundzie):
A. Zamrożony znacznik 1 pozostaje rozbieżny z webem na mapach powyżej ~4,9 mln wywołań rand (BLOKADA 2 operatora). To zgodne z dispatchem punkt 2 i zostało wyraźnie opisane; decyzja o tym, czy to akceptowalne, należy do kierownika działu / Final Control. Evaluator nie uważa tego za wadę rundy.
B. Trailer commita: Co-Authored-By: Claude Haiku 5.5 i Claude-Session zgodne z atrybucją systemową tej sesji (operator wskazał rozbieżność z zleceniem o Opus 5.6; decyzja orkiestratora).
C. Nieścisły komentarz modułu generate.rs:17 ("One shared Mulberry32 stream") — stary od rundy 2, nie wprowadzony tą rundą; nieistotny dla zachowania; do ewentualnego sprzątnięcia przy następnej paczce w tym pliku.
D. Pomiar czasu: pełny p6_d4_relief_seeds 556 s na maszynie evaluatora (operator: 239 s). Czas przekracza 5 min dla samej suity; zgodnie z dispatchem czas ma być podany — podaję.

RUNDY: 3/5

NASTĘPNY KROK: Final Control (runda 3, ten sam ID TEMAT R-CLAUDE-D4-RELIEF-SEEDY-20261223) na commicie 058c5530ad5d0e63e6f280f864fed2bbf60f04f5. Decyzja o trailerze i o akceptacji zamrożenia znacznika 1 (notatki A, B) po stronie kierownika działu/orkiestratora. Brak zarzutów dla Obrony.

DEPLOY/PUSH: NIE WYKONANO
