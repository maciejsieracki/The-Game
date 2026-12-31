//! R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223: the drawn signs of the unit tokens
//! (veteran stars, commander star, Barracks / Forge badges, owner medallion)
//! and the band of a general, against values written out of the web code at
//! pin `07d2fbd72`, not of the port's constants. The batches come from the state
//! of `MapUnitRenderer::sync`, so a sign that is kept but not drawn fails.
//!
//! What the screenshot scenes (`token_signs`, `general_ring*`) cannot tell is
//! checked here: material state, draw order, the LOD steps, the empty cases.
#![cfg(feature = "gpu")]
#![allow(clippy::float_cmp)]

use civ_renderer::gpu::{
    casts_shadow, general_ring_batches, receives_fog, receives_shadow, unit_sign_batches,
    BatchMaterial, FaceSide, MeshBatch, Shading, TokenSignTextures,
};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::units::overlay::bundled::BundledTokenAssets;
use civ_renderer::units::overlay::emblem::OwnerEmblemContext;
use civ_renderer::view;
use civ_view_model as vm;

/// `BADGE_ROW_Y` (`unitStatPlate.ts:195`) = `VETERAN_BADGE_RESERVED_Y`.
const ROW_Y: f64 = 1.27;

/// A unit with `[stars, armour level, soft level]`.
fn unit(
    id: u64,
    owner: u64,
    (q, r): (i32, i32),
    levels: [u8; 3],
    general: bool,
) -> vm::UnitViewDto {
    serde_json::from_value(serde_json::json!({
        "id": id, "ownerId": owner, "typeId": "Wojownik", "category": "maczuga",
        "hex": { "q": q, "r": r }, "ruchMax": 2.0, "ruchLeft": 2.0, "hp": 10.0,
        "hpMax": 10.0, "embarked": false, "inGarnizon": false, "isGeneral": general,
        "veteranStars": levels[0], "armorBadgeLevel": levels[1],
        "softBadgeLevel": levels[2], "dimmed": false
    }))
    .expect("unit dto")
}

/// 16 x 12 meadow with one hill (6,3) and one mountain (9,9).
fn renderer() -> MapUnitRenderer {
    let terrain = |q, r| match (q, r) {
        (6, 3) => vm::Terrain::Wzgorza,
        (9, 9) => vm::Terrain::Gory,
        _ => vm::Terrain::Laka,
    };
    MapUnitRenderer::new(
        (0..16).flat_map(|q| {
            (0..12).map(move |r| (HexCoord::new(q, r), view::terrain(terrain(q, r))))
        }),
    )
}

fn draw(r: &MapUnitRenderer, lod: Option<f64>) -> Vec<MeshBatch> {
    unit_sign_batches(
        r,
        &BundledTokenAssets,
        &mut TokenSignTextures::default(),
        lod,
    )
}

/// Signs per label without the node suffix, in draw list order.
fn counts(batches: &[MeshBatch]) -> Vec<(String, usize)> {
    let mut out: Vec<(String, usize)> = Vec::new();
    for b in batches {
        let l = b.label.split(['/', '#']).next().unwrap().to_owned();
        match out.last_mut() {
            Some((k, n)) if *k == l => *n += 1,
            _ => out.push((l, 1)),
        }
    }
    out
}

fn named<'a>(batches: &'a [MeshBatch], label: &str) -> Vec<&'a MeshBatch> {
    batches
        .iter()
        .filter(|b| b.label.starts_with(&format!("{label}/")))
        .collect()
}

fn near(got: f64, want: f64, what: &str) {
    assert!((got - want).abs() < 2e-6, "{what}: {got} web {want}");
}

