//! Scenes of R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230: the revolt sprite of a city
//! (`_syncRevolt`, `cities.ts:815-831` at pin `07d2fbd72`), `revolt` (close-up of the
//! `cities` camera) and `revolt_far` (game camera, further out).
//!
//! Five cities on bare ground, one of them on a hill: three revolt, two do not. Whether a
//! city revolts is what the engine says (`update_revolt_grace` in
//! `tools/web_compare/engine_inputs`, the `getRevolt` of `main.ts:2967-2970`); the web gets
//! the same ids. Both sides draw their own city renderer, stat badges (they cover the lower
//! part of the flame, `renderOrder` 12), hex outlines and the territory border bands of the
//! cities (`renderOrder` 6, behind the flames). The Rust sprite comes the way of the map
//! window: `sync_with_revolt` → `city_overlay_scene` → `export_gpu` →
//! `SpriteDraw::from_export`.
//!
//! Two ROIs per city, both on the pixels of the glyph itself ([`glyph_box`]): the part
//! above the badge, `revolt@q,r` or `calm@q,r` (where no flame may appear), and the part
//! the badge covers, `cover@q,r` (occlusion).
//!
//! Negative tests, Rust frame only, `WEB_COMPARE_REVOLT=<mode>`:
//! - `none`: no flame (`WEB_COMPARE_DROP_OBJECT=1`: the first one alone);
//! - `wrong-city`: the flames over the calm cities;
//! - `shift`: every flame 0.2 world units lower;
//! - `scale`: every flame at 0.75 of its size;
//! - `on-top`: the flame drawn over the badge (wrong occlusion order);
//! - `depth-write`: the flame writes depth, so it hides the territory bands behind it
//!   (wrong occlusion; the state of the port before this topic).
//!
//! A depth tested flame is not a negative here: nothing in these scenes stands in front of
//! a glyph, so it changes no pixel; `tests/cities_revolt_web.rs` holds `depthTest: false`.

use std::collections::HashMap;

use super::models::{env_label, index, Hex};
use super::*;
use civ_renderer::cities::revolt::{RevoltCityInput, RevoltRenderer};
use civ_renderer::view::{self, CityInputs};

pub const CLOSE: &str = "revolt";
pub const FAR: &str = "revolt_far";
/// Distance of the game camera in `revolt_far` (`CameraController`, 52°).
const FAR_DIST: f64 = 24.0;
const MODE: &str = "WEB_COMPARE_REVOLT";

struct Town {
    id: u64,
    owner: u64,
    population: f64,
    era: f64,
    /// `getCiv` of the owner, web `BronzeCiv` id.
    civ: &'static str,
    hex: Hex,
    hill: bool,
    /// Order percent and rebellion grace the engine judges.
    por_pct: f64,
    grace: Option<f64>,
}

#[rustfmt::skip]
const TOWNS: [Town; 5] = [
    // First warning turn, the largest model.
    Town { id: 31, owner: 0, population: 10.0, era: 2.0, civ: "rzym", hex: (14, 7), hill: false, por_pct: 0.0, grace: None },
    Town { id: 32, owner: 1, population: 7.0, era: 2.0, civ: "egipt", hex: (17, 7), hill: false, por_pct: 100.0, grace: None },
    // Grace running.
    Town { id: 33, owner: 2, population: 4.0, era: 1.0, civ: "grecja", hex: (20, 7), hill: false, por_pct: 0.0, grace: Some(1.0) },
    // Grace spent, still critical; on a hill.
    Town { id: 34, owner: 0, population: 2.0, era: 2.0, civ: "rzym", hex: (13, 10), hill: true, por_pct: 0.0, grace: Some(0.0) },
    Town { id: 35, owner: 1, population: 5.0, era: 2.0, civ: "egipt", hex: (16, 10), hill: false, por_pct: 100.0, grace: None },
];

/// Civ colour of the territory bands of owners 0, 1 and 2 (both sides).
const BAND_COLORS: [u32; 3] = [BORDER_OWN_COLOR, BORDER_ENEMY_COLOR, 0x8a_4fb0];
/// The six neighbour offsets of a hex.
const RING: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];

pub fn draws(scene: &str) -> bool {
    scene == CLOSE || scene == FAR
}

/// City hexes (camera target = their centroid).
pub fn focus(scene: &str) -> Option<Vec<Hex>> {
    draws(scene).then(|| TOWNS.iter().map(|t| t.hex).collect())
}

