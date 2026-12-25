//! P6.M18-A - orchestration of the web map generator, part A.
//! Temat wlasciciel: R-RUSTPORT-P6-M18-GENERATE-MAP-ORKIESTRACJA-Q1 (realisation R-CLAUDE-MAPGEN-M18-A-20261221).
//!
//! Port 1:1 of `gra/src/map/generator.ts` @07d2fbd72 lines 150-477: preparation (seed, shape,
//! zone centres), pass 1 (land mask + terrain classification), passes 1a-1e (land/sea, land
//! fraction, relief by noise rank), passes 3-3g-bis (sanity, fair-play relief, mountain ranges,
//! climate) and pass 3h-coast (thick coast, Earth mask, dry land fraction, Pangea bridges).
//! Rivers and everything from `generator.ts:478` onward belong to M18-B.
//!
//! P6.M18-B (realisation R-CLAUDE-MAPGEN-M18-B-20261222): [`generate`] continues the same state with
//! generator.ts:482-742 - rivers (generateRivers, prune gates, topUp, outlets), coast flattening and
//! mouth-gap refill, final relief floor, forest, deposits, start positions, villages, the Earth
//! last-chance pass, the final fair-play gates and `relocateForestHorses`. The result is
//! [`GeneratedWorld`] (web `GameMap` fields `hexes`, `riverPaths`, `riverPathKinds`,
//! `startPositions` plus the deposit meta and village sites).
//!
//! One shared `rand` stream ([`GenRng`]) is threaded through every call that consumes `rand()` in
//! the web (`buildPermTable`, `defaultShapeParams`, zone centres, `ensureReliefGridCoverage`,
//! `growMountainRanges`), in the web order. The state is returned in [`MapGenState`] so part B
//! continues the very same stream. The stream depends on the session marker
//! (`GenVariant::new_rng`): the exact `u32` mulberry32 for marker 1
//! (`generate_keeping_deleted_deposits`), and the web double state (`WebMulberry32`) for
//! marker 2 (`generate`).
//!
//! Progress reporting (`reportMapGenPhase`, D4 POSTEP-GENERACJI) goes to the receiver of
//! [`crate::domain::mapgen::progress`] at the web call points and never changes `hexes` or `rand`. Timers and
//! `snapPangeaBagelAudit` are diagnostics without effect on `hexes` and are omitted.

use std::collections::HashMap;

use crate::data::derived::{mapgen_landmass, mapgen_landsea_fill};
use crate::domain::map_generator::{
    GeneratedMap, HexCoord, HexTile, Mulberry32, Terrain, WorldType,
};
use crate::domain::mapgen::coverage::{
    ensure_deposit_grid_coverage, ensure_forest_grid_coverage, relocate_forest_horses,
    strip_deposits_from_water,
};
use crate::domain::mapgen::deposits::{deposit_rules, place_deposits, DepositMeta};
use crate::domain::mapgen::landsea::{
    apply_climate_bands_to_hexes, apply_coast_ring, apply_jagged_coast_noise,
    apply_land_fraction_by_continent, assign_continent_indices, enforce_earth_template_on_hexes,
    enforce_latitudinal_ocean_buffer, enforce_target_dry_land_fraction,
    ensure_pangea_single_continent, fill_pangea_annular_sea_corridors,
    finalize_coast_and_inland_water, finalize_land_mass_after_coast,
    flatten_false_coastal_river_notches, purge_desert_enclave_water,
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
    clamp_miasta_panstwa_count, default_civ_types_from_map_label,
    default_miasta_panstwa_from_map_label, resolve_land_fraction, resolve_river_map_params,
    resolve_world_gen_numbers, DensityTier, RiverGenPhase, WorldGenOptions,
};
use crate::domain::mapgen::prims::{build_perm_table, climate_band_at, fbm, hex_key};
use crate::domain::mapgen::progress::{
    report_generation_done, report_generation_start, report_map_gen_phase, MapGenPhaseKey as Phase,
};
use crate::domain::mapgen::relief::{
    apply_relief_by_noise_rank, cap_relief_cluster_size_safety_net, ensure_relief_grid_coverage,
    forest_coverage_cell_size, forest_overlay_cap_frac, forest_share_of_dry_land,
    grow_mountain_ranges, is_forest_eligible_terrain, land_hexes_by_coverage_cell,
    land_partition_keys_for_distribution, min_land_hexes_for_fair_play_cell,
};
use crate::domain::mapgen::rivers_a::fields::build_sea_distance_field;
use crate::domain::mapgen::rivers_a::{
    purge_ocean_inside_earth_land_mask, purge_stray_land_outside_earth_mask, RiverCoord,
};
use crate::domain::mapgen::rivers_c::trib_trace::{
    clear_river_marks, strip_river_marks_from_open_sea,
};
use crate::domain::mapgen::rivers_d::prune::{
    ensure_river_outlets, prune_orphan_river_paths, prune_rivers_not_reaching_real_sea,
};
use crate::domain::mapgen::rivers_d::RiverPathKind;
use crate::domain::mapgen::rivers_e1::place::refill_main_river_coast_mouth_gaps_on_map;
use crate::domain::mapgen::rivers_e2::generate::{generate_rivers, GenerateRiversOpts};
use crate::domain::mapgen::rivers_e2::topup::{top_up_river_grid_coverage, TopUpOpts};
use crate::domain::mapgen::starts::{compute_start_positions, StartOpts, StartPosition};
use crate::domain::mapgen::terrain_class::{
    apply_marginal_land_zone_caps, classify_terrain, enforce_map_border_ocean,
    is_in_latitudinal_ocean_buffer, is_in_map_border, reapply_forest_overlay, reapply_land_terrain,
    terrain_cell_bias, ForestOverlayHooks, HexRecord, MarginZoneHooks, Nakladka,
    TerrainClassifyThresholds, TerrainHex, TerrainScratch,
};
use crate::domain::mapgen::villages::{
    expected_start_city_count, place_villages, target_village_hut_count, VillageHex, VillageOpts,
    VillageSite,
};

