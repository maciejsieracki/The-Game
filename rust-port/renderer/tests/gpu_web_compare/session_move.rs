//! Scenes of R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225: the frame of the game
//! after a march of a whole stack, with cities, wonders, forests and the fog of
//! war.
//!
//! - `fog_sight`: forest, jungle, wonder, foreign city and foreign unit on a
//!   visible, an explored and an unknown hex; own city and own unit;
//! - `stack_moved`: three units on one hex led by a scout, with a general, from
//!   a forest into a forest;
//! - `unit_embarked`: two units walk into the shallow water;
//! - `city_entered`: two units enter an own city; a foreign unit stands in a
//!   foreign city next to it.
//!
//! Nothing drawn is written down here: both sides get the state before the
//! order and compute the rest with their own rules (sight, stack
//! representatives, vitals, path, embarking), the port in
//! `tools/web_compare/engine_inputs` (`session_move`), the web in
//! `tools/web_compare/session_move.ts`; `expect` of `scene.json` lets the page
//! fail on any difference. The Rust frame goes through [`FrameInputs`] and
//! [`MapScene`] as in the window (`SessionScene::object_batches`).
//!
//! Negative tests: `WEB_COMPARE_DROP_LABEL=<label>` (a ROI label up to the `:`
//! of the fog state) leaves that object out; `WEB_COMPARE_MOVE=<mode>`
//! ([`MODES`]) breaks one rule of the frame.

use super::*;
use civ_renderer::gpu::label_sprites::STACK_LABEL;
use civ_renderer::gpu::{
    map_scene_background, map_scene_terrain_batches, wonder_batches, GENERAL_LABEL as GENERAL,
};
use civ_renderer::map_units::consts::CITY_UNIT_OFFSET;
use civ_renderer::map_units::move_anim::{frame_dt, MoveAnimation};
use serde_json::{json, Value};

type Hex = (i32, i32);

/// The window of a scene (`frame` of `scene.json`): [`FRAME_W`] x [`FRAME_H`]
/// times [`Scene::scale`], so the bars of a plate are a few pixels high.
const fn css(scale: u32) -> (u32, u32) {
    (FRAME_W * scale, FRAME_H * scale)
}

