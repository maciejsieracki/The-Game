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
//!   (`collectTerritoryHexKeysByOwner`) and `civColorForOwner`;
//! - `battle`: `{teren, worldTerrain, builtBuildingIds}` (web `BattleOpts`)
//!   → the terrain grid and the fort of the battle setup
//!   (`battleScene.ts:2776-2817`, `:4158-4176`); with `armies` also the spawned
//!   units (`_placeUnits`, `:5276-5553`: cell, facing, wall walk, category,
//!   morale and ammunition) and the turns of `timeline` (`_updateFacing`,
//!   `:8334`, `_doMeleeAttack`, `:9104`, `_doRangedAttack`, `:9184`), and with
//!   a walled siege `towerShooter` (`_placeSiegeTowers`, `:4167`); a `volley`
//!   step of the timeline gives `volley`, the shots of `_fireSiegeTowers`
//!   (`:4208-4219`, `_fireOneTower`, `:4223-4232`);
//! - `move`: a stack march with cities, embarking and fog ([`session_move`]);
//! - `wonders`: `{placed, owners, eras}` → `civColorForOwner` per owner and, per
//!   entry of `eras` (owner id → era), the `wonders[]` of the engine
//!   (`placedWonderSnapshot` with `wonderIsRuin`, `main.ts:4199-4210`);
//! - `revolt`: `{cities: [{id, porPct, revoltGraceRemaining}]}` → the ids whose
//!   `getRevolt` (`main.ts:2967-2970`) is true, by the grace rule of the engine
//!   (`update_revolt_grace`, web `updateRevoltGrace`); the migration revolt
//!   (`bunt`) is a random event of the turn loop and is not drawn here.
//!
//! The web side computes the same from the same request with its own modules
//! (`tools/web_compare/entry.ts`); no result crosses from one to the other.

mod session_move;

use std::collections::BTreeMap;

use civ_engine::data::buildings_tech::parse_wonders;
use civ_engine::data::civilizations::parse_civs;
use civ_engine::data::derived::SOCIETY_PARAMS_JSON;
use civ_engine::data::units_combat::UNITS_JSON;
use civ_engine::domain::battle_setup::{
    setup_battle_field, BattleField, BattleFieldInput, SiegeFieldInput,
};
use civ_engine::domain::battle_setup_terrain::WorldTerrainInput;
use civ_engine::domain::battle_setup_units::{place_units_on_field, SetupUnit, Side};
use civ_engine::domain::city_towers::{
    strongest_ranged_unit_for_era, tower_range_for, UnitRow, DEFAULT_TOWER_MIN_RANGE,
};
use civ_engine::domain::city_view::civ_color_for_owner;
use civ_engine::domain::overlays_view::wonder_views_with_era;
use civ_engine::domain::pathfinding::ruch_jednostek::{
    apply_fog_to_path_plan, build_move_occupancy, compute_reachable_occ, execute_march_step_occ,
    plan_path_turns_occ, PathTurnPlan, PlannedMarchDest, RuchHex, RuchJednostka, RuchMapa,
    TerenBazowy,
};
use civ_engine::domain::siege_battle_adapter::{find_unit_row, stat_rows_from_json};
use civ_engine::domain::siege_battle_adapter_unit::{
    unit_health_of, AdapterBattleUnit, DEFENDER_MORALE_MULT,
};
use civ_engine::domain::siege_city_fortification::CityFortificationKind;
use civ_engine::domain::siege_tactics_end::BattleSide;
use civ_engine::domain::siege_tactics_inputs_pos::{facing_toward, JsVal};
use civ_engine::domain::siege_tactics_inputs_unit::{StatRow, UVal};
use civ_engine::domain::siege_tactics_loop::TOWER_STAGGER_MS;
use civ_engine::domain::siege_tactics_ranged_forward::{nearest_enemy_forward, ForwardUnit};
use civ_engine::domain::siege_tactics_tower::{pick_tower_target, TowerTarget};
use civ_engine::domain::society_breakdown::{load_revolt_params, update_revolt_grace};
use civ_engine::domain::terrain::CityNode;
use civ_engine::domain::territory::{collect_territory_hex_keys_by_owner, TerritoryNode};
use civ_engine::domain::types::Difficulty;
use civ_engine::domain::unit_replace_defs::category_of;
use civ_engine::{domain::playable::PlayablePlacedWonder, PlayableState, PlayerId};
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

