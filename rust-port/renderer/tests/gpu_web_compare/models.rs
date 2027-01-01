//! Scenes of R-CLAUDE-R3D-D1-SCENY-MODELE-20261224: models no other scene
//! draws (or draws too small to judge).
//!
//! - `relief_objects`: a city and a wonder on a hill and on a mountain, each on
//!   a forest hex by the shore, so `hideDecorAtHex` (`scene.ts:3172-3216`) has a
//!   solid, a forest and a beach to hide. The web calls its own
//!   `hideDecorAtHex` (`scene.json` `decorHides`), the port
//!   `TerrainScene::set_decor_hidden` with `SessionObjects::decor_hidden`.
//! - `galley`: galleys (`galera-model.ts:63`) on shallow and deep water.
//! - `herd_oasis`: herds (`buildTrzoda`, `swinia-trzoda.ts:171`: a cow and a
//!   pig), oases (`oaza-pustynia.ts:201`) and dunes (`mapRenderStyle.ts:1919`).
//! - `roads`: a road network (`droga-6-ramion.ts:153`) with a straight, bends,
//!   forks, a crossing of four arms, an end and both surfaces.
//! - `terraces` (R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224): hills with
//!   terraces (`tarasy-model.ts` on its own hill, `main.ts:17085-17090`), in
//!   the map from the start and built later, next to hills without them.
//! - `unit_plates` (the same topic): stat plates close up, with ROIs on the
//!   background and on the power box alone. `WEB_COMPARE_UNLIT_PLATES=1`
//!   draws them without the light of the scene.
//!
//! Negative tests, all by ROI label: `WEB_COMPARE_DROP_LABEL=<label>` leaves the
//! object of that ROI out of the Rust frame (`WEB_COMPARE_DROP_OBJECT=1` = the
//! first one), `WEB_COMPARE_KEEP_DECOR=<label>` leaves a `relief@`, `forest@` or
//! `shore@` of `relief_objects` unhidden and draws the hill solid under a
//! `terraces@` of `terraces`.

use super::*;
use civ_renderer::decor::placement::desert::DesertKind;
use civ_renderer::gpu::{forest_layer_label, wonder_batches, Shading};
use civ_renderer::models::improvements::droga::ROAD_DIRS;
use civ_renderer::models::wonders::PlacedWonder;
use civ_renderer::terrain::TerrainScene;
use std::slice::from_ref;

pub type Hex = (i32, i32);
pub type Boxes = Vec<(String, [f64; 4])>;

pub const RELIEF: &str = "relief_objects";
pub const GALLEY: &str = "galley";
const HERD: &str = "herd_oasis";
const ROADS: &str = "roads";
pub const TERRACES: &str = "terraces";
pub const PLATES: &str = "unit_plates";

/// The scenes of [`map_scene`]: `mapObjects` of `entry.ts` over the fixture map.
pub fn draws_map_objects(scene: &str) -> bool {
    [HERD, ROADS].contains(&scene)
}

/// Cities of `relief_objects`: `(id, owner, name, population, hex)`, first on a
/// hill, then on a mountain.
const CITIES: [(u64, u64, &str, f64, Hex); 2] = [
    (41, 0, "Ateny", 4.0, (12, 13)),
    (42, 1, "Teby", 7.0, (17, 13)),
];
/// Wonders of `relief_objects`: `(id, owner, hex)`, hill, then mountain.
const WONDERS: [(&str, i32, Hex); 2] = [("piramidy", 0, (14, 13)), ("koloseum", 1, (15, 13))];

/// Units of `galley` (`units.json` `Galera`, `categoryOf` → `galera`).
pub const GALLEYS: [UnitSpec; 3] = [
    (601, 0, 4.0, 4.0, "Galera", "galera"),
    (602, 1, 2.0, 4.0, "Galera", "galera"),
    (603, 2, 4.0, 4.0, "Galera", "galera"),
];
/// Their hexes: shallow water by the shore, deep water next to land, shallow
/// water by the shore.
pub const GALLEY_HEXES: [Hex; 3] = [(8, 14), (7, 12), (10, 14)];

/// Hills with terraces in `hex.ulepszenia` before `buildScene` (a loaded game):
/// the scene is built without their hill solid (`scene.ts:2470`).
const TERRACED: [Hex; 2] = [(15, 9), (17, 9)];
/// Terraces built later (`spawnImprovementMesh`): the scene has the hill solid
/// and `hideDecorAtHex` hides it (`main.ts:16883-16886`). The solids have other
/// variants (2, 1, 1) than the hills under the terraces (W3, W0, W3); the big W0
/// covers its solid completely, so on (17, 9) only the triangle count sees it.
const TERRACES_LATER: Hex = (16, 8);
/// Hills without terraces between them.
const BARE_HILLS: [Hex; 2] = [(16, 9), (15, 8)];

