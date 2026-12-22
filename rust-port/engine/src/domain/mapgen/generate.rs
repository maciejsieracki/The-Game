//! P6.M18-A - orchestration of the web map generator, part A.
//! Temat wlasciciel: R-RUSTPORT-P6-M18-GENERATE-MAP-ORKIESTRACJA-Q1 (realisation R-CLAUDE-MAPGEN-M18-A-20261221).
//!
//! Port 1:1 of `gra/src/map/generator.ts` @07d2fbd72 lines 150-477: preparation (seed, shape,
//! zone centres), pass 1 (land mask + terrain classification), passes 1a-1e (land/sea, land
//! fraction, relief by noise rank), passes 3-3g-bis (sanity, fair-play relief, mountain ranges,
//! climate) and pass 3h-coast (thick coast, Earth mask, dry land fraction, Pangea bridges).
//! Rivers and everything from `generator.ts:478` onward belong to M18-B.
//!
//! One shared Mulberry32 stream ([`GenRng`]) is threaded through every call that consumes
//! `rand()` in the web (`buildPermTable`, `defaultShapeParams`, zone centres,
//! `ensureReliefGridCoverage`, `growMountainRanges`), in the web order. The state is returned in
//! [`MapGenState`] so part B continues the very same stream.
//!
//! Progress reporting (`reportMapGenPhase`), timers and `snapPangeaBagelAudit` are diagnostics
//! without effect on `hexes` (the audit is a no-op unless started) and are omitted.

use std::collections::HashMap;

use crate::data::derived::{mapgen_landmass, mapgen_landsea_fill};
use crate::domain::map_generator::{
    GeneratedMap, HexCoord, HexTile, Mulberry32, Terrain, WorldType,
};
use crate::domain::mapgen::landsea::{
    apply_climate_bands_to_hexes, apply_coast_ring, apply_jagged_coast_noise,
    apply_land_fraction_by_continent, assign_continent_indices, enforce_earth_template_on_hexes,
    enforce_latitudinal_ocean_buffer, enforce_target_dry_land_fraction,
    ensure_pangea_single_continent, fill_pangea_annular_sea_corridors,
    finalize_coast_and_inland_water, finalize_land_mass_after_coast, purge_desert_enclave_water,
    purge_inland_water_for_multi_land_typ, purge_relief_valley_water,
    rebalance_land_fraction_pangea, rebalance_land_fraction_with_margins, remove_inland_sea_pools,
    remove_inland_water_pools, remove_small_inland_water_pools, remove_tiny_land_islands,
    sort_land_keys_for_erosion, thicken_coast_and_smooth_inlets, top_up_pangea_land_fraction,
    trim_deep_ocean_bays, trim_enclosed_ocean_only, LandFractionFillBias,
};
use crate::domain::mapgen::masks::{
    assign_island_grid_indices, build_continent_centers, build_five_zone_continent_centers,
    build_pangea_blob_centers, build_sixteen_grid_island_centers, continent_center_count,
    default_shape_params, land_mask_kontynenty, land_mask_pangea, land_mask_wyspy,
    land_mask_ziemia, pangea_land_layout_params, ContinentCenterOpts, PermTable,
};
use crate::domain::mapgen::params::{
    resolve_land_fraction, resolve_world_gen_numbers, DensityTier, WorldGenOptions,
};
use crate::domain::mapgen::prims::{build_perm_table, climate_band_at, fbm, hex_key};
use crate::domain::mapgen::relief::{
    apply_relief_by_noise_rank, ensure_relief_grid_coverage, grow_mountain_ranges,
};
use crate::domain::mapgen::rivers_a::{
    purge_ocean_inside_earth_land_mask, purge_stray_land_outside_earth_mask,
};
use crate::domain::mapgen::terrain_class::{
    apply_marginal_land_zone_caps, classify_terrain, enforce_map_border_ocean,
    is_in_latitudinal_ocean_buffer, is_in_map_border, reapply_land_terrain, terrain_cell_bias,
    HexRecord, MarginZoneHooks, Nakladka, TerrainClassifyThresholds, TerrainHex, TerrainScratch,
};

/// generator.ts:126 `DEFAULT_WIDTH`.
pub const DEFAULT_WIDTH: u32 = 36;
/// generator.ts:127 `DEFAULT_HEIGHT`.
pub const DEFAULT_HEIGHT: u32 = 28;
/// generator.ts:154 `seed || 42`.
const FALLBACK_SEED: u32 = 42;

