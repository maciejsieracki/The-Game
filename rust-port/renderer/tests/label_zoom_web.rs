//! R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223: how the camera zoom changes
//! the labels of the 3D map, against values written out of the web code
//! (pin `07d2fbd72`): the zoom limits, just below / above every LOD step, the
//! size, position, visibility and opacity of the badges and plates.
//!
//! No label has a zoom-dependent scale, opacity or visibility in the web:
//! world sizes are constant, `sizeAttenuation` is the three default `true`, so
//! the size on screen follows `1 / depth`. The zoom changes only the badge
//! texture density (`zoomLod.ts:161-189`), the drawing buffer
//! (`effectivePixelRatio`) and what is drawn around the labels
//! (`zoomLodFlags`, `smallPartLod.ts`).
//!
//! `WEB_*` boxes: measured in the web page (`entry.ts` `labelBoxes`, scenes
//! `labels_min_city`, `labels_min_unit`, `labels_max`, medium).

#![allow(clippy::float_cmp)]

use civ_renderer::camera::{CameraController, NoGate};
use civ_renderer::cities::sync::CityStatChips;
use civ_renderer::core::zoom_lod::{
    city_badge_lod_level_for_dist, effective_pixel_ratio, zoom_lod_for_camera,
};
use civ_renderer::models::cities::renderer::CityRenderer;
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HexCoord, HEX_R};
use civ_renderer::pick::three::{Mat4, Quat, Vec3};
use civ_renderer::raster::atlas::scale::badge_canvas_scale;
use civ_renderer::units::overlay::stat_plate::{build_stat_plate, StatPlateVitals};
use civ_renderer::view::{self, CityInputs, MapUiState};
use civ_view_model as vm;

/// Largest `f64` below a positive `x`.
fn below(x: f64) -> f64 {
    f64::from_bits(x.to_bits() - 1)
}

/// 24 x 16 meadow map (the size of the comparison scenes; the label hexes are
/// `laka` there too).
fn map() -> vm::MapViewDto {
    let mut hexes = Vec::new();
    for r in 0..16 {
        for q in 0..24 {
            hexes.push(vm::HexStaticDto {
                coord: vm::HexCoord::new(q, r),
                teren_bazowy: vm::Terrain::Laka,
                rzeka_krawedzie: Vec::new(),
            });
        }
    }
    vm::MapViewDto {
        width: 24,
        height: 16,
        seed: 0.0,
        hexes,
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    }
}

/// Roma, population 4, on hex 10,8: the first city of the scenes.
fn roma() -> vm::CityViewDto {
    serde_json::from_value(serde_json::json!({
        "id": 7, "ownerId": 0, "hex": { "q": 10, "r": 8 }, "name": "Roma",
        "population": 4.0, "level": 4.0, "wallKind": "none", "revolt": false,
        "besieged": false, "fogVisible": true, "unitCountOnHex": 0,
        "badge": {
            "cityName": "Roma", "population": 4.0, "defenseTier": 0, "civIconId": "grecy",
            "ownerColor": 0, "prodActive": false, "prodKind": null, "prodId": null,
            "prodItemName": null, "prodCategoryLabel": null, "prodPaused": false,
            "growthPercent": null, "growthStarving": false, "resourceWarning": false,
            "isCityState": false, "era": 1, "isCapital": false
        }
    }))
    .expect("city dto")
}

fn synced() -> (Vec<vm::CityViewDto>, CityRenderer, CityStatChips) {
    let fixture: serde_json::Value =
        serde_json::from_str(include_str!("fixtures/cities_sync/cities.json")).expect("fixture");
    let owners: Vec<vm::OwnerViewDto> =
        serde_json::from_value(fixture["owners"].clone()).expect("owners[]");
    let cities = vec![roma()];
    let mut models = view::city_renderer(&map());
    CityInputs::from_dto(&owners, &cities)
        .expect("city inputs")
        .sync(&mut models);
    let mut chips = CityStatChips::new(Some(1.0));
    chips
        .sync_after_city_models(&cities, &models, &MapUiState::WEB_INITIAL)
        .expect("badges");
    (cities, models, chips)
}