/// `(id and owner, hex, movement left of 2, HP of 20, field power)`.
type PlateUnit = ((u64, u64), Hex, f64, f64, f64);
/// Units of `unit_plates`: every HP colour, an empty and a half movement bar,
/// power boxes of 1, 2 and 4 digits in the colours of four owners.
const PLATE_UNITS: [PlateUnit; 4] = [
    ((701, 0), (13, 10), 0.0, 20.0, 1250.0),
    ((702, 1), (14, 10), 1.0, 10.0, 48.0),
    ((703, 2), (12, 11), 2.0, 4.0, 7.0),
    ((704, 3), (13, 11), 0.0, 4.0, 4.0),
];

/// Hexes of the herds (`Nakladka.ZlozeBydla`).
const HERDS: [Hex; 2] = [(5, 5), (5, 4)];
/// Oases and dunes of the fixture map in the frame ((6, 4) has both).
const OASES: [Hex; 2] = [(6, 4), (6, 5)];
const DUNES: [Hex; 1] = [(6, 4)];
/// `buildSwinia` rozowa: 15 boxes and 2 three-sided cones, the last triangles
/// of the merged herd (`swinia-trzoda.ts:86`, `:180-184`).
const PIG_TRIANGLES: usize = 192;

/// Road hexes, cobbled ones marked. Arms: (18,12) straight, (18,13) wide bend,
/// (20,9) and (20,10) sharp bends, (18,10) and (18,11) forks, (19,10) crossing,
/// (17,10) straight, (16,10) and (19,13) ends.
const ROAD_HEXES: [(Hex, bool); 10] = [
    ((19, 10), true),
    ((18, 10), false),
    ((18, 11), false),
    ((20, 9), true),
    ((20, 10), true),
    ((17, 10), false),
    ((16, 10), false),
    ((18, 12), false),
    ((18, 13), false),
    ((19, 13), false),
];

pub fn index(full: &fixture::FullMap, (q, r): Hex) -> usize {
    usize::try_from(r * i32::try_from(full.view.width).unwrap() + q).unwrap()
}

/// Object hexes of a scene of this module (camera target = their centroid),
/// `None` for any other scene.
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    Some(match scene {
        RELIEF => relief_hexes(),
        GALLEY => GALLEY_HEXES.to_vec(),
        HERD => vec![HERDS[0], OASES[0], OASES[1]],
        ROADS => ROAD_HEXES.iter().map(|r| r.0).collect(),
        TERRACES => terraces_hexes(),
        // Two hexes behind the units: the plates stand above their hexes.
        PLATES => (PLATE_UNITS.iter().map(|u| u.1))
            .chain([(13, 9), (14, 9)])
            .collect(),
        _ => return None,
    })
}

/// Camera distance relative to [`object_camera`].
pub fn zoom(scene: &str) -> f64 {
    match scene {
        RELIEF => 0.65,
        GALLEY => 0.5,
        HERD => 0.26,
        TERRACES => 0.45,
        PLATES => 0.34,
        _ => 0.6,
    }
}

fn relief_hexes() -> Vec<Hex> {
    let wonders = WONDERS.iter().map(|w| w.2);
    CITIES.iter().map(|c| c.4).chain(wonders).collect()
}

/// Puts the forests, herds and roads of `scene` on the map of both sides.
pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    let terrain = |f: &fixture::FullMap, h: Hex| f.terrain[index(f, h)];
    match scene {
        RELIEF => {
            let want = [
                vm::Terrain::Wzgorza,
                vm::Terrain::Gory,
                vm::Terrain::Wzgorza,
                vm::Terrain::Gory,
            ];
            for (h, t) in relief_hexes().into_iter().zip(want) {
                assert_eq!(terrain(full, h), t, "{h:?}");
                let i = index(full, h);
                full.hex_state[i].nakladka = vm::Nakladka::Las;
            }
        }
        GALLEY => {
            assert_eq!(terrain(full, GALLEY_HEXES[0]), vm::Terrain::PlytkieMorze);
            assert_eq!(terrain(full, GALLEY_HEXES[1]), vm::Terrain::Morze);
            assert_eq!(terrain(full, GALLEY_HEXES[2]), vm::Terrain::PlytkieMorze);
        }
        HERD => {
            for h in HERDS {
                let i = index(full, h);
                full.hex_state[i].nakladka = vm::Nakladka::ZlozeBydla;
            }
        }
        ROADS => {
            for ((q, r), cobbled) in ROAD_HEXES {
                let key = if cobbled { "droga_brukowana" } else { "droga" };
                let i = index(full, (q, r));
                let d = &mut full.hex_state[i];
                d.ulepszenie = vm::Ulepszenie::Droga;
                d.ulepszenia = Some(vec![key.to_owned()]);
                d.improvement_key = Some(key.to_owned());
                d.road_mask = road_mask((q, r));
            }
        }
        TERRACES => {
            for h in terraces_hexes() {
                assert_eq!(terrain(full, h), vm::Terrain::Wzgorza, "{h:?}");
            }
            for h in TERRACED {
                let i = index(full, h);
                build_terraces(&mut full.hex_state[i]);
            }
        }
        _ => {}
    }
}

