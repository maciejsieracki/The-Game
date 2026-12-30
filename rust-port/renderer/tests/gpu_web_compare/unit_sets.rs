//! Scenes of R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230: the map token of every
//! unit of `units.json` and of the two civilians without a row there, `unit_set_a` to
//! `unit_set_e` ([`UNIT_SETS`]).
//!
//! The units stand on a patch of bare meadow, one per hex, on both sides through the
//! renderer of the map (`UnitRenderer.sync`, `MapUnitRenderer::sync`); the galley has a
//! hex of shallow water. Two ROIs per unit: its model, labelled with its type id
//! ([`model_roi`]), and the part in the owner colour, `<type id>#owner`. The chariots that
//! differ by a few parts alone ([`ALIKE`]) have a third, `<type id>#<other type id>`, where
//! the two differ most ([`detail_rois`]).
//!
//! Negative tests, Rust frame only; ring and plate stay, the model alone is wrong:
//! - `WEB_COMPARE_DROP_LABEL=<type id>` (or `WEB_COMPARE_DROP_OBJECT=1`, the first
//!   one): the model is missing;
//! - `WEB_COMPARE_SWAP_LABEL=<type id>=<other type id>`: the model of another unit;
//! - `WEB_COMPARE_OWNER_LABEL=<type id>=<owner id>`: the colours of another owner.
//!
//! The last two take several units, separated with `;`.
//!
//! The frames of these scenes are rasterized with the vertical orientation of the web
//! ([`render`]).

use civ_renderer::gpu::RgbaImage;
use civ_renderer::pick::three::Mat4;

use super::models::{batch_box, dropped, env_label, index, Boxes, Hex};
use super::sets::{web_category, web_units, COLUMNS, ROWS, UNIT_SETS};
use super::*;

/// First hex of the patch.
const FIRST: Hex = (15, 5);
/// Camera distance relative to `object_camera`.
pub const ZOOM: f64 = 0.5;
/// Owners of the scenes (own, at war, neither), in turn.
const OWNERS: usize = 3;
const FIRST_ID: u64 = 801;
/// The only unit of `units.json` that moves on water.
const SHIP: &str = "Galera";

/// The camera with the y row of its projection negated (R-RUST-MODELE-KAMIEN-20261230).
struct Upside<'a, C>(&'a C);

impl<C: DrawCamera> DrawCamera for Upside<'_, C> {
    fn view_matrices(&self, width: u32, height: u32) -> (Mat4, Mat4) {
        let (world, mut projection) = self.0.view_matrices(width, height);
        for i in [1, 5, 9, 13] {
            projection.e[i] = -projection.e[i];
        }
        (world, projection)
    }
}

/// [`render_batches_with`] rasterized the way the web frame is: GL rasterizes bottom up,
/// wgpu top down, and the 4x MSAA sample pattern is not symmetric under that flip, so the
/// same triangles cover other samples at quality high. The frame is drawn upside down (the
/// renderer swaps the front face of a mirrored camera) and its rows are turned back.
/// Without this the edges of the small, dense models of `a3e12ef35` alone put five owner
/// ROIs over the thresholds, although flat pixels differ by 0.04 of 255 on average.
#[allow(clippy::too_many_arguments)] // the arguments of `render_batches_with`
pub fn render(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    cam: &impl DrawCamera,
    lights: &SceneLights,
    clear: [f64; 4],
    effects: &FrameEffects,
) -> Result<RgbaImage, GpuError> {
    let mut img = render_batches_with(
        ctx,
        width,
        height,
        batches,
        &Upside(cam),
        lights,
        clear,
        effects,
    )?;
    let rows = img.data.chunks_exact(width as usize * 4).rev();
    img.data = rows.flatten().copied().collect();
    Ok(img)
}

fn units(scene: &str) -> Option<&'static [&'static str]> {
    let set = UNIT_SETS.iter().find(|(name, _)| *name == scene);
    set.map(|(_, units)| *units)
}

pub fn draws(scene: &str) -> bool {
    units(scene).is_some()
}

fn hex_of(k: usize) -> Hex {
    let (row, column) = (k / COLUMNS, k % COLUMNS);
    let int = |v: usize| i32::try_from(v).unwrap();
    (
        FIRST.0 - int(row.div_ceil(2)) + int(column),
        FIRST.1 + int(row),
    )
}

/// The hexes of the patch (camera target = their centroid), the same for every scene.
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    draws(scene).then(|| (0..COLUMNS * ROWS).map(hex_of).collect())
}

pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    let Some(units) = units(scene) else {
        return;
    };
    let mut set = |hex: Hex, terrain: vm::Terrain| {
        let i = index(full, hex);
        full.terrain[i] = terrain;
        full.view.hexes[i].teren_bazowy = terrain;
        full.hex_state[i] = civ_renderer::session_map::default_hex_state();
    };
    for r in FIRST.1 - 2..=FIRST.1 + 6 {
        for q in FIRST.0 - 3..=FIRST.0 + 6 {
            set((q, r), vm::Terrain::Laka);
        }
    }
    if let Some(k) = units.iter().position(|u| *u == SHIP) {
        set(hex_of(k), vm::Terrain::PlytkieMorze);
    }
}

