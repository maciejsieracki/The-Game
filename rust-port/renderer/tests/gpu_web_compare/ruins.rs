//! Scenes of R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230: the ruin of every
//! wonder model (`wonder_ruins`, `wonder_ruins_b`, `wonder_ruins_c`; the lists
//! are in `tests/wonder_ruin_sets/mod.rs`).
//!
//! The state is the one the game gives: `tools/web_compare/engine_inputs` (the
//! engine as a process) turns the placed wonders into `wonders[]` with the
//! `ruin` of the owner's era (`wonder_views_with_era`), first with every owner
//! in era 3 (standing wonders), then past the `absolut` of the wonders (era 7).
//! Both frames go through the path of the game window:
//! `view::WonderInputs` (`civColorFn` banners) → `WonderRenderer::sync` →
//! `gpu::WonderBatchCache`. The web computes `ruin` and the colours from the
//! same request with its own modules (`entry.ts`, `sc.ruins`).
//!
//! The data of the game never reaches era 7 (`tech.json` stops at era 3), so
//! this is the only way to see a ruin.
//!
//! Three ROIs per wonder: `ruin:<id>` around the model, `banner:<id>` around
//! the owner banner and `accent:<id>` on a coloured material of the body
//! ([`ACCENTS`]). The grey of the ruin hardly changes grey stone, so the body
//! as a whole (`ruin:`) stays inside the thresholds even when it keeps its
//! colours; the `accent:` ROI is what judges the body. `hamonga` is grey stone
//! only (no 8x8 window of it goes past MAE 4.1 when it keeps its colours,
//! threshold 8): no `accent:` ROI, its body is held by the data test
//! (`ruins_are_bit_identical_to_web`) and its banner by `banner:`.
//! Negative tests, each with a wonder id or `all` (the ROIs come from the correct frame):
//! - `WEB_COMPARE_DROP_LABEL=<id>`: the ruin is missing (also
//!   `WEB_COMPARE_DROP_OBJECT=1`, the first one);
//! - `WEB_COMPARE_KEEP_INTACT=<id>`: the standing wonder instead of the ruin;
//! - `WEB_COMPARE_KEEP_BODY=<id>`: the body keeps the standing colours, only
//!   the banner is grey;
//! - `WEB_COMPARE_SWAP_LABEL=<id>=<other>`: the ruin of another model
//!   (`all=next`: each shows the next one of the scene).

use super::models::{batch_box, env_label, rois, Boxes, Hex};
use super::ruin_sets::{OWNER_CIVS, RUIN_SETS};
use super::*;
use civ_renderer::gpu::WonderBatchCache;
use civ_renderer::models::wonders::{MaterialSlot, WonderRenderer};
use civ_renderer::scene::NodeKind;
use civ_renderer::view::WonderInputs;

/// Columns of the back row and its first hex; the front row is one row nearer
/// to the camera, half a column to the right, so a front model stands between
/// two back ones.
const COLUMNS: usize = 4;
const FIRST: Hex = (10, 7);

/// Camera distance relative to `object_camera`.
pub const ZOOM: f64 = 0.35;

/// The whole screen box of the mesh.
const WHOLE: [f64; 4] = [0.0, 0.0, 1.0, 1.0];

/// `(wonderId, material, part)` of the `accent:` ROIs: every wonder but
/// `hamonga`. The ROI is on the largest mesh (screen box) of the material;
/// `part` = `[x0, y0, x1, y1]` as fractions of that box, where only a part of
/// it shows the material (the arches of `koloseum` cover most of its arena) or
/// only a part changes enough in ruin (lit faces).
const ACCENTS: [(&str, MaterialSlot, [f64; 4]); 18] = [
    ("piramidy", MaterialSlot::Sand, [0.0, 0.25, 0.75, 0.8]),
    ("wielka_stela", MaterialSlot::Gold, WHOLE),
    ("wiszace_ogrody", MaterialSlot::Leaf, WHOLE),
    ("wyrocznia", MaterialSlot::Gold, WHOLE),
    ("roquepertuse", MaterialSlot::Thatch, WHOLE),
    ("stupa_sanchi", MaterialSlot::Gold, WHOLE),
    ("petra", MaterialSlot::Rock, WHOLE),
    ("kolos", MaterialSlot::Bronze, WHOLE),
    ("osada_aschaffenburg", MaterialSlot::Thatch, WHOLE),
    ("ziggurat", MaterialSlot::Mud, [0.4, 0.0, 0.6, 0.1]),
    ("mundo_perdido", MaterialSlot::Gold, WHOLE),
    ("terakotowa_armia", MaterialSlot::Clay, WHOLE),
    ("koloseum", MaterialSlot::Sand, [0.4, 0.25, 0.6, 0.5]),
    ("dur_sharrukin", MaterialSlot::Mud, [0.1, 0.0, 0.9, 0.5]),
    ("brama_narodow", MaterialSlot::Gold, WHOLE),
    ("palac_weiyang", MaterialSlot::Red, WHOLE),
    ("yerkapi", MaterialSlot::Earth, [0.7, 0.2, 0.8, 0.4]),
    ("posag_peruna", MaterialSlot::Wood, [0.1, 0.0, 0.9, 0.3]),
];

