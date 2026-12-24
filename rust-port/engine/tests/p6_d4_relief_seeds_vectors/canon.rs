//! Port side of the relief-seed vectors (`p6_d4_relief_seeds.rs`): genOpts, the generator call and the
//! canonical texts that `gen_relief_seeds.mjs` hashes on the web side. Copied from
//! `p6_d4_golden_maps_vectors/golden.rs` (same serialisation; that module keeps these items private).
//! The hashes are the web ones: `fnv1a64` and the canonical part names come from `golden.rs`.

use std::collections::HashSet;
use std::fmt::Write as _;

use civ_engine::domain::map_generator::{Terrain, WorldType};
use civ_engine::domain::mapgen::generate::{generate, GeneratedWorld};
use civ_engine::domain::mapgen::params::{
    DensityTier, Difficulty, WorldGenOptions, WorldGenerationPreset,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::Value;

use crate::golden::{fnv1a64, text};

/// Web enum `TerenBazowy`.
fn terrain_key(t: Terrain) -> &'static str {
    match t {
        Terrain::Sea => "morze",
        Terrain::ShallowSea => "plytkie_morze",
        Terrain::Grassland => "laka",
        Terrain::Plains => "rownina",
        Terrain::Desert => "pustynia",
        Terrain::Hills => "wzgorza",
        Terrain::Mountains => "gory",
        Terrain::Polar => "polarny",
    }
}

/// Web enum `Nakladka`.
fn overlay_key(o: Nakladka) -> &'static str {
    match o {
        Nakladka::Brak => "brak",
        Nakladka::Las => "las",
        Nakladka::ZlozeGliny => "zloze_gliny",
        Nakladka::ZlozeRudy => "zloze_rudy",
        Nakladka::ZlozeKonia => "zloze_konia",
        Nakladka::ZlozeOwiec => "zloze_owiec",
        Nakladka::ZlozeBydla => "zloze_bydla",
        Nakladka::ZlozeLamy => "zloze_lamy",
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

fn join<T>(items: &[T], sep: &str, f: impl Fn(&T) -> String) -> String {
    items.iter().map(f).collect::<Vec<_>>().join(sep)
}

/// The same nine parts, in the same order, as `canonicalParts` in `gen_relief_seeds.mjs`.
pub fn canonical_parts(world: &GeneratedWorld) -> Vec<(&'static str, String)> {
    let villages: HashSet<(i64, i64)> = world.villages.iter().map(|v| (v.q, v.r)).collect();
    let [mut keys, mut terrain, mut overlay, mut rivers, mut deposits, mut village_flags] =
        std::array::from_fn(|_| String::new());
    for (key, hex) in world.hexes.iter() {
        writeln!(keys, "{key}").unwrap();
        writeln!(terrain, "{key}={}", terrain_key(hex.terrain)).unwrap();
        writeln!(overlay, "{key}={}", overlay_key(hex.overlay)).unwrap();
        writeln!(
            rivers,
            "{key}={}:{}",
            u8::from(hex.river_present),
            join(&hex.river_edges, ",", u8::to_string)
        )
        .unwrap();
        let deposit = world.deposits.get(key);
        writeln!(
            deposits,
            "{key}={}:{}",
            deposit.and_then(|d| d.zloze.as_deref()).unwrap_or(""),
            // `{}` of an integral f64 prints like JS (`2`, not `2.0`).
            deposit
                .and_then(|d| d.zloze_min_era)
                .map(|era| era.to_string())
                .unwrap_or_default()
        )
        .unwrap();
        writeln!(
            village_flags,
            "{key}={}",
            u8::from(villages.contains(&(hex.q, hex.r)))
        )
        .unwrap();
    }
    assert_eq!(world.river_paths.len(), world.river_path_kinds.len());
    let mut river_paths = String::new();
    for (path, &kind) in world.river_paths.iter().zip(&world.river_path_kinds) {
        writeln!(
            river_paths,
            "{}:{}",
            kind_key(kind),
            join(path, ";", |c| format!("{},{}", c.q, c.r))
        )
        .unwrap();
    }
    let mut starts = String::new();
    for p in &world.start_positions {
        writeln!(starts, "{},{}", p.q, p.r).unwrap();
    }
    vec![
        ("keys", keys),
        ("terrain", terrain),
        ("overlay", overlay),
        ("rivers", rivers),
        ("deposits", deposits),
        ("villages", village_flags),
        ("riverPaths", river_paths),
        ("starts", starts),
        ("randCalls", format!("{}\n", world.rand_calls)),
    ]
}

fn world_type(key: &str) -> WorldType {
    match key {
        "kontynenty" => WorldType::Continents,
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        other => panic!("unknown world type {other}"),
    }
}

/// `genOpts` recorded from the web (`gen_relief_seeds.mjs`); every field is required.
fn gen_options(o: &Value) -> WorldGenOptions {
    assert_eq!(o.as_object().expect("genOpts").len(), 7, "genOpts fields");
    let density = &o["worldDensity"];
    let tier = |key: &str| DensityTier::from_key(text(density, key)).expect("density tier");
    WorldGenOptions {
        world_density: Some(WorldGenerationPreset {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        }),
        map_size_menu_label: Some(text(o, "mapSizeMenuLabel").to_owned()),
        land_fraction: Some(o["landFraction"].as_f64().expect("landFraction")),
        difficulty: Some(match text(o, "difficulty") {
            "easy" => Difficulty::Easy,
            "normal" => Difficulty::Normal,
            "hard" => Difficulty::Hard,
            other => panic!("unknown difficulty {other}"),
        }),
        civ_types_count: Some(o["civTypesCount"].as_i64().expect("civTypesCount")),
        city_states_count: Some(o["cityStatesCount"].as_i64().expect("cityStatesCount")),
        village_rewards_enabled: Some(
            o["villageRewardsEnabled"]
                .as_bool()
                .expect("villageRewardsEnabled"),
        ),
    }
}

/// Generates the port map of one vector case (`generate`, the same call as the web `generujSwiat`).
pub fn port_world(case: &Value) -> GeneratedWorld {
    let typ = text(case, "typ");
    let seed = case["seed"].as_u64().expect("seed");
    let width = u32::try_from(case["width"].as_u64().expect("width")).expect("u32");
    let height = u32::try_from(case["height"].as_u64().expect("height")).expect("u32");
    let options = gen_options(&case["genOpts"]);
    generate(
        width,
        height,
        u32::try_from(seed).expect("seed fits u32"),
        world_type(typ),
        Some(&options),
    )
}

/// Compares the port map with the web hashes of one case. Returns the differing parts (empty = equal).
/// With `P6_D4_DUMP=<dir>` the port texts are written there as `port-<case>-<part>.txt`.
pub fn differing_parts(case: &Value, world: &GeneratedWorld) -> Vec<String> {
    let name = text(case, "name");
    let parts = canonical_parts(world);
    if let Some(dir) = std::env::var_os("P6_D4_DUMP") {
        for (part, body) in &parts {
            let file = format!("port-{name}-{part}.txt");
            std::fs::write(std::path::Path::new(&dir).join(file), body).expect("dump");
        }
    }
    let mut combined = String::new();
    let mut differing = Vec::new();
    for (part, body) in &parts {
        write!(combined, "#{part}\n{body}").unwrap();
        let port = fnv1a64(body);
        let web = text(&case["parts"], part);
        if port != web {
            differing.push(format!("{part} (port {port}, web {web})"));
        }
    }
    if fnv1a64(&combined) != text(case, "full") {
        differing.push("full".to_owned());
    }
    differing
}
