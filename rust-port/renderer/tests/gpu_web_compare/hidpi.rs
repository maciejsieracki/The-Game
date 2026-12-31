//! Scenes `hidpi_*` of R-CLAUDE-R3D-D1-EKRAN-DPR-20261231: the frame of a
//! display with scale 1.25, 1.5 or 2 (`window.devicePixelRatio`), compared with
//! the web page opened with the same `deviceScaleFactor`
//! (`scene.json` `hidpi.scale`).
//!
//! Web (pin `07d2fbd72`): the drawing buffer is `floor(css * min(dpr,
//! pixelRatioMax))` (`scene.ts:1630`, `:3241-3243`, `zoomLod.ts:117-120`),
//! the city badge canvas grows with `dpr * LOD` (`cityMapStatChip.ts:147-185`,
//! `:847-849`, not limited by `pixelRatioMax`), WebGL lines stay one buffer
//! pixel wide and every other canvas has a fixed size.
//!
//! One frame holds lines (city hex outlines), labels (city badges, unit stat
//! plates, yield labels) and icons (stack badge, hunger and gold icons, worker
//! icon, badge medallions), each with its ROI; the badge names have their own. `scene.json` `hidpi` carries the sizes the port
//! computed (drawing buffer, badge canvases, and both for a table of device
//! scales, quality settings and zoom levels); `checkHidpi` of `entry.ts`
//! compares them with what the web code computes in the same browser.
//!
//! `WEB_COMPARE_HIDPI` (negative tests, Rust frame only): `canvas` paints the
//! badges at scale 1 (the frame size stays right), `frame` ignores the scale
//! altogether (drawn at CSS size, then stretched to the buffer like a browser
//! stretches a small canvas), `no-lines` leaves the city outlines out.

use super::*;
use civ_renderer::cities::overlay::stat_chip::CityMapBadgeAssets;
use civ_renderer::core::map_style::QualityTier as PresetTier;
use civ_renderer::gpu::{BatchTopology, QualityEffects};
use std::collections::BTreeMap;

/// The scenes and their device scale.
const SCALES: [(&str, f64); 3] = [
    ("hidpi_quarter", 1.25),
    ("hidpi_half", 1.5),
    ("hidpi_double", 2.0),
];

/// Camera distance: badge LOD 0 (`>= 11`), so only the device scale sharpens
/// the badges; zoom level 0, so the buffer ratio is `min(dpr, 2)`.
const DIST: f64 = 12.0;

/// Side of a line ROI (buffer px), two 8 x 8 SSIM windows.
const LINE_ROI: u32 = 16;

/// Line ROIs per city.
const LINES_PER_CITY: usize = 2;

/// Pixels of a line ROI that the outlines change in the Rust frame (a line
/// behind a mountain or a plate is no ROI).
const LINE_ROI_PIXELS: usize = 12;

/// Target z of the camera beyond the centre hex. At 0 some stat plate edges
/// lie on a pixel centre; SwiftShader (the medium reference, 4 subpixel bits)
/// and a rasteriser with 8 bits (lavapipe, D3D11) then round them to different
/// rows. [`finish`] asserts that no plate vertex is near a pixel centre.
const TARGET_DZ: f64 = 0.18;

/// Smallest distance (px) of a plate vertex from a pixel centre, above the
/// half step of the SwiftShader grid (1/32 px).
const PLATE_EDGE_MARGIN: f64 = 0.05;

/// Device scales, camera distances (badge LOD 0 / 1 / 2) and quality settings
/// of the size table.
const TABLE_SCALES: [f64; 6] = [1.0, 1.25, 1.5, 1.75, 2.0, 3.0];
const TABLE_DISTS: [f64; 3] = [DIST, 8.0, 3.0];
const TABLE_TIERS: [(PresetTier, &str); 3] = [
    (PresetTier::Low, "low"),
    (PresetTier::Medium, "medium"),
    (PresetTier::High, "high"),
];

/// Negative test of `WEB_COMPARE_HIDPI`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Negative {
    None,
    Canvas,
    Frame,
    NoLines,
}

pub fn negative() -> Negative {
    match std::env::var("WEB_COMPARE_HIDPI").as_deref() {
        Err(_) => Negative::None,
        Ok("canvas") => Negative::Canvas,
        Ok("frame") => Negative::Frame,
        Ok("no-lines") => Negative::NoLines,
        Ok(other) => panic!("WEB_COMPARE_HIDPI={other}: canvas, frame or no-lines"),
    }
}

