//! R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225: every map object on a visible, an
//! explored and an unknown hex, through [`FrameInputs`] and [`MapScene`]. The
//! `fog_sight` scene of `tests/gpu_web_compare.rs` compares the pictures of the
//! states the rules can produce; this test has all of them, also the ones a game
//! never shows (an own city always sees its hex, an own unit too).
//!
//! Web `07d2fbd72`, `gra/src`: `scene.ts:3315-3337` (`applyLasFog`),
//! `cities.ts:740-763`, `wonderRenderer.ts:114-123`, `game/visibility.ts:327-336`,
//! `main.ts:13082-13086` (`cityFogVisible`).

use civ_renderer::cities::sync::CityStatChips;
use civ_renderer::decor::placement::ForestKind;
use civ_renderer::models::cities::renderer::SceneObject;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::session_map::objects::units_visible_on_map;
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::{FogSets, FrameInputs, MapScene, MapStatic, MapUiState};
use civ_view_model as vm;
use serde_json::{json, Value};
use vm::FogState::{Explored, Unexplored, Visible};

const W: i32 = 24;
const H: i32 = 16;
const STATES: [vm::FogState; 3] = [Visible, Explored, Unexplored];

/// Column of the objects on the hexes of state `k`.
fn column(k: usize) -> i32 {
    4 + 6 * i32::try_from(k).unwrap()
}

fn hex(q: i32, r: i32) -> Value {
    json!({ "q": q, "r": r })
}

fn index(q: i32, r: i32) -> usize {
    usize::try_from(r * W + q).unwrap()
}

/// Row of an own (0) / a foreign (1) object: cities, wonders, units, garrisons.
const CITY: [i32; 2] = [2, 5];
const WONDER: [i32; 2] = [6, 7];
const UNIT: [i32; 2] = [8, 9];
const GARRISON: [i32; 2] = [10, 12];
/// Jungle row (`climateZoneAt` of a map 16 high) and a forest row.
const JUNGLE: i32 = 4;
const FOREST: i32 = 3;

fn unit(k: usize, owner: usize, garrison: bool) -> Value {
    let row = if garrison { GARRISON } else { UNIT }[owner];
    json!({
        "id": 100 + k * 10 + owner * 2 + usize::from(garrison), "ownerId": owner,
        "typeId": "Wojownik", "category": "maczuga", "hex": hex(column(k), row),
        "ruchMax": 2.0, "ruchLeft": 2.0, "hp": 10.0, "hpMax": 10.0, "embarked": false,
        "inGarnizon": garrison, "isGeneral": false, "veteranStars": 0,
        "armorBadgeLevel": 0, "softBadgeLevel": 0, "dimmed": false,
    })
}

fn city(k: usize, owner: usize, fog: bool) -> Value {
    let name = format!("c{k}{owner}");
    json!({
        "id": k * 2 + owner + 1, "ownerId": owner, "hex": hex(column(k), CITY[owner]),
        "name": name, "population": 4.0, "level": 4.0, "wallKind": "none", "revolt": false,
        "besieged": false, "fogVisible": !fog || owner == 0 || STATES[k] == Visible, "unitCountOnHex": 0,
        "badge": {
            "cityName": name, "population": 4.0, "defenseTier": 0, "civIconId": "grecy",
            "ownerColor": 255, "prodActive": false, "prodKind": null, "prodId": null,
            "prodItemName": null, "prodCategoryLabel": null, "prodPaused": false,
            "growthPercent": null, "growthStarving": false, "resourceWarning": false,
            "isCityState": false, "era": 1.0, "isCapital": false,
        },
    })
}

fn owner(id: u32) -> Value {
    json!({
        "ownerId": id, "color": 255, "civIconId": "grecy", "bronzeCiv": "grecja", "era": 1.0,
        "isCityState": false, "isBarbarian": false, "ringHex": null, "displayName": null,
        "mapOutlineKind": if id == 0 { "player" } else { "war" }, "capitalCityId": null,
        "relationToViewer": if id == 0 { "self" } else { "wojna" },
    })
}

/// A DTO from its JSON.
macro_rules! from {
    ($v:expr) => {
        serde_json::from_value(Value::from($v)).expect("dto")
    };
}

