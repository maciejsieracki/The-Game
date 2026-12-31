//! R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66): tooltip data of one hex (`domain::hex_tooltip_view`).
//!
//! Web sources (pin `07d2fbd72`): `gra/src/main.ts:6788-6820` (`buildHexContextPanelMessage`: `map.hexes[keyOf(q, r)]`,
//! `if (!hex) return null`, no visibility check), `main.ts:32727-32731` (dblclick: `pickHexAt` -> `showHexContextPanel`,
//! no filter), `ui/hexContextTooltip.ts:248-250` (`builtImprovementKeys` = `improvementKeysForHex(hex)`), `:541` terrain,
//! `:363` forest, `:364` river, `:331-357` deposit lines.
//!
//! Fog cases (round 2 decision: web rules): a visible, an explored-only and an unexplored hex get the same data. The
//! function takes no fog input, so the four fog cases are NOT separated by these tests. Coverage is indirect: the
//! tests below check that a hex with no features at all (the case an unexplored hex has in the state) gets the full
//! data, and that a deposit line carries its resource key. A fog rule added to the function would fail those tests.

use civ_engine::domain::hex_tooltip_view::{hex_tooltip_view, HexTooltipError};
use civ_engine::domain::playable::{
    PlayableHexFeatures, PlayableHexImprovement, PlayableMap, PlayableMapFeatures, PlayableState,
    PlayableTerrain, PlayableTile, StartGameParams,
};
use civ_engine::domain::tile_yield_view::tile_yield_view;
use civ_engine::domain::types::PositionDto;
use civ_engine::PlayableGame;
use civ_view_model as vm;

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
        features: PlayableMapFeatures::default(),
    };
    state
}

fn feature(x: u16, river: bool, deposit: Option<&str>) -> PlayableHexFeatures {
    PlayableHexFeatures {
        position: PositionDto::new(x, 0),
        river,
        river_edges: Vec::new(),
        village: false,
        village_population: 0,
        deposit: deposit.map(str::to_owned),
        deposit_min_era: None,
    }
}

#[test]
fn plain_hex_is_answered_with_its_terrain_key_and_the_tile_yield() {
    // x0 plains (web `rownina`, TEREN_LABEL -> hctp-rownina), no improvement, no river, no deposit.
    let state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    let dto = hex_tooltip_view(&state, PositionDto::new(0, 0)).expect("tooltip");
    assert_eq!(dto.terrain_label_key, "hctp-rownina");
    assert!(!dto.forest);
    assert!(!dto.river);
    assert_eq!(dto.deposit, None);
    assert!(dto.built_improvement_keys.is_empty());
    assert_eq!(dto.city, None);
    // Web `fullTileYield`: the same yields as the tile panel answer (rownina 2/2/1, drewno 5, kamien 2).
    let tile = tile_yield_view(&state, PositionDto::new(0, 0), None).expect("yield");
    assert_eq!(dto.tile_yield, tile);
    assert_eq!(dto.tile_yield.total.food, 2.0);
    assert_eq!(dto.tile_yield.total.stone, 2.0);
}

#[test]
fn hex_without_features_gets_full_data() {
    // Unexplored-like hex: no features entry at all. Web shows the tooltip for any `map.hexes` entry (no fog rule),
    // so the answer carries the full data, not a withheld one. Not a fog-state test: the function has no fog input.
    let state = state_with(
        "kamien",
        &[
            (0, PlayableTerrain::Plains, None),
            (1, PlayableTerrain::Hills, None),
        ],
    );
    let plain = hex_tooltip_view(&state, PositionDto::new(1, 0)).expect("tooltip");
    assert_eq!(plain.terrain_label_key, "hctp-wzgorza");
    assert_eq!(plain.tile_yield.total.labor, 3.0);
    assert!(plain.gaps.iter().any(|g| g == "improvementUnlocks"));
    assert_eq!(
        plain.gaps.len(),
        8,
        "gaps are the eight lines the engine cannot give"
    );
}

#[test]
fn river_hex_yield_carries_the_river_row_and_the_food_labor_tax_total() {
    // x0 plains (base 2/2/1 food/labor/tax) with a river. Web `fullTileYield` passes `maRzeke`, so the total gets the
    // `Rzeka` modifier (food +3, labor +2, tax +3 in terrain-yields.json). The `rzeka` row is the web `RIVER_BONUS`
    // (`hexContextTooltip.ts:110`: food +3, labor +2, tax +2), so its tax (2) differs from the total's river tax (3).
    // Clay (`glina`) from the same modifier is not asserted: `HexYieldDeltaDto` carries only food, labor and tax.
    let mut state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    state.map.features.hexes = vec![feature(0, true, None)];
    let dto = hex_tooltip_view(&state, PositionDto::new(0, 0)).expect("tooltip");
    assert_eq!(dto.tile_yield.total.food, 5.0);
    assert_eq!(dto.tile_yield.total.labor, 4.0);
    assert_eq!(dto.tile_yield.total.tax, 4.0);
    let kinds: Vec<_> = dto.tile_yield.parts.iter().map(|p| p.kind).collect();
    assert_eq!(
        kinds,
        vec![vm::HexYieldPartKind::Terrain, vm::HexYieldPartKind::River]
    );
    let river = &dto.tile_yield.parts[1];
    assert_eq!(river.delta.food, 3.0);
    assert_eq!(river.delta.labor, 2.0);
    assert_eq!(river.delta.tax, 2.0);
    // `GetTileYield` (`tile_yield_view`) builds its BuildHex without the river: its total stays at the bare plains.
    let bare = tile_yield_view(&state, PositionDto::new(0, 0), None).expect("yield");
    assert_eq!(bare.total.food, 2.0);
    assert_eq!(bare.parts.len(), 1);
}