/// The single shared web `rand` (generator.ts:165 `mulberry32(effectiveSeed)`) with a call counter.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GenRng {
    inner: Mulberry32,
    calls: u64,
}

impl GenRng {
    pub const fn new(seed: u32) -> Self {
        Self {
            inner: Mulberry32::new(seed),
            calls: 0,
        }
    }

    /// One web `rand()` call.
    pub fn next_f64(&mut self) -> f64 {
        self.calls += 1;
        self.inner.next_f64()
    }

    /// Number of `rand()` calls consumed so far.
    pub const fn calls(&self) -> u64 {
        self.calls
    }
}

/// Generator state after pass 3h-coast (generator.ts:477); input for part B (rivers onward).
#[derive(Debug, Clone)]
pub struct MapGenState {
    pub width: u32,
    pub height: u32,
    /// generator.ts:154 `effectiveSeed`.
    pub effective_seed: u32,
    pub typ: WorldType,
    /// generator.ts:156 `landFraction`.
    pub land_fraction: f64,
    /// generator.ts:157 `terrainTh`.
    pub terrain_th: TerrainClassifyThresholds,
    pub rng: GenRng,
    pub perm: PermTable,
    pub hexes: HexRecord,
    /// generator.ts:210 `landScores`.
    pub land_scores: HashMap<String, f64>,
    /// generator.ts:211 `terrainScratch`.
    pub terrain_scratch: HashMap<String, TerrainScratch>,
    /// generator.ts:201 `zoneOf` (`None` for Pangea/Earth, web `null`).
    pub zone_of: Option<HashMap<String, i64>>,
    /// generator.ts:200 `nZones`.
    pub n_zones: usize,
    /// generator.ts:288 `coastOpts.maxInlandPoolSize` (`None` = `coastOpts` undefined).
    pub coast_max_inland_pool: Option<usize>,
    /// generator.ts:343 `reliefTier`.
    pub relief_tier: DensityTier,
    /// generator.ts:345 `forestTier`.
    pub forest_tier: DensityTier,
}

impl MapGenState {
    fn zone_of_f64(&self) -> Option<HashMap<String, f64>> {
        self.zone_of
            .as_ref()
            .map(|m| m.iter().map(|(k, &v)| (k.clone(), v as f64)).collect())
    }
}

/// gen-helpers `applyMarginalLandZoneCaps` dependency (`sortLandKeysForErosion`, landsea.rs).
struct ErosionSortHooks;

impl MarginZoneHooks for ErosionSortHooks {
    fn sort_land_keys_for_erosion(
        &self,
        keys: &[String],
        hexes: &HexRecord,
        land_scores: &HashMap<String, f64>,
        width: i64,
        height: i64,
    ) -> Vec<String> {
        sort_land_keys_for_erosion(keys, hexes, land_scores, width, height)
    }
}

fn fill_annular(h: &mut HexRecord, w: i64, hh: i64) -> usize {
    fill_pangea_annular_sea_corridors(h, w, hh, None)
}

/// Web `ensurePangeaSingleContinent(hexes, width, height)` (its default fill = annular corridors).
fn ensure_single(hexes: &mut HexRecord, w: i64, h: i64) {
    ensure_pangea_single_continent(hexes, w, h, fill_annular);
}

/// generator.ts:142-477: `generateMap` up to and including pass 3h-coast.
pub fn generate_until_coast(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
) -> MapGenState {
    let mut st = prepare_and_classify(width, height, seed, typ, gen_opts);
    pass_land_sea(&mut st);
    pass_relief_and_sanity(&mut st);
    pass_coast(&mut st);
    st
}

