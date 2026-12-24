//! R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224: every input the web uses to pick the 3D model of a city, a unit
//! or a road reaches the frame DTO with the web value (pin `07d2fbd72`, `gra/src/...`):
//! - city: `visualKey = style|era|civ|level|wallKind` (`render/cities.ts:524`) and the owner colour;
//! - unit: `buildUnitModel(cat, color, typeId)` plus the boat of `embarked` (`render/units.ts:6109-6158`);
//! - road: the improvement layers of the hex and `computeRoadMask` (`main.ts:17080-17084`).
//!
//! Expected values come from `wejscia_modeli_vectors/web.json`, written by the generator next to it, which RUNS
//! the pin code. The tests read the frame as JSON, the form every client gets.
#![forbid(unsafe_code)]

use std::collections::{BTreeMap, BTreeSet};

use civ_engine::domain::playable::{
    MovementPoints, PlayableFogSession, PlayableHexImprovement, PlayableReplaceUnit,
};
use civ_engine::domain::render_frame::{build_render_frame, RenderUiParams};
use civ_engine::{
    PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind, PlayerId, PositionDto,
    StartGameParams, UnitId,
};
use serde_json::{json, Value};

const WEB: &str = include_str!("wejscia_modeli_vectors/web.json");
const HUMAN: PlayerId = PlayerId::new(1);
const EPOCHS: [&str; 3] = ["kamien", "braz", "zelazo"];

fn web() -> Value {
    serde_json::from_str(WEB).expect("web.json")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("list")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("text")
}

fn num(v: &Value) -> f64 {
    v.as_f64().expect("number")
}

fn u16_of(v: &Value) -> u16 {
    u16::try_from(v.as_u64().expect("integer")).expect("u16")
}

/// The only row of a web table with `row[key] == want`.
fn row<'a>(table: &'a Value, key: &str, want: &Value) -> &'a Value {
    let mut hits = list(table).iter().filter(|r| r[key] == *want);
    let hit = hits
        .next()
        .unwrap_or_else(|| panic!("no web row {key} = {want}"));
    assert!(hits.next().is_none(), "two web rows {key} = {want}");
    hit
}

/// Frame of the human seat without fog, so every city and unit is listed.
fn frame(state: &PlayableState) -> Value {
    let mut session = PlayableFogSession::for_new_game(state);
    session.fog_on = false;
    let dto =
        build_render_frame(state, &mut session, HUMAN, &RenderUiParams::default()).expect("frame");
    serde_json::to_value(dto).expect("json")
}

/// Session after the first city: the player, cluster capitals and city-states stand on the map.
fn founded(seed: u32, epoch_id: &str) -> PlayableState {
    let mut game = PlayableGame::new(StartGameParams {
        seed,
        epoch_id: epoch_id.to_owned(),
        ..StartGameParams::default()
    })
    .expect("session");
    game.found_first_city(None).expect("first city");
    game.state().clone()
}

fn owner_of<'a>(frame: &'a Value, thing: &Value) -> &'a Value {
    row(&frame["owners"], "ownerId", &thing["ownerId"])
}

#[test]
fn cities_carry_the_web_visual_key() {
    let web = web();
    let populations = list(&web["level"]);
    let walls = list(&web["walls"]);
    let mut seen_walls = BTreeSet::new();
    let mut seen_populations = BTreeSet::new();
    let mut seen_civs = BTreeSet::new();
    for epoch_id in EPOCHS {
        let mut state = founded(11, epoch_id);
        assert!(state.cities.len() > 2, "{epoch_id}: {}", state.cities.len());
        // City `i` takes the pair `shift + i`; stepping by the city count covers every pair once.
        for shift in (0..populations.len() * walls.len()).step_by(state.cities.len()) {
            let mut expected = BTreeMap::new();
            for (i, city) in state.cities.iter_mut().enumerate() {
                let level = &populations[(shift + i) % populations.len()];
                let wall = &walls[(shift + i) % walls.len()];
                city.population =
                    u32::try_from(level["population"].as_u64().expect("population")).expect("u32");
                let built: Vec<String> = list(&wall["built"])
                    .iter()
                    .map(|b| text(b).to_owned())
                    .collect();
                state.stores.buildings_by_city.insert(city.id.get(), built);
                expected.insert(city.id.get(), (level, wall));
            }
            let frame = frame(&state);
            let cities = list(&frame["cities"]);
            assert_eq!(cities.len(), state.cities.len());
            let web_era = row(&web["eras"], "epochId", &json!(epoch_id));
            for (city, source) in cities.iter().zip(&state.cities) {
                let (level, wall) = expected[&city["id"].as_u64().expect("id")];
                assert_eq!(num(&city["level"]), num(&level["level"]), "{city}");
                assert_eq!(city["wallKind"], wall["wallKind"], "{wall} {city}");
                let owner = owner_of(&frame, city);
                let player = state
                    .players
                    .iter()
                    .find(|p| p.id == source.owner_id)
                    .expect("player");
                let era = &web_era[if player.is_human { "human" } else { "ai" }];
                assert_eq!(num(&owner["era"]), num(era), "{epoch_id} {owner}");
                let civ = row(
                    &web["civilizations"],
                    "ikonaId",
                    &json!(player.civilization),
                );
                assert_eq!(owner["bronzeCiv"], civ["bronzeCiv"], "{owner}");
                assert_eq!(owner["color"], civ["color"], "{owner}");
                seen_walls.insert(text(&city["wallKind"]).to_owned());
                seen_populations.insert(source.population);
                seen_civs.insert(player.civilization.clone());
            }
        }
    }
    assert_eq!(seen_walls.len(), 3, "{seen_walls:?}");
    assert!([1, 10, 11, 40].iter().all(|p| seen_populations.contains(p)));
    assert!(seen_civs.len() > 2, "{seen_civs:?}");
}