pub fn prepare(full: &mut fixture::FullMap, scene: &str) {
    if !draws(scene) {
        return;
    }
    let mut set = |hex: Hex, terrain: vm::Terrain| {
        let i = index(full, hex);
        full.terrain[i] = terrain;
        full.view.hexes[i].teren_bazowy = terrain;
        full.hex_state[i] = civ_renderer::session_map::default_hex_state();
    };
    for r in 4..14 {
        for q in 9..23 {
            set((q, r), vm::Terrain::Laka);
        }
    }
    for t in TOWNS.iter().filter(|t| t.hill) {
        set(t.hex, vm::Terrain::Wzgorza);
    }
}

/// The game camera of `revolt_far` over the cities.
pub fn far_camera(full: &fixture::FullMap) -> WebInitialCamera {
    let (w, h) = (full.view.width, full.view.height);
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    let n = f64::from(u32::try_from(TOWNS.len()).unwrap());
    let (sx, sz) = TOWNS.iter().fold((0.0, 0.0), |(x, z), t| {
        let p = axial_to_world(HexCoord::new(t.hex.0, t.hex.1), HEX_R);
        (x + p.0, z + p.1)
    });
    let target = (sx / n, sz / n);
    let mut ctl = CameraController::for_world_map(w, h, rect);
    ctl.focus_at(target.0, target.1, Some(FAR_DIST));
    WebInitialCamera {
        pick: ctl.pick_camera(far_clip_roblox(w, h)),
        cam_dist: ctl.focus_state().dist,
        target,
        game: true,
    }
}

/// Ids of the towns whose `getRevolt` is true, judged by the engine.
fn engine_revolts() -> Vec<u64> {
    let cities: Vec<serde_json::Value> = TOWNS
        .iter()
        .map(|t| {
            serde_json::json!({
                "id": t.id, "porPct": t.por_pct, "revoltGraceRemaining": t.grace
            })
        })
        .collect();
    let out = engine_inputs(&serde_json::json!({ "kind": "revolt", "cities": cities }));
    out["revolt"]
        .as_array()
        .expect("revolt ids")
        .iter()
        .map(|id| id.as_u64().expect("id"))
        .collect()
}

fn owners() -> Vec<vm::OwnerViewDto> {
    let mut out: Vec<vm::OwnerViewDto> = Vec::new();
    for t in &TOWNS {
        let owner_id = vm::OwnerRef::Player(vm::PlayerId::try_new(t.owner).unwrap());
        if out.iter().any(|o| o.owner_id == owner_id) {
            continue;
        }
        out.push(vm::OwnerViewDto {
            owner_id,
            color: owner_color(i32::try_from(t.owner).unwrap()).expect("owner colour"),
            civ_icon_id: "grecy".to_owned(),
            bronze_civ: t.civ.to_owned(),
            era: t.era,
            is_city_state: false,
            is_barbarian: false,
            ring_hex: None,
            display_name: None,
            // `getMapOutlineKind` of entry.ts: 0 player, 1 war.
            map_outline_kind: match t.owner {
                0 => Some(vm::MapOutlineKind::Player),
                1 => Some(vm::MapOutlineKind::War),
                _ => None,
            },
            capital_city_id: None,
            relation_to_viewer: vm::RelationToViewer::Neutralni,
        });
    }
    out
}

/// The territory border bands of the cities (each city and its ring) and the
/// `scene.json` `territory` entry for the web side.
fn bands(full: &fixture::FullMap) -> (Vec<MeshBatch>, serde_json::Value) {
    let map = OverlayMap {
        hexes: full
            .view
            .hexes
            .iter()
            .map(|h| ((h.coord.q, h.coord.r), view_terrain(h.teren_bazowy)))
            .collect(),
        seed: Some(full.view.seed),
    };
    let mut by_owner = Vec::new();
    let mut json = Vec::new();
    for owner in 0..BAND_COLORS.len() {
        let owner = i64::try_from(owner).unwrap();
        let mut keys: Vec<Hex> = Vec::new();
        for t in TOWNS
            .iter()
            .filter(|t| i64::try_from(t.owner).unwrap() == owner)
        {
            let (q, r) = t.hex;
            keys.push((q, r));
            keys.extend(RING.iter().map(|(dq, dr)| (q + dq, r + dr)));
        }
        let strs: Vec<String> = keys.iter().map(|(q, r)| format!("{q},{r}")).collect();
        json.push(serde_json::json!({ "ownerId": owner, "hexes": strs }));
        by_owner.push((owner, HexKeySet::new(&keys)));
    }
    let color = |o: i64| BAND_COLORS[usize::try_from(o).unwrap()];
    let group = build_territory_border_group(
        &map,
        &by_owner,
        &color,
        TerritoryBorderParams {
            band_width: Some(TERRITORY_BORDER_BAND_WIDTH),
            opacity: Some(TERRITORY_BORDER_OPACITY),
            relation_band_width: None,
        },
        Some(&color),
    );
    let json = serde_json::json!({
        "byOwner": json, "civColor": BAND_COLORS, "relationColor": BAND_COLORS,
    });
    (overlay_group_batches(&group, TERRITORY_LABEL), json)
}

