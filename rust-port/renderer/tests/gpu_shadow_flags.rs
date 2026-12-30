//! Per-object shadow flags and the shadow map cache of the world map
//! (feature `gpu` only, R-CLAUDE-R3D-CIENIE-MGLA-B), against the web pin
//! `07d2fbd72`:
//!
//! - table: [`WEB_SHADOW_FLAGS`] equals the `castShadow` / `receiveShadow`
//!   of `gra/src` per batch family, with the pin lines;
//! - a `castShadow = false` object (unit) leaves the shadow map untouched:
//!   the frame differs from the frame without it only where the object
//!   itself is drawn, while a caster (wonder) also darkens the ground;
//! - cache (`shadowMap.autoUpdate = false`): a second frame of an unchanged
//!   scene draws no shadow pass and renders the same bytes; moving a caster
//!   or `mark_needs_update` redraws it.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with `SKIPPED`.
#![cfg(feature = "gpu")]

use std::io::Write as _;

use civ_renderer::cities::overlay::okolica::{
    build_city_okolica_overlay, CityOkolicaOverlayParams, OkolicaMap, TileYield,
};
use civ_renderer::cities::overlay::worker_field::{build_worker_field_overlay, render_worker_icon};
use civ_renderer::decor::placement::desert::{place_desert, DesertHexInput};
use civ_renderer::gpu::draw::render_batches_cached;
use civ_renderer::gpu::effects::{
    shadow_scene_key, web_shadow_flags, ShadowFlags, ShadowMapCache, WEB_SHADOW_FLAGS,
};
use civ_renderer::gpu::{
    casts_shadow, ghost_batches, receives_shadow, render_batches_with, BatchMaterial,
    BatchTopology, FaceSide, FrameEffects, GpuContext, GpuError, MeshBatch, QualityTier, RgbaImage,
    SceneLights, SiegeBatchCache,
};
use civ_renderer::gpu::{desert_batches, overlay_group_batches, wonder_batches, SpriteDraw};
use civ_renderer::models::misc::range::{
    build_range_overlay_group_game, CULTURE_RANGE_STYLE, RELIGION_RANGE_STYLE,
};
use civ_renderer::models::misc::{HexKeySet, OverlayMap};
use civ_renderer::models::wonders::{
    PlacedWonder, WonderRenderOptions, WonderRenderer, WONDER_MODEL_IDS,
};
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::pick::three::{Mat4, Quat, Vec3};

const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];
const IDENTITY: [f32; 16] = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "GPU SHADOW FLAGS [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU SHADOW FLAGS [{test}]: unexpected error: {other}"),
    }
}

fn camera() -> PickCamera {
    PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 20.0,
        far: 500.0,
    }
}

#[allow(clippy::cast_possible_truncation)]
fn quad(label: &str, half: f64, y: f64, dx: f32) -> MeshBatch {
    let (h, y) = (half as f32, y as f32);
    let mut m = IDENTITY;
    m[12] = dx;
    MeshBatch {
        label: label.to_owned(),
        positions: vec![-h, y, -h, -h, y, h, h, y, h, h, y, -h],
        vertex_colors: vec![1.0; 12],
        normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
        uvs: Vec::new(),
        indices: vec![0, 1, 2, 0, 2, 3],
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![m],
        colors: vec![[0.5, 0.45, 0.4]],
        material: BatchMaterial {
            side: FaceSide::Double,
            ..BatchMaterial::lambert_flat()
        },
        render_order: 0,
        sort_center: None,
        sort_point: None,
        figure_lod: None,
    }
}

fn ground() -> MeshBatch {
    quad("prism:Laka", 30.0, 0.0, 0.0)
}

fn plate(label: &str, dx: f32) -> MeshBatch {
    quad(label, 2.0, 3.0, dx)
}

fn high() -> FrameEffects {
    FrameEffects {
        fog: None,
        ..FrameEffects::web_roblox(QualityTier::High, 10, 10)
    }
}

fn render(ctx: &GpuContext, batches: &[MeshBatch]) -> RgbaImage {
    render_batches_with(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        &high(),
    )
    .expect("render")
}

fn render_cached(ctx: &GpuContext, batches: &[MeshBatch], cache: &mut ShadowMapCache) -> RgbaImage {
    render_batches_cached(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        &high(),
        cache,
    )
    .expect("render cached")
}

