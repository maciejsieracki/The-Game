//! Scenes of R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231: one colour and one
//! height ROI per terrain kind (`TerenBazowy`, the polar one included).
//!
//! - `terrain_flat`: meadow, plains, desert and polar hexes, each alone in deep
//!   sea;
//! - `terrain_relief`: a hill and a mountain alone in deep sea;
//! - `terrain_water`: a shallow and a deep sea hex, each ringed by polar land.
//!
//! `color@<kind>` is a rectangle inside one face: the top of a flat or water
//! hex, the front sides of a hill or mountain prism (their top is under the
//! solid). `solid@<kind>` (hill and mountain only) is a rectangle that the
//! front faces of the solid cover in full, so it judges the colour of the solid.
//!
//! `height@<kind>` is a rectangle around the middle of the back left edge of the
//! hex at the nominal surface top. On every kind but the hill that edge is the
//! edge of the prism, against the sea (land) or against the walls of the land
//! ring (water). On the hill the solid covers that edge: the rectangle lies on
//! the summit of the solid, so a height error of the hill prism alone does not
//! move it (`color@wzgorza` and the exact prism comparison judge that one). No
//! ROI touches the overlap of two prisms of different terrain at one height.
//! Every ROI has `cloudMask: false`: `compare.mjs` would take the light grey
//! polar land for a cloud and drop the dark Rust pixels on it ([`scene`] keeps
//! the sky clouds off the ROIs).
//!
//! `scene.json` also carries what the Rust frame drew on each test hex
//! (`terrainPrisms`: surface top and colour; `terrainSolids`: instance matrix
//! and the position and colour of every triangle corner) and the kinds of all
//! three scenes (`terrainKinds`); `checkTerrainKinds` of `entry.ts` compares
//! them with the web.
//!
//! Negative tests, `WEB_COMPARE_TERRAIN=<mode>:<kind>[=<value>]` (the web side
//! is unchanged):
//! - `color:<kind>=<other>`: the colour of `<other>` on the hex of `<kind>`
//!   (prism and coast only);
//! - `solid:<kind>=<r>,<g>,<b>`: the vertex colours of the hill or mountain
//!   solid multiplied by these factors;
//! - `height:<kind>=<dy>`: the hex raised by `<dy>` world units;
//! - `patch:<kind>=<scale>`: a dark deep sea hexagon, `<scale>` times the hex,
//!   on top of the flat land hex of `<kind>` (wrong colour on part of a face);
//! - `swap:<kind>=<other>`: the Rust map has `<other>` on that hex;
//! - `drop:<kind>`: no ROI of `<kind>` (the completeness check must fail).
//!
//! `WEB_COMPARE_TERRAIN_ROI_ONLY=1` leaves `terrainPrisms` and `terrainSolids`
//! out of `scene.json`, so a wrong colour or height is judged by the ROIs alone.

use super::models::{index, Hex};
use super::*;
use civ_renderer::session_map::SessionTerrain;
use civ_renderer::terrain::{InstanceLayer, TerrainScene};

const FLAT: &str = "terrain_flat";
const RELIEF: &str = "terrain_relief";
const WATER: &str = "terrain_water";

pub const SCENES: [&str; 3] = [FLAT, RELIEF, WATER];

const KINDS: [vm::Terrain; 8] = [
    Laka,
    Rownina,
    Wzgorza,
    Gory,
    PlytkieMorze,
    Morze,
    Pustynia,
    Polarny,
];

/// Camera distance relative to `object_camera`.
pub const ZOOM: f64 = 0.48;

pub const ENV: &str = "WEB_COMPARE_TERRAIN";
const ENV_ROI_ONLY: &str = "WEB_COMPARE_TERRAIN_ROI_ONLY";

use vm::Terrain::{Gory, Laka, Morze, PlytkieMorze, Polarny, Pustynia, Rownina, Wzgorza};

/// `(ground of the whole map, test hexes)`.
fn layout(scene: &str) -> Option<(vm::Terrain, &'static [(Hex, vm::Terrain)])> {
    match scene {
        FLAT => Some((
            Morze,
            &[
                ((10, 7), Rownina),
                ((13, 7), Polarny),
                ((9, 9), Laka),
                ((12, 9), Pustynia),
            ],
        )),
        RELIEF => Some((Morze, &[((10, 8), Wzgorza), ((13, 8), Gory)])),
        WATER => Some((Polarny, &[((10, 8), PlytkieMorze), ((13, 8), Morze)])),
        _ => None,
    }
}

