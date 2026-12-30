//! R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI: start cities after the player founds the first city, port vs
//! the RUNNING web (pin 07d2fbd72), with the candidates the web refuses because of the distance rule.
//! Three layers per map:
//! (a) `PlayableStartPlan`: planned foreign cities (`cluster-start.ts:193-247` drops the colliding
//!     slots) and the unfiltered same-type rival hexes (`cluster-start.ts:423`);
//! (b) cities of the session, in founding order: owner, position, name (`spawnPendingSameTypeRivals`
//!     and `spawnPendingForeignClusters`, `main.ts:11057-11400`);
//! (c) refused candidates (`canFoundCity`, `cities.ts:1296-1311`).
//! Vectors: `p6_d4_rival_distance_vectors/web-rival-distance.json` from
//! `gen_d4_rival_distance_vectors.mjs`. The map is asserted first, so a map difference can not pass for
//! a difference of the rule. `RIVAL_DISTANCE_VECTORS=<file>` runs the same comparison on other vectors.

use std::collections::BTreeSet;

use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::mapgen::cluster_rivals::build_same_type_rival_candidate_hexes;
use civ_engine::domain::playable::{
    PlayableAdvancedParams, PlayableGame, PlayableStartPlan, PlayableWorldDensity, StartGameParams,
};
use civ_engine::domain::playable_map_gen::{session_generated_map, OWNER_ID_SHIFT};
use civ_engine::domain::{PlayerId, PositionDto};
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_d4_rival_distance_vectors/web-rival-distance.json");
/// Foundings on which the session still differs from the web (map tag, founding mode). Both causes are in
/// `src/domain/playable/first_city.rs`, outside this topic (BLOCK in its report):
/// 1. `check_can_found` (`:198`) takes `min_dist_start_city_state()` = 5 (the cluster spacing,
///    `clusters.ts:43`) where the web takes `MIN_CITY_DISTANCE_START_CITY_STATE` = 3 (`cities.ts:1119`);
/// 2. `FoundContext::start_city_state_owners` is filled before the same-type city states get their
///    owners, so a foreign capital next to one of them is checked with 5 instead of 3.
///
/// After that fix the list must be empty: an entry that matches the web turns the test red.
const KNOWN_GAPS: &[(&str, &str)] = &[
    ("Malenki/pangea/31337/easy/cs4", "rim"),
    ("Malenki/ziemia/777/hard/cs4", "start"),
    ("Malenki/ziemia/777/hard/cs4", "far"),
    ("Malenki/ziemia/31337/easy/cs9", "start"),
    ("Malenki/ziemia/31337/easy/cs9", "rim"),
    ("Malenki/wyspy/777/hard/cs4", "start"),
    ("Malenki/kontynenty/1234/normal/cs4", "near"),
];
/// Web `canFoundCity` reason of the distance rule. i18n-allow: web reason text.
const TOO_CLOSE: &str = "za blisko innego miasta";

fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key]
        .as_str()
        .unwrap_or_else(|| panic!("{key}: string expected"))
}

fn int(v: &Value, key: &str) -> i64 {
    v[key]
        .as_i64()
        .unwrap_or_else(|| panic!("{key}: integer expected"))
}

fn list<'a>(v: &'a Value, key: &str) -> &'a Vec<Value> {
    v[key]
        .as_array()
        .unwrap_or_else(|| panic!("{key}: list expected"))
}

const VECTORS_ENV: &str = "RIVAL_DISTANCE_VECTORS";

fn is_known_gap(tag: &str, kind: &str) -> bool {
    std::env::var(VECTORS_ENV).is_err() && KNOWN_GAPS.contains(&(tag, kind))
}

fn cases() -> Vec<Value> {
    let raw = match std::env::var(VECTORS_ENV) {
        Ok(path) => std::fs::read_to_string(path).expect("vectors file"),
        Err(_) => VECTORS.to_owned(),
    };
    let vectors: Value = serde_json::from_str(&raw).expect("vectors parse");
    list(&vectors, "cases").clone()
}

fn tag(case: &Value) -> String {
    format!(
        "{}/{}/{}/{}/cs{}",
        text(case, "size"),
        text(case, "typ"),
        case["seed"],
        text(case, "difficulty"),
        case["cityStates"]
    )
}