/// Pixels (index) where `a` and `b` differ.
fn diff(a: &RgbaImage, b: &RgbaImage) -> Vec<usize> {
    a.data
        .chunks(4)
        .zip(b.data.chunks(4))
        .enumerate()
        .filter(|(_, (p, q))| p != q)
        .map(|(i, _)| i)
        .collect()
}

/// Merged decor: the web sets `receiveShadow = true` on a mesh without a
/// `normal` attribute and draws no shadow on it.
const MERGED_DECOR: &str =
    "render/mergeDecor.ts:134-144 (receiveShadow = true, but no normal: no shadow drawn)";

#[test]
fn flag_table_matches_web_pin() {
    // (prefix, castShadow, receiveShadow, gra/src line at 07d2fbd72); the
    // receive column of `MERGED_DECOR` rows is what the web draws.
    let expected: &[(&str, bool, bool, &str)] = &[
        ("prism:", true, true, "render/scene.ts:1790-1791"),
        ("solid:gora", true, true, "render/scene.ts:1840-1841"),
        ("solid:wzgorze", true, true, "render/scene.ts:1849-1850"),
        ("coast:", false, true, "render/scene.ts:2767-2768"),
        ("backdrop:ocean", false, false, "render/scene.ts:3039"),
        ("backdrop:frame", true, true, "render/scene.ts:3056-3057"),
        ("las:", true, true, "render/scene.ts:1806-1807"),
        ("djungla:", true, true, "render/scene.ts:1806-1807"),
        ("improvement:", true, false, MERGED_DECOR),
        ("deposit:", true, false, MERGED_DECOR),
        ("village:", true, false, MERGED_DECOR),
        ("camp:", true, false, MERGED_DECOR),
        (
            "dune#",
            true,
            false,
            "render/mapRenderStyle.ts:1935 (buildStyleDune)",
        ),
        ("oasis#", true, false, MERGED_DECOR),
        (
            "wonder:",
            true,
            true,
            "render/wonderModels.ts:38-39,49,59,278 (node flags)",
        ),
        (
            "city:",
            true,
            false,
            "render/miasto-kamien.ts:106,120,133 / miasto-braz.ts:116,130,143 (node flags)",
        ),
        (
            "siege:",
            true,
            false,
            "render/siegeCampModels.ts:22,26,47,53,58,80,93,112 (node flags)",
        ),
        ("ghost:", false, true, "main.ts:15719-15724 (node flags)"),
        (
            "unit:",
            false,
            false,
            "render/units.ts (unset, three default false)",
        ),
        (
            "stars:",
            false,
            false,
            "render/unitVeteranBadges.ts (unset, three default false)",
        ),
        (
            "commander:",
            false,
            false,
            "render/unitVeteranBadges.ts (unset, three default false)",
        ),
        (
            "battle/cr",
            true,
            true,
            "battle/battleScene.ts (node flags)",
        ),
        (
            "battle/c-",
            true,
            false,
            "battle/battleScene.ts (node flags)",
        ),
        (
            "battle/-r",
            false,
            true,
            "battle/battleScene.ts (node flags)",
        ),
        (
            "battle/--",
            false,
            false,
            "battle/battleScene.ts (node flags)",
        ),
        ("river:", false, false, "render/riverLod.ts:111-112"),
        ("outline:", false, false, "main.ts outline clones (unset)"),
    ];
    assert_eq!(WEB_SHADOW_FLAGS.len(), expected.len());
    for (row, (p, c, r, web)) in WEB_SHADOW_FLAGS.iter().zip(expected) {
        assert_eq!(
            (row.prefix, row.flags.cast, row.flags.receive, row.web),
            (*p, *c, *r, *web)
        );
    }
    assert_eq!(
        web_shadow_flags("coast:waterPool"),
        Some(ShadowFlags {
            cast: false,
            receive: true
        })
    );
    assert_eq!(web_shadow_flags("plate:1/0"), None);
    // City rows take the node tag of the source mesh.
    let city = |label: &str| web_shadow_flags(label).map(|f| (f.cast, f.receive));
    assert_eq!(city("city:c0#5~c-"), Some((true, false)));
    assert_eq!(city("city:c0#5/g1~cr"), Some((true, true)));
    assert_eq!(city("city:c0#7~--"), Some((false, false)));
    assert_eq!(city("city:c0#7~-r"), Some((false, true)));
    assert_eq!(city("city:c0#7"), Some((true, false)));
    assert!(WEB_SHADOW_FLAGS
        .iter()
        .filter(|r| r.per_node)
        .map(|r| r.prefix)
        .eq(["wonder:", "city:", "siege:", "ghost:"]));
    // Lit opaque batches follow the table; unknown labels keep the old rule.
    assert!(!casts_shadow(&plate("unit:u1#3", 0.0)));
    assert!(!receives_shadow(&plate("unit:u1#3", 0.0)));
    assert!(!casts_shadow(&plate("coast:sand", 0.0)));
    assert!(receives_shadow(&plate("coast:sand", 0.0)));
    assert!(casts_shadow(&plate("wonder:w@1,2#0", 0.0)));
    assert!(casts_shadow(&plate("ground", 0.0)) && receives_shadow(&plate("ground", 0.0)));
}