/// The matrix is `token · T(0, y, 0) · Rx(-52°) · T(x, 0, z) · S(sx, sy, 1)`
/// with a token scale `k`.
fn check_place(b: &MeshBatch, token: (f64, f64, f64), k: f64, at: [f64; 3], s: f64) {
    let (sin, cos) = 52.0_f64.to_radians().sin_cos();
    let [x, y, z] = at;
    let m = b.matrices[0].map(f64::from);
    let l = &b.label;
    near(m[12], token.0 + k * x, l);
    near(m[13], token.1 + k * (y + z * sin), l);
    near(m[14], token.2 + k * z * cos, l);
    let axes = [
        [k * s, 0.0, 0.0],
        [0.0, k * s * cos, -k * s * sin],
        [0.0, k * sin, k * cos],
    ];
    for (c, want) in axes.iter().enumerate() {
        for row in 0..3 {
            near(m[c * 4 + row], want[row], l);
        }
    }
}

/// Linear colour of `0xRRGGBB` times `f`.
fn linear(hex: u32, f: f64) -> [f64; 3] {
    [16, 8, 0].map(|sh| {
        let c = f64::from((hex >> sh) & 255) / 255.0;
        f * if c < 0.04045 {
            c * 0.077_399_380_8
        } else {
            (c * 0.947_867_298_6 + 0.052_132_701_4).powf(2.4)
        }
    })
}

fn check_colour(got: [f32; 3], want: [f64; 3], what: &str) {
    for k in 0..3 {
        near(f64::from(got[k]), want[k], what);
    }
}

/// `starOffsetsX` (`unitVeteranBadges.ts:216-221`): spacing 0.158.
fn star_xs(n: u8) -> Vec<f64> {
    match n {
        0 => vec![],
        1 => vec![0.0],
        2 => vec![-0.079, 0.079],
        _ => vec![-0.158, 0.0, 0.158],
    }
}

/// A gold star or its dark outline (`:170-196`, `:229-247`, `:287-300`).
fn check_star(b: &MeshBatch, outline: bool) {
    let (hex, emissive, metalness, roughness) = if outline {
        (0x24_1703, 0.0, 0.0, 0.95)
    } else {
        (0xff_d24a, 0.45, 0.85, 0.28)
    };
    check_colour(b.colors[0], linear(hex, 1.0), &b.label);
    check_colour(b.material.emissive, linear(hex, emissive), &b.label);
    assert_eq!(
        b.material,
        BatchMaterial {
            shading: Shading::Standard {
                metalness,
                roughness
            },
            flat: false,
            emissive: b.material.emissive,
            opacity: 1.0,
            transparent: false,
            depth_write: true,
            depth_test: true,
            side: FaceSide::Front,
            polygon_offset: None,
        }
    );
    assert_eq!((b.render_order, b.texture.is_none()), (0, true));
    // 36 triangles; five arms of 0.072, five notches of 0.42 · 0.072; first arm
    // up; thickness 0.020.
    assert_eq!(b.indices.len(), 36 * 3);
    assert_eq!(b.normals.len(), b.positions.len());
    let mut arms = 0;
    for p in b.positions.as_chunks::<3>().0 {
        let [x, y, z] = [p[0], p[1], p[2]].map(f64::from);
        let r = x.hypot(y);
        assert!(
            (r - 0.072).abs() < 1e-6 || (r - 0.030_24).abs() < 1e-6,
            "r {r}"
        );
        assert!(z.abs() < 1e-9 || (z - 0.02).abs() < 1e-6, "z {z}");
        if x.abs() < 1e-6 && (y - 0.072).abs() < 1e-6 {
            arms += 1;
        }
    }
    assert!(arms > 0, "an arm points up");
    assert!(!casts_shadow(b) && !receives_shadow(b) && receives_fog(b));
}

