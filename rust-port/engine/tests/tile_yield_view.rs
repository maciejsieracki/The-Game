//! R-CLAUDE-TILE-YIELD-DTO-A-20261221: yields of one hex for the tile panel (`domain::tile_yield_view`).
//!
//! Expected values are derived by hand from the pinned data files (`data/terrain-yields.json`,
//! `data/terrain-improvements.json`, identical to the web pin `07d2fbd72`), following web `tileYield`
//! (`game/economy.ts:427`): terrain row + forest modifier, then improvement bonuses, `max(0, x)` per field.
//! The yields are also compared with `hex_tile_yield`, the function the city economy uses (no second formula).

use civ_engine::domain::improvement_build::BuildHex;
use civ_engine::domain::improvements::TerrainType;
use civ_engine::domain::playable::{
    PlayableHexImprovement, PlayableMap, PlayableState, PlayableTerrain, PlayableTile,
    StartGameParams,
};
use civ_engine::domain::start_position::Overlay;
use civ_engine::domain::tile_yield_view::{tile_yield_view, TileYieldError};
use civ_engine::domain::types::PositionDto;
use civ_engine::PlayableGame;
use civ_view_model::{HexYieldPartKind, HexYieldValuesDto};

fn state_with(epoch: &str, cells: &[(u16, PlayableTerrain, Option<&str>)]) -> PlayableState {
    let game = PlayableGame::new(StartGameParams {
        seed: 3,
        epoch_id: epoch.to_owned(),
        ..StartGameParams::default()
    })
    .expect("game");
    let mut state = game.state().clone();
    let mut tiles = Vec::new();
    let mut improvements = Vec::new();
    for &(x, terrain, imp) in cells {
        tiles.push(PlayableTile {
            position: PositionDto::new(x, 0),
            terrain,
            passable: true,
        });
        if let Some(key) = imp {
            improvements.push(PlayableHexImprovement {
                position: PositionDto::new(x, 0),
                ulepszenie: Some(key.to_owned()),
                ulepszenia: None,
            });
        }
    }
    state.map = PlayableMap {
        width: u16::try_from(cells.len()).expect("width"),
        height: 1,
        tiles,
        improvements,
        features: Default::default(),
    };
    state
}

fn values(f: f64, l: f64, t: f64, w: f64, s: f64, c: f64) -> HexYieldValuesDto {
    HexYieldValuesDto {
        food: f,
        labor: l,
        tax: t,
        wood: w,
        stone: s,
        clay: c,
        ore: 0.0,
        iron_ore: 0.0,
    }
}

#[test]
fn yields_for_terrains_and_improvements_match_web_values() {
    // x: 0 plains, 1 hills, 2 forest (plains + forest overlay), 3 water, 4 plains + farma,
    //    5 hills + kamieniolom, 6 plains + tartak.
    let state = state_with(
        "kamien",
        &[
            (0, PlayableTerrain::Plains, None),
            (1, PlayableTerrain::Hills, None),
            (2, PlayableTerrain::Forest, None),
            (3, PlayableTerrain::Water, None),
            (4, PlayableTerrain::Plains, Some("farma")),
            (5, PlayableTerrain::Hills, Some("kamieniolom")),
            (6, PlayableTerrain::Plains, Some("tartak")),
        ],
    );
    let at = |x: u16| tile_yield_view(&state, PositionDto::new(x, 0), None).expect("yield");
    // Rownina 2/2/1, drewno 5, kamien 2, glina 0.
    assert_eq!(at(0).total, values(2.0, 2.0, 1.0, 5.0, 2.0, 0.0));
    // Wzgorza 1/3/0, drewno 5, kamien 5, glina 5.
    assert_eq!(at(1).total, values(1.0, 3.0, 0.0, 5.0, 5.0, 5.0));
    // Rownina + Las (-1/+3/+2, drewno +15).
    assert_eq!(at(2).total, values(1.0, 5.0, 3.0, 20.0, 2.0, 0.0));
    // Morze 2/0/2.
    assert_eq!(at(3).total, values(2.0, 0.0, 2.0, 0.0, 0.0, 0.0));
    // Rownina + farma (+3/+3/+3).
    assert_eq!(at(4).total, values(5.0, 5.0, 4.0, 5.0, 2.0, 0.0));
    // Wzgorza + kamieniolom (praca +1, handel +2, kamien +5).
    assert_eq!(at(5).total, values(1.0, 4.0, 2.0, 5.0, 10.0, 5.0));
    // Rownina + tartak (praca +3, handel +3).
    assert_eq!(at(6).total, values(2.0, 5.0, 4.0, 5.0, 2.0, 0.0));
}

#[test]
fn totals_equal_the_economy_function_for_every_cell() {
    use civ_engine::data::terrain_map::parse_terrain_yields;
    use civ_engine::domain::turn_economy_territory::hex_tile_yield;
    let cells = [
        (0, PlayableTerrain::Plains, Some("farma")),
        (1, PlayableTerrain::Hills, Some("kamieniolom")),
        (2, PlayableTerrain::Forest, Some("tartak")),
    ];
    let data = parse_terrain_yields().expect("data");
    for epoch in ["kamien", "braz", "zelazo"] {
        let state = state_with(epoch, &cells);
        for (x, terrain, imp) in cells {
            let dto = tile_yield_view(&state, PositionDto::new(x, 0), None).expect("yield");
            let (t, o) = match terrain {
                PlayableTerrain::Plains => (TerrainType::Plains, Overlay::Brak),
                PlayableTerrain::Hills => (TerrainType::Hills, Overlay::Brak),
                PlayableTerrain::Forest => (TerrainType::Plains, Overlay::Las),
                PlayableTerrain::Water => (TerrainType::Ocean, Overlay::Brak),
            };
            let mut hex = BuildHex::new(i32::from(x), 0, t, o);
            hex.ulepszenie = imp.map(str::to_owned);
            let y = hex_tile_yield(&data, &hex, Some(dto.era));
            assert_eq!(dto.total.food, y.zywnosc, "{epoch} x{x} food");
            assert_eq!(dto.total.labor, y.praca, "{epoch} x{x} labor");
            assert_eq!(dto.total.tax, y.handel, "{epoch} x{x} tax");
            assert_eq!(dto.total.wood, y.drewno, "{epoch} x{x} wood");
            assert_eq!(dto.total.stone, y.kamien, "{epoch} x{x} stone");
            assert_eq!(dto.total.clay, y.glina, "{epoch} x{x} clay");
        }
    }
}