#[test]
fn deposit_hex_yield_matches_the_web_which_ignores_the_deposit_in_yields() {
    // Web `fullTileYield` passes `zloze`, but `oreYieldFromImprovements` and `territoryResourceYieldForImprovement`
    // ignore it: a copper mine on a deposit yields and produces exactly what the same mine yields without it.
    let bare = state_with(
        "kamien",
        &[(0, PlayableTerrain::Plains, Some("kopalnia_miedzi"))],
    );
    let mut with_deposit = bare.clone();
    with_deposit.map.features.hexes = vec![feature(0, false, Some("zloto"))];
    let plain = hex_tooltip_view(&bare, PositionDto::new(0, 0)).expect("tooltip");
    let deposit = hex_tooltip_view(&with_deposit, PositionDto::new(0, 0)).expect("tooltip");
    assert_eq!(
        deposit.deposit.as_ref().map(|d| d.resource_key.as_str()),
        Some("zloto")
    );
    assert_eq!(plain.tile_yield, deposit.tile_yield);
    assert!(!plain.gaps.iter().any(|g| g == "tileYieldRiverAndDeposit"));
}

#[test]
fn forest_river_and_improvement_come_from_the_hex_data() {
    // x2 forest overlay (plains + las), river from the features, farma on x4 as in the yield test.
    let mut state = state_with(
        "kamien",
        &[
            (2, PlayableTerrain::Forest, None),
            (4, PlayableTerrain::Plains, Some("farma")),
        ],
    );
    state.map.features.hexes = vec![feature(2, true, None)];
    let forest = hex_tooltip_view(&state, PositionDto::new(2, 0)).expect("tooltip");
    assert!(
        forest.forest,
        "forest overlay of x2 (web hex.nakladka === Las)"
    );
    assert!(forest.river, "river of x2 (web hex.rzeka.obecna)");
    // Web `FOREST_BONUS` (`hexContextTooltip.ts:111`): the `las` row is food -1, labor +3, tax -1 (the data file says
    // tax +2, which the web row does not show).
    let kinds: Vec<_> = forest.tile_yield.parts.iter().map(|p| p.kind).collect();
    assert_eq!(
        kinds,
        vec![
            vm::HexYieldPartKind::Terrain,
            vm::HexYieldPartKind::Forest,
            vm::HexYieldPartKind::River,
        ]
    );
    let las = &forest.tile_yield.parts[1];
    assert_eq!(las.delta.food, -1.0);
    assert_eq!(las.delta.labor, 3.0);
    assert_eq!(las.delta.tax, -1.0);
    let farm = hex_tooltip_view(&state, PositionDto::new(4, 0)).expect("tooltip");
    assert_eq!(farm.built_improvement_keys, vec!["farma".to_owned()]);
    assert!(!farm.forest);
    assert!(!farm.river);
}

#[test]
fn deposit_line_carries_the_resource_key() {
    // A deposit on the hex (visible in this era): the answer carries its resource key. The hidden-deposit era hint
    // is not covered here (`hiddenDepositEra` is a gap in this DTO, see `GAPS`).
    let mut state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    state.map.features.hexes = vec![feature(0, false, Some("zloto"))];
    let dto = hex_tooltip_view(&state, PositionDto::new(0, 0)).expect("tooltip");
    let deposit = dto.deposit.expect("deposit line");
    assert_eq!(deposit.resource_key, "zloto");
}

#[test]
fn off_map_hex_is_rejected() {
    let state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    let err = hex_tooltip_view(&state, PositionDto::new(9, 9)).expect_err("off map");
    assert_eq!(err, HexTooltipError::UnknownHex(9, 9));
}

#[test]
fn dto_serializes_with_camel_case_keys_and_no_polish_text() {
    let state = state_with("kamien", &[(0, PlayableTerrain::Plains, None)]);
    let dto = hex_tooltip_view(&state, PositionDto::new(0, 0)).expect("tooltip");
    let json = serde_json::to_value(&dto).expect("json");
    assert_eq!(json["terrainLabelKey"], "hctp-rownina");
    assert!(json.get("builtImprovementKeys").is_some());
    assert!(json.get("tileYield").is_some());
    let text = json.to_string();
    assert!(
        !text.contains("Równina"), // i18n-allow: the test asserts that this Polish label is absent from the DTO
        "texts are keys, not Polish labels"
    );
}