#[test]
fn every_civilization_maps_to_the_web_model_and_colour() {
    let web = web();
    let mut state = founded(11, "braz");
    let owner = state.cities[1].owner_id;
    assert_ne!(owner, HUMAN);
    for civ in list(&web["civilizations"]) {
        state
            .players
            .iter_mut()
            .find(|p| p.id == owner)
            .expect("player")
            .civilization = text(&civ["ikonaId"]).to_owned();
        let frame = frame(&state);
        let got = row(&frame["owners"], "ownerId", &json!(owner.get()));
        assert_eq!(got["bronzeCiv"], civ["bronzeCiv"], "{civ}");
        assert_eq!(got["color"], civ["color"], "{civ}");
    }
}

/// `isCityState` does not pick the city body, but it picks the owner sign on the unit token and the city plate
/// (`portraitForceCultureIcon`, `main.ts:10442-10449`).
#[test]
fn city_states_are_marked_like_in_the_web() {
    let web = web();
    let mut seen = BTreeSet::new();
    for seed in [11, 42] {
        let state = founded(seed, "kamien");
        let plan = state.start_plan.as_ref().expect("plan");
        let human_civ = state.params.civ_id.clone();
        let frame = frame(&state);
        for player in state.players.iter().filter(|p| !p.is_human) {
            let flags = (
                plan.simplified_diplomacy_owners.contains(&player.id),
                plan.typ_city_copy_owners.contains(&player.id),
                plan.cluster_capital_owner_ids.contains(&player.id),
                player.civilization == human_civ,
            );
            let want = list(&web["cityState"])
                .iter()
                .find(|r| {
                    (
                        r["simplified"] == flags.0,
                        r["typCopy"] == flags.1,
                        r["clusterCapital"] == flags.2,
                        r["sameCiv"] == flags.3,
                    ) == (true, true, true, true)
                })
                .expect("web row");
            let owner = row(&frame["owners"], "ownerId", &json!(player.id.get()));
            let context = format!("seed {seed} {flags:?} {owner}");
            assert_eq!(owner["isCityState"], want["isCityState"], "{context}");
            // `ringHex` is null for a city-state (`main.ts:10381-10383`).
            assert_eq!(
                owner["ringHex"].is_null(),
                want["isCityState"] == true,
                "{context}"
            );
            for city in list(&frame["cities"])
                .iter()
                .filter(|c| c["ownerId"] == owner["ownerId"])
            {
                assert_eq!(city["badge"]["isCityState"], want["isCityState"]);
            }
            seen.insert(flags);
        }
    }
    // A foreign city-state, a city-state of the player's civilization and a full foreign civilization.
    assert!(seen.iter().any(|f| f.1 && !f.3), "{seen:?}");
    assert!(seen.iter().any(|f| f.0 && f.3), "{seen:?}");
    assert!(seen.iter().any(|f| f.2 && !f.3), "{seen:?}");
}