/// A ROI of [`css`] from a box of the [`FRAME_W`] x [`FRAME_H`] frame.
fn roi(scale: u32, label: &str, b: [f64; 4]) -> Value {
    let b = b.map(|v| v * f64::from(scale));
    let css = css(scale);
    let clamp = |v: f64, max: u32| v.clamp(0.0, f64::from(max));
    let (x0, y0) = (
        clamp((b[0] - ROI_PAD).floor(), css.0),
        clamp((b[1] - ROI_PAD).floor(), css.1),
    );
    let (x1, y1) = (
        clamp((b[2] + ROI_PAD).ceil(), css.0),
        clamp((b[3] + ROI_PAD).ceil(), css.1),
    );
    assert!(
        x1 - x0 >= ROI_MIN && y1 - y0 >= ROI_MIN,
        "{label} in the frame"
    );
    json!({ "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0 })
}

/// `WEB_COMPARE_MOVE`:
/// - `undimmed`: forests of explored hexes as bright as visible ones;
/// - `fogless`: cities, wonders, units and forests the fog hides are drawn;
/// - `no-boat`: the embarked units without the state `embarked`;
/// - `behind`: the tokens on city hexes behind the city, not in front of it;
/// - `flat-order`: `renderOrder` of the token groups ignored;
/// - `mover`: the ordered unit drawn instead of the stack representative;
/// - `forest-kept`: the forest under the units not hidden;
/// - `no-cast`: forests, cities and wonders cast no shadow (high only).
const MODES: [&str; 8] = [
    "undimmed",
    "fogless",
    "no-boat",
    "behind",
    "flat-order",
    "mover",
    "forest-kept",
    "no-cast",
];

struct Unit {
    id: u64,
    owner: u64,
    at: Hex,
    type_id: &'static str,
    category: &'static str,
    ruch: f64,
    hp: f64,
    general: bool,
}

const fn unit(id: u64, owner: u64, at: Hex, ruch: f64) -> Unit {
    Unit {
        id,
        owner,
        at,
        type_id: "Wojownik",
        category: "maczuga",
        ruch,
        hp: 45.0,
        general: false,
    }
}

const fn of_type(u: Unit, type_id: &'static str, category: &'static str, hp: f64) -> Unit {
    Unit {
        type_id,
        category,
        hp,
        ..u
    }
}

/// City: id, owner, name, population, hex.
type CitySpec = (u64, u64, &'static str, f64, Hex);

struct Scene {
    name: &'static str,
    fog: bool,
    units: &'static [Unit],
    cities: &'static [CitySpec],
    /// Wonder id, owner, hex.
    wonders: &'static [(&'static str, u64, Hex)],
    forests: &'static [Hex],
    /// First column of the shallow water.
    water_from: i32,
    dest: Hex,
    focus: &'static [Hex],
    zoom: f64,
    scale: u32,
}

/// Owners: `(id, ikonaId, bronze civ, relation)`; 0 is the viewer.
const OWNERS: [(u64, &str, &str, &str); 2] = [
    (0, "grecy", "grecja", "self"),
    (1, "rzymianie", "rzym", "wojna"),
];

/// The first unit of a scene gets the order.
const SCENES: [Scene; 4] = [
    // Rows 4 and 11 of the 16 are the jungle rows (`climateZoneAt`). Explored
    // hexes seen before the order (5,8, 6,5, 6,7, 7,4) keep their dimmed ground;
    // 7,8 and 8,4 are known from the march only, and there the web draws none
    // (`setFog` repaints what enters or leaves `visible`, `scene.ts:3561-3572`).
    Scene {
        name: "fog_sight",
        fog: true,
        units: &[
            unit(601, 0, (5, 6), 8.0),
            unit(602, 1, (12, 7), 2.0),
            unit(603, 1, (7, 8), 2.0),
            unit(604, 1, (8, 9), 2.0),
        ],
        cities: &[
            (1, 0, "Ateny", 4.0, (16, 6)),
            (2, 1, "Rzym", 4.0, (13, 9)),
            (3, 1, "Ostia", 4.0, (6, 7)),
            (4, 1, "Kapua", 4.0, (6, 10)),
        ],
        wonders: &[
            ("piramidy", 1, (13, 5)),
            ("kolos", 0, (5, 8)),
            ("koloseum", 1, (8, 11)),
        ],
        forests: &[(14, 7), (6, 5), (4, 9), (15, 4), (7, 4), (8, 4), (5, 11)],
        water_from: i32::MAX,
        dest: (11, 6),
        focus: &[(6, 4), (16, 5), (4, 11), (12, 11)],
        zoom: 1.15,
        scale: 3,
    },
    Scene {
        name: "stack_moved",
        fog: false,
        units: &[
            of_type(unit(611, 0, (9, 7), 6.0), "Zwiadowca", "zwiadowca", 20.0),
            unit(612, 0, (9, 7), 5.0),
            Unit {
                general: true,
                ..of_type(unit(613, 0, (9, 7), 5.0), "Łucznik", "lucznik", 15.0) // i18n-allow: unit type id of units.json
            },
            unit(614, 1, (11, 5), 2.0),
            of_type(unit(615, 1, (11, 5), 2.0), "Łucznik", "lucznik", 20.0), // i18n-allow: unit type id of units.json
        ],
        cities: &[],
        wonders: &[],
        forests: &[(9, 7), (12, 7), (10, 9)],
        water_from: i32::MAX,
        dest: (12, 7),
        focus: &[(9, 7), (12, 7)],
        zoom: 0.6,
        scale: 2,
    },
    Scene {
        name: "unit_embarked",
        fog: false,
        units: &[
            unit(621, 0, (10, 7), 6.0),
            of_type(unit(622, 0, (10, 7), 6.0), "Łucznik", "lucznik", 20.0), // i18n-allow: unit type id of units.json
        ],
        cities: &[],
        wonders: &[],
        forests: &[],
        water_from: 12,
        dest: (13, 7),
        focus: &[(11, 7), (13, 7)],
        zoom: 0.5,
        scale: 2,
    },
    Scene {
        name: "city_entered",
        fog: false,
        units: &[
            of_type(unit(631, 0, (9, 7), 6.0), "Łucznik", "lucznik", 20.0), // i18n-allow: unit type id of units.json
            unit(632, 0, (9, 7), 6.0),
            unit(633, 1, (14, 6), 2.0),
        ],
        cities: &[(1, 0, "Ateny", 4.0, (11, 7)), (2, 1, "Rzym", 6.0, (14, 6))],
        wonders: &[],
        forests: &[],
        water_from: i32::MAX,
        dest: (11, 7),
        focus: &[(11, 7), (13, 7)],
        zoom: 0.55,
        scale: 2,
    },
];

pub fn draws(name: &str) -> bool {
    SCENES.iter().any(|s| s.name == name)
}

/// The fixture map without rivers and terraces, meadow and plains inside the
/// coast ring, shallow water from [`Scene::water_from`].
fn map_of(s: &Scene) -> fixture::FullMap {
    let mut full = fixture::full_map(MAP_W, MAP_H);
    let w = i32::try_from(MAP_W).unwrap();
    full.view.rivers.clear();
    full.view.river_render_paths.clear();
    for (i, h) in full.view.hexes.iter_mut().enumerate() {
        let (q, r) = (h.coord.q, h.coord.r);
        h.rzeka_krawedzie.clear();
        let d = &mut full.hex_state[i];
        d.terraces = false;
        if (2..w - 2).contains(&q) && (2..14).contains(&r) {
            h.teren_bazowy = if q >= s.water_from {
                vm::Terrain::PlytkieMorze
            } else if (q + r) % 3 == 0 {
                vm::Terrain::Rownina
            } else {
                vm::Terrain::Laka
            };
            full.terrain[i] = h.teren_bazowy;
        }
        if s.forests.contains(&(q, r)) {
            d.nakladka = vm::Nakladka::Las;
        }
        full.fog[i] = vm::FogState::Visible;
    }
    full
}

fn key((q, r): Hex) -> String {
    format!("{q},{r}")
}

/// One of the two frames of the engine (`before` / `after`) as the frame DTO.
fn layers(s: &Scene, full: &fixture::FullMap, engine: &Value, name: &str) -> vm::RenderLayersDto {
    let e = &engine[name];
    let from = |v: Value, what: &str| -> Value {
        assert!(!v.is_null(), "{what}");
        v
    };
    let has = |set: &str, h: &str| e[set].as_array().expect(set).iter().any(|k| k == h);
    let state = |h: &vm::HexStaticDto| {
        let k = key((h.coord.q, h.coord.r));
        if !s.fog || has("visible", &k) {
            vm::FogState::Visible
        } else if has("explored", &k) {
            vm::FogState::Explored
        } else {
            vm::FogState::Unexplored
        }
    };
    let fog: Vec<vm::FogState> = full.view.hexes.iter().map(state).collect();
    let color = |id: u64| engine["colors"][usize::try_from(id).unwrap()].as_u64();
    let owners = OWNERS
        .iter()
        .map(|&(id, civ, bronze, relation)| {
            let c = color(id).expect("civ colour");
            serde_json::from_value(json!({
                "ownerId": id, "color": c, "civIconId": civ, "bronzeCiv": bronze, "era": 1.0,
                "isCityState": false, "isBarbarian": false, "ringHex": format!("#{c:06x}"),
                "displayName": null, "mapOutlineKind": if id == 0 { "player" } else { "war" },
                "capitalCityId": null, "relationToViewer": relation,
            }))
            .expect("owner dto")
        })
        .collect();
    let cities = s
        .cities
        .iter()
        .map(|&(id, owner, name, pop, (q, r))| {
            let mut c = city_dto(id, owner, name, pop, q, r);
            OWNERS[usize::try_from(owner).unwrap()]
                .1
                .clone_into(&mut c.badge.civ_icon_id);
            c.badge.owner_color = u32::try_from(color(owner).expect("civ colour")).unwrap();
            // `cityFogVisible` (`main.ts:13082-13086`).
            c.fog_visible = !s.fog || owner == 0 || has("visible", &key((q, r)));
            c
        })
        .collect();
    let wonders = s
        .wonders
        .iter()
        .map(|&(id, owner, (q, r))| {
            serde_json::from_value(json!({
                "wonderId": id, "hex": { "q": q, "r": r }, "ownerId": owner, "ruin": false
            }))
            .expect("wonder dto")
        })
        .collect();
    let units: Vec<vm::UnitViewDto> =
        serde_json::from_value(from(e["units"].clone(), "units")).expect("units dto");
    let mover = units
        .iter()
        .find(|u| u.id.get() == s.units[0].id)
        .expect("the mover is drawn");
    let after = name == "after";
    let selection = vm::SelectionDto {
        hex: mover.hex,
        owner_id: mover.owner_id,
    };
    let reachable = hex_list(&engine["reachable"]).into_iter();
    let reachable = reachable.map(|h| vm::HexCoord::new(h.q, h.r));
    vm::RenderLayersDto {
        contract_version: vm::CONTRACT_VERSION,
        viewer: vm::ViewerDto {
            owner_id: mover.owner_id,
            fog_active: s.fog,
        },
        turn: 1,
        hex_state: full.hex_state.clone(),
        fog: vm::FogViewDto { state: fog },
        owners,
        cities,
        stacks: serde_json::from_value(from(e["stacks"].clone(), "stacks")).expect("stacks dto"),
        units,
        sieges: Vec::new(),
        wonders,
        territory: vm::TerritoryViewDto {
            by_owner: Vec::new(),
        },
        overlays: vm::OverlaysViewDto {
            culture_range: None,
            religion_range: None,
            trade_routes: Vec::new(),
            okolica: None,
            worker_fields: Vec::new(),
            reachable: if after {
                reachable.collect()
            } else {
                Vec::new()
            },
            build_highlight: vm::BuildHighlightDto {
                kind: vm::BuildHighlightKind::Improvement,
                hexes: Vec::new(),
            },
            selection: Some(selection),
            path_route: None,
        },
        battle: None,
        reveal: None,
    }
}

/// The scene after the order: frame before it, glide of the stack, frame after.
fn play(
    full: &fixture::FullMap,
    engine: &Value,
    before: &vm::RenderLayersDto,
    after: &vm::RenderLayersDto,
) -> MapScene {
    let map = MapStatic::from_dto(&full.view).expect("map");
    let inputs = |l: &vm::RenderLayersDto| {
        FrameInputs::from_dto(&map, l, &MapUiState::WEB_INITIAL, false).expect("frame inputs")
    };
    let first = inputs(before);
    let mut scene = MapScene::new(&map, &first, MapDetailQuality::High);
    scene.apply(&first).expect("frame before the order");
    let ids: Vec<String> = engine["stackIds"]
        .as_array()
        .expect("stackIds")
        .iter()
        .map(|v| v.as_str().expect("id").to_owned())
        .collect();
    let start = before.overlays.selection.as_ref().expect("selection").hex;
    let start = HexCoord::new(start.q, start.r);
    let path = hex_list(&engine["movePath"]);
    let units = scene.units_mut();
    let mover = ids[0].clone();
    let mut anim = MoveAnimation::from_path(units, mover, ids, start, &path);
    let mut frames = 1;
    while !anim.advance_and_apply(units, frame_dt(0.0, 1.0 / 60.0)) {
        frames += 1;
        assert!(frames < 10_000, "the glide ends");
    }
    scene.apply(&inputs(after)).expect("frame after the glide");
    scene
}

/// The draw list of the window for `scene` (`SessionScene::object_batches`,
/// `world_batches`, `label_batches`) plus the parts it does not draw yet:
/// medallions, stack badges and the bands of the generals.
fn batches_of(
    scene: &MapScene,
    l: &vm::RenderLayersDto,
    cam: &WebInitialCamera,
    mode: &str,
) -> Vec<MeshBatch> {
    let units = scene.units();
    let (fog, _) = scene.last_fog().expect("fog");
    let mut out = map_scene_terrain_batches(scene);
    let mut forests = scene.decor().forests().clone();
    if mode == "forest-kept" {
        forests.sync_forest_for_units([]);
    }
    let mut forest_fog = fog.clone();
    if mode == "undimmed" {
        forest_fog.visible.clone_from(&fog.explored);
    }
    out.extend(forest_batches(&forests, Some(&forest_fog)));
    out.extend(desert_batches(scene.decor().desert(), Some(fog)));
    out.extend(wonder_batches(scene.wonders()));
    out.extend(unit_batches(units));
    out.extend(unit_overlay_batches(units));
    out.extend(unit_plate_batches(units));
    let mut textures = TokenSignTextures::default();
    out.extend(unit_sign_batches(
        units,
        &BundledTokenAssets,
        &mut textures,
        None,
    ));
    out.extend(general_ring_batches(units));
    out.extend(city_batches(scene.cities()));
    out.extend(city_outline_batches(scene.cities()));
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&l.cities, scene.cities(), &MapUiState::WEB_INITIAL)
        .expect("badges");
    let mut sprites = city_badge_sprites(
        &chips,
        scene.cities(),
        Some(&BundledBadgeAssets),
        Some(1.0),
        &mut std::collections::HashMap::new(),
    )
    .expect("paint");
    sprites
        .extend(unit_label_sprites(units, &mut UnitLabelTextures::default()).expect("stack badge"));
    out.extend(
        sprites
            .iter()
            .map(|s| s.batch_for_camera_world(&cam.world())),
    );
    out.extend(sky_decor_batches(MAP_W, MAP_H, false));
    out
}

