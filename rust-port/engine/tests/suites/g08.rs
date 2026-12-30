// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g08: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g08 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../p6_m17_serialize.rs"]
mod p6_m17_serialize;
#[path = "../p6_m17_validate.rs"]
mod p6_m17_validate;
#[path = "../p6_m18_a_generate.rs"]
mod p6_m18_a_generate;
#[path = "../p6_m18_b_generate.rs"]
mod p6_m18_b_generate;
#[path = "../p6_oblezenie_glod.rs"]
mod p6_oblezenie_glod;
#[path = "../p6_oblezenie_wejscie.rs"]
mod p6_oblezenie_wejscie;
#[path = "../p6_oblezenie_wypad.rs"]
mod p6_oblezenie_wypad;
#[path = "../p6_order_lane.rs"]
mod p6_order_lane;
#[path = "../p6_player_order_move_gate.rs"]
mod p6_player_order_move_gate;
#[path = "../p6_player_order_queue.rs"]
mod p6_player_order_queue;
#[path = "../p6_pm_displayname_a.rs"]
mod p6_pm_displayname_a;
#[path = "../p6_power_acc_wiring.rs"]
mod p6_power_acc_wiring;
#[path = "../p6_power_army.rs"]
mod p6_power_army;
#[path = "../p6_power_battle_acc.rs"]
mod p6_power_battle_acc;
#[path = "../p6_power_improvements.rs"]
mod p6_power_improvements;
#[path = "../p6_power_nan.rs"]
mod p6_power_nan;
#[path = "../p6_power_nozeros.rs"]
mod p6_power_nozeros;
#[path = "../p6_power_producers.rs"]
mod p6_power_producers;
#[path = "../p6_power_rest.rs"]
mod p6_power_rest;
#[path = "../p6_power_sources.rs"]
mod p6_power_sources;
#[path = "../p6_produkcja_kolejka.rs"]
mod p6_produkcja_kolejka;
#[path = "../p6_produkcja_kolejka_vectors.rs"]
mod p6_produkcja_kolejka_vectors;
#[path = "../p6_r7k7b_zloze_sync.rs"]
mod p6_r7k7b_zloze_sync;
#[path = "../p6_r7k7c.rs"]
mod p6_r7k7c;
#[path = "../p6_r7k7c_d3.rs"]
mod p6_r7k7c_d3;
#[path = "../p6_r7k7c_owner_pools.rs"]
mod p6_r7k7c_owner_pools;
#[path = "../p6_r7k7c_wiring_work.rs"]
mod p6_r7k7c_wiring_work;
#[path = "../p6_ranged_damage_nan.rs"]
mod p6_ranged_damage_nan;
#[path = "../p6_repin4_vectors.rs"]
mod p6_repin4_vectors;
#[path = "../p6_repin_a_costmult.rs"]
mod p6_repin_a_costmult;
#[path = "../p6_repin_ai_drogi_qualifier.rs"]
mod p6_repin_ai_drogi_qualifier;
#[path = "../p6_repin_ai_founded_by.rs"]
mod p6_repin_ai_founded_by;
#[path = "../p6_repin_ai_home.rs"]
mod p6_repin_ai_home;
#[path = "../p6_repin_ai_nearest_plan.rs"]
mod p6_repin_ai_nearest_plan;
#[path = "../p6_repin_ai_war_vectors.rs"]
mod p6_repin_ai_war_vectors;
#[path = "../p6_repin_ai_zakup_needs.rs"]
mod p6_repin_ai_zakup_needs;
#[path = "../p6_repin_ai_zakup_purchase.rs"]
mod p6_repin_ai_zakup_purchase;
#[path = "../p6_repin_ai_zakup_rezerwa.rs"]
mod p6_repin_ai_zakup_rezerwa;
#[path = "../p6_repin_armia_follow_auto_merge.rs"]
mod p6_repin_armia_follow_auto_merge;
#[path = "../p6_repin_autoimpr_terrain.rs"]
mod p6_repin_autoimpr_terrain;
#[path = "../p6_repin_b2_production.rs"]
mod p6_repin_b2_production;
#[path = "../p6_repin_b3_route.rs"]
mod p6_repin_b3_route;
#[path = "../p6_repin_b3_wealth.rs"]
mod p6_repin_b3_wealth;
#[path = "../p6_repin_b_ration_era.rs"]
mod p6_repin_b_ration_era;
#[path = "../p6_repin_b_recompute_era.rs"]
mod p6_repin_b_recompute_era;
#[path = "../p6_repin_budynki_b_obrona_web.rs"]
mod p6_repin_budynki_b_obrona_web;
#[path = "../p6_repin_c_construction.rs"]
mod p6_repin_c_construction;
#[path = "../p6_repin_d2_full.rs"]
mod p6_repin_d2_full;
#[path = "../p6_repin_d2_head.rs"]
mod p6_repin_d2_head;
#[path = "../p6_repin_d2_imp.rs"]
mod p6_repin_d2_imp;
#[path = "../p6_repin_d2_tail.rs"]
mod p6_repin_d2_tail;