pub fn draws(scene: &str) -> bool {
    layout(scene).is_some()
}

pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    layout(scene).map(|(_, hexes)| hexes.iter().map(|h| h.0).collect())
}

/// The web string of a terrain kind. The match is exhaustive: a new variant
/// does not compile until it is named here and in [`Terrain::ALL`].
const fn kind_id(t: vm::Terrain) -> &'static str {
    match t {
        Laka => "laka",
        Rownina => "rownina",
        Wzgorza => "wzgorza",
        Gory => "gory",
        PlytkieMorze => "plytkie_morze",
        Morze => "morze",
        Pustynia => "pustynia",
        Polarny => "polarny",
    }
}

fn kind_of(id: &str) -> vm::Terrain {
    KINDS
        .into_iter()
        .find(|&t| kind_id(t) == id)
        .unwrap_or_else(|| panic!("{ENV}: unknown terrain kind {id:?}"))
}

/// The renderer terrain of a kind.
fn pick_terrain(t: vm::Terrain) -> Terrain {
    Terrain::from_web_id(kind_id(t)).expect("renderer terrain")
}

/// One negative test.
enum Defect {
    Color(vm::Terrain, vm::Terrain),
    Solid(vm::Terrain, [f32; 3]),
    Height(vm::Terrain, f64),
    Patch(vm::Terrain, f32),
    Swap(vm::Terrain, vm::Terrain),
    Drop(vm::Terrain),
}

fn defect() -> Option<Defect> {
    let v = models::env_label(ENV)?;
    let (mode, rest) = v.split_once(':').expect("<mode>:<kind>[=<value>]");
    let (kind, value) = rest.split_once('=').unwrap_or((rest, ""));
    let kind = kind_of(kind);
    Some(match mode {
        "color" => Defect::Color(kind, kind_of(value)),
        "solid" => {
            assert!(has_solid(kind), "{ENV}: {rest:?} has no solid");
            let factor: Vec<f32> = value
                .split(',')
                .map(|f| f.parse().expect("colour factor"))
                .collect();
            Defect::Solid(kind, factor.try_into().expect("<r>,<g>,<b>"))
        }
        "height" => Defect::Height(kind, value.parse().expect("height offset")),
        "patch" => {
            assert!(
                pick_terrain(kind).is_dry_land() && !has_solid(kind),
                "{ENV}: {rest:?} is not a flat land hex"
            );
            Defect::Patch(kind, value.parse().expect("patch scale"))
        }
        "swap" => Defect::Swap(kind, kind_of(value)),
        "drop" => Defect::Drop(kind),
        _ => panic!("{ENV}: unknown mode {mode:?}"),
    })
}

fn set(full: &mut fixture::FullMap, hex: Hex, t: vm::Terrain) {
    let i = index(full, hex);
    full.terrain[i] = t;
    full.view.hexes[i].teren_bazowy = t;
}

/// The whole map of both sides: one ground, no rivers, no objects, the test
/// hexes on it.
pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    let Some((ground, hexes)) = layout(scene) else {
        return;
    };
    for i in 0..full.view.hexes.len() {
        let c = full.view.hexes[i].coord;
        set(full, (c.q, c.r), ground);
        full.view.hexes[i].rzeka_krawedzie.clear();
        full.hex_state[i] = civ_renderer::session_map::default_hex_state();
    }
    full.view.rivers.clear();
    full.view.river_render_paths.clear();
    for &(hex, t) in hexes {
        set(full, hex, t);
    }
}

/// The test hex of `kind` in this scene.
fn hex_of_kind(scene: &str, kind: vm::Terrain) -> Option<Hex> {
    let (_, hexes) = layout(scene)?;
    hexes.iter().find(|h| h.1 == kind).map(|h| h.0)
}

/// Calls `f` for every instance of `hex` in one layer.
fn each_at(layer: &mut InstanceLayer, hex: Hex, mut f: impl FnMut(&mut InstanceLayer, usize)) {
    let at = HexCoord::new(hex.0, hex.1);
    for k in 0..layer.hexes.len() {
        if layer.hexes[k] == at {
            f(layer, k);
        }
    }
}