/// Mask bits of the road neighbours of a hex, `computeRoadMask`
/// (`map/road-network.ts:75`; in the game the engine sends it in the DTO).
#[allow(clippy::cast_possible_truncation)] // whole axial steps
fn road_mask((q, r): Hex) -> u8 {
    let road = |h: Hex| ROAD_HEXES.iter().any(|x| x.0 == h);
    ROAD_DIRS.iter().enumerate().fold(0, |m, (i, (dq, dr))| {
        m | u8::from(road((q + *dq as i32, r + *dr as i32))) << i
    })
}

/// Pairs of neighbouring road hexes with the direction bit of the first one.
#[allow(clippy::cast_possible_truncation)]
fn road_links() -> Vec<(Hex, Hex, usize)> {
    let mut out = Vec::new();
    for ((q, r), _) in ROAD_HEXES {
        for (i, (dq, dr)) in ROAD_DIRS.iter().enumerate().take(3) {
            if road_mask((q, r)) & (1 << i) != 0 {
                out.push(((q, r), (q + *dq as i32, r + *dr as i32), i));
            }
        }
    }
    out
}

pub fn at(kind: &str, (q, r): Hex) -> String {
    format!("{kind}@{q},{r}")
}

pub fn batch_box(batches: &[MeshBatch], cam: &WebInitialCamera) -> [f64; 4] {
    batches_box(batches, cam).expect("object drawn")
}

/// ROI label of `WEB_COMPARE_DROP_LABEL` / `WEB_COMPARE_KEEP_DECOR`.
pub fn env_label(name: &str) -> Option<String> {
    let v = std::env::var(name).ok()?;
    report(&format!("WEB COMPARE: negative test, {name}={v}"));
    Some(v)
}

/// The label left out of the Rust frame; it must be one of `boxes`.
pub fn dropped(boxes: &Boxes) -> Option<String> {
    let first = || std::env::var_os("WEB_COMPARE_DROP_OBJECT").map(|_| boxes[0].0.clone());
    let label = env_label("WEB_COMPARE_DROP_LABEL").or_else(first)?;
    assert!(boxes.iter().any(|b| b.0 == label), "no ROI {label}");
    Some(label)
}

pub fn rois(boxes: &Boxes) -> serde_json::Value {
    for (l, b) in boxes {
        let inside =
            b[0] >= 0.0 && b[1] >= 0.0 && b[2] <= f64::from(FRAME_W) && b[3] <= f64::from(FRAME_H);
        assert!(inside, "{l} inside the frame: {b:?}");
    }
    boxes.iter().map(|(l, b)| roi_json(l, *b)).collect()
}

/// The objects of `relief_objects` (`with` = false: the bare map of any scene).
pub fn relief_state(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    with: bool,
) -> SessionObjects {
    let mut objects = SessionObjects::new(compact).expect("objects");
    let mut frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        outline_kinds: outline_kinds(),
        ..SessionObjectsFrame::default()
    };
    if with {
        frame.cities = (CITIES.iter())
            .map(|&(id, owner, _, population, (q, r))| City {
                id: id.to_string(),
                owner_id: i32::try_from(owner).unwrap(),
                q,
                r,
                population,
            })
            .collect();
        frame.wonders = (WONDERS.iter())
            .map(|&(id, owner_id, (q, r))| PlacedWonder {
                wonder_id: id.to_owned(),
                q,
                r,
                owner_id,
                ruin: false,
            })
            .collect();
    }
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    let fog = session_fog_sets(compact, false).expect("fog off");
    objects.sync(&frame, &ext, &fog).expect("sync");
    objects
}