/// generator.ts:126 `DEFAULT_WIDTH`.
pub const DEFAULT_WIDTH: u32 = 36;
/// generator.ts:127 `DEFAULT_HEIGHT`.
pub const DEFAULT_HEIGHT: u32 = 28;
/// generator.ts:154 `seed || 42`.
const FALLBACK_SEED: u32 = 42;

/// Web `mulberry32(seed)` (gen-helpers.ts:57-64, pin 07d2fbd72) with its JS number state.
///
/// The web keeps `s` as a double: `s += 0x6d2b79f5` never wraps, so after 2^53 total additions
/// (about 4.92 million calls for a seed below 2^32; seed 1548 diverges at call 4917759) the low
/// bits of `s` are rounded and the stream stops being the exact 32-bit mulberry32. Exact `u32`
/// wrapping arithmetic (`map_generator::Mulberry32`) therefore differs from the web on maps that
/// consume more than that many `rand()` calls. The state is kept as `f64` to reproduce the web.
#[derive(Debug, Clone, Copy, PartialEq)]
struct WebMulberry32 {
    s: f64,
}

impl WebMulberry32 {
    fn new(seed: u32) -> Self {
        Self { s: f64::from(seed) }
    }

    fn next_f64(&mut self) -> f64 {
        // 0x6d2b79f5 added to the double state; ECMAScript ToUint32 of it (exact: the double is an integer).
        self.s += 1_831_565_813.0;
        let s = self.s.rem_euclid(4_294_967_296.0) as u32;
        // Math.imul(a, b) is the low 32 bits of the product: wrapping_mul on the same bits.
        let mut t = (s ^ (s >> 15)).wrapping_mul(s | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        f64::from(t ^ (t >> 14)) / 4_294_967_296.0
    }
}

/// Stream behind [`GenRng`]: the exact 32-bit mulberry32 of marker 1 or the web double state of marker 2.
#[derive(Debug, Clone, Copy, PartialEq)]
enum RandStream {
    /// Exact `u32` mulberry32 (`map_generator::Mulberry32`): the stream of the marker 1 maps
    /// ([`generate_keeping_deleted_deposits`]), kept as it was before the double-state fix so that saved
    /// marker 1 sessions regenerate the same map. It is identical to the web stream below 2^53 additions.
    Exact(Mulberry32),
    /// Web double state ([`WebMulberry32`]): the stream of [`generate`] (marker 2).
    Web(WebMulberry32),
}

/// The single shared web `rand` (generator.ts:165 `mulberry32(effectiveSeed)`) with a call counter.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct GenRng {
    inner: RandStream,
    calls: u64,
}