#[test]
fn units_carry_type_category_and_owner_colour() {
    let web = web();
    let types = list(&web["unitTypes"]);
    let mut state = founded(11, "kamien");
    // The start units come from the engine spawn; then one unit of every web type, owners in turn.
    let spawned = state.units.len();
    assert!(spawned > 0);
    let hosts: Vec<(PlayerId, PositionDto)> = state
        .cities
        .iter()
        .map(|c| (c.owner_id, c.position))
        .collect();
    let first = state.units.iter().map(|u| u.id.get()).max().expect("id") + 1;
    let mut added = BTreeMap::new();
    for (i, unit_type) in types.iter().enumerate() {
        let id = first + i as u64;
        let (owner_id, position) = hosts[i % hosts.len()];
        state.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id,
            kind: PlayableUnitKind::Warrior,
            position,
            movement: MovementPoints::from(1_u8),
            movement_max: MovementPoints::from(1_u8),
            selected: false,
        });
        state.economy.units.insert(
            id,
            PlayableReplaceUnit {
                type_id: Some(text(&unit_type["typeId"]).to_owned()),
                ..PlayableReplaceUnit::default()
            },
        );
        added.insert(id, unit_type);
    }
    let frame = frame(&state);
    let units = list(&frame["units"]);
    assert_eq!(units.len(), spawned + types.len());
    let mut categories = BTreeSet::new();
    for (unit, source) in units.iter().zip(&state.units) {
        assert_eq!(unit["id"], json!(source.id.get()));
        if let Some(want) = added.get(&source.id.get()) {
            assert_eq!(unit["typeId"], want["typeId"]);
        }
        let want = row(&web["unitTypes"], "typeId", &unit["typeId"]);
        assert_eq!(unit["category"], want["category"], "{unit}");
        let civ = &state
            .players
            .iter()
            .find(|p| p.id == source.owner_id)
            .expect("player")
            .civilization;
        let civ = row(&web["civilizations"], "ikonaId", &json!(civ));
        assert_eq!(owner_of(&frame, unit)["color"], civ["color"], "{unit}");
        categories.insert(text(&unit["category"]).to_owned());
    }
    assert!(categories.len() > 10, "{categories:?}");
    assert!(categories.contains("super") && categories.contains("galera"));
}

/// The web model also reads `embarked` (boat), `isGeneral` (star, ring), `dimmedUnitIds` and draws barbarians
/// (`ownerId < 0`). The engine state has no such fact, so the frame can only send `false` and `Player` owners.
/// A new key in the unit state fails here on purpose: the DTO has to read it.
#[test]
fn unit_state_has_no_embarked_general_or_barbarian_fact() {
    let state = founded(11, "kamien");
    let unit = serde_json::to_value(&state.units[0]).expect("json");
    let keys: BTreeSet<&str> = unit
        .as_object()
        .expect("object")
        .keys()
        .map(String::as_str)
        .collect();
    assert_eq!(
        keys,
        BTreeSet::from([
            "id",
            "ownerId",
            "kind",
            "position",
            "movement",
            "movementMax",
            "selected"
        ])
    );
    let frame = frame(&state);
    for unit in list(&frame["units"]) {
        for key in ["embarked", "isGeneral", "dimmed"] {
            assert_eq!(unit[key], false, "{key} {unit}");
        }
    }
    for owner in list(&frame["owners"]) {
        assert_eq!(owner["isBarbarian"], false);
        assert!(owner["ownerId"].as_u64().is_some(), "{owner}");
    }
}

#[test]
fn roads_carry_the_web_arms_and_layers() {
    let web = web();
    let road = &web["road"];
    let mut state = PlayableGame::new_with_fixture_map(StartGameParams {
        map_size: "Super Huge".to_owned(),
        ..StartGameParams::default()
    })
    .expect("fixture session")
    .state()
    .clone();
    let (width, height) = (u16_of(&road["width"]), u16_of(&road["height"]));
    assert_eq!((state.map.width, state.map.height), (width, height));
    state.map.improvements = list(&road["layers"])
        .iter()
        .map(|l| PlayableHexImprovement {
            position: PositionDto::new(u16_of(&l[0]), u16_of(&l[1])),
            ulepszenie: Some(text(&l[2]).to_owned()),
            ulepszenia: l[3]
                .as_array()
                .map(|keys| keys.iter().map(|k| text(k).to_owned()).collect()),
        })
        .collect();
    let frame = frame(&state);
    let hexes = list(&frame["hexState"]);
    let masks: Vec<&Value> = hexes.iter().map(|h| &h["roadMask"]).collect();
    assert_eq!(masks, list(&road["mask"]).iter().collect::<Vec<_>>());

    let mut shapes = BTreeSet::new();
    for (layer, want) in list(&road["layers"]).iter().zip(list(&road["roads"])) {
        let hex = &hexes[usize::from(u16_of(&want["r"])) * usize::from(width)
            + usize::from(u16_of(&want["q"]))];
        assert_eq!(hex["ulepszenie"], layer[2], "{want}");
        assert_eq!(hex["ulepszenia"], layer[3], "{want}");
        // The road drawn on the hex: the first field that is filled holds exactly the web keys.
        let sent = match hex["ulepszenia"].as_array() {
            Some(keys) if !keys.is_empty() => json!(keys),
            _ => json!([hex["ulepszenie"]]),
        };
        assert_eq!(sent, want["keys"], "{want}");
        if want["hasRoad"] == true {
            shapes.insert((
                want["arms"].as_u64().expect("arms"),
                want["node"] == true,
                want["lone"] == true,
            ));
        }
    }
    for shape in [
        (0, false, true),
        (2, false, false),
        (3, true, false),
        (6, true, false),
    ] {
        assert!(shapes.contains(&shape), "{shape:?} {shapes:?}");
    }
}
