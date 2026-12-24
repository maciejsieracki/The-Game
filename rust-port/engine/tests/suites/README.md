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
Strażnik suite_guard czerwieni, gdy wolny target nie ma obu kroków albo należy też do grupy.
Próg wejścia: 60 s solo (pomiar lokalny).

## Koszt przebudowy

Pomiar lokalny (operator R1, ta sama współdzielona maszyna; czasy wall obciążone, czas CPU stabilniejszy):

- Przebudowa po edycji jednego pliku testu (`touch tests/p6_m03_centers.rs`, przebudowa celu): PRZED 2,7 s (1 binarka), PO 22 s (przebudowa grupy 48 modułów i linkowanie). Ten koszt przyjęto świadomie w zamian za krótszy bieg w CI.
- Build od zera (`cargo test --locked --all-targets --no-run`): PRZED real 18m28s, target 3,7 GB; PO real 16m03s, target 1,5 GB.
- Krok „All engine targets” w CI: PRZED Linux 1779 s, Windows 3345 s (run 51319405355, commit 3e55584ee); PO Linux 919 s, Windows 1486 s (run 51350733561, commit ecfcb2ee7). Pomiar PO pochodzi z rundy 1 układu; runda 2 przesunęła moduły między g04–g12 i p6_d4_start_hex. Ponowny pomiar na bieżącym commicie wymaga osobnej autoryzacji push. Run 51350733561 zakończył się failure na obu jobach (Linux: exit 101, Windows: exit 1) tym samym testem `edge_tax_for_work_amount_bitexact` (tests/p6_repin_d_work_tax_edge.rs, panic w linii 40). Commit ecfcb2ee7 nie zawiera poprawki 9f0fa1973 (src/domain/work_tax.rs), obecnej w 3e55584ee i w bazie wip, więc porównanie czasów przecina commity różniące się źródłem. Na bieżącym commicie ten test przechodzi (pełny bieg, 0 failed).
- Uzasadnienie 12 grup: przy pomiarze (569 plików, 12 grup po ok. 48) krok testów był 1,94× krótszy (Linux) i 2,25× (Windows) przy progu 1,5×. Więcej grup skraca przebudowę po edycji, ale zwiększa liczbę binarek do linkowania; mniej grup działa odwrotnie. Inna liczba grup nie była mierzona.
- Dodanie jednego pliku (probe na kopii, 2026-12-24): przydział sortowany po kolejności alfabetycznej zmieniał 13 plików (12 grup + README) dla nazwy w środku alfabetu i 2 dla nazwy na końcu; przydział po skrócie nazwy (sha256, sól GROUP_SALT) zmienia 1 plik grupy i nic więcej (5 probe'ów: 5 różnych nazw, 5 różnych grup, README i Cargo.toml bez zmian).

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
