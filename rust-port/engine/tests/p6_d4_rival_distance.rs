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

fn cases() -> Vec<Value> {
    let raw = match std::env::var("RIVAL_DISTANCE_VECTORS") {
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

/// Owner of the human seat (the player's capital is founded first, `found_first_city`).
const HUMAN_OWNER: PlayerId = PlayerId::new(1);

/// Civilisation of a session owner: the player's own, or the type the start plan gave the AI owner.
fn civ_of(game: &PlayableGame, plan: &PlayableStartPlan, owner: PlayerId) -> Option<String> {
    if owner == HUMAN_OWNER {
        return Some(game.state().params.civ_id.clone());
    }
    plan.ai_owners
        .iter()
        .find(|entry| entry.owner_id == owner)
        .map(|entry| entry.civ_id.clone())
}

/// Civilisations whose capital stands in the session.
fn standing_capital_civs(game: &PlayableGame, plan: &PlayableStartPlan) -> BTreeSet<String> {
    game.state()
        .cities
        .iter()
        .filter(|city| city.is_capital)
        .filter_map(|city| civ_of(game, plan, city.owner_id))
        .collect()
}

/// R-CLAUDE-D4-STOLICA-PIERWSZA-20261231 (approved deviation from the web, pin `07d2fbd72`): a city state
/// of a civilisation whose capital is refused is not founded, so the web's city is missing here. Only the
/// deviation is accepted: a non-capital city of a civilisation without a standing capital.
fn is_dropped_city_state(
    game: &PlayableGame,
    plan: &PlayableStartPlan,
    standing: &BTreeSet<String>,
    owner: PlayerId,
) -> bool {
    !plan.cluster_capital_owner_ids.contains(&owner)
        && civ_of(game, plan, owner).is_some_and(|civ| !standing.contains(&civ))
}

/// Positions the session refused, in the order of the web calls: same-type candidates, then the planned
/// foreign cities.
fn port_rejected(
    map: &GeneratedMap,
    plan: &PlayableStartPlan,
    game: &PlayableGame,
    standing: &BTreeSet<String>,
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
        .filter(|c| !is_dropped_city_state(game, plan, standing, c.owner_id))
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
        let standing = standing_capital_civs(&game, &plan);
        // Exact comparison, order and multiplicity included, with the web list minus the approved deviation.
        let expected: Vec<Value> = web
            .iter()
            .filter(|c| {
                let owner = PlayerId::new(c[0].as_u64().expect("owner") + OWNER_ID_SHIFT);
                !is_dropped_city_state(&game, &plan, &standing, owner)
            })
            .cloned()
            .collect();
        if cities != expected {
            errors.push(format!(
                "{tag}: {kind}: cities: port {cities:?} != web without dropped city states {expected:?}"
            ));
        }
        // Invariant of R-CLAUDE-D4-STOLICA-PIERWSZA-20261231: every city state (not a capital) belongs to a
        // civilisation whose capital stands on the map. Same-type rival cities are not city states.
        for city in game.state().cities.iter().filter(|c| {
            !c.is_capital
                && (plan.simplified_diplomacy_owners.contains(&c.owner_id)
                    || plan.typ_city_copy_owners.contains(&c.owner_id))
        }) {
            let guarded =
                civ_of(&game, &plan, city.owner_id).is_some_and(|c| standing.contains(&c));
            if !guarded {
                errors.push(format!(
                    "{tag}: {kind}: city state {} of owner {} stands without the capital of its type",
                    city.name,
                    web_owner(city.owner_id)
                ));
            }
        }
        // The port never asks `canFoundCity` for a city state of a civilisation without its capital, so the
        // web's refusal of such a hex is not repeated (the deviation of R-CLAUDE-D4-STOLICA-PIERWSZA-20261231).
        let dropped_hexes: Vec<Value> = plan
            .spawn_cities
            .iter()
            .filter(|c| is_dropped_city_state(&game, &plan, &standing, c.owner_id))
            .map(|c| pair(c.position))
            .collect();
        let web_rejected: Vec<Value> = list(founding, "rejected")
            .iter()
            .map(|r| json!([r[1], r[2]]))
            .filter(|hex| !dropped_hexes.contains(hex))
            .collect();
        let rejected = port_rejected(&map, &plan, &game, &standing, core);
        if rejected != web_rejected {
            errors.push(format!(
                "{tag}: {kind}: rejected: port {rejected:?} != web {web_rejected:?}"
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
}
