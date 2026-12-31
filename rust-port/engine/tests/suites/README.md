# Grupy testów silnika (D5 TESTY-ENGINE-BINARKI)

Plik `tests/<stem>.rs` jest albo samodzielnym targetem o nazwie `<stem>`,
albo modułem grupy `suite_gNN`. Mapa: `python3 tests/suites/generate.py`.

Jeden dawny plik testowy:

    cargo test --locked --test suite_g01 <stem>::

Wyjątek `combat`: filtr `combat::` łapie też testy `data_units_combat::` (filtr to podciąg nazwy testu). Dla stemu `combat` dopisz wyłączenie:

    cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::

(7 testów; bez `--skip` 13.)

Cała grupa: `cargo test --locked --test suite_g01`. Samodzielne targety: `cargo test --locked --test <stem>`.

Stare nazwy: przed zgrupowaniem każdy plik był osobnym targetem `<stem>`. Logi w `dyspozycje/rust-port/**` są historyczne i nie były edytowane; wywołanie `--test <stem>` z nich odpowiada dziś `--test suite_gNN <stem>::` (grupa wg sekcji „Grupy”; dla `combat` z `-- --skip data_units_combat::`, patrz wyżej) albo samodzielnemu `--test <stem>` z tabeli poniżej.

## Koszt przebudowy

Pomiar lokalny (operator R1, ta sama współdzielona maszyna; czasy wall obciążone, czas CPU stabilniejszy):

- Przebudowa po edycji jednego pliku testu (`touch tests/p6_m03_centers.rs`, przebudowa celu): PRZED 2,7 s (1 binarka), PO 22 s (przebudowa grupy 48 modułów i linkowanie). Ten koszt przyjęto świadomie w zamian za krótszy bieg w CI.
- Build od zera (`cargo test --locked --all-targets --no-run`): PRZED real 18m28s, target 3,7 GB; PO real 16m03s, target 1,5 GB.
- Krok „All engine targets” w CI: PRZED Linux 1779 s, Windows 3345 s (run 51319405355, commit 3e55584ee); PO Linux 919 s, Windows 1486 s (run 51350733561, commit ecfcb2ee7). Pomiar PO pochodzi z rundy 1 układu; runda 2 przesunęła moduły między g04–g12 i p6_d4_start_hex. Ponowny pomiar na bieżącym commicie wymaga osobnej autoryzacji push. Run 51350733561 zakończył się failure na obu jobach (Linux: exit 101, Windows: exit 1) tym samym testem `edge_tax_for_work_amount_bitexact` (tests/p6_repin_d_work_tax_edge.rs, panic w linii 40). Commit ecfcb2ee7 nie zawiera poprawki 9f0fa1973 (src/domain/work_tax.rs), obecnej w 3e55584ee i w bazie wip, więc porównanie czasów przecina commity różniące się źródłem. Na bieżącym commicie ten test przechodzi (pełny bieg, 0 failed).
- Uzasadnienie 12 grup: przy pomiarze (569 plików, 12 grup po ok. 48) krok testów był 1,94× krótszy (Linux) i 2,25× (Windows) przy progu 1,5×. Więcej grup skraca przebudowę po edycji, ale zwiększa liczbę binarek do linkowania; mniej grup działa odwrotnie. Inna liczba grup nie była mierzona.

## Samodzielne targety