fn map() -> vm::MapViewDto {
    let hexes = (0..H).flat_map(|r| (0..W).map(move |q| (q, r)));
    vm::MapViewDto {
        width: W.unsigned_abs(),
        height: H.unsigned_abs(),
        seed: 7.0,
        hexes: hexes
            .map(|(q, r)| vm::HexStaticDto {
                coord: vm::HexCoord::new(q, r),
                teren_bazowy: vm::Terrain::Laka,
                rzeka_krawedzie: Vec::new(),
            })
            .collect(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    }
}

fn each(f: impl Fn(usize, usize) -> Value) -> Value {
    (0..3)
        .flat_map(|k| [(k, 0), (k, 1)])
        .map(|(k, o)| f(k, o))
        .collect()
}

/// Three vertical bands of the map, one per fog state, with every object in
/// each; `units` = what the engine sends.
fn layers(map: &vm::MapViewDto, fog_active: bool) -> vm::RenderLayersDto {
    let state: Vec<vm::FogState> = map
        .hexes
        .iter()
        .map(|h| STATES[usize::try_from(((h.coord.q - 1) / 6).clamp(0, 2)).unwrap()])
        .collect();
    let mut hex_state =
        vec![civ_renderer::session_map::default_hex_state(); usize::try_from(W * H).unwrap()];
    for k in 0..3 {
        for r in [JUNGLE, FOREST] {
            hex_state[index(column(k), r)].nakladka = vm::Nakladka::Las;
        }
    }
    let fog = vm::FogViewDto { state };
    let sets = FogSets::from_dto(map, &fog, fog_active).expect("fog");
    let mut all: Vec<vm::UnitViewDto> = from!(each(|k, o| unit(k, o, false)));
    let garrisons: Vec<vm::UnitViewDto> = from!(each(|k, o| unit(k, o, true)));
    all.extend(garrisons);
    let units = units_visible_on_map(&all, &sets, 0);
    vm::RenderLayersDto {
        contract_version: vm::CONTRACT_VERSION,
        viewer: vm::ViewerDto {
            owner_id: from!(0),
            fog_active,
        },
        turn: 1,
        hex_state,
        fog,
        owners: vec![from!(owner(0)), from!(owner(1))],
        cities: from!(each(|k, o| city(k, o, fog_active))),
        stacks: vm::StackViewDto {
            visible_ids: units.iter().map(|u| u.id).collect(),
            badge_by_rep_id: Vec::new(),
            starving_rep_ids: Vec::new(),
            gold_deficit_rep_ids: Vec::new(),
            vitals_by_rep_id: Vec::new(),
        },
        units,
        sieges: Vec::new(),
        wonders: from!(each(
            |k, o| json!({ "wonderId": "kolos", "hex": hex(column(k), WONDER[o]), "ownerId": o, "ruin": false }),
        )),
        territory: vm::TerritoryViewDto {
            by_owner: Vec::new(),
        },
        overlays: from!(json!({
            "cultureRange": null, "religionRange": null, "tradeRoutes": [], "okolica": null,
            "workerFields": [], "reachable": [],
            "buildHighlight": { "kind": "improvement", "hexes": [] },
            "selection": null, "pathRoute": null,
        })),
        battle: None,
        reveal: None,
    }
}

fn scene(fog_active: bool) -> (MapScene, vm::RenderLayersDto) {
    let dto = map();
    let l = layers(&dto, fog_active);
    let map = MapStatic::from_dto(&dto).expect("map");
    let frame = FrameInputs::from_dto(&map, &l, &MapUiState::WEB_INITIAL, false).expect("frame");
    let mut scene = MapScene::new(&map, &frame, MapDetailQuality::High);
    scene.apply(&frame).expect("apply");
    (scene, l)
}

/// Brightness of the clump on `(q, r)`, `None` = not drawn, and its kind.
fn clump(s: &MapScene, q: i32, r: i32) -> (ForestKind, Option<f64>) {
    let forests = s.decor().forests();
    let (fog, _) = s.last_fog().expect("fog");
    let mut found = forests.layers().flat_map(|l| {
        let states = forests.apply_las_fog(l, Some(fog)).into_iter();
        states
            .zip(&l.hexes)
            .filter(|(_, h)| **h == HexCoord::new(q, r))
            .map(|(st, _)| (l.kind, st.brightness))
            .collect::<Vec<_>>()
    });
    found.next().expect("a clump on the hex")
}

fn city_parts(s: &MapScene, l: &vm::RenderLayersDto, k: usize, owner: usize) -> [bool; 3] {
    let id = (k * 2 + owner + 1).to_string();
    let (mut model, mut outline) = (false, false);
    for o in s.cities().scene() {
        match o {
            SceneObject::City(c) if c.city_id == id => model = c.visible(),
            SceneObject::Outline(c) if c.city_id == id => outline = c.visible(),
            _ => {}
        }
    }
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&l.cities, s.cities(), &MapUiState::WEB_INITIAL)
        .expect("chips");
    // A badge is a child of the model: hidden with it.
    let badge = (chips.chips().iter()).any(|c| c.city_id == id && c.sprite.visible) && model;
    [model, outline, badge]
}