/// Device scale of a `hidpi_*` scene.
pub fn scale_of(scene: &str) -> Option<f64> {
    SCALES.iter().find(|s| s.0 == scene).map(|s| s.1)
}

/// `renderer.setSize(cssW, cssH)` after `setPixelRatio(ratio)`
/// (`canvas.width = Math.floor(cssW * ratio)`).
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn buffer_size(ratio: f64) -> (u32, u32) {
    (
        (f64::from(FRAME_W) * ratio).floor() as u32,
        (f64::from(FRAME_H) * ratio).floor() as u32,
    )
}

/// Pixel ratio of the port for a device scale at zoom level `level`.
fn pixel_ratio(tier: PresetTier, scale: f64, level: ZoomLodLevel) -> f64 {
    QualityEffects::new(tier, PresetTier::High, MAP_W, MAP_H)
        .zoom_pixel_ratio(scale, zoom_lod_flags(level, true).pixel_ratio_mul)
}

/// Drawing buffer of the scene at `scale` (CSS window `FRAME_W x FRAME_H`).
/// Medium and high share `pixelRatioMax` 2, so both web compare qualities
/// draw the same size.
pub fn frame_px(scale: f64) -> (u32, u32) {
    buffer_size(pixel_ratio(PresetTier::Medium, scale, ZoomLodLevel::L0))
}

/// Wanted offsets of the two cities, two units, the worker icon and the yield
/// label from the hex at the camera target.
const AT: [(i32, i32); 6] = [(-2, 0), (2, -1), (-2, 2), (1, 1), (0, -1), (0, 1)];

/// For every offset the flat land hex nearest to `centre + offset`, at least 2
/// apart from the hexes taken before it.
fn placed(full: &fixture::FullMap, centre: (i32, i32), offsets: &[(i32, i32)]) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let dist = |a: (i32, i32), b: (i32, i32)| {
        let (dq, dr) = (a.0 - b.0, a.1 - b.1);
        dq.abs().max(dr.abs()).max((dq + dr).abs())
    };
    let flat: Vec<(i32, i32)> = (2..h - 2)
        .flat_map(|r| (2..w - 2).map(move |q| (q, r)))
        .filter(|&(q, r)| {
            matches!(
                full.terrain[usize::try_from(r * w + q).unwrap()],
                vm::Terrain::Laka | vm::Terrain::Rownina
            )
        })
        .collect();
    let mut out: Vec<(i32, i32)> = Vec::new();
    for o in offsets {
        let want = (centre.0 + o.0, centre.1 + o.1);
        let hex = flat
            .iter()
            .copied()
            .filter(|&p| out.iter().all(|&t| dist(t, p) >= 2))
            .min_by_key(|&p| (dist(p, want), p.1, p.0))
            .expect("fixture: a flat hex for the hidpi scene");
        out.push(hex);
    }
    out
}

/// The camera and the labelled objects of a `hidpi_*` scene, in the form of a
/// label scene ([`label_scene`]).
pub fn zoom(full: &fixture::FullMap, scale: f64) -> LabelZoom {
    let (w, h) = (full.view.width, full.view.height);
    let c = flat_hexes(full, 1)[0];
    let at = placed(full, c, &AT);
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    let mut ctl = CameraController::for_world_map(w, h, rect);
    let (x, z) = axial_to_world(HexCoord::new(c.0, c.1), HEX_R);
    ctl.focus_at(x, z + TARGET_DZ, Some(DIST));
    assert_eq!(ctl.focus_state().dist, DIST);
    let (lo, hi) = ctl.dist_limits();
    let pick = ctl.pick_camera(far_clip_roblox(w, h));
    let lod = zoom_lod_for_camera(DIST, lo, hi, true);
    assert_eq!(lod.level, ZoomLodLevel::L0, "hidpi: zoom level 0");
    let marks = LabelMarks {
        stack: vec![(101, 3)],
        starving: vec![102],
        gold: vec![102],
        workers: vec![(at[4], 0)],
        yields: vec![(at[5], [2.0, 1.0, 3.0], true)],
    };
    LabelZoom {
        cam: WebInitialCamera {
            pick,
            cam_dist: DIST,
            target: (pick.target_x, pick.target_z),
            game: true,
        },
        dist: DIST,
        zoom_out: false,
        level: lod.level,
        flags: lod.flags,
        css: (FRAME_W, FRAME_H),
        cities: at[..2].to_vec(),
        units: at[2..4].to_vec(),
        marks,
        hide_tokens: false,
        // A port that ignores the display scale paints the badges at 1.
        badge_dpr: if matches!(negative(), Negative::Canvas | Negative::Frame) {
            1.0
        } else {
            scale
        },
    }
}