/// generator.ts:150-282: preparation and pass 1 (terrain classification).
fn prepare_and_classify(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
) -> MapGenState {
    // generator.ts:154-163
    let effective_seed = if seed == 0 { FALLBACK_SEED } else { seed };
    let wgn = resolve_world_gen_numbers(gen_opts);
    let land_fraction = resolve_land_fraction(gen_opts, typ);
    let terrain_th = TerrainClassifyThresholds {
        desert: Some(wgn.desert_threshold),
        forest: None,
        mountain: Some(wgn.mountain_threshold),
        highland: Some(wgn.highland_threshold),
    };
    // generator.ts:165-178
    let mut rng = GenRng::new(effective_seed);
    let perm = build_perm_table(|| rng.next_f64());
    let mut shape = default_shape_params(|| rng.next_f64());
    let size_norm = f64::from(width.max(height)) / f64::from(DEFAULT_WIDTH);
    shape.noise_scale /= size_norm;
    shape.mountain_scale /= size_norm.sqrt();
    shape.forest_scale /= size_norm;
    shape.desert_scale /= size_norm;

    // generator.ts:182-197
    let n_centers = continent_center_count(width, height, typ);
    let radius_boost = 0.0_f64.max((land_fraction - 0.5) * 0.28);
    let sparse_land = land_fraction <= 0.35;
    let k_radius_min = (if sparse_land { 0.11 } else { 0.13 }) + radius_boost;
    let k_radius_max = (if sparse_land { 0.19 } else { 0.23 }) + radius_boost;
    let zone_centers = match typ {
        WorldType::Continents => build_five_zone_continent_centers(
            || rng.next_f64(),
            width,
            height,
            k_radius_min,
            k_radius_max,
        ),
        WorldType::Islands => build_sixteen_grid_island_centers(|| rng.next_f64(), width, height),
        WorldType::Pangea => {
            build_pangea_blob_centers(|| rng.next_f64(), width, height, land_fraction)
        }
        WorldType::Earth => build_continent_centers(
            || rng.next_f64(),
            i64::from(n_centers),
            Some(&ContinentCenterOpts {
                width: Some(f64::from(width)),
                height: Some(f64::from(height)),
                ..ContinentCenterOpts::default()
            }),
        ),
    };

    // generator.ts:199-205
    let n_zones = match typ {
        WorldType::Continents | WorldType::Islands => zone_centers.len(),
        _ => 0,
    };
    let zone_of: Option<HashMap<String, i64>> = match typ {
        WorldType::Continents => Some(
            assign_continent_indices(width, height, &zone_centers)
                .into_iter()
                .map(|(k, v)| (k, v as i64))
                .collect(),
        ),
        WorldType::Islands => Some(
            assign_island_grid_indices(width, height)
                .into_iter()
                .collect(),
        ),
        _ => None,
    };

    let is_earth = typ == WorldType::Earth;
    let mut hexes = HexRecord::new();
    let mut land_scores = HashMap::new();
    let mut terrain_scratch = HashMap::new();
    let (wf, hf) = (f64::from(width), f64::from(height));

    // generator.ts:216-282 (pass 1)
    for r in 0..i64::from(height) {
        for q in 0..i64::from(width) {
            let key = hex_key(q, r);
            let mut land_mask = match typ {
                WorldType::Pangea => land_mask_pangea(
                    q,
                    r,
                    width,
                    height,
                    &zone_centers,
                    &perm,
                    shape.noise_scale,
                    land_fraction,
                ),
                WorldType::Islands => {
                    land_mask_wyspy(q, r, width, height, &zone_centers, &perm, shape.noise_scale)
                }
                WorldType::Earth => land_mask_ziemia(q, r, width, height, &perm, shape.noise_scale),
                WorldType::Continents => land_mask_kontynenty(
                    q,
                    r,
                    width,
                    height,
                    &zone_centers,
                    &perm,
                    shape.noise_scale,
                ),
            };
            if is_in_map_border(q as f64, r as f64, wf, hf, None) {
                land_mask = 0.0;
            }
            if is_in_latitudinal_ocean_buffer(r, height, is_earth) {
                land_mask = 0.0;
            }
            land_scores.insert(key.clone(), land_mask);

            let (qf, rf) = (q as f64, r as f64);
            let elevation = fbm(&perm, qf * shape.noise_scale, rf * shape.noise_scale, 4);
            let elev_continental = elevation * land_mask;
            let mtn_noise = fbm(
                &perm,
                qf * shape.mountain_scale + shape.off_mtn_x,
                rf * shape.mountain_scale + shape.off_mtn_y,
                3,
            );
            let for_noise = fbm(
                &perm,
                qf * shape.forest_scale + shape.off_for_x,
                rf * shape.forest_scale + shape.off_for_y,
                3,
            );
            let des_noise = fbm(
                &perm,
                qf * shape.desert_scale + shape.off_des_x,
                rf * shape.desert_scale + shape.off_des_y,
                3,
            );
            let res = classify_terrain(
                elev_continental,
                land_mask,
                mtn_noise,
                for_noise,
                des_noise,
                Some(&terrain_th),
                Some(climate_band_at(r, height, is_earth)),
                terrain_cell_bias(qf, rf, f64::from(effective_seed), None),
            );
            terrain_scratch.insert(
                key.clone(),
                TerrainScratch {
                    elev_continental,
                    land_mask,
                    mtn_noise,
                    for_noise,
                    des_noise,
                },
            );
            let mut hex = TerrainHex::new(q, r, res.teren_bazowy);
            hex.overlay = res.nakladka;
            hexes.insert(key, hex);
        }
    }

    // generator.ts:288-292, :343-345
    let coast_max_inland_pool = match typ {
        WorldType::Pangea => Some(24),
        WorldType::Continents => Some(8),
        _ => None,
    };
    let wd = gen_opts.and_then(|o| o.world_density);
    // Web: `worldDensity?.relief ?? worldDensity?.rivers ?? 'medium'`; a preset always has `relief`.
    let relief_tier = wd.map_or(DensityTier::Medium, |w| w.relief);
    let forest_tier = wd.map_or(DensityTier::Medium, |w| w.forest);

    MapGenState {
        width,
        height,
        effective_seed,
        typ,
        land_fraction,
        terrain_th,
        rng,
        perm,
        hexes,
        land_scores,
        terrain_scratch,
        zone_of,
        n_zones,
        coast_max_inland_pool,
        relief_tier,
        forest_tier,
    }
}

