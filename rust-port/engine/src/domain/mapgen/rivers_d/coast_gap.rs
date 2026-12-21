//! P6.M07D-B: luki ujsc glownych rzek wzdluz wybrzeza - gen-helpers.ts (pin `07d2fbd72`)
//! :9417-:9714 (`collectMassCoastalLandKeys` .. `topUpMainRiverCoastMouthGaps`), plus trzy
//! drobne funkcje spoza zakresu, wymagane przez `topUp*` (wyprzedzenie M07E1, kod 1:1):
//! `riverTraceBudgetForSeaDist` (:10035), `tryPlaceMainRiverAtMouth` (:9824), `addPathKeysToSet` (:10280).
//!
//! Kolejnosc iteracji JS `Set` jest obserwowalna (remisy w `farthestUncoveredCoastalHexes`,
//! start BFS w `largestCoastalComponent`), wiec zbiory kluczy to [`OrderedKeySet`].
//!
//! `ctx.pushMain` (domkniecie nad stanem generatora) jest przekazywany jawnie jako argument
//! `push_main` ([`PushMainFn`]); `topUpMainRiverCoastMouthGapsOnce` podstawia wlasny
//! `gapPushMain` ([`gap_push_main`], :9617-:9632) - w webie tylko na kopii `gapCtx`.

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::landsea::{is_coastal_land_hex, key_qr};
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::grow::TraceRiverOpts;
use crate::domain::mapgen::rivers_a::{
    build_sea_distance_field, RiverCoord, MAIN_RIVER_MIN_PATH_SEP, RIVER_MOUTH_TAIL_LEN,
};
use crate::domain::mapgen::rivers_b::trace_coast::trace_river_from_coast;
use crate::domain::mapgen::rivers_c::path::{finalize_main_river_path, mark_river_path};
use crate::domain::mapgen::rivers_d::grid::{is_path_too_close_to_river_hexes, GridSourcePlaceCtx};
use crate::domain::mapgen::rivers_d::{collect_path_hex_keys_for_kinds, RiverPathKind};
use crate::domain::mapgen::terrain_class::HexRecord;

/// JS `Set<string>` z zachowana kolejnoscia wstawiania (pierwsze wystapienie wygrywa).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct OrderedKeySet {
    order: Vec<String>,
    set: HashSet<String>,
}

impl OrderedKeySet {
    pub fn new() -> Self {
        Self::default()
    }

    /// `new Set(iterable)`.
    pub fn from_keys<I: IntoIterator<Item = String>>(keys: I) -> Self {
        let mut s = Self::new();
        for k in keys {
            s.insert(k);
        }
        s
    }

    pub fn insert(&mut self, key: String) -> bool {
        if self.set.contains(&key) {
            return false;
        }
        self.set.insert(key.clone());
        self.order.push(key);
        true
    }

    pub fn contains(&self, key: &str) -> bool {
        self.set.contains(key)
    }

    pub fn len(&self) -> usize {
        self.order.len()
    }

    pub fn is_empty(&self) -> bool {
        self.order.is_empty()
    }

    /// Kolejnosc iteracji JS `Set`.
    pub fn iter(&self) -> impl Iterator<Item = &String> {
        self.order.iter()
    }
}

/// Web `addPathKeysToSet(path, keys)` (:10280).
pub fn add_path_keys_to_set(path: &[RiverCoord], keys: &mut HashSet<String>) {
    for p in path {
        keys.insert(hex_key(p.q, p.r));
    }
}

/// Web `riverTraceBudgetForSeaDist(startSeaDist, minLen, maxLen, largeMapPerf = false)` (:10035).
pub fn river_trace_budget_for_sea_dist(
    start_sea_dist: i64,
    min_len: i64,
    max_len: i64,
    large_map_perf: bool,
) -> i64 {
    let raw = max_len.max(min_len + 24).max(start_sea_dist * 3 + min_len);
    let inland_bonus = 16.min(start_sea_dist.div_euclid(3));
    if !large_map_perf {
        return raw + inland_bonus;
    }
    max_len.max(raw.min(max_len + start_sea_dist * 2 + 24)) + inland_bonus
}