/// Name and medallion ROIs inside each badge box. The whole-badge ROI is
/// mostly flat background: a canvas painted at scale 1 and stretched stays
/// within the thresholds there, the letters alone do not. Layout of the badge
/// (`cityMapStatChip.ts`, no defense shield or crown, CSS px): padding 10,
/// medallion slot 38, gap 8, name, gap 8, population disc 30, padding 10.
fn badge_part_rois(
    badges: &serde_json::Map<String, serde_json::Value>,
    boxes: &serde_json::Value,
    badge_dpr: f64,
) -> Vec<serde_json::Value> {
    let mut out = Vec::new();
    for (id, size) in badges {
        let b = &boxes[format!("badge:{id}")];
        let [x0, y0, x1, y1]: [f64; 4] = std::array::from_fn(|k| b[k].as_f64().expect("box"));
        let css_w = size[0].as_f64().expect("canvas width") / badge_dpr;
        let (bw, bh) = (x1 - x0, y1 - y0);
        let at = |css: f64| x0 + css / css_w * bw;
        for (part, from, to, top, height) in [
            ("name", 56.0, css_w - 48.0, 0.28, 0.46),
            ("medal", 10.0, 48.0, 0.1, 0.8),
        ] {
            let (x, y) = (at(from).floor(), (y0 + top * bh).floor());
            out.push(serde_json::json!({
                "label": format!("{part}@{id}"),
                "x": x, "y": y, "w": (at(to) - x).floor(), "h": (height * bh).floor()
            }));
        }
    }
    out
}

/// Screen position (buffer px) of every vertex of `b`, per instance.
fn screen_vertices(b: &MeshBatch, zoom: &LabelZoom, size: (u32, u32)) -> Vec<Vec<[f64; 2]>> {
    b.matrices
        .iter()
        .map(|m| {
            b.positions
                .as_chunks::<3>()
                .0
                .iter()
                .map(|v| {
                    let at = |r: usize| {
                        f64::from(m[r]) * f64::from(v[0])
                            + f64::from(m[4 + r]) * f64::from(v[1])
                            + f64::from(m[8 + r]) * f64::from(v[2])
                            + f64::from(m[12 + r])
                    };
                    project_to_pixel(Vec3::new(at(0), at(1), at(2)), &zoom.cam, size.0, size.1)
                        .expect("vertex in the depth range")
                })
                .collect()
        })
        .collect()
}