/// `enforceMapBorderOcean` + `enforceLatitudinalOceanBuffer` (repeated pair in generator.ts).
fn enforce_borders(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    enforce_map_border_ocean(&mut st.hexes, w, h, None);
    enforce_latitudinal_ocean_buffer(
        &mut st.hexes,
        st.width,
        st.height,
        st.typ == WorldType::Earth,
    );
}

/// `enforceEarthTemplateOnHexes` + `purgeOceanInsideEarthLandMask`.
fn earth_template(st: &mut MapGenState) {
    enforce_earth_template_on_hexes(&mut st.hexes, st.width, st.height);
    purge_ocean_inside_earth_land_mask(&mut st.hexes, st.width, st.height);
}

/// generator.ts:286-359: passes 1a-1e.
fn pass_land_sea(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let typ = st.typ;
    let pool = st.coast_max_inland_pool;
    // generator.ts:293-306 (1a)
    match typ {
        WorldType::Continents => {
            remove_small_inland_water_pools(&mut st.hexes, w, h, 8);
            trim_enclosed_ocean_only(&mut st.hexes, w, h);
        }
        WorldType::Pangea => {
            remove_inland_sea_pools(&mut st.hexes, w, h);
            fill_pangea_annular_sea_corridors(&mut st.hexes, w, h, None);
        }
        _ => {
            remove_inland_water_pools(&mut st.hexes, w, h);
        }
    }
    if typ == WorldType::Pangea {
        trim_deep_ocean_bays(&mut st.hexes, w, h);
    }
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 3, pool);

    // generator.ts:308-315 (1c)
    if matches!(typ, WorldType::Continents | WorldType::Pangea) {
        let min = if typ == WorldType::Continents { 8 } else { 10 };
        remove_tiny_land_islands(&mut st.hexes, min);
        if typ == WorldType::Pangea {
            trim_deep_ocean_bays(&mut st.hexes, w, h);
        }
        finalize_coast_and_inland_water(&mut st.hexes, w, h, 3, pool);
    }

    // generator.ts:317-340 (1d)
    enforce_borders(st);
    match (typ, st.zone_of.as_ref()) {
        (WorldType::Continents | WorldType::Islands, Some(zone_of)) => {
            apply_land_fraction_by_continent(
                &mut st.hexes,
                &st.land_scores,
                zone_of,
                st.n_zones,
                st.land_fraction,
                Some((w, h)),
            );
            apply_marginal_land_zone_caps(&mut st.hexes, &st.land_scores, w, h, &ErosionSortHooks);
            apply_jagged_coast_noise(&mut st.hexes, &st.perm, w, h, 2);
            remove_tiny_land_islands(&mut st.hexes, if typ == WorldType::Islands { 4 } else { 5 });
            trim_enclosed_ocean_only(&mut st.hexes, w, h);
        }
        (WorldType::Earth, _) => earth_template(st),
        (WorldType::Pangea, _) => rebalance_land_fraction_pangea(
            &mut st.hexes,
            &st.land_scores,
            st.land_fraction,
            w,
            h,
            &st.perm,
        ),
        _ => rebalance_land_fraction_with_margins(
            &mut st.hexes,
            &st.land_scores,
            st.land_fraction,
            w,
            h,
        ),
    }
    enforce_borders(st);
    if typ != WorldType::Pangea {
        purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    }
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 3, pool);

    // generator.ts:342-359 (1e)
    let th = st.terrain_th;
    reapply_land_terrain(
        &mut st.hexes,
        &st.terrain_scratch,
        f64::from(st.effective_seed),
        Some(&th),
        Some(st.height),
        st.relief_tier,
    );
    if typ != WorldType::Pangea {
        purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    }
    let zone_f = st.zone_of_f64();
    apply_relief_by_noise_rank(
        &mut st.hexes,
        &st.terrain_scratch,
        st.relief_tier,
        f64::from(st.width),
        f64::from(st.height),
        typ,
        zone_f.as_ref(),
        st.n_zones as f64,
    );
    enforce_borders(st);
    if typ != WorldType::Pangea {
        purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    }
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 2, pool);
    purge_relief_valley_water(&mut st.hexes, w, h);
}