/// Web `collectMassCoastalLandKeys(massSet, hexes)` (:9417): lad przybrzezny w masie.
pub fn collect_mass_coastal_land_keys(mass: &OrderedKeySet, hexes: &HexRecord) -> OrderedKeySet {
    let mut coastal = OrderedKeySet::new();
    for k in mass.iter() {
        let Some((q, r)) = key_qr(k) else {
            continue;
        };
        if is_coastal_land_hex(hexes, q, r) {
            coastal.insert(k.clone());
        }
    }
    coastal
}

/// Web `collectMassOceanCoastalLandKeys(massSet, hexes, oceanConnected)` (:9430): przybrzezny lad
/// stykajacy sie z oceanem (nie z jeziorami).
pub fn collect_mass_ocean_coastal_land_keys(
    mass: &OrderedKeySet,
    hexes: &HexRecord,
    ocean_connected: &HashSet<String>,
) -> OrderedKeySet {
    let mut coastal = OrderedKeySet::new();
    for k in mass.iter() {
        let Some((q, r)) = key_qr(k) else {
            continue;
        };
        if !is_coastal_land_hex(hexes, q, r) {
            continue;
        }
        let touches_ocean = HEX_DIRECTIONS.iter().any(|&(dq, dr)| {
            ocean_connected.contains(&hex_key(q + i64::from(dq), r + i64::from(dr)))
        });
        if touches_ocean {
            coastal.insert(k.clone());
        }
    }
    coastal
}

/// Web `buildCoastalAdjacency(coastalKeys)` (:9453): sasiedzi (w kolejnosci `HEX_DIRECTIONS`).
pub fn build_coastal_adjacency(coastal: &OrderedKeySet) -> HashMap<String, Vec<String>> {
    let mut adj = HashMap::new();
    for k in coastal.iter() {
        let Some((q, r)) = key_qr(k) else {
            continue;
        };
        let mut nbs = Vec::new();
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
            if coastal.contains(&nk) {
                nbs.push(nk);
            }
        }
        adj.insert(k.clone(), nbs);
    }
    adj
}

/// Web `largestCoastalComponent(coastalKeys)` (:9468): najwiekszy spojny fragment (BFS od
/// kolejnych kluczy; remis wygrywa pierwszy), wynik w kolejnosci BFS.
pub fn largest_coastal_component(coastal: &OrderedKeySet) -> OrderedKeySet {
    if coastal.is_empty() {
        return coastal.clone();
    }
    let adj = build_coastal_adjacency(coastal);
    let mut visited: HashSet<String> = HashSet::new();
    let mut best: Vec<String> = Vec::new();
    for start in coastal.iter() {
        if visited.contains(start) {
            continue;
        }
        let mut comp: Vec<String> = Vec::new();
        let mut queue: Vec<String> = vec![start.clone()];
        visited.insert(start.clone());
        let mut qi = 0;
        while qi < queue.len() {
            let k = queue[qi].clone();
            qi += 1;
            comp.push(k.clone());
            if let Some(nbs) = adj.get(&k) {
                for nb in nbs {
                    if visited.contains(nb) {
                        continue;
                    }
                    visited.insert(nb.clone());
                    queue.push(nb.clone());
                }
            }
        }
        if comp.len() > best.len() {
            best = comp;
        }
    }
    OrderedKeySet::from_keys(best)
}