/// Hides the decor under the cities and wonders of `relief_objects`; returns
/// the boxes of what is hidden (`relief@`, `shore@` per hex).
pub fn hide_relief(
    terrain: &mut TerrainScene,
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
) -> Boxes {
    /// `instanceMatrix` and instance hexes of the solid / coast layers.
    type Layer<'a> = (&'a mut Vec<[f32; 16]>, &'a [HexCoord]);
    fn layers<'a>(t: &'a mut TerrainScene, kind: &str) -> Vec<Layer<'a>> {
        if kind == "relief" {
            let solids = t.gora.iter_mut().chain(&mut t.wzgorze);
            solids.map(|l| (&mut l.matrices, &l.hexes[..])).collect()
        } else {
            let coast = t.coast.iter_mut();
            coast
                .map(|(_, l)| (&mut l.matrices, &l.hexes[..]))
                .collect()
        }
    }
    let mut boxes = Boxes::new();
    let keep = env_label("WEB_COMPARE_KEEP_DECOR");
    let mut bare = terrain.clone();
    let drawn = civ_renderer::gpu::terrain_batches(&bare);
    terrain.set_decor_hidden(&relief_state(full, compact, true).decor_hidden);
    for (kind, prefix) in [("relief", "solid:"), ("shore", "coast:")] {
        for hex in relief_hexes() {
            let label = at(kind, hex);
            let mut on_hex = Vec::new();
            for ((to, hexes), (from, _)) in
                (layers(terrain, kind).into_iter()).zip(layers(&mut bare, kind))
            {
                for (i, h) in hexes.iter().enumerate() {
                    if (h.q, h.r) == hex {
                        on_hex.push(from[i]);
                        if keep.as_deref() == Some(&label) {
                            to[i] = from[i];
                        }
                    }
                }
            }
            let own: Vec<_> = (drawn.iter())
                .filter(|b| b.label.starts_with(prefix))
                .map(|b| MeshBatch {
                    matrices: (b.matrices.iter().copied())
                        .filter(|m| on_hex.contains(m))
                        .collect(),
                    ..b.clone()
                })
                .collect();
            boxes.push((label, batch_box(&own, cam)));
        }
    }
    let known = keep.is_none_or(|k| k.starts_with("forest@") || boxes.iter().any(|b| b.0 == k));
    assert!(known, "WEB_COMPARE_KEEP_DECOR: relief@, shore@ or forest@");
    boxes
}

/// The `relief_objects` scene; `hidden` = the boxes of [`hide_relief`].
pub fn relief_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
    hidden: Boxes,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let objects = relief_state(full, compact, true);
    let cities = city_batches(&objects.cities);
    let wonders = wonder_batches(&objects.wonders);
    let mut boxes = Boxes::new();
    let own = |all: &[MeshBatch], prefix: String| -> Vec<MeshBatch> {
        let v: Vec<_> = (all.iter())
            .filter(|b| b.label.starts_with(&prefix))
            .cloned()
            .collect();
        assert!(!v.is_empty(), "{prefix}");
        v
    };
    for c in CITIES {
        let b = own(&cities, format!("city:{}#", c.0));
        boxes.push((at("city", c.4), batch_box(&b, cam)));
    }
    // `wonder:<id>@<q>,<r>#...`.
    let on_hex = |b: &MeshBatch, (q, r): Hex| b.label.contains(&format!("@{q},{r}#"));
    for w in WONDERS {
        let b: Vec<_> = wonders.iter().filter(|b| on_hex(b, w.2)).cloned().collect();
        boxes.push((at("wonder", w.2), batch_box(&b, cam)));
    }
    boxes.extend(hidden);

    // Forests: drawn as the port hides them, plus the one kept on purpose.
    let bare = relief_state(full, compact, false).forests;
    let all = forest_batches(&bare, None);
    let mut kept = Vec::new();
    let keep = std::env::var("WEB_COMPARE_KEEP_DECOR").ok();
    for hex in relief_hexes() {
        let mut own = Vec::new();
        for layer in bare.layers() {
            let Some(i) = layer.hexes.iter().position(|h| (h.q, h.r) == hex) else {
                continue;
            };
            let name = forest_layer_label(layer);
            own.extend(all.iter().filter(|b| b.label == name).map(|b| MeshBatch {
                matrices: vec![b.matrices[i]],
                colors: vec![b.colors[i]],
                ..b.clone()
            }));
        }
        let label = at("forest", hex);
        boxes.push((label.clone(), batch_box(&own, cam)));
        if keep.as_deref() == Some(&label) {
            kept = own;
        }
    }

    let drop = dropped(&boxes);
    let gone = |kind: &str, h: Hex| drop.as_deref() == Some(&at(kind, h));
    let mut out = forest_batches(&objects.forests, None);
    out.extend(kept);
    for b in cities {
        let id = |c: &(u64, u64, &str, f64, Hex)| b.label.starts_with(&format!("city:{}#", c.0));
        if !CITIES.iter().any(|c| id(c) && gone("city", c.4)) {
            out.push(b);
        }
    }
    out.extend(city_outline_batches(&objects.cities));
    let dtos: Vec<_> = (CITIES.iter())
        .map(|&(id, owner, name, pop, (q, r))| city_dto(id, owner, name, pop, q, r))
        .collect();
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&dtos, &objects.cities, &MapUiState::WEB_INITIAL)
        .expect("badges");
    let mut textures = std::collections::HashMap::new();
    let assets = BundledBadgeAssets;
    let sprites = city_badge_sprites(
        &chips,
        &objects.cities,
        Some(&assets),
        Some(1.0),
        &mut textures,
    );
    let world = cam.world();
    out.extend((sprites.expect("paint").iter()).map(|s| s.batch_for_camera_world(&world)));
    for b in wonders {
        if !WONDERS
            .iter()
            .any(|w| on_hex(&b, w.2) && gone("wonder", w.2))
        {
            out.push(b);
        }
    }
    let json = serde_json::json!({
        "cities": CITIES.map(|(id, owner, name, pop, (q, r))| serde_json::json!({
            "id": id.to_string(), "ownerId": owner, "q": q, "r": r,
            "name": name, "population": pop
        })),
        "wonders": WONDERS.map(|(id, owner, (q, r))| serde_json::json!({
            "wonderId": id, "q": q, "r": r, "ownerId": owner, "ruin": false
        })),
        "decorHides": hex_strings(&relief_hexes()),
        "roi": rois(&boxes),
    });
    (out, json)
}

