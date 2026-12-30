//! R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225: every branch that chooses the centre of the player's
//! cluster, port vs the RUNNING web (pin `07d2fbd72`): `pickPlayerClusterCenter` (`clusters.ts:752`),
//! its four callers (`:1263`, `:2584`, `:2660`, `:3788`) and the later moves of that centre.
//!
//! Vectors: `p6_d4_cluster_center_branches_vectors/web-cluster-center-branches.json`, written by
//! `gen_cluster_center_branches.mjs` (usage in its header). The hexes of the map are part of a vector,
//! so both sides get the same map. `branches` are markers hit in the traced web code. A map is
//! synthetic unless its name starts with `game-`; those come from the web generator of a new game.
//! `place.otherFirst.<phase>`: without a hex for the player, index 0 goes to the first other centre.
//!
//! Branches without a vector cannot run in the web:
//! - `clusters.ts:3615`, player gates of the top-up loop: it needs an empty list of centres, but phase 5b (`:1364`)
//!   always places one when there is land;
//! - `:779`, fallback list with a hex: a hex that passes the player gate is in a mass, so it
//!   is already in the strict list, which has the same sea gate;
//! - `:2661`, second forced centre: `:2584` has just made the same choice from the same data;
//! - `:3859`, a hex from the sea repair: the repair runs only when no hex passes the gates;
//! - `:3907`, capital separation: there is no earlier capital;
//! - `:2808` and `:3163`, repairs of capital and body separation: they move the later cluster of a pair;
//! - `:2584` with a hex runs only in a direct call (`dominance` vectors): `computeClusters` moves the
//!   player's centre only to hexes that pass the player gate.

use std::collections::BTreeSet;

use civ_engine::data::civilizations::parse_civs;
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{
    GeneratedMap, HexCoord as TileCoord, HexTile, Terrain, WorldType,
};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, build_sea_distance_field, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::cluster_layout::{
    capital_min_sea_dist_for_map, enforce_local_land_dominance, HOOKS,
};
use civ_engine::domain::mapgen::cluster_mass::{
    assign_voronoi_regions, create_mass_land_cache, map_size_label, pick_player_cluster_center,
    MassesOrCache,
};
use civ_engine::domain::mapgen::cluster_rivals::{shuffle_in_place, PointF64};
use civ_engine::domain::rng::Mulberry32;
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str =
    include_str!("p6_d4_cluster_center_branches_vectors/web-cluster-center-branches.json");

/// Branches that must stay covered by the vectors.
const BRANCHES: [&str; 33] = [
    "compute.hex",
    "compute.massBelowScaledMinimum",
    "compute.none",
    "compute.polar",
    "dominance.hex",
    "dominance.none",
    "dominanceForced.none",
    "klastry.quarterMovesPlayer",
    "klastry.quarterMovesPlayerStates",
    "layout.fiveAttemptsFail",
    "layout.noOtherCenter",
    "layout.retryMass",
    "layout.retryRegion",
    "pick.fallback.massGateRejects",
    "pick.fallback.none",
    "pick.fallback.seaGateRejects",
    "pick.strict.single",
    "pick.strict.tie",
    "place.balanceMovesPlayer",
    "place.hex",
    "place.none",
    "place.otherFirst.1",
    "place.otherFirst.2",
    "place.otherFirst.5",
    "place.otherFirst.5b",
    "place.quarterMovesPlayer",
    "player.layout",
    "player.layoutOtherCenter",
    "player.layoutWithoutCities",
    "player.repackAddsCapital",
    "player.resolveHex",
    "player.resolveNone",
    "player.seaFixNone",
];

fn vectors() -> Value {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    assert_eq!(vectors["pin"], PIN);
    vectors
}

fn rows(vectors: &Value, key: &str) -> Vec<Value> {
    vectors[key].as_array().expect("cases").clone()
}

fn int(v: &Value) -> i64 {
    v.as_i64().expect("integer")
}

fn seed_of(case: &Value) -> u32 {
    u32::try_from(int(&case["seed"])).expect("seed")
}

fn hex(v: &Value) -> HexCoord {
    let part = |k: usize| i32::try_from(int(&v[k])).expect("coordinate");
    HexCoord::new(part(0), part(1))
}

