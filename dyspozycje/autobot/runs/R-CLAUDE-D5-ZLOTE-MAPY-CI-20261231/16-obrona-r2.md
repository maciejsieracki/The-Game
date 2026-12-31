STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Brak zmian w kodzie silnika, testach, Cargo.toml i gra/ (git diff --stat ad37b028e5 HEAD -- rust-port: pusty; Cargo.toml: bez zmian względem HEAD). Zmiana tej rundy: nowy 16-obrona-r2.md oraz dane pomiarowe 16c-pomiar-r2.tsv (110 wierszy danych + nagłówek, czyli 111 linii: wariant, nazwa testu, wall, user, sys, rc, passed). Kandydat profilu (civ-engine opt-level = 3 w [profile.test.package.civ-engine]) i cztery warianty pomiarowe były zmieniane wyłącznie w Cargo.toml na czas pomiaru i przywrócone do HEAD (git status: brak zmian w rust-port). Kandydat odrzucony, nie wchodzi do commita. Commit: patrz pole commit w odpowiedzi strukturalnej. Nieśledzone 11-evaluator-r1.md i 13-final-control-r1.md nie wchodzą do commita.
TESTY:
- Warunki pomiaru: 4 rdzenie współdzielone z innymi tematami; jeden przebieg na test; `--exact`, `--test-threads=1`; wall i user/sys z getrusage(RUSAGE_CHILDREN) dla procesu testu; binarki z prywatnego CARGO_TARGET_DIR w worktree (CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0), toolchain 1.100.1, `--locked`. Wszystkie 111 przebiegów: rc=0 i „1 passed; 0 failed” (sprawdzono w danych). Surowe dane: dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16c-pomiar-r2.tsv.

- K1 (zarzut 1, PRZYJMUJĘ): zakres pomiaru rozszerzony o wszystkie 19 testów modułu p6_d4_gen_progress (suite_g05, tests/suites/g05.rs:51-52), mierzone PRZED (base = HEAD, Cargo.toml bez zmian) i PO (cand). Dowód: 16c-pomiar-r2.tsv, wiersze `base` i `cand` z prefiksem `p6_d4_gen_progress::`.
  Klasyfikacja testów p6_d4_gen_progress.rs (sprawdzona w pliku):
  - generują mapę (17 testów): p6_d4_progress_76x52_seed_* (5) i _108x74_seed_* (5) przez check_case -> run_with_sink/run_plain (linie 282-308, wołane z linii 309-356); bridge: p6_d4_progress_bridge_create_session_reports_and_answers_the_same (393-427, generate w linii 419), p6_d4_progress_receiver_is_removed_after_a_panic (429-457, generate w linii 449), p6_d4_progress_bridge_cached_create_session_reports_done_only (460), p6_d4_progress_threads_keep_their_own_reports (519); river: p6_d4_progress_river_all_path_76x52, _river_main_only_76x52, _rivers_off_76x52 (check_river_mode, linie 614-666).
  - nie generują mapy (2 testy): p6_d4_progress_vectors_cover_the_golden_maps (linie 231-281: tylko odczyt wektorów i porównanie z golden JSON; brak wywołań run_plain/run_with_sink/generate; zmierzone base 0,004 s, cand 0,004 s) oraz p6_d4_progress_rounding_matches_the_web_report_map_gen_phase (tabela zaokrągleń; base 0,003 s, cand 0,002 s).
  - Test p6_d4_golden_maps::p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size (suite_g01) jest kontrolą wektorów bez generacji (0,004 s), jak w poprzedniej rundzie.
  Zakres K1 jest więc ograniczony do zmierzonego zbioru: 15 przypadków złotych map z suite_g01/g06/slow (5+5+5 generacji; plus kontrola wektorów) oraz 19 testów p6_d4_gen_progress.rs (17 generujących mapę, 2 bez generacji). Wykluczenie p6_d4_gen_progress.rs z listy zostało usunięte; uzasadnienie „nie-golden” z 12-obrona-r1.md i 14-operator-r2.md jest nieprawdziwe i nie jest podtrzymywane.

  Tabela sum (user i wall w s, ta sama sesja pomiarowa, base vs cand):
  | zestaw | testów | base wall | base user | cand wall | cand user | zmiana user |
  |---|---|---|---|---|---|---|
  | suite_slow p6_d4_golden_maps_168x120 | 5 | 161,83 | 157,27 | 147,12 | 145,94 | -7,2 % |
  | suite_g06 p6_d4_golden_maps_108x74 | 5 | 22,24 | 20,22 | 19,03 | 18,97 | -6,2 % |
  | suite_g01 p6_d4_golden_maps (5 przypadków 76x52; kontrola wektorów `p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size` 0,004 s base / 0,003 s cand poza sumą) | 5 | 5,31 | 4,93 | 4,59 | 4,57 | -7,3 % |
  | suite_g05 p6_d4_gen_progress (19 testów: 17 generujących + 2 kontrole bez generacji 0,004 s + 0,003 s base; wliczone w sumę) | 19 | 133,05 | 130,52 | 127,28 | 121,06 | -7,2 % |
  | razem 15 przypadków map (slow 5 + g06 5 + g01 5, bez kontroli wektorów) | 15 | 189,38 | 182,42 | 170,74 | 169,48 | -7,1 % |
  | razem 34 testy w sumie (15 przypadków map + 19 gen_progress); z kontrolą g01 35 testów rundy 2 (6 + 19 + 5 + 5, 16c-pomiar-r2.tsv) | 34 | 322,43 | 312,93 | 298,02 | 290,55 | -7,2 % |
  Sumy są sumami pojedynczych przebiegów testów (nie zbiorczego przebiegu binarki). Wartości PRZED z poprzedniej rundy (10c-pomiar-przypadki-PRZED-r2.txt, np. 168x120 seed_17 71,80 s wall) różnią się od tej sesji (59,80 s) o dziesiątki procent: to ten sam efekt obciążenia rdzeni, który opisuje pkt „Warianty profilu” niżej.