/// The game camera wheeled to a zoom limit and panned to `target`.
fn limit_camera(css: (f64, f64), out: bool, target: Option<(f64, f64)>) -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: css.0,
        height: css.1,
    };
    let mut c = CameraController::for_world_map(24, 16, rect);
    for _ in 0..200 {
        c.wheel(1.0, 1.0, if out { 100.0 } else { -100.0 }, &NoGate);
    }
    if let Some((x, z)) = target {
        c.focus_at(x, z, None);
    }
    c.pick_camera(far_clip_roblox(24, 16))
}

/// View-space point → buffer pixel.
fn to_px(cam: &PickCamera, (w, h): (f64, f64), v: Vec3) -> [f64; 2] {
    let p = v.apply_matrix4(&cam.matrices(w, h).projection);
    [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h]
}

/// Screen box of a badge sprite as three's sprite shader draws it
/// (`mvPosition` of the centre ± half the world scale, `sizeAttenuation`).
fn badge_box(
    cam: &PickCamera,
    buffer: (f64, f64),
    models: &CityRenderer,
    chips: &CityStatChips,
) -> [f64; 4] {
    let chip = &chips.chips()[0];
    let group = Mat4 {
        e: models
            .city("7")
            .expect("group")
            .model
            .local_matrix(civ_renderer::scene::ROOT)
            .e,
    };
    let [px, py, pz] = chip.sprite.position;
    let centre = Vec3::new(px, py, pz)
        .apply_matrix4(&group)
        .apply_matrix4(&cam.matrices(buffer.0, buffer.1).world.invert());
    // `cityGroup.scale` (cities.ts:573-574) times the sprite scale.
    let k = Vec3::new(group.e[0], group.e[1], group.e[2]).length() / 2.0;
    let (hw, hh) = (chip.sprite.scale[0] * k, chip.sprite.scale[1] * k);
    let a = to_px(
        cam,
        buffer,
        Vec3::new(centre.x - hw, centre.y + hh, centre.z),
    );
    let b = to_px(
        cam,
        buffer,
        Vec3::new(centre.x + hw, centre.y - hh, centre.z),
    );
    [a[0], a[1], b[0], b[1]]
}

fn assert_box(what: &str, got: [f64; 4], web: [f64; 4]) {
    for k in 0..4 {
        assert!(
            (got[k] - web[k]).abs() < 0.001,
            "{what}: rust {got:?} web {web:?}"
        );
    }
}

/// Badge `Roma` in the web page at `dist` 8/3, 640 x 400.
const WEB_BADGE_MIN: [f64; 4] = [
    -751.098_501_210_579_3,
    -157.875_307_071_512_17,
    1_391.098_501_210_585_3,
    433.075_590_148_119_55,
];
/// Badge `Roma` in the web page at `dist` 320, buffer 2880 x 1620.
const WEB_BADGE_MAX: [f64; 4] = [
    1_421.078_861_770_812_6,
    805.427_293_962_708,
    1_435.280_715_657_817_4,
    809.345_046_759_123_1,
];
/// Plate of unit 101 on hex 10,8 at `dist` 8/3, 640 x 400.
const WEB_PLATE_MIN: [f64; 4] = [
    187.837_371_440_559_25,
    162.335_394_055_092_22,
    452.162_628_559_443_93,
    249.249_122_667_065_05,
];
/// Plate of unit 101 on hex 15,7 at `dist` 320, buffer 2880 x 1620.
const WEB_PLATE_MAX: [f64; 4] = [
    1_469.009_152_499_073_3,
    801.775_127_754_785_2,
    1_472.217_789_572_478_3,
    802.830_171_131_464_2,
];