impl GenRng {
    /// The web stream (marker 2, [`generate`]).
    pub fn new(seed: u32) -> Self {
        Self {
            inner: RandStream::Web(WebMulberry32::new(seed)),
            calls: 0,
        }
    }

    /// The exact 32-bit stream of marker 1 ([`generate_keeping_deleted_deposits`]).
    pub const fn new_exact(seed: u32) -> Self {
        Self {
            inner: RandStream::Exact(Mulberry32::new(seed)),
            calls: 0,
        }
    }

    /// One web `rand()` call.
    pub fn next_f64(&mut self) -> f64 {
        self.calls += 1;
        match &mut self.inner {
            RandStream::Exact(rng) => rng.next_f64(),
            RandStream::Web(rng) => rng.next_f64(),
        }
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

/// Which web generator a run reproduces. The two variants are frozen per session marker: `Current` is
/// [`generate`] (marker 2), `KeepingDeletedDeposits` is [`generate_keeping_deleted_deposits`] (marker 1).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum GenVariant {
    Current,
    KeepingDeletedDeposits,
}

impl GenVariant {
    /// Web `sync_deleted` of the deposit names (`DepositMeta::sync_deleted`, position 6). Marker 1 has none.
    const fn syncs_deleted_deposits(self) -> bool {
        matches!(self, Self::Current)
    }

    /// The shared `rand` stream of the variant. Marker 1 keeps the exact `u32` stream (see [`RandStream`]).
    fn new_rng(self, seed: u32) -> GenRng {
        match self {
            Self::Current => GenRng::new(seed),
            Self::KeepingDeletedDeposits => GenRng::new_exact(seed),
        }
    }
}

/// generator.ts:142-477: `generateMap` up to and including pass 3h-coast.
pub fn generate_until_coast(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
) -> MapGenState {
    generate_until_coast_variant(width, height, seed, typ, gen_opts, GenVariant::Current)
}

/// [`generate_until_coast`] for the given variant (the stream of marker 1 differs after 2^53 additions).
fn generate_until_coast_variant(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
    variant: GenVariant,
) -> MapGenState {
    let mut st = prepare_and_classify(width, height, seed, typ, gen_opts, variant);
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
    variant: GenVariant,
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
    let mut rng = variant.new_rng(effective_seed);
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

    // generator.ts:213 (prep 100), :216-282 (pass 1)
    report_map_gen_phase(1, Phase::Prep, 100.0);
    let terrain_row_step = std::cmp::max(1, i64::from(height) / 24);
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
        if r % terrain_row_step == 0 || r == i64::from(height) - 1 {
            report_map_gen_phase(
                2,
                Phase::Terrain,
                (r + 1) as f64 / f64::from(height) * 100.0,
            );
        }
    }
    report_map_gen_phase(2, Phase::Terrain, 100.0);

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
    report_map_gen_phase(3, Phase::LandSea, 5.0);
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
    report_map_gen_phase(3, Phase::LandSea, 55.0);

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
    report_map_gen_phase(3, Phase::LandSea, 100.0);
}

/// generator.ts:363-425: passes 3, 3c, 3d, 3e-pre, 3g, 3g-bis, climate, 3h-pre.
fn pass_relief_and_sanity(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let typ = st.typ;
    let pool = st.coast_max_inland_pool;
    report_map_gen_phase(4, Phase::Relief, 10.0);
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
    report_map_gen_phase(4, Phase::Relief, 75.0);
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
    report_map_gen_phase(4, Phase::Relief, 100.0);
}

/// generator.ts:428-477: pass 3h-coast (+ 3h-post for Earth, Pangea bridges).
fn pass_coast(st: &mut MapGenState) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let typ = st.typ;
    let pool = st.coast_max_inland_pool;
    report_map_gen_phase(5, Phase::Coast, 20.0);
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
    report_map_gen_phase(5, Phase::Coast, 100.0);
}

// ---------------------------------------------------------------------------------------------
// Part B: generator.ts:482-742 (rivers onward)
// ---------------------------------------------------------------------------------------------

/// riverGenSwitch.ts inputs (`getRiverGenEnabled`, `getRiverGenPhase`). Default = web without
/// URL/localStorage overrides: enabled, phase `main+medium`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RiverGenSwitch {
    pub enabled: bool,
    pub phase: RiverGenPhase,
}

