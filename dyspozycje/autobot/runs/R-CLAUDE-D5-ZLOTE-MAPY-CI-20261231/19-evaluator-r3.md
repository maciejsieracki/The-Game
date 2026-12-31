STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Oceniany commit edded7e2349d39b132bb7674bad7d44053129d0c (gałąź claude-wip/d5-zlote). Diff względem bazy ad37b028e5 (git diff --name-only): wyłącznie pliki w dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/ (9 plików, 384 linie dodane, 0 usuniętych). Zakres = allowlista (katalog runu). Zero zmian w rust-port/ (w tym rust-port/engine/Cargo.toml i tests/), zero zmian w gra/. Brak zmian kodu, więc K2 (ta sama liczba przypadków i asercji, mutacja) jest spełnione formalnie: nic nie zmieniono. Ten evaluator nie commitował i nie zmieniał kodu.
TESTY:
- Świeży worktree ewaluatora (detach edded7e234), usunięty po pracy wraz z prywatnym CARGO_TARGET_DIR.
- K3 (własne bramki, toolchain 1.100.1, --locked):
  - cargo clippy --all-targets -- -D warnings: exit 0 (Finished `dev` profile in 1m 56s; log scratchpad/eval-clippy-r3.log).
  - cargo test --test suite_guard: 36 passed, 0 failed.
  - cargo fmt --all -- --check: exit 0.
  - tests/suites/generate.py --check: exit 0.
  - git diff --check ad37b028e5 HEAD: exit 0.
- Spot-check K1 (nowe pomiary r3, niezależny build suite_slow, 1 przebieg, --test-threads=1): wszystkie 3 testy p6_d4_start_city_names passed; czas całości 123,0 s wall / 122,2 s user. Raport operatora: 37,84 + 78,91 + 0,006 = 116,8 s wall; różnica ok. 5 %, zgodne w granicach rozrzutu obciążenia.
- Sprawdzenie liczb z surowych danych:
  - 16c-pomiar-r2.tsv: 110 wierszy danych (35 base, 35 cand, 4 warianty × 10), 0 wierszy z rc!=0 lub passed!=True. Sumy po przeliczeniu zgodne z 16-obrona-r2.md: base 35 testów wall 322,44 / user 312,93; cand 298,02 / 290,55 (-7,2 % user); 15 przypadków map base 189,38 / 182,42, cand 170,74 / 169,48 (-7,1 %). Warianty slow+g06 (10 przypadków) user: base 177,49, cand 164,91, V2 226,77, V3 219,95, V4 172,95, V5 179,35 — zgodne z tabelą.
  - 16d-pomiar-start-city-r3.tsv: 3 wiersze, wartości zgodne z 18-operator-r3.md.
  - 10c-pomiar-przypadki-PRZED-r2.txt: 16 przypadków, suma wall 208,84 / user 199,46 — zgodne z poprawką 14-operator-r2.md (199,45).
- Weryfikacja odwołań do kodu: p6_d4_start_city_names.rs generated_map wołane w liniach 199 i 274 (cluster_plan_names_match_web, session_start_city_names_match_web); vectors_cover_overlapping_name_pools nie generuje mapy. suites/slow.rs:15-16 zawiera moduł. p6_d4_gen_progress.rs: 19 #[test], funkcja p6_d4_progress_vectors_cover_the_golden_maps od linii 231 (bez generacji), p6_d4_progress_bridge_create_session... od 393; suites/g05.rs:51-52. Klasyfikacja 17 generujących + 2 kontrole zgodna z 16c-pomiar-r2.tsv.
- Pełna lista odwołań do "golden" w rust-port/engine/tests (sprawdzona): zob. BLOKADY 1.