fn pair(h: HexCoord) -> Value {
    json!([h.q, h.r])
}

fn pairs(list: &[HexCoord]) -> Value {
    list.iter().map(|h| pair(*h)).collect()
}

/// Map from run lengths (`12m3l` = 12 sea hexes, then 3 grassland hexes), row by row.
fn map_of(case: &Value) -> GeneratedMap {
    let width = u32::try_from(int(&case["w"])).expect("width");
    let height = u32::try_from(int(&case["h"])).expect("height");
    let mut tiles = Vec::new();
    let mut run = 0;
    for c in case["terrain"].as_str().expect("terrain").chars() {
        if let Some(digit) = c.to_digit(10) {
            run = run * 10 + digit;
            continue;
        }
        let terrain = match c {
            'm' => Terrain::Sea,
            'p' => Terrain::ShallowSea,
            'l' => Terrain::Grassland,
            'r' => Terrain::Plains,
            'w' => Terrain::Hills,
            'g' => Terrain::Mountains,
            'u' => Terrain::Desert,
            'o' => Terrain::Polar,
            _ => panic!("terrain code {c}"),
        };
        for _ in 0..run {
            let k = i32::try_from(tiles.len()).expect("index");
            let w = i32::try_from(width).expect("width");
            tiles.push(HexTile {
                coord: TileCoord::new(k % w, k / w),
                terrain,
                forest: false,
                river: false,
            });
        }
        run = 0;
    }
    assert_eq!(tiles.len(), (width * height) as usize);
    GeneratedMap {
        width,
        height,
        seed: 0,
        world_type: WorldType::Continents,
        tiles,
    }
}

fn land_of(map: &GeneratedMap) -> Vec<HexCoord> {
    map.tiles
        .iter()
        .filter(|t| !t.terrain.is_water() && t.terrain != Terrain::Mountains)
        .map(|t| HexCoord::new(t.coord.q, t.coord.r))
        .collect()
}

/// The four calls of `pickPlayerClusterCenter`: the same hex after the same number of draws.
fn check_sites(case: &Value, map: &GeneratedMap) {
    let land = land_of(map);
    let cache = create_mass_land_cache(&land);
    let sea = build_sea_distance_field(map);
    let (w, h) = (i64::from(map.width), i64::from(map.height));
    let min_sea = capital_min_sea_dist_for_map(map_size_label(w, h), w, h) as f64;
    let center = PointF64 {
        q: (w - 1) as f64 / 2.0,
        r: (h - 1) as f64 / 2.0,
    };
    for (k, site) in case["sites"].as_array().expect("sites").iter().enumerate() {
        let name = format!("{}: {}", case["name"], site[0]);
        let mut rng = Mulberry32::new(seed_of(case));
        for _ in 0..int(&site[1]) {
            rng.next_f64();
        }
        if k == 0 {
            // The first call directly follows the shuffle of the land hexes.
            let mut shuffled = Mulberry32::new(seed_of(case));
            shuffle_in_place(&mut land.clone(), &mut shuffled);
            assert_eq!(shuffled, rng, "{name}: draws before the call");
        }
        let mut draws = int(&site[1]);
        let picked = pick_player_cluster_center(
            map,
            MassesOrCache::Cache(&cache),
            &land,
            center,
            &mut || {
                draws += 1;
                rng.next_f64()
            },
            Some(&sea),
            min_sea,
            &HOOKS,
        );
        assert_eq!(json!(picked.map(pair)), site[3], "{name}: hex");
        assert_eq!(json!(draws), site[2], "{name}: draws");
    }
}