/// The flames of `revolt` as the map window draws them, with their city ids.
fn flames(
    revolt: &RevoltRenderer,
    cities: &civ_renderer::models::cities::renderer::CityRenderer,
) -> Vec<(u64, SpriteDraw)> {
    let mut out = Vec::new();
    for s in revolt.sprites() {
        let parent = cities.city(&s.city_id).expect("city group");
        let input = RevoltCityInput {
            city_id: s.city_id.clone(),
            revolt: true,
            unit_count_on_hex: 0,
        };
        let export = revolt.city_overlay_scene(&input, parent).export_gpu(None);
        for sprite in &export.sprites {
            let draw = SpriteDraw::from_export(format!("revolt:{}", s.city_id), sprite);
            out.push((s.city_id.parse().expect("id"), draw.expect("glyph")));
        }
    }
    out
}

/// Screen box of the drawn pixels of a flame: the box of the canvas texels with alpha of
/// one half or more, mapped onto the screen rectangle `quad` of the billboard.
fn glyph_box(flame: &SpriteDraw, quad: [f64; 4]) -> [f64; 4] {
    let tex = flame.texture.as_ref().expect("glyph texture");
    let w = usize::try_from(tex.width).unwrap();
    let mut b = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for (i, px) in tex.rgba.as_chunks::<4>().0.iter().enumerate() {
        if px[3] >= 128 {
            let at = |v: usize| f64::from(u32::try_from(v).unwrap());
            let (x, y) = (at(i % w), at(i / w));
            b = [
                b[0].min(x),
                b[1].min(y),
                b[2].max(x + 1.0),
                b[3].max(y + 1.0),
            ];
        }
    }
    let (sx, sy) = (
        (quad[2] - quad[0]) / f64::from(tex.width),
        (quad[3] - quad[1]) / f64::from(tex.height),
    );
    [
        quad[0] + b[0] * sx,
        quad[1] + b[1] * sy,
        quad[0] + b[2] * sx,
        quad[1] + b[3] * sy,
    ]
}

/// The two ROIs of one city, whole 8 x 8 SSIM windows: the glyph above the top edge
/// `edge` of the badge (grown upwards) and the glyph below it (grown downwards).
fn city_rois(label: &str, cover: &str, glyph: [f64; 4], edge: f64) -> [serde_json::Value; 2] {
    let span = |len: f64| (len / 8.0).ceil().max(2.0) * 8.0;
    let w = span(glyph[2] - glyph[0]);
    let x = (f64::midpoint(glyph[0], glyph[2]) - w / 2.0).round();
    let above = span(edge.floor() - glyph[1].floor());
    let below = span(glyph[3].ceil() - edge.ceil());
    assert!(
        glyph[1] < edge && glyph[3] > edge,
        "{label}: badge over a part of the flame"
    );
    [
        serde_json::json!({ "label": label, "x": x, "y": edge.floor() - above, "w": w, "h": above }),
        serde_json::json!({ "label": cover, "x": x, "y": edge.ceil(), "w": w, "h": below }),
    ]
}

/// The wrong flame of a negative test.
fn spoil(mode: &str, flame: &mut SpriteDraw) {
    match mode {
        "shift" => flame.world.e[13] -= 0.2,
        "scale" => {
            for k in [0, 1, 2, 4, 5, 6] {
                flame.world.e[k] *= 0.75;
            }
        }
        "on-top" => flame.render_order = 13,
        "depth-write" => flame.depth_write = true,
        "none" | "wrong-city" => {}
        other => panic!("{MODE}={other}"),
    }
}