| target | powód |
| --- | --- |
| `ai_turn` | wykryte: `crate::` w tests/ai_turn.rs wymaga korzenia crate'a tego pliku |
| `bridge_contract` | CI i tests/bridge_contract.cjs uruchamiają `cargo test --test bridge_contract` (D5-38); nazwa targetu bez zmian |
| `p4_1j_general_target_vectors` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_bounds` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_pin_vectors` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_1j_planned_march_state` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p4_364_render_frame` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p4_371_reselect` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p4_417a_manual_body_vectors` | zależy od liczby wątków (available_parallelism, thread::scope) |
| `p4_save_load_bridge` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `p6_combat_harness` | wywoływany przez skrypt mutacji (`cargo test --test p6_combat_harness`); nazwa targetu zachowana |
| `p6_combat_nan_inf` | wywoływany przez skrypt mutacji (`cargo test --test p6_combat_nan_inf`); nazwa targetu zachowana |
| `p6_d4_biome_stats` | wykryte: `crate::` w tests/p6_d4_relief_seeds_vectors/canon.rs wymaga korzenia crate'a tego pliku |
| `p6_d4_deposit_stats` | wykryte: `crate::` w tests/p6_d4_relief_seeds_vectors/canon.rs wymaga korzenia crate'a tego pliku |
| `p6_d4_relief_seeds` | wykryte: `crate::` w tests/p6_d4_relief_seeds_vectors/canon.rs wymaga korzenia crate'a tego pliku |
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
| `p6_wire_war_state` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_wire_war_state_snapshot` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_erawar_save` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_meta_flags` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_snapshot_flags` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `p6_zapis_migracje_snapshot_load` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `parity_suite` | CI uruchamia `cargo test --test parity_suite`; nazwa targetu bez zmian |
| `r3d_podswietlenie_budowy` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `r3d_sejw_stan_3d` | wykryte: `crate::` w tests/common/render_session.rs wymaga korzenia crate'a tego pliku |
| `replay` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `save_load` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |
| `suite_guard` | strażnik rejestracji (K6); nie może być modułem grupy, która sprawdza |
| `terrain_movement_fix` | wykryte: `crate::` w tests/terrain_movement_fix.rs wymaga korzenia crate'a tego pliku |
| `view_overlays_siege_wonder_save` | wykryte: `crate::` w src/domain/save_load.rs wymaga korzenia crate'a tego pliku |

## Grupy

### suite_g01 (51 plików)

`assets_manifest`, `barbarian_land_phase_composition`, `barbarian_raw_owner_boundary`, `barbarian_session_map_projection`, `barbarians`, `bridge_add_player`, `building_costs`, `city_growth`, `city_id`, `city_panel_web_vectors`, `combat`, `combat_ai_multipliers`, `counter_multipliers`, `data_buildings_tech`, `data_civilizations`, `data_compliance`, `data_economy_society`, `data_entity_ids`, `data_loader`, `data_terrain_map`, `data_units_combat`, `derived_values`, `diplo_list_kontakty_nowa_gra`, `diplo_list_view`, `diplo_list_web_vectors`, `diplomacy`, `economy_city_vectors`, `economy_city_vectors_r3`, `economy_city_vectors_r4`, `events`, `hex_terrain`, `improvements`, `map_generator`, `mapgen_gen_opts`, `odswiezanie_drogi`, `odswiezanie_ramka`, `owner_ref`, `p4_1b_map_view`, `p4_1b_river_trim`, `p4_1b_road_mask`, `p4_1c_fog_view`, `p4_1h_cancel_planned_march`, `p4_1h_move_model`, `p4_1h_move_q6`, `p4_1h_preview_path`, `p4_1h_rj_repin`, `p4_1i1_battle_outcome`, `p4_1i1b_battle_instant`, `p4_1i2_frame`, `p4_1i2_frame_fire`, `p4_1i3_actions`

### suite_g02 (51 plików)