#[test]
fn stars_follow_the_level_and_the_web_geometry() {
    let mut r = renderer();
    let units: Vec<_> = (0..4u8)
        .map(|n| {
            unit(
                u64::from(n) + 1,
                u64::from(n),
                (2 + 3 * i32::from(n), 6),
                [n, 0, 0],
                false,
            )
        })
        .collect();
    r.sync(&units, None).expect("sync");
    let all = draw(&r, None);
    // No star at level 0; an outline and a gold star per star; own and foreign
    // owners alike.
    assert_eq!(
        counts(&all),
        [("stars:2", 2), ("stars:3", 4), ("stars:4", 6)].map(|(l, n)| (l.to_owned(), n))
    );
    for n in 1..4u8 {
        let id = (n + 1).to_string();
        let token = r.token(&id).expect("token").position();
        let own = named(&all, &format!("stars:{id}"));
        for (pair, x) in own.as_chunks::<2>().0.iter().zip(star_xs(n)) {
            check_star(pair[0], true);
            check_place(pair[0], token, 1.0, [x, ROW_Y, -0.012], 1.3);
            check_star(pair[1], false);
            check_place(pair[1], token, 1.0, [x, ROW_Y, 0.0], 1.0);
        }
    }
}

#[test]
fn commander_star_comes_from_the_unit_or_the_stack() {
    let mut r = renderer();
    let units = [
        unit(1, 0, (3, 6), [0; 3], true),
        unit(2, 1, (6, 6), [0; 3], false),
        unit(3, 0, (9, 6), [3, 3, 3], true),
    ];
    let vitals = |cmd: bool, l: u8| {
        serde_json::json!({
            "ruchLeft": 1, "ruchMax": 2, "hp": 5, "hpMax": 10, "fieldPowerM": 0, "count": 2,
            "armorBadgeLevel": l, "softBadgeLevel": l, "veteranLevel": 1, "veteranStars": l,
            "hasCommander": cmd
        })
    };
    // `vitals ? vitals.hasCommander : unit.isGeneral === true` (units.ts:6208).
    let stack: vm::StackViewDto = serde_json::from_value(serde_json::json!({
        "visibleIds": [1, 2, 3], "badgeByRepId": [], "starvingRepIds": [],
        "goldDeficitRepIds": [],
        "vitalsByRepId": [[2, vitals(true, 1)], [3, vitals(false, 0)]]
    }))
    .expect("stack");
    r.sync(&units, Some(&stack)).expect("sync");
    let all = draw(&r, None);
    assert_eq!(
        counts(&all),
        [
            ("commander:1", 2),
            ("commander:2", 2),
            ("barracks:2", 1),
            ("forge:2", 1),
            ("stars:2", 2)
        ]
        .map(|(l, n)| (l.to_owned(), n))
    );
    for id in ["1", "2"] {
        let token = r.token(id).expect("token").position();
        let own = named(&all, &format!("commander:{id}"));
        check_star(own[0], true);
        check_place(own[0], token, 1.0, [0.0, ROW_Y + 0.25, -0.012], 1.3 * 1.6);
        check_star(own[1], false);
        check_place(own[1], token, 1.0, [0.0, ROW_Y + 0.25, 0.0], 1.6);
    }
    let bands: Vec<String> = general_ring_batches(&r)
        .into_iter()
        .map(|b| b.label)
        .collect();
    assert_eq!(bands, ["general:1#0", "general:2#0"]);
}

/// `makeFlatMaterial(0xffffff, map)` (`unitStatPlate.ts:379-393`).
fn check_flat_quad(b: &MeshBatch, order: i32) {
    assert_eq!(
        b.material,
        BatchMaterial {
            shading: Shading::EmissiveMap,
            flat: false,
            emissive: [0.0; 3],
            opacity: 1.0,
            transparent: true,
            depth_write: false,
            depth_test: false,
            side: FaceSide::Double,
            polygon_offset: None,
        }
    );
    assert_eq!((b.colors[0], b.render_order), ([1.0; 3], order));
    // Sort point of three `projectObject`: the bounding sphere centre.
    assert_eq!(b.sort_center, Some([0.0; 3]));
    // PlaneGeometry(1, 1) with the whole canvas on it.
    assert_eq!(
        b.positions,
        [-0.5, 0.5, 0.0, 0.5, 0.5, 0.0, -0.5, -0.5, 0.0, 0.5, -0.5, 0.0]
    );
    assert_eq!(b.uvs, [0.0, 1.0, 1.0, 1.0, 0.0, 0.0, 1.0, 0.0]);
    assert!(!casts_shadow(b) && !receives_shadow(b) && receives_fog(b));
}