/// City badge: `cityBadgeLodLevelForDist` steps 5.5 and 11 (strict `<`,
/// `zoomLod.ts:161-183`), canvas scale 1 / 2 / 3 (`:165-169`) capped at 4 with
/// the DPI (`cityMapStatChip.ts:173-185`); the world size 0.52 (`:1120`), the
/// opacity and the visibility do not change.
#[test]
fn badge_scale_and_visibility_over_the_zoom_range() {
    let cases = [
        // dist, level, canvas scale at dpr 1, 2, 3
        (8.0 / 3.0, 2u8, [3.0, 4.0, 4.0]),
        (below(5.5), 2, [3.0, 4.0, 4.0]),
        (5.5, 1, [2.0, 4.0, 4.0]),
        (below(11.0), 1, [2.0, 4.0, 4.0]),
        (11.0, 0, [1.0, 2.0, 3.0]),
        (320.0, 0, [1.0, 2.0, 3.0]),
        (372.96, 0, [1.0, 2.0, 3.0]),
    ];
    let (cities, models, mut chips) = synced();
    for (dist, level, scales) in cases {
        assert_eq!(
            city_badge_lod_level_for_dist(dist).as_u8(),
            level,
            "dist {dist}"
        );
        for (dpr, want) in [1.0, 2.0, 3.0].into_iter().zip(scales) {
            let got = badge_canvas_scale(Some(dpr), Some(f64::from(level)));
            assert_eq!(got, want, "dist {dist} dpr {dpr}");
        }
        chips.set_badge_zoom_lod(dist);
        chips
            .sync_stat_chips(&cities, &models, &MapUiState::WEB_INITIAL)
            .expect("sync");
        let chip = chips.chip("7").expect("badge at every zoom");
        let s = &chip.sprite;
        assert!(chip.key.ends_with(&format!("|l{level}")), "{}", chip.key);
        assert!(s.visible, "dist {dist}");
        assert_eq!((s.material.opacity, s.material.depth_test), (1.0, false));
        assert_eq!(s.scale[1], 0.52, "dist {dist}");
        assert_eq!(s.position, [0.0, 0.92, 0.0]);
        // The purge leaves the texture of this level only, 48 CSS px tall.
        assert_eq!(chips.textures().len(), 1);
        assert_eq!(f64::from(chips.textures()[0].height), 48.0 * scales[0]);
    }
}

/// `resolveZoomLodLevel` steps t = 0.2 / 0.4 / 0.6 / 0.8 over the camera range
/// 8/3 .. 320 (`zoomLod.ts:36-48`), with `pixelRatioMul` and the flags of
/// `zoomLodFlags` (`:50-115`) and the drawing buffer ratio
/// `min(dpr, max(0.75, 2 · mul))` (`:117-120`, `pixelRatioMax` 2).
#[test]
fn zoom_ladder_at_the_limits_and_steps() {
    let (lo, hi) = (8.0 / 3.0, 320.0);
    let at = |t: f64| lo + t * (hi - lo);
    let e = 1e-9;
    let cases = [
        // dist, level, mul, styledDecor, rivers, shadows, ratio at dpr 1 / 2
        (lo, 0u8, 1.0, true, true, true, 1.0, 2.0),
        (at(0.2) - e, 0, 1.0, true, true, true, 1.0, 2.0),
        (at(0.2) + e, 1, 0.85, true, true, false, 1.0, 1.7),
        (at(0.4) - e, 1, 0.85, true, true, false, 1.0, 1.7),
        (at(0.4) + e, 2, 0.65, false, true, false, 1.0, 1.3),
        (at(0.6) - e, 2, 0.65, false, true, false, 1.0, 1.3),
        (at(0.6) + e, 3, 0.5, false, true, false, 1.0, 1.0),
        (at(0.8) - e, 3, 0.5, false, true, false, 1.0, 1.0),
        (at(0.8) + e, 4, 0.35, false, false, false, 0.75, 0.75),
        (hi, 4, 0.35, false, false, false, 0.75, 0.75),
    ];
    for (dist, level, mul, styled, rivers, shadows, r1, r2) in cases {
        let z = zoom_lod_for_camera(dist, lo, hi, true);
        assert_eq!(z.level.as_u8(), level, "dist {dist}");
        assert_eq!(z.flags.pixel_ratio_mul, mul, "dist {dist}");
        assert_eq!(
            (z.flags.styled_decor, z.flags.rivers, z.flags.shadows),
            (styled, rivers, shadows),
            "dist {dist}"
        );
        assert_eq!(effective_pixel_ratio(2.0, mul, Some(1.0)), r1);
        assert_eq!(effective_pixel_ratio(2.0, mul, Some(2.0)), r2);
    }
}