`p4_1i5a_move_shot`, `p4_1i5b_siege_actions`, `p4_1i5b_support`, `p4_1i6_dlugi`, `p4_1q6_2_build_highlight`, `p4_364_awaiting_seat`, `p4_364_bridge_layers`, `p4_364_dto_bridge`, `p4_364_fog_save`, `p4_404_move_order`, `p4_407_fq_speed_bridge`, `p4_415_attack_orders`, `p4_416_siege_manual_order`, `p4_417a_manual_mode_state`, `p4_fq_speed`, `p6_1_civ_entry_epoch`, `p6_1_first_player_city`, `p6_1_owner_seats`, `p6_1_rng_mulberry`, `p6_1b_playerstate`, `p6_1c_braz_access`, `p6_1c_llama_seed`, `p6_1c_start_cluster`, `p6_1c_tables`, `p6_1d_city_names`, `p6_1d_civ_bonuses`, `p6_1d_tables`, `p6_1e_civ_gaps`, `p6_1e_civ_matrix`, `p6_1e_civ_names`, `p6_1e_js_compat`, `p6_1e_tables`, `p6_23_fort`, `p6_23_hexmove`, `p6_23_improvements`, `p6_23_order`, `p6_23_tables`, `p6_4_core`, `p6_4_embark`, `p6_4_march`, `p6_4_rally`, `p6_4_scout`, `p6_4_tables`, `p6_5a_cost`, `p6_5a_display`, `p6_5a_ruch`, `p6_5a_stack`, `p6_5a_tables`, `p6_5b_bonuses`, `p6_5b_format`, `p6_5b_manpower`

### suite_g03 (51 plików)

`p6_5b_replenish`, `p6_5b_tables`, `p6_6a_conquest`, `p6_6a_founding`, `p6_6a_hexclear`, `p6_6a_tables`, `p6_6a_visibility`, `p6_6b_cities_ensure`, `p6_6b_cities_found`, `p6_6b_display`, `p6_6b_empire`, `p6_6b_lists`, `p6_6b_percent`, `p6_6b_tables`, `p6_7a_empire`, `p6_7a_growth`, `p6_7a_post_central`, `p6_7a_tables`, `p6_7a_tempo`, `p6_7b_cost`, `p6_7b_gate`, `p6_7b_nfd`, `p6_7b_pool`, `p6_7b_spichlerz`, `p6_7b_tables`, `p6_8a_building_upgrades`, `p6_8a_pending_improvements`, `p6_8a_production_costs`, `p6_8a_vectors`, `p6_8b2_p2_gaps`, `p6_8b2_p2_vectors`, `p6_8b_c2a_vectors`, `p6_8b_c2b_vectors`, `p6_8b_c2c_vectors`, `p6_8b_helpers_vectors`, `p6_8b_p1b_vectors`, `p6_8c_vectors`, `p6_8d_citizen_upkeep`, `p6_8d_gold_deficit`, `p6_8d_mennica_grace`, `p6_8d_wealth`, `p6_8e_upkeep_p1`, `p6_8e_upkeep_p2`, `p6_8g_hook`, `p6_8g_okolica`, `p6_8g_web_vectors`, `p6_8g_web_vectors_r4`, `p6_8h2_active_access`, `p6_8h2_capital_labels`, `p6_8h2_society_inputs`, `p6_8h_access`

### suite_g04 (51 plików)

`p6_8i_pick`, `p6_8i_relief`, `p6_8j_guards`, `p6_8j_order`, `p6_8j_society`, `p6_adv_city_econ_heal`, `p6_adv_city_econ_pipeline`, `p6_adv_q2a_pipeline`, `p6_adv_q3_pipeline`, `p6_adv_q4_pipeline`, `p6_adv_q4_preview`, `p6_adv_q5_tick`, `p6_adv_q6_wire`, `p6_ai_peace_city_offer`, `p6_aipeace_balans`, `p6_badania_gracza`, `p6_badania_gracza_bridge`, `p6_badania_gracza_replay`, `p6_battle_setup`, `p6_battle_setup_units`, `p6_brake_inputs`, `p6_brake_inputs_vectors`, `p6_city_towers`, `p6_combat_melee`, `p6_counter_falangita`, `p6_cred_hak_bridge`, `p6_cred_hak_kolejnosc`, `p6_cred_wojna`, `p6_cred_wojna_forced`, `p6_cred_wojna_vectors`, `p6_cred_wojna_vectors_r2`, `p6_credibility`, `p6_d4_civ_capacity`, `p6_d4_cluster_center_branches`, `p6_d4_gen_progress`, `p6_d4_genopts_session`, `p6_d4_golden_maps`, `p6_d4_golden_maps_108x74`, `p6_d4_golden_maps_168x120`, `p6_d4_land_modes`, `p6_d4_player_cluster`, `p6_d4_rival_distance`, `p6_d4_start_city_names`, `p6_d4_start_hex`, `p6_d4_start_variants`, `p6_dyplo_multiwar2_balance`, `p6_dyplo_multiwar2_eraign`, `p6_dyplo_multiwar2_peace_ai`, `p6_dyplo_multiwar2_peace_helpers`, `p6_dyplo_multiwar2_tick`, `p6_dyplo_multiwar_gates`