impl Default for RiverGenSwitch {
    fn default() -> Self {
        Self {
            enabled: true,
            phase: RiverGenPhase::MainMedium,
        }
    }
}

/// Web `generateMap` result (generator.ts:731-740) plus the per-hex fields the core model does not
/// carry: deposit meta (`zloze`/`zlozeMinEra`) and village sites (`hex.wioska`).
#[derive(Debug, Clone)]
pub struct GeneratedWorld {
    pub width: u32,
    pub height: u32,
    /// Web `seed: effectiveSeed`.
    pub seed: u32,
    pub typ: WorldType,
    pub hexes: HexRecord,
    pub deposits: DepositMeta,
    pub river_paths: Vec<Vec<RiverCoord>>,
    pub river_path_kinds: Vec<RiverPathKind>,
    pub start_positions: Vec<StartPosition>,
    /// Hexes that received `wioska = { istnieje: true, ludnosc: 1 }` (generator.ts:681-684).
    pub villages: Vec<VillageSite>,
    /// Total web `rand()` calls of the shared stream.
    pub rand_calls: u64,
}

/// `reapplyForestOverlay` dependencies wired to the real gen-helpers ports.
struct ForestHooks;

impl ForestOverlayHooks for ForestHooks {
    fn forest_share_of_dry_land(&self, tier: DensityTier) -> f64 {
        forest_share_of_dry_land(tier)
    }
    fn forest_overlay_cap_frac(&self) -> f64 {
        forest_overlay_cap_frac()
    }
    fn forest_coverage_cell_size(&self, tier: DensityTier) -> f64 {
        forest_coverage_cell_size(tier)
    }
    fn min_land_hexes_for_fair_play_cell(&self, cell_size: f64) -> f64 {
        min_land_hexes_for_fair_play_cell(cell_size)
    }
    fn is_forest_eligible_terrain(&self, terrain: Terrain) -> bool {
        is_forest_eligible_terrain(terrain)
    }
    fn build_sea_distance_field(&self, hexes: &HexRecord) -> HashMap<String, f64> {
        build_sea_distance_field(hexes)
            .into_iter()
            .map(|(k, v)| (k, v as f64))
            .collect()
    }
    fn land_partition_keys_for_distribution(
        &self,
        hexes: &HexRecord,
        typ: WorldType,
        continent_of: Option<&HashMap<String, f64>>,
        n_continents: f64,
    ) -> Vec<Vec<String>> {
        land_partition_keys_for_distribution(hexes, typ, continent_of, n_continents)
    }
    fn land_hexes_by_coverage_cell(
        &self,
        mass_set: &[String],
        cell_size: f64,
    ) -> Vec<(String, Vec<(i64, i64)>)> {
        land_hexes_by_coverage_cell(mass_set, cell_size)
    }
}

/// Web `generateMap(width, height, seed, typ, genOpts)` (generator.ts:142-742) with the default
/// river switch.
pub fn generate(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
) -> GeneratedWorld {
    generate_with_switch(
        width,
        height,
        seed,
        typ,
        gen_opts,
        RiverGenSwitch::default(),
    )
}

/// [`generate`] with explicit riverGenSwitch.ts inputs.
pub fn generate_with_switch(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
    switch: RiverGenSwitch,
) -> GeneratedWorld {
    generate_inner(
        width,
        height,
        seed,
        typ,
        gen_opts,
        switch,
        GenVariant::Current,
    )
}

/// [`generate`] as it was before R-CLAUDE-D4-GENOPTS-GENERATE-20261223: a deposit deleted by a relief or
/// coast pass keeps its name, which differs from the web and can move later deposits and relief. Only for
/// regenerating sessions saved with `SESSION_MAP_GENERATOR_FAITHFUL` (marker 1). Its `rand` stream is the
/// exact 32-bit one of that time (R-CLAUDE-D4-RELIEF-SEEDY-20261223 round 3), not the web double state.
pub fn generate_keeping_deleted_deposits(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
) -> GeneratedWorld {
    let switch = RiverGenSwitch::default();
    generate_inner(
        width,
        height,
        seed,
        typ,
        gen_opts,
        switch,
        GenVariant::KeepingDeletedDeposits,
    )
}

