//! Scenes of R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230: walled and palisaded cities (all with ROI).
//!
//! The web picks the model by era, civilisation, level and `wallKind` (`render/cities.ts:232-250` at pin
//! `07d2fbd72`): stone age (era 1) has one wall model for `stone` and `palisada`, any civilisation;
//! from era 2 on `stone` is the Cyclopean wall (Greek set) or the agger (Rome), `palisada` the Biskupin
//! wall on both sets; era 3 draws the bronze models, a civilisation other than Rome the Greek set.
//!
//! - `walls_stone_age`: era 1, both wall kinds in the three size phases;
//! - `walls_greek`: era 2, Greek set (also for another civilisation), both wall kinds, three phases;
//! - `walls_rome`: the Roman set, both wall kinds, three phases, one city of era 3.
//!
//! The Rust frame goes through the DTO of the engine (`owners[]` with era, civilisation and colour,
//! `cities[]` with `level` and `wallKind`) and `view::CityInputs`; the web frame gets the same values
//! as `getEra` / `getCiv` / `ownerColorFn` / `getWallKind` (`main.ts:2939-3005`).
//!
//! The frames have no stat badges (`hideStatChips`, as with the city panel open, `main.ts:2977`): a
//! badge covers the model of its own city in the near row; the `cities` scenes compare the badges.
//!
//! ROIs: `city@q,r` (the model), `wall@q,r#<i>` (the wall in the front and side sectors, the city
//! buildings are behind the back one) and `owner@q,r#<i>` (the parts in the owner colour).
//! Negative tests, Rust frame only, by `WEB_COMPARE_WALLS`: `missing` (no wall), `stone_for_palisade`
//! (stone instead of the palisade), `era` (stone age drawn as bronze and the reverse), `colour` (the
//! complement of the owner colour).

use super::models::{at, index, rois, Boxes, Hex};
use super::*;
use civ_renderer::models::cities::renderer::CityRenderer;
use civ_renderer::models::cities::{drawable, CityModel};
use civ_renderer::models::unit_core::model::ROOT;
use civ_renderer::terrain::color::Color;
use civ_renderer::view::{city_renderer, CityInputs};

const STONE_AGE: &str = "walls_stone_age";
const GREEK: &str = "walls_greek";
const ROME: &str = "walls_rome";

/// Camera distance relative to `object_camera`.
pub const ZOOM: f64 = 0.36;

/// Grid of the six cities: column step 1, row step 2 (the axial `q` shifted so that the columns line
/// up); the models are at most 0.49 wide from the hex centre, so they do not touch.
const COLUMNS: usize = 3;
const FIRST: Hex = (10, 6);

/// Civ colours of the owners (`ownerColorFn`), none of them in the default `OWNER_COLORS`.
const COLORS: [u32; 6] = [
    0x002f_6fd0,
    0x00c8_882a,
    0x007a_2f9e,
    0x001f_8a70,
    0x00d1_4b8f,
    0x006b_8e23,
];

/// One city: `(era of the owner, civ of the owner, level, wall kind)`.
type Spec = (f64, &'static str, f64, vm::WallKind);

use vm::WallKind::{Palisada, Stone};

const STONE_AGE_CITIES: [Spec; 6] = [
    (1.0, "grecja", 3.0, Palisada),
    (1.0, "rzym", 5.0, Stone),
    (1.0, "egipt", 8.0, Palisada),
    (1.0, "rzym", 3.0, Stone),
    (1.0, "grecja", 6.0, Palisada),
    (1.0, "egipt", 10.0, Stone),
];
const GREEK_CITIES: [Spec; 6] = [
    (2.0, "grecja", 3.0, Stone),
    (2.0, "egipt", 5.0, Palisada),
    (2.0, "grecja", 8.0, Stone),
    (2.0, "egipt", 3.0, Palisada),
    (2.0, "egipt", 6.0, Stone),
    (2.0, "grecja", 10.0, Palisada),
];
const ROME_CITIES: [Spec; 6] = [
    (2.0, "rzym", 3.0, Stone),
    (2.0, "rzym", 5.0, Palisada),
    (3.0, "rzym", 8.0, Stone),
    (2.0, "rzym", 3.0, Palisada),
    (2.0, "rzym", 6.0, Stone),
    (2.0, "rzym", 10.0, Palisada),
];

fn specs(scene: &str) -> Option<&'static [Spec; 6]> {
    match scene {
        STONE_AGE => Some(&STONE_AGE_CITIES),
        GREEK => Some(&GREEK_CITIES),
        ROME => Some(&ROME_CITIES),
        _ => None,
    }
}

