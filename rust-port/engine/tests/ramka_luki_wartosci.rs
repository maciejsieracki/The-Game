//! R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224: frame values that used to be constants come from the state
//! and equal the web (pin `07d2fbd72`):
//! - `stacks.vitalsByRepId.fieldPowerM`: no AI difficulty bonus (`main.ts:9523-9527`);
//! - `overlays.buildHighlight` of founding: 3 hexes from a start city-state (`cities.ts:1303-1305`) and the city
//!   limit without cities taken from full civilizations (`main.ts:17721`, `cities.ts:1122-1124`);
//! - `cities[].badge.cityName`: the city-state suffix (`display-names.ts:171`);
//! - `owners[].isCityState`, `owners[].ringHex` and `cities[].badge.isCapital`: the primary seat is never a
//!   city-state (`display-names.ts:114`, `main.ts:10373-10384`, `cities.ts:855-859`);
//! - `overlays.workerFields`: the fields every city works (`main.ts:15432-15448`).
//!
//! Expected values: `ramka_luki_vectors/web.json`, written by the generator next to it, which RUNS the pin code.
#![forbid(unsafe_code)]

use civ_engine::domain::playable::{
    MovementPoints, PlayableFogSession, PlayableHexFeatures, PlayableHexImprovement,
    PlayablePlayer, PlayableReplaceUnit, PlayableTerrain, PlayableTile,
};
use civ_engine::domain::render_frame::{build_render_frame, RenderUiParams};
use civ_engine::{
    CityId, PlayableCity, PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind, PlayerId,
    PositionDto, StartGameParams, UnitId,
};
use serde_json::{json, Value};

const HUMAN: PlayerId = PlayerId::new(1);
/// The state keeps only the last capture of a city, so this web value cannot be derived
/// (RENDER_FRAME_STATE_DEFAULTS, `owners[] / cities[] miasta-panstwa`).
const KNOWN_DIFFERENCE: &str = "limit 2: city-state retaken by itself, then taken";

fn web() -> Value {
    serde_json::from_str(include_str!("ramka_luki_vectors/web.json")).expect("web.json")
}

fn list(v: &Value) -> &[Value] {
    v.as_array().expect("list")
}

fn text(v: &Value) -> &str {
    v.as_str().expect("text")
}

fn small(v: &Value) -> u16 {
    u16::try_from(v.as_u64().expect("integer")).expect("u16")
}

/// Web owner `n` (0 = player) is owner `n + 1` in the port.
fn owner(v: &Value) -> PlayerId {
    PlayerId::new(v.as_u64().expect("owner") + 1)
}

/// Plains map of the vectors with a player, a full civilization and two city-states; no cities or units.
fn base(web: &Value) -> PlayableState {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("session");
    game.found_first_city(None).expect("first city");
    let mut state = game.state().clone();
    state.map.width = small(&web["width"]);
    state.map.height = small(&web["height"]);
    state.map.tiles = (0..state.map.height)
        .flat_map(|y| (0..state.map.width).map(move |x| (x, y)))
        .map(|(x, y)| PlayableTile {
            position: PositionDto::new(x, y),
            terrain: PlayableTerrain::Plains,
            passable: true,
        })
        .collect();
    state.map.improvements.clear();
    state.map.features = Default::default();
    state.players = ["rzymianie", "grecy", "egipt", "egipt"]
        .into_iter()
        .zip(1..)
        .map(|(civ, id)| PlayablePlayer {
            id: PlayerId::new(id),
            name: civ.to_owned(),
            civilization: civ.to_owned(),
            is_human: id == 1,
        })
        .collect();
    state.cities.clear();
    state.units.clear();
    state.founded_by_city.clear();
    state.captured_from_owner_by_city.clear();
    let plan = state.start_plan.as_mut().expect("plan");
    plan.simplified_diplomacy_owners = list(&web["simplified"]).iter().map(owner).collect();
    plan.typ_city_copy_owners = list(&web["typCopies"]).iter().map(owner).collect();
    plan.cluster_capital_owner_ids = vec![PlayerId::new(2)];
    state
}

fn frame(state: &PlayableState, ui: &RenderUiParams) -> Value {
    let mut session = PlayableFogSession::for_new_game(state);
    session.fog_on = false;
    let dto = build_render_frame(state, &mut session, HUMAN, ui).expect("frame");
    serde_json::to_value(dto).expect("json")
}