/// Era of every owner in the two frames: the last era of `tech.json`, then one
/// past the `absolut` 6 of every wonder.
const ERAS: [f64; 2] = [3.0, 7.0];

fn items(scene: &str) -> Option<&'static [(&'static str, u64)]> {
    RUIN_SETS
        .iter()
        .find(|(name, _)| *name == scene)
        .map(|(_, items)| *items)
}

pub fn draws(scene: &str) -> bool {
    items(scene).is_some()
}

fn hex_of(k: usize) -> Hex {
    let col = i32::try_from(k % COLUMNS).unwrap();
    (FIRST.0 + col, FIRST.1 + i32::try_from(k / COLUMNS).unwrap())
}

/// The hexes of the scene (camera target = their centroid).
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    items(scene).map(|i| (0..i.len()).map(hex_of).collect())
}

/// Bare meadow around the wonders, on the map of both sides.
pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    if !draws(scene) {
        return;
    }
    for r in FIRST.1 - 2..=FIRST.1 + 4 {
        for q in FIRST.0 - 3..=FIRST.0 + 5 {
            let i = usize::try_from(r * i32::try_from(full.view.width).unwrap() + q).unwrap();
            full.terrain[i] = vm::Terrain::Laka;
            full.view.hexes[i].teren_bazowy = vm::Terrain::Laka;
            full.hex_state[i] = civ_renderer::session_map::default_hex_state();
        }
    }
}

/// The `wonders[]` + `owners[]` of one engine frame as the game adapter reads
/// them.
fn inputs(owners: &[vm::OwnerViewDto], wonders: &[vm::PlacedWonderDto]) -> WonderInputs {
    WonderInputs::from_dto(owners, wonders).expect("wonder inputs")
}

/// The ids named by a negative variable (`all` = every one of the scene).
fn named(name: &str, items: &[(&str, u64)]) -> Vec<String> {
    let Some(v) = env_label(name) else {
        return Vec::new();
    };
    let ids: Vec<String> = items.iter().map(|i| i.0.to_owned()).collect();
    if v == "all" {
        return ids;
    }
    assert!(ids.contains(&v), "{name}: no {v} in this scene");
    vec![v]
}

/// The frame of the ruins with the defects of the negative tests.
fn broken(
    ruins: &[vm::PlacedWonderDto],
    items: &[(&str, u64)],
) -> (Vec<vm::PlacedWonderDto>, bool) {
    let mut drop = named("WEB_COMPARE_DROP_LABEL", items);
    if drop.is_empty() && std::env::var_os("WEB_COMPARE_DROP_OBJECT").is_some() {
        drop = vec![items[0].0.to_owned()];
    }
    let intact = named("WEB_COMPARE_KEEP_INTACT", items);
    let swap = env_label("WEB_COMPARE_SWAP_LABEL").map(|v| {
        let (id, other) = v.split_once('=').expect("<id>=<other id>");
        if id == "all" {
            assert_eq!(other, "next", "all=next");
            return (0..items.len())
                .map(|k| (items[k].0, items[(k + 1) % items.len()].0.to_owned()))
                .collect::<Vec<_>>();
        }
        let from = items
            .iter()
            .find(|i| i.0 == id)
            .expect("swapped id in the scene")
            .0;
        assert!(
            civ_renderer::models::wonders::WONDER_MODEL_IDS.contains(&other) && other != id,
            "another wonder model, not {other}"
        );
        vec![(from, other.to_owned())]
    });
    let changed = !drop.is_empty() || !intact.is_empty() || swap.is_some();
    let out = ruins
        .iter()
        .filter(|w| !drop.contains(&w.wonder_id))
        .cloned()
        .map(|mut w| {
            if intact.contains(&w.wonder_id) {
                w.ruin = false;
            }
            if let Some((_, other)) = swap.iter().flatten().find(|s| s.0 == w.wonder_id) {
                w.wonder_id.clone_from(other);
            }
            w
        })
        .collect();
    (out, changed)
}