/// An object of a scene: what its ROI covers and what a negative test removes.
struct Object {
    label: String,
    /// Label prefixes of its batches; empty: the forest clump on `hex`.
    prefixes: Vec<String>,
    hex: Hex,
    /// `None`: always drawn, else the fog state of the hex.
    state: Option<vm::FogState>,
    drawn: bool,
}

fn owns(o: &Object, b: &MeshBatch) -> bool {
    o.prefixes.iter().any(|p| b.label.starts_with(p.as_str()))
}

/// Index of the clump on `hex` in a forest batch.
fn clump(b: &MeshBatch, (q, r): Hex) -> Option<usize> {
    if !(b.label.starts_with("las:") || b.label.starts_with("djungla:")) {
        return None;
    }
    let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
    // A hidden clump has the zero matrix: no height scale.
    b.matrices.iter().position(|m| {
        m[5] != 0.0 && (f64::from(m[12]) - x).abs() < 1e-3 && (f64::from(m[14]) - z).abs() < 1e-3
    })
}

/// The batches of `o` in `all`.
fn part(o: &Object, all: &[MeshBatch]) -> Vec<MeshBatch> {
    if !o.prefixes.is_empty() {
        return all.iter().filter(|b| owns(o, b)).cloned().collect();
    }
    all.iter()
        .filter_map(|b| {
            let k = clump(b, o.hex)?;
            Some(MeshBatch {
                matrices: vec![b.matrices[k]],
                colors: vec![b.colors[k.min(b.colors.len() - 1)]],
                sort_point: None,
                ..b.clone()
            })
        })
        .collect()
}