#[test]
fn improvement_yield_scales_with_the_viewer_era() {
    let cells = [(0, PlayableTerrain::Plains, Some("farma"))];
    let kamien = tile_yield_view(&state_with("kamien", &cells), PositionDto::new(0, 0), None)
        .expect("kamien");
    let braz =
        tile_yield_view(&state_with("braz", &cells), PositionDto::new(0, 0), None).expect("braz");
    assert_eq!(kamien.era, 1.0);
    assert_eq!(braz.era, 2.0);
    // Web `improvementYieldForEra`: +1 per era above Kamien on food/labor/tax of the improvement.
    assert_eq!(kamien.total.food, 5.0);
    assert_eq!(braz.total.food, 6.0);
    assert_eq!(braz.total.labor, 6.0);
    assert_eq!(braz.total.tax, 5.0);
}

#[test]
fn breakdown_lists_terrain_forest_and_improvements_in_web_order() {
    let state = state_with(
        "kamien",
        &[
            (0, PlayableTerrain::Forest, Some("tartak")),
            (1, PlayableTerrain::Hills, Some("kamieniolom")),
        ],
    );
    let forest = tile_yield_view(&state, PositionDto::new(0, 0), None).expect("forest");
    let kinds: Vec<_> = forest.parts.iter().map(|p| p.kind).collect();
    assert_eq!(
        kinds,
        [
            HexYieldPartKind::Terrain,
            HexYieldPartKind::Forest,
            HexYieldPartKind::Improvement
        ]
    );
    assert_eq!(forest.parts[0].delta.food, 2.0);
    // Forest modifier as a signed delta (not clamped): food -1, labor +3, tax +2.
    assert_eq!(
        (
            forest.parts[1].delta.food,
            forest.parts[1].delta.labor,
            forest.parts[1].delta.tax
        ),
        (-1.0, 3.0, 2.0)
    );
    assert_eq!(forest.parts[2].key.as_deref(), Some("tartak"));
    // Parts add up to the clamped city yield (no clamp triggered here).
    let sum = |f: fn(&civ_view_model::HexYieldDeltaDto) -> f64| {
        forest.parts.iter().map(|p| f(&p.delta)).sum::<f64>()
    };
    assert_eq!(sum(|d| d.food), forest.total.food);
    assert_eq!(sum(|d| d.labor), forest.total.labor);
    assert_eq!(sum(|d| d.tax), forest.total.tax);
}

#[test]
fn resource_production_of_an_improvement_is_listed() {
    let state = state_with(
        "kamien",
        &[
            (0, PlayableTerrain::Hills, Some("kamieniolom")),
            (1, PlayableTerrain::Plains, Some("farma")),
        ],
    );
    let quarry = tile_yield_view(&state, PositionDto::new(0, 0), None).expect("quarry");
    assert_eq!(quarry.production.len(), 1);
    assert_eq!(quarry.production[0].improvement_key, "kamieniolom");
    assert_eq!(quarry.production[0].resource_key, "kamien");
    // `terrain-improvements.json`: Kamieniolom -> kamien 50/turn (Kamien era).
    assert_eq!(quarry.production[0].amount, 50.0);
    let farm = tile_yield_view(&state, PositionDto::new(1, 0), None).expect("farm");
    assert!(farm.production.is_empty());
}

#[test]
fn off_map_hex_is_an_error() {
    let state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    assert_eq!(
        tile_yield_view(&state, PositionDto::new(5, 5), None),
        Err(TileYieldError::UnknownHex(5, 5))
    );
}

#[test]
fn json_shape_is_camel_case() {
    let state = state_with(
        "kamien",
        &[(0, PlayableTerrain::Hills, Some("kamieniolom"))],
    );
    let dto = tile_yield_view(&state, PositionDto::new(0, 0), None).expect("yield");
    let v = serde_json::to_value(&dto).expect("json");
    assert_eq!(v["hex"], serde_json::json!({"q": 0, "r": 0}));
    assert_eq!(v["era"], 1.0);
    let total = v["total"].as_object().expect("total");
    let mut keys: Vec<_> = total.keys().cloned().collect();
    keys.sort();
    assert_eq!(
        keys,
        ["clay", "food", "ironOre", "labor", "ore", "stone", "tax", "wood"]
    );
    assert_eq!(v["parts"][0]["kind"], "terrain");
    assert_eq!(v["parts"][0]["key"], serde_json::Value::Null);
    assert_eq!(v["parts"][1]["kind"], "improvement");
    assert_eq!(v["production"][0]["improvementKey"], "kamieniolom");
    assert_eq!(v["production"][0]["resourceKey"], "kamien");
    let back: civ_view_model::HexYieldDto = serde_json::from_value(v).expect("round trip");
    assert_eq!(back, dto);
}