/// generator.ts:363-425: passes 3, 3c, 3d, 3e-pre, 3g, 3g-bis, climate, 3h-pre.
fn pass_relief_and_sanity(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let typ = st.typ;
    let pool = st.coast_max_inland_pool;
    // generator.ts:366-369 (3)
    if typ == WorldType::Pangea {
        trim_deep_ocean_bays(&mut st.hexes, w, h);
    }
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 3, pool);
    // generator.ts:371-379 (3c)
    purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    if matches!(typ, WorldType::Continents | WorldType::Islands) {
        trim_enclosed_ocean_only(&mut st.hexes, w, h);
        purge_relief_valley_water(&mut st.hexes, w, h);
    }
    enforce_borders(st);
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 3, pool);
    // generator.ts:381-405 (3d)
    match typ {
        WorldType::Earth => earth_template(st),
        WorldType::Pangea => rebalance_land_fraction_pangea(
            &mut st.hexes,
            &st.land_scores,
            st.land_fraction,
            w,
            h,
            &st.perm,
        ),
        _ => rebalance_land_fraction_with_margins(
            &mut st.hexes,
            &st.land_scores,
            st.land_fraction,
            w,
            h,
        ),
    }
    if typ != WorldType::Earth && typ != WorldType::Pangea {
        apply_jagged_coast_noise(&mut st.hexes, &st.perm, w, h, 1);
    }
    remove_small_inland_water_pools(&mut st.hexes, w, h, 14);
    purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    trim_deep_ocean_bays(&mut st.hexes, w, h);
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 2, pool);
    enforce_borders(st);
    if typ == WorldType::Earth {
        earth_template(st);
        finalize_coast_and_inland_water(&mut st.hexes, w, h, 2, pool);
        earth_template(st);
    }
    // generator.ts:407 (3e-pre)
    finalize_land_mass_after_coast(&mut st.hexes, typ, w, h, pool, 2);
    // generator.ts:411-413 (3g) and :419 (3g-bis) - the shared rand
    let (wf, hf) = (f64::from(st.width), f64::from(st.height));
    let rng = &mut st.rng;
    let mut rand = || rng.next_f64();
    ensure_relief_grid_coverage(
        &mut st.hexes,
        &st.terrain_scratch,
        st.relief_tier,
        wf,
        hf,
        &mut rand,
    );
    grow_mountain_ranges(
        &mut st.hexes,
        &st.terrain_scratch,
        st.relief_tier,
        wf,
        hf,
        &mut rand,
    );
    // generator.ts:421-425 (climate, 3h-pre)
    let is_earth = typ == WorldType::Earth;
    apply_climate_bands_to_hexes(
        &mut st.hexes,
        st.height,
        f64::from(st.effective_seed),
        is_earth,
    );
    enforce_latitudinal_ocean_buffer(&mut st.hexes, st.width, st.height, is_earth);
    purge_inland_water_for_multi_land_typ(&mut st.hexes, w, h);
    purge_desert_enclave_water(&mut st.hexes, w, st.height);
}

