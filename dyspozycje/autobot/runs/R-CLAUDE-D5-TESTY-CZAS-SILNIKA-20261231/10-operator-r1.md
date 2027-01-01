STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-CZAS-SILNIKA-20261231
GOAL: Poz. 176: 10 najwolniejszych testów silnika i skrócenie ich bez #[ignore] i bez utraty pokrycia.
ZMIANY/COMMIT: brak zmian w kodzie (worktree czyste poza raportem; tymczasowe edycje testu i Cargo.toml cofnięte). Commit zawiera wyłącznie ten raport. Baza: aa43ad4563, gałąź claude-wip/d5-tczas.

TESTY:
- Pomiar PRZED (ten sam stan kodu, cargo test --no-run --all-targets z CARGO_INCREMENTAL=0 i prywatnym CARGO_TARGET_DIR): 50 binarek testowych uruchomionych pojedynczo, --test-threads=1, libtest JSON z exec_time na test (RUSTC_BOOTSTRAP=1 tylko w czasie uruchomienia binarki). Wynik: 5721 testów ok, 0 failed, 10 ignored (istniejące, nie ruszane). Suma exec_time 2588 s. Surowe dane: /tmp/claude-0/s/978716030049/scratchpad/tczas-pre/ (pliki *.txt, po jednym na binarkę) oraz lista binarek /tmp/claude-0/s/978716030049/scratchpad/tczas-bins.txt.
- Uwaga o warunkach: 4 rdzenie współdzielone z innymi tematami, więc czasy są zaszumione. Testy działają jednowątkowo, więc czas wall exec_time na test jest praktycznie równy czasowi CPU; user na poziomie binarki ≈ real (np. suite_g03: real 389,2 s, user 383,3 s).
- Pomiar PO: NIE WYKONANO, bo nie wprowadzono zmian w testach ani w kodzie (patrz niżej).
- Bramki K3: cargo test wszystkich 50 celów zielone (pomiar PRZED, 0 failed, w tym suite_guard); cargo fmt --check: OK; git diff --check: OK. clippy -D warnings NIE uruchamiano ponownie, bo nie ma zmian w kodzie.

K1 — 10 najwolniejszych testów (wall, single-thread, PRZED):
| # | czas [s] | test | plik:linia | binarka |
|---|---|---|---|---|
| 1 | 173,97 | p6_d4_overlay_deposits::overlay_deposits_match_web_on_golden_seeds_168x120 | tests/p6_d4_overlay_deposits.rs:186 | suite_g03 |
| 2 | 64,94 | p6_badania_gracza_replay::every_vector_case_replays_on_the_engine_state_by_state | tests/p6_badania_gracza_replay.rs:119 | suite_g03 |
| 3 | 53,03 | p6_pm_displayname_a::city_state_labels_match_web_rule_for_two_seeds | tests/p6_pm_displayname_a.rs:72 | suite_g09 |
| 4 | 38,31 | p6_d4_golden_large::p6_d4_large_fast_maps_match_web | tests/p6_d4_golden_large.rs:104 | suite_g09 |
| 5 | 35,90 | p6_d4_start_hex::start_hex_matches_web_on_standard_maps | tests/p6_d4_start_hex.rs:220 | suite_g10 |
| 6 | 35,01 | p6_8i_pick::pick_auto_improvements_matches_pinned_web_vectors | tests/p6_8i_pick.rs:325 | suite_g08 |
| 7 | 33,66 | p6_d4_player_cluster::islands_30_without_city_states_have_no_player_cluster | tests/p6_d4_player_cluster.rs:370 | suite_g08 |
| 8 | 33,53 | p6_produkcja_nauka::advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools | tests/p6_produkcja_nauka.rs:277 | suite_g10 |
| 9 | 28,95 | p6_wojna_hamulec::k4_deklaracje_hamulca_maja_relacje_war_produkcja_40_tur | tests/p6_wojna_hamulec.rs:128 | suite_g10 |
| 10 | 26,41 | p6_stan_ulepszenia_territory::heksy_terytorium_with_forts_matches_pin | tests/p6_stan_ulepszenia_territory.rs:158 | suite_g09 |

