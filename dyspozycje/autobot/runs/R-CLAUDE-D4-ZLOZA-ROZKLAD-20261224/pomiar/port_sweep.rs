//! Port side of the full sweep (evidence tool, not a test). Copy to rust-port/engine/examples/d4_deposit_sweep.rs, then
//! `cargo run --example d4_deposit_sweep -- <web.json from gen_deposit_stats.mjs> <out.json>`; delete it afterwards.
//! Prints one line per map (EQUAL / differences) and writes the port statistics; JOBS=<n> threads.
#[path = "../tests/p6_d4_relief_seeds_vectors/canon.rs"]
mod canon;
#[allow(dead_code)]
#[path = "../tests/p6_d4_golden_maps_vectors/golden.rs"]
mod golden;
#[path = "../tests/p6_d4_deposit_stats_vectors/stats.rs"]
mod stats;

use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let all = golden::cases(&std::fs::read_to_string(&args[1]).expect("web json"));
    let jobs: usize = std::env::var("JOBS").map_or(1, |j| j.parse().expect("JOBS"));
    let (next, bad) = (AtomicUsize::new(0), AtomicUsize::new(0));
    let out = Mutex::new(vec![serde_json::Value::Null; all.len()]);
    std::thread::scope(|s| {
        for _ in 0..jobs {
            s.spawn(|| loop {
                let i = next.fetch_add(1, Ordering::SeqCst);
                let Some(case) = all.get(i) else { break };
                let t = std::time::Instant::now();
                let world = canon::port_world(case);
                let ms = t.elapsed().as_millis();
                let relief = golden::text(&case["genOpts"]["worldDensity"], "relief");
                let tier = civ_engine::domain::mapgen::params::DensityTier::from_key(relief).unwrap();
                let port = stats::deposit_stats(&world, &canon::canonical_parts(&world), tier);
                let mut diff = stats::differing_stats(&port, &case["stats"]);
                diff.extend(canon::differing_parts(case, &world));
                let verdict = if diff.is_empty() { "EQUAL".to_owned() } else {
                    bad.fetch_add(1, Ordering::SeqCst);
                    format!("DIFFERS {}", diff.join("; "))
                };
                println!("{} {ms} ms {verdict}", golden::text(case, "name"));
                let mut row = case.clone();
                row["stats"] = port;
                for drop in ["full", "parts", "genOpts", "randCalls"] {
                    row.as_object_mut().unwrap().remove(drop);
                }
                out.lock().unwrap()[i] = row;
            });
        }
    });
    std::fs::write(&args[2], serde_json::to_string(&out.into_inner().unwrap()).unwrap()).unwrap();
    println!("maps {}, differing {}", all.len(), bad.into_inner());
}