/// FNV-1a over terrain, forest and river of all hexes (row-major), as `mapHash` in the generator.
fn map_hash(map: &GeneratedMap) -> i64 {
    let mut hash = 0x811c_9dc5_u32;
    for tile in &map.tiles {
        let terrain = match tile.terrain {
            Terrain::Sea => b'S',
            Terrain::ShallowSea => b's',
            Terrain::Grassland => b'L',
            Terrain::Plains => b'R',
            Terrain::Desert => b'P',
            Terrain::Hills => b'W',
            Terrain::Mountains => b'G',
            Terrain::Polar => b'X',
        };
        let forest = if tile.forest { b'F' } else { b'.' };
        let river = if tile.river { b'1' } else { b'0' };
        for byte in [terrain, forest, river] {
            hash = (hash ^ u32::from(byte)).wrapping_mul(0x0100_0193);
        }
    }
    i64::from(hash)
}

fn session_params(case: &Value) -> StartGameParams {
    let count = |key: &str| u16::try_from(int(case, key)).expect("count");
    let tier = |key: &str| text(&case["density"], key).to_owned();
    let land = u8::try_from(int(case, "landPercent")).expect("land");
    StartGameParams {
        civ_id: text(case, "civ").to_owned(),
        epoch_id: text(case, "epoch").to_owned(),
        difficulty: match text(case, "difficulty") {
            "easy" => "Łatwy", // i18n-allow: difficulty label of the wizard
            "normal" => "Normalny",
            _ => "Trudny",
        }
        .to_owned(),
        map_size: text(case, "size").to_owned(),
        world_type_id: text(case, "typ").to_owned(),
        seed: u32::try_from(int(case, "seed")).expect("seed"),
        civ_types_count: count("civTypes"),
        city_states_count: count("cityStates"),
        world_density: PlayableWorldDensity {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        },
        land_fraction_percent: land,
        advanced: PlayableAdvancedParams {
            land_fraction_percent: land,
            land_fraction_custom: true,
            ..PlayableAdvancedParams::default()
        },
        ..StartGameParams::default()
    }
}

fn web_owner(owner: PlayerId) -> u64 {
    owner.get() - OWNER_ID_SHIFT
}

fn pair(p: PositionDto) -> Value {
    json!([p.x(), p.y()])
}

/// The plan layer: the same fields the web `buildClusterStartPlan` returns.
fn plan_json(plan: &PlayableStartPlan) -> Value {
    let hexes: Vec<Value> = plan
        .pending_same_type_rival_hexes
        .iter()
        .map(|p| pair(*p))
        .collect();
    let owners: Vec<u64> = plan
        .pending_same_type_rival_owner_ids
        .iter()
        .map(|o| web_owner(*o))
        .collect();
    let spawn: Vec<Value> = plan
        .spawn_cities
        .iter()
        .map(|c| {
            json!([
                web_owner(c.owner_id),
                c.position.x(),
                c.position.y(),
                c.name
            ])
        })
        .collect();
    json!({
        "planStart": pair(plan.player_start_hex),
        "pendingHexes": hexes,
        "pendingOwners": owners,
        "spawnCities": spawn,
    })
}

/// Positions the session refused, in the order of the web calls: same-type candidates, then the planned
/// foreign cities.
fn port_rejected(
    map: &GeneratedMap,
    plan: &PlayableStartPlan,
    game: &PlayableGame,
    core: PositionDto,
) -> Vec<Value> {
    let founded: BTreeSet<(u16, u16)> = game
        .state()
        .cities
        .iter()
        .map(|c| (c.position.x(), c.position.y()))
        .collect();
    let candidates = build_same_type_rival_candidate_hexes(
        map,
        HexCoord::new(i32::from(core.x()), i32::from(core.y())),
        i64::from(plan.pending_same_type_rivals),
        map.seed,
    );
    let rivals = candidates
        .iter()
        .map(|h| (h.q as u16, h.r as u16))
        .filter(|h| !founded.contains(h))
        .map(|(q, r)| json!([q, r]));
    let foreign = plan
        .spawn_cities
        .iter()
        .filter(|c| {
            !game
                .state()
                .cities
                .iter()
                .any(|city| city.owner_id == c.owner_id && city.position == c.position)
        })
        .map(|c| pair(c.position));
    rivals.chain(foreign).collect()
}