/// Objects of `galley` to leave out (`unit@q,r`) and the ROIs of the ships
/// without their plates (`hull@q,r`), which `WEB_COMPARE_DROP_LABEL` can leave
/// out alone.
pub fn galley_hulls(
    objs: &mut Vec<MeshBatch>,
    cam: &WebInitialCamera,
) -> (Vec<serde_json::Value>, std::ops::Range<usize>) {
    let drop = env_label("WEB_COMPARE_DROP_LABEL");
    let mut out = Vec::new();
    let mut whole = 0..0;
    let mut known = drop.is_none();
    for (k, (u, hex)) in GALLEYS.iter().zip(GALLEY_HEXES).enumerate() {
        let model = |b: &MeshBatch| {
            b.label.starts_with(&format!("unit:{}#", u.0)) && !b.material.transparent
        };
        let own: Vec<_> = objs.iter().filter(|b| model(b)).cloned().collect();
        let label = at("hull", hex);
        out.push(roi_json(&label, batch_box(&own, cam)));
        if drop.as_deref() == Some(&label) {
            objs.retain(|b| !model(b));
            known = true;
        }
        if drop.as_deref() == Some(&at("unit", hex)) {
            whole = k..k + 1;
            known = true;
        }
    }
    assert!(known, "WEB_COMPARE_DROP_LABEL: unit@ or hull@");
    (out, whole)
}

/// The batches of the improvement meshes on `hex`.
fn on(all: &[MeshBatch], (q, r): Hex) -> Vec<MeshBatch> {
    let prefix = format!("improvement:{q},{r}#");
    let v: Vec<_> = (all.iter())
        .filter(|b| b.label.starts_with(&prefix))
        .cloned()
        .collect();
    assert!(!v.is_empty(), "{prefix}");
    v
}

/// Splits a herd into the cow and the pig ([`PIG_TRIANGLES`]).
fn cow_and_pig(herd: &[MeshBatch]) -> [MeshBatch; 2] {
    let [herd] = herd else {
        panic!("one merged mesh per herd, got {}", herd.len());
    };
    let cut = herd.indices.len() - 3 * PIG_TRIANGLES;
    let part = |i: &[u32]| {
        let pick = |v: &[f32], n: usize| -> Vec<f32> {
            let at = |&k: &u32| v[n * k as usize..][..n].to_vec();
            (i.iter().filter(|_| !v.is_empty())).flat_map(at).collect()
        };
        MeshBatch {
            positions: pick(&herd.positions, 3),
            vertex_colors: pick(&herd.vertex_colors, 3),
            normals: pick(&herd.normals, 3),
            uvs: pick(&herd.uvs, 2),
            indices: (0..u32::try_from(i.len()).unwrap()).collect(),
            ..herd.clone()
        }
    };
    let pig = part(&herd.indices[cut..]);
    // Pink (`0xf2a7b3`, `0xd9808f`, `0xb3596b`): blue over green, but the eyes.
    let pink = (pig.vertex_colors.as_chunks::<3>().0.iter())
        .filter(|c| c[0] > c[2] && c[2] > c[1])
        .count();
    assert!(pink * 100 > pig.indices.len() * 80, "the pig comes last");
    [part(&herd.indices[..cut]), pig]
}