/// `(material, instance colour)` of the prism of `hex`.
fn prism_color(terrain: &TerrainScene, hex: Hex) -> ([f64; 3], [f32; 3]) {
    let at = HexCoord::new(hex.0, hex.1);
    terrain
        .prisms
        .iter()
        .find_map(|(_, l)| {
            let k = l.hexes.iter().position(|&h| h == at)?;
            Some((l.material_color, l.colors[k]))
        })
        .expect("prism of the hex")
}

/// How far the top of the `patch:` hexagon stands above the surface of its hex.
const PATCH_LIFT: f32 = 0.02;

/// `WEB_COMPARE_TERRAIN=patch:<kind>=<scale>`: a copy of one deep sea prism,
/// `scale` times as wide, with its top just above the hex of `kind`. The copy
/// keeps the hex of its source, so the exact prism comparison does not see it
/// and the ROIs alone judge.
fn add_patch(terrain: &mut TerrainScene, hex: Hex, kind: vm::Terrain, scale: f32) {
    let (x, z) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
    let (_, layer) = terrain
        .prisms
        .iter_mut()
        .find(|(t, _)| *t == Terrain::Morze)
        .expect("deep sea prisms");
    let top = layer
        .geometry
        .positions
        .as_chunks::<3>()
        .0
        .iter()
        .map(|p| p[1])
        .fold(f32::MIN, f32::max);
    let mut m = layer.matrices[0];
    for i in [0, 1, 2, 8, 9, 10] {
        m[i] *= scale;
    }
    #[allow(clippy::cast_possible_truncation)]
    {
        m[12] = x as f32;
        m[13] = surface_top(kind) as f32 + PATCH_LIFT - m[5] * top;
        m[14] = z as f32;
    }
    let (color, at) = (layer.colors[0], layer.hexes[0]);
    layer.matrices.push(m);
    layer.colors.push(color);
    layer.hexes.push(at);
}

/// The terrain of the Rust frame: `terrain` of the map of both sides, broken
/// by `WEB_COMPARE_TERRAIN` when set.
pub fn rust_terrain(
    full: &fixture::FullMap,
    scene: &str,
    terrain: SessionTerrain,
    detail: MapDetailQuality,
) -> (SessionTerrain, fixture::Compact) {
    let build = |scene: &str, hex: Hex, t: vm::Terrain| {
        let mut wrong = scene_map(full.view.width, full.view.height);
        prepare(&mut wrong, scene);
        set(&mut wrong, hex, t);
        fixture::compact(&wrong)
    };
    let mut terrain = terrain;
    let compact = fixture::compact(full);
    let hex_of = |kind| hex_of_kind(scene, kind).expect("kind of this scene");
    match defect() {
        // `solid` breaks the draw batches, see [`break_solids`].
        None | Some(Defect::Drop(_) | Defect::Solid(..)) => (terrain, compact),
        Some(Defect::Swap(kind, other)) => {
            let wrong = build(scene, hex_of(kind), other);
            let t = build_session_terrain(&wrong.compact, detail).expect("compact map");
            (t, wrong)
        }
        Some(Defect::Color(kind, other)) => {
            let hex = hex_of(kind);
            let wrong = build(scene, hex, other);
            let wrong = build_session_terrain(&wrong.compact, detail).expect("compact map");
            let (material, color) = prism_color(&wrong.scene, hex);
            for (_, layer) in &mut terrain.scene.prisms {
                each_at(layer, hex, |l, k| {
                    l.material_color = material;
                    l.colors[k] = color;
                });
            }
            for (_, layer) in &mut terrain.scene.coast {
                each_at(layer, hex, |l, k| {
                    l.material_color = material;
                    l.colors[k] = color;
                });
            }
            (terrain, compact)
        }
        Some(Defect::Patch(kind, scale)) => {
            add_patch(&mut terrain.scene, hex_of(kind), kind, scale);
            (terrain, compact)
        }
        Some(Defect::Height(kind, dy)) => {
            let hex = hex_of(kind);
            #[allow(clippy::cast_possible_truncation)]
            let dy = dy as f32;
            let s = &mut terrain.scene;
            let layers = s.prisms.iter_mut().map(|(_, l)| l);
            for layer in layers.chain(s.coast.iter_mut().map(|(_, l)| l)) {
                each_at(layer, hex, |l, k| l.matrices[k][13] += dy);
            }
            let at = HexCoord::new(hex.0, hex.1);
            for solid in s.gora.iter_mut().chain(s.wzgorze.iter_mut()) {
                for (m, h) in solid.matrices.iter_mut().zip(&solid.hexes) {
                    if *h == at {
                        m[13] += dy;
                    }
                }
            }
            (terrain, compact)
        }
    }
}