pub fn scene(
    full: &fixture::FullMap,
    scene: &str,
    cam: &WebInitialCamera,
    drop_first: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let revolting = engine_revolts();
    assert!(
        !revolting.is_empty() && revolting.len() < TOWNS.len(),
        "cities with and without a revolt: {revolting:?}"
    );
    let dtos: Vec<vm::CityViewDto> = TOWNS
        .iter()
        .map(|t| {
            let (q, r) = t.hex;
            let name = format!("Miasto{}", t.id);
            let mut dto = city_dto_era(t.id, t.owner, &name, t.population, t.era, q, r);
            dto.revolt = revolting.contains(&t.id);
            dto
        })
        .collect();
    let mut cities = view::city_renderer(&full.view);
    let mut revolt = RevoltRenderer::new();
    CityInputs::from_dto(&owners(), &dtos)
        .expect("city inputs")
        .sync_with_revolt(&mut cities, &mut revolt);
    // The flame of every city, revolting or not (ROIs).
    let mut every = RevoltRenderer::new();
    for t in &TOWNS {
        let id = t.id.to_string();
        every.sync_revolt(&id, cities.city(&id).expect("city group"), true);
    }

    let (mut batches, territory) = bands(full);
    batches.extend(city_batches(&cities));
    batches.extend(city_outline_batches(&cities));
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&dtos, &cities, &MapUiState::WEB_INITIAL)
        .expect("badges");
    let mut textures = HashMap::new();
    let badges = city_badge_sprites(
        &chips,
        &cities,
        Some(&BundledBadgeAssets),
        Some(1.0),
        &mut textures,
    )
    .expect("badge paint");
    assert_eq!(badges.len(), dtos.len(), "one badge per city");
    let world = cam.world();
    batches.extend(badges.iter().map(|s| s.batch_for_camera_world(&world)));

    let screen = |draw: &SpriteDraw| {
        let batch = draw.batch_for_camera_world(&world);
        batches_box(std::slice::from_ref(&batch), cam).expect("sprite in frame")
    };
    let mut rois = Vec::new();
    for ((id, flame), t) in flames(&every, &cities).iter().zip(&TOWNS) {
        assert_eq!(*id, t.id);
        let badge = badges
            .iter()
            .find(|b| b.label == format!("badge:{id}"))
            .expect("badge");
        let kind = if revolting.contains(id) {
            "revolt"
        } else {
            "calm"
        };
        let at = format!("{},{}", t.hex.0, t.hex.1);
        rois.extend(city_rois(
            &format!("{kind}@{at}"),
            &format!("cover@{at}"),
            glyph_box(flame, screen(flame)),
            screen(badge)[1],
        ));
    }

    let mode = env_label(MODE);
    let mut drawn = flames(&revolt, &cities);
    assert_eq!(drawn.len(), revolting.len(), "one flame per revolting city");
    match mode.as_deref() {
        Some("none") => drawn.clear(),
        Some("wrong-city") => {
            drawn = flames(&every, &cities);
            drawn.retain(|(id, _)| !revolting.contains(id));
        }
        _ => {}
    }
    if drop_first {
        drawn.remove(0);
    }
    for (_, flame) in &mut drawn {
        if let Some(mode) = &mode {
            spoil(mode, flame);
        }
        batches.push(flame.batch_for_camera_world(&world));
    }

    let civs: serde_json::Map<String, serde_json::Value> = TOWNS
        .iter()
        .map(|t| (t.owner.to_string(), t.civ.into()))
        .collect();
    let eras: serde_json::Map<String, serde_json::Value> = TOWNS
        .iter()
        .map(|t| (t.owner.to_string(), t.era.into()))
        .collect();
    let mut json = serde_json::json!({
        "cities": TOWNS.iter().map(|t| serde_json::json!({
            "id": t.id.to_string(), "ownerId": t.owner, "q": t.hex.0, "r": t.hex.1,
            "name": format!("Miasto{}", t.id), "population": t.population
        })).collect::<Vec<_>>(),
        "cityEra": eras,
        "cityCiv": civs,
        "revolt": revolting.iter().map(ToString::to_string).collect::<Vec<_>>(),
        "territory": territory,
        "roi": rois,
    });
    if scene == FAR {
        json["gameCamera"] = serde_json::json!({
            "target": [cam.target.0, cam.target.1], "dist": cam.cam_dist
        });
    }
    (batches, json)
}