Przyczyna (udokumentowana tylko dla #1; pozostałe: lokalizacja i czas, bez analizy przyczyny):
- Test #1 (5 ziaren, check_size("Standardowy")): czas wynika niemal w całości z PlayableGame::new (generowanie mapy): kolejno 67,7 s, 10,9 s, 28,4 s, 10,1 s, 74,1 s (tests/p6_d4_overlay_deposits.rs:~147-150 w wersji instrumentowanej; w oryginale check_size). Porównanie: state_overlays < 1 ms, frame_overlays 44-84 ms. Próbkowanie gdb (3-4 zrzuty stosu) pokazało gorące ścieżki w produkcie: civ_engine::domain::mapgen::rivers_e2::{enforce_max_dry_lowland_patches, fill_inner, try_drain_dry_patch_from_relief, try_force_river_through_dry_patch}, rivers_d::grid::build_grid_route_candidates, rivers_d::collect_river_path_hex_keys, rivers_c::medium::finalize_medium_path (insert do HashMap), rivers_a::walk::estimate_land_centroid_from_seed. Czyli pętle retry generatora rzek w src/domain/mapgen/rivers_*.rs.
- Eksperyment (odrzucony, cofnięty): [profile.dev.package.civ-engine] opt-level = 3. Wynik: 65,0 / 11,1 / 27,7 / 9,4 / 70,4 s, czyli brak zysku. Wąskie gardło jest algorytmiczne, nie w poziomie optymalizacji.

Dlaczego nie skrócono w tej rundzie:
- Skrócenie #1 wymaga zmiany generatora mapy (rust-port/engine/src/domain/mapgen/rivers_*.rs), a to jest poza allowlistą (tests/** bez suite_guard.rs, Cargo.toml tylko profil testów, katalog runu).
- Skrócenie przez zmniejszenie liczby ziaren/map/tur narusza K2 (zakaz usuwania seedów, przypadków i liczby tur). Nie zrobiono tego.
- Pozostałe 9 testów: nie zbadano przyczyn, bo bez zmiany w src/ i bez zmiany liczby przypadków nie widać przestrzeni do skrócenia bez naruszenia K2. Do zbadania w następnej rundzie (pierwsze kandydaty: #2 p6_badania_gracza_replay, #3 p6_pm_displayname_a, #4 p6_d4_golden_large, generacja mapy w tych testach).
- Mutacje (K2): nie dotyczy, bo nie zmieniono żadnego testu.

BLOKADY:
- Brak możliwości skrócenia #1 (i prawdopodobnie #3, #4, #5, #7, #10 o tym samym kosztcie generacji) bez zmiany produktu poza allowlistą.
- Limit czasu CI: łącznie 2588 s tylko na 50 binarkach testowych, z czego top 10 to ok. 0,6 tej sumy (sumy częściowe wymagają ponownego policzenia w kolejnej rundzie).

RUNDY: 1/10. Werdykt: DECISION_REQUIRED. Brak FAIL i brak regresji testów.

DECYZJA WYMAGANA (właściciel):
(a) Zezwolić na zmianę rust-port/engine/src/domain/mapgen/rivers_* jako przyspieszenie generatora (tylko bez zmiany wyniku; parytet z webem musi pozostać zielony), albo
(b) zaakceptować czas i wyjąć test #1 do osobnego targetu wolnego (wzorzec suite_slow, test = false) z osobnym krokiem CI, co wymaga zmiany Cargo.toml poza profilem (poza allowlistą), albo
(c) przyjąć czas bez zmian.
Rekomendacja Operatora: (a) jako osobny temat, bo jest to jedyny sposób skrócić #1 bez utraty pokrycia.

NASTĘPNY KROK: czekam na decyzję właściciela w sprawie (a)/(b)/(c); po niej runda 2 z pomiarem po i analizą przyczyn #2-#10.
DEPLOY/PUSH: NIE WYKONANO