fn remove(o: &Object, all: &mut Vec<MeshBatch>) {
    if o.prefixes.is_empty() {
        for b in all.iter_mut() {
            if let Some(k) = clump(b, o.hex) {
                b.matrices[k] = [0.0; 16];
            }
        }
    } else {
        all.retain(|b| !owns(o, b));
    }
}

fn objects(s: &Scene, after: &vm::RenderLayersDto, revealed: &vm::RenderLayersDto) -> Vec<Object> {
    let state = |(q, r): Hex| {
        let i = usize::try_from(r * i32::try_from(MAP_W).unwrap() + q).unwrap();
        s.fog.then(|| after.fog.state[i])
    };
    let visible = |h: Hex| matches!(state(h), None | Some(vm::FogState::Visible));
    let mut out = Vec::new();
    let mut add = |label: &str, prefixes: Vec<String>, hex: Hex, drawn: bool| {
        out.push(Object {
            label: format!("{label}@{}", key(hex)),
            prefixes,
            hex,
            state: state(hex),
            drawn,
        });
    };
    let shown = |l: &vm::RenderLayersDto, id: vm::UnitId| l.stacks.visible_ids.contains(&id);
    for &h in s.forests {
        let taken = |l: &vm::RenderLayersDto| {
            (l.units.iter()).any(|u| shown(l, u.id) && (u.hex.q, u.hex.r) == h)
        };
        // `syncForestForUnits`: no clump under a displayed unit.
        let dark = state(h) == Some(vm::FogState::Unexplored);
        add("forest", Vec::new(), h, !dark && !taken(after));
    }
    for &(id, _, h) in s.wonders {
        add("wonder", vec![format!("wonder:{id}@")], h, visible(h));
    }
    for &(id, owner, _, _, h) in s.cities {
        let drawn = owner == 0 || visible(h);
        add("city", vec![format!("city:{id}#")], h, drawn);
        add("outline", vec![format!("outline:{id}#")], h, drawn);
        add("badge", vec![format!("badge:{id}")], h, drawn);
    }
    for u in revealed.units.iter().filter(|u| shown(revealed, u.id)) {
        let (id, h) = (u.id, (u.hex.q, u.hex.r));
        let drawn = shown(after, id);
        add("unit", vec![format!("unit:{id}#")], h, drawn);
        add("plate", vec![format!("plate:{id}/")], h, drawn);
        add("emblem", vec![format!("owner:{id}")], h, drawn);
        let stacks = &revealed.stacks;
        if stacks.badge_by_rep_id.iter().any(|(rep, _)| *rep == id) {
            add("stack", vec![format!("{STACK_LABEL}{id}")], h, drawn);
        }
        let general = |v: &(vm::UnitId, vm::StackVitalsDto)| v.0 == id && v.1.has_commander;
        if stacks.vitals_by_rep_id.iter().any(general) {
            add("general", vec![format!("{GENERAL}{id}#")], h, drawn);
        }
    }
    out
}