pub fn draws(scene: &str) -> bool {
    specs(scene).is_some()
}

fn hex_of(k: usize) -> Hex {
    let col = i32::try_from(k % COLUMNS).unwrap();
    let row = i32::try_from(k / COLUMNS).unwrap();
    (FIRST.0 + col - row, FIRST.1 + 2 * row)
}

/// The city hexes (camera target = their centroid).
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    specs(scene).map(|s| (0..s.len()).map(hex_of).collect())
}

/// Bare meadow around the cities, so nothing but its own hex hides a model.
pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    if !draws(scene) {
        return;
    }
    for r in FIRST.1 - 2..=FIRST.1 + 5 {
        for q in FIRST.0 - 4..=FIRST.0 + 7 {
            let i = index(full, (q, r));
            full.terrain[i] = vm::Terrain::Laka;
            full.view.hexes[i].teren_bazowy = vm::Terrain::Laka;
            full.hex_state[i] = civ_renderer::session_map::default_hex_state();
        }
    }
}

/// Defects of the negative tests.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Defect {
    None,
    MissingWall,
    StoneForPalisade,
    Era,
    Colour,
}

fn defect() -> Defect {
    let Ok(v) = std::env::var("WEB_COMPARE_WALLS") else {
        return Defect::None;
    };
    report(&format!(
        "WEB COMPARE: negative test, WEB_COMPARE_WALLS={v}"
    ));
    match v.as_str() {
        "missing" => Defect::MissingWall,
        "stone_for_palisade" => Defect::StoneForPalisade,
        "era" => Defect::Era,
        "colour" => Defect::Colour,
        _ => panic!("WEB_COMPARE_WALLS: missing, stone_for_palisade, era or colour"),
    }
}

fn owner_id(k: usize) -> u64 {
    u64::try_from(k).unwrap()
}

/// `owners[]` and `cities[]` of the scene: one owner per city (era, civ and colour of its own).
fn dtos(specs: &[Spec], defect: Defect) -> (Vec<vm::OwnerViewDto>, Vec<vm::CityViewDto>) {
    let mut owners = Vec::new();
    let mut cities = Vec::new();
    for (k, &(era, civ, level, wall)) in specs.iter().enumerate() {
        let (q, r) = hex_of(k);
        let owner = owner_id(k);
        // `getMapOutlineKind` of the web page: owner 0 = player, 1 = war.
        let outline = match k {
            0 => Some("player"),
            1 => Some("war"),
            _ => None,
        };
        let color = if defect == Defect::Colour {
            COLORS[k] ^ 0x00ff_ffff
        } else {
            COLORS[k]
        };
        let model_era = match defect {
            Defect::Era if era < 2.0 => 2.0,
            Defect::Era => 1.0,
            _ => era,
        };
        let wall = match defect {
            Defect::MissingWall => vm::WallKind::None,
            Defect::StoneForPalisade if wall == Palisada => Stone,
            _ => wall,
        };
        owners.push(
            serde_json::from_value(serde_json::json!({
                "ownerId": owner, "color": color, "civIconId": civ, "bronzeCiv": civ,
                "era": model_era, "isCityState": false, "isBarbarian": false, "ringHex": null,
                "displayName": null, "mapOutlineKind": outline, "capitalCityId": null,
                "relationToViewer": "neutralni"
            }))
            .expect("owner dto"),
        );
        let mut dto = city_dto_era(801 + owner, owner, &format!("M{k}"), level, era, q, r);
        dto.wall_kind = wall;
        cities.push(dto);
    }
    (owners, cities)
}

/// The city models through the DTO adapter, the path of the application.
fn renderer_of(full: &fixture::FullMap, specs: &[Spec], defect: Defect) -> CityRenderer {
    let (owners, cities) = dtos(specs, defect);
    let mut renderer = city_renderer(&full.view);
    CityInputs::from_dto(&owners, &cities)
        .expect("city inputs")
        .sync(&mut renderer);
    renderer
}