/// The scenario cities with the records that founding and each capture leave in the state
/// (`record_city_founder`, `captured_from_owner_by_city`).
fn scenario_state(base: &PlayableState, scenario: &Value) -> PlayableState {
    let mut state = base.clone();
    state.params.advanced.city_limit_base = scenario["limitBase"]
        .as_u64()
        .and_then(|v| v.try_into().ok())
        .expect("limit");
    for (i, city) in list(&scenario["cities"]).iter().enumerate() {
        let id = CityId::new(100 + i as u64);
        let mut owner_id = owner(&city["firstOwner"]);
        state.record_city_founder(id, owner_id);
        for next in list(&city["captures"]) {
            state.captured_from_owner_by_city.insert(id, owner_id);
            owner_id = owner(next);
        }
        state.cities.push(PlayableCity {
            id,
            owner_id,
            name: text(&city["name"]).to_owned(),
            position: PositionDto::new(small(&city["q"]), small(&city["r"])),
            is_capital: i == 0,
            population: u32::from(small(&city["population"])),
            culture: 0,
        });
    }
    state
}

fn found_hexes(state: &PlayableState) -> Value {
    let ui = RenderUiParams {
        found_city_mode: true,
        ..RenderUiParams::default()
    };
    let frame = frame(state, &ui);
    let hexes = list(&frame["overlays"]["buildHighlight"]["hexes"]);
    hexes.iter().map(|h| json!([h["q"], h["r"]])).collect()
}

#[test]
fn founding_highlight_keeps_the_web_distance_and_city_limit() {
    let web = web();
    let base = base(&web);
    let mut counts = Vec::new();
    for scenario in list(&web["scenarios"]) {
        let got = found_hexes(&scenario_state(&base, scenario));
        let name = text(&scenario["name"]);
        if name == KNOWN_DIFFERENCE {
            assert_eq!(got, json!([]), "{name}: the port now differs from its note");
            assert_ne!(scenario["found"], json!([]), "{name}");
            continue;
        }
        assert_eq!(got, scenario["found"], "{name}");
        counts.push(list(&got).len());
    }
    // The vectors tell apart: distance 3 and 5, and the limit reached or not.
    assert_eq!(counts, [166, 137, 148, 170, 181, 0, 0, 181, 181]);
}

#[test]
fn city_plate_name_has_the_web_city_state_suffix() {
    let web = web();
    let base = base(&web);
    let mut suffixes = 0;
    for scenario in list(&web["scenarios"]) {
        let state = scenario_state(&base, scenario);
        let frame = frame(&state, &RenderUiParams::default());
        let cities = list(&scenario["cities"]);
        for ((want, got), city) in cities.iter().zip(list(&frame["cities"])).zip(&state.cities) {
            // The only city of a full foreign civilization is its capital and shows the civilization name.
            if city.owner_id == PlayerId::new(2) {
                continue;
            }
            let context = format!("{} {got}", scenario["name"]);
            assert_eq!(got["badge"]["cityName"], want["label"], "{context}");
            suffixes += usize::from(want["startCityState"] == true);
        }
    }
    assert_eq!(suffixes, 2);
}

/// The web answers "not a city-state" for `ownerId <= 0`, the player. In the port the player is owner 1, so the
/// frame has to name the primary seat; the viewer does not decide.
#[test]
fn the_player_is_never_a_city_state() {
    let web = web();
    let base = base(&web);
    for case in list(&web["ownerSigns"]) {
        let mut state = base.clone();
        for (player, civ) in state.players.iter_mut().zip(list(&case["civs"])) {
            text(civ).clone_into(&mut player.civilization);
        }
        let ids = |key: &str| -> Vec<PlayerId> { list(&case[key]).iter().map(owner).collect() };
        if case["name"] == "no start plan" {
            state.start_plan = None;
        } else {
            let plan = state.start_plan.as_mut().expect("plan");
            plan.simplified_diplomacy_owners = ids("simplified");
            plan.typ_city_copy_owners = ids("typCopies");
            plan.cluster_capital_owner_ids = ids("clusterCapitals");
        }
        for (i, at) in (0..).zip(list(&web["signCities"])) {
            state.cities.push(PlayableCity {
                id: CityId::new(100 + i),
                owner_id: PlayerId::new(i + 1),
                name: format!("Miasto {i}"),
                position: PositionDto::new(small(&at[0]), small(&at[1])),
                is_capital: true,
                population: 1,
                culture: 0,
            });
        }
        let mut session = PlayableFogSession::for_new_game(&state);
        session.fog_on = false;
        let seat = owner(&case["viewer"]);
        let dto = build_render_frame(&state, &mut session, seat, &RenderUiParams::default());
        let frame = serde_json::to_value(dto.expect("frame")).expect("json");
        let got: Value = list(&frame["owners"])
            .iter()
            .zip(list(&frame["cities"]))
            .map(|(o, c)| {
                assert_eq!(o["ownerId"], c["ownerId"]);
                assert_eq!(o["isCityState"], c["badge"]["isCityState"]);
                json!({
                    "isCityState": o["isCityState"],
                    "ringHex": o["ringHex"],
                    "isCapital": c["badge"]["isCapital"],
                })
            })
            .collect();
        assert_eq!(got, case["byOwner"], "{}", case["name"]);
    }
}