/// The kinds drawn with a relief solid on the prism (`scene.ts:2414-2478`).
const fn has_solid(kind: vm::Terrain) -> bool {
    matches!(kind, Wzgorza | Gory)
}

/// `(batch, instance)` of the hill or mountain solid of `hex`.
fn solid_instance(
    terrain: &TerrainScene,
    batches: &[MeshBatch],
    hex: Hex,
) -> Option<(usize, usize)> {
    let at = HexCoord::new(hex.0, hex.1);
    let gora = terrain.gora.iter().map(|l| ("gora", l));
    let wzgorze = terrain.wzgorze.iter().map(|l| ("wzgorze", l));
    let (label, k) = gora.chain(wzgorze).find_map(|(name, l)| {
        let k = l.hexes.iter().position(|&h| h == at)?;
        Some((format!("solid:{name}{}", l.variant), k))
    })?;
    let batch = batches.iter().position(|b| b.label == label);
    Some((batch.expect("batch of the solid"), k))
}

/// `WEB_COMPARE_TERRAIN=solid:<kind>=<r>,<g>,<b>`: the vertex colours of the
/// draw batch of that solid multiplied by the factors.
pub fn break_solids(scene: &str, terrain: &TerrainScene, batches: &mut [MeshBatch]) {
    let Some(Defect::Solid(kind, factor)) = defect() else {
        return;
    };
    let hex = hex_of_kind(scene, kind).expect("kind of this scene");
    let (b, _) = solid_instance(terrain, batches, hex).expect("solid of the hex");
    for (i, c) in batches[b].vertex_colors.iter_mut().enumerate() {
        *c *= factor[i % 3];
    }
}

/// The nominal top of the surface of `kind` (`vis.height + vis.yOffset` on land,
/// `seaSurfaceY` on water, `scene.ts:2257-2265`).
fn surface_top(kind: vm::Terrain) -> f64 {
    let t = pick_terrain(kind);
    if t.is_dry_land() {
        t.top_y()
    } else {
        Terrain::Morze.top_y()
    }
}

/// Half sizes of the ROIs in pixels.
const HEIGHT_HALF: [f64; 2] = [12.0, 8.0];
const SOLID_HALF: [usize; 2] = [12, 8];
/// Pixels around a `solid@` ROI that the solid must cover too.
const SOLID_MARGIN: usize = 2;

fn pixel(cam: &WebInitialCamera, x: f64, y: f64, z: f64) -> [f64; 2] {
    project_to_pixel(Vec3::new(x, y, z), cam, FRAME_W, FRAME_H).expect("in frame")
}

fn bounds(points: &[[f64; 2]]) -> [f64; 4] {
    points
        .iter()
        .fold([f64::MAX, f64::MAX, f64::MIN, f64::MIN], |b, p| {
            [
                b[0].min(p[0]),
                b[1].min(p[1]),
                b[2].max(p[0]),
                b[3].max(p[1]),
            ]
        })
}

/// `color@<kind>`: inside the top face, or inside the two front sides of a hill
/// or mountain prism.
fn color_box(cam: &WebInitialCamera, hex: Hex, kind: vm::Terrain) -> [f64; 4] {
    let (cx, cz) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
    let top = surface_top(kind);
    if matches!(kind, Wzgorza | Gory) {
        // Front vertex at `z + R`; the sides fall towards it from both side
        // vertices.
        let p = |dx: f64, y: f64| {
            let dz = 1.0 - dx.abs() * 0.577;
            pixel(cam, cx + dx, y, cz + dz * HEX_R)
        };
        let sea = Terrain::Morze.top_y();
        let (hi, lo) = (top - 0.04, sea + 0.04);
        bounds(&[p(-0.3, hi), p(0.3, hi), p(-0.3, lo), p(0.3, lo)])
    } else {
        let p = |dx: f64, dz: f64| pixel(cam, cx + dx, top, cz + dz);
        bounds(&[p(-0.4, -0.35), p(0.4, -0.35), p(-0.4, 0.35), p(0.4, 0.35)])
    }
}