/// `castShadow` / `receiveShadow` per mesh of `buildWonderModel(id, {ruin:
/// false})` of the pin (counted in the web module, `wonderModels.ts`): meshes
/// that cast and receive (`box`), only cast (`cyl`, `cone`), only receive (the
/// colosseum arena). R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223: with one flag
/// pair for the whole wonder the round platforms of `roquepertuse` and
/// `osada_aschaffenburg` received the shadows of their palisades.
const WONDER_FLAGS: [(&str, usize, usize, usize); 19] = [
    ("piramidy", 2, 2, 0),
    ("wielka_stela", 4, 1, 0),
    ("wiszace_ogrody", 11, 0, 0),
    ("wyrocznia", 8, 2, 0),
    ("roquepertuse", 27, 24, 0),
    ("stupa_sanchi", 3, 3, 0),
    ("petra", 4, 2, 0),
    ("hamonga", 5, 0, 0),
    ("kolos", 19, 2, 0),
    ("osada_aschaffenburg", 28, 28, 0),
    ("ziggurat", 11, 0, 0),
    ("mundo_perdido", 5, 0, 0),
    ("terakotowa_armia", 18, 0, 0),
    ("koloseum", 217, 0, 1),
    ("dur_sharrukin", 8, 1, 0),
    ("brama_narodow", 8, 0, 0),
    ("palac_weiyang", 8, 0, 0),
    ("yerkapi", 6, 0, 0),
    ("posag_peruna", 6, 0, 0),
];

#[test]
fn wonder_batches_keep_the_flags_of_each_web_mesh() {
    let mut r = WonderRenderer::new([(HexCoord::new(1, 2), Terrain::Laka)]);
    assert_eq!(WONDER_FLAGS.map(|w| w.0), WONDER_MODEL_IDS);
    for (id, both, cast_only, receive_only) in WONDER_FLAGS {
        let placed = PlacedWonder {
            wonder_id: id.to_owned(),
            q: 1,
            r: 2,
            owner_id: 0,
            ruin: false,
        };
        r.sync(&[placed], WonderRenderOptions::default());
        let mut got = (0, 0, 0);
        for b in wonder_batches(&r) {
            match (casts_shadow(&b), receives_shadow(&b)) {
                (true, true) => got.0 += 1,
                (true, false) => got.1 += 1,
                (false, true) => got.2 += 1,
                (false, false) => panic!("{}: neither casts nor receives", b.label),
            }
        }
        assert_eq!(got, (both, cast_only, receive_only), "{id}");
    }
}

/// Dune (`buildStyleDune`, one mesh, not collapsed): casts only; oasis
/// (collapsed by `scene.ts:2796-2830`, so without a `normal`): casts, and the
/// web draws no shadow on it.
#[test]
fn desert_batches_keep_the_web_flags() {
    let hexes: Vec<DesertHexInput> = (0..400)
        .map(|i| DesertHexInput {
            coord: HexCoord::new(i % 20, i / 20),
            terrain: Terrain::Pustynia,
        })
        .collect();
    let batches = desert_batches(&place_desert(20_261_221, &hexes), None);
    let (dunes, oases): (Vec<_>, Vec<_>) =
        batches.iter().partition(|b| b.label.starts_with("dune#"));
    assert!(!dunes.is_empty() && !oases.is_empty());
    assert!(dunes.iter().all(|b| casts_shadow(b) && !receives_shadow(b)));
    assert!(oases.iter().all(|b| casts_shadow(b) && !receives_shadow(b)));
}

