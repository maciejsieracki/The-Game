// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g05: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g05 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../bridge_add_player.rs"]
mod bridge_add_player;
#[path = "../combat.rs"]
mod combat;
#[path = "../derived_values.rs"]
mod derived_values;
#[path = "../diplomacy.rs"]
mod diplomacy;
#[path = "../p4_1b_map_view.rs"]
mod p4_1b_map_view;
#[path = "../p4_1h_cancel_planned_march.rs"]
mod p4_1h_cancel_planned_march;
#[path = "../p4_1h_rj_repin.rs"]
mod p4_1h_rj_repin;
#[path = "../p4_fq_speed.rs"]
mod p4_fq_speed;
#[path = "../p6_1_rng_mulberry.rs"]
mod p6_1_rng_mulberry;
#[path = "../p6_1c_start_cluster.rs"]
mod p6_1c_start_cluster;
#[path = "../p6_1e_civ_matrix.rs"]
mod p6_1e_civ_matrix;
#[path = "../p6_23_improvements.rs"]
mod p6_23_improvements;
#[path = "../p6_5a_display.rs"]
mod p6_5a_display;
#[path = "../p6_5a_ruch.rs"]
mod p6_5a_ruch;
#[path = "../p6_5b_format.rs"]
mod p6_5b_format;
#[path = "../p6_6a_tables.rs"]
mod p6_6a_tables;
#[path = "../p6_6b_cities_found.rs"]
mod p6_6b_cities_found;
#[path = "../p6_6b_lists.rs"]
mod p6_6b_lists;
#[path = "../p6_7b_nfd.rs"]
mod p6_7b_nfd;
#[path = "../p6_8d_gold_deficit.rs"]
mod p6_8d_gold_deficit;
#[path = "../p6_adv_city_econ_heal.rs"]
mod p6_adv_city_econ_heal;
#[path = "../p6_dyplo_multiwar2_eraign.rs"]
mod p6_dyplo_multiwar2_eraign;
#[path = "../p6_js_max0.rs"]
mod p6_js_max0;
#[path = "../p6_k5_blow_env.rs"]
mod p6_k5_blow_env;
#[path = "../p6_k5loop_auto_v1v5v6.rs"]
mod p6_k5loop_auto_v1v5v6;
#[path = "../p6_m00_skeleton.rs"]
mod p6_m00_skeleton;
#[path = "../p6_m06a5_landfrac.rs"]
mod p6_m06a5_landfrac;
#[path = "../p6_m06a8_pomiary.rs"]
mod p6_m06a8_pomiary;
#[path = "../p6_m06b1_cap.rs"]
mod p6_m06b1_cap;
#[path = "../p6_m07a_rivers_a.rs"]
mod p6_m07a_rivers_a;
#[path = "../p6_m09_rivals.rs"]
mod p6_m09_rivals;
#[path = "../p6_m09_tables.rs"]
mod p6_m09_tables;
#[path = "../p6_m11_tables.rs"]
mod p6_m11_tables;
#[path = "../p6_m14_work.rs"]
mod p6_m14_work;
#[path = "../p6_m17_serialize.rs"]
mod p6_m17_serialize;
#[path = "../p6_repin_ai_war_vectors.rs"]
mod p6_repin_ai_war_vectors;
#[path = "../p6_repin_ekon_f_storage.rs"]
mod p6_repin_ekon_f_storage;
#[path = "../p6_siege_tactics_breach.rs"]
mod p6_siege_tactics_breach;
#[path = "../p6_siege_tactics_loop_resume.rs"]
mod p6_siege_tactics_loop_resume;
#[path = "../p6_siege_transfer_effects_q4.rs"]
mod p6_siege_transfer_effects_q4;
#[path = "../p6_tura_ai_a.rs"]
mod p6_tura_ai_a;
#[path = "../p6_tura_ai_d.rs"]
mod p6_tura_ai_d;
#[path = "../p6_wire_war_march_vectors.rs"]
mod p6_wire_war_march_vectors;
#[path = "../p6_wire_war_pop.rs"]
mod p6_wire_war_pop;
#[path = "../p6_wire_war_view.rs"]
mod p6_wire_war_view;
#[path = "../road_movement_multipliers.rs"]
mod road_movement_multipliers;
#[path = "../start_reveal.rs"]
mod start_reveal;
#[path = "../turn_economy.rs"]
mod turn_economy;