/// `height@<kind>`: around the middle of the back left edge of the hex at the
/// nominal surface top. The edge of the prism crosses it on every kind but the
/// hill, where the solid covers the edge and the rectangle lies on its summit
/// (module docs).
fn height_box(cam: &WebInitialCamera, hex: Hex, kind: vm::Terrain) -> [f64; 4] {
    let (cx, cz) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
    // Halfway from the back vertex `(0, -R)` to the left one `(-R·√3/2, -R/2)`.
    let p = pixel(
        cam,
        cx - HEX_R * 0.433,
        surface_top(kind),
        cz - HEX_R * 0.75,
    );
    [
        p[0] - HEIGHT_HALF[0],
        p[1] - HEIGHT_HALF[1],
        p[0] + HEIGHT_HALF[0],
        p[1] + HEIGHT_HALF[1],
    ]
}

/// The terrain of the frame of `scene`, without any negative test.
fn scene_terrain(scene: &str) -> SessionTerrain {
    let mut full = scene_map(MAP_W, MAP_H);
    prepare(&mut full, scene);
    let compact = fixture::compact(&full);
    build_session_terrain(&compact.compact, MapDetailQuality::Medium).expect("compact map")
}

/// `solid@<kind>`: the rectangle of [`SOLID_HALF`], nearest to the middle of
/// the solid on screen, in which every pixel (and [`SOLID_MARGIN`] around it)
/// lies on a front face of the solid of `hex`.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)] // pixels of the frame
fn solid_box(cam: &WebInitialCamera, terrain: &SessionTerrain, hex: Hex) -> [f64; 4] {
    let batches = session_map_batches(terrain).0;
    let (b, k) = solid_instance(&terrain.scene, &batches, hex).expect("solid of the hex");
    let batch = &batches[b];
    let m = batch.matrices[k].map(f64::from);
    let screen: Vec<[f64; 2]> = batch
        .positions
        .as_chunks::<3>()
        .0
        .iter()
        .map(|p| {
            let v = [f64::from(p[0]), f64::from(p[1]), f64::from(p[2])];
            let at = |r: usize| m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r];
            pixel(cam, at(0), at(1), at(2))
        })
        .collect();
    let (w, h) = (FRAME_W as usize, FRAME_H as usize);
    let mut covered = vec![false; w * h];
    for t in batch.indices.as_chunks::<3>().0 {
        let [a, b, c] = [t[0], t[1], t[2]].map(|i| screen[i as usize]);
        let edge = |p: [f64; 2], q: [f64; 2], x: f64, y: f64| {
            (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
        };
        // Front faces are counter-clockwise with y up, so negative with y down.
        if edge(a, b, c[0], c[1]) >= 0.0 {
            continue;
        }
        let bb = bounds(&[a, b, c]);
        for y in bb[1].max(0.0) as usize..(bb[3].ceil().max(0.0) as usize).min(h) {
            for x in bb[0].max(0.0) as usize..(bb[2].ceil().max(0.0) as usize).min(w) {
                let (px, py) = (x as f64 + 0.5, y as f64 + 0.5);
                if [(a, b), (b, c), (c, a)]
                    .iter()
                    .all(|&(p, q)| edge(p, q, px, py) <= 0.0)
                {
                    covered[y * w + x] = true;
                }
            }
        }
    }
    let all = bounds(&screen);
    let middle = [(all[0] + all[2]) / 2.0, (all[1] + all[3]) / 2.0];
    let [rw, rh] = [2 * SOLID_HALF[0], 2 * SOLID_HALF[1]];
    let m = SOLID_MARGIN;
    let mut best: Option<(f64, [f64; 4])> = None;
    for y0 in m..h - rh - m {
        for x0 in m..w - rw - m {
            let (cx, cy) = ((x0 + SOLID_HALF[0]) as f64, (y0 + SOLID_HALF[1]) as f64);
            let d = (cx - middle[0]).hypot(cy - middle[1]);
            let nearer = best.is_none_or(|(bd, _)| d < bd);
            if nearer
                && (y0 - m..y0 + rh + m).all(|y| (x0 - m..x0 + rw + m).all(|x| covered[y * w + x]))
            {
                let b = [x0, y0, x0 + rw, y0 + rh].map(|v| v as f64);
                best = Some((d, b));
            }
        }
    }
    best.expect("a rectangle on the solid").1
}