/// The `herd_oasis` and `roads` scenes. `ground` = the batches drawn before the
/// objects: the oasis or dune of the negative test is taken out of them.
pub fn map_scene(
    full: &fixture::FullMap,
    scene: &str,
    cam: &WebInitialCamera,
    ground: &mut [MeshBatch],
) -> (Vec<MeshBatch>, serde_json::Value) {
    let compact = fixture::compact(full).compact;
    let fog = session_fog_sets(&compact, false).expect("fog off");
    let draw = |f: &fixture::FullMap| map_object_scene_batches(f, &compact, &fog);
    let mut all = draw(full);
    let mut boxes = Boxes::new();
    if scene == HERD {
        for hex in HERDS {
            let [cow, pig] = cow_and_pig(&on(&all, hex));
            boxes.push((at("pig", hex), batch_box(&[pig], cam)));
            boxes.push((at("cow", hex), batch_box(&[cow], cam)));
        }
        let desert = SessionObjects::new(&compact).expect("objects").desert;
        let mut parts = Vec::new();
        for (kind, name, hexes) in [
            (DesertKind::Oasis, "oasis", &OASES[..]),
            (DesertKind::Dune, "dune", &DUNES[..]),
        ] {
            let drawn = desert.visible_instances(kind, None);
            for &hex in hexes {
                let i = drawn
                    .iter()
                    .position(|(o, _)| (o.hex.q, o.hex.r) == hex)
                    .expect("oasis / dune of the fixture");
                let own: Vec<_> = (ground.iter())
                    .filter(|b| b.label.starts_with(&format!("{name}#")))
                    .map(|b| MeshBatch {
                        matrices: vec![b.matrices[i]],
                        colors: vec![b.colors[i]],
                        ..b.clone()
                    })
                    .collect();
                boxes.push((at(name, hex), batch_box(&own, cam)));
                parts.push((at(name, hex), format!("{name}#"), i));
            }
        }
        if let Some(label) = dropped(&boxes) {
            if let Some((_, prefix, i)) = parts.iter().find(|p| p.0 == label) {
                for b in ground.iter_mut().filter(|b| b.label.starts_with(prefix)) {
                    b.matrices.remove(*i);
                    b.colors.remove(*i);
                }
            }
            for hex in HERDS {
                let [cow, pig] = cow_and_pig(&on(&all, hex));
                let rest = match () {
                    () if label == at("pig", hex) => cow,
                    () if label == at("cow", hex) => pig,
                    () => continue,
                };
                let old = all.iter_mut().find(|b| b.label == rest.label);
                *old.expect("herd") = rest;
            }
        }
    } else {
        for (hex, _) in ROAD_HEXES {
            boxes.push((at("road", hex), batch_box(&on(&all, hex), cam)));
        }
        for (a, b, _) in road_links() {
            boxes.push((link(a, b), link_box(full, a, b, cam)));
        }
        if let Some(label) = dropped(&boxes) {
            if let Some((a, b, i)) = (road_links().into_iter()).find(|l| link(l.0, l.1) == label) {
                let mut cut = scene_map(full.view.width, full.view.height);
                prepare(&mut cut, scene);
                let (ia, ib) = (index(&cut, a), index(&cut, b));
                cut.hex_state[ia].road_mask &= !(1 << i);
                cut.hex_state[ib].road_mask &= !(1 << (i + 3));
                all = draw(&cut);
            }
            for ((q, r), _) in ROAD_HEXES {
                if label == at("road", (q, r)) {
                    all.retain(|b| !b.label.starts_with(&format!("improvement:{q},{r}#")));
                }
            }
        }
    }
    let json = serde_json::json!({ "mapObjects": true, "depositEra": 1, "roi": rois(&boxes) });
    (all, json)
}

fn link(a: Hex, b: Hex) -> String {
    format!("link@{},{}>{},{}", a.0, a.1, b.0, b.1)
}

/// Box of the middle half of the road between the centres of `a` and `b`: the
/// outer halves of the two arms, away from the nodes and other arms.
fn link_box(full: &fixture::FullMap, a: Hex, b: Hex, cam: &WebInitialCamera) -> [f64; 4] {
    let half = civ_renderer::models::improvements::droga::ROAD_ARM_WIDTH_RATIO * HEX_R / 2.0;
    let point = |h: Hex| {
        let top = civ_renderer::models::cities::renderer::terrain_top_y(
            civ_renderer::view::convert::terrain(full.terrain[index(full, h)]),
        );
        let (x, z) = axial_to_world(HexCoord::new(h.0, h.1), HEX_R);
        [x, top, z]
    };
    let (pa, pb) = (point(a), point(b));
    let (dx, dz) = (pb[0] - pa[0], pb[2] - pa[2]);
    let len = dx.hypot(dz);
    let mut out = None;
    for t in [0.25, 0.75] {
        for s in [-half, half] {
            let p = Vec3::new(
                pa[0] + dx * t - dz / len * s,
                pa[1] + (pb[1] - pa[1]) * t,
                pa[2] + dz * t + dx / len * s,
            );
            let [x, y] = project_to_pixel(p, cam, FRAME_W, FRAME_H).expect("link in frame");
            out = Some(out.map_or([x, y, x, y], |o| union_box(o, [x, y, x, y])));
        }
    }
    out.expect("link")
}