- Zakres wniosku (zarzut 1): wniosek o czasach dotyczy wyłącznie 35 testów z tabeli rundy 2 oraz 3 testów p6_d4_start_city_names (korekta rundy 3, niżej); nie rozciągam go na inne testy suite_g01/g05/g06/slow.

- Korekta rundy 3 (Final Control r2, pkt 1-2): K1 obejmuje także `tests/p6_d4_start_city_names.rs` (suite_slow, `tests/suites/slow.rs:15-16`). Dwa testy generują mapy przez `generated_map` (linie 99-106; wywołania w liniach 199 i 274): `cluster_plan_names_match_web` (PRZED: wall 37,841 s / user 37,793 s) oraz `session_start_city_names_match_web` (PRZED: wall 78,905 s / user 78,448 s). Trzeci, `vectors_cover_overlapping_name_pools` (linie 181-192), nie generuje mapy: wall 0,006 s / user 0,007 s; to kontrola wektorów `web-start-city-names.json`, a nie zestaw złoty. Pomiar PRZED wykonano w rundzie 3 na HEAD 8442250a15 (`rust-port` identyczny z ad37b028e5), w tych samych warunkach (4 rdzenie współdzielone, load ok. 5), jeden przebieg na test, `--exact`, `--test-threads=1`; dane: `16d-pomiar-start-city-r3.tsv`. Pomiaru PO nie wykonano: kandydat profilu nie wszedł do commita, więc nie ma zmiany do zmierzenia.
- Liczby po korekcie rundy 3 (wyłącznie PRZED, base): zmierzono 38 testów (35 z rundy 2 + 3). Generujących mapy: 34 (15 golden + 17 gen_progress + 2 start-city). Kontrole bez generacji: 4 (golden vectors, gen_progress vectors, gen_progress rounding, start-city vectors). Sumy PRZED dla 38 testów: wall 439,19 s / user 429,18 s; dla 34 generujących: wall 439,17 s / user 429,17 s.

- K2: nie dotyczy, bo nie zmieniono kodu testów ani asercji (git diff --stat ad37b028e5 HEAD -- rust-port: pusty). Mutacja oczekiwanej wartości nie była potrzebna.

