STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Tylko dokumentacja w katalogu runu (allowlista runu). Brak zmian w rust-port/ (diff względem ad37b028e5: 0 linii, w tym Cargo.toml i tests/), w gra/ i w WERSJE.md. Pliki zmienione i dodane w tej rundzie (git add konkretnych plików, bez git add -A):
  - 18-operator-r3.md: sekcja K1 przepisana (definicja zawężona, klasyfikacja komendą, pomiar 34 testów PRZED, wykluczenia plik po pliku); BLOKADY 1 „ok. 25-30 %” → „ok. 24-28 %” z danymi; BLOKADY 4 i liczba testów PRZED 139; wall rundy 3 zapisany jako 377,29 s (TSV 377,294).
  - 16-obrona-r2.md: adnotacja rundy 4 przy punkcie „PO user” i przy BLOKADY 1 (zwrot „tego samego rzędu co rozrzut” jest wnioskiem nieuzasadnionym; rozrzut niezmierzony).
  - 16f-pomiar-golden-r4-PRZED.tsv (nowy): surowe pomiary PRZED 34 testów (wszystkie rc=0, passed).
  - 16f-klasyfikacja-r4.py (nowy): klasyfikator testów złotych map (uruchamiany `python3 -I`).
  - 16f-klasyfikacja-r4.tsv (nowy): wynik klasyfikacji dla każdego testu `#[test]` w `rust-port/engine/tests/`.
  - 16f-wykluczone-r4.tsv (nowy): 11 testów generujących mapę bez zapisanego oczekiwania (nie złote, nie mierzone).
  - 22-operator-r4.md (nowy): ten raport.
  Nieśledzone 11-evaluator-r1.md, 13-final-control-r1.md i 19-evaluator-r3.md, 21-final-control-r3.md nie wchodzą do commita. Commit: patrz pole commit w odpowiedzi strukturalnej.
TESTY:
- Bramki na drzewie rust-port bez zmian (ad37b028e5..HEAD, 0 linii), prywatny CARGO_TARGET_DIR w worktree (CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, toolchain 1.100.1, --locked), usunięty po bramkach:
  - `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: rc=0.
  - `cargo +1.100.1 test --locked --test suite_guard`: 36 passed, 0 failed.
  - `cargo +1.100.1 fmt --all -- --check`: rc=0.
  - `python3 -I tests/suites/generate.py --check`: „OK: grupy i Cargo.toml zgodne z generatorem”, rc=0.
  - `git diff --check`: rc=0 (zob. bramka przed commitem poniżej).
- K1 — poprawka na zarzuty 1 i 2 Final Control r3:
  - Zarzut 1 (parity_suite): test `parity_suite::map_generator_golden_vector_matches_the_public_wire_contract` (tests/parity_suite.rs:66-89) wywołuje `generate_map(12, 10, 42, WorldType::Continents)` i asertuje wektor (wymiary, 120 kafelków, `terrain_counts`, próbka terenu). Zmierzony PRZED: `--exact`, `--test-threads=1`: wall 0,003 s, user 0,003 s, rc=0, 1 passed (`16f-pomiar-golden-r4-PRZED.tsv`). Teza „bez generacji mapy i bez hashy mapy” była fałszywa i została usunięta. W CI test działa w `cargo test --test parity_suite` (rust-engine.yml:95, :228).
  - Zarzut 2 (definicja): zawężono definicję (patrz niżej) i zastąpiono grep na „golden” klasyfikatorem uruchamianym komendą. Klasyfikator analizuje domknięcie wywołań testu (helpery w pliku i w modułach `#[path]`), a nie tylko treść pliku.
  - Wynik klasyfikatora (`16f-klasyfikacja-r4.tsv`): 4773 testów bez generatora; 22 z generatorem bez zapisanego oczekiwania; 72 złote (GOLDEN). Wszystkie 72 złote zmierzone PRZED (38 wcześniej + 34 w tej rundzie). Brak niezmierzonego testu spełniającego definicję.
  - Jedyna pozycja z definicji, której klasyfikator nie widzi, to `d4_capacity_control_cells` (porównuje z CSV przez `read_to_string`); dodano regułę na odczyt pliku i test został zmierzony: wall 11,033 s, user 11,002 s, rc=0, passed.
- Pomiar PRZED 34 nowych testów (`--exact`, `--test-threads=1`, jeden przebieg na test, 4 rdzenie współdzielone z innymi tematami; czasy z bash `time`):

  | binarka (CI) | testów | wall s | user s |
  |---|---|---|---|
  | parity_suite: map_generator_golden_vector_matches_the_public_wire_contract | 1 | 0,003 | 0,003 |
  | suite_g06: p6_m18_b_generate (wszystkie 5) | 5 | 31,553 | 31,466 |
  | suite_g08: p6_d4_genopts_session (9) + p6_d4_player_cluster (5) | 14 | 109,469 | 109,099 |
  | suite_g10: p6_d4_land_modes (4) + p6_d4_start_hex (3) | 7 | 88,509 | 88,127 |
  | suite_g11: p6_d4_start_variants (5) + p6_d4_civ_capacity::d4_capacity_control_cells (1) | 6 | 46,757 | 46,620 |
  | suite_g12: p6_d4_rival_distance | 1 | 8,376 | 8,344 |
  | razem runda 4 | 34 | 284,667 | 283,659 |

  Łącznie zmierzone PRZED w K1: 139 testów (105 z rund 2-3 + 34 z rundy 4). Runda 3 (16e, 67 testów): wall 377,294 s (wcześniej w tekście 377,28 s), user 370,056 s.
