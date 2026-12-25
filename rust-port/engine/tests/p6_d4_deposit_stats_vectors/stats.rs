//! Port side of the deposit statistics: the same counts as `depositStats` in `gen_deposit_stats.mjs`
//! (meaning of every field: its header). Terrain, overlay and deposit names come from the canonical texts
//! that are also hashed against the web, so the statistics and the hashes describe the same map.

use std::collections::BTreeMap;

use civ_engine::domain::mapgen::coverage::count_deposits_on_water;
use civ_engine::domain::mapgen::deposits::{
    cell_carries_deposit_type, deposit_grid_coverage_ratio, deposit_rules, FAIR_PLAY_DEPOSIT_IDS,
};
use civ_engine::domain::mapgen::generate::GeneratedWorld;
use civ_engine::domain::mapgen::landsea::{is_coastal_land_hex, is_water_terrain_local};
use civ_engine::domain::mapgen::params::DensityTier;
use civ_engine::domain::mapgen::relief::{
    cell_can_host_deposit_package, fair_play_resource_cell_size, group_land_mass_keys,
    land_hexes_by_coverage_cell, min_land_hexes_for_fair_play_cell,
};
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::{json, Value};

type Counts = BTreeMap<String, i64>;

fn add(counts: &mut Counts, key: String) {
    *counts.entry(key).or_default() += 1;
}

/// Lines `<q,r>=<value>` of one canonical part.
fn values<'a>(parts: &'a [(&'static str, String)], name: &str) -> Vec<(&'a str, &'a str)> {
    let (_, body) = parts.iter().find(|(n, _)| *n == name).expect("part");
    body.lines()
        .map(|line| line.split_once('=').expect("<key>=<value>"))
        .collect()
}

/// `relief`: the relief density tier of the map (grid size of the deposit package).
pub fn deposit_stats(
    world: &GeneratedWorld,
    parts: &[(&'static str, String)],
    relief: DensityTier,
) -> Value {
    let [mut field, mut overlay, mut eras, mut off_rule] =
        std::array::from_fn::<Counts, 4, _>(|_| Counts::new());
    let mut land = 0_i64;
    let names = values(parts, "terrain")
        .into_iter()
        .zip(values(parts, "overlay"))
        .zip(values(parts, "deposits"));
    for ((key, hex), (((_, terrain), (_, overlay_name)), (deposit_key, deposit))) in
        world.hexes.iter().zip(names)
    {
        assert_eq!(key, deposit_key, "hex order");
        if !is_water_terrain_local(hex.terrain) {
            land += 1;
        }
        let (kind, era) = deposit.split_once(':').expect("<zloze>:<era>");
        // (deposit name for the report, web rule or None when the web has no such rule)
        let mut found = Vec::new();
        if !kind.is_empty() {
            add(&mut field, format!("{kind}@{terrain}"));
            found.push((kind, deposit_rules().iter().find(|r| r.id.key() == kind)));
        }
        if hex.overlay != Nakladka::Brak && hex.overlay != Nakladka::Las {
            add(&mut overlay, format!("{overlay_name}@{terrain}"));
            let rule = deposit_rules()
                .iter()
                .find(|r| r.nakladka == Some(hex.overlay));
            found.push((rule.map_or(overlay_name, |r| r.id.key()), rule));
        }
        if !kind.is_empty() || !era.is_empty() {
            add(&mut eras, deposit.to_owned());
        }
        for (name, rule) in found {
            let allowed = rule.is_some_and(|r| {
                (r.allowed_on)(hex)
                    && (!r.requires_coastal_land || is_coastal_land_hex(&world.hexes, hex.q, hex.r))
            });
            if !allowed {
                add(&mut off_rule, format!("{name}@{terrain}"));
            }
        }
    }

    let mut coverage = Counts::new();
    for name in ["cells", "full"] {
        coverage.insert(name.to_owned(), 0);
    }
    for id in FAIR_PLAY_DEPOSIT_IDS {
        coverage.insert(id.key().to_owned(), 0);
    }
    let cell_size = fair_play_resource_cell_size(relief);
    let min_land = min_land_hexes_for_fair_play_cell(cell_size);
    for mass in group_land_mass_keys(&world.hexes) {
        if mass.len() < 8 {
            continue;
        }
        let (mut need, mut hit) = (0_i64, 0_i64);
        for (_, cell) in land_hexes_by_coverage_cell(&mass, cell_size) {
            if !cell_can_host_deposit_package(&cell, &world.hexes, min_land) {
                continue;
            }
            need += 1;
            let mut all = true;
            for id in FAIR_PLAY_DEPOSIT_IDS {
                if cell_carries_deposit_type(&cell, &world.hexes, &world.deposits, id)
                    .expect("deposit rule")
                {
                    add(&mut coverage, id.key().to_owned());
                } else {
                    all = false;
                }
            }
            hit += i64::from(all);
        }
        let ratio = deposit_grid_coverage_ratio(
            &mass,
            &world.hexes,
            &world.deposits,
            cell_size,
            &FAIR_PLAY_DEPOSIT_IDS,
        )
        .expect("deposit rule");
        let counted = if need > 0 {
            hit as f64 / need as f64
        } else {
            1.0
        };
        assert_eq!(ratio, counted, "deposit_grid_coverage_ratio");
        *coverage.get_mut("cells").expect("cells") += need;
        *coverage.get_mut("full").expect("full") += hit;
    }

    json!({
        "land": land,
        "field": field,
        "overlay": overlay,
        "eras": eras,
        "coverage": coverage,
        "onWater": count_deposits_on_water(&world.hexes, &world.deposits),
        "offRule": off_rule,
    })
}

/// Every count that differs, e.g. `field miedz@wzgorza: port 77, web 78` (empty = equal).
pub fn differing_stats(port: &Value, web: &Value) -> Vec<String> {
    let mut out = Vec::new();
    for name in ["land", "onWater"] {
        if port[name] != web[name] || !web[name].is_i64() {
            out.push(format!("{name}: port {}, web {}", port[name], web[name]));
        }
    }
    for name in ["field", "overlay", "eras", "coverage", "offRule"] {
        let port_counts = port[name].as_object().expect("port counts");
        let web_counts = web[name].as_object().expect("web counts");
        let mut keys: Vec<&String> = port_counts.keys().chain(web_counts.keys()).collect();
        keys.sort();
        keys.dedup();
        for key in keys {
            let count = |v: Option<&Value>| v.map_or(0, |n| n.as_i64().expect("count"));
            let (p, w) = (count(port_counts.get(key)), count(web_counts.get(key)));
            if p != w {
                out.push(format!("{name} {key}: port {p}, web {w}"));
            }
        }
    }
    out
}