- PO user dla kandydata (zarzut 3, PRZYJMUJĘ): kandydat zmierzony PO (wiersze `cand`) dla tych samych 35 testów, z user i wall. Wynik: user -7,1 % dla 15 przypadków map, -7,2 % dla 35 testów. Kandydat nie zostaje przyjęty: patrz pkt 2 (rozrzut pomiaru jest tego samego rzędu, co zysk) i BLOKADY. Korekta liczby: w rundzie 2 dla tych testów zmierzono 35 testów (nie 34), wynik -7,2 % user dotyczy 35 testów. [Adnotacja rundy 4 (zapis rundy 2 pozostaje bez zmian poza tą adnotacją): zwrot „tego samego rzędu co rozrzut” jest wnioskiem nieuzasadnionym. Rozrzut między przebiegami nie jest zmierzony (jeden przebieg na wariant); V2 i V3 są gorsze od bazy o ok. 24-28 % (user). Aktualne ustalenia: 18-operator-r3.md, sekcja BLOKADY 1.]

- Warianty profilu (zarzut 2, PRZYJMUJĘ): zmierzone zamiast eskalacji właścicielowi. Pomiar na suite_slow (5 przypadków 168x120) i suite_g06 (5 przypadków 108x74), te same warunki co PRE/PO; suite_g01 pominięto (ok. 5 s, poniżej 3 % czasu; kandydat i baza mają go w tabeli). Definicje (Cargo.toml, tylko sekcja profilu testowego, przywracane do HEAD po pomiarze):
  - base: bez zmian (civ-engine opt-level 1 z [profile.dev], deps opt-level 2);
  - cand: [profile.test.package.civ-engine] opt-level = 3;
  - V2: [profile.test.package.civ-engine] opt-level = 2;
  - V3: [profile.test.package.civ-engine] opt-level = 3 + codegen-units = 1;
  - V4: cand + [profile.test] lto = "thin";
  - V5: cand + [profile.test.package."*"] opt-level = 3.
  Wyniki suite_slow + suite_g06 (10 przypadków), user / wall w s:
  - base: 177,49 / 184,07
  - cand: 164,91 / 166,15
  - V2: 226,77 / 233,08
  - V3: 219,96 / 232,90
  - V4: 172,95 / 173,34
  - V5: 179,36 / 180,11
  Wniosek: żaden wariant z allowlisty nie daje powtarzalnego skrócenia. Najlepszy wynik (cand) to -7 % user względem bazy. Warianty V2 i V3 są wolniejsze od bazy o ok. 25-30 %, choć V2 (opt-level 2 zamiast 1 dla civ-engine) nie powinien być wolniejszy, a V3 (cgu=1) wolniejszy od cand o ok. 33 %. HIPOTEZA (nie zmierzony rozrzut): każdy wariant był mierzony jednym przebiegiem, więc rozrzut „ok. ±25-30 %” nie jest zmierzony; to tylko hipoteza wynikająca z porównania V2 i V3 z bazą (V2 nie powinien być wolniejszy od bazy, co sugeruje szum, ale to nie jest dowód). Przy takiej liczbie przebiegów zmierzone różnice rzędu kilku procent nie są rozstrzygające. Nie zmierzono w czystych warunkach (bez innych tematów na rdzeniach), bo nie było takiej możliwości w tej rundzie; to ograniczenie zapisuję wprost.

- Provenans PRZED (zarzut 4 z poprzedniej rundy, nadal aktualny): base zbudowano w tej rundzie z drzewa, w którym Cargo.toml == HEAD i git diff ad37b028e5 HEAD -- rust-port jest pusty; log: zlote-work/r2/build-base.log (rc=0).

- Zarzut 4 (dispatch r2; 12-obrona-r1.md, pkt „Zakres listy”, linie „13-14”): PRZYJMUJĘ, korekta w tej odpowiedzi. Faktyczne numery linii w tests/p6_d4_gen_progress.rs: linie 13-14 to `#![allow(dead_code)]` i pusta linia (nie wskazują na wektory); deklaracje wektorów postępu to linie 35-37 (`include_str!("p6_d4_gen_progress_vectors/...")`), a wektory golden set to linie 38-39 (`const GOLDEN_76X52/GOLDEN_108X74 = include_str!("p6_d4_golden_maps_vectors/...")`). Historia 12-obrona-r1.md pozostaje bez zmian; korekta obowiązuje z tą odpowiedzią. Teza „plik nie jest testem złotych map” jest odrzucona (patrz K1).