#[test]
fn a_new_session_shows_the_player_as_a_civilization() {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("session");
    game.found_first_city(None).expect("first city");
    let frame = frame(game.state(), &RenderUiParams::default());
    let mine = &list(&frame["owners"])[0];
    assert_eq!(mine["ownerId"], 1);
    assert_eq!(mine["isCityState"], false);
    let color = mine["color"].as_u64().expect("color");
    assert_eq!(mine["ringHex"], format!("#{color:06x}"));
}

#[test]
fn city_state_army_strength_has_no_difficulty_bonus() {
    let web = web();
    let base = base(&web);
    for row in list(&web["power"]) {
        for (label, difficulty) in [
            ("Łatwy", "easy"),
            ("Normalny", "normal"),
            ("Trudny", "hard"),
        ] {
            if row["difficulty"] != difficulty {
                continue;
            }
            let mut state = base.clone();
            label.clone_into(&mut state.params.difficulty);
            for (i, _) in list(&row["byOwner"]).iter().enumerate() {
                let id = 200 + i as u64;
                state.units.push(PlayableUnit {
                    id: UnitId::new(id),
                    owner_id: PlayerId::new(i as u64 + 1),
                    kind: PlayableUnitKind::Warrior,
                    position: PositionDto::new(2 + 3 * u16::try_from(i).expect("u16"), 4),
                    movement: MovementPoints::from(1),
                    movement_max: MovementPoints::from(1),
                    selected: false,
                });
                state.economy.units.insert(
                    id,
                    PlayableReplaceUnit {
                        type_id: Some(text(&row["typeId"]).to_owned()),
                        ..PlayableReplaceUnit::default()
                    },
                );
            }
            let frame = frame(&state, &RenderUiParams::default());
            let got: Vec<(u64, f64)> = list(&frame["stacks"]["vitalsByRepId"])
                .iter()
                .map(|v| {
                    let power = v[1]["fieldPowerM"].as_f64().expect("fieldPowerM");
                    (v[0].as_u64().expect("id"), power)
                })
                .collect();
            let want: Vec<(u64, f64)> = (200..)
                .zip(list(&row["byOwner"]))
                .map(|(id, v)| (id, v.as_f64().expect("power")))
                .collect();
            assert_eq!(got, want, "{row}");
        }
    }
}

/// Cities of three kinds of owners, two of the player's cities that compete for the same hexes, sea, forest, a
/// river, deposits and improvements with several layers.
#[test]
fn worked_fields_are_the_web_ones_in_the_web_order() {
    let web = web();
    let input = &web["workerFields"];
    let mut state = base(&web);
    let width = usize::from(state.map.width);
    for (i, tile) in state.map.tiles.iter_mut().enumerate() {
        let line = text(&input["terrain"][i / width]).as_bytes();
        tile.terrain = match line[i % width] {
            b'P' => PlayableTerrain::Plains,
            b'H' => PlayableTerrain::Hills,
            b'F' => PlayableTerrain::Forest,
            _ => PlayableTerrain::Water,
        };
    }
    let at = |v: &Value| PositionDto::new(small(&v[0]), small(&v[1]));
    let feature = |v: &Value| PlayableHexFeatures {
        position: at(v),
        river: v.get(2).is_none(),
        river_edges: Vec::new(),
        village: false,
        village_population: 0,
        deposit: v.get(2).map(|d| text(d).to_owned()),
        deposit_min_era: None,
    };
    let featured = list(&input["rivers"])
        .iter()
        .chain(list(&input["deposits"]));
    state.map.features.hexes = featured.map(feature).collect();
    state.map.improvements = list(&input["improvements"])
        .iter()
        .map(|v| PlayableHexImprovement {
            position: at(v),
            ulepszenie: Some(text(&v[2]).to_owned()),
            ulepszenia: Some(list(&v[3]).iter().map(|k| text(k).to_owned()).collect()),
        })
        .collect();
    for (i, city) in list(&input["cities"]).iter().enumerate() {
        state.cities.push(PlayableCity {
            id: CityId::new(100 + i as u64),
            owner_id: owner(&city[0]),
            name: format!("Miasto {i}"),
            position: PositionDto::new(small(&city[1]), small(&city[2])),
            is_capital: false,
            population: u32::from(small(&city[3])),
            culture: 0,
        });
    }
    let frame = frame(&state, &RenderUiParams::default());
    let got: Value = list(&frame["overlays"]["workerFields"])
        .iter()
        .map(|f| {
            let owner = f["ownerId"].as_u64().expect("owner");
            json!([f["hex"]["q"], f["hex"]["r"], owner - 1])
        })
        .collect();
    assert_eq!(got, input["fields"]);
}
