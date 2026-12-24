//! Inputs of the `web_compare` scenes computed by the port's own rules
//! (`civ-engine`), R-CLAUDE-R3D-D1-SCENY-4-20261223.
//!
//! Reads a request JSON (file named by the first argument) and prints one
//! JSON object:
//! - `march`: `{map, units, unitId, dest}` (web `GameMap` / `RuntimeUnit`
//!   field names) → the planned route, the executed segment and what the map
//!   shows after it (web `planMarchTo` → `executeMarchSegmentForUnit` → end of
//!   the glide, `main.ts:31213-31298`, `:31477-31544`, `:44084-44194` at pin
//!   `07d2fbd72`), through `pathfinding::ruch_jednostek`;
//! - `territory`: `{map, cities, owners}` → hexes per owner
//!   (`collectTerritoryHexKeysByOwner`) and `civColorForOwner`.
//!
//! The web side computes the same from the same request with its own modules
//! (`tools/web_compare/entry.ts`); no result crosses from one to the other.

use std::collections::BTreeMap;

use civ_engine::data::civilizations::parse_civs;
use civ_engine::domain::city_view::civ_color_for_owner;
use civ_engine::domain::pathfinding::ruch_jednostek::{
    apply_fog_to_path_plan, build_move_occupancy, compute_reachable_occ, execute_march_step_occ,
    plan_path_turns_occ, PathTurnPlan, PlannedMarchDest, RuchHex, RuchJednostka, RuchMapa,
    TerenBazowy,
};
use civ_engine::domain::terrain::CityNode;
use civ_engine::domain::territory::{collect_territory_hex_keys_by_owner, TerritoryNode};
use serde_json::{json, Value};

fn int(v: &Value, key: &str) -> i32 {
    let n = v[key].as_i64().unwrap_or_else(|| panic!("integer {key}"));
    i32::try_from(n).expect("i32")
}

fn num(v: &Value, key: &str) -> f64 {
    v[key].as_f64().unwrap_or_else(|| panic!("number {key}"))
}

fn terrain(s: &str) -> TerenBazowy {
    [
        TerenBazowy::Laka,
        TerenBazowy::Rownina,
        TerenBazowy::Wzgorza,
        TerenBazowy::Gory,
        TerenBazowy::PlytkieMorze,
        TerenBazowy::Morze,
        TerenBazowy::Pustynia,
        TerenBazowy::Polarny,
    ]
    .into_iter()
    .find(|t| t.web_value() == s)
    .unwrap_or_else(|| panic!("terrain {s}"))
}

/// The fields of the web `GameMap` read by the movement rules.
fn move_map(map: &Value) -> RuchMapa {
    let mut out = RuchMapa::new();
    for h in map["hexes"].as_object().expect("hexes").values() {
        let mut hex = RuchHex::new(terrain(h["terenBazowy"].as_str().expect("terrain")));
        hex.las = h["nakladka"] == "las";
        hex.rzeka = h["rzeka"]["obecna"] == true;
        hex.ulepszenie = h["ulepszenie"].as_str().map(str::to_owned);
        hex.ulepszenia = h["ulepszenia"].as_array().map(|a| {
            a.iter()
                .filter_map(|k| k.as_str().map(str::to_owned))
                .collect()
        });
        hex.wioska = h["wioska"]["istnieje"] == true;
        hex.ma_wlasciciela = !h["wlasciciel"].is_null();
        out.insert((int(&h["coords"], "q"), int(&h["coords"], "r")), hex);
    }
    out
}

fn hexes(path: &[(i32, i32)]) -> Value {
    path.iter()
        .map(|&(q, r)| json!({ "q": q, "r": r }))
        .collect()
}

fn plan_json(plan: &PathTurnPlan) -> Value {
    json!({
        "path": hexes(&plan.full_path),
        "turnStops": plan.turn_stops.iter()
            .map(|s| json!({ "q": s.q, "r": s.r, "turn": s.turn }))
            .collect::<Vec<_>>(),
    })
}