### suite_g05 (51 plików)

`p6_dyplo_multiwar_interciv`, `p6_dyplo_multiwar_peace`, `p6_dyplomacja_multiwar3_d`, `p6_dyplomacja_multiwar3_e`, `p6_dyplomacja_multiwar3_f`, `p6_dyplomacja_multiwar3_g`, `p6_dyplomacja_profil_wojny_pokoju`, `p6_dyplomacja_truce_aggressor`, `p6_econ_post_e2e`, `p6_econ_post_unit`, `p6_eliminacja`, `p6_empirefood_e2e`, `p6_empirefood_unit`, `p6_forced_war_g1`, `p6_forced_war_g2`, `p6_forced_war_g3`, `p6_forced_war_g3b`, `p6_heal_maxhp_wire`, `p6_js_math_equiv`, `p6_js_max0`, `p6_js_max0_rest`, `p6_js_max_sign`, `p6_js_round_minus_zero`, `p6_k5_auto_vectors`, `p6_k5_blow_env`, `p6_k5doc_cavalry`, `p6_k5doc_geometry`, `p6_k5doc_state`, `p6_k5doc_t1`, `p6_k5doc_t4a`, `p6_k5doc_t4b`, `p6_k5doc_t4c`, `p6_k5doc_t4e`, `p6_k5doc_t5a`, `p6_k5doc_t5b`, `p6_k5doc_t7a`, `p6_k5doc_t7b`, `p6_k5doc_t8`, `p6_k5doc_target`, `p6_k5loop_adapter`, `p6_k5loop_auto_v1v5v6`, `p6_k5loop_auto_v2v7`, `p6_k5loop_close`, `p6_k5loop_close_r2`, `p6_k5loop_close_r3`, `p6_k5loop_close_r4`, `p6_k5loop_outcome_pin`, `p6_k5loop_siege_atk_a`, `p6_k5loop_siege_atk_b`, `p6_k5loop_siege_def`, `p6_k5loop_tags_rest`

### suite_g06 (51 plików)

`p6_k5loop_wiring_a`, `p6_k5loop_wiring_a_pin`, `p6_k5loop_wiring_b`, `p6_k5loop_wiring_b_pin`, `p6_kapitulacja`, `p6_m00_skeleton`, `p6_m01_climate`, `p6_m01_earth_mask`, `p6_m01_maphex_pin_snapshot`, `p6_m01_maphex_types`, `p6_m01_params_shape`, `p6_m01_prims`, `p6_m02_deposit_river`, `p6_m02_float_parse`, `p6_m02_generator`, `p6_m02_new_game`, `p6_m02_quality`, `p6_m02_tables`, `p6_m03_centers`, `p6_m03_earth`, `p6_m03_edges`, `p6_m03_jsmath`, `p6_m03_masks`, `p6_m03_strait`, `p6_m03_tables`, `p6_m04_border`, `p6_m04_classify`, `p6_m04_reapply`, `p6_m04_tables`, `p6_m05a_cover`, `p6_m05a_masses`, `p6_m05a_relief`, `p6_m05a_tables`, `p6_m05b_grow`, `p6_m05b_helpers`, `p6_m05b_tables`, `p6_m06a2_landsea`, `p6_m06a3_climate`, `p6_m06a4_chan`, `p6_m06a4_jagged`, `p6_m06a4_landsea`, `p6_m06a4_trim`, `p6_m06a5_landfrac`, `p6_m06a5_landfrac_edge`, `p6_m06a6_pangea`, `p6_m06a7_annular`, `p6_m06a8_landsea`, `p6_m06a8_pomiary`, `p6_m06a9_edge`, `p6_m06a9_landsea`, `p6_m06a_landsea`