/// Size and position of the badge on screen at both zoom limits = the boxes
/// of the web page.
#[test]
fn badge_screen_box_at_both_limits_is_the_web_one() {
    let (cities, models, mut chips) = synced();
    let ui = MapUiState::WEB_INITIAL;

    let far = limit_camera((3840.0, 2160.0), true, None);
    assert_eq!(far.dist, 320.0);
    chips.set_badge_zoom_lod(far.dist);
    chips.sync_stat_chips(&cities, &models, &ui).expect("sync");
    let got = badge_box(&far, (2880.0, 1620.0), &models, &chips);
    assert_box("badge max", got, WEB_BADGE_MAX);

    let near = limit_camera(
        (640.0, 400.0),
        false,
        Some((24.248_711_305_964_28, 10.738_595_447_159_794)),
    );
    assert_eq!(near.dist, 8.0 / 3.0);
    chips.set_badge_zoom_lod(near.dist);
    chips.sync_stat_chips(&cities, &models, &ui).expect("sync");
    let got = badge_box(&near, (640.0, 400.0), &models, &chips);
    // Canvas 3x: the aspect rounds like the web canvas, hence the same box.
    assert_box("badge min", got, WEB_BADGE_MIN);
}

/// Screen box of the background quad and bars of a stat plate standing on
/// meadow hex `(q, r)`.
fn plate_box(cam: &PickCamera, buffer: (f64, f64), (q, r): (i32, i32)) -> [f64; 4] {
    let tree = build_stat_plate(
        None,
        &StatPlateVitals {
            ruch_left: Some(2.0),
            ruch_max: Some(2.0),
            hp: Some(10.0),
            hp_max: Some(10.0),
            field_power_m: None,
            owner_color: None,
        },
    );
    let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
    // `_tokenPlacement`: terrain top + TOKEN_LIFT.
    let top =
        civ_renderer::models::cities::renderer::terrain_top_y(view::terrain(vm::Terrain::Laka))
            + 0.01;
    let token = Mat4::compose(
        Vec3::new(x, top, z),
        Quat::from_euler_xyz(0.0, 0.0, 0.0),
        Vec3::new(1.0, 1.0, 1.0),
    );
    let mut worlds: Vec<Mat4> = Vec::new();
    let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    let view_m = cam.matrices(buffer.0, buffer.1).world.invert();
    for n in &tree.nodes {
        let local = Mat4::compose(
            Vec3::new(n.position[0], n.position[1], n.position[2]),
            Quat::from_euler_xyz(n.rotation[0], n.rotation[1], n.rotation[2]),
            Vec3::new(n.scale[0], n.scale[1], n.scale[2]),
        );
        let parent = n.parent.map_or(token, |p| worlds[p]);
        let world = Mat4::multiply(&parent, &local);
        worlds.push(world);
        if let civ_renderer::units::overlay::NodeKind::Mesh { geometry, .. } = &n.kind {
            assert!(n.visible, "full bars");
            for v in geometry.mesh().positions.as_chunks::<3>().0 {
                let p = Vec3::new(f64::from(v[0]), f64::from(v[1]), f64::from(v[2]))
                    .apply_matrix4(&world)
                    .apply_matrix4(&view_m);
                let [px, py] = to_px(cam, buffer, p);
                bb = [bb[0].min(px), bb[1].min(py), bb[2].max(px), bb[3].max(py)];
            }
        }
    }
    bb
}