/// generator.ts:428-477: pass 3h-coast (+ 3h-post for Earth, Pangea bridges).
fn pass_coast(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let typ = st.typ;
    let pool = st.coast_max_inland_pool;
    // generator.ts:431
    thicken_coast_and_smooth_inlets(&mut st.hexes, w, h, 2);
    // generator.ts:438-445 (3h-post, Earth)
    if typ == WorldType::Earth {
        purge_stray_land_outside_earth_mask(&mut st.hexes, st.width, st.height);
        apply_coast_ring(&mut st.hexes);
    }
    enforce_borders(st);
    // generator.ts:448-472
    if typ != WorldType::Earth {
        let fill_min = if typ == WorldType::Pangea {
            pangea_land_layout_params(st.land_fraction, st.width, st.height).fill_min_score
        } else {
            // Web default `PANGEA_LAND_FILL_MIN_SCORE` (gen-helpers.ts:3438) for `undefined`.
            mapgen_landsea_fill().pangea_min_score_wypelnienia
        };
        let bias = if typ == WorldType::Pangea {
            LandFractionFillBias::Mask
        } else {
            LandFractionFillBias::Center
        };
        enforce_target_dry_land_fraction(
            &mut st.hexes,
            &st.land_scores,
            st.land_fraction,
            w,
            h,
            pool,
            // Web default `DRY_LAND_FRACTION_TOLERANCE_PP` (gen-helpers.ts:5222) for `undefined`.
            mapgen_landmass().susza.tolerancja_pp.wartosc,
            bias,
            fill_min,
        );
        if typ == WorldType::Pangea {
            fill_pangea_annular_sea_corridors(&mut st.hexes, w, h, None);
            ensure_single(&mut st.hexes, w, h);
            enforce_map_border_ocean(&mut st.hexes, w, h, None);
            finalize_coast_and_inland_water(&mut st.hexes, w, h, 1, pool);
            fill_pangea_annular_sea_corridors(&mut st.hexes, w, h, None);
            ensure_single(&mut st.hexes, w, h);
            // gen-helpers.ts:3711-3712 defaults `minLandNeighbors = 3`, `maxRounds = 12`.
            top_up_pangea_land_fraction(
                &mut st.hexes,
                &st.land_scores,
                st.land_fraction,
                w,
                h,
                3,
                12,
            );
            enforce_map_border_ocean(&mut st.hexes, w, h, None);
            apply_coast_ring(&mut st.hexes);
        }
    }
    // generator.ts:473-477
    if typ == WorldType::Pangea {
        fill_pangea_annular_sea_corridors(&mut st.hexes, w, h, None);
        ensure_single(&mut st.hexes, w, h);
    }
}

// ---------------------------------------------------------------------------------------------
// Adapter HexRecord <-> GeneratedMap (core model used by clusters and the session)
// ---------------------------------------------------------------------------------------------

/// `HexRecord` -> row-major `GeneratedMap` (`forest` = overlay `las`, `river` = `rzeka.obecna`).
/// Hexes missing from the record become `Sea`.
pub fn hex_record_to_generated_map(
    hexes: &HexRecord,
    width: u32,
    height: u32,
    seed: u32,
    world_type: WorldType,
) -> GeneratedMap {
    let mut tiles = Vec::with_capacity(width as usize * height as usize);
    for r in 0..height {
        for q in 0..width {
            let hex = hexes.get(&hex_key(i64::from(q), i64::from(r)));
            tiles.push(HexTile {
                coord: HexCoord {
                    q: q as i32,
                    r: r as i32,
                },
                terrain: hex.map_or(Terrain::Sea, |x| x.terrain),
                forest: hex.is_some_and(|x| x.overlay == Nakladka::Las),
                river: hex.is_some_and(|x| x.river_present),
            });
        }
    }
    GeneratedMap {
        width,
        height,
        seed,
        world_type,
        tiles,
    }
}

/// Row-major `GeneratedMap` -> `HexRecord` in web insertion order (`r`, then `q`).
/// Lossy for deposits: the core model only carries `forest`.
pub fn generated_map_to_hex_record(map: &GeneratedMap) -> HexRecord {
    let mut out = HexRecord::new();
    for t in &map.tiles {
        let (q, r) = (i64::from(t.coord.q), i64::from(t.coord.r));
        let mut hex = TerrainHex::new(q, r, t.terrain);
        if t.forest {
            hex.overlay = Nakladka::Las;
        }
        hex.river_present = t.river;
        out.insert(hex_key(q, r), hex);
    }
    out
}