/// Line ROIs of the outlines and the `no-lines` negative test. An ROI is the
/// middle of an outline edge that lies clear of every label box and of the
/// other line ROIs and that the outlines really change in the frame (the
/// lowest edges first).
pub fn lines(
    batches: &mut Vec<MeshBatch>,
    json: &mut serde_json::Value,
    zoom: &LabelZoom,
    size: (u32, u32),
    render: impl Fn(&[MeshBatch]) -> civ_renderer::gpu::RgbaImage,
) {
    let is_line = |b: &MeshBatch| b.label.starts_with("outline:");
    let bare: Vec<MeshBatch> = batches.iter().filter(|b| !is_line(b)).cloned().collect();
    let (with, without) = (render(batches), render(&bare));
    let changed = |x0: u32, y0: u32| {
        (y0..y0 + LINE_ROI)
            .flat_map(|y| (x0..x0 + LINE_ROI).map(move |x| 4 * (y * size.0 + x) as usize))
            .filter(|&i| (0..3).any(|k| with.data[i + k].abs_diff(without.data[i + k]) > 24))
            .count()
    };
    let mut taken: Vec<[f64; 4]> = json["labelBoxes"]
        .as_object()
        .expect("labelBoxes")
        .values()
        .map(|b| std::array::from_fn(|k| b[k].as_f64().expect("box")))
        .collect();
    // Screen midpoints of the outline edges per city.
    let mut edges: BTreeMap<String, Vec<[f64; 2]>> = BTreeMap::new();
    for b in batches.iter().filter(|b| is_line(b)) {
        assert_eq!(b.topology, BatchTopology::Lines, "{}", b.label);
        let city = b.label["outline:".len()..]
            .split(['/', '#'])
            .next()
            .unwrap_or("")
            .to_owned();
        for px in screen_vertices(b, zoom, size) {
            for s in b.indices.as_chunks::<2>().0 {
                let (p, q) = (px[s[0] as usize], px[s[1] as usize]);
                edges
                    .entry(city.clone())
                    .or_default()
                    .push([f64::midpoint(p[0], q[0]), f64::midpoint(p[1], q[1])]);
            }
        }
    }
    assert_eq!(edges.len(), zoom.cities.len(), "one outline per city");
    let side = f64::from(LINE_ROI);
    let mut out = Vec::new();
    for (city, mut mids) in edges {
        mids.sort_by(|a, b| b[1].total_cmp(&a[1]).then(a[0].total_cmp(&b[0])));
        let mut found = 0;
        for m in mids {
            let (x, y) = ((m[0] - side / 2.0).floor(), (m[1] - side / 2.0).floor());
            let r = [x, y, x + side, y + side];
            let inside =
                x >= 0.0 && y >= 0.0 && r[2] <= f64::from(size.0) && r[3] <= f64::from(size.1);
            let clear = taken
                .iter()
                .all(|t| r[2] <= t[0] || r[0] >= t[2] || r[3] <= t[1] || r[1] >= t[3]);
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            if inside && clear && changed(x as u32, y as u32) >= LINE_ROI_PIXELS {
                out.push(serde_json::json!({
                    "label": format!("line:{city}#{found}"),
                    "x": x, "y": y, "w": side, "h": side
                }));
                taken.push(r);
                found += 1;
                if found == LINES_PER_CITY {
                    break;
                }
            }
        }
        assert_eq!(found, LINES_PER_CITY, "city {city}: line ROIs");
    }
    json["roi"].as_array_mut().expect("label ROIs").extend(out);
    if negative() == Negative::NoLines {
        report("WEB COMPARE: negative test, city outlines left out of the Rust frame");
        batches.retain(|b| !is_line(b));
        json["webOnlyAllowed"] = serde_json::json!("WEB_COMPARE_HIDPI");
    }
}

/// Canvas sizes of the city badges of `zoom` per device scale and camera
/// distance, painted through the production path (`CityStatChips` →
/// `city_badge_sprites`).
fn badge_table(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    zoom: &LabelZoom,
) -> Vec<serde_json::Value> {
    let mut frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: Vec::new(),
        cities: Vec::new(),
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    let mut dtos = Vec::new();
    for ((id, owner, name, pop), &(q, r)) in CITIES.iter().zip(&zoom.cities) {
        frame.cities.push(City {
            id: id.to_string(),
            owner_id: i32::try_from(*owner).unwrap(),
            q,
            r,
            population: *pop,
        });
        dtos.push(city_dto(*id, *owner, name, *pop, q, r));
    }
    let fog = session_fog_sets(compact, false).expect("fog off");
    let mut objects = SessionObjects::new(compact).expect("objects");
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    objects.sync(&frame, &ext, &fog).expect("sync");
    let assets: &dyn CityMapBadgeAssets = &BundledBadgeAssets;
    let ui = MapUiState::WEB_INITIAL;
    let mut out = Vec::new();
    for dpr in TABLE_SCALES {
        for dist in TABLE_DISTS {
            let mut chips = CityStatChips::new(Some(dpr));
            chips
                .sync_after_city_models(&dtos, &objects.cities, &ui)
                .expect("badges");
            if chips.set_badge_zoom_lod(dist) {
                chips
                    .sync_stat_chips(&dtos, &objects.cities, &ui)
                    .expect("badge lod");
            }
            let mut textures = std::collections::HashMap::new();
            city_badge_sprites(
                &chips,
                &objects.cities,
                Some(assets),
                Some(dpr),
                &mut textures,
            )
            .expect("paint");
            let mut sizes = serde_json::Map::new();
            for chip in chips.chips() {
                let t = &textures[&chip.key];
                let entry = chips
                    .textures()
                    .iter()
                    .find(|e| e.key == chip.key)
                    .expect("texture entry");
                assert_eq!(
                    (t.width, t.height),
                    (entry.width, entry.height),
                    "the sprite aspect uses the painted size"
                );
                sizes.insert(chip.city_id.clone(), serde_json::json!([t.width, t.height]));
            }
            assert_eq!(sizes.len(), dtos.len(), "dpr {dpr} dist {dist}");
            out.push(serde_json::json!({ "dpr": dpr, "dist": dist, "sizes": sizes }));
        }
    }
    out
}

