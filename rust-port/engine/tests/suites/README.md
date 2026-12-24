# Grupy testów silnika (D5 TESTY-ENGINE-BINARKI)

Plik `tests/<stem>.rs` jest albo samodzielnym targetem o nazwie `<stem>`,
albo modułem grupy `suite_gNN`. Mapa: `python3 tests/suites/generate.py`.

Przydział do grupy zależy tylko od nazwy pliku (skrót sha256 z solą `GROUP_SALT`
modulo liczba grup). Gdzie leży plik:

    grep -l '"../<stem>.rs"' tests/suites/g*.rs

README nie wypisuje listy plików: zmieniałaby się przy każdym dodaniu testu.

Jeden dawny plik testowy:

    cargo test --locked --test suite_gNN <stem>::

Wyjątek `combat` (grupa `suite_g05`): filtr to podciąg nazwy testu, więc `combat::` łapie też testy
`X_combat::` z tej samej binarki. Sprawdź `cargo test --locked --test suite_gNN combat:: -- --list`
i w razie potrzeby dopisz `-- --skip <nazwa>::`.

Cała grupa: `cargo test --locked --test suite_gNN`. Samodzielne targety: `cargo test --locked --test <stem>`.

Stare nazwy: przed zgrupowaniem każdy plik był osobnym targetem `<stem>`. Logi w `dyspozycje/rust-port/**` są historyczne i nie były edytowane; wywołanie `--test <stem>` z nich odpowiada dziś `--test suite_gNN <stem>::` (grupa: grep z wyżej) albo samodzielnemu `--test <stem>` z tabeli poniżej.

## Wolne testy (osobny krok CI)

Wpisy `SLOW_TESTS` w generate.py: samodzielny target z `test = false` w sekcji GENERATED Cargo.toml.
`cargo test --all-targets` (krok „All engine targets”) go nie buduje ani nie uruchamia.
Krok „Slow engine targets” w rust-engine.yml (Linux i Windows) uruchamia go zawsze
(`if: always() && !cancelled()`), a krok „Clippy (slow targets)” lintuje go osobnym wywołaniem `--test`.
Strażnik suite_guard czerwieni, gdy wolny target nie ma dokładnie jednego kroku testów i jednego clippy na Linuksie i na Windows, gdy w kroku wolnym stoi nie-wolny target, gdy wolny stoi w kroku głównym, albo gdy wolny target należy też do grupy.
Próg wejścia: 60 s solo (pomiar lokalny).

## Koszt przebudowy

Pomiary lokalne (operator R1, 10-operator-r1.md; ta sama współdzielona maszyna, czasy wall obciążone):

- Build od zera (przed zmianą układu, commit 9ab6cf777): real 7m13s, user 22m30s.
- Build przyrostowy po zmianie układu (deps już skompilowane): real 4m00s, user 11m47s. Nie jest porównywalny z buildem od zera.
- Czas przebudowy po edycji jednego pliku testu nie był mierzony w R1.
- Dodanie jednego pliku testu (probe na kopii, R1): przydział po kolejności alfabetycznej (przed zmianą) zmieniał 13 plików (12 × g*.rs + README) dla nazwy na początku lub w środku alfabetu i 2 dla nazwy na końcu. Przydział po skrócie nazwy (sha256 z solą GROUP_SALT): dodanie zmienia 1 plik g*.rs; zmiana nazwy 2 pliki g*.rs; README i Cargo.toml bez zmian (R1, sekcja G1).
- Rozmiary grup (R1, układ po wydzieleniu wolnych): 41–54 przy 571 plikach w grupach, max/min 1,317 (próg 1,6). Inna liczba grup nie była mierzona.

Pomiary CI (branch rust-port-wip/civ3-claude-20261220, stan przed zmianą tematu, krok „All engine targets”; w obu jobach silnika ten krok zakończony failure; cytowane w 10-operator-r1.md):

- run 51536482487 (push 07:30): Linux 2135 s, Windows 2123 s; konkluzja jobów: cancelled.
- run 51524394030 (push 06:12): Linux 1459 s, Windows 2760 s; konkluzja jobów: failure.

Pomiar CI układu po zmianie: NIE WYKONANO (wymaga push; poza tą rundą).

## Samodzielne targety

| target | powód |
| --- | --- |
| `ai_turn` | wykryte: `crate::` w tests/ai_turn.rs wymaga korzenia crate'a tego pliku |
| `bridge_contract` | CI i tests/bridge_contract.cjs uruchamiają `cargo test --test bridge_contract` (D5-38); nazwa targetu bez zmian |
| `p4_1i6_dlugi` | wolny, 211.2 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p4_1j_general_target_vectors` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_bounds` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_pin_vectors` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_state` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_364_render_frame` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p4_371_reselect` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p4_407_fq_speed_bridge` | wolny, 110.5 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p4_417a_manual_body_vectors` | zależy od liczby wątków (available_parallelism, thread::scope) |
| `p4_save_load_bridge` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p6_combat_harness` | wywoływany przez skrypt mutacji (`cargo test --test p6_combat_harness`); nazwa targetu zachowana |
| `p6_combat_nan_inf` | wywoływany przez skrypt mutacji (`cargo test --test p6_combat_nan_inf`); nazwa targetu zachowana |
| `p6_d4_golden_maps_168x120` | wolny, 176.3 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_d4_relief_seeds` | wolny, 230.0 s solo; `test = false`, osobny krok CI: 24 przypadki, suma solo, pomiar lokalny; wczesniej w glownym kroku |
| `p6_d4_start_city_names` | wolny, 119.7 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_k5loop_wiring_a_pin` | wolny, 147.6 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_m07a_grow` | ustawia env CIV_RIVER_PROFILE i czyta/zeruje globalny profil rzek (stan procesu) |
| `p6_m07b2_coast` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_coast`); nazwa targetu zachowana |
| `p6_m07b2_edges` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_edges`); nazwa targetu zachowana |
| `p6_m07b2_q2r4` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b2_q2r4`); nazwa targetu zachowana |
| `p6_m07b3_q3` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b3_q3`, mutate_m07b3_q3.py); nazwa targetu zachowana |
| `p6_m07b4_q4` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b4_q4`, mutate_m07b4_q4.py); nazwa targetu zachowana |
| `p6_m07b_turn` | wywoływany przez skrypt mutacji (`cargo test --test p6_m07b_turn`); nazwa targetu zachowana |
| `p6_repin_wojna_2_r4_save` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_repin_wojna_3_hook` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_repin_wojna_d_nav` | ustawia globalne nadpisanie war_all_in_capital (stan procesu) |
| `p6_sesja_ai_b` | wolny, 124.6 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_sesja_ai_c_players` | wolny, 78.0 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_ustaw_adv_a` | wolny, 125.8 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_ustaw_trudnosc_a` | wolny, 83.2 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `p6_wire_war_state` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_wire_war_state_snapshot` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_erawar_save` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_meta_flags` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_snapshot_flags` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_snapshot_load` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `parity_suite` | CI uruchamia `cargo test --test parity_suite`; nazwa targetu bez zmian |
| `r3d_bitwa_dto_kontrakt` | wolny, 65.8 s solo; `test = false`, osobny krok CI: suma przypadkow solo, pomiar lokalny |
| `r3d_podswietlenie_budowy` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `r3d_sejw_stan_3d` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `replay` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `save_load` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `suite_guard` | strażnik rejestracji (K6); nie może być modułem grupy, która sprawdza |
| `terrain_movement_fix` | wykryte: `crate::` w tests/terrain_movement_fix.rs wymaga korzenia crate'a tego pliku |
| `view_overlays_siege_wonder_save` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