/// Web `coveredCoastalKeysFromMainRivers(coastalKeys, paths, kinds, massSet, seaDist)` (:9494):
/// heksy wybrzeza w odleglosci <= 1 od ogona (`RIVER_MOUTH_TAIL_LEN`) trasy main. Odleglosc <= 1
/// to dokladnie heks i jego 6 sasiadow, wiec zamiast petli po calym wybrzezu sprawdzane jest 7 komorek
/// (wynik to zbior, kolejnosc bez znaczenia).
pub fn covered_coastal_keys_from_main_rivers(
    coastal: &OrderedKeySet,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    mass: &OrderedKeySet,
    sea_dist: &HashMap<String, i64>,
) -> HashSet<String> {
    let mut covered = HashSet::new();
    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        let tail_start = path.len().saturating_sub(RIVER_MOUTH_TAIL_LEN);
        for p in &path[tail_start..] {
            let pk = hex_key(p.q, p.r);
            let pd = sea_dist.get(&pk).copied().unwrap_or(999);
            if !mass.contains(&pk) && pd > 2 {
                continue;
            }
            if pd > 3 {
                continue;
            }
            if coastal.contains(&pk) {
                covered.insert(pk);
            }
            for &(dq, dr) in HEX_DIRECTIONS.iter() {
                let nk = hex_key(p.q + i64::from(dq), p.r + i64::from(dr));
                if coastal.contains(&nk) {
                    covered.insert(nk);
                }
            }
        }
    }
    covered
}

/// Web `coastalMouthDistances(coastalKeys, coveredCoastal)` (:9522): BFS wzdluz wybrzeza od ujsc.
pub fn coastal_mouth_distances(
    coastal: &OrderedKeySet,
    covered: &HashSet<String>,
) -> HashMap<String, i64> {
    let mut dist: HashMap<String, i64> = HashMap::new();
    let mut queue: Vec<String> = Vec::new();
    // Web iteruje `coveredCoastal` (Set); wynik BFS (odleglosci) nie zalezy od kolejnosci startu.
    let mut starts: Vec<&String> = covered.iter().filter(|k| coastal.contains(k)).collect();
    starts.sort();
    for k in starts {
        dist.insert(k.clone(), 0);
        queue.push(k.clone());
    }
    let mut qi = 0;
    while qi < queue.len() {
        let k = queue[qi].clone();
        qi += 1;
        let d = dist[&k];
        let Some((q, r)) = key_qr(&k) else {
            continue;
        };
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
            if !coastal.contains(&nk) || dist.contains_key(&nk) {
                continue;
            }
            dist.insert(nk.clone(), d + 1);
            queue.push(nk);
        }
    }
    dist
}

/// Web `worstCoastalMouthGap(coastalKeys, mouthDist)` (:9548): brak wpisu = rozmiar wybrzeza.
pub fn worst_coastal_mouth_gap(coastal: &OrderedKeySet, mouth_dist: &HashMap<String, i64>) -> i64 {
    let mut worst = 0i64;
    for k in coastal.iter() {
        match mouth_dist.get(k) {
            None => {
                if coastal.len() as i64 > worst {
                    worst = coastal.len() as i64;
                }
            }
            Some(&d) => {
                if d > worst {
                    worst = d;
                }
            }
        }
    }
    worst
}

/// Web `farthestUncoveredCoastalHexes(coastalKeys, mouthDist, limit = 8)` (:9565): sortowanie
/// stabilne `b.d - a.d || parseHexKey(a.k).q - parseHexKey(b.k).q`.
pub fn farthest_uncovered_coastal_hexes(
    coastal: &OrderedKeySet,
    mouth_dist: &HashMap<String, i64>,
    limit: usize,
) -> Vec<String> {
    let size = coastal.len() as i64;
    let mut ranked: Vec<(String, i64, i64)> = coastal
        .iter()
        .map(|k| {
            (
                k.clone(),
                mouth_dist.get(k).copied().unwrap_or(size),
                key_qr(k).map_or(0, |(q, _)| q),
            )
        })
        .collect();
    ranked.sort_by(|a, b| b.1.cmp(&a.1).then(a.2.cmp(&b.2)));
    ranked.into_iter().take(limit).map(|x| x.0).collect()
}

/// Wynik web `{ ok, worstGap }`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MouthGapCheck {
    pub ok: bool,
    pub worst_gap: i64,
}

