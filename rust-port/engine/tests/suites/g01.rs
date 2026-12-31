// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g01: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g01 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../assets_manifest.rs"]
mod assets_manifest;
#[path = "../barbarian_land_phase_composition.rs"]
mod barbarian_land_phase_composition;
#[path = "../barbarian_raw_owner_boundary.rs"]
mod barbarian_raw_owner_boundary;
#[path = "../barbarian_session_map_projection.rs"]
mod barbarian_session_map_projection;
#[path = "../barbarians.rs"]
mod barbarians;
#[path = "../bridge_add_player.rs"]
mod bridge_add_player;
#[path = "../building_costs.rs"]
mod building_costs;
#[path = "../city_growth.rs"]
mod city_growth;
#[path = "../city_id.rs"]
mod city_id;
#[path = "../city_panel_web_vectors.rs"]
mod city_panel_web_vectors;
#[path = "../combat.rs"]
mod combat;
#[path = "../combat_ai_multipliers.rs"]
mod combat_ai_multipliers;
#[path = "../counter_multipliers.rs"]
mod counter_multipliers;
#[path = "../data_buildings_tech.rs"]
mod data_buildings_tech;
#[path = "../data_civilizations.rs"]
mod data_civilizations;
#[path = "../data_compliance.rs"]
mod data_compliance;
#[path = "../data_economy_society.rs"]
mod data_economy_society;
#[path = "../data_entity_ids.rs"]
mod data_entity_ids;
#[path = "../data_loader.rs"]
mod data_loader;
#[path = "../data_terrain_map.rs"]
mod data_terrain_map;
#[path = "../data_units_combat.rs"]
mod data_units_combat;
#[path = "../derived_values.rs"]
mod derived_values;
#[path = "../diplo_list_kontakty_nowa_gra.rs"]
mod diplo_list_kontakty_nowa_gra;
#[path = "../diplo_list_view.rs"]
mod diplo_list_view;
#[path = "../diplo_list_web_vectors.rs"]
mod diplo_list_web_vectors;
#[path = "../diplomacy.rs"]
mod diplomacy;
#[path = "../economy_city_vectors.rs"]
mod economy_city_vectors;
#[path = "../economy_city_vectors_r3.rs"]
mod economy_city_vectors_r3;
#[path = "../economy_city_vectors_r4.rs"]
mod economy_city_vectors_r4;
#[path = "../events.rs"]
mod events;
#[path = "../hex_terrain.rs"]
mod hex_terrain;
#[path = "../improvements.rs"]
mod improvements;
#[path = "../map_generator.rs"]
mod map_generator;
#[path = "../mapgen_gen_opts.rs"]
mod mapgen_gen_opts;
#[path = "../owner_ref.rs"]
mod owner_ref;
#[path = "../p4_1b_map_view.rs"]
mod p4_1b_map_view;
#[path = "../p4_1b_river_trim.rs"]
mod p4_1b_river_trim;
#[path = "../p4_1b_road_mask.rs"]
mod p4_1b_road_mask;
#[path = "../p4_1c_fog_view.rs"]
mod p4_1c_fog_view;
#[path = "../p4_1h_cancel_planned_march.rs"]
mod p4_1h_cancel_planned_march;
#[path = "../p4_1h_move_model.rs"]
mod p4_1h_move_model;
#[path = "../p4_1h_move_q6.rs"]
mod p4_1h_move_q6;
#[path = "../p4_1h_preview_path.rs"]
mod p4_1h_preview_path;
#[path = "../p4_1h_rj_repin.rs"]
mod p4_1h_rj_repin;
#[path = "../p4_1i1_battle_outcome.rs"]
mod p4_1i1_battle_outcome;
#[path = "../p4_1i1b_battle_instant.rs"]
mod p4_1i1b_battle_instant;
#[path = "../p4_1i2_frame.rs"]
mod p4_1i2_frame;
#[path = "../p4_1i2_frame_fire.rs"]
mod p4_1i2_frame_fire;
#[path = "../p4_1i3_actions.rs"]
mod p4_1i3_actions;
#[path = "../p4_1i5a_move_shot.rs"]
mod p4_1i5a_move_shot;
#[path = "../p4_1i5b_siege_actions.rs"]
mod p4_1i5b_siege_actions;