#[test]
fn compute_clusters_matches_web_on_every_center_branch() {
    let vectors = vectors();
    let civs = parse_civs().expect("civs");
    let mut errors = Vec::new();
    for case in rows(&vectors, "compute") {
        let map = map_of(&case);
        check_sites(&case, &map);
        let plan = build_cluster_spawn_plan(&BuildClusterSpawnInput {
            map: &map,
            civs: &civs,
            seed: seed_of(&case),
            player_typ: "rzymianie",
            rywale_na_klaster: int(&case["states"]),
            aktywne_typy: Some(int(&case["types"])),
            start_epoch_id: Some("kamien"), // i18n-allow: epoch id from the game data
            city_names_pools: None,
            preferred_civ_ids: None,
        })
        .unwrap_or_else(|e| panic!("{}: port fails ({e}), web does not", case["name"]));
        let clusters = &plan.placement.klastry;
        let web = case["clusters"].as_array().expect("clusters");
        if clusters.len() != web.len() {
            errors.push(format!(
                "{}: cluster count {}",
                case["name"],
                clusters.len()
            ));
        }
        for (k, web) in clusters.iter().zip(web) {
            let cities: Value = k
                .miasta
                .iter()
                .map(|m| json!([m.q, m.r, m.is_capital]))
                .collect();
            let port = json!([
                k.typ_index,
                k.typ,
                pair(k.centrum),
                cities,
                pairs(k.pending_state_slots.as_deref().unwrap_or_default()),
                k.growth_slot.flatten().map(pair),
            ]);
            if port != *web {
                errors.push(format!("{}: port {port} != web {web}", case["name"]));
            }
        }
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}

#[test]
fn direct_pick_matches_web() {
    for case in rows(&vectors(), "pick") {
        let map = map_of(&case);
        let land = land_of(&map);
        let masses = create_mass_land_cache(&land).masses;
        // `null` = both optional sea arguments left out.
        let sea = case["minSea"]
            .as_f64()
            .map(|_| build_sea_distance_field(&map));
        let mut rng = Mulberry32::new(seed_of(&case));
        let mut draws = 0;
        let picked = pick_player_cluster_center(
            &map,
            MassesOrCache::Masses(&masses),
            &land,
            PointF64 { q: 10.0, r: 9.5 },
            &mut || {
                draws += 1;
                rng.next_f64()
            },
            sea.as_ref(),
            case["minSea"].as_f64().unwrap_or(0.0),
            &HOOKS,
        );
        assert_eq!(
            json!([picked.map(pair), draws]),
            json!([case["hex"], case["draws"]]),
            "{}",
            case["name"]
        );
    }
}

#[test]
fn direct_local_land_dominance_matches_web() {
    for case in rows(&vectors(), "dominance") {
        let map = map_of(&case);
        let land = land_of(&map);
        let cache = create_mass_land_cache(&land);
        let sea = build_sea_distance_field(&map);
        let input = case["input"].as_array().expect("input");
        let mut centers: Vec<HexCoord> = input.iter().map(hex).collect();
        let mut regions = assign_voronoi_regions(&land, &centers).expect("regions");
        let mut rng = Mulberry32::new(seed_of(&case));
        let mut draws = 0;
        let out = enforce_local_land_dominance(
            &map,
            &mut centers,
            &mut regions,
            &["a", "b", "c"].map(str::to_owned),
            &land,
            &cache,
            &mut || {
                draws += 1;
                rng.next_f64()
            },
            4.0,
            PointF64 { q: 10.0, r: 9.5 },
            Some(&sea),
            case["minSea"].as_f64().expect("minSea"),
            &land,
        )
        .expect("centres");
        let regions: Vec<usize> = out.regiony.iter().map(Vec::len).collect();
        assert_eq!(
            json!([pairs(&out.centrumy), out.aktywne_klucze, regions, draws]),
            json!([
                case["centers"],
                case["keys"],
                case["regions"],
                case["draws"]
            ]),
            "{}",
            case["name"]
        );
    }
}

#[test]
fn vectors_cover_every_reachable_branch() {
    let vectors = vectors();
    let hit: BTreeSet<String> = ["compute", "pick", "dominance"]
        .iter()
        .flat_map(|key| rows(&vectors, key))
        .flat_map(|case| case["branches"].as_array().expect("branches").clone())
        .map(|b| b.as_str().expect("branch").to_owned())
        .collect();
    let expected: BTreeSet<String> = BRANCHES.iter().map(|b| (*b).to_owned()).collect();
    // `place.massBelowScaledMinimum` and `place.polar` describe the chosen hex, not a branch.
    let extra: Vec<&String> = hit
        .difference(&expected)
        .filter(|b| !matches!(b.as_str(), "place.massBelowScaledMinimum" | "place.polar"))
        .collect();
    let missing: Vec<&String> = expected.difference(&hit).collect();
    assert!(missing.is_empty(), "not covered: {missing:?}");
    assert!(extra.is_empty(), "not listed: {extra:?}");
}