/// Web `worstMainRiverCoastMouthGapOnMass(massSet, hexes, paths, kinds, _width, _height,
/// oceanConnected, maxAllowedGap, seaDist?)` (:9577). `_width/_height` w webie nieuzywane - pominiete.
pub fn worst_main_river_coast_mouth_gap_on_mass(
    mass: &OrderedKeySet,
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    ocean_connected: &HashSet<String>,
    max_allowed_gap: i64,
    sea_dist: Option<&HashMap<String, i64>>,
) -> MouthGapCheck {
    let coastal = largest_coastal_component(&collect_mass_ocean_coastal_land_keys(
        mass,
        hexes,
        ocean_connected,
    ));
    if coastal.len() < 2 {
        return MouthGapCheck {
            ok: true,
            worst_gap: 0,
        };
    }
    let owned;
    let dist = match sea_dist {
        Some(d) => d,
        None => {
            owned = build_sea_distance_field(hexes);
            &owned
        }
    };
    let covered = covered_coastal_keys_from_main_rivers(&coastal, paths, kinds, mass, dist);
    let mouth_dist = coastal_mouth_distances(&coastal, &covered);
    let worst = worst_coastal_mouth_gap(&coastal, &mouth_dist);
    MouthGapCheck {
        ok: worst <= max_allowed_gap,
        worst_gap: worst,
    }
}

/// Web `ctx.pushMain(path, sq, sr)`; zastepuje domkniecie. Drugi argument to `mainKeys`
/// przekazane do `tryPlaceMainRiverAtMouth` (w webie domkniecie `gapPushMain` widzi je z zakresu).
pub type PushMainFn<'p> = dyn FnMut(&mut GridSourcePlaceCtx<'_>, &mut HashSet<String>, &[RiverCoord], i64, i64) -> bool
    + 'p;

/// Odstep sciezek w top-upie luk (web `gapPathSep`, :9613).
pub const GAP_PATH_SEP: i64 = 2;

/// Web `gapPushMain` (:9617-:9632): odrzuca zbyt bliskie `mainKeys`, finalizuje, dopisuje trase
/// jako `main`, znakuje rzeke i uzupelnia `mainKeys` (oraz `mainKeysCache`, gdy to inny obiekt).
pub fn gap_push_main(
    ctx: &mut GridSourcePlaceCtx<'_>,
    main_keys: &mut HashSet<String>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    if is_path_too_close_to_river_hexes(path, main_keys, GAP_PATH_SEP, None) {
        return false;
    }
    let Some(finalized) =
        finalize_main_river_path(ctx.hexes, path, ctx.width, ctx.height, ctx.ocean_connected)
    else {
        return false;
    };
    ctx.river_paths.push(finalized.clone());
    ctx.river_kinds.push(RiverPathKind::Main);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &finalized);
    add_path_keys_to_set(&finalized, main_keys);
    if let Some(cache) = ctx.main_keys_cache.as_mut() {
        add_path_keys_to_set(&finalized, cache);
    }
    true
}