fn battle(req: &Value) -> Value {
    let world = &req["worldTerrain"];
    let flag = |key: &str| world[key].as_bool().unwrap_or(false);
    let field = setup_battle_field(&BattleFieldInput {
        teren: req["teren"].as_str().expect("teren").to_owned(),
        world_terrain: world["baza"].as_str().map(|baza| WorldTerrainInput {
            baza: baza.to_owned(),
            las: flag("las"),
            rzeka: flag("rzeka"),
        }),
        siege: req["builtBuildingIds"]
            .as_array()
            .map(|ids| SiegeFieldInput {
                built_building_ids: ids
                    .iter()
                    .map(|id| id.as_str().expect("building id").to_owned())
                    .collect(),
                tower_spacing: None,
            }),
        ..BattleFieldInput::default()
    });
    // `fort_dto` of `siege_battle_apply.rs`.
    let (kind, tower) = match field.siege.as_ref().map(|s| s.fort_kind) {
        None | Some(CityFortificationKind::None) => ("none", None),
        Some(CityFortificationKind::Palisada) => ("palisada", Some("drewno")),
        Some(CityFortificationKind::Mur) => ("mur", Some("kamien")),
    };
    let units = req["armies"].is_object().then(|| units(req, &field));
    let wall_col = field.siege.as_ref().map_or(0, |s| s.layout.wall_col);
    let mut out = json!({
        "grid": {
            "cols": field.map.cols(), "rows": field.map.rows(), "tiles": field.map.tiles(),
        },
        "desertPalette": field.desert_palette,
        "fort": {
            "kind": kind, "towerMaterial": tower,
            "towerRows": field.siege.map(|s| s.tower_rows).unwrap_or_default(),
        },
    });
    if let Some((units, facings)) = units {
        out["units"] = units;
        out["facings"] = facings;
    }
    out["towerShooter"] = tower_shooter(req, tower.is_some());
    let volley = volley(req, &out, wall_col);
    out["volley"] = volley;
    out
}

/// `tower_shooter` of `siege_battle_apply.rs`: the row of
/// `strongestRangedUnitForEra` for the defender's civ, only with a wall that
/// has towers. The era is 1, the value of the pin without `defenderEra`.
fn tower_shooter(req: &Value, towers: bool) -> Value {
    if !towers {
        return Value::Null;
    }
    let rows: Vec<UnitRow> = serde_json::from_str(UNITS_JSON).expect("units.json");
    strongest_ranged_unit_for_era(&rows, 1.0, req["defCiv"].as_str()).map_or(Value::Null, |row| {
        let text = |key: &str| row.get(key).and_then(Value::as_str);
        json!({ "typ": text("Typ"), "jednostka": text("Jednostka") }) // i18n-allow: units.json keys
    })
}

/// The shots of the `volley` step of `timeline` (`_fireSiegeTowers`): every
/// tower that no `destroy` step before it has broken takes the next stagger
/// slot, and shoots if `pickTowerTarget` finds an attacker (a unit with
/// `place`, at that cell). `delay` is the value `_schedule` gets.
fn volley(req: &Value, out: &Value, wall_col: i64) -> Value {
    let steps = req["timeline"].as_array().map_or(&[][..], Vec::as_slice);
    let Some(at) = steps.iter().position(|s| s["volley"] == true) else {
        return Value::Null;
    };
    let rows: Vec<UnitRow> = serde_json::from_str(UNITS_JSON).expect("units.json");
    let shooter = strongest_ranged_unit_for_era(&rows, 1.0, req["defCiv"].as_str());
    let range = tower_range_for(shooter, DEFAULT_TOWER_MIN_RANGE);
    let broken: Vec<i64> = steps[..at]
        .iter()
        .filter_map(|s| s["destroy"][0].as_i64())
        .collect();
    let mut ids = Vec::new();
    let mut targets = Vec::new();
    let units = out["units"].as_array().expect("armies of a volley scene");
    for u in units.iter().filter(|u| u["side"] == "atk") {
        let id = u["id"].as_u64().expect("unit id");
        let army = req["armies"]["atk"].as_array().expect("atk");
        let place = &army.iter().find(|a| a["id"] == id).expect("atk unit")["place"];
        ids.push(id);
        targets.push(TowerTarget {
            q: place[0].as_i64().expect("col of an attacker with place"),
            r: place[1].as_i64().expect("row of an attacker with place"),
            hp: num(u, "hp"),
            dead: false,
        });
    }
    let mut delay = 0.0;
    let mut shots = Vec::new();
    let towers = out["fort"]["towerRows"].as_array().expect("tower rows");
    for row in towers.iter().filter_map(Value::as_i64) {
        if broken.contains(&row) {
            continue;
        }
        if let Some(k) = pick_tower_target(wall_col, row, range, &targets) {
            shots.push(json!({ "delay": delay, "row": row, "target": ids[k] }));
        }
        delay += TOWER_STAGGER_MS;
    }
    shots.into()
}