fn terraces_hexes() -> Vec<Hex> {
    let terraced = TERRACED.into_iter().chain([TERRACES_LATER]);
    terraced.chain(BARE_HILLS).collect()
}

/// The terrain of `terraces`: no hill solid under the terraces.
/// `WEB_COMPARE_KEEP_DECOR=terraces@q,r`: the solid stays on that hex.
pub fn terraces_ground(
    terrain: &mut civ_renderer::session_map::SessionTerrain,
    full: &fixture::FullMap,
    detail: MapDetailQuality,
) {
    let keep = env_label("WEB_COMPARE_KEEP_DECOR");
    let kept = |h: Hex| keep.as_deref() == Some(&at("terraces", h));
    let known = TERRACED.into_iter().chain([TERRACES_LATER]).any(kept);
    assert!(
        keep.is_none() || known,
        "WEB_COMPARE_KEEP_DECOR: terraces@q,r"
    );
    if let Some(h) = TERRACED.into_iter().find(|&h| kept(h)) {
        let mut wrong = scene_map(full.view.width, full.view.height);
        prepare(&mut wrong, TERRACES);
        let i = index(&wrong, h);
        wrong.hex_state[i].terraces = false;
        let compact = fixture::compact(&wrong).compact;
        *terrain = build_session_terrain(&compact, detail).expect("compact map");
    }
    let mut hidden = std::collections::HashSet::new();
    for (h, d) in full.view.hexes.iter().zip(&full.hex_state) {
        let hex = (h.coord.q, h.coord.r);
        if (d.terraces || hex == TERRACES_LATER) && !kept(hex) {
            hidden.insert(HexCoord::new(hex.0, hex.1));
        }
    }
    terrain.scene.set_decor_hidden(&hidden);
}

/// The `terraces` scene. `ground` = the terrain batches: the bare hill of the
/// negative test (`hill@q,r`) is taken out of them.
pub fn terraces_scene(
    full: &fixture::FullMap,
    terrain: &TerrainScene,
    cam: &WebInitialCamera,
    ground: &mut [MeshBatch],
) -> (Vec<MeshBatch>, serde_json::Value) {
    let mut built = scene_map(full.view.width, full.view.height);
    prepare(&mut built, TERRACES);
    let i = index(&built, TERRACES_LATER);
    build_terraces(&mut built.hex_state[i]);
    let compact = fixture::compact(&built).compact;
    let fog = session_fog_sets(&compact, false).expect("fog off");
    let mut all = map_object_scene_batches(&built, &compact, &fog);
    let mut boxes = Boxes::new();
    for hex in TERRACED.into_iter().chain([TERRACES_LATER]) {
        boxes.push((at("terraces", hex), batch_box(&on(&all, hex), cam)));
    }
    let mut hills = Vec::new();
    for hex in BARE_HILLS {
        let m = (terrain.wzgorze.iter())
            .find_map(|l| {
                let i = l.hexes.iter().position(|h| (h.q, h.r) == hex)?;
                Some(l.matrices[i])
            })
            .expect("hill solid");
        let own: Vec<_> = (ground.iter())
            .filter(|b| b.label.starts_with("solid:") && b.matrices.contains(&m))
            .map(|b| MeshBatch {
                matrices: vec![m],
                ..b.clone()
            })
            .collect();
        boxes.push((at("hill", hex), batch_box(&own, cam)));
        hills.push((at("hill", hex), m));
    }
    if let Some(label) = dropped(&boxes) {
        for hex in TERRACED.into_iter().chain([TERRACES_LATER]) {
            if label == at("terraces", hex) {
                let prefix = format!("improvement:{},{}#", hex.0, hex.1);
                all.retain(|b| !b.label.starts_with(&prefix));
            }
        }
        if let Some((_, m)) = hills.iter().find(|h| h.0 == label) {
            for b in ground.iter_mut().filter(|b| b.label.starts_with("solid:")) {
                if let Some(i) = b.matrices.iter().position(|x| x == m) {
                    b.matrices[i] = [0.0; 16];
                }
            }
        }
    }
    let json = serde_json::json!({
        "mapObjects": true,
        "depositEra": 1,
        "terracesBuilt": hex_strings(&[TERRACES_LATER]),
        "roi": rois(&boxes),
    });
    (all, json)
}