/// Web `tryPlaceMainRiverAtMouth(ctx, mq, mr, mainKeys, softAcceptLen?, pathSep = MAIN_RIVER_MIN_PATH_SEP)`
/// (:9824-:9863): etap 1, glowny nurt od ujscia przy brzegu w g+ `ctx.pushMain`.
pub fn try_place_main_river_at_mouth(
    ctx: &mut GridSourcePlaceCtx<'_>,
    mq: i64,
    mr: i64,
    main_keys: &mut HashSet<String>,
    soft_accept_len: Option<usize>,
    path_sep: Option<i64>,
    push_main: &mut PushMainFn<'_>,
) -> bool {
    let path_sep = path_sep.unwrap_or(MAIN_RIVER_MIN_PATH_SEP);
    let target_len = ctx.min_len;
    let accept_threshold = match soft_accept_len {
        Some(s) if s < target_len => s,
        _ => target_len,
    };
    let mouth_key = hex_key(mq, mr);
    let Some(&start_d) = ctx.sea_dist.get(&mouth_key) else {
        return false;
    };
    if !(1..=2).contains(&start_d) {
        return false;
    }
    let trace_max = river_trace_budget_for_sea_dist(
        start_d,
        target_len as i64,
        ctx.max_len as i64,
        ctx.large_map_perf,
    )
    .max(0) as usize;
    let path = {
        let opts = TraceRiverOpts {
            sea_dist: Some(ctx.sea_dist),
            open_ocean_dist: Some(ctx.open_ocean_dist),
            ocean_connected: Some(ctx.ocean_connected),
            map_width: Some(ctx.width),
            map_height: Some(ctx.height),
            rand: Some(&mut *ctx.rand),
            min_len: Some(target_len),
            block_river_keys: Some(&*main_keys),
            min_path_sep: Some(path_sep),
            land_centroid: ctx.mass_centroid,
            land_center_square: ctx.mass_center_square,
            hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
            mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
            allow_relief_traversal: ctx.allow_relief_traversal,
            ..TraceRiverOpts::default()
        };
        trace_river_from_coast(&*ctx.hexes, mq, mr, trace_max.max(ctx.max_len), opts)
    };
    if path.len() < accept_threshold {
        return false;
    }
    if is_path_too_close_to_river_hexes(&path, main_keys, path_sep, None) {
        return false;
    }
    let Some(first) = path.first().copied() else {
        return false;
    };
    if push_main(ctx, main_keys, &path, first.q, first.r) {
        add_path_keys_to_set(&path, main_keys);
        if let Some(cache) = ctx.main_keys_cache.as_mut() {
            add_path_keys_to_set(&path, cache);
        }
        return true;
    }
    false
}

/// Wnetrze `tryAtKey` (:9634-:9647) z `topUpMainRiverCoastMouthGapsOnce`.
fn try_at_key(
    ctx: &mut GridSourcePlaceCtx<'_>,
    main_keys: &mut HashSet<String>,
    cache_aliased: bool,
    sea_dist: &HashMap<String, i64>,
    k: &str,
    soft_accept_len: Option<usize>,
) -> bool {
    let Some((q, r)) = key_qr(k) else {
        return false;
    };
    let mut try_coords: Vec<(i64, i64)> = vec![(q, r)];
    for &(dq, dr) in HEX_DIRECTIONS.iter() {
        try_coords.push((q + i64::from(dq), r + i64::from(dr)));
    }
    for (nq, nr) in try_coords {
        let d = sea_dist.get(&hex_key(nq, nr)).copied().unwrap_or(999);
        if !(1..=2).contains(&d) {
            continue;
        }
        if try_place_main_river_at_mouth(
            ctx,
            nq,
            nr,
            main_keys,
            soft_accept_len,
            Some(GAP_PATH_SEP),
            &mut gap_push_main,
        ) {
            if !cache_aliased {
                *main_keys = collect_path_hex_keys_for_kinds(
                    ctx.river_paths,
                    ctx.river_kinds,
                    &[RiverPathKind::Main],
                );
            }
            return true;
        }
    }
    false
}

/// Web `topUpMainRiverCoastMouthGapsOnce(massSet, seaDist, gridCtx, maxGap, softAcceptLen?)`
/// (:9601-:9678): jedna runda top-upu, zwraca liczbe nowych main od wybrzeza. Web pracuje na
/// kopii `gapCtx = {...gridCtx, allowReliefTraversal: true}` (wspolne tablice/zbiory); tu
/// `allow_relief_traversal` jest tymczasowo ustawiane na `Some(true)` i przywracane.
///
/// `mainKeys` w webie to `gridCtx.mainKeysCache` (ten sam obiekt) albo swiezy zbior: gdy cache
/// istnieje, jest na czas rundy wyjmowany z `ctx` i uzywany jako `mainKeys` (alias), potem wraca.
pub fn top_up_main_river_coast_mouth_gaps_once(
    mass: &OrderedKeySet,
    sea_dist: &HashMap<String, i64>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    max_gap: i64,
    soft_accept_len: Option<usize>,
) -> usize {
    let saved_relief = ctx.allow_relief_traversal;
    ctx.allow_relief_traversal = Some(true);
    let placed = top_up_once_inner(mass, sea_dist, ctx, max_gap, soft_accept_len);
    ctx.allow_relief_traversal = saved_relief;
    placed
}

