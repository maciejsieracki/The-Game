// Wygenerowane przez tests/suites/generate.py. Nie edytować ręcznie.
// Binarka suite_slow: każdy plik poniżej to dawny osobny target,
// jako moduł o tej samej nazwie. Jeden dawny plik:
//   cargo test --test suite_slow <nazwa_pliku>::
// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),
// a plik może mieć moduł o nazwie pliku; oba lint
// dotyczą tylko układu grupy, nie treści testu.
#![allow(clippy::duplicate_mod, clippy::module_inception)]

#[path = "../p4_1i6_dlugi.rs"]
mod p4_1i6_dlugi;
#[path = "../p4_407_fq_speed_bridge.rs"]
mod p4_407_fq_speed_bridge;
#[path = "../p6_d4_golden_maps_168x120.rs"]
mod p6_d4_golden_maps_168x120;
#[path = "../p6_d4_start_city_names.rs"]
mod p6_d4_start_city_names;
#[path = "../p6_k5loop_wiring_a_pin.rs"]
mod p6_k5loop_wiring_a_pin;
#[path = "../p6_sesja_ai_b.rs"]
mod p6_sesja_ai_b;
#[path = "../p6_sesja_ai_c_players.rs"]
mod p6_sesja_ai_c_players;
#[path = "../p6_ustaw_adv_a.rs"]
mod p6_ustaw_adv_a;
#[path = "../p6_ustaw_trudnosc_a.rs"]
mod p6_ustaw_trudnosc_a;
#[path = "../r3d_bitwa_dto_kontrakt.rs"]
mod r3d_bitwa_dto_kontrakt;
