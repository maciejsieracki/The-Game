// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g07: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g07 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../assets_manifest.rs"]
mod assets_manifest;
#[path = "../building_costs.rs"]
mod building_costs;
#[path = "../economy_city_vectors.rs"]
mod economy_city_vectors;
#[path = "../p4_364_fog_save.rs"]
mod p4_364_fog_save;
#[path = "../p4_404_move_order.rs"]
mod p4_404_move_order;
#[path = "../p6_1e_tables.rs"]
mod p6_1e_tables;
#[path = "../p6_5b_manpower.rs"]
mod p6_5b_manpower;
#[path = "../p6_5b_tables.rs"]
mod p6_5b_tables;
#[path = "../p6_6a_hexclear.rs"]
mod p6_6a_hexclear;
#[path = "../p6_8a_vectors.rs"]
mod p6_8a_vectors;
#[path = "../p6_8b_c2c_vectors.rs"]
mod p6_8b_c2c_vectors;
#[path = "../p6_8h2_active_access.rs"]
mod p6_8h2_active_access;
#[path = "../p6_8j_order.rs"]
mod p6_8j_order;
#[path = "../p6_adv_q3_pipeline.rs"]
mod p6_adv_q3_pipeline;
#[path = "../p6_combat_melee.rs"]
mod p6_combat_melee;
#[path = "../p6_dyplo_multiwar2_peace_ai.rs"]
mod p6_dyplo_multiwar2_peace_ai;
#[path = "../p6_dyplo_multiwar_peace.rs"]
mod p6_dyplo_multiwar_peace;
#[path = "../p6_forced_war_g3b.rs"]
mod p6_forced_war_g3b;
#[path = "../p6_k5doc_state.rs"]
mod p6_k5doc_state;
#[path = "../p6_k5loop_close_r4.rs"]
mod p6_k5loop_close_r4;
#[path = "../p6_m03_edges.rs"]
mod p6_m03_edges;
#[path = "../p6_m07d_b.rs"]
mod p6_m07d_b;
#[path = "../p6_m08_b.rs"]
mod p6_m08_b;
#[path = "../p6_m11_repair.rs"]
mod p6_m11_repair;
#[path = "../p6_m16_gallery.rs"]
mod p6_m16_gallery;
#[path = "../p6_power_army.rs"]
mod p6_power_army;
#[path = "../p6_ranged_damage_nan.rs"]
mod p6_ranged_damage_nan;
#[path = "../p6_repin_ai_founded_by.rs"]
mod p6_repin_ai_founded_by;
#[path = "../p6_repin_b3_route.rs"]
mod p6_repin_b3_route;
#[path = "../p6_repin_dyplomacja_dane2_sojusz_nap_ekspansja.rs"]
mod p6_repin_dyplomacja_dane2_sojusz_nap_ekspansja;
#[path = "../p6_repin_wojna_2_r3_battle_mode.rs"]
mod p6_repin_wojna_2_r3_battle_mode;
#[path = "../p6_sesja_ai_a.rs"]
mod p6_sesja_ai_a;
#[path = "../p6_siege_tactics_fastforward.rs"]
mod p6_siege_tactics_fastforward;
#[path = "../p6_siege_tactics_loop_body.rs"]
mod p6_siege_tactics_loop_body;
#[path = "../p6_siege_wonder_watch.rs"]
mod p6_siege_wonder_watch;
#[path = "../p6_tura_ai_c.rs"]
mod p6_tura_ai_c;
#[path = "../p6_wire_war_dipl_steps.rs"]
mod p6_wire_war_dipl_steps;
#[path = "../p6_wire_war_diplo.rs"]
mod p6_wire_war_diplo;
#[path = "../p6_wire_war_epoch.rs"]
mod p6_wire_war_epoch;
#[path = "../p6_wire_war_siege_aiai_seq.rs"]
mod p6_wire_war_siege_aiai_seq;
#[path = "../p6_zapis_erawar_counts.rs"]
mod p6_zapis_erawar_counts;
#[path = "../p6_zapis_loader_migrate.rs"]
mod p6_zapis_loader_migrate;
#[path = "../p6_zapis_migracje_planned_dedupe.rs"]
mod p6_zapis_migracje_planned_dedupe;
#[path = "../p6_zdobycie_miasta_b.rs"]
mod p6_zdobycie_miasta_b;
#[path = "../p6_zdobycie_miasta_b_bridge.rs"]
mod p6_zdobycie_miasta_b_bridge;
#[path = "../smoke.rs"]
mod smoke;
#[path = "../turn_events_web_vectors.rs"]
mod turn_events_web_vectors;
#[path = "../ustaw_jakosc_a_save.rs"]
mod ustaw_jakosc_a_save;
