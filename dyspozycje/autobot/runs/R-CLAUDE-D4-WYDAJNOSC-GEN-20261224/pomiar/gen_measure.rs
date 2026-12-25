//! Measurement tool (work directory only): one map per process.
//! gen_measure <case.json from web> <marker 1|2> : prints key=value lines.
#[path = "../tests/p6_d4_relief_seeds_vectors/canon.rs"]
mod canon;
#[allow(dead_code)]
#[path = "../tests/p6_d4_golden_maps_vectors/golden.rs"]
mod golden;
use civ_engine::domain::playable::StartGameParams;
use civ_engine::domain::playable_map_gen::{session_generated_map, session_generated_world, session_web_gen_options};
use civ_engine::domain::mapgen::generate::generate_keeping_deleted_deposits;
use civ_engine::domain::map_generator::WorldType;
use serde_json::Value;

fn cpu() -> (f64, f64) {
    let s = std::fs::read_to_string("/proc/self/stat").unwrap();
    let t: Vec<&str> = s.rsplit(") ").next().unwrap().split(' ').collect();
    (t[11].parse::<f64>().unwrap() / 100.0, t[12].parse::<f64>().unwrap() / 100.0)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let marker: u8 = a[2].parse().unwrap();
    let case: Value = serde_json::from_str(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let o = &case["genOpts"];
    let size = o["mapSizeMenuLabel"].as_str().unwrap();
    let typ = case["typ"].as_str().unwrap();
    let mut p = StartGameParams {
        map_size: size.into(),
        world_type_id: typ.into(),
        seed: case["seed"].as_u64().unwrap() as u32,
        civ_types_count: o["civTypesCount"].as_u64().unwrap() as u16,
        city_states_count: o["cityStatesCount"].as_u64().unwrap() as u16,
        land_fraction_percent: (o["landFraction"].as_f64().unwrap() * 100.0).round() as u8,
        ..StartGameParams::default()
    };
    p.advanced.land_fraction_custom = true;
    // The wizard path of the port must build exactly the web genOpts.
    let opts = session_web_gen_options(&p);
    assert_eq!(opts, canon::gen_options(o), "session genOpts == web genOpts");
    println!("genopts_equal=1");
    let c0 = cpu();
    let t = std::time::Instant::now();
    let world = if marker == 2 {
        session_generated_world(size, typ, p.seed, &opts).unwrap()
    } else {
        let mut m1 = opts.clone();
        // marker_1_gen_options: only density, label and land share
        m1.difficulty = None; m1.civ_types_count = None; m1.city_states_count = None; m1.village_rewards_enabled = None;
        let wt = match typ { "kontynenty" => WorldType::Continents, "wyspy" => WorldType::Islands, "pangea" => WorldType::Pangea, _ => WorldType::Earth };
        generate_keeping_deleted_deposits(case["width"].as_u64().unwrap() as u32, case["height"].as_u64().unwrap() as u32, p.seed, wt, Some(&m1))
    };
    let wall = t.elapsed().as_secs_f64();
    let c1 = cpu();
    println!("wall_s={wall:.3}\nuser_s={:.2}\nsys_s={:.2}\nrand_calls={}", c1.0 - c0.0, c1.1 - c0.1, world.rand_calls);
    let d = if case["full"].is_string() { canon::differing_parts(&case, &world) } else { vec!["NO_WEB_MAP".into()] };
    println!("map={}", if d.is_empty() { "EQUAL".into() } else { d.join("|") });
    let full = golden::fnv1a64(&canon::canonical_parts(&world).iter().map(|(k, v)| format!("#{k}\n{v}")).collect::<String>());
    println!("full={full}");
    let _ = session_generated_map;
    civ_engine::wprof::dump();
}