/// Drawing buffer sizes of the port for every table scale, quality setting and
/// zoom level.
fn buffer_table() -> Vec<serde_json::Value> {
    let levels = [
        ZoomLodLevel::L0,
        ZoomLodLevel::L1,
        ZoomLodLevel::L2,
        ZoomLodLevel::L3,
        ZoomLodLevel::L4,
    ];
    let mut out = Vec::new();
    for dpr in TABLE_SCALES {
        for (tier, quality) in TABLE_TIERS {
            for level in levels {
                let (w, h) = buffer_size(pixel_ratio(tier, dpr, level));
                out.push(serde_json::json!({
                    "dpr": dpr, "quality": quality, "level": level.as_u8(), "size": [w, h]
                }));
            }
        }
    }
    out
}

/// The `hidpi` data of `scene.json`. `drawn` is the size the Rust frame is
/// rendered at.
pub fn finish(
    objs: &[MeshBatch],
    json: &mut serde_json::Value,
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    zoom: &LabelZoom,
    scale: f64,
    drawn: (u32, u32),
) {
    let size = frame_px(scale);
    let mut margin = f64::MAX;
    for b in objs.iter().filter(|b| b.label.starts_with("plate:")) {
        for [x, y] in screen_vertices(b, zoom, size).into_iter().flatten() {
            for q in [x, y] {
                margin = margin.min((q - q.floor() - 0.5).abs());
            }
        }
    }
    assert!(
        margin > PLATE_EDGE_MARGIN,
        "hidpi: a plate edge {margin} px from a pixel centre"
    );
    json["zoomLimit"]["free"] = true.into();
    // The badge canvases of the drawn frame.
    let badges: serde_json::Map<String, serde_json::Value> = objs
        .iter()
        .filter_map(|b| {
            let id = b.label.strip_prefix("badge:")?;
            let t = b.texture.as_ref()?;
            Some((id.to_owned(), serde_json::json!([t.width, t.height])))
        })
        .collect();
    assert_eq!(badges.len(), zoom.cities.len(), "one badge per city drawn");
    report(&format!(
        "WEB COMPARE hidpi: scale {scale} css {FRAME_W}x{FRAME_H} rust frame {}x{} badge canvases {} \
         plate edge margin {margin:.4} px",
        drawn.0,
        drawn.1,
        serde_json::Value::Object(badges.clone())
    ));
    let parts = badge_part_rois(&badges, &json["labelBoxes"], zoom.badge_dpr);
    json["roi"]
        .as_array_mut()
        .expect("label ROIs")
        .extend(parts);
    json["hidpi"] = serde_json::json!({
        "scale": scale,
        "buffer": [drawn.0, drawn.1],
        "badgeCanvas": badges,
        "bufferTable": buffer_table(),
        "badgeTable": badge_table(full, compact, zoom),
    });
}

/// The CSS-size frame of the `frame` negative test stretched to the buffer
/// (bilinear, pixel centres), like a browser stretches a small canvas.
pub fn stretch(
    img: &civ_renderer::gpu::RgbaImage,
    (w, h): (u32, u32),
) -> civ_renderer::gpu::RgbaImage {
    let (sw, sh) = (img.width, img.height);
    let px = |x: u32, y: u32, k: usize| f64::from(img.data[4 * (y * sw + x) as usize + k]);
    let mut data = Vec::with_capacity(4 * (w * h) as usize);
    for y in 0..h {
        let v = ((f64::from(y) + 0.5) * f64::from(sh) / f64::from(h) - 0.5).max(0.0);
        for x in 0..w {
            let u = ((f64::from(x) + 0.5) * f64::from(sw) / f64::from(w) - 0.5).max(0.0);
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let (x0, y0) = (u.floor() as u32, v.floor() as u32);
            let (x1, y1) = ((x0 + 1).min(sw - 1), (y0 + 1).min(sh - 1));
            let (tx, ty) = (u - u.floor(), v - v.floor());
            for k in 0..4 {
                let top = px(x0, y0, k) * (1.0 - tx) + px(x1, y0, k) * tx;
                let bottom = px(x0, y1, k) * (1.0 - tx) + px(x1, y1, k) * tx;
                #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                data.push((top * (1.0 - ty) + bottom * ty).round() as u8);
            }
        }
    }
    civ_renderer::gpu::RgbaImage {
        width: w,
        height: h,
        data,
    }
}