/// Pixels of the merged decor (R-CLAUDE-R3D-D1-SCENY-MODELE-20261224): the web
/// draws no shadow on it, because the merged mesh has no `normal`
/// (`mergeDecor.ts:134-144`); it still casts. The ROI thresholds of
/// `web_compare` do not see the difference (at most 3.7 MAE in a road ROI).
///
/// A plate that only casts hangs over a floor of the family: the frame must be
/// the one with a plate that does not cast. Then the family hangs over the
/// ground and must darken it.
#[test]
fn merged_decor_casts_but_shows_no_shadow() {
    let Some(ctx) = context_or_skip("merged_decor") else {
        return;
    };
    let caster = || plate("wonder:w@0,0#0~c-", 0.0);
    let idle = || plate("unit:u1#0", 0.0);
    let floor_diff = |label: &str| {
        let floor = || quad(label, 30.0, 0.0, 0.0);
        diff(
            &render(&ctx, &[floor(), caster()]),
            &render(&ctx, &[floor(), idle()]),
        )
        .len()
    };
    // Control: the same floor as a terrain prism shows the shadow.
    let control = floor_diff("prism:Laka");
    report(&format!("merged decor: shadow on a prism {control} px"));
    assert!(control > 100, "the caster must shadow a receiving floor");
    let without = render(&ctx, &[ground(), idle()]);
    for label in [
        "improvement:0,0#0",
        "deposit:0,0#0",
        "village:0,0#0",
        "camp:0,0#0",
        "oasis#0",
    ] {
        assert_eq!(floor_diff(label), 0, "{label}: shadow drawn on it");
        let cast = diff(&render(&ctx, &[ground(), plate(label, 0.0)]), &without).len();
        assert!(cast > 100, "{label}: casts no shadow on the ground");
    }
}

/// Siege camp (`buildSiegeCampGroup`, not collapsed by `siegeMarker.ts`): the
/// pin sets `castShadow` alone, on the bodies and heads of the 4 soldiers, the
/// 2 tents, the body / roof / beam of the ram and the tower and ramp of the
/// siege tower (`siegeCampModels.ts:22-112`). Helmets, spears, wheels, ram
/// head, floors and tower roof, the disc and the ring set neither flag.
#[test]
fn siege_batches_keep_the_flags_of_each_web_mesh() {
    use civ_renderer::models::misc::siege::{
        SiegeMachineKind, SiegeMarkerRenderer, SiegeMarkerSyncOptions,
    };
    // (machines of the camp, meshes that cast only, meshes without a flag);
    // no machine = the default ram of the web.
    let cases: [(&[SiegeMachineKind], usize, usize); 4] = [
        (&[], 4 * 2 + 2 + 3, 4 * 2 + 5 + 2),
        (&[SiegeMachineKind::Taran], 4 * 2 + 2 + 3, 4 * 2 + 5 + 2),
        (&[SiegeMachineKind::Wieza], 4 * 2 + 2 + 2, 4 * 2 + 8 + 2),
        (
            &[SiegeMachineKind::Taran, SiegeMachineKind::Wieza],
            4 * 2 + 2 + 3 + 2,
            4 * 2 + 5 + 8 + 2,
        ),
    ];
    for (machines, cast_only, unflagged) in cases {
        let mut sieges = SiegeMarkerRenderer::new();
        sieges.sync(
            &["c1".to_owned()],
            &[("c1".to_owned(), (3.0, 4.0))],
            &|_, _| 0.46,
            &SiegeMarkerSyncOptions {
                camp_hexes_by_city: vec![("c1".to_owned(), vec!["4,4".to_owned()])],
                machines_by_camp_hex: vec![("4,4".to_owned(), machines.to_vec())],
                ..SiegeMarkerSyncOptions::default()
            },
        );
        let batches = SiegeBatchCache::new()
            .batches(&sieges, &camera(), WIDTH, HEIGHT)
            .expect("siege batches");
        let (sprites, meshes): (Vec<_>, Vec<_>) =
            batches.iter().partition(|b| b.label.contains("/sprite#"));
        assert_eq!(sprites.len(), 1);
        assert!(!casts_shadow(sprites[0]) && !receives_shadow(sprites[0]));
        assert!(meshes.iter().all(|b| b.label.starts_with("siege:c1#")));
        let cast = meshes.iter().filter(|b| casts_shadow(b)).count();
        let receive = meshes.iter().filter(|b| receives_shadow(b)).count();
        assert_eq!(
            (cast, receive, meshes.len()),
            (cast_only, 0, cast_only + unflagged),
            "{machines:?}"
        );
    }
}

