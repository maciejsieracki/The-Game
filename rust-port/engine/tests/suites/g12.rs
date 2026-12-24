// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g12: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g12 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../barbarian_raw_owner_boundary.rs"]
mod barbarian_raw_owner_boundary;
#[path = "../barbarians.rs"]
mod barbarians;
#[path = "../data_civilizations.rs"]
mod data_civilizations;
#[path = "../data_economy_society.rs"]
mod data_economy_society;
#[path = "../p4_1i1b_battle_instant.rs"]
mod p4_1i1b_battle_instant;
#[path = "../p4_1i2_frame.rs"]
mod p4_1i2_frame;
#[path = "../p6_5a_tables.rs"]
mod p6_5a_tables;
#[path = "../p6_6a_conquest.rs"]
mod p6_6a_conquest;
#[path = "../p6_7a_post_central.rs"]
mod p6_7a_post_central;
#[path = "../p6_7b_tables.rs"]
mod p6_7b_tables;
#[path = "../p6_8b_helpers_vectors.rs"]
mod p6_8b_helpers_vectors;
#[path = "../p6_8h_access.rs"]
mod p6_8h_access;
#[path = "../p6_8i_relief.rs"]
mod p6_8i_relief;
#[path = "../p6_brake_inputs.rs"]
mod p6_brake_inputs;
#[path = "../p6_cred_wojna.rs"]
mod p6_cred_wojna;
#[path = "../p6_dyplo_multiwar2_peace_helpers.rs"]
mod p6_dyplo_multiwar2_peace_helpers;
#[path = "../p6_k5_auto_vectors.rs"]
mod p6_k5_auto_vectors;
#[path = "../p6_k5doc_cavalry.rs"]
mod p6_k5doc_cavalry;
#[path = "../p6_k5loop_close.rs"]
mod p6_k5loop_close;
#[path = "../p6_k5loop_outcome_pin.rs"]
mod p6_k5loop_outcome_pin;
#[path = "../p6_m02_float_parse.rs"]
mod p6_m02_float_parse;
#[path = "../p6_m03_earth.rs"]
mod p6_m03_earth;
#[path = "../p6_m04_tables.rs"]
mod p6_m04_tables;
#[path = "../p6_m06a5_landfrac_edge.rs"]
mod p6_m06a5_landfrac_edge;
#[path = "../p6_m06b1_ocean.rs"]
mod p6_m06b1_ocean;
#[path = "../p6_m06b2_tiny.rs"]
mod p6_m06b2_tiny;
#[path = "../p6_m07a_rivers_a_caps.rs"]
mod p6_m07a_rivers_a_caps;
#[path = "../p6_m07e2_b.rs"]
mod p6_m07e2_b;
#[path = "../p6_m14_wonder.rs"]
mod p6_m14_wonder;
#[path = "../p6_m16_rules.rs"]
mod p6_m16_rules;
#[path = "../p6_power_rest.rs"]
mod p6_power_rest;
#[path = "../p6_repin_ai_zakup_rezerwa.rs"]
mod p6_repin_ai_zakup_rezerwa;
#[path = "../p6_repin_b2_production.rs"]
mod p6_repin_b2_production;
#[path = "../p6_repin_dystans_fieldpower.rs"]
mod p6_repin_dystans_fieldpower;
#[path = "../p6_repin_ekon_f_popcap.rs"]
mod p6_repin_ekon_f_popcap;
#[path = "../p6_repin_oblezenie_limit_lock.rs"]
mod p6_repin_oblezenie_limit_lock;
#[path = "../p6_repin_wojna_2_generals.rs"]
mod p6_repin_wojna_2_generals;
#[path = "../p6_siege_tactics_approach.rs"]
mod p6_siege_tactics_approach;
#[path = "../p6_siege_tactics_autobatch.rs"]
mod p6_siege_tactics_autobatch;
#[path = "../p6_siege_tactics_blow_env.rs"]
mod p6_siege_tactics_blow_env;
#[path = "../p6_siege_tactics_inputs_pos.rs"]
mod p6_siege_tactics_inputs_pos;
#[path = "../p6_state_src.rs"]
mod p6_state_src;
#[path = "../p6_trade_pin.rs"]
mod p6_trade_pin;
#[path = "../p6_wire_war_declare.rs"]
mod p6_wire_war_declare;
#[path = "../recruitment.rs"]
mod recruitment;