/// One army of the request: `BattleUnit`s of the types in `units.json`, as
/// `runtimeToBattleUnit` (`main.ts:33158`) makes them for units without any
/// progress; `hp` is the fraction of `health`.
fn army(req: &Value, side: Side, rows: &[StatRow]) -> Vec<AdapterBattleUnit> {
    let list = req["armies"][if side == Side::Atk { "atk" } else { "def" }].as_array();
    list.expect("army")
        .iter()
        .map(|u| {
            let name = u["type"].as_str().expect("type");
            let row = find_unit_row(rows, name).unwrap_or_else(|| panic!("no unit type {name}"));
            let text = |key: &str| match row.get(key) {
                Some(UVal::Str(s)) => Some(s.as_str()),
                _ => None,
            };
            let max_hp = unit_health_of(row);
            AdapterBattleUnit {
                id: u["id"].to_string(),
                owner_id: 0,
                side,
                nazwa: name.to_owned(),
                kategoria: category_of(
                    name,
                    text("Rola (linia)").unwrap_or(""), // i18n-allow: units.json key
                    text("Super-jednostka") == Some("TAK"),
                    text("Typ"),
                )
                .to_owned(),
                stats: row.clone(),
                hp: max_hp * u["hp"].as_f64().expect("hp"),
                max_hp,
                is_army_commander: u["commander"].as_bool().unwrap_or(false),
                pancerz_bonus_frac: 0.0,
                parametry_bonus_frac: 0.0,
                veteran_bonus_frac: 0.0,
                fortified_in_field: false,
                army_hungry: false,
                gold_deficit: false,
                army_leader_morale_bonus_frac: 0.0,
                difficulty_combat_mult: 1.0,
                civ_bonusy: Vec::new(),
            }
        })
        .collect()
}

/// `armies` placed on `field` in the web spawn order, as `BattleUnitSpawnDto`s
/// without the owner colour, and the `Dir` after each step of `timeline`.
#[allow(clippy::cast_precision_loss)]
fn units(req: &Value, field: &BattleField) -> (Value, Value) {
    let rows = serde_json::from_str(UNITS_JSON).expect("units.json");
    let rows = stat_rows_from_json(&rows).expect("unit rows");
    let armies = [Side::Atk, Side::Def].map(|side| army(req, side, &rows));
    let [atk, def] = armies.each_ref().map(|a| {
        a.iter()
            .map(AdapterBattleUnit::setup_unit)
            .collect::<Vec<SetupUnit>>()
    });
    let player = match req["playerSide"].as_str() {
        Some("def") => Side::Def,
        _ => Side::Atk,
    };
    let placed = place_units_on_field(field, false, player, &atk, &def);
    let siege = field.siege.is_some();
    let mut out = Vec::new();
    let mut state = Vec::new();
    for p in placed.atk.iter().chain(&placed.def) {
        let bu = &armies[usize::from(p.side == Side::Def)][p.index];
        let def = p.side == Side::Def;
        let morale = bu.morale_base_for()
            * if siege && def {
                DEFENDER_MORALE_MULT
            } else {
                1.0
            };
        let ammo = Some(bu.ammo_count()).filter(|a| a.is_finite());
        let id: u64 = bu.id.parse().expect("id");
        out.push(json!({
            "id": id, "side": if def { "def" } else { "atk" },
            "category": bu.kategoria, "modelName": bu.nazwa,
            "col": p.col, "row": p.row, "facing": p.facing as u8,
            "onWallWalkway": p.on_wall_walkway, "hp": bu.hp, "maxHp": bu.max_hp,
            "morale": morale, "moraleMax": morale, "ammoLeft": ammo, "ammoMax": ammo,
        }));
        // The tile the unit stands on when the orders run: after
        // `_moveDeployUnit` for a unit with `place`.
        let side = if def { "def" } else { "atk" };
        let tile = req["armies"][side][p.index]["place"]
            .as_array()
            .map_or((p.col as f64, p.row as f64), |t| {
                (t[0].as_f64().expect("col"), t[1].as_f64().expect("row"))
            });
        state.push((
            id,
            f64::from(p.facing as u8),
            ForwardUnit {
                tile,
                side: if def {
                    BattleSide::Defender
                } else {
                    BattleSide::Attacker
                },
                range: 0.0,
                move_left: 0.0,
                dead: false,
                fading_out: false,
                routed: false,
                removed: false,
                mounted: false,
                siege: false,
            },
        ));
    }
    let steps = req["timeline"].as_array().map_or(&[][..], Vec::as_slice);
    let facings: Vec<Value> = steps
        .iter()
        .map(|step| {
            // The ram lunge (`_attackGate`), a catapult stone (`_attackWallTile`)
            // and the tower orders (a shot, a broken tower, the volley) turn
            // nobody.
            if step["ram"].is_array()
                || step["stone"].is_array()
                || step["tower"].is_array()
                || step["destroy"].is_array()
                || step["volley"] == true
            {
                return Value::Null;
            }
            let num = |v: &Value| v.as_f64().expect("number");
            let find = |id: &Value| {
                let id = id.as_u64().expect("unit id");
                state.iter().position(|s| s.0 == id).expect("unit")
            };
            let (me, target) = if step["move"].is_array() {
                let me = find(&step["move"][0]);
                state[me].2.tile = (num(&step["move"][1]), num(&step["move"][2]));
                let all: Vec<ForwardUnit> = state.iter().map(|s| s.2).collect();
                (
                    me,
                    nearest_enemy_forward(&all[me], &all).expect("enemy").tile,
                )
            } else {
                let pair = if step["shot"].is_array() {
                    &step["shot"]
                } else {
                    &step["melee"]
                };
                let target = find(&pair[1]);
                (find(&pair[0]), state[target].2.tile)
            };
            let from = state[me].2.tile;
            let dir = facing_toward(
                &JsVal::Num(target.0 - from.0),
                &JsVal::Num(target.1 - from.1),
                &JsVal::Num(state[me].1),
            );
            let JsVal::Num(dir) = dir else {
                panic!("facing {dir:?}")
            };
            state[me].1 = dir;
            json!(dir)
        })
        .collect();
    (out.into(), facings.into())
}