/// Build-mode ghost: `applyGhostMaterial` clears `castShadow` only
/// (`main.ts:15719-15724`), and three shades a translucent lit mesh with the
/// shadow, so the parts built with `receiveShadow` receive it.
#[test]
fn ghost_receives_and_does_not_cast() {
    use civ_renderer::core::bronze::BronzeCiv;
    use civ_renderer::improvements::ghost::city_ghost;
    let g = city_ghost(
        1.0,
        BronzeCiv::Grecja,
        HexCoord::new(1, 1),
        Terrain::Laka,
        true,
    );
    let batches = ghost_batches(&g, "city@1,1");
    assert!(batches
        .iter()
        .all(|b| b.material.transparent && !casts_shadow(b)));
    let receive = batches.iter().filter(|b| receives_shadow(b)).count();
    assert!(receive > 0);
    let nodes = |b: &&MeshBatch| b.label.ends_with("~-r");
    assert_eq!(receive, batches.iter().filter(nodes).count());
}

/// The overlays of the web_compare scenes `culture_religion_range`,
/// `city_okolica` and `worker_fields` have no row in [`WEB_SHADOW_FLAGS`] and
/// need none: the web sets neither flag on them (no `castShadow` /
/// `receiveShadow` in `rangeOverlay.ts`, `cityOkolicaOverlay.ts`,
/// `workerFieldOverlay.ts`) and the batches are unlit, so they fail the
/// "lit, opaque triangles" rule. (`shore` draws `coast:` layers, which have a
/// row.)
#[test]
fn overlay_batches_neither_cast_nor_receive() {
    let map = OverlayMap {
        hexes: (0..25).map(|i| ((i % 5, i / 5), Terrain::Laka)).collect(),
        seed: Some(1.0),
    };
    let keys = HexKeySet::new(&[(2, 2), (3, 2)]);
    let mut batches = Vec::new();
    for (style, label) in [
        (&CULTURE_RANGE_STYLE, "culture-range"),
        (&RELIGION_RANGE_STYLE, "religion-range"),
    ] {
        let g = build_range_overlay_group_game(&map, &keys, style);
        batches.push((label, overlay_group_batches(&g, label)));
    }
    let okolica_map = OkolicaMap {
        map: map.clone(),
        covering_improvement: std::collections::HashSet::new(),
    };
    let yield_of = |_: i32, _: i32| TileYield {
        zywnosc: Some(2.0),
        praca: Some(1.0),
        handel: Some(1.0),
    };
    let params = CityOkolicaOverlayParams {
        city_q: 2,
        city_r: 2,
        range: 1.0,
        worked_keys: &keys,
        yield_of: &yield_of,
        show_yields: None,
        owner_id: Some(0.0),
    };
    let okolica = build_city_okolica_overlay(&okolica_map, &params).expect("okolica overlay");
    let worked = okolica.worked.as_ref().expect("worked tint");
    for (g, label) in [
        (&okolica.range, "okolica-range"),
        (&okolica.center, "okolica-city-center"),
        (worked, "okolica-worked"),
    ] {
        batches.push((label, overlay_group_batches(g, label)));
    }
    let rotation = Quat {
        x: 0.0,
        y: 0.0,
        z: 0.0,
        w: 1.0,
    };
    let identity = Mat4::compose(Vec3::new(0.0, 0.0, 0.0), rotation, Vec3::new(1.0, 1.0, 1.0));
    let world = camera().matrices(f64::from(WIDTH), f64::from(HEIGHT)).world;
    let yields: Vec<MeshBatch> = okolica
        .yields
        .iter()
        .flatten()
        .map(|l| {
            SpriteDraw::from_overlay("okolica-yield", &l.sprite, &identity, &l.texture)
                .batch_for_camera_world(&world)
        })
        .collect();
    batches.push(("okolica-yield", yields));
    let icon = render_worker_icon(0.0, 0.0).expect("worker icon");
    let workers: Vec<MeshBatch> = build_worker_field_overlay(&map, &[((2, 2), 0.0)], 0.0)
        .sprites
        .iter()
        .map(|s| {
            SpriteDraw::from_overlay("worker", s, &identity, &icon).batch_for_camera_world(&world)
        })
        .collect();
    batches.push(("worker", workers));
    for (family, group) in &batches {
        assert!(!group.is_empty(), "{family}: no batch");
        for b in group {
            assert_eq!(web_shadow_flags(&b.label), None, "{}", b.label);
            assert!(b.material.shading.is_unlit(), "{}: lit", b.label);
            assert!(!casts_shadow(b) && !receives_shadow(b), "{}", b.label);
        }
    }
}

