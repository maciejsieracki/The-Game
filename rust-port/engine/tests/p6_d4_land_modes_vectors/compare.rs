//! Web-shaped view of a port world and its comparison with a vector case (`gen_land_modes.mjs`).

use std::collections::HashSet;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::generate::GeneratedWorld;
use civ_engine::domain::mapgen::params::Difficulty;
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use civ_engine::domain::playable::StartGameParams;
use civ_engine::domain::playable_map_gen::{session_generated_world, session_web_gen_options};
use serde_json::{json, Value};

/// `WorldGenOptions` in the web JSON shape; an absent field stays absent (`None`).
pub fn options_json(params: &StartGameParams) -> Value {
    let o = session_web_gen_options(params);
    let mut out = serde_json::Map::new();
    let mut put = |key: &str, value: Option<Value>| {
        if let Some(value) = value {
            out.insert(key.to_owned(), value);
        }
    };
    put(
        "worldDensity",
        o.world_density.map(|d| {
            json!({
                "resources": d.resources.key(), "rivers": d.rivers.key(), "desert": d.desert.key(),
                "forest": d.forest.key(), "relief": d.relief.key(),
            })
        }),
    );
    put("mapSizeMenuLabel", o.map_size_menu_label.map(Value::from));
    put("landFraction", o.land_fraction.map(Value::from));
    put(
        "difficulty",
        o.difficulty.map(|d| {
            Value::from(match d {
                Difficulty::Easy => "easy",
                Difficulty::Normal => "normal",
                Difficulty::Hard => "hard",
            })
        }),
    );
    put("civTypesCount", o.civ_types_count.map(Value::from));
    put("cityStatesCount", o.city_states_count.map(Value::from));
    put(
        "villageRewardsEnabled",
        o.village_rewards_enabled.map(Value::from),
    );
    Value::Object(out)
}

fn terrain_code(t: Terrain) -> char {
    match t {
        Terrain::Sea => 'S',
        Terrain::ShallowSea => 's',
        Terrain::Grassland => 'L',
        Terrain::Plains => 'R',
        Terrain::Desert => 'P',
        Terrain::Hills => 'W',
        Terrain::Mountains => 'G',
        Terrain::Polar => 'X',
    }
}

fn overlay_code(o: Nakladka) -> char {
    match o {
        Nakladka::Brak => '.',
        Nakladka::Las => 'F',
        Nakladka::ZlozeGliny => 'c',
        Nakladka::ZlozeRudy => 'o',
        Nakladka::ZlozeKonia => 'h',
        Nakladka::ZlozeOwiec => 'w',
        Nakladka::ZlozeBydla => 'b',
        Nakladka::ZlozeLamy => 'l',
    }
}

fn kind_key(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

/// The generated world in the shape of a vector case.
fn world_json(world: &GeneratedWorld) -> Value {
    let hexes: Vec<_> = world.hexes.iter().collect();
    let villages: HashSet<String> = world
        .villages
        .iter()
        .map(|v| format!("{},{}", v.q, v.r))
        .collect();
    json!({
        "seed": world.seed,
        "count": hexes.len(),
        "keysFirst": hexes[0].0,
        "keysLast": hexes[hexes.len() - 1].0,
        "terrain": hexes.iter().map(|(_, h)| terrain_code(h.terrain)).collect::<String>(),
        "overlay": hexes.iter().map(|(_, h)| overlay_code(h.overlay)).collect::<String>(),
        "river": hexes.iter().map(|(_, h)| if h.river_present { '1' } else { '0' }).collect::<String>(),
        "edges": hexes.iter().enumerate()
            .filter(|(_, (_, h))| h.river_present && !h.river_edges.is_empty())
            .map(|(i, (_, h))| {
                let edges: Vec<String> = h.river_edges.iter().map(ToString::to_string).collect();
                format!("{i}:{}", edges.join(","))
            })
            .collect::<Vec<_>>(),
        "deposits": hexes.iter().enumerate()
            .filter_map(|(i, (key, _))| {
                let d = world.deposits.get(key)?;
                if d.zloze.is_none() && d.zloze_min_era.is_none() {
                    return None;
                }
                let era = d.zloze_min_era.map(|e| e.to_string()).unwrap_or_default();
                Some(format!("{i}:{}:{era}", d.zloze.as_deref().unwrap_or("")))
            })
            .collect::<Vec<_>>(),
        "villages": hexes.iter().map(|(key, _)| (*key).clone())
            .filter(|key| villages.contains(key)).collect::<Vec<_>>(),
        "paths": world.river_paths.iter()
            .map(|p| p.iter().map(|c| format!("{},{}", c.q, c.r)).collect::<Vec<_>>().join(";"))
            .collect::<Vec<_>>(),
        "kinds": world.river_path_kinds.iter().map(|&k| kind_key(k)).collect::<Vec<_>>(),
        "starts": world.start_positions.iter()
            .map(|p| format!("{},{}", p.q, p.r)).collect::<Vec<_>>(),
        "randCalls": world.rand_calls,
    })
}

fn first_difference(ours: &Value, web: &Value) -> String {
    let items = |v: &Value| -> Vec<String> {
        match v {
            Value::String(s) => s.chars().map(String::from).collect(),
            Value::Array(a) => a.iter().map(ToString::to_string).collect(),
            other => vec![other.to_string()],
        }
    };
    let (ours, web) = (items(ours), items(web));
    let at = (0..ours.len().max(web.len())).find(|&i| ours.get(i) != web.get(i));
    at.map_or_else(String::new, |i| {
        format!("item {i}: port {:?}, web {:?}", ours.get(i), web.get(i))
    })
}

/// Every difference between the port map and the web map of the case; empty = identical. The input
/// (`genOpts` built from the wizard DTO) is compared first: with another input the maps say nothing.
pub fn differences(case: &Value) -> Vec<String> {
    let params: StartGameParams =
        serde_json::from_value(case["params"].clone()).expect("wizard DTO");
    let options = options_json(&params);
    if options != case["genOpts"] {
        return vec![format!("genOpts: port {options}, web {}", case["genOpts"])];
    }
    let world = session_generated_world(
        &params.map_size,
        &params.world_type_id,
        params.seed,
        &session_web_gen_options(&params),
    )
    .expect("world");
    world_json(&world)
        .as_object()
        .expect("object")
        .iter()
        .filter(|(field, value)| *value != &case[field.as_str()])
        .map(|(field, value)| {
            let web = &case[field.as_str()];
            format!("{field}: {}", first_difference(value, web))
        })
        .collect()
}