/// `WEB_COMPARE_KEEP_BODY`: the body of the standing wonder under the banner
/// of the ruin, i.e. the frame of a port that greys the banner only. Geometry
/// is the same in both states, so a batch is swapped for the one of its label.
fn keep_body(
    out: &mut [MeshBatch],
    standing: &[MeshBatch],
    renderer: &WonderRenderer,
    ids: &[String],
) {
    for id in ids {
        let model = renderer
            .wonders()
            .iter()
            .find(|w| w.key.split('@').next() == Some(id.as_str()))
            .expect("ruin of the scene");
        let prefix = format!("wonder:{}#", model.key);
        let mut swapped = 0;
        for batch in out.iter_mut() {
            let Some(rest) = batch.label.strip_prefix(&prefix) else {
                continue;
            };
            let node: usize = rest.split('~').next().unwrap().parse().expect("node");
            if node + 2 >= model.model.nodes.len() {
                continue;
            }
            *batch = standing
                .iter()
                .find(|b| b.label == batch.label)
                .expect("the same mesh of the standing wonder")
                .clone();
            swapped += 1;
        }
        assert!(swapped > 0, "{id}: no body mesh");
    }
}

/// The wonders of the scene and its frame json.
pub fn scene(
    full: &fixture::FullMap,
    scene: &str,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let items = items(scene).expect("ruin scene");
    let placed: Vec<serde_json::Value> = items
        .iter()
        .enumerate()
        .map(|(k, &(id, owner))| {
            let (q, r) = hex_of(k);
            serde_json::json!({ "wonderId": id, "q": q, "r": r, "ownerId": owner })
        })
        .collect();
    let owners: Vec<serde_json::Value> = OWNER_CIVS
        .iter()
        .enumerate()
        .map(|(id, civ)| serde_json::json!({ "ownerId": id, "civ": civ }))
        .collect();
    let eras: Vec<serde_json::Value> = ERAS
        .iter()
        .map(|&era| {
            serde_json::Value::Object(
                (0..OWNER_CIVS.len())
                    .map(|id| (id.to_string(), era.into()))
                    .collect(),
            )
        })
        .collect();
    let mut request = serde_json::json!({ "placed": placed, "owners": owners, "eras": eras });
    let web = request.clone();
    request["kind"] = "wonders".into();
    let engine = engine_inputs(&request);
    let owner_dtos: Vec<vm::OwnerViewDto> = engine["colors"]
        .as_array()
        .expect("colors")
        .iter()
        .zip(OWNER_CIVS)
        .map(|(c, civ)| {
            serde_json::from_value(serde_json::json!({
                "ownerId": c["ownerId"], "color": c["color"], "civIconId": civ,
                "bronzeCiv": "grecja", "era": 1.0, "isCityState": false, "isBarbarian": false,
                "ringHex": null, "displayName": null, "mapOutlineKind": null,
                "capitalCityId": null, "relationToViewer": "self",
            }))
            .expect("owner dto")
        })
        .collect();
    let [standing, ruins]: [Vec<vm::PlacedWonderDto>; 2] =
        serde_json::from_value(engine["frames"].clone()).expect("wonders dto");
    assert!(
        standing.len() == items.len() && standing.iter().all(|w| !w.ruin),
        "the engine: standing wonders in era {}",
        ERAS[0]
    );
    assert!(
        ruins.len() == items.len() && ruins.iter().all(|w| w.ruin),
        "the engine: ruins in era {}",
        ERAS[1]
    );

    let width = i32::try_from(full.view.width).unwrap();
    let grid = || {
        (0..full.terrain.len()).map(|i| {
            let i32i = i32::try_from(i).unwrap();
            (
                HexCoord::new(i32i % width, i32i / width),
                civ_renderer::view::convert::terrain(full.terrain[i]),
            )
        })
    };
    // The game path: the standing wonders first, then the same renderer and
    // batch cache get the ruins.
    let play = |after: &[vm::PlacedWonderDto]| {
        let mut renderer = WonderRenderer::new(grid());
        let mut cache = WonderBatchCache::default();
        inputs(&owner_dtos, &standing).sync(&mut renderer);
        cache.batches(&renderer);
        inputs(&owner_dtos, after).sync(&mut renderer);
        // The window list holds shared batches; the negatives edit copies.
        let batches: Vec<MeshBatch> = cache
            .batches(&renderer)
            .iter()
            .map(|b| MeshBatch::clone(b))
            .collect();
        (renderer, batches, cache.rebuilds())
    };
    let (renderer, correct, rebuilds) = play(&ruins);
    assert_eq!(rebuilds, 2, "the batch cache rebuilds for the ruins");

    let mut boxes = Boxes::new();
    for (k, &(id, _)) in items.iter().enumerate() {
        let (q, r) = hex_of(k);
        let key = format!("{id}@{q},{r}");
        let model = &renderer
            .wonders()
            .iter()
            .find(|w| w.key == key)
            .expect("ruin of the scene")
            .model;
        let prefix = format!("wonder:{key}#");
        // `(node, batch)`: the two highest nodes are the owner banner, added
        // to the model last (`wonderModels.ts:420-425`, `:480-482`).
        let own: Vec<(usize, MeshBatch)> = correct
            .iter()
            .filter_map(|b| {
                let node = b.label.strip_prefix(&prefix)?.split('~').next()?;
                Some((node.parse().expect("node"), b.clone()))
            })
            .collect();
        let all: Vec<MeshBatch> = own.iter().map(|b| b.1.clone()).collect();
        let banner: Vec<MeshBatch> = own
            .iter()
            .filter(|b| b.0 + 2 >= model.nodes.len())
            .map(|b| b.1.clone())
            .collect();
        assert_eq!(banner.len(), 2, "{id}: pole and flag");
        boxes.push((format!("ruin:{id}"), batch_box(&all, cam)));
        boxes.push((format!("banner:{id}"), batch_box(&banner, cam)));
        let accent = ACCENTS.iter().find(|a| a.0 == id);
        assert!(
            accent.is_some() || id == "hamonga",
            "{id}: no accent ROI for its body"
        );
        if let Some((_, slot, [x0, y0, x1, y1])) = accent {
            let area = |b: &[f64; 4]| (b[2] - b[0]) * (b[3] - b[1]);
            let accent = own
                .iter()
                .filter(|(node, _)| {
                    matches!(&model.nodes[*node].kind,
                        NodeKind::Mesh(m) if m.material() == slot.index())
                })
                .map(|(_, b)| batch_box(std::slice::from_ref(b), cam))
                .max_by(|a, b| area(a).total_cmp(&area(b)))
                .unwrap_or_else(|| panic!("{id}: no mesh of the accent material"));
            let [l, t, r, b] = accent;
            let (w, h) = (r - l, b - t);
            boxes.push((
                format!("accent:{id}"),
                [l + x0 * w, t + y0 * h, l + x1 * w, t + y1 * h],
            ));
        }
    }
    let mut roi = rois(&boxes);
    // The banner and accent ROIs are tight: the padding of `roi_json` would
    // fill them with other colours.
    for (json, (label, b)) in roi.as_array_mut().expect("rois").iter_mut().zip(&boxes) {
        if !label.starts_with("ruin:") {
            let side = |lo: f64, hi: f64| {
                let (lo, hi) = (lo.floor(), hi.ceil());
                let grow = (8.0 - (hi - lo)).max(0.0);
                (lo - (grow / 2.0).floor(), hi + (grow / 2.0).ceil())
            };
            let (x0, x1) = side(b[0], b[2]);
            let (y0, y1) = side(b[1], b[3]);
            *json = serde_json::json!({
                "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0
            });
        }
    }
    let (after, changed) = broken(&ruins, items);
    let mut out = if changed { play(&after).1 } else { correct };
    let kept = named("WEB_COMPARE_KEEP_BODY", items);
    if !kept.is_empty() {
        keep_body(&mut out, &play(&standing).1, &renderer, &kept);
    }
    let json = serde_json::json!({ "ruins": web, "roi": roi });
    (out, json)
}