#[test]
fn every_object_in_every_fog_state() {
    let (s, l) = scene(true);
    for (k, state) in STATES.into_iter().enumerate() {
        let q = column(k);
        assert_eq!(l.fog.state[index(q, 5)], state, "band {k}");
        let seen = state == Visible;
        // Forest and jungle: 1, FOG_EXPLORED_BRIGHTNESS, zero matrix.
        let brightness = match state {
            Visible => Some(1.0),
            Explored => Some(0.175),
            Unexplored => None,
        };
        assert_eq!(clump(&s, q, JUNGLE), (ForestKind::Djungla, brightness));
        assert_eq!(clump(&s, q, FOREST), (ForestKind::Las, brightness));
        // The own city always, a foreign one only in sight, never dimmed.
        assert_eq!(city_parts(&s, &l, k, 0), [true; 3], "own city {state:?}");
        assert_eq!(
            city_parts(&s, &l, k, 1),
            [seen; 3],
            "foreign city {state:?}"
        );
        for row in WONDER {
            // No exception for the owner.
            let w = s.wonders().wonders().iter();
            let mut w = w.filter(|w| w.key == format!("kolos@{q},{row}"));
            assert_eq!(
                w.next().expect("wonder").visible(),
                seen,
                "wonder {state:?}"
            );
        }
        let token = |id: usize| s.units().token(&id.to_string()).map(|t| t.visible());
        let id = 100 + k * 10;
        let foreign = seen.then_some(true);
        assert_eq!(token(id), Some(true), "own unit {state:?}");
        assert_eq!(token(id + 1), Some(true), "own garrison {state:?}");
        assert_eq!(token(id + 2), foreign, "foreign unit {state:?}");
        assert_eq!(token(id + 3), None, "foreign garrison {state:?}");
    }
}

#[test]
fn without_fog_everything_is_drawn_bright() {
    let (s, l) = scene(false);
    for k in 0..3 {
        let q = column(k);
        for r in [JUNGLE, FOREST] {
            assert_eq!(clump(&s, q, r).1, Some(1.0));
        }
        for o in 0..2 {
            assert_eq!(city_parts(&s, &l, k, o), [true; 3]);
            assert!(s
                .units()
                .token(&(100 + k * 10 + o * 2).to_string())
                .is_some());
        }
    }
    assert!(s.wonders().wonders().iter().all(|w| w.visible()));
}

/// Whether a batch of `prefix` with a shadow caster stands on `(q, r)`; a
/// hidden clump keeps its instance with the zero matrix.
#[cfg(feature = "gpu")]
fn casts_on(batches: &[civ_renderer::gpu::MeshBatch], prefix: &str, q: i32, r: i32) -> bool {
    use civ_renderer::gpu::casts_shadow;
    use civ_renderer::pick::hex::{axial_to_world, HEX_R};
    let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
    batches
        .iter()
        .filter(|b| b.label.starts_with(prefix) && casts_shadow(b))
        .flat_map(|b| &b.matrices)
        .any(|m| {
            // Parts of a model lie around the centre of its hex.
            m[5] != 0.0 && (f64::from(m[12]) - x).hypot(f64::from(m[14]) - z) < HEX_R
        })
}

#[cfg(feature = "gpu")]
#[test]
fn shadow_casters_in_every_fog_state() {
    use civ_renderer::gpu::{city_batches, forest_batches, unit_batches, wonder_batches};
    let (s, _) = scene(true);
    let (fog, _) = s.last_fog().expect("fog");
    let forests = forest_batches(s.decor().forests(), Some(fog));
    let wonders = wonder_batches(s.wonders());
    let cities = city_batches(s.cities());
    let units = unit_batches(s.units());
    for (k, state) in STATES.into_iter().enumerate() {
        let q = column(k);
        let seen = state == Visible;
        // `applyLasFog` (`scene.ts:3315-3329`): the clump of an explored hex
        // keeps its matrix, so it casts as a visible one.
        let known = state != Unexplored;
        assert_eq!(casts_on(&forests, "las:", q, FOREST), known, "{state:?}");
        assert_eq!(casts_on(&forests, "djungla:", q, JUNGLE), known);
        for row in WONDER {
            assert_eq!(casts_on(&wonders, "wonder:", q, row), seen, "{state:?}");
        }
        assert!(casts_on(&cities, "city:", q, CITY[0]), "own city {state:?}");
        assert_eq!(casts_on(&cities, "city:", q, CITY[1]), seen, "{state:?}");
        // The web units never set `castShadow`.
        for row in UNIT {
            assert!(!casts_on(&units, "unit:", q, row), "unit {state:?}");
        }
    }
}