#[test]
fn non_caster_leaves_shadow_map_untouched() {
    let s = high().shadow;
    let base = vec![ground()];
    let with_unit = vec![ground(), plate("unit:u1#0", 0.0)];
    let with_wonder = vec![ground(), plate("wonder:w@0,0#0", 0.0)];
    assert_eq!(
        shadow_scene_key(s.as_ref(), &base),
        shadow_scene_key(s.as_ref(), &with_unit)
    );
    assert_ne!(
        shadow_scene_key(s.as_ref(), &base),
        shadow_scene_key(s.as_ref(), &with_wonder)
    );
    let Some(ctx) = context_or_skip("non_caster") else {
        return;
    };
    // Footprint of the plate alone on the clear colour.
    let alone = render(&ctx, &[plate("unit:u1#0", 0.0)]);
    let clear_px = [255u8, 0, 255, 255];
    let footprint: std::collections::HashSet<usize> = alone
        .data
        .chunks(4)
        .enumerate()
        .filter(|(_, p)| *p != clear_px)
        .map(|(i, _)| i)
        .collect();
    assert!(!footprint.is_empty(), "plate visible");
    let img_base = render(&ctx, &base);
    let unit_diff = diff(&img_base, &render(&ctx, &with_unit));
    let wonder_diff = diff(&img_base, &render(&ctx, &with_wonder));
    let unit_out = unit_diff.iter().filter(|i| !footprint.contains(i)).count();
    let wonder_out = wonder_diff
        .iter()
        .filter(|i| !footprint.contains(i))
        .count();
    report(&format!(
        "non-caster: unit diff {} (outside plate {unit_out}), wonder diff {} (outside plate {wonder_out})",
        unit_diff.len(),
        wonder_diff.len()
    ));
    assert_eq!(unit_out, 0, "castShadow=false object darkened the ground");
    assert!(wonder_out > 100, "caster must shadow the ground");
}

#[test]
fn shadow_map_redrawn_only_on_scene_change() {
    let Some(ctx) = context_or_skip("cache") else {
        return;
    };
    let mut cache = ShadowMapCache::new();
    let scene = vec![ground(), plate("wonder:w@0,0#0", 0.0)];
    let f1 = render_cached(&ctx, &scene, &mut cache);
    assert_eq!(cache.passes(), 1);
    let f2 = render_cached(&ctx, &scene, &mut cache);
    assert_eq!(
        cache.passes(),
        1,
        "unchanged scene must not redraw the shadow map"
    );
    assert_eq!(f1.data, f2.data, "cached shadow map gives the same frame");
    assert_eq!(f1.data, render(&ctx, &scene).data, "cache = uncached frame");
    // A non-caster added: no redraw.
    let mut with_unit = scene.clone();
    with_unit.push(plate("unit:u1#0", 6.0));
    render_cached(&ctx, &with_unit, &mut cache);
    assert_eq!(
        cache.passes(),
        1,
        "non-caster must not redraw the shadow map"
    );
    // Caster moved: redraw, frame equals the uncached one.
    let moved = vec![ground(), plate("wonder:w@0,0#0", 4.0)];
    let f3 = render_cached(&ctx, &moved, &mut cache);
    assert_eq!(cache.passes(), 2);
    assert_eq!(f3.data, render(&ctx, &moved).data);
    assert_ne!(f3.data, f1.data);
    // Explicit needsUpdate.
    cache.mark_needs_update();
    render_cached(&ctx, &moved, &mut cache);
    assert_eq!(cache.passes(), 3);
    render_cached(&ctx, &moved, &mut cache);
    assert_eq!(cache.passes(), 3);
    report(&format!("cache: passes {} after 7 frames", cache.passes()));
}
