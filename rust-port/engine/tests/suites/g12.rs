// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_g12: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_g12 <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../p6_wire_war_state_owner.rs"]
mod p6_wire_war_state_owner;
#[path = "../p6_wire_war_stores.rs"]
mod p6_wire_war_stores;
#[path = "../p6_wire_war_view.rs"]
mod p6_wire_war_view;
#[path = "../p6_wojna_gracza.rs"]
mod p6_wojna_gracza;
#[path = "../p6_wojna_hamulec.rs"]
mod p6_wojna_hamulec;
#[path = "../p6_zapis_era_zapisu.rs"]
mod p6_zapis_era_zapisu;
#[path = "../p6_zapis_erawar_counts.rs"]
mod p6_zapis_erawar_counts;
#[path = "../p6_zapis_loader_migrate.rs"]
mod p6_zapis_loader_migrate;
#[path = "../p6_zapis_migracje_generals_vectors.rs"]
mod p6_zapis_migracje_generals_vectors;
#[path = "../p6_zapis_migracje_planned_dedupe.rs"]
mod p6_zapis_migracje_planned_dedupe;
#[path = "../p6_zapis_migracje_stack_vectors.rs"]
mod p6_zapis_migracje_stack_vectors;
#[path = "../p6_zapis_replay_migrate.rs"]
mod p6_zapis_replay_migrate;
#[path = "../p6_zdobycie_miasta_a.rs"]
mod p6_zdobycie_miasta_a;
#[path = "../p6_zdobycie_miasta_a_bridge.rs"]
mod p6_zdobycie_miasta_a_bridge;
#[path = "../p6_zdobycie_miasta_b.rs"]
mod p6_zdobycie_miasta_b;
#[path = "../p6_zdobycie_miasta_b_bridge.rs"]
mod p6_zdobycie_miasta_b_bridge;
#[path = "../p6_zloza_basket.rs"]
mod p6_zloza_basket;
#[path = "../p6_zloze_break_war_a.rs"]
mod p6_zloze_break_war_a;
#[path = "../p6_zloze_grants_state.rs"]
mod p6_zloze_grants_state;
#[path = "../p6_zloze_wire_expire_tribute.rs"]
mod p6_zloze_wire_expire_tribute;
#[path = "../pathfinding.rs"]
mod pathfinding;
#[path = "../playable_map_generation.rs"]
mod playable_map_generation;
#[path = "../playable_mapgen_d1b.rs"]
mod playable_mapgen_d1b;
#[path = "../playable_slice.rs"]
mod playable_slice;
#[path = "../playable_speed_tempo.rs"]
mod playable_speed_tempo;
#[path = "../r3d_bitwa_dto_kontrakt.rs"]
mod r3d_bitwa_dto_kontrakt;
#[path = "../r3d_ruch_sciezka_kontrakt.rs"]
mod r3d_ruch_sciezka_kontrakt;
#[path = "../recruitment.rs"]
mod recruitment;
#[path = "../resource_production.rs"]
mod resource_production;
#[path = "../rng.rs"]
mod rng;
#[path = "../road_movement_multipliers.rs"]
mod road_movement_multipliers;
#[path = "../session_map_features.rs"]
mod session_map_features;
#[path = "../smoke.rs"]
mod smoke;
#[path = "../start_reveal.rs"]
mod start_reveal;
#[path = "../state_dto.rs"]
mod state_dto;
#[path = "../steam_adapter.rs"]
mod steam_adapter;
#[path = "../structure_defense_max.rs"]
mod structure_defense_max;
#[path = "../tile_yield_view.rs"]
mod tile_yield_view;
#[path = "../trade.rs"]
mod trade;
#[path = "../turn_economy.rs"]
mod turn_economy;
#[path = "../turn_events_web_vectors.rs"]
mod turn_events_web_vectors;
#[path = "../unit_card_web_vectors.rs"]
mod unit_card_web_vectors;
#[path = "../unit_epoch.rs"]
mod unit_epoch;
#[path = "../ustaw_jakosc_a_save.rs"]
mod ustaw_jakosc_a_save;
#[path = "../view_city_pin_vectors.rs"]
mod view_city_pin_vectors;
#[path = "../view_overlays_build.rs"]
mod view_overlays_build;
#[path = "../view_overlays_reach_path.rs"]
mod view_overlays_reach_path;
#[path = "../view_overlays_siege_wonder.rs"]
mod view_overlays_siege_wonder;
#[path = "../view_overlays_trade_workers.rs"]
mod view_overlays_trade_workers;
#[path = "../wejscia_modeli_dto.rs"]
mod wejscia_modeli_dto;