/// The part of `o` its ROI covers: the figure without the flat ring, the plate
/// without its power box, whose digits are of another font in the web here
/// (README, "Fonts").
fn roi_part(o: &Object, all: &[MeshBatch]) -> Vec<MeshBatch> {
    let part = part(o, all);
    if o.label.starts_with("unit@") {
        return figure_batches(&part);
    }
    if o.label.starts_with("plate@") {
        let node = |b: &MeshBatch| b.label.rsplit('/').next().and_then(|n| n.parse().ok());
        return (part.into_iter())
            .filter(|b| node(b).is_some_and(|n: usize| n < POWER_NODE))
            .collect();
    }
    part
}

/// The point of `batches` with the least screen x (`axis` 0) or y (1).
fn extreme(batches: &[MeshBatch], axis: usize, cam: &WebInitialCamera) -> Option<[f64; 2]> {
    let points = batches.iter().flat_map(|b| {
        b.positions
            .as_chunks::<3>()
            .0
            .iter()
            .filter_map(|v| screen_box(std::iter::once(v.as_slice()), &b.matrices[0], cam))
    });
    let [x, y, ..] = points.min_by(|a, b| a[axis].total_cmp(&b[axis]))?;
    Some([x, y])
}

/// [`CORNER`] around the leftmost point of `batches` on the screen.
fn left_corner(batches: &[MeshBatch], cam: &WebInitialCamera) -> Option<[f64; 4]> {
    let [x, y] = extreme(batches, 0, cam)?;
    Some([x - CORNER, y - CORNER, x + CORNER, y + CORNER])
}

/// Half side of [`left_corner`] (px of the [`FRAME_W`] frame, `ROI_PAD` is added).
const CORNER: f64 = 5.0;

const fn state_name(s: vm::FogState) -> &'static str {
    match s {
        vm::FogState::Visible => "visible",
        vm::FogState::Explored => "explored",
        vm::FogState::Unexplored => "unknown",
    }
}