fn pixel(b: &MeshBatch, x: usize, y: usize) -> [u8; 4] {
    let t = b.texture.as_ref().expect("canvas");
    assert_eq!(
        (t.width, t.height, t.srgb, t.flip_y),
        (128, 128, true, true)
    );
    let i = (y * 128 + x) * 4;
    [t.rgba[i], t.rgba[i + 1], t.rgba[i + 2], t.rgba[i + 3]]
}

#[test]
fn upgrade_badges_follow_level_side_and_star_count() {
    // PATH_BADGE_COLOR (unitUpgradeBadges.ts:115-119).
    const COLOUR: [[u8; 4]; 3] = [
        [0xb9, 0x76, 0x2e, 255],
        [0xd6, 0xe2, 0xee, 255],
        [0xf2, 0xa8, 0x1c, 255],
    ];
    // iconCenterX(stars) (:213-233): 0.17; 0.0936 + 0.17; + 0.079 a star.
    const X: [f64; 4] = [0.17, 0.2636, 0.3426, 0.4216];
    let mut r = renderer();
    let mut icons = std::collections::HashMap::new();
    for stars in 0..4u8 {
        for armor in 0..4u8 {
            for soft in 0..4u8 {
                let u = unit(1, 5, (4, 6), [stars, armor, soft], false);
                r.sync(&[u], None).expect("sync");
                let all = draw(&r, None);
                let token = r.token("1").expect("token").position();
                for (kind, level, side) in [("barracks", soft, -1.0), ("forge", armor, 1.0)] {
                    let own = named(&all, &format!("{kind}:1"));
                    assert_eq!(own.len(), usize::from(level != 0), "{kind} {level}");
                    let Some(b) = own.first() else { continue };
                    check_flat_quad(b, 13);
                    check_place(
                        b,
                        token,
                        1.0,
                        [side * X[usize::from(stars)], ROW_Y, 0.03],
                        0.24,
                    );
                    // Middle of the 9 px border (x = 7) and the dark tile.
                    assert_eq!(
                        pixel(b, 7, 64),
                        COLOUR[usize::from(level) - 1],
                        "{kind} {level}"
                    );
                    assert_eq!(pixel(b, 16, 64)[..3], [10, 14, 22], "tile");
                    assert!(b.texture.as_ref().unwrap().mipmaps);
                    icons.insert((kind, level), b.texture.clone());
                }
            }
        }
    }
    // Two icons in three colours, all different.
    let v: Vec<_> = icons.values().collect();
    assert_eq!(v.len(), 6);
    for i in 0..6 {
        assert!(v[i + 1..].iter().all(|o| *o != v[i]));
    }
}

fn emblem(
    civ: &str,
    era: f64,
    city_state: bool,
    barb: bool,
    ring: Option<&str>,
) -> OwnerEmblemContext {
    OwnerEmblemContext {
        civ_id: Some(civ.to_owned()),
        era,
        is_city_state: city_state,
        is_barbarian: barb,
        ring_hex: ring.map(str::to_owned),
    }
}