fn top_up_once_inner(
    mass: &OrderedKeySet,
    sea_dist: &HashMap<String, i64>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    max_gap: i64,
    soft_accept_len: Option<usize>,
) -> usize {
    let coastal = largest_coastal_component(&collect_mass_ocean_coastal_land_keys(
        mass,
        ctx.hexes,
        ctx.ocean_connected,
    ));
    if coastal.len() < 2 {
        return 0;
    }

    let cache_aliased = ctx.main_keys_cache.is_some();
    let mut main_keys = match ctx.main_keys_cache.take() {
        Some(c) => c,
        None => collect_path_hex_keys_for_kinds(
            ctx.river_paths,
            ctx.river_kinds,
            &[RiverPathKind::Main],
        ),
    };

    let mut placed = 0usize;
    for _attempt in 0..80 {
        let covered_now = covered_coastal_keys_from_main_rivers(
            &coastal,
            ctx.river_paths,
            ctx.river_kinds,
            mass,
            sea_dist,
        );
        let mouth_dist_now = coastal_mouth_distances(&coastal, &covered_now);
        if worst_coastal_mouth_gap(&coastal, &mouth_dist_now) <= max_gap {
            break;
        }
        let picks = farthest_uncovered_coastal_hexes(&coastal, &mouth_dist_now, 16);
        let mut ok_place = false;
        for pick in &picks {
            if try_at_key(
                ctx,
                &mut main_keys,
                cache_aliased,
                sea_dist,
                pick,
                soft_accept_len,
            ) {
                ok_place = true;
                break;
            }
        }
        if !ok_place {
            let size = coastal.len() as i64;
            let mut all_far: Vec<(String, i64, i64)> = coastal
                .iter()
                .map(|k| {
                    (
                        k.clone(),
                        mouth_dist_now.get(k).copied().unwrap_or(size),
                        key_qr(k).map_or(0, |(q, _)| q),
                    )
                })
                .filter(|x| x.1 > max_gap)
                .collect();
            all_far.sort_by(|a, b| b.1.cmp(&a.1).then(a.2.cmp(&b.2)));
            for (k, _, _) in &all_far {
                if try_at_key(
                    ctx,
                    &mut main_keys,
                    cache_aliased,
                    sea_dist,
                    k,
                    soft_accept_len,
                ) {
                    ok_place = true;
                    break;
                }
            }
        }
        if !ok_place {
            break;
        }
        placed += 1;
    }
    if cache_aliased {
        ctx.main_keys_cache = Some(main_keys);
    }
    placed
}

/// Web `topUpMainRiverCoastMouthGaps(massSet, seaDist, gridCtx, maxGap, softAcceptLen?)`
/// (:9680-:9714): etap 1 - do 48 rund top-upu, po kazdej bramka `worstMainRiverCoastMouthGapOnMass`.
pub fn top_up_main_river_coast_mouth_gaps(
    mass: &OrderedKeySet,
    sea_dist: &HashMap<String, i64>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    max_gap: i64,
    soft_accept_len: Option<usize>,
) -> usize {
    let mut placed = 0usize;
    let gap_accept_len = 2usize.max(soft_accept_len.unwrap_or(3));
    for _round in 0..48 {
        let round_placed = top_up_main_river_coast_mouth_gaps_once(
            mass,
            sea_dist,
            ctx,
            max_gap,
            Some(gap_accept_len),
        );
        placed += round_placed;
        if round_placed == 0 {
            break;
        }
        let check = worst_main_river_coast_mouth_gap_on_mass(
            mass,
            ctx.hexes,
            ctx.river_paths,
            ctx.river_kinds,
            ctx.ocean_connected,
            max_gap,
            Some(sea_dist),
        );
        if check.ok {
            break;
        }
    }
    placed
}
