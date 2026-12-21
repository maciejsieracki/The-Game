//! P6.M07C-B: etap 2/3 rzek - spawn sredniych doplywow od main, trasowanie, finalizacja.
//! Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery linii wg pinu.
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-b.json` (generator `gen_c_b_vectors.mjs`).

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::relief::ContinentCenterSquare;
use crate::domain::mapgen::rivers_a::grow::{
    RiverHexSpatialIndex, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM,
};
use crate::domain::mapgen::rivers_a::render_trim::trim_medium_tail_along_main;
use crate::domain::mapgen::rivers_a::walk::estimate_land_centroid_from_seed;
use crate::domain::mapgen::rivers_a::{
    count_medium_inland_land_hexes, medium_tributary_min_net_len, medium_tributary_spacing_hex,
    path_ends_at_sea, repair_river_path_adjacency, sanitize_river_path, RiverCoord,
    MAIN_RIVER_MIN_PATH_SEP,
};
use crate::domain::mapgen::rivers_b::extend::extend_river_to_minimum_length;
use crate::domain::mapgen::rivers_b::turn::river_path_violates_turn_window;
use crate::domain::mapgen::rivers_b::window::sanitize_river_turn_window;
use crate::domain::mapgen::rivers_c::path::{
    append_junction_downstream_hex, path_touches_main_network, tributary_touches_ocean_reachable,
    trim_river_path_rings,
};
use crate::domain::mapgen::rivers_c::perp::{
    local_main_flow_dir_at, perpendicular_hex_directions, pick_perp_dir_toward_land_center,
};
use crate::domain::mapgen::rivers_c::trib_trace::a_star_river_to_target;
use crate::domain::mapgen::rivers_c::tributary::{
    coords_from_keys, grow_medium_tributary_from_main, medium_ends_orphan_on_flat_land,
    medium_path_starts_on_main, medium_tributary_net_hex_count, network_downstream_neighbor,
};
use crate::domain::mapgen::rivers_c::wrap::{
    trim_medium_branch_hex_wrap, trim_medium_join_hex_wrap,
};
use crate::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, collect_path_hex_keys_for_kinds,
    collect_river_path_hex_keys, RiverPathKind,
};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Web `ctx.pushMedium(path, sq, sr)`: w webie domkniecie nad stanem generatora (hexes,
/// riverPaths, riverKinds); tu stan jest przekazywany jawnie, bo kontekst trzyma go na wlasnosc.
pub type PushMedium<'a> = dyn FnMut(
        &mut HexRecord,
        &mut Vec<Vec<RiverCoord>>,
        &mut Vec<RiverPathKind>,
        &[RiverCoord],
        i64,
        i64,
    ) -> bool
    + 'a;

/// Podzbior web `GridSourcePlaceCtx` (:9269-9309) uzywany przez
/// `generateMediumTributariesFromMainRivers` (pola odczytywane/zapisywane w :8000-8074).
pub struct MediumGenCtx<'a> {
    pub hexes: &'a mut HexRecord,
    pub width: i64,
    pub height: i64,
    pub river_paths: &'a mut Vec<Vec<RiverCoord>>,
    pub river_kinds: &'a mut Vec<RiverPathKind>,
    pub sea_dist: &'a HashMap<String, i64>,
    pub rand: &'a mut dyn FnMut() -> f64,
    pub push_medium: Option<&'a mut PushMedium<'a>>,
    pub large_map_perf: bool,
    /// Web `mainKeysCache` (klucze `"q,r"`).
    pub main_keys_cache: Option<HashSet<String>>,
    /// Web `riverSepIndex` (ustawiany przez funkcje, gdy brak).
    pub river_sep_index: Option<RiverHexSpatialIndex>,
    /// Web `usedMediumSpawnKeys` (ustawiany przez funkcje, gdy brak).
    pub used_medium_spawn_keys: Option<HashSet<String>>,
    pub mass_center_square: Option<&'a ContinentCenterSquare>,
}

/// Web `generateMediumTributariesFromMainRivers(ctx, massSet, maxLen, minPathSep)`
/// (:8000-8074): spawn sredniych doplywow co `MEDIUM_TRIBUTARY_SPACING_HEX` hex wzdluz main.
/// Zwraca liczbe polozonych doplywow.
pub fn generate_medium_tributaries_from_main_rivers(
    ctx: &mut MediumGenCtx<'_>,
    mass_set: &HashSet<String>,
    max_len: usize,
    min_path_sep: i64,
) -> usize {
    let main_keys_str: HashSet<String> = match &ctx.main_keys_cache {
        Some(c) => c.clone(),
        None => collect_path_hex_keys_for_kinds(
            ctx.river_paths,
            ctx.river_kinds,
            &[RiverPathKind::Main],
        ),
    };
    let main_keys = coords_from_keys(&main_keys_str);
    let mut block_river_keys = collect_river_path_hex_keys(ctx.river_paths);
    if ctx.river_sep_index.is_none() {
        ctx.river_sep_index = Some(RiverHexSpatialIndex::from_keys(
            block_river_keys.iter().map(String::as_str),
        ));
    }
    if ctx.used_medium_spawn_keys.is_none() {
        ctx.used_medium_spawn_keys = Some(HashSet::new());
    }
    let mut placed = 0usize;
    let mut side_toggle: usize = 0;
    let min_net_len = medium_tributary_min_net_len(ctx.width, ctx.height);
    let spawn_spacing = medium_tributary_spacing_hex(ctx.width, ctx.height);

    let mut pi = 0usize;
    // Web `for (pi < ctx.riverPaths.length)`: dlugosc czytana co iteracje (pushMedium dopisuje).
    while pi < ctx.river_paths.len() {
        let cur_pi = pi;
        pi += 1;
        if ctx.river_kinds.get(cur_pi) != Some(&RiverPathKind::Main) {
            continue;
        }
        let main_path: Vec<RiverCoord> = ctx.river_paths[cur_pi].clone();
        if main_path.len() < 3 {
            continue;
        }

        let parent_main_keys: HashSet<RiverCoord> = main_path.iter().copied().collect();
        let mut since_spawn: i64 = 0;
        for i in 0..main_path.len() {
            let p = main_path[i];
            let pk = hex_key(p.q, p.r);
            if !mass_set.contains(&pk) {
                continue;
            }

            since_spawn += 1;
            if since_spawn < spawn_spacing {
                continue;
            }
            since_spawn = 0;

            if ctx
                .used_medium_spawn_keys
                .as_ref()
                .is_some_and(|s| s.contains(&pk))
            {
                continue;
            }

            let Some(flow_dir) = local_main_flow_dir_at(&main_path, i) else {
                continue;
            };
            let perp_dirs = perpendicular_hex_directions(flow_dir);
            if perp_dirs.is_empty() {
                continue;
            }
            let land_square = ctx.mass_center_square;
            let land_centroid = match land_square {
                Some(sq) => Some(sq.centroid),
                None => estimate_land_centroid_from_seed(ctx.hexes, p.q, p.r, false, 4000),
            };
            let perp_dir = pick_perp_dir_toward_land_center(
                &perp_dirs,
                p.q,
                p.r,
                land_square,
                land_centroid,
                side_toggle,
            );
            side_toggle += 1;

            let try_grow = |dir: (i64, i64), ctx: &mut MediumGenCtx<'_>| -> Vec<RiverCoord> {
                grow_medium_tributary_from_main(
                    ctx.hexes,
                    p.q,
                    p.r,
                    dir,
                    max_len,
                    &block_river_keys,
                    min_path_sep,
                    &mut *ctx.rand,
                    &main_keys,
                    Some(ctx.sea_dist),
                    min_net_len,
                    land_square,
                    Some(&parent_main_keys),
                    ctx.river_sep_index.as_ref(),
                )
            };

            let mut trib_path = try_grow(perp_dir, ctx);
            if medium_tributary_net_hex_count(&trib_path, &main_keys) < min_net_len
                && perp_dirs.len() > 1
            {
                // Web `perpDirs[(sideToggle - 1 + 1) % perpDirs.length]` (sideToggle juz zwiekszony).
                let alt_dir = perp_dirs[side_toggle % perp_dirs.len()];
                let alt_path = try_grow(alt_dir, ctx);
                if medium_tributary_net_hex_count(&alt_path, &main_keys)
                    > medium_tributary_net_hex_count(&trib_path, &main_keys)
                {
                    trib_path = alt_path;
                }
            }
            if medium_tributary_net_hex_count(&trib_path, &main_keys) < min_net_len {
                continue;
            }
            let pushed = match ctx.push_medium.as_mut() {
                Some(f) => f(
                    &mut *ctx.hexes,
                    &mut *ctx.river_paths,
                    &mut *ctx.river_kinds,
                    &trib_path,
                    p.q,
                    p.r,
                ),
                None => false,
            };
            if !pushed {
                continue;
            }
            placed += 1;
            if let Some(s) = ctx.used_medium_spawn_keys.as_mut() {
                s.insert(pk);
            }
            for tp in &trib_path {
                let tk = hex_key(tp.q, tp.r);
                block_river_keys.insert(tk.clone());
                if let Some(idx) = ctx.river_sep_index.as_mut() {
                    idx.add_key(&tk);
                }
            }
        }
    }
    placed
}

/// Web `buildMediumRouteTargetKeys(hexes, paths, kinds, width, height, oceanConnected)`
/// (:8076-8094): heksy main + medium juz w sieci splywajacej do morza (cel routingu etapu 2).
pub fn build_medium_route_target_keys(
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> HashSet<String> {
    let main_keys = collect_path_hex_keys_for_kinds(paths, kinds, &[RiverPathKind::Main]);
    let reached = build_ocean_reachable_river_hex_keys(
        hexes,
        paths,
        kinds,
        width,
        height,
        Some(ocean_connected),
    );
    let mut targets = main_keys;
    for k in collect_path_hex_keys_for_kinds(paths, kinds, &[RiverPathKind::Medium]) {
        if reached.contains(&k) {
            targets.insert(k);
        }
    }
    targets
}

/// Web `traceMediumRiver(hexes, sq, sr, tq, tr, maxLen, seaDist, rand, minLen = 3)`
/// (:8096-8121): A* do sieci bez meandrow, z oknem skretu FALA 173. Pusta lista = web `[]`.
#[allow(clippy::too_many_arguments)]
pub fn trace_medium_river(
    hexes: &HexRecord,
    sq: i64,
    sr: i64,
    tq: i64,
    tr: i64,
    max_len: usize,
    sea_dist: &HashMap<String, i64>,
    rand: &mut dyn FnMut() -> f64,
    min_len: usize,
) -> Vec<RiverCoord> {
    let src_key = hex_key(sq, sr);
    let mut path = a_star_river_to_target(hexes, sq, sr, tq, tr, max_len, &src_key, false);
    if path.len() < 3 {
        return Vec::new();
    }
    path = extend_river_to_minimum_length(&path, hexes, sea_dist, rand, min_len, max_len);
    path = repair_river_path_adjacency(&path, hexes, &src_key);
    if path.len() > max_len {
        path.truncate(max_len);
    }
    if river_path_violates_turn_window(&path, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM) {
        path = sanitize_river_turn_window(&path, hexes, &src_key);
    }
    if path.len() >= 3 {
        path
    } else {
        Vec::new()
    }
}

/// Web `finalizeMediumPath(hexes, path, riverPaths, riverKinds, width, height, oceanConnected)`
/// (:8123-8192): okno skretu jak main, junction bez ogona przez main, wymog polaczenia z
/// main/siecia; brak koncowki "w powietrzu" na plaskim ladzie. `None` = web `null`.
pub fn finalize_medium_path(
    hexes: &HexRecord,
    path: &[RiverCoord],
    river_paths: &[Vec<RiverCoord>],
    river_kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> Option<Vec<RiverCoord>> {
    if path.len() < 2 {
        return None;
    }
    let main_keys_early = coords_from_keys(&collect_path_hex_keys_for_kinds(
        river_paths,
        river_kinds,
        &[RiverPathKind::Main],
    ));
    if path.len() < 3 && !medium_path_starts_on_main(path, &main_keys_early) {
        return None;
    }
    let src_key = hex_key(path[0].q, path[0].r);
    let mut out = sanitize_river_path(path);
    if river_path_violates_turn_window(&out, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM) {
        out = sanitize_river_turn_window(&out, hexes, &src_key);
    }
    if out.len() < 2 {
        return None;
    }
    let main_keys = coords_from_keys(&collect_path_hex_keys_for_kinds(
        river_paths,
        river_kinds,
        &[RiverPathKind::Main],
    ));
    if out.len() < 3 && !medium_path_starts_on_main(&out, &main_keys) {
        return None;
    }
    out = trim_river_path_rings(hexes, &out);

    let network_keys = coords_from_keys(&collect_river_path_hex_keys(river_paths));
    out = trim_medium_branch_hex_wrap(&out, &main_keys);
    out = trim_medium_join_hex_wrap(&out, &main_keys, &network_keys);
    out = trim_medium_tail_along_main(&out, &main_keys);
    if out.len() < 2 {
        return None;
    }
    if out.len() < 3 && !medium_path_starts_on_main(&out, &main_keys) {
        return None;
    }

    // FALA 181: srednia musi startowac na heksie glownego nurtu.
    if !medium_path_starts_on_main(&out, &main_keys) {
        return None;
    }
    if medium_tributary_net_hex_count(&out, &main_keys)
        < medium_tributary_min_net_len(width, height)
    {
        return None;
    }
    // FALA 187: odrzuc wybrzeznikow - musi byc >= 3 hex suchego ladu do renderu wstegi.
    if count_medium_inland_land_hexes(hexes, &out) < 3 {
        return None;
    }

    let reached = build_ocean_reachable_river_hex_keys(
        hexes,
        river_paths,
        river_kinds,
        width,
        height,
        Some(ocean_connected),
    );
    let touches_main = path_touches_main_network(&out, &main_keys);
    let on_network = tributary_touches_ocean_reachable(&out, &reached);
    let ends_sea = path_ends_at_sea(hexes, &out, Some((width, height)), Some(ocean_connected));

    if !on_network && !ends_sea {
        return None;
    }
    if !touches_main && !on_network && !ends_sea {
        return None;
    }
    // `!touchesMain && onNetwork && !endsSea`: polaczenie wylacznie przez medium w sieci - OK.

    let mut hex_to_paths: HashMap<String, HashSet<usize>> = HashMap::new();
    for (pi, rp) in river_paths.iter().enumerate() {
        for p in rp {
            hex_to_paths
                .entry(hex_key(p.q, p.r))
                .or_default()
                .insert(pi);
        }
    }
    let path_index = river_paths.len();
    let end = out[out.len() - 1];
    let other_river_keys = collect_river_path_hex_keys(river_paths);
    // FALA 181: start na main = juz w sieci - koniec na plaskim bez junction jest OK.
    if !ends_sea
        && !medium_path_starts_on_main(&out, &main_keys)
        && medium_ends_orphan_on_flat_land(
            hexes,
            end,
            path_index,
            &hex_to_paths,
            &other_river_keys,
            MAIN_RIVER_MIN_PATH_SEP,
        )
    {
        return None;
    }

    Some(out)
}

/// Web `finalizeShortPath(hexes, path, riverPaths, riverKinds, width, height, oceanConnected)`
/// (:8208-8247): etap 3 - krotki doplyw tylko do sredniej rzeki, bez bezposredniego ujscia.
pub fn finalize_short_path(
    hexes: &HexRecord,
    path: &[RiverCoord],
    river_paths: &[Vec<RiverCoord>],
    river_kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> Option<Vec<RiverCoord>> {
    let mut out = trim_river_path_rings(hexes, path);
    if out.len() < 3 {
        return None;
    }
    if out.len() >= 2 {
        let junction = out[out.len() - 1];
        let approach = out[out.len() - 2];
        let down = network_downstream_neighbor(hexes, junction, Some(approach), Some(river_paths));
        out = append_junction_downstream_hex(&out, down);
    }
    if path_ends_at_sea(hexes, &out, Some((width, height)), Some(ocean_connected)) {
        return None;
    }

    let medium_keys =
        collect_path_hex_keys_for_kinds(river_paths, river_kinds, &[RiverPathKind::Medium]);
    if medium_keys.is_empty() {
        return None;
    }

    let end = out[out.len() - 1];
    let mut on_medium = medium_keys.contains(&hex_key(end.q, end.r));
    if !on_medium {
        for (dq, dr) in HEX_DIRECTIONS {
            let nk = hex_key(end.q + i64::from(dq), end.r + i64::from(dr));
            if medium_keys.contains(&nk) {
                on_medium = true;
                break;
            }
        }
    }
    if !on_medium {
        return None;
    }

    let reached = build_ocean_reachable_river_hex_keys(
        hexes,
        river_paths,
        river_kinds,
        width,
        height,
        Some(ocean_connected),
    );
    if !tributary_touches_ocean_reachable(&out, &reached) {
        return None;
    }
    Some(out)
}