#[test]
fn owner_medallion_for_every_kind_of_owner() {
    let mut r = renderer();
    let units: Vec<_> = (0..5u64)
        .map(|o| {
            unit(
                o + 1,
                o,
                (2 + 2 * i32::try_from(o).unwrap(), 6),
                [0; 3],
                false,
            )
        })
        .collect();
    r.sync(&units, None).expect("sync");
    assert!(draw(&r, None).is_empty(), "no resolver, no medallion");
    r.set_owner_emblem_resolver(Some(Box::new(|o| match o {
        0 => Some(emblem("grecy", 1.0, false, false, Some("#2F6FD0"))),
        1 => Some(emblem("grecy", 1.0, true, false, Some("#2F6FD0"))),
        2 => Some(emblem("grecy", 1.0, true, true, None)),
        3 => Some(emblem("egipt", 2.0, false, false, None)),
        _ => None,
    })));
    r.sync(&units, None).expect("sync");
    let mut textures = TokenSignTextures::default();
    let all = unit_sign_batches(&r, &BundledTokenAssets, &mut textures, None);
    assert_eq!(
        counts(&all),
        [
            ("owner:1", 1),
            ("owner:2", 1),
            ("owner:3", 1),
            ("owner:4", 1)
        ]
        .map(|(l, n)| (l.to_owned(), n))
    );
    // Ring: own border colour; city-state; barbarian; brass (unitOwnerEmblem.ts
    // RING_COLOR); radius 54, width 14 on a 128 px canvas.
    let rings = [
        [0x2f, 0x6f, 0xd0, 255],
        [0xb9, 0xc8, 0xd8, 255],
        [0xc8, 0x40, 0x40, 255],
        [0xe8, 0xd8, 0x8a, 255],
    ];
    for ((b, ring), id) in all.iter().zip(rings).zip(["1", "2", "3", "4"]) {
        check_flat_quad(b, 14);
        // -(0.59 / 2 + 0.006 + 0.80 / 2), PLATE_BG_Y 0.869, PLATE_OWNER_Z.
        let token = r.token(id).expect("token").position();
        check_place(b, token, 1.0, [-0.701, 0.869, 0.008], 0.8);
        for (x, y) in [(64, 10), (10, 64), (117, 64), (64, 117)] {
            assert_eq!(pixel(b, x, y), ring, "{id} ring at {x},{y}");
        }
        assert_eq!(pixel(b, 1, 1)[3], 0, "round");
        assert!(!b.texture.as_ref().unwrap().mipmaps, "LinearFilter");
    }
    // The portrait of the civ and era, not the fallback glyph.
    assert_eq!(textures.len(), 4);
    let centre = |b: &MeshBatch| (40..88).map(|x| pixel(b, x, 64)).collect::<Vec<_>>();
    assert_ne!(centre(&all[0]), centre(&all[3]));
    // The cache is reused.
    let again = unit_sign_batches(&r, &BundledTokenAssets, &mut textures, None);
    assert_eq!((again, textures.len()), (all, 4));
}

#[test]
fn hidden_and_removed_units_draw_no_sign() {
    let mut r = renderer();
    let units = [
        unit(1, 0, (3, 6), [3, 2, 1], true),
        unit(2, 1, (3, 6), [3, 2, 1], true),
    ];
    let stack = |ids: &[u64]| -> vm::StackViewDto {
        serde_json::from_value(serde_json::json!({
            "visibleIds": ids, "badgeByRepId": [], "starvingRepIds": [],
            "goldDeficitRepIds": [], "vitalsByRepId": []
        }))
        .expect("stack")
    };
    let ids = |r: &MapUnitRenderer| {
        let mut all = draw(r, None);
        all.extend(general_ring_batches(r));
        let mut v: Vec<String> = counts(&all)
            .into_iter()
            .map(|(l, _)| l.split(':').nth(1).unwrap().to_owned())
            .collect();
        v.dedup();
        v
    };
    r.sync(&units, Some(&stack(&[2]))).expect("sync");
    assert_eq!(ids(&r), ["2"], "stack member hidden");
    r.sync(&units, Some(&stack(&[]))).expect("sync");
    assert!(ids(&r).is_empty(), "fog of war");
    // Fog of war drops the unit from the list altogether.
    r.sync(&units[..1], Some(&stack(&[1]))).expect("sync");
    assert_eq!(ids(&r), ["1"]);
    r.sync(&[unit(1, 0, (3, 6), [0; 3], false)], None)
        .expect("sync");
    assert!(ids(&r).is_empty(), "levels back to 0, no general");
    // Deferred reveal dims `tokenMaterials` only (units.ts:6060-6086): the shared
    // materials of the signs and the band stay as they are.
    let mut dimmed = unit(1, 0, (3, 6), [3, 2, 1], true);
    r.sync(&[dimmed.clone()], None).expect("sync");
    let plain = (draw(&r, None), general_ring_batches(&r));
    dimmed.dimmed = true;
    r.sync(&[dimmed], None).expect("sync");
    assert!(r.token("1").expect("token").deferred_dim());
    assert_eq!((draw(&r, None), general_ring_batches(&r)), plain);
}