/// `wonders[]` of the engine for every era table of the request, in
/// `placedWorldWonders` order.
fn wonders(req: &Value) -> Value {
    let civs = parse_civs().expect("civs.json");
    let data = parse_wonders().expect("wonders.json");
    let owner_id = |v: &Value| v["ownerId"].as_u64().expect("ownerId");
    let colors: Vec<Value> = req["owners"]
        .as_array()
        .expect("owners")
        .iter()
        .map(|o| {
            let id = owner_id(o);
            let civ = o["civ"].as_str().expect("civ");
            json!({ "ownerId": id, "color": civ_color_for_owner(&civs, id, civ) })
        })
        .collect();
    let mut state = PlayableState::empty();
    state.placed_world_wonders = req["placed"]
        .as_array()
        .expect("placed")
        .iter()
        .map(|p| PlayablePlacedWonder {
            wonder_id: p["wonderId"].as_str().expect("wonderId").to_owned(),
            q: int(p, "q"),
            r: int(p, "r"),
            owner_id: PlayerId::new(owner_id(p)),
        })
        .collect();
    let frames: Vec<Value> = req["eras"]
        .as_array()
        .expect("eras")
        .iter()
        .map(|eras| {
            let views = wonder_views_with_era(&state, &data, |owner| {
                Ok(num(eras, &owner.get().to_string()))
            })
            .expect("wonder views");
            serde_json::to_value(views).expect("wonders json")
        })
        .collect();
    json!({ "colors": colors, "frames": frames })
}

fn revolt(req: &Value) -> Value {
    let society: Value = serde_json::from_str(SOCIETY_PARAMS_JSON).expect("society-params.json");
    let params = load_revolt_params(Some(&society), Difficulty::Normal);
    let ids: Vec<&Value> = req["cities"]
        .as_array()
        .expect("cities")
        .iter()
        .filter(|c| {
            let grace = c["revoltGraceRemaining"].as_f64();
            update_revolt_grace(grace, num(c, "porPct"), params).revolt_warning
        })
        .map(|c| &c["id"])
        .collect();
    json!({ "revolt": ids, "criticalPorPct": params.critical_por_pct })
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
        Some("battle") => battle(&req),
        Some("move") => session_move::session_move(&req),
        Some("wonders") => wonders(&req),
        Some("revolt") => revolt(&req),
        other => panic!("unknown request kind {other:?}"),
    };
    println!("{out}");
}