### suite_g07 (51 plików)

`p6_m06b1_boundary`, `p6_m06b1_cap`, `p6_m06b1_coast`, `p6_m06b1_ocean`, `p6_m06b1_overlay`, `p6_m06b1_tables`, `p6_m06b2_enforce`, `p6_m06b2_finalize`, `p6_m06b2_specks`, `p6_m06b2_tiny`, `p6_m07a_cap`, `p6_m07a_rivers_a`, `p6_m07a_rivers_a_caps`, `p6_m07a_walk`, `p6_m07c_a`, `p6_m07c_b`, `p6_m07d_a`, `p6_m07d_b`, `p6_m07e1_a`, `p6_m07e1_b`, `p6_m07e2_a`, `p6_m07e2_b`, `p6_m08_a`, `p6_m08_b`, `p6_m08_c`, `p6_m09_rivals`, `p6_m09_tables`, `p6_m10_masses`, `p6_m10_placement`, `p6_m10_start_scoring`, `p6_m10_tables`, `p6_m10_v8sort`, `p6_m11_gates`, `p6_m11_integration`, `p6_m11_layout`, `p6_m11_repair`, `p6_m11_tables`, `p6_m12_compute`, `p6_m12_integration`, `p6_m12_spawn`, `p6_m12_tables`, `p6_m13_a`, `p6_m13_b`, `p6_m14_range`, `p6_m14_territory`, `p6_m14_wonder`, `p6_m14_work`, `p6_m15_roads`, `p6_m16_divergence`, `p6_m16_doc`, `p6_m16_gallery`

### suite_g08 (51 plików)

`p6_m16_qualifier`, `p6_m16_rules`, `p6_m16_tables`, `p6_m17_rebuild`, `p6_m17_serialize`, `p6_m17_validate`, `p6_m18_a_generate`, `p6_m18_b_generate`, `p6_oblezenie_glod`, `p6_oblezenie_wejscie`, `p6_oblezenie_wypad`, `p6_order_lane`, `p6_player_order_move_gate`, `p6_player_order_queue`, `p6_pm_displayname_a`, `p6_power_acc_wiring`, `p6_power_army`, `p6_power_battle_acc`, `p6_power_improvements`, `p6_power_nan`, `p6_power_nozeros`, `p6_power_producers`, `p6_power_rest`, `p6_power_sources`, `p6_produkcja_kolejka`, `p6_produkcja_kolejka_vectors`, `p6_r7k7b_zloze_sync`, `p6_r7k7c`, `p6_r7k7c_d3`, `p6_r7k7c_owner_pools`, `p6_r7k7c_wiring_work`, `p6_ranged_damage_nan`, `p6_repin4_vectors`, `p6_repin_a_costmult`, `p6_repin_ai_drogi_qualifier`, `p6_repin_ai_founded_by`, `p6_repin_ai_home`, `p6_repin_ai_nearest_plan`, `p6_repin_ai_war_vectors`, `p6_repin_ai_zakup_needs`, `p6_repin_ai_zakup_purchase`, `p6_repin_ai_zakup_rezerwa`, `p6_repin_armia_follow_auto_merge`, `p6_repin_autoimpr_terrain`, `p6_repin_b2_production`, `p6_repin_b3_route`, `p6_repin_b3_wealth`, `p6_repin_b_ration_era`, `p6_repin_b_recompute_era`, `p6_repin_budynki_b_obrona_web`, `p6_repin_c_construction`

### suite_g09 (51 plików)