fn generate_inner(
    width: u32,
    height: u32,
    seed: u32,
    typ: WorldType,
    gen_opts: Option<&WorldGenOptions>,
    switch: RiverGenSwitch,
    variant: GenVariant,
) -> GeneratedWorld {
    report_generation_start();
    let mut st = generate_until_coast_variant(width, height, seed, typ, gen_opts, variant);
    let mut b = PartB {
        deposits: DepositMeta::new(),
        river_paths: Vec::new(),
        river_kinds: Vec::new(),
        sync_deleted_deposits: variant.syncs_deleted_deposits(),
    };
    pass_rivers(&mut st, &mut b, gen_opts, switch);
    pass_relief_forest_deposits(&mut st, &mut b, gen_opts);
    report_map_gen_phase(10, Phase::Starts, 10.0);
    let start_positions = compute_start_positions(
        &st.hexes,
        f64::from(st.effective_seed),
        StartOpts {
            min_count: Some(5),
            min_dist: Some(5),
            abs_min_dist: Some(2),
        },
    );
    let villages = pass_villages(&st, &start_positions, gen_opts);
    report_map_gen_phase(10, Phase::Starts, 70.0);
    pass_final_gates(&mut st, &mut b);
    report_map_gen_phase(10, Phase::Starts, 100.0);
    report_generation_done();
    GeneratedWorld {
        width,
        height,
        seed: st.effective_seed,
        typ,
        rand_calls: st.rng.calls(),
        hexes: st.hexes,
        deposits: b.deposits,
        river_paths: b.river_paths,
        river_path_kinds: b.river_kinds,
        start_positions,
        villages,
    }
}

/// Part-B values that live outside [`MapGenState`].
struct PartB {
    deposits: DepositMeta,
    river_paths: Vec<Vec<RiverCoord>>,
    river_kinds: Vec<RiverPathKind>,
    /// `true` = web; `false` only in [`generate_keeping_deleted_deposits`].
    sync_deleted_deposits: bool,
}

impl PartB {
    fn set_rivers(&mut self, (paths, kinds): (Vec<Vec<RiverCoord>>, Vec<RiverPathKind>)) {
        self.river_paths = paths;
        self.river_kinds = kinds;
    }

    /// Web `({ paths, kinds } = ensureRiverOutlets(hexes, riverPaths, riverPathKinds, w, h))`.
    fn outlets(&mut self, hexes: &mut HexRecord, w: i64, h: i64) {
        let r = ensure_river_outlets(hexes, &self.river_paths, &self.river_kinds, w, h);
        self.set_rivers(r);
    }
}