fn roi(label: String, b: [f64; 4]) -> serde_json::Value {
    let (x0, y0) = (b[0].round(), b[1].round());
    let (w, h) = ((b[2].round() - x0).max(10.0), (b[3].round() - y0).max(10.0));
    assert!(
        x0 >= 0.0 && y0 >= 0.0 && x0 + w <= f64::from(FRAME_W) && y0 + h <= f64::from(FRAME_H),
        "{label} inside the frame: {b:?}"
    );
    // `cloudMask: false`: see the module docs.
    serde_json::json!({ "label": label, "x": x0, "y": y0, "w": w, "h": h, "cloudMask": false })
}

/// The ROIs of one scene: `color@<kind>` and `height@<kind>` for every test
/// hex, and `solid@<kind>` for the hill and the mountain.
fn scene_rois(scene: &str, cam: &WebInitialCamera) -> Vec<(vm::Terrain, serde_json::Value)> {
    let (_, hexes) = layout(scene).expect("terrain scene");
    let terrain = scene_terrain(scene);
    hexes
        .iter()
        .flat_map(|&(hex, kind)| {
            let id = kind_id(kind);
            let mut rois = vec![
                (kind, roi(format!("color@{id}"), color_box(cam, hex, kind))),
                (
                    kind,
                    roi(format!("height@{id}"), height_box(cam, hex, kind)),
                ),
            ];
            if has_solid(kind) {
                let b = solid_box(cam, &terrain, hex);
                rois.push((kind, roi(format!("solid@{id}"), b)));
            }
            rois
        })
        .collect()
}

/// The labels of the ROIs of all three scenes, without those of `dropped`.
fn all_labels(dropped: Option<vm::Terrain>) -> Vec<String> {
    SCENES
        .iter()
        .flat_map(|s| scene_rois(s, &scene_camera(s)))
        .filter(|(k, _)| Some(*k) != dropped)
        .map(|(_, r)| r["label"].as_str().expect("label").to_owned())
        .collect()
}

/// The kinds of [`Terrain::ALL`] without a `color@` or a `height@` ROI among
/// `labels`, or, with a relief solid, without a `solid@` ROI.
fn missing_kinds(labels: &[String]) -> Vec<&'static str> {
    Terrain::ALL
        .into_iter()
        .filter_map(|t| {
            let kind = KINDS.into_iter().find(|&k| pick_terrain(k) == t);
            let kind = kind.expect("view model kind of every renderer kind");
            let id = kind_id(kind);
            let has = |part: &str| labels.contains(&format!("{part}@{id}"));
            let solid = !has_solid(kind) || has("solid");
            (!has("color") || !has("height") || !solid).then_some(id)
        })
        .collect()
}

/// The camera of a scene, the same as `web_compare_scene_exports_rust_frame_and_map`.
fn scene_camera(scene: &str) -> WebInitialCamera {
    let focus = focus(scene).expect("terrain scene");
    let (mut cam, _) = object_camera(MAP_W, MAP_H, &focus);
    cam.cam_dist *= ZOOM;
    cam
}

#[test]
fn every_terrain_kind_has_a_colour_and_a_height_roi() {
    // Hill and mountain: a `solid@` ROI as well (`missing_kinds`).
    let missing = missing_kinds(&all_labels(None));
    assert!(missing.is_empty(), "terrain kinds without ROI: {missing:?}");
    for name in SCENES {
        assert!(super::SCENES.contains(&name), "{name} in the scene list");
        for (_, r) in scene_rois(name, &scene_camera(name)) {
            assert_eq!(
                r["cloudMask"], false,
                "{} is judged on every pixel",
                r["label"]
            );
        }
    }
}