/// The ROI of a unit: the box of its model alone (no owner ring), below its stat plate,
/// in whole 8 x 8 SSIM windows. The bars of the plate have edges that fall on pixel
/// centres, where the two rasterisers round apart; `unit_plates` judges the plate.
#[allow(clippy::cast_possible_truncation)] // pixels of the frame
fn model_roi(label: &str, model: [f64; 4], plate: [f64; 4]) -> serde_json::Value {
    let span = |lo: f64, hi: f64| {
        let (lo, hi) = (lo.floor() as i64, hi.ceil() as i64);
        (lo, (hi - lo + 7) / 8 * 8)
    };
    let (x, w) = span(model[0], model[2]);
    let x = x - (w - (model[2].ceil() as i64 - x)) / 2;
    let (y, h) = span(model[1].max(plate[3].ceil() + 1.0), model[3]);
    let inside = x >= 0 && y >= 0 && x + w <= FRAME_W.into() && y + h <= FRAME_H.into();
    assert!(inside && w >= 16 && h >= 16, "{label}: {x},{y} {w}x{h}");
    serde_json::json!({ "label": label, "x": x, "y": y, "w": w, "h": h })
}

/// Chariots on one base model, told apart by the parts of `decorateChariot` or the
/// Egyptian ones (`render/units.ts`).
#[rustfmt::skip]
const ALIKE: [[&str; 2]; 3] = [
    ["Rydwan myke\u{144}ski", "Rydwan Shang"],
    ["Rydwan myke\u{144}ski", "Rydwan egipski"],
    ["Rydwan Shang", "Rydwan egipski"],
];
/// Windows of the detail ROIs `(w, h)`, whole 8 x 8 SSIM windows, the largest first.
const WINDOWS: [(usize, usize); 4] = [(16, 16), (16, 8), (8, 16), (8, 8)];
/// Share of its pixels a window needs (%): above the BAD% limit of compare.mjs, 12, so
/// that a wrong colour can break it. The smallest window is taken without it.
const SHARE: usize = 14;
/// Every detail of the scenes shows at least this many pixels.
const MIN_PX: usize = 6;
/// Difference of a pixel that compare.mjs counts as bad (`BAD_DELTA`).
const BAD_DELTA: u8 = 48;

/// The window inside the ROI `within` with the most pixels that differ by more than
/// `delta` between the frames `a` and `b`.
fn detail_roi(
    label: &str,
    within: &serde_json::Value,
    [a, b]: [&[u8]; 2],
    delta: u8,
) -> serde_json::Value {
    let differs = |x: usize, y: usize| {
        let i = (y * FRAME_W as usize + x) * 4;
        (i..i + 3).any(|i| a[i].abs_diff(b[i]) > delta)
    };
    let px = |k: &str| usize::try_from(within[k].as_u64().expect("px")).unwrap();
    let [x0, y0, w, h] = ["x", "y", "w", "h"].map(px);
    // `[pixels, x, y, w, h]` of the best place of a window of `n` x `m` px.
    let best = |(n, m): (usize, usize)| {
        let count = |x: usize, y: usize| {
            let cells = (y..y + m).flat_map(|v| (x..x + n).map(move |u| (u, v)));
            cells.filter(|&(u, v)| differs(u, v)).count()
        };
        let places = (y0..=y0 + h - m).flat_map(|y| (x0..=x0 + w - n).map(move |x| (x, y)));
        let all = places.map(|(x, y)| [count(x, y), x, y, n, m]);
        all.max_by_key(|p| (p[0], std::cmp::Reverse((p[2], p[1]))))
            .expect("window")
    };
    let all = WINDOWS.map(best);
    let enough = all.iter().find(|p| p[0] * 100 >= SHARE * p[3] * p[4]);
    let [c, x, y, w, h] = *enough.unwrap_or(&all[3]);
    assert!(c >= MIN_PX, "{label}: {c} px");
    serde_json::json!({ "label": label, "x": x, "y": y, "w": w, "h": h, "detailPx": c })
}