fn rois(
    scale: u32,
    objects: &[Object],
    revealed: &[MeshBatch],
    cam: &WebInitialCamera,
) -> Vec<Value> {
    let mut out = Vec::new();
    for o in objects {
        // A band around seven hexes: a box around all of it hides a missing
        // band, one around its left corner does not.
        let line = o.label.starts_with("general@");
        let corner = line.then(|| left_corner(&part(o, revealed), cam));
        // Hidden by a unit in both draws: the hex itself.
        let b = (corner.flatten())
            .or_else(|| batches_box(&roi_part(o, revealed), cam))
            .unwrap_or_else(|| hex_box(o.hex, cam));
        let state = o
            .state
            .map_or_else(String::new, |s| format!(":{}", state_name(s)));
        let label = format!("{}{state}{}", o.label, if o.drawn { "" } else { ":hidden" });
        out.push(roi(scale, &label, b));
        if o.label.starts_with("unit@") {
            // The flat rings: the hex under the token, wider than the figure.
            let ring = batches_box(&part(o, revealed), cam).expect("token");
            out.push(roi(scale, &label.replacen("unit", "ring", 1), ring));
        }
    }
    out
}

/// Shadow ROIs (high) of the forests, cities and wonders of `objects` on hexes
/// with ground: `shadow:<object>@q,r`, `:hidden` where the fog hides the object.
/// `ground` = the hexes ever in `visible`; elsewhere nothing receives a shadow
/// and a ROI could never fail (`tests/fog_object_states.rs` has those states).
fn object_shadow_rois(
    s: &Scene,
    full: &fixture::FullMap,
    objects: &[Object],
    all: &[MeshBatch],
    ground: &dyn Fn(Hex) -> bool,
    cam: &WebInitialCamera,
) -> Vec<Value> {
    // What stands on the ground: without the terrain and the flat overlays.
    let standing: Vec<MeshBatch> = all
        .iter()
        .filter(|b| {
            [
                "city:", "wonder:", "unit:", "plate:", "owner:", "badge:", "las:", "djungla:",
            ]
            .iter()
            .any(|p| b.label.starts_with(p))
        })
        .filter(|b| !b.label.starts_with("unit:") || b.material.shading != Shading::Unlit)
        .cloned()
        .collect();
    let mut out = Vec::new();
    for o in objects.iter().filter(|o| ground(o.hex)) {
        let kind = o.label.split('@').next().expect("kind");
        if !["forest", "city", "wonder"].contains(&kind) {
            continue;
        }
        let model = part(o, all);
        if model.is_empty() {
            // No clump under a unit: `forest-kept` has that negative.
            assert!(kind == "forest" && !o.drawn, "{}: model", o.label);
            continue;
        }
        assert!(model.iter().any(casts_shadow), "{} casts", o.label);
        let mut objs = standing.clone();
        objs.extend(model.into_iter().map(|b| MeshBatch {
            label: format!("{kind}:0#"),
            ..b
        }));
        let mut roi = shadow_rois(full, &objs, &["0".into()], &[o.hex], cam, kind).remove(0);
        roi["casts"] = o.drawn.into();
        if !o.drawn {
            roi["label"] = format!("shadow:{}:hidden", o.label).into();
        }
        for k in ["x", "y", "w", "h"] {
            roi[k] = (roi[k].as_u64().expect("shadow ROI") * u64::from(s.scale)).into();
        }
        out.push(roi);
    }
    out
}

/// `WEB_COMPARE_MOVE` applied to the finished draw list.
#[allow(clippy::cast_possible_truncation)]
fn spoil(mode: &str, scene: &MapScene, all: &mut [MeshBatch]) {
    if mode == "no-cast" {
        let model = |l: &str| {
            ["las:", "djungla:", "city:", "wonder:"]
                .iter()
                .any(|p| l.starts_with(p))
        };
        for b in all
            .iter_mut()
            .filter(|b| model(&b.label) && casts_shadow(b))
        {
            // The node tag of a `city:` label sets both flags.
            let tag = if receives_shadow(b) { "~-r" } else { "~--" };
            b.label = format!("city:no-cast{tag}");
        }
    }
    if mode == "flat-order" {
        for b in all.iter_mut() {
            b.group_order = 0;
        }
    }
    if mode == "behind" {
        let dz = -2.0 * CITY_UNIT_OFFSET;
        for t in scene.units().tokens().filter(|t| t.on_city) {
            let own = |l: &str| {
                l.starts_with(&format!("unit:{}#", t.id))
                    || l.starts_with(&format!("plate:{}/", t.id))
                    || l.starts_with(&format!("owner:{}", t.id))
                    || l == format!("{STACK_LABEL}{}", t.id)
            };
            for b in all.iter_mut().filter(|b| own(&b.label)) {
                for m in &mut b.matrices {
                    m[14] += dz as f32;
                }
                if let Some(p) = &mut b.sort_point {
                    p[2] += dz;
                }
            }
        }
    }
}