/// generator.ts:494-573: rivers (pass 3h) and the coastal notch flattening + mouth-gap refill.
fn pass_rivers(
    st: &mut MapGenState,
    b: &mut PartB,
    gen_opts: Option<&WorldGenOptions>,
    switch: RiverGenSwitch,
) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    let on = switch.enabled;
    let main_only = on && switch.phase == RiverGenPhase::Main;
    // generator.ts:494-496
    let rivers_tier = gen_opts
        .and_then(|o| o.world_density)
        .map_or(DensityTier::Medium, |wd| wd.rivers);
    let river_params = resolve_river_map_params(rivers_tier, w, h);
    clear_river_marks(&mut st.hexes);
    report_map_gen_phase(6, Phase::RiversMain, 0.0);
    // generator.ts:499-511 (`margin: wgn.riverTrace.margin` is not read by generateRivers)
    if on {
        let rng = &mut st.rng;
        let mut rand = || rng.next_f64();
        let res = generate_rivers(
            &mut st.hexes,
            w,
            h,
            &mut rand,
            &GenerateRiversOpts {
                min_len: Some(river_params.min_len),
                max_len: Some(river_params.max_len),
                rivers_tier: Some(rivers_tier),
                river_params: Some(river_params),
                phase: Some(switch.phase),
            },
        );
        b.river_paths = res.paths;
        b.river_kinds = res.kinds;
    }
    report_map_gen_phase(6, Phase::RiversMain, 100.0);
    report_map_gen_phase(7, Phase::RiversFill, 0.0);
    // generator.ts:515-559
    if on && !main_only {
        strip_river_marks_from_open_sea(&mut st.hexes);
        let r = prune_orphan_river_paths(&mut st.hexes, &b.river_paths, &b.river_kinds, w, h);
        b.set_rivers(r);
        let r =
            prune_rivers_not_reaching_real_sea(&mut st.hexes, &b.river_paths, &b.river_kinds, w, h);
        b.set_rivers(r);
        let r = prune_orphan_river_paths(&mut st.hexes, &b.river_paths, &b.river_kinds, w, h);
        b.set_rivers(r);
        let r =
            prune_rivers_not_reaching_real_sea(&mut st.hexes, &b.river_paths, &b.river_kinds, w, h);
        b.set_rivers(r);
        let rng = &mut st.rng;
        let mut rand = || rng.next_f64();
        top_up_river_grid_coverage(
            &mut st.hexes,
            w,
            h,
            &mut b.river_paths,
            &mut b.river_kinds,
            &mut rand,
            &TopUpOpts {
                rivers_tier: Some(rivers_tier),
                max_len: Some(river_params.max_len),
                river_params: Some(river_params),
            },
        );
        b.outlets(&mut st.hexes, w, h);
    } else if main_only {
        strip_river_marks_from_open_sea(&mut st.hexes);
        let r = prune_orphan_river_paths(&mut st.hexes, &b.river_paths, &b.river_kinds, w, h);
        b.set_rivers(r);
        report_map_gen_phase(7, Phase::RiversFill, 100.0);
    }
    report_map_gen_phase(7, Phase::RiversFill, 85.0);
    // generator.ts:565
    flatten_false_coastal_river_notches(&mut st.hexes, w, h);
    // generator.ts:568-579
    if on {
        let rng = &mut st.rng;
        let mut rand = || rng.next_f64();
        refill_main_river_coast_mouth_gaps_on_map(
            &mut st.hexes,
            w,
            h,
            &mut b.river_paths,
            &mut b.river_kinds,
            &mut rand,
            &river_params,
            Some(river_params.min_len),
        );
    }
}

/// Web `capReliefClusterSizeSafetyNet` + `ensureReliefGridCoverage` (repeated pair).
fn relief_cap_and_floor(st: &mut MapGenState) {
    cap_relief_cluster_size_safety_net(&mut st.hexes, &st.terrain_scratch);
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
}

fn forest_coverage(st: &mut MapGenState) {
    let rng = &mut st.rng;
    let mut rand = || rng.next_f64();
    ensure_forest_grid_coverage(
        &mut st.hexes,
        &st.terrain_scratch,
        st.forest_tier,
        &mut rand,
    );
}

/// Web `ensureDepositGridCoverage` + `stripDepositsFromWater` (repeated pair).
fn deposit_coverage_and_strip(st: &mut MapGenState, b: &mut PartB) {
    if b.sync_deleted_deposits {
        // Relief/coast passes before this one may have deleted `hex.zloze`.
        // Pin lines: gen-helpers.ts @07d2fbd72 2115-5375 (list in `sync_deleted`).
        b.deposits.sync_deleted(&st.hexes);
    }
    let rng = &mut st.rng;
    let mut rand = || rng.next_f64();
    ensure_deposit_grid_coverage(&mut st.hexes, &mut b.deposits, st.relief_tier, &mut rand)
        .expect("deposit rules table is complete (web throws otherwise)");
    strip_deposits_from_water(&mut st.hexes, &mut b.deposits);
}

/// generator.ts:613-656: relief-final, forest (3h-las) and deposits (3i).
fn pass_relief_forest_deposits(
    st: &mut MapGenState,
    b: &mut PartB,
    gen_opts: Option<&WorldGenOptions>,
) {
    relief_cap_and_floor(st);
    report_map_gen_phase(7, Phase::RiversFill, 100.0);
    report_map_gen_phase(8, Phase::Forest, 10.0);
    // generator.ts:635-636
    let zone_f = st.zone_of_f64();
    let th = st.terrain_th;
    reapply_forest_overlay(
        &mut st.hexes,
        &st.terrain_scratch,
        Some(&th),
        st.typ,
        st.forest_tier,
        zone_f.as_ref(),
        st.n_zones as f64,
        Some(st.height),
        &ForestHooks,
    );
    forest_coverage(st);
    report_map_gen_phase(8, Phase::Forest, 100.0);
    report_map_gen_phase(9, Phase::Deposits, 15.0);
    // generator.ts:651-653
    let wgn = resolve_world_gen_numbers(gen_opts);
    place_deposits(
        &mut st.hexes,
        &mut b.deposits,
        f64::from(st.effective_seed),
        deposit_rules(),
        wgn.resource_mult,
        wgn.resource_baseline,
    );
    deposit_coverage_and_strip(st, b);
    report_map_gen_phase(9, Phase::Deposits, 100.0);
}