`p6_repin_d2_full`, `p6_repin_d2_head`, `p6_repin_d2_imp`, `p6_repin_d2_tail`, `p6_repin_d_economy_mnoznik`, `p6_repin_d_work_tax`, `p6_repin_d_work_tax_edge`, `p6_repin_dyplomacja_dane2_sojusz_nap_ekspansja`, `p6_repin_dyplomacja_dane_sojusz_era`, `p6_repin_dystans_fieldpower`, `p6_repin_dystans_formulas`, `p6_repin_dystans_petla`, `p6_repin_ekon_f_converters`, `p6_repin_ekon_f_m_era`, `p6_repin_ekon_f_popcap`, `p6_repin_ekon_f_storage`, `p6_repin_ekon_f_zelazo_mlyn`, `p6_repin_ekonomia_ceramika_data`, `p6_repin_ekonomia_ceramika_web`, `p6_repin_ekonomia_e_citizen`, `p6_repin_ekonomia_e_spichlerz`, `p6_repin_ekonomia_e_terrain_rates`, `p6_repin_ekonomii_era`, `p6_repin_jednostki`, `p6_repin_oblezenie_cooldown`, `p6_repin_oblezenie_limit_cap`, `p6_repin_oblezenie_limit_lock`, `p6_repin_oblezenie_limit_web`, `p6_repin_oblezenie_maszyny_web_parity`, `p6_repin_oblezenie_obrona`, `p6_repin_rozejm_koniec`, `p6_repin_rozejm_silnik`, `p6_repin_rozejm_wektory_web`, `p6_repin_teren_domain`, `p6_repin_unit_replace_data`, `p6_repin_unit_replace_execute`, `p6_repin_unit_replace_pure`, `p6_repin_wojna_2_battle_mode`, `p6_repin_wojna_2_generals`, `p6_repin_wojna_2_r3_battle_mode`, `p6_repin_wojna_2_r3_nearest_nan`, `p6_repin_wojna_2_r3_planned_march`, `p6_repin_wojna_a_formation`, `p6_repin_wojna_a_leadership`, `p6_repin_wojna_a_promotion`, `p6_repin_wojna_b_ai_general`, `p6_repin_wojna_b_army_consolidation`, `p6_repin_wojna_c_move_range`, `p6_repin_wojna_c_war_brake`, `p6_repin_wojna_d_engage`, `p6_repin_wojna_d_vectors`

### suite_g10 (51 plików)

`p6_sesja_ai_a`, `p6_sesja_ai_b`, `p6_sesja_ai_c_players`, `p6_siege_capital_plunder`, `p6_siege_capture_events`, `p6_siege_city_fortification`, `p6_siege_surrender`, `p6_siege_tactics_activate`, `p6_siege_tactics_approach`, `p6_siege_tactics_approach_k1`, `p6_siege_tactics_autobatch`, `p6_siege_tactics_autophase`, `p6_siege_tactics_blow`, `p6_siege_tactics_blow_env`, `p6_siege_tactics_blow_full`, `p6_siege_tactics_breach`, `p6_siege_tactics_class_adapters`, `p6_siege_tactics_classify`, `p6_siege_tactics_end`, `p6_siege_tactics_endcheck`, `p6_siege_tactics_fastforward`, `p6_siege_tactics_inputs_pos`, `p6_siege_tactics_inputs_terrain`, `p6_siege_tactics_inputs_unit`, `p6_siege_tactics_inputs_wall`, `p6_siege_tactics_loop`, `p6_siege_tactics_loop_body`, `p6_siege_tactics_loop_body_pin`, `p6_siege_tactics_loop_resume`, `p6_siege_tactics_roundcap`, `p6_siege_tactics_siege_tactics_clock`, `p6_siege_tactics_siege_tactics_unit`, `p6_siege_tactics_tower`, `p6_siege_tactics_turnseq`, `p6_siege_tactics_walk`, `p6_siege_transfer`, `p6_siege_transfer_effects`, `p6_siege_transfer_effects_q4`, `p6_siege_transfer_prod`, `p6_siege_transfer_q5`, `p6_siege_wonder_watch`, `p6_siege_wonder_wrappers`, `p6_siege_wylom_tower`, `p6_stan_ulepszenia`, `p6_stan_ulepszenia_border`, `p6_stan_ulepszenia_territory`, `p6_state_src`, `p6_szturm_odznaczenie`, `p6_tickdiplo`, `p6_tower_target`, `p6_tower_target_wiring`