/// Size and position of the unit stat plate at both zoom limits = the web.
#[test]
fn plate_screen_box_at_both_limits_is_the_web_one() {
    let near = limit_camera(
        (640.0, 400.0),
        false,
        Some((24.248_711_305_964_28, 10.937_451_547_950_864)),
    );
    let got = plate_box(&near, (640.0, 400.0), (10, 8));
    assert_box("plate min", got, WEB_PLATE_MIN);
    let far = limit_camera((3840.0, 2160.0), true, None);
    let got = plate_box(&far, (2880.0, 1620.0), (15, 7));
    assert_box("plate max", got, WEB_PLATE_MAX);
}

/// The other label sprites of the map: constant world size, opacity and
/// draw order in the web, whatever the zoom.
#[test]
fn other_label_sprites_have_the_web_world_size() {
    use civ_renderer::cities::overlay::{okolica, worker_field};
    use civ_renderer::cities::revolt::sprite::{REVOLT_SPRITE_POSITION, REVOLT_SPRITE_SCALE};
    use civ_renderer::map_units::consts as c;
    use civ_renderer::models::misc::OverlayMap;
    // cities.ts:827-828.
    assert_eq!(REVOLT_SPRITE_SCALE, [0.9, 0.9, 1.0]);
    assert_eq!(REVOLT_SPRITE_POSITION, [0.0, 1.35, 0.0]);
    // workerFieldOverlay.ts:12-14, :123-125.
    let w = worker_field::worker_icon_sprite(0.0, 0.0);
    assert_eq!((w.scale, w.material.opacity), ([0.72, 0.72, 1.0], 0.9));
    assert_eq!(w.render_order, 18);
    // cityOkolicaOverlay.ts:81, :221-226 (label 64 px tall).
    let map = OverlayMap {
        hexes: std::iter::once(((0, 0), view::terrain(vm::Terrain::Laka))).collect(),
        seed: None,
    };
    let y = okolica::yield_label_sprite(&map, (0, 0), 64.0);
    assert_eq!(y.scale, [1.35 * 1.04, 0.5 * (1.35 * 1.04), 1.0]);
    assert_eq!((y.material.opacity, y.render_order), (1.0, 20));
    // units.ts:6689, :6708 route turn label; :6489-6490 stack badge.
    assert_eq!(
        (c::PATH_LABEL_SCALE, c::PATH_LABEL_RENDER_ORDER),
        ((0.55, 0.22), 12)
    );
    assert_eq!(
        (c::STACK_BADGE_SCALE, c::STACK_BADGE_RENDER_ORDER),
        (0.38, 10)
    );
    // units.ts:6300.
    assert_eq!(c::STACK_BADGE_POSITION, (0.28, 0.55, 0.15));

    // Suffering icons, units.ts:277-314 (constants) and :6362-6366 (use):
    // one cause 0.85 centred, both causes 0.58 at x -0.30 (hunger) and
    // +0.30 (gold); y 0.78, z 0.10; opacity 0.30 / 0.46; renderOrder 15.
    // HEX_R = 1.
    use civ_renderer::map_units::SufferingIcon;
    assert_eq!(HEX_R, 1.0);
    for (what, icon, scale, x, opacity) in [
        ("hunger", SufferingIcon::starving(false), 0.85, 0.0, 0.30),
        (
            "hunger, pair",
            SufferingIcon::starving(true),
            0.58,
            -0.30,
            0.30,
        ),
        ("gold", SufferingIcon::gold_deficit(false), 0.85, 0.0, 0.46),
        (
            "gold, pair",
            SufferingIcon::gold_deficit(true),
            0.58,
            0.30,
            0.46,
        ),
    ] {
        assert_eq!(icon.scale, scale, "{what}");
        assert_eq!(icon.position, (x, 0.78, 0.10), "{what}");
        assert_eq!(icon.opacity, opacity, "{what}");
        assert_eq!(icon.render_order, 15, "{what}");
    }
}