/// `SmallPartLod` (`smallPartLod.ts:99-131`): bounding diameter of the star
/// 0.15662, outline ×1.3 = 0.20361, commander ×1.6 = 0.25060 and ×2.08 =
/// 0.32578; on a city hex ×1.22. Badges and medallion are never cut.
#[test]
fn small_stars_are_cut_by_the_zoom() {
    let mut r = renderer();
    r.set_owner_emblem_resolver(Some(Box::new(|_| {
        Some(emblem("grecy", 1.0, false, false, None))
    })));
    let u = [unit(1, 0, (3, 6), [1, 1, 1], true)];
    r.sync(&u, None).expect("sync");
    let kinds = |r: &MapUnitRenderer, c: f64| {
        let n = counts(&draw(r, Some(c)));
        let of = |k: &str| n.iter().find(|(l, _)| l == k).map_or(0, |(_, n)| *n);
        assert_eq!(
            [of("barracks:1"), of("forge:1"), of("owner:1")],
            [1; 3],
            "cut-off {c}"
        );
        [of("commander:1"), of("stars:1")]
    };
    for (cutoff, want) in [
        (0.156_6, [2, 2]),
        (0.156_7, [2, 1]),
        (0.203_5, [2, 1]),
        (0.203_7, [2, 0]),
        (0.250_5, [2, 0]),
        (0.250_7, [1, 0]),
        (0.325_7, [1, 0]),
        (0.325_9, [0, 0]),
        (5.0, [0, 0]),
    ] {
        assert_eq!(kinds(&r, cutoff), want, "cut-off {cutoff}");
    }
    r.set_city_hex_keys(std::iter::once(HexCoord::new(3, 6)).collect());
    r.sync(&u, None).expect("sync");
    assert_eq!(kinds(&r, 0.191), [2, 2], "city hex");
    assert_eq!(kinds(&r, 0.192), [2, 1], "city hex");
    // Position and size under the scaled token.
    let token = r.token("1").expect("token").position();
    let all = draw(&r, None);
    check_place(
        named(&all, "stars:1")[1],
        token,
        1.22,
        [0.0, ROW_Y, 0.0],
        1.0,
    );
    check_place(
        named(&all, "owner:1")[0],
        token,
        1.22,
        [-0.701, 0.869, 0.008],
        0.8,
    );
}

/// Distance of `p` from the line `a`–`b` in the XZ plane.
fn line_dist(p: [f64; 2], a: [f64; 2], b: [f64; 2]) -> f64 {
    let (dx, dz) = (b[0] - a[0], b[1] - a[1]);
    ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx).abs() / dx.hypot(dz)
}