### suite_g11 (51 plików)

`p6_trade_pin`, `p6_tura_ai_a`, `p6_tura_ai_b`, `p6_tura_ai_c`, `p6_tura_ai_d`, `p6_tura_ai_db`, `p6_tura_ai_db2`, `p6_tura_ai_db3`, `p6_turn_econ_res_pipeline`, `p6_ulepszenia_budowa_r1`, `p6_ulepszenia_budowa_r2`, `p6_unit_power_maxnan`, `p6_unit_replace_cost`, `p6_unit_replace_defs`, `p6_unit_replace_l2`, `p6_unit_replace_l3`, `p6_unit_replace_l3_state`, `p6_unit_replace_progress`, `p6_ustaw_adv_a`, `p6_ustaw_trudnosc_a`, `p6_victory`, `p6_victory_wiring`, `p6_w6s_cooldown`, `p6_w6s_locks`, `p6_w6s_peace`, `p6_w6s_siege`, `p6_wieze_2b1`, `p6_wieze_2b2`, `p6_wire_war_declare`, `p6_wire_war_declare_peace`, `p6_wire_war_dipl_steps`, `p6_wire_war_diplo`, `p6_wire_war_epoch`, `p6_wire_war_forced_step`, `p6_wire_war_inputs`, `p6_wire_war_march_adapter`, `p6_wire_war_march_core`, `p6_wire_war_march_vectors`, `p6_wire_war_pipeline`, `p6_wire_war_pop`, `p6_wire_war_siege_aiai`, `p6_wire_war_siege_aiai_peace`, `p6_wire_war_siege_aiai_seq`, `p6_wire_war_state_owner`, `p6_wire_war_stores`, `p6_wire_war_view`, `p6_wojna_gracza`, `p6_wojna_hamulec`, `p6_wycinka_dto`, `p6_zapis_era_zapisu`, `p6_zapis_erawar_counts`

### suite_g12 (47 plików)

`p6_zapis_loader_migrate`, `p6_zapis_migracje_generals_vectors`, `p6_zapis_migracje_planned_dedupe`, `p6_zapis_migracje_stack_vectors`, `p6_zapis_replay_migrate`, `p6_zdobycie_miasta_a`, `p6_zdobycie_miasta_a_bridge`, `p6_zdobycie_miasta_b`, `p6_zdobycie_miasta_b_bridge`, `p6_zloza_basket`, `p6_zloze_break_war_a`, `p6_zloze_grants_state`, `p6_zloze_wire_expire_tribute`, `pathfinding`, `playable_map_generation`, `playable_mapgen_d1b`, `playable_slice`, `playable_speed_tempo`, `pre_battle_view`, `r3d_bitwa_dto_kontrakt`, `r3d_ruch_sciezka_kontrakt`, `ramka_luki_straz`, `ramka_luki_wartosci`, `recruitment`, `resource_production`, `rng`, `road_movement_multipliers`, `session_map_features`, `smoke`, `start_reveal`, `state_dto`, `static_catalog_contract`, `steam_adapter`, `structure_defense_max`, `tile_yield_view`, `trade`, `turn_economy`, `turn_events_web_vectors`, `unit_card_web_vectors`, `unit_epoch`, `ustaw_jakosc_a_save`, `view_city_pin_vectors`, `view_overlays_build`, `view_overlays_reach_path`, `view_overlays_siege_wonder`, `view_overlays_trade_workers`, `wejscia_modeli_dto`