pub fn run(ctx: &GpuContext, name: &str) {
    let s = SCENES.iter().find(|s| s.name == name).expect("scene");
    let env = |k: &str| std::env::var(k).ok();
    let mode = env("WEB_COMPARE_MOVE").unwrap_or_default();
    assert!(
        mode.is_empty() || MODES.contains(&mode.as_str()),
        "WEB_COMPARE_MOVE: {MODES:?}"
    );
    assert!(
        env("WEB_COMPARE_DROP_OBJECT").is_none(),
        "{name}: WEB_COMPARE_DROP_LABEL instead"
    );
    let full = map_of(s);
    let map_json = game_map_json(&full);
    let order = json!({
        "me": 0,
        "fog": s.fog,
        // `EMBARK_TECH` known to the viewer.
        "seafaring": [0],
        "units": s.units.iter().map(|u| json!({
            "id": u.id.to_string(), "ownerId": u.owner, "typeId": u.type_id,
            "category": u.category, "q": u.at.0, "r": u.at.1, "ruch": u.ruch, "ruchLeft": u.ruch,
            "hp": u.hp, "isGeneral": u.general,
        })).collect::<Vec<_>>(),
        "cities": s.cities.iter().map(|&(id, owner, name, pop, (q, r))| json!({
            "id": id.to_string(), "ownerId": owner, "name": name, "population": pop, "q": q, "r": r,
        })).collect::<Vec<_>>(),
        "wonders": s.wonders.iter().map(|&(id, owner, (q, r))| json!({
            "wonderId": id, "ownerId": owner, "q": q, "r": r, "ruin": false,
        })).collect::<Vec<_>>(),
        "owners": OWNERS.iter().map(|&(id, civ, _, relation)| json!({
            "ownerId": id, "civ": civ, "relation": relation, "cityState": false,
        })).collect::<Vec<_>>(),
        "unitId": s.units[0].id.to_string(),
        "dest": { "q": s.dest.0, "r": s.dest.1 },
    });
    let request = |fog: bool| {
        let mut r = order.clone();
        r["kind"] = "move".into();
        r["fog"] = fog.into();
        r["map"] = serde_json::from_str(&map_json).expect("map");
        engine_inputs(&r)
    };
    let engine = request(s.fog);
    let (before, after) = (
        layers(s, &full, &engine, "before"),
        layers(s, &full, &engine, "after"),
    );
    // The same state with the fog off: what the fog hides, for the ROIs.
    let open = Scene {
        name: s.name,
        fog: false,
        ..*s
    };
    let open_engine = request(false);
    let revealed = layers(&open, &full, &open_engine, "after");

    let frame = css(s.scale);
    let (mut cam, mut cam_json) = object_camera(MAP_W, MAP_H, s.focus);
    cam.cam_dist *= s.zoom;
    cam_json["dist"] = json!(cam.cam_dist);

    let mut shown = after.clone();
    if mode == "no-boat" {
        assert!(shown.units.iter().any(|u| u.embarked), "an embarked unit");
        shown.units.iter_mut().for_each(|u| u.embarked = false);
    }
    if mode == "mover" {
        let id = vm::UnitId::try_new(s.units[0].id).unwrap();
        let mover = shown.units.iter().find(|u| u.id == id).expect("mover").hex;
        let rep = (shown.units.iter())
            .find(|u| u.hex == mover && shown.stacks.visible_ids.contains(&u.id))
            .expect("representative")
            .id;
        assert_ne!(rep, id, "the mover is not the representative");
        let st = &mut shown.stacks;
        (st.visible_ids.iter_mut().filter(|v| **v == rep)).for_each(|v| *v = id);
        (st.badge_by_rep_id.iter_mut().filter(|v| v.0 == rep)).for_each(|v| v.0 = id);
        (st.vitals_by_rep_id.iter_mut().filter(|v| v.0 == rep)).for_each(|v| v.0 = id);
    }
    let scene = play(&full, &engine, &before, &shown);
    let open_before = layers(&open, &full, &open_engine, "before");
    let open_scene = play(&full, &open_engine, &open_before, &revealed);
    let all = batches_of(&open_scene, &revealed, &cam, "");
    let objects = objects(s, &after, &revealed);
    let mut batches = batches_of(&scene, &shown, &cam, &mode);
    if mode.is_empty() {
        for o in &objects {
            assert_eq!(!part(o, &batches).is_empty(), o.drawn, "{} drawn", o.label);
        }
    }
    if mode == "fogless" {
        for o in objects.iter().filter(|o| !o.drawn) {
            batches.extend(part(o, &all));
        }
    }
    spoil(&mode, &scene, &mut batches);
    if let Some(label) = env("WEB_COMPARE_DROP_LABEL") {
        let hit: Vec<&Object> = objects.iter().filter(|o| o.label == label).collect();
        let labels: Vec<&str> = objects.iter().map(|o| o.label.as_str()).collect();
        assert_eq!(hit.len(), 1, "WEB_COMPARE_DROP_LABEL: {labels:?}");
        remove(hit[0], &mut batches);
    }

    let mut boxes = rois(s.scale, &objects, &all, &cam);
    for k in ["before", "after"] {
        let h = if k == "before" { s.units[0].at } else { s.dest };
        let label = if k == "before" { "left_hex" } else { "end_hex" };
        boxes.push(roi(
            s.scale,
            &format!("{label}@{}", key(h)),
            hex_box(h, &cam),
        ));
    }
    boxes.push(roi(
        s.scale,
        SELECTION_LABEL,
        label_box(&all, SELECTION_LABEL, &cam),
    ));
    // The back corner of the ring of a token on a city hex lies on the badge of
    // the city and the plate, both drawn before it (`groupOrder` 55).
    for t in (open_scene.units().tokens()).filter(|t| t.on_city && t.visible()) {
        let part = |prefix: String| -> Vec<MeshBatch> {
            (all.iter().filter(|b| b.label.starts_with(&prefix)))
                .cloned()
                .collect()
        };
        let own = part(format!("unit:{}#", t.id));
        let ring: Vec<MeshBatch> = (own.into_iter())
            .filter(|b| b.material.transparent)
            .collect();
        let [x, y] = extreme(&ring, 1, &cam).expect("ring");
        let city = (s.cities.iter())
            .find(|c| c.4 == (t.hex.q, t.hex.r))
            .expect("city under the token");
        let badge = batches_box(&part(format!("badge:{}", city.0)), &cam).expect("badge");
        // Left of the corner: the digits of the power box are on the right.
        // Without the padding of `roi`: nearly every SSIM window has the band in it.
        let pad = ROI_PAD / f64::from(s.scale);
        let b = [x - 26.0 + pad, y + pad, x - 2.0 - pad, badge[3] - pad];
        if badge[3] - y > ROI_MIN / f64::from(s.scale) {
            boxes.push(roi(s.scale, &format!("ring_on_badge@{}", key(city.4)), b));
        }
    }

    let tier = if env("WEB_COMPARE_QUALITY").as_deref() == Some("high") {
        QualityTier::High
    } else {
        QualityTier::Medium
    };
    let high = tier == QualityTier::High;
    if high {
        // The ground of a hex appears when it enters `visible`.
        let seen = |(q, r): Hex| {
            !s.fog
                || ["before", "after"].iter().any(|k| {
                    let v = engine[k]["visible"].as_array().expect("visible");
                    v.iter().any(|h| *h == key((q, r)))
                })
        };
        boxes.extend(object_shadow_rois(s, &full, &objects, &all, &seen, &cam));
    } else {
        assert_ne!(mode, "no-cast", "no shadows in medium");
    }

    let show = scene.show_ocean_backdrop();
    assert_eq!(show, !s.fog, "ocean backdrop");
    let effects = backdrop_scene_fog(&FrameEffects::web_roblox(tier, MAP_W, MAP_H), show);
    let mut ctx = ctx.clone();
    let samples = ctx.set_antialias(high);
    report(&format!(
        "WEB COMPARE quality={tier:?} msaa samples={samples}"
    ));
    let lights = SceneLights::web_roblox();
    let clear = map_scene_background(&scene);
    let draw = |effects: &FrameEffects, lights: &SceneLights| {
        render_batches_with(
            &ctx, frame.0, frame.1, &batches, &cam, lights, clear, effects,
        )
        .expect("render")
    };
    let img = draw(&effects, &lights);
    assert_eq!(
        img.data,
        draw(&effects, &lights).data,
        "deterministic frame"
    );
    let dir = out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    if high {
        let unshadowed = FrameEffects {
            shadow: None,
            ..effects
        };
        let mut no_sun = lights;
        no_sun.directional[0].color = [0.0; 3];
        for (file, l) in [("rust_lit.png", &lights), ("rust_dark.png", &no_sun)] {
            draw(&unshadowed, l).save_png(&dir.join(file)).expect("png");
        }
    }
    let unlisted: Vec<&str> = batches
        .iter()
        .filter(|b| casts_shadow(b) || receives_shadow(b))
        .filter(|b| web_shadow_flags(&b.label).is_none())
        .map(|b| b.label.as_str())
        .collect();
    assert!(unlisted.is_empty(), "no web shadow flags for {unlisted:?}");

    let mut json = json!({
        "sessionMove": order,
        "frame": [frame.0, frame.1],
        "roi": boxes,
        "camera": cam_json,
        "terrainTriangles": terrain_triangles(&full, MapDetailQuality::High),
        "drawOrder": draw_order_json(&batches, &cam, frame),
    });
    json["sessionMove"]["expect"] = engine.clone();
    // The negative tests change transparent objects on purpose: the ROIs decide.
    // The outline of a city is a line one pixel wide, which no ROI misses; there
    // the draw order check has to report the web object without a Rust one.
    let dropped = env("WEB_COMPARE_DROP_LABEL");
    if dropped.is_some_and(|l| !l.starts_with("outline@")) {
        json["webOnlyAllowed"] = "WEB_COMPARE_DROP_LABEL".into();
    } else if !mode.is_empty() && mode != "flat-order" {
        json["webOnlyAllowed"] = "WEB_COMPARE_MOVE".into();
    }
    std::fs::write(dir.join("map.json"), &map_json).expect("map.json");
    std::fs::write(dir.join("scene.json"), json.to_string()).expect("scene.json");
    report(&format!(
        "WEB COMPARE: scene {name:?} mode {mode:?} {} batches, path {}, stack {}, written {}",
        batches.len(),
        engine["movePath"],
        engine["stackIds"],
        dir.display()
    ));
}