- Uwaga do 13-final-control-r1.md (nieśledzony, poza commitem): wpis o funkcji p6_d4_progress_vectors_cover_the_golden_maps, że „generuje 10 map”, jest nieprawdziwy dla tej funkcji (linie 231-281 nie generują mapy; zmierzone 0,004 s). Generacja 10 map jest w check_case wołanym przez 10 testów seed_* (linie 282-356). Uwzględnione w klasyfikacji K1.

- K3 (bramki, HEAD = 930ec739fe + zmiany dokumentacyjne, w worktree tematu, prywatny CARGO_TARGET_DIR usunięty po bramkach):
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0 (Finished `dev` profile in 1m 28s; zlote-work/r2/clippy-r2.log);
  - cargo +1.100.1 test --locked --test suite_guard: 36 passed, 0 failed;
  - cargo +1.100.1 fmt --all -- --check: exit 0;
  - python3 tests/suites/generate.py --check: exit 0;
  - git diff --check HEAD: exit 0.
  Wszystkie bramki wykonano na drzewie z Cargo.toml == HEAD (po zakończeniu pomiarów, przed commitem).

- Usunięto prywatny CARGO_TARGET_DIR (.target w worktree) po pomiarach i bramkach. Worktree tematu nie usunięto.

BLOKADY:
1. Cel skrócenia nie został osiągnięty. Kandydat (opt-level 3 dla civ-engine w profilu testowym) daje -7,1 % user dla 15 przypadków map (-7,2 % dla 34 testów zmierzonych), ale zysk jest tego samego rzędu co rozrzut między wariantami w tych samych warunkach (V2, V3: +25-30 %). Kandydat jest odrzucony i nie wchodzi do commita. Zgodnie z dispatchem to „raport z liczbami”, nie zmiana zachowania. [Adnotacja rundy 4 (zapis rundy 2 pozostaje bez zmian poza tą adnotacją): zwrot „tego samego rzędu co rozrzut” jest wnioskiem nieuzasadnionym. Rozrzut między przebiegami nie jest zmierzony (jeden przebieg na wariant); V2 i V3 są gorsze od bazy o ok. 24-28 % (user). Aktualne ustalenia: 18-operator-r3.md, sekcja BLOKADY 1.]
2. Warianty profilu (V2-V5) zostały zmierzone i nie dają wiarygodnego skrócenia. Nie wymagają decyzji właściciela. Dalsze, dokładniejsze pomiary wymagają czystych warunków (bez innych tematów na rdzeniach) lub wielokrotnych przebiegów; to zadanie techniczne, nie pytanie właściciela.
3. Pomiar user przebiegów zbiorczych z poprzedniej rundy nie istnieje w zapisanych logach; w tej rundzie user jest mierzony per test (16c-pomiar-r2.tsv), więc tabela sum wyżej ma źródło w danych.
4. Zakres zmierzony: 15 przypadków map i 19 testów p6_d4_gen_progress; kontrola wektorów nie jest pomiarem mapy. Nie zmierzono innych testów suite_g01/g05/g06/slow (poza zakresem poz. 156 wg listy testów złotych map).
5. Brak decyzji właściciela. DECISION_REQUIRED nie zgłaszam: wszystkie warianty z allowlisty zostały zmierzone, a zakres i próg testów nie są zmieniane.

RUNDY: 2/10 (obrona r2, ten sam ID i gałąź claude-wip/d5-zlote)
NASTĘPNY KROK: Evaluator r2 weryfikuje: 16c-pomiar-r2.tsv (sumy w tabeli), klasyfikację 19 testów p6_d4_gen_progress.rs (linie 231-281, 282-308, 419, 449, 614-666), korektę numerów linii (35-39), oraz brak zmian w rust-port i Cargo.toml. Następnie Final Control r2. Bez decyzji właściciela.
DEPLOY/PUSH: NIE WYKONANO