/// The sprites the GPU layer draws for the stack display of
/// `UnitRenderer.sync` (`units.ts:6266-6371`), against the web values.
#[cfg(feature = "gpu")]
#[test]
fn unit_label_sprites_are_drawn_with_the_web_values() {
    use civ_renderer::gpu::{
        unit_batches, unit_label_sprites, unit_plate_batches, SpriteDraw, UnitLabelTextures,
    };
    use civ_renderer::map_units::MapUnitRenderer;

    let unit = |id: u64, q: i32, r: i32| -> vm::UnitViewDto {
        serde_json::from_value(serde_json::json!({
            "id": id, "ownerId": 0, "typeId": "Wojownik", "category": "maczuga",
            "hex": { "q": q, "r": r }, "ruchMax": 2.0, "ruchLeft": 2.0, "hp": 10.0,
            "hpMax": 10.0, "embarked": false, "inGarnizon": false, "isGeneral": false,
            "veteranStars": 0, "armorBadgeLevel": 0, "softBadgeLevel": 0, "dimmed": false
        }))
        .expect("unit dto")
    };
    let units = [unit(1, 2, 2), unit(2, 5, 2), unit(3, 8, 2), unit(4, 11, 2)];
    let stack: vm::StackViewDto = serde_json::from_value(serde_json::json!({
        "visibleIds": [1, 2, 3], "badgeByRepId": [[1, 3], [2, 1], [4, 5]],
        "starvingRepIds": [1, 2, 4], "goldDeficitRepIds": [1, 3, 4], "vitalsByRepId": []
    }))
    .expect("stack dto");
    let mut r = MapUnitRenderer::new((0..12).flat_map(|q| {
        (0..6).map(move |r| (HexCoord::new(q, r), view::terrain(vm::Terrain::Laka)))
    }));
    // Unit 3 stands on a city hex: token scale 1.22 (units.ts:266, :5999).
    r.set_city_hex_keys(std::iter::once(HexCoord::new(8, 2)).collect());
    r.sync(&units, Some(&stack)).expect("sync");
    let mut textures = UnitLabelTextures::default();
    let sprites = unit_label_sprites(&r, &mut textures).expect("paint");
    // Unit 2 has a count of 1 (no badge); unit 4 is hidden.
    let labels: Vec<&str> = sprites.iter().map(|s| s.label.as_str()).collect();
    assert_eq!(
        labels,
        ["stack:1", "starving:1", "gold:1", "starving:2", "gold:3"]
    );
    let check =
        |s: &SpriteDraw, unit: &str, k: f64, at: [f64; 3], scale: f64, opacity: f32, order| {
            let token = r.token(unit).expect("token").position();
            let p = s.world.position();
            for (got, want) in [
                (p.x, token.0 + at[0] * k),
                (p.y, token.1 + at[1] * k),
                (p.z, token.2 + at[2] * k),
                (s.world_scale()[0], scale * k),
                (s.world_scale()[1], scale * k),
            ] {
                assert!((got - want).abs() < 1e-12, "{}: {got} web {want}", s.label);
            }
            assert_eq!((s.opacity, s.render_order), (opacity, order), "{}", s.label);
            assert_eq!(
                (s.transparent, s.depth_test, s.depth_write),
                (true, false, true)
            );
            assert!(s.size_attenuation);
            // `new THREE.CanvasTexture(canvas)`: NoColorSpace, mipmaps, flipY.
            let t = s.texture.as_ref().expect("canvas");
            assert_eq!((t.srgb, t.mipmaps, t.flip_y), (false, true, true));
            assert_eq!(t.width, if order == 10 { 64 } else { 128 });
            assert!(
                t.rgba.as_chunks::<4>().0.iter().any(|p| p[3] > 0),
                "{} painted",
                s.label
            );
        };
    check(&sprites[0], "1", 1.0, [0.28, 0.55, 0.15], 0.38, 1.0, 10);
    check(&sprites[1], "1", 1.0, [-0.30, 0.78, 0.10], 0.58, 0.30, 15);
    check(&sprites[2], "1", 1.0, [0.30, 0.78, 0.10], 0.58, 0.46, 15);
    check(&sprites[3], "2", 1.0, [0.0, 0.78, 0.10], 0.85, 0.30, 15);
    check(&sprites[4], "3", 1.22, [0.0, 0.78, 0.10], 0.85, 0.46, 15);
    // On a city hex the token group has `renderOrder` 55 (`units.ts:5999-6002`):
    // the `groupOrder` of its own children, not of the groups in it (the plate).
    let orders: Vec<i32> = sprites.iter().map(|s| s.group_order).collect();
    assert_eq!(orders, [0, 0, 0, 0, 55]);
    for b in unit_batches(&r).iter().filter(|b| b.material.transparent) {
        let want = if b.label.starts_with("unit:3#") {
            55
        } else {
            0
        };
        assert_eq!(b.group_order, want, "ring {}", b.label);
    }
    assert!(unit_plate_batches(&r).iter().all(|b| b.group_order == 0));

    // Solid canvas colours of the web code: coin gold and bar
    // (units.ts:6438, :6452), stack disc (:6475).
    let px = |s: &SpriteDraw, x: usize, y: usize| {
        let t = s.texture.as_ref().expect("canvas");
        let i = (y * t.width as usize + x) * 4;
        [t.rgba[i], t.rgba[i + 1], t.rgba[i + 2], t.rgba[i + 3]]
    };
    assert_eq!(px(&sprites[2], 64, 64), [0xc0, 0x28, 0x1e, 255]);
    assert_eq!(px(&sprites[2], 50, 50), [0xe8, 0xc8, 0x4a, 255]);
    // The bar runs from the lower left to the upper right.
    assert_eq!(px(&sprites[2], 94, 34), [0xc0, 0x28, 0x1e, 255]);
    let disc = px(&sprites[0], 32, 12);
    assert_eq!(disc[3], 235, "alpha 0.92");
    assert!(px(&sprites[1], 2, 2)[3] == 0, "skull without a background");
}