fn check_case(case: &Value) -> Vec<String> {
    let mut errors = Vec::new();
    let tag = tag(case);
    let session = PlayableGame::new(session_params(case)).expect("session");
    let plan = session.state().start_plan.clone().expect("start plan");
    let map = session_generated_map(&session.state().params, plan.map_generator).expect("map");
    if map_hash(&map) != int(case, "mapHash") {
        return vec![format!("{tag}: map differs from web")];
    }
    let port_plan = plan_json(&plan);
    for key in ["planStart", "pendingHexes", "pendingOwners", "spawnCities"] {
        if port_plan[key] != case[key] {
            errors.push(format!(
                "{tag}: plan {key}: port {} != web {}",
                port_plan[key], case[key]
            ));
        }
    }
    for founding in list(case, "foundings") {
        let kind = text(founding, "kind");
        let at = |i: usize| u16::try_from(founding["hex"][i].as_u64().expect("hex")).expect("u16");
        let core = PositionDto::new(at(0), at(1));
        let mut found = Vec::new();
        let mut game = session.clone();
        game.found_first_city(Some(core)).expect("first city");
        let cities: Vec<Value> = game
            .state()
            .cities
            .iter()
            .map(|c| {
                json!([
                    web_owner(c.owner_id),
                    c.position.x(),
                    c.position.y(),
                    c.name
                ])
            })
            .collect();
        let web = list(founding, "cities");
        if &cities != web {
            let missing: Vec<&Value> = web.iter().filter(|c| !cities.contains(c)).collect();
            let extra: Vec<&Value> = cities.iter().filter(|c| !web.contains(c)).collect();
            found.push(format!(
                "{tag}: {kind}: cities: port {} web {}; missing {missing:?}; extra {extra:?}",
                cities.len(),
                web.len()
            ));
        }
        let web_rejected: Vec<Value> = list(founding, "rejected")
            .iter()
            .map(|r| json!([r[1], r[2]]))
            .collect();
        let rejected = port_rejected(&map, &plan, &game, core);
        if rejected != web_rejected {
            found.push(format!(
                "{tag}: {kind}: rejected: port {rejected:?} != web {web_rejected:?}"
            ));
        }
        if !is_known_gap(&tag, kind) {
            errors.extend(found);
        } else if found.is_empty() {
            errors.push(format!(
                "{tag}: {kind}: equal to web, remove it from KNOWN_GAPS"
            ));
        }
    }
    errors
}

#[test]
fn start_cities_and_distance_rejections_match_web() {
    let cases = cases();
    let mut errors = Vec::new();
    for case in &cases {
        let found = check_case(case);
        println!("{}: {} differences", tag(case), found.len());
        errors.extend(found);
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}

#[test]
fn vectors_cover_rejections_and_other_founding_hexes() {
    let cases = cases();
    let foundings = || cases.iter().flat_map(|c| list(c, "foundings"));
    let runtime = foundings()
        .filter(|f| list(f, "rejected").iter().any(|r| r[3] == TOO_CLOSE))
        .count();
    let off_center = foundings().filter(|f| f["kind"] != "start").count();
    assert!(cases.len() >= 5, "maps: {}", cases.len());
    assert!(runtime >= 3, "runtime distance rejections: {runtime}");
    assert!(off_center >= 3, "other founding hexes: {off_center}");
    let plan = cases
        .iter()
        .filter(|c| !list(c, "planRejected").is_empty())
        .count();
    assert!(plan >= 1, "plan distance rejections: {plan}");
    // The same coverage without the known gaps, so the compared part is not empty.
    let compared = cases
        .iter()
        .flat_map(|c| list(c, "foundings").iter().map(move |f| (tag(c), f)))
        .filter(|(tag, f)| !is_known_gap(tag, text(f, "kind")))
        .filter(|(_, f)| list(f, "rejected").iter().any(|r| r[3] == TOO_CLOSE))
        .count();
    assert!(
        compared >= 3,
        "compared foundings with a rejection: {compared}"
    );
}