/// The detail ROIs of the scene, found by drawing its tokens alone (`draw`): with two owner
/// colours, and with the other chariot of each pair of [`ALIKE`]. `models`: [`model_roi`].
pub fn detail_rois(
    compact: &civ_renderer::session_map::CompactSessionMap,
    scene: &str,
    models: &[serde_json::Value],
    draw: impl Fn(&[MeshBatch]) -> Vec<u8>,
) -> Vec<serde_json::Value> {
    let units = units(scene).expect("unit scene");
    let web = web_units();
    let frame = |owner: Option<u32>, swap: Option<(usize, &str)>| {
        let mut shown = SessionObjects::new(compact).expect("objects").units;
        if let Some(color) = owner {
            shown.set_owner_color_fn(move |_| color);
        }
        let mut dtos = dtos(units, &web);
        if let Some((k, other)) = swap {
            dtos[k].type_id = other.to_owned();
        }
        shown.sync(&dtos, None).expect("sync");
        let mut out = unit_batches(&shown);
        out.retain(|b| !b.material.transparent);
        out.extend(unit_plate_batches(&shown));
        draw(&out)
    };
    let [black, white] = [0x00_0000, 0xff_ffff].map(|c| frame(Some(c), None));
    let mut out: Vec<_> = (units.iter().zip(models))
        .map(|(unit, roi)| {
            assert_eq!(roi["label"], *unit);
            detail_roi(&format!("{unit}#owner"), roi, [&black, &white], 0)
        })
        .collect();
    for [a, b] in ALIKE {
        for (unit, other) in [(a, b), (b, a)] {
            if let Some(k) = units.iter().position(|u| *u == unit) {
                let frames = [frame(None, None), frame(None, Some((k, other)))];
                let label = format!("{unit}#{other}");
                let [x, y] = &frames;
                out.push(detail_roi(&label, &models[k], [x, y], BAD_DELTA));
            }
        }
    }
    out
}

fn id(k: usize) -> u64 {
    FIRST_ID + k as u64
}

/// The units of the scene, with the categories of the web.
fn dtos(units: &[&'static str], web: &[serde_json::Value]) -> Vec<vm::UnitViewDto> {
    (units.iter().enumerate())
        .map(|(k, unit)| {
            let (q, r) = hex_of(k);
            let mut d = unit_dto(&(id(k), (k % OWNERS) as u64, 2.0, 2.0, unit, ""), q, r);
            d.category = web_category(web, unit);
            d
        })
        .collect()
}

/// `<type id>=<value>` pairs of a negative test.
fn changes(name: &str, units: &[&str]) -> Vec<(usize, String)> {
    let v = env_label(name).unwrap_or_default();
    let pairs = v.split(';').filter(|p| !p.is_empty());
    pairs
        .map(|p| {
            let (unit, value) = p.split_once('=').expect("<type id>=<value>");
            let k = units.iter().position(|u| *u == unit);
            (k.expect("unit of the scene"), value.to_owned())
        })
        .collect()
}

/// The tokens of the scene and the frame json.
pub fn scene(
    compact: &civ_renderer::session_map::CompactSessionMap,
    scene: &str,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let units = units(scene).expect("unit scene");
    let web = web_units();
    let dtos = dtos(units, &web);
    let sync = |dtos: &[vm::UnitViewDto]| {
        let mut u = SessionObjects::new(compact).expect("objects").units;
        u.sync(dtos, None).expect("sync");
        u
    };
    // The meshes of the model: opaque, unlike the owner ring.
    let is_model = |b: &MeshBatch, k: usize| {
        b.label.starts_with(&format!("unit:{}#", id(k))) && !b.material.transparent
    };
    let shown = sync(&dtos);
    let mut out = unit_batches(&shown);
    let plates = unit_plate_batches(&shown);
    let mut boxes = Boxes::new();
    let mut roi = Vec::new();
    for (k, unit) in units.iter().enumerate() {
        let own: Vec<_> = out.iter().filter(|b| is_model(b, k)).cloned().collect();
        let prefix = format!("plate:{}/", id(k));
        let plate = plates.iter().filter(|b| b.label.starts_with(&prefix));
        let plate = batch_box(&plate.cloned().collect::<Vec<_>>(), cam);
        let model = batch_box(&own, cam);
        roi.push(model_roi(unit, model, plate));
        boxes.push(((*unit).to_owned(), model));
    }

    if let Some(unit) = dropped(&boxes) {
        let k = units.iter().position(|u| *u == unit).expect("unit");
        out.retain(|b| !is_model(b, k));
    }
    let mut wrong = dtos.clone();
    let mut changed = Vec::new();
    for (k, unit) in changes("WEB_COMPARE_SWAP_LABEL", units) {
        assert_ne!(unit, units[k], "another unit");
        wrong[k].category = web_category(&web, &unit);
        wrong[k].type_id = unit;
        changed.push(k);
    }
    for (k, owner) in changes("WEB_COMPARE_OWNER_LABEL", units) {
        let owner =
            vm::OwnerRef::Player(vm::PlayerId::try_new(owner.parse().expect("owner id")).unwrap());
        assert_ne!(owner, wrong[k].owner_id, "another owner");
        wrong[k].owner_id = owner;
        changed.push(k);
    }
    if !changed.is_empty() {
        let other = unit_batches(&sync(&wrong));
        for k in changed {
            out.retain(|b| !is_model(b, k));
            out.extend(other.iter().filter(|b| is_model(b, k)).cloned());
        }
    }
    out.extend(plates);

    let json: Vec<_> = (dtos.iter().enumerate())
        .map(|(k, d)| {
            serde_json::json!({
                "id": id(k).to_string(), "ownerId": k % OWNERS, "typeId": d.type_id,
                "category": d.category, "q": d.hex.q, "r": d.hex.r,
                "ruch": 2, "ruchLeft": 2, "hp": 10
            })
        })
        .collect();
    (out, serde_json::json!({ "units": json, "roi": roi }))
}
