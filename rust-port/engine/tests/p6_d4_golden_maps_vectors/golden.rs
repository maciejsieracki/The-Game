//! Shared part of the D4 golden map tests (`p6_d4_golden_maps*.rs`): full `mapgen::generate::generate` hash = web hash for the options the web new-game
//! wizard produces by default (R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223).
//! 5 seeds x 3 sizes (76x52, 108x74, 168x120); the world type rotates, so all 4 occur at every size.
//!
//! Every hash in `web-d4-*.json` comes from the RUNNING web code @07d2fbd72
//! (`gen_d4_golden_maps.mjs`, usage in its header). Never paste a hash printed by this test there:
//! a hash taken from the port proves nothing about parity.
//!
//! Canonical serialisation (UTF-8, `\n` after every line, hexes in web `Object.keys` order):
//! - `keys`: `<q,r>`
//! - `terrain`: `<q,r>=<terenBazowy>`
//! - `overlay`: `<q,r>=<nakladka>`
//! - `rivers`: `<q,r>=<0|1 rzeka.obecna>:<rzeka.krawedzie joined with ",">`
//! - `deposits`: `<q,r>=<zloze or "">:<zlozeMinEra or "">`
//! - `villages`: `<q,r>=<0|1 wioska.istnieje>`
//! - `riverPaths`: `<kind>:<q,r joined with ";">` (path order)
//! - `starts`: `<q,r>` (startPositions order)
//! - `randCalls`: `<number>`
//!
//! Part hash = FNV-1a 64 of the part text. Full hash = FNV-1a 64 of all parts in the order above, each
//! preceded by the line `#<part name>`. A failure lists the differing parts.

use std::collections::HashSet;
use std::fmt::Write as _;
use std::time::Instant;

use civ_engine::domain::map_generator::{Terrain, WorldType};
use civ_engine::domain::mapgen::generate::{generate, GeneratedWorld};
use civ_engine::domain::mapgen::params::{
    DensityTier, Difficulty, WorldGenOptions, WorldGenerationPreset,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use serde_json::Value;

pub const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
pub const SEEDS: [u64; 5] = [17, 4711, 86420, 314_159, 765_432];

pub fn fnv1a64(text: &str) -> String {
    let hash = text.bytes().fold(0xcbf2_9ce4_8422_2325_u64, |h, byte| {
        (h ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3)
    });
    format!("{hash:016x}")
}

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

fn canonical_parts(world: &GeneratedWorld) -> Vec<(&'static str, String)> {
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

pub fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key]
        .as_str()
        .unwrap_or_else(|| panic!("{key}: string expected"))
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

/// `genOpts` recorded from the web wizard; every field is required.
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

pub fn cases(src: &str) -> Vec<Value> {
    let file: Value = serde_json::from_str(src).expect("vectors json");
    assert_eq!(text(&file, "pin"), PIN);
    file["cases"].as_array().expect("cases").clone()
}

/// Checks map number `index` of one size file.
pub fn check(src: &str, (width, height): (u32, u32), index: usize) {
    let all = cases(src);
    let case = &all[index];
    let typ = text(case, "typ");
    let seed = case["seed"].as_u64().expect("seed");
    let tag = format!("{width}x{height} {typ}/{seed}");
    assert_eq!(seed, SEEDS[index], "{tag}: seed");
    assert_eq!(case["width"], width, "{tag}: width");
    assert_eq!(case["height"], height, "{tag}: height");
    let options = gen_options(&case["genOpts"]);

    let started = Instant::now();
    let world = generate(
        width,
        height,
        u32::try_from(seed).expect("seed fits u32"),
        world_type(typ),
        Some(&options),
    );
    eprintln!("p6_d4 {tag}: {} ms", started.elapsed().as_millis());

    let parts = canonical_parts(&world);
    // Diagnosis of a failure: port texts to compare with `DUMP=<dir>` of the web generator.
    if let Some(dir) = std::env::var_os("P6_D4_DUMP") {
        for (name, body) in &parts {
            let file = format!("port-{width}x{height}-{typ}-{seed}-{name}.txt");
            std::fs::write(std::path::Path::new(&dir).join(file), body).expect("dump");
        }
    }
    let web_parts = case["parts"].as_object().expect("parts");
    assert_eq!(parts.len(), web_parts.len(), "{tag}: part list");
    let mut combined = String::new();
    let mut differing = Vec::new();
    for (name, body) in &parts {
        write!(combined, "#{name}\n{body}").unwrap();
        let port = fnv1a64(body);
        let web = text(&case["parts"], name);
        if port != web {
            differing.push(format!("{name} (port {port}, web {web})"));
        }
    }
    assert!(
        differing.is_empty(),
        "{tag}: map differs from the web in: {}",
        differing.join(", ")
    );
    assert_eq!(fnv1a64(&combined), text(case, "full"), "{tag}: full hash");
}