fn march(req: &Value) -> Value {
    let map = move_map(&req["map"]);
    let units: Vec<RuchJednostka> = req["units"]
        .as_array()
        .expect("units")
        .iter()
        .map(|u| {
            let mut j = RuchJednostka::new(
                u["id"].as_str().expect("id"),
                u["ownerId"].as_i64().expect("ownerId"),
                u["category"].as_str().expect("category"),
                int(u, "q"),
                int(u, "r"),
            );
            j.type_id = u["typeId"].as_str().map(str::to_owned);
            j.ruch = num(u, "ruch");
            j.ruch_left = num(u, "ruchLeft");
            j
        })
        .collect();
    let id = req["unitId"].as_str().expect("unitId");
    let mut unit = units
        .iter()
        .find(|u| u.id == id)
        .expect("moving unit")
        .clone();
    let dest = PlannedMarchDest {
        dest_q: num(&req["dest"], "q"),
        dest_r: num(&req["dest"], "r"),
        attack_unit_id: None,
        general_target_id: None,
    };
    let occ = build_move_occupancy(&units, unit.owner_id, &[id]);
    let per_turn = unit.ruch.max(1.0);
    // `marchPathPlan` (`main.ts:31110-31122`); no seafaring, so no `costFn`.
    let plan = |u: &RuchJednostka| {
        let raw = plan_path_turns_occ(
            u,
            dest.dest_q,
            dest.dest_r,
            &map,
            &occ,
            None,
            per_turn,
            None,
            None,
        );
        apply_fog_to_path_plan(raw, &map, per_turn, None, None)
    };
    let planned = plan(&unit);
    let step = execute_march_step_occ(
        &unit,
        &dest,
        &map,
        &occ,
        None,
        unit.ruch_left,
        // `canUnitOccupyCityHex`: the scenes have no cities.
        &|_, _| true,
        per_turn,
        None,
        None,
    );
    assert!(
        step.ok && !step.move_path.is_empty(),
        "march step: {step:?}"
    );
    // End of the glide: the unit on the last hex, `deductStackRuchLeft`.
    let start = (unit.q, unit.r);
    (unit.q, unit.r) = *step.move_path.last().expect("path");
    unit.ruch_left = (unit.ruch_left - step.cost).max(0.0);
    // `stackCanMove` → `setHighlight(reachableWithMergeTargets)` (no own stack
    // in range in the scenes), else `clearHighlight`.
    let mut reachable: Vec<(i32, i32)> = Vec::new();
    if unit.ruch_left > 0.0 {
        reachable = compute_reachable_occ(&unit, &map, &occ, None, None)
            .iter()
            .collect();
    }
    // `finishMarchSegmentHints`: arrived → no plan, no route; not arrived and
    // no stop reason → `refreshPlannedMarchPreview` from the new hex.
    let route = (!step.arrived && step.stop_reason.is_none()).then(|| plan_json(&plan(&unit)));
    json!({
        "start": { "q": start.0, "r": start.1 },
        "planned": plan_json(&planned),
        "movePath": hexes(&step.move_path),
        "cost": step.cost,
        "arrived": step.arrived,
        "ruchLeft": unit.ruch_left,
        "reachable": hexes(&reachable),
        "route": route,
    })
}

fn territory(req: &Value) -> Value {
    let hex_map = req["map"]["hexes"].as_object().expect("hexes");
    // `Object.keys(map.hexes)` order (the request's object may be re-sorted by
    // serde_json, so rebuild the row order of the web map).
    let mut coords: Vec<(i32, i32)> = hex_map
        .values()
        .map(|h| (int(&h["coords"], "q"), int(&h["coords"], "r")))
        .collect();
    coords.sort_by_key(|&(q, r)| (r, q));
    let keys: Vec<String> = coords.iter().map(|(q, r)| format!("{q},{r}")).collect();
    // `buildAllTerritoryNodes` (`main.ts:5667-5678`).
    let nodes: Vec<TerritoryNode> = req["cities"]
        .as_array()
        .expect("cities")
        .iter()
        .map(|c| {
            TerritoryNode::new(
                CityNode::city(int(c, "q"), int(c, "r"), num(c, "population")),
                c["ownerId"].as_i64().expect("ownerId"),
            )
        })
        .collect();
    let by_owner = collect_territory_hex_keys_by_owner(&keys, &nodes, None);
    let owner_of: BTreeMap<&str, i64> = by_owner
        .iter()
        .flat_map(|(o, set)| set.iter().map(move |k| (k.as_str(), *o)))
        .collect();
    // Insertion order of the web `Map` / `Set`: first hex of each owner.
    let mut out: Vec<(i64, Vec<(i32, i32)>)> = Vec::new();
    for (key, &c) in keys.iter().zip(&coords) {
        let Some(&owner) = owner_of.get(key.as_str()) else {
            continue;
        };
        match out.iter_mut().find(|(o, _)| *o == owner) {
            Some((_, list)) => list.push(c),
            None => out.push((owner, vec![c])),
        }
    }
    let civs = parse_civs().expect("civs.json");
    let colors: Vec<Value> = req["owners"]
        .as_array()
        .expect("owners")
        .iter()
        .map(|o| {
            let id = o["ownerId"].as_u64().expect("ownerId");
            let civ = o["civ"].as_str().expect("civ");
            json!({ "ownerId": id, "color": civ_color_for_owner(&civs, id, civ) })
        })
        .collect();
    json!({
        "byOwner": out.iter()
            .map(|(o, h)| json!({ "ownerId": o, "hexes": hexes(h) }))
            .collect::<Vec<_>>(),
        "colors": colors,
    })
}

fn main() {
    let path = std::env::args()
        .nth(1)
        .expect("usage: web-compare-engine-inputs <request.json>");
    let req: Value =
        serde_json::from_slice(&std::fs::read(&path).expect("request file")).expect("request JSON");
    let out = match req["kind"].as_str() {
        Some("march") => march(&req),
        Some("territory") => territory(&req),
        other => panic!("unknown request kind {other:?}"),
    };
    println!("{out}");
}