#[test]
fn general_band_is_drawn_around_seven_hexes() {
    let mut r = renderer();
    let units = [
        unit(1, 0, (5, 3), [0; 3], true),
        unit(2, 1, (10, 6), [0; 3], true),
        // Neighbours of the first general: no band of their own.
        unit(3, 0, (6, 3), [0; 3], false),
        unit(4, 1, (5, 4), [0; 3], false),
    ];
    r.sync(&units, None).expect("sync");
    // generalRingWorldWidth (generalHexRing.ts:204-213), 50°, 400 px: 4 px =
    // 4 · 2 · dist · tan 25° / 400, at least 0.12.
    let t25 = 25.0_f64.to_radians().tan();
    let k = 3f64.sqrt() / 2.0;
    for (dist, width) in [
        (2.0, 0.12),
        (12.86, 0.12),
        (12.88, 0.02 * 12.88 * t25),
        (100.0, 2.0 * t25),
        (320.0, 6.4 * t25),
    ] {
        r.apply_general_ring_lod(dist, 50.0, 400.0);
        let bands = general_ring_batches(&r);
        assert_eq!(bands.len(), 2, "one band per general");
        // OWNER_COLORS (units.ts:239-248); heights: the hill neighbour of the
        // first general, the meadow of the second, + 0.05.
        let hill = r.top_y_at(HexCoord::new(6, 3));
        let meadow = r.top_y_at(HexCoord::new(10, 6));
        assert!(hill > meadow);
        for (b, id, colour, (q, row), top) in [
            (&bands[0], "1", 0xff_d54a, (5.0, 3.0), hill),
            (&bands[1], "2", 0xe5_3935, (10.0, 6.0), meadow),
        ] {
            assert_eq!(b.label, format!("general:{id}#0"));
            check_colour(b.colors[0], linear(colour, 1.0), &b.label);
            assert_eq!(
                b.material,
                BatchMaterial {
                    shading: Shading::Unlit,
                    flat: b.material.flat,
                    emissive: [0.0; 3],
                    opacity: 0.9,
                    transparent: true,
                    depth_write: false,
                    depth_test: true,
                    side: FaceSide::Double,
                    polygon_offset: None,
                }
            );
            assert_eq!((b.render_order, b.texture.is_none()), (13, true));
            // Sort point (`projectObject`): the band is symmetric around the hex.
            let c = b.sort_center.expect("bounding sphere centre");
            assert!(c.iter().all(|v| v.abs() < 1e-6), "sort point {c:?}");
            assert!(!casts_shadow(b) && !receives_shadow(b) && receives_fog(b));
            let m = b.matrices[0].map(f64::from);
            // axialToWorld, HEX_R = 1.
            near(m[12], 2.0 * k * (q + row / 2.0), "x");
            near(m[13], top + 0.05, "y");
            near(m[14], 1.5 * row, "z");
            // 18 outline edges, two triangles each: (ai, bi, bj), (ai, bj, aj).
            assert_eq!((b.positions.len(), b.indices.len()), (18 * 18, 18 * 6));
            for e in b.positions.as_chunks::<18>().0 {
                let p = |i: usize| [f64::from(e[i * 3]), f64::from(e[i * 3 + 2])];
                let (ai, bi, bj, aj) = (p(0), p(1), p(2), p(5));
                assert!(
                    (line_dist(bi, ai, aj) - width).abs() < 2e-5,
                    "width {width}"
                );
                assert!(
                    (line_dist(bj, ai, aj) - width).abs() < 2e-5,
                    "width {width}"
                );
                // Inner line: 0.05 outside the edge of the outer hex it belongs to.
                let mid = [f64::midpoint(ai[0], aj[0]), f64::midpoint(ai[1], aj[1])];
                let c = (0..6)
                    .map(|i| f64::from(i) * std::f64::consts::FRAC_PI_3)
                    .map(|a| [2.0 * k * a.cos(), 2.0 * k * a.sin()])
                    .min_by(|a, b| {
                        let d = |c: &[f64; 2]| (c[0] - mid[0]).hypot(c[1] - mid[1]);
                        d(a).total_cmp(&d(b))
                    })
                    .unwrap();
                assert!((line_dist(c, ai, aj) - (k + 0.05)).abs() < 2e-5, "gap");
            }
        }
    }
    // March: X/Z follow the token, the height stays (units.ts:6498-6509).
    r.set_token_world_position("1", 3.0, 9.0, 4.0);
    let m = general_ring_batches(&r)[0].matrices[0].map(f64::from);
    near(m[12], 3.0, "x");
    near(m[13], r.top_y_at(HexCoord::new(6, 3)) + 0.05, "y");
    near(m[14], 4.0, "z");
}