/// The `unit_plates` scene. The ROIs are exact boxes without the terrain around
/// them: the plate (`plate@q,r`), its half with an empty movement bar
/// (`trough@q,r`) and the frame and ground of the power box left of its digit
/// (`power@q,r`, boxes of one digit). The digits have no ROI: `"Segoe UI"` is
/// another font on each machine (README, "Fonts").
pub fn plates_scene(
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let vitals = |u: &PlateUnit| vm::StackVitalsDto {
        ruch_left: u.2,
        ruch_max: 2.0,
        hp: u.3,
        hp_max: 20.0,
        field_power_m: u.4,
        count: 2,
        armor_badge_level: 0,
        soft_badge_level: 0,
        veteran_level: 0,
        veteran_stars: 0,
        has_commander: false,
    };
    let dtos: Vec<_> = (PLATE_UNITS.iter())
        .map(|&((id, owner), (q, r), ..)| {
            unit_dto(&(id, owner, 2.0, 2.0, "Wojownik", "maczuga"), q, r)
        })
        .collect();
    let stack = vm::StackViewDto {
        visible_ids: dtos.iter().map(|d| d.id).collect(),
        badge_by_rep_id: Vec::new(),
        starving_rep_ids: Vec::new(),
        gold_deficit_rep_ids: Vec::new(),
        vitals_by_rep_id: (dtos.iter().zip(&PLATE_UNITS))
            .map(|(d, u)| (d.id, vitals(u)))
            .collect(),
    };
    let mut units = SessionObjects::new(compact).expect("objects").units;
    units.sync(&dtos, Some(&stack)).expect("sync");
    let mut plates = unit_plate_batches(&units);
    let mut boxes = Boxes::new();
    // The parts of the power box: its frame (order 14) and digits (15).
    let power = |b: &MeshBatch| b.render_order >= 14;
    for ((id, _), hex, moves, _, digits) in PLATE_UNITS {
        let prefix = format!("plate:{id}/");
        let own = plates.iter().filter(|b| b.label.starts_with(&prefix));
        let (top, base): (Vec<_>, Vec<_>) = own.cloned().partition(power);
        assert_eq!(top.len(), 1 + digits.to_string().len(), "frame and digits");
        let plate = batch_box(&base, cam);
        boxes.push((at("plate", hex), plate));
        if moves == 0.0 {
            let divider = base.iter().find(|b| b.render_order == 13);
            let y = batch_box(&[divider.expect("divider").clone()], cam)[1];
            boxes.push((at("trough", hex), [plate[0], plate[1], plate[2], y]));
        }
        if let [frame, digit] = &top[..] {
            let (f, d) = (
                batch_box(from_ref(frame), cam),
                batch_box(from_ref(digit), cam),
            );
            boxes.push((at("power", hex), [f[0], f[1], d[0], f[3]]));
        }
    }
    let tight: Vec<_> = (boxes.iter())
        .map(|(l, b)| {
            let (x, y) = (b[0].ceil(), b[1].ceil());
            let (w, h) = (b[2].floor() - x, b[3].floor() - y);
            assert!(w >= 8.0 && h >= 8.0, "{l}: {w} x {h} px");
            serde_json::json!({ "label": l, "x": x, "y": y, "w": w, "h": h })
        })
        .collect();
    rois(&boxes);
    if let Some(label) = dropped(&boxes) {
        for ((id, _), hex, ..) in PLATE_UNITS {
            let prefix = format!("plate:{id}/");
            plates.retain(|b| {
                let gone = |kind| label == at(kind, hex);
                let part = if power(b) {
                    gone("power")
                } else {
                    gone("plate") || gone("trough")
                };
                !(b.label.starts_with(&prefix) && part)
            });
        }
    }
    if std::env::var_os("WEB_COMPARE_UNLIT_PLATES").is_some() {
        report("WEB COMPARE: negative test, plates without the light of the scene");
        for b in &mut plates {
            b.material.shading = Shading::Unlit;
        }
    }
    let json = serde_json::json!({
        "units": PLATE_UNITS.map(|((id, owner), (q, r), ..)| serde_json::json!({
            "id": id.to_string(), "ownerId": owner, "typeId": "Wojownik",
            "category": "maczuga", "q": q, "r": r, "ruch": 2, "ruchLeft": 2, "hp": 10
        })),
        "stack": {
            "visibleIds": PLATE_UNITS.map(|u| u.0 .0.to_string()),
            "badgeByRepId": [], "starvingRepIds": [], "goldDeficitRepIds": [],
            "vitalsByRepId": PLATE_UNITS.map(|u| (u.0 .0.to_string(), vitals(&u))),
        },
        "roi": tight,
    });
    let mut out = unit_batches(&units);
    out.extend(plates);
    (out, json)
}