BLOKADY:
1. Zakres K1 niedomknięty (patrz findings 1). Lista 38 zmierzonych testów obejmuje pliki p6_d4_golden_maps*.rs, p6_d4_gen_progress.rs i p6_d4_start_city_names.rs. Nie ma w raportach definicji „złotych map” ani uzasadnienia pominięcia testów, które także sprawdzają twarde hashe map generatora: map_generator.rs (suites/g11.rs, test map_golden_vector_matches_typescript_core_contract), mapgen_gen_opts.rs (suites/g11.rs, 12 golden FNV-hashów), playable_mapgen_d1b.rs (suites/g04.rs, default_params_give_*_golden_hashes). Dodatkowo p6_d4_relief_seeds.rs, p6_d4_biome_stats.rs, p6_d4_deposit_stats.rs, p6_d4_relief_seeds (kod golden.rs) nie są w żadnym suites/*.rs (nie sprawdziłem, czy to osobne cele Cargo).
2. Cel skrócenia nie został osiągnięty bez osłabienia. Zmierzone warianty profilu (V2-V5 z allowlisty) nie dają powtarzalnego skrócenia; najlepszy (kandydat civ-engine opt-level 3) to -7 % user, odrzucony. Zgodnie z dispatchem to raport z liczbami, a nie błąd. Ta ocena nie wymaga decyzji właściciela.
3. Rozrzut pomiarów nie jest zmierzony (tylko hipoteza, oznaczona jako taka w 16-obrona-r2.md). Pojedyncze przypadki różnią się między przebiegami o 10-30 % (np. 168x120 seed_17: 71,8 s w 10c, 59,8 s w 16c, 57,2 s dla cand; seed_765432: 62,5 s vs 50,5 s dla cand; V2 seed_765432 85,5 s).
4. Brak user dla przebiegów zbiorczych binarki (wyjście `time` nie zapisane); user jest tylko per przypadek (bash time). Ujawnione w raporcie.
5. Brak decyzji właściciela: DECISION_REQUIRED nie zgłaszam.

RUNDY: 3/10 (ewaluacja, ten sam ID i gałąź claude-wip/d5-zlote)
NASTĘPNY KROK: Obrona r3 (18-operator-r3.md jest raportem operatora): domknąć zakres K1 (finding 1), poprawić drobne błędy (findings 2-4). Potem Final Control r3.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (dla Obrony, plik:linia, oczekiwana poprawka):
1. dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/18-operator-r3.md, sekcja TESTY „Zakres” / BLOKADY 4: K1 wymaga listy „testów złotych map”, a raport nie definiuje tego pojęcia. Pliki rust-port/engine/tests/map_generator.rs (suites/g11.rs), mapgen_gen_opts.rs (suites/g11.rs), playable_mapgen_d1b.rs (suites/g04.rs) zawierają twarde hashe/wektory map generatora i nie są ani zmierzone, ani wykluczone z uzasadnieniem. Oczekiwana poprawka: albo zmierzyć je PRZED (te same warunki, --exact, jeden przebieg na przypadek) i dopisać do K1, albo dopisać do raportu jawną definicję zakresu „złote mapy = p6_d4_golden_maps*, p6_d4_gen_progress, p6_d4_start_city_names” z uzasadnieniem wykluczenia wymienionych plików. Sprawdzić też, czy p6_d4_relief_seeds.rs, p6_d4_biome_stats.rs, p6_d4_deposit_stats.rs są w jakimś celu CI (Cargo.toml [[test]] lub suites).
2. dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16-obrona-r2.md, sekcja ZMIANY/COMMIT i zdanie „111 wierszy”: plik 16c-pomiar-r2.tsv ma 111 linii łącznie z nagłówkiem, czyli 110 wierszy danych. Poprawka: „110 wierszy danych (+ nagłówek)”.
3. dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16-obrona-r2.md, tabela sum, wiersz „razem 15 przypadków map (slow+g06+g01 bez kontroli)”: suma g01 (5,31 / 4,93 s base; 4,59 / 4,57 s cand) zawiera kontrolę wektorów p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size (0,005 s). Różnica pomijalna, ale etykieta jest nieprawdziwa. Poprawka: „15 przypadków map + kontrola (0,005 s) w g01”, albo przeliczyć bez kontroli.
4. dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/18-operator-r3.md, BLOKADY 1: zdanie, że zysk -7 % „jest tego samego rzędu co rozrzut” (V2, V3: +25-30 %), wnioskuje o szumie z wyników wariantów, które same w sobie mogą być prawdziwe (V2 = opt-level 2 zamiast 1 dla civ-engine nie musi być wolniejszy od bazy, ale nie jest to dowiedzione). Poprawka: sformułować jako „wynik nierozstrzygnięty przy jednym przebiegu na wariant; rozrzut niezmierzony”, bez wnioskowania o szumie z V2/V3.