/// Worker icons and yield labels as drawn (`workerFieldOverlay.ts:111-156`,
/// `:176-194`; `cityOkolicaOverlay.ts:214-237`).
#[cfg(feature = "gpu")]
#[test]
fn field_label_sprites_are_drawn_with_the_web_values() {
    use civ_renderer::cities::overlay::okolica::{
        build_city_okolica_overlay, CityOkolicaOverlayParams, OkolicaMap, TileYield,
    };
    use civ_renderer::cities::overlay::worker_field::{
        sync_worker_field_overlay, sync_worker_field_overlay_fog,
    };
    use civ_renderer::gpu::{worker_icon_sprites, yield_label_sprites};
    use civ_renderer::models::misc::{HexKeySet, OverlayMap};

    let laka = view::terrain(vm::Terrain::Laka);
    let map = OverlayMap {
        hexes: (0..4).map(|q| ((q, 0), laka)).collect(),
        seed: None,
    };
    let worked = [((0, 0), 0.0), ((1, 0), 1.0), ((2, 0), 0.0)];
    let mut overlay = sync_worker_field_overlay(&map, &worked, Some(0.0)).expect("icons");
    // Hex 1 explored only (dimmed), hex 2 unknown (hidden).
    sync_worker_field_overlay_fog(
        Some(&mut overlay),
        &std::iter::once((0, 0)).collect::<std::collections::HashSet<_>>(),
        &[(0, 0), (1, 0)]
            .into_iter()
            .collect::<std::collections::HashSet<_>>(),
        true,
    );
    let mut textures = std::collections::HashMap::new();
    let icons = worker_icon_sprites(&overlay, &mut textures).expect("paint");
    let labels: Vec<&str> = icons.iter().map(|s| s.label.as_str()).collect();
    assert_eq!(labels, ["worker:0,0", "worker:1,0"]);
    assert_eq!(textures.len(), 2, "one canvas per owner and ring");
    assert_ne!(icons[0].texture, icons[1].texture);
    assert_eq!(icons[0].opacity, 0.9);
    assert!(icons[1].opacity < 0.9 && icons[1].opacity > 0.0);

    let worked = HexKeySet::new(&[(1, 0)]);
    let overlay = build_city_okolica_overlay(
        &OkolicaMap {
            map: map.clone(),
            covering_improvement: std::collections::HashSet::new(),
        },
        &CityOkolicaOverlayParams {
            city_q: 0,
            city_r: 0,
            range: 2.0,
            worked_keys: &worked,
            // Hex 2 yields nothing: no label.
            yield_of: &|q, _| TileYield {
                zywnosc: Some(if q == 2 { 0.0 } else { 2.0 }),
                ..TileYield::default()
            },
            show_yields: None,
            owner_id: None,
        },
    )
    .expect("labels");
    let yields = yield_label_sprites(&overlay);
    let labels: Vec<&str> = yields.iter().map(|s| s.label.as_str()).collect();
    assert_eq!(labels, ["yield:0,0", "yield:1,0"]);

    // hexTopY offsets: icon 0.18, label 0.05 + 0.38 of its height.
    let top = civ_renderer::models::cities::renderer::terrain_top_y(laka);
    // One row: 46 px, worked 68 px (`makeLabelSprite` `h`).
    let h = [1.35 * 1.04 * 46.0 / 128.0, 1.35 * 1.04 * 68.0 / 128.0];
    for (s, q, scale, y, order) in [
        (&icons[0], 0, [0.72, 0.72], 0.18, 18),
        (&icons[1], 1, [0.72, 0.72], 0.18, 18),
        (&yields[0], 0, [1.35 * 1.04, h[0]], 0.05 + 0.38 * h[0], 20),
        (&yields[1], 1, [1.35 * 1.04, h[1]], 0.05 + 0.38 * h[1], 20),
    ] {
        let (x, z) = axial_to_world(HexCoord::new(q, 0), HEX_R);
        let p = s.world.position();
        for (got, want) in [
            (p.x, x),
            (p.y, top + y),
            (p.z, z),
            (s.world_scale()[0], scale[0]),
            (s.world_scale()[1], scale[1]),
        ] {
            assert!((got - want).abs() < 1e-9, "{}: {got} web {want}", s.label);
        }
        assert_eq!(s.render_order, order);
        assert_eq!(
            (s.transparent, s.depth_test, s.depth_write),
            (true, false, false)
        );
        let t = s.texture.as_ref().expect("canvas");
        assert_eq!((t.srgb, t.mipmaps, t.flip_y), (true, false, true));
    }
    assert_eq!(yields[0].opacity, 1.0);
}

/// `SmallPartLod` cut-off (`smallPartLod.ts:82-83`, `:99`), values computed
/// with the web formula in node; the labels themselves are never cut.
#[cfg(feature = "gpu")]
#[test]
fn small_part_cutoff_is_the_web_one() {
    use civ_renderer::gpu::small_part_cutoff;
    for (dist, viewport_h, want) in [
        (8.0 / 3.0, 400.0, 0.018_294_065_704_865_35),
        (11.0, 1080.0, 0.028_786_066_559_717_68),
        (45.0, 1080.0, 0.112_149_824_236_519_54),
        (320.0, 400.0, 2.135_340_743_440_232_7),
        (320.0, 1080.0, 0.862_428_312_296_506_8),
        (320.0, 2160.0, 0.436_933_022_793_843_6),
        (372.96, 1080.0, 0.965_919_709_772_087_7),
    ] {
        let got = small_part_cutoff(dist, 50.0, viewport_h);
        assert!((got - want).abs() < 1e-14, "dist {dist}: {got} web {want}");
    }
}