#[test]
fn a_terrain_kind_without_roi_is_reported_missing() {
    for t in [Polarny, Morze] {
        assert_eq!(missing_kinds(&all_labels(Some(t))), [kind_id(t)]);
    }
    for t in [Wzgorza, Gory] {
        let mut labels = all_labels(None);
        labels.retain(|l| *l != format!("solid@{}", kind_id(t)));
        assert_eq!(missing_kinds(&labels), [kind_id(t)]);
    }
}

/// The ROIs and the frame json of a terrain scene. `terrain` and `batches` are
/// what the Rust frame draws, `sky` its sky clouds.
pub fn scene(
    scene: &str,
    terrain: &TerrainScene,
    batches: &[MeshBatch],
    sky: &[MeshBatch],
    cam: &WebInitialCamera,
) -> serde_json::Value {
    let drop = match defect() {
        Some(Defect::Drop(k)) => Some(k),
        _ => None,
    };
    let rois: Vec<serde_json::Value> = scene_rois(scene, cam)
        .into_iter()
        .filter(|(k, _)| Some(*k) != drop)
        .map(|(_, r)| r)
        .collect();
    // No cloud in front of a ROI: the ROI would judge the cloud.
    for (_, _, c) in visible_clouds(sky, cam) {
        for r in &rois {
            let f = |k: &str| r[k].as_f64().expect("roi field");
            let apart = c[2] <= f("x")
                || c[0] >= f("x") + f("w")
                || c[3] <= f("y")
                || c[1] >= f("y") + f("h");
            assert!(apart, "cloud {c:?} over {}", r["label"]);
        }
    }
    let (_, hexes) = layout(scene).expect("terrain scene");
    let test_hexes: Vec<serde_json::Value> = hexes
        .iter()
        .map(|&((q, r), kind)| serde_json::json!({ "q": q, "r": r, "kind": kind_id(kind) }))
        .collect();
    let missing = missing_kinds(&all_labels(drop));
    let covered: Vec<&str> = KINDS
        .into_iter()
        .map(kind_id)
        .filter(|id| !missing.contains(id))
        .collect();
    let mut json = serde_json::json!({
        "roi": rois,
        "terrainKinds": covered,
        "terrainHexes": test_hexes,
    });
    if std::env::var_os(ENV_ROI_ONLY).is_none() {
        let prisms: Vec<serde_json::Value> = hexes
            .iter()
            .map(|&(hex, _)| {
                let at = HexCoord::new(hex.0, hex.1);
                let (layer, k) = terrain
                    .prisms
                    .iter()
                    .find_map(|(_, l)| Some((l, l.hexes.iter().position(|&h| h == at)?)))
                    .expect("prism of the hex");
                let top = layer
                    .geometry
                    .positions
                    .as_chunks::<3>()
                    .0
                    .iter()
                    .map(|p| p[1])
                    .fold(f32::MIN, f32::max);
                let color: Vec<f64> = (0..3)
                    .map(|c| layer.material_color[c] * f64::from(layer.colors[k][c]))
                    .collect();
                serde_json::json!({
                    "q": hex.0, "r": hex.1,
                    "top": f64::from(layer.matrices[k][13]) + f64::from(top),
                    "color": color,
                })
            })
            .collect();
        json["terrainPrisms"] = prisms.into();
        let solids: Vec<serde_json::Value> = hexes
            .iter()
            .filter_map(|&(hex, _)| {
                let (b, k) = solid_instance(terrain, batches, hex)?;
                let batch = &batches[b];
                let corners = |data: &[f32], factor: [f32; 3]| -> Vec<f32> {
                    batch
                        .indices
                        .iter()
                        .flat_map(|&i| {
                            let i = i as usize;
                            [0, 1, 2].map(|c| data[3 * i + c] * factor[c])
                        })
                        .collect()
                };
                Some(serde_json::json!({
                    "q": hex.0, "r": hex.1,
                    "matrix": batch.matrices[k],
                    "positions": corners(&batch.positions, [1.0; 3]),
                    "colors": corners(&batch.vertex_colors, batch.colors[k]),
                }))
            })
            .collect();
        json["terrainSolids"] = solids.into();
    }
    json
}