/// City models and outlines.
fn batches(full: &fixture::FullMap, specs: &[Spec], defect: Defect) -> Vec<MeshBatch> {
    let renderer = renderer_of(full, specs, defect);
    let mut out = city_batches(&renderer);
    out.extend(city_outline_batches(&renderer));
    out
}

/// World vertices of the mesh nodes `ids` of a city group.
fn world_vertices(m: &CityModel, ids: &[usize]) -> Vec<Vec3> {
    let world = m.world_matrices(None);
    let mut out = Vec::new();
    for &id in ids {
        let Some(d) = drawable(m, id) else { continue };
        let e = world[id].e;
        for v in d.geo.build().positions.as_chunks::<3>().0 {
            let (x, y, z) = (f64::from(v[0]), f64::from(v[1]), f64::from(v[2]));
            out.push(Vec3::new(
                e[0] * x + e[4] * y + e[8] * z + e[12],
                e[1] * x + e[5] * y + e[9] * z + e[13],
                e[2] * x + e[6] * y + e[10] * z + e[14],
            ));
        }
    }
    out
}

/// Screen box of `points` (`None`: no point).
fn point_box<'a>(
    points: impl Iterator<Item = &'a Vec3>,
    cam: &WebInitialCamera,
) -> Option<[f64; 4]> {
    points
        .filter_map(|&p| project_to_pixel(p, cam, FRAME_W, FRAME_H))
        .fold(None, |b, [x, y]| {
            let p = [x, y, x, y];
            Some(b.map_or(p, |b| union_box(b, p)))
        })
}

/// Padding (px) and minimum side (one SSIM window) of an `owner@` ROI: the flags and roof ridges in
/// the owner colour are a few pixels wide, so the margin of the other ROIs would hide a wrong colour.
const PART_PAD: f64 = 1.0;
const PART_MIN: f64 = 8.0;

