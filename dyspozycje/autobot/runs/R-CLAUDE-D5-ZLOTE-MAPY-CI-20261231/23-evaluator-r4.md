STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Ocenany commit e3b0f076123d2c59b3d34d1f4798b3600eec6862 (gałąź claude-wip/d5-zlote, parent 8a326c5c3d). Diff względem bazy dispatchu ad37b028e5: 16 plików, wszystkie `A` wyłącznie w katalogu runu R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/. Zero zmian w rust-port/ (w tym engine/Cargo.toml i engine/tests/), w gra/ i w WERSJE.md. Zakres mieści się w allowliście runu. `git diff --check ad37b028e5 HEAD`: rc=0. Evaluator nie commitował ani nie zmieniał kodu.
TESTY:
- Świeży worktree tylko do odczytu w scratchpadzie, na e3b0f07612 (usunięty po ocenie, także prywatny CARGO_TARGET_DIR).
- Klasyfikator `16f-klasyfikacja-r4.py` uruchomiony `python3 -I` na `rust-port/engine/tests`: wyjście bajt-w-bajt równe `16f-klasyfikacja-r4.tsv` (4868 wierszy: 4773 bez-generatora, 22 GEN-bez-oczekiwania, 72 GOLDEN).
- Każdy z 72 testów GOLDEN ma pomiar PRZED w 16c/16d/16e/16f-pomiar-*.tsv (wszystkie rc=0, passed). Brak niezmierzonego testu GOLDEN. Czasów nie mierzyłem ponownie (koszt kilkunastu minut testów i kompilacji); liczby oceniam na podstawie plików operatora.
- `python3 -I rust-port/engine/tests/suites/generate.py --check`: OK, rc=0.
- `cargo fmt --all -- --check` (stable, drzewo rust-port identyczne z ad37b028e5): rc=0. Toolchain 1.100.1 nie jest zainstalowany lokalnie, więc bramki operatora na 1.100.1 nie odtworzyłem dosłownie.
- `cargo test --locked --test suite_guard`: 36 passed, 0 failed, rc=0.
- `cargo test --locked --test parity_suite map_generator_golden_vector`: 1 passed, rc=0.
- `cargo clippy` nie uruchamiałem ponownie (drzewo rust-port identyczne z bazą; operator podaje rc=0).
- Wykluczenia: `16f-wykluczone-r4.tsv` zawiera 11 pozycji. Wszystkie 4 testy p6_d4_civ_capacity są `#[ignore]` (potwierdzone w pliku). Pozostałe 7 pozycji istnieje i jest poprawnie niezłotych.
BLOKADY:
1. Cel skrócenia nie jest osiągnięty bez osłabienia. Jedyny kandydat (opt-level 3, profil testowy) jest nierozstrzygnięty, bo rozrzut przebiegów nie jest zmierzony. Zgodnie z dispatchem jest to raport z liczbami, a nie blokada procesu.
2. Brak pomiaru PO, bo nie ma zmiany kodu. Zgodnie z klauzulą awaryjną dispatchu.
3. DECISION_REQUIRED nie jest potrzebne. Web nie jest konieczny do rozstrzygnięcia tych punktów.
RUNDY: 4/10 (ten sam ID i gałąź claude-wip/d5-zlote)
NASTĘPNY KROK: Final Control r4. Najpierw poprawić wykluczenia (ustalenie 1 poniżej), potem ocena FC.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (dla Obrony / Operatora):
1. Plik `dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16f-wykluczone-r4.tsv` jest niepełny. Raport 18-operator-r3.md (linia 32) i commit message podają „22 z generatorem bez zapisanego oczekiwania” oraz „wykluczenia plik po pliku (11 testów)”. Klasyfikator daje 22 wiersze GEN-bez-oczekiwania, a plik wykluczeń ma tylko 11. Brakujące 11 testów: `map_generator.rs` (`map_dimensions_and_seed_are_stable`, `invalid_dimensions_are_rejected_before_allocation`, `repeated_generation_is_byte_for_byte_deterministic`, `world_types_and_default_seed_match_typescript_contract`), `mapgen_gen_opts.rs` (`gestosc_medium_wszedzie_nie_zmienia_mapy`, `gestosc_relief_pustynia_las_zmieniaja_mape_zgodnie_z_kierunkiem_weba`, `seed_zero_z_opcjami_jak_seed_domyslny`, `udzial_ladu_zmienia_mape_i_jest_ograniczony_jak_web`), `playable_mapgen_d1b.rs` (`world_density_changes_map_in_web_direction`, `land_fraction_changes_land_share_in_web_direction`, `session_uses_opts_and_first_city_regenerates_same_map`). Oczekiwana poprawka: dopisać te 11 wierszy do `16f-wykluczone-r4.tsv` z uzasadnieniem (porównanie wewnętrzne, determinizm lub wymiary, bez zapisanego wektora), a w 18-operator-r3.md sprostować liczbę pozycji lub opis „plik po pliku”. Nie zmienia to wyniku K1: żaden z tych 11 testów nie jest złotą mapą według zawężonej definicji, więc nie wymaga pomiaru.
2. Nit: nagłówek komentarza w `16f-klasyfikacja-r4.py` (linia 6) mówi „python3 -I klasyfikacja3.py <katalog tests/>”, a plik nazywa się `16f-klasyfikacja-r4.py`. Oczekiwana poprawka: poprawić nazwę w komentarzu.
3. Nit: pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `19-evaluator-r3.md`, `21-final-control-r3.md` są nieśledzone w wt-zlote i nie wchodzą do commita. Zgodnie z raportem operatora jest to zamierzone. Nie wymaga działania poza zachowaniem ich poza commitem.