- Definicja „testy złotych map” (zawężona, obowiązuje od tej rundy): test `#[test]`, którego domknięcie wywołań (helpery z tego samego pliku i moduły włączone przez `#[path]`) (a) wywołuje generator map (`generate`, `generate_map*`, `generate_session_*`, `session_generated_*`) ORAZ (b) porównuje wynik z zapisanym oczekiwaniem: plikiem golden/web/CSV/JSON, stałą hashu (fnv, 0x + co najmniej 8 cyfr hex) albo pinem/wektorem. Testy wyłącznie determinizmu, spójności dwóch przebiegów generatora, wymiarów lub mapowania etykiet nie są złotymi mapami.
- Ograniczenie klasyfikatora: nie rozwija makr. Sprawdzone ręcznie: `web_case!` w p6_d4_relief_seeds.rs:55-66 (20 przypadków, `assert_equal_to_web`) to złote i są zmierzone w 16e; `macro_rules!` w p6_m12_spawn.rs to tylko makro asercyjne `eq!`, a testy tego pliku nie wołają generatora. Z 13 plików tests/ z `macro_rules!` tylko te dwa łączą makro z generatorem.
- Wykluczenia (generator bez zapisanego oczekiwania; nie mierzone; plik po pliku, lista w `16f-wykluczone-r4.tsv`):
  - p6_d4_civ_capacity.rs: `d4_capacity_map_time` (:827), `d4_capacity_counts_do_not_change_map` (:851), `d4_capacity_measure` (:768), `d4_capacity_session_check` (:1015) są już `#[ignore]` i nie biegną w CI.
  - playable_map_generation.rs: `plan_sesji_jest_czysta_funkcja_parametrow` (dwa wywołania `generate_session_map` porównane ze sobą); `sesja_ma_wymiary_i_teren_z_generatora_dla_tego_samego_seeda` (wymiary stałe 76x52 i spójność kafelków z terenem generatora, bez wektora mapy); `stolica_to_wynik_find_best_player_start_hex_weba` (stolica porównana z wynikiem algorytmu portu liczonym na żywo, :134-151); `typ_swiata_z_kreatora_trafia_do_generatora` (różnica map pangea i wyspy oraz zgodność z `faithful()` liczonym na żywo, :162-183).
  - session_map_features.rs: `new_session_168x120_has_generator_rivers_in_render_dto` i `session_features_match_generator_and_render_paths_match_full_terrain` (oczekiwanie = `generate()` wywołane w tym samym teście, :29-40).
  - p6_sesja_ai_a.rs: `stan_sesji_rowna_sie_planowi_klastra_po_przesunieciu_id` (stan sesji porównany z planem liczonym na żywo z `session_generated_map`, :95-109).
- K2: nie dotyczy, bo kod testów, asercje i Cargo.toml bez zmian; mutacja nie była potrzebna.
- Pomiar PO: brak zmiany drzewa, więc nie ma czego mierzyć po stronie kodu. Kandydat z rundy 2 (civ-engine opt-level 3 w profilu testowym) nie wchodzi do commita.
- Dokumentacja: `git diff --check` przed commitem: rc=0 (wynik w sekcji commit).

BLOKADY:
1. Cel skrócenia nie został osiągnięty bez osłabienia testów. Jedyny zmierzony kandydat (civ-engine opt-level 3 w profilu testowym) dał -7,1 % user dla 15 przypadków map (-7,2 % dla 34-35 testów). Wynik jest nierozstrzygnięty: jeden przebieg na wariant, rozrzut między przebiegami NIEZMIERZONY. Kandydat odrzucony, nie wchodzi do commita. Warianty V2 i V3 gorsze od bazy o ok. 24-28 % (user: +27,8 %, +23,9 %; wall: +26,6 %, +26,5 %).
2. Rozrzut między przebiegami nie jest zmierzony. Pomiar FC r3 na tym samym drzewie dał sumę 67 testów 489,79 s wobec 377,28 s w 16e (różnica warunków obciążenia, ok. +30 %). To potwierdza, że rozrzut jest duży i nie pozwala rozstrzygnąć zysku rzędu -7 %. Wymaga wielokrotnych przebiegów w czystych warunkach; to zadanie techniczne, nie decyzja właściciela.
3. Pomiar PO dla drzewa nie istnieje (brak zmiany kodu). Pokryte klauzulą awaryjną dispatchu.
4. Brak decyzji właściciela. DECISION_REQUIRED nie zgłaszam: web nie jest potrzebny do rozstrzygnięcia tych punktów, a zakres poz. 156 i próg testów nie są zmieniane.

RUNDY: 4/10 (ten sam ID i gałąź claude-wip/d5-zlote; poprawka pkt 1-5 Final Control r3; po limicie liczba zużytych rund będzie raportowana w kolejnych wpisach)
NASTĘPNY KROK: Evaluator r4 weryfikuje: `16f-pomiar-golden-r4-PRZED.tsv` (34 wiersze, rc=0), `16f-klasyfikacja-r4.py` uruchomiony na drzewie ponownie (wynik równy `16f-klasyfikacja-r4.tsv`), sekcję K1 w 18-operator-r3.md, wykluczenia w 16f-wykluczone-r4.tsv, adnotacje w 16-obrona-r2.md, brak zmian w rust-port i Cargo.toml. Następnie Final Control r4.
DEPLOY/PUSH: NIE WYKONANO