/// generator.ts:667-684: neutral villages (own LCG stream, `seed ^ 0x5eed`).
fn pass_villages(
    st: &MapGenState,
    starts: &[StartPosition],
    gen_opts: Option<&WorldGenOptions>,
) -> Vec<VillageSite> {
    let label = gen_opts
        .and_then(|o| o.map_size_menu_label.as_deref())
        .unwrap_or("Standardowy");
    let civ_types = gen_opts
        .and_then(|o| o.civ_types_count)
        .unwrap_or_else(|| default_civ_types_from_map_label(label, Some("kamien"), None));
    let city_states = gen_opts
        .and_then(|o| o.city_states_count)
        .unwrap_or_else(|| default_miasta_panstwa_from_map_label(label));
    let start_city_count = expected_start_city_count(
        civ_types as f64,
        clamp_miasta_panstwa_count(city_states as f64, true) as f64,
    );
    let base_target =
        target_village_hut_count(start_city_count, gen_opts.and_then(|o| o.difficulty));
    let target = if gen_opts.and_then(|o| o.village_rewards_enabled) == Some(false) {
        0.0
    } else {
        base_target
    };
    let vhexes: Vec<VillageHex> = st
        .hexes
        .iter()
        .map(|(_, x)| VillageHex {
            q: x.q,
            r: x.r,
            terrain: x.terrain,
            owned: false,
        })
        .collect();
    let cities: Vec<VillageSite> = starts
        .iter()
        .map(|p| VillageSite { q: p.q, r: p.r })
        .collect();
    let seed = st.effective_seed ^ 0x5eed;
    place_villages(
        &vhexes,
        &cities,
        &[],
        f64::from(seed),
        VillageOpts {
            target_count: Some(target),
            ..VillageOpts::default()
        },
    )
    .into_iter()
    .filter(|s| st.hexes.get(&hex_key(s.q, s.r)).is_some())
    .collect()
}

/// generator.ts:688-728: Earth last chance, outlet gates, last coast ring, fair-play-final, horses.
fn pass_final_gates(st: &mut MapGenState, b: &mut PartB) {
    let (w, h) = (i64::from(st.width), i64::from(st.height));
    if st.typ == WorldType::Earth {
        earth_template(st);
        relief_cap_and_floor(st);
        deposit_coverage_and_strip(st, b);
    }
    b.outlets(&mut st.hexes, w, h);
    finalize_coast_and_inland_water(&mut st.hexes, w, h, 2, st.coast_max_inland_pool);
    b.outlets(&mut st.hexes, w, h);
    relief_cap_and_floor(st);
    forest_coverage(st);
    deposit_coverage_and_strip(st, b);
    relief_cap_and_floor(st);
    if b.sync_deleted_deposits {
        // Pin lines: gen-helpers.ts @07d2fbd72 2115-5375 (list in `sync_deleted`).
        b.deposits.sync_deleted(&st.hexes);
    }
    relocate_forest_horses(&mut st.hexes, &mut b.deposits);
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

#[cfg(test)]
mod tests {
    use super::{GenRng, GenVariant, RandStream};

    /// Marker 2 draws from the web double state, marker 1 from the exact 32-bit stream; only marker 2
    /// syncs the deleted deposit names.
    #[test]
    fn each_marker_variant_picks_its_rand_stream_and_deposit_sync() {
        assert!(matches!(
            GenVariant::Current.new_rng(1548).inner,
            RandStream::Web(_)
        ));
        assert!(matches!(
            GenVariant::KeepingDeletedDeposits.new_rng(1548).inner,
            RandStream::Exact(_)
        ));
        assert!(GenVariant::Current.syncs_deleted_deposits());
        assert!(!GenVariant::KeepingDeletedDeposits.syncs_deleted_deposits());
        assert_eq!(GenRng::new(1548).calls(), 0);
        assert_eq!(GenRng::new_exact(1548).calls(), 0);
    }
}