/// The ROI json of an owner part (`roi_json` adds the margin of an object ROI).
fn part_roi(label: &str, b: [f64; 4]) -> serde_json::Value {
    let grow = |lo: f64, hi: f64| {
        let (mut lo, mut hi) = ((lo - PART_PAD).floor(), (hi + PART_PAD).ceil());
        if hi - lo < PART_MIN {
            lo = ((lo + hi) / 2.0 - PART_MIN / 2.0).floor();
            hi = lo + PART_MIN;
        }
        (lo, hi)
    };
    let ((x0, x1), (y0, y1)) = (grow(b[0], b[2]), grow(b[1], b[3]));
    serde_json::json!({ "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0 })
}

/// The nodes of the wall: the last child of the inner group (`inner.add(wal | murCyklopowy | walAgger |
/// buildPalisadaWal)`, `miasto-kamien.ts:623`, `miasto-braz.ts:830-831`, `:854-855`), with its
/// descendants.
fn wall_nodes(m: &CityModel) -> Vec<usize> {
    let order = m.traverse();
    let last_child = |p: usize| {
        order
            .iter()
            .copied()
            .rev()
            .find(|&n| m.nodes[n].parent == Some(p))
            .expect("child")
    };
    let wall = last_child(last_child(ROOT));
    let mut inside = vec![wall];
    for &n in &order {
        if m.nodes[n].parent.is_some_and(|p| inside.contains(&p)) {
            inside.push(n);
        }
    }
    inside
}

/// The mesh nodes drawn in the colour `color` (flags and roof ridges of the owner).
fn owner_nodes(m: &CityModel, color: u32) -> Vec<usize> {
    let want = Color::from_hex(color);
    m.traverse()
        .into_iter()
        .filter(|&n| drawable(m, n).is_some_and(|d| m.materials[d.material].linear_color() == want))
        .collect()
}

/// One screen box per mesh of `ids` (not merged: a box around several parts is mostly other pixels),
/// each once, left to right.
fn part_boxes(m: &CityModel, ids: &[usize], cam: &WebInitialCamera) -> Vec<[f64; 4]> {
    let mut boxes: Vec<[f64; 4]> = ids
        .iter()
        .filter_map(|&id| point_box(world_vertices(m, &[id]).iter(), cam))
        .collect();
    boxes.sort_by(|a, b| a[0].total_cmp(&b[0]).then(a[1].total_cmp(&b[1])));
    boxes.dedup();
    boxes
}

/// `city@`, `wall@` and `owner@` ROIs of the models of the port (equal to the web models:
/// `tests/city_walls_web_parity.rs`).
fn roi_boxes(
    full: &fixture::FullMap,
    specs: &[Spec],
    all: &[MeshBatch],
    cam: &WebInitialCamera,
) -> (Boxes, Vec<serde_json::Value>) {
    let mut parts_roi = Vec::new();
    let renderer = renderer_of(full, specs, Defect::None);
    let mut boxes = Boxes::new();
    for (k, &color) in COLORS.iter().enumerate().take(specs.len()) {
        let hex = hex_of(k);
        let id = (801 + owner_id(k)).to_string();
        let prefix = format!("city:{id}#");
        let models: Vec<MeshBatch> = all
            .iter()
            .filter(|b| b.label.starts_with(&prefix))
            .cloned()
            .collect();
        boxes.push((
            at("city", hex),
            batches_box(&models, cam).expect("city drawn"),
        ));
        let m = &renderer.city(&id).expect("city").model;
        let (cx, cz) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
        let wall = world_vertices(m, &wall_nodes(m));
        // Sectors seen from the camera (it looks towards -z): left, front, right.
        for (n, (from, to)) in [(135.0, 225.0), (45.0, 135.0), (-45.0, 45.0)]
            .into_iter()
            .enumerate()
        {
            let sector = wall.iter().filter(|p| {
                let a = (p.z - cz).atan2(p.x - cx).to_degrees();
                let a = if a < -45.0 { a + 360.0 } else { a };
                (from..to).contains(&a)
            });
            let b = point_box(sector, cam).expect("wall in every sector");
            boxes.push((format!("{}#{n}", at("wall", hex)), b));
        }
        let parts = owner_nodes(m, color);
        assert!(!parts.is_empty(), "{prefix} owner parts");
        for (n, b) in part_boxes(m, &parts, cam).into_iter().enumerate() {
            parts_roi.push(part_roi(&format!("{}#{n}", at("owner", hex)), b));
        }
    }
    (boxes, parts_roi)
}

/// The objects of the scene and the frame json; at quality high also the ground shadows of the models.
pub fn scene(
    full: &fixture::FullMap,
    scene: &str,
    cam: &WebInitialCamera,
    high: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let specs = specs(scene).expect("walls scene");
    let all = batches(full, specs, Defect::None);
    let (boxes, parts) = roi_boxes(full, specs, &all, cam);
    let mut roi = rois(&boxes);
    roi.as_array_mut().expect("roi").extend(parts);
    let ids: Vec<String> = (0..specs.len())
        .map(|k| (801 + owner_id(k)).to_string())
        .collect();
    if high {
        let hexes: Vec<Hex> = (0..specs.len()).map(hex_of).collect();
        let shadows = shadow_rois(full, &all, &ids, &hexes, cam, "city");
        roi.as_array_mut().expect("roi").extend(shadows);
    }
    let mut web = Vec::new();
    let mut walls = serde_json::Map::new();
    let (mut eras, mut civs, mut colors) = (
        serde_json::Map::new(),
        serde_json::Map::new(),
        serde_json::Map::new(),
    );
    for (k, &(era, civ, level, wall)) in specs.iter().enumerate() {
        let (q, r) = hex_of(k);
        let owner = owner_id(k).to_string();
        web.push(serde_json::json!({
            "id": ids[k], "ownerId": k, "q": q, "r": r, "name": format!("M{k}"),
            "population": level
        }));
        walls.insert(
            ids[k].clone(),
            serde_json::to_value(wall).expect("wall kind"),
        );
        eras.insert(owner.clone(), era.into());
        civs.insert(owner.clone(), civ.into());
        colors.insert(owner, COLORS[k].into());
    }
    let json = serde_json::json!({
        "cities": web,
        "cityEra": eras,
        "cityCiv": civs,
        "cityColors": colors,
        "cityWalls": walls,
        "hideStatChips": true,
        "roi": roi,
    });
    let defect = defect();
    let drawn = if defect == Defect::None {
        all
    } else {
        batches(full, specs, defect)
    };
    (drawn, json)
}
