//! R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223 (section D4, item 26): measurement of cluster capacity.
//!
//! Two tools in one file:
//! - `d4_capacity_measure` (#[ignore], run in --release): for one map size and one world type it
//!   computes all 7 land shares and `D4_SEEDS` seeds (20 by default, starting from `D4_SEED_FROM`,
//!   which defaults to 1). Parameters are passed as environment variables: `D4_SIZE`
//!   (malenki|maly|standardowy|duzy|ogromny|superogromny), `D4_TYP` (kontynenty|wyspy),
//!   `D4_OUT` (path of the CSV file, required), optionally `D4_LANDS` (comma-separated list of land
//!   shares, all 7 by default), `D4_MARKER` (generator: 2 = CURRENT, the default; 1 = FAITHFUL,
//!   used in round 1) and `D4_LIMIT_S` (time limit of one generation in seconds, default 0 = no
//!   limit; when it is exceeded the row gets status `LIMIT_CZASU`; with a limit, one seed per
//!   process), `D4_RULE` (`stored`, the default, or `session`: see `FoundingRule`).
//!   The `gen` column in the CSV records the generator marker of the given cell.
//! - `d4_capacity_control_cells` (no #[ignore]): reconstructs selected cells from the saved data
//!   in `tests/p6_d4_civ_capacity_data/` and fails when the generator output or the cluster
//!   placement does not match the saved record. The generator marker of each cell is taken from
//!   the `gen` column (list of cells: in the test body). Data for Malenki and Maly: gen 2 (CURRENT);
//!   Standardowy: gen 1 (FAITHFUL).
//!
//! The measurement uses the real session generator (`session_generated_map(&params, marker)` from
//! `playable_map_gen.rs`; the marker defaults to CURRENT, FAITHFUL only for the round-1 data and
//! Standardowy) and the real placement of the player's clusters: `build_cluster_spawn_plan`
//! (`cluster_compute.rs`) and `build_cluster_start_plan` (`start_position.rs`), with the same
//! steps as `build_session_cluster_start_plan` (`playable_map_gen.rs`): the AI owner-id shift,
//! the check of the player's cluster and of start passability. The city filter replicates
//! `session_can_found` (a copy of `check_can_found`) in the order of `found_first_city`: the
//! player's capital, same-type rivals (candidates from `build_same_type_rival_candidate_hexes`,
//! city-state threshold), then the accepted slots. Thresholds: see `FoundingRule`; the saved data
//! were measured with `FoundingRule::StoredData`, the session now founds with `FoundingRule::Session`.
//! The counts are cities actually placed by this filter, not requested ones.
//!
//! Epoch: `kamien` (the wizard's default epoch, `defaulty.start_epoch_id`). The civilization pool
//! of that epoch (`epoch_civ_type_pool`) is the upper bound on the number of civilizations.

use std::io::Write as _;
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::path::PathBuf;
use std::sync::mpsc;
use std::time::{Duration, Instant};

use civ_engine::data::civilizations::{parse_civs, CivsFile};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::cluster_rivals::{
    build_same_type_rival_candidate_hexes, min_dist_start_city_state,
};
use civ_engine::domain::mapgen::params::{
    civ_types_menu_for_map_label, default_player_civ_id, default_start_epoch_id,
    epoch_civ_type_pool, max_miast_panstwa, miasta_panstwa_menu_for_map_label, MenuBundle,
    StartEpochId,
};
use civ_engine::domain::playable::{PlayableGame, PlayableMap, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    playable_map_from_generated, session_city_name_pools, session_generated_map, OWNER_ID_SHIFT,
    SESSION_MAP_GENERATOR_CURRENT, SESSION_MAP_GENERATOR_FAITHFUL,
};
use civ_engine::domain::start_position::{
    build_cluster_start_plan, land_hexes_from_terrain, min_city_distance,
    min_city_distance_start_city_state, BuildClusterStartInput, ClusterSpawnSlot,
};
use civ_engine::domain::PlayerId;

/// Land-share options from the wizard (`udzial_ladu.opcje_procent`), in percent.
const LAND_PERCENTS: [u32; 7] = [80, 70, 60, 50, 40, 30, 20];

const CSV_HEADER: &str = "size,typ,land,seed,k_label,k_req,c_label,c_req,requested_typy,civs_raw,\
cs_slots_raw,civ_slots_raw,pend_raw,pend_kolizje,status,civs_placed,cs_placed,cs_min_per_civ,fits,\
gen_ms,plan_ms,blad,gen";

/// One measurement row: one seed, one land share, one combination of requests.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Row {
    size: String,
    typ: String,
    land: u32,
    seed: u32,
    k_label: &'static str,
    k_req: i64,
    c_label: &'static str,
    c_req: i64,
    /// `min(request, roster pool of the epoch)` - the number of clusters the generator actually tries to place.
    requested_typy: i64,
    /// Clusters with cities before the distance filter (raw result of `computeClusters`).
    civs_raw: i64,
    /// City-state slots (non-capitals) before the distance filter; should be `c_req` per cluster.
    cs_slots_raw: i64,
    /// Capital slots of foreign types before the distance filter (without the player).
    civ_slots_raw: i64,
    /// Same-type rivals of the player (`pending_state_slots`) - planned, without the distance filter at start.
    pend_raw: i64,
    /// Same-type rivals that the session did not place (`rywale_na_klaster` minus placed):
    /// rejected by `session_can_found` (distance from cities already placed) or no candidate.
    pend_kolizje: i64,
    /// `BRAK_KLASTRA_GRACZA`, `START_NIEPRZEJEZDNY`, `OK`, `BLAD_*`, `PANIKA`.
    status: String,
    /// Civilizations after the filter: the player plus accepted capitals of foreign types. 0 without a session plan.
    civs_placed: i64,
    /// City-states (cities that are not capitals) accepted after the filter.
    cs_placed: i64,
    /// Fewest city-states among the placed civilizations (lower tail).
    cs_min_per_civ: i64,
    /// `fits`: all requests fit: `civs_placed == requested_typy` and `cs_min_per_civ >= c_req`.
    fits: bool,
    gen_ms: u128,
    plan_ms: u128,
    blad: String,
    /// Marker of the session generator (`SESSION_MAP_GENERATOR_*`) that produced this row's map.
    gen: u8,
}

impl Row {
    fn csv_line(&self) -> String {
        format!(
            "{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{}",
            self.size,
            self.typ,
            self.land,
            self.seed,
            self.k_label,
            self.k_req,
            self.c_label,
            self.c_req,
            self.requested_typy,
            self.civs_raw,
            self.cs_slots_raw,
            self.civ_slots_raw,
            self.pend_raw,
            self.pend_kolizje,
            self.status,
            self.civs_placed,
            self.cs_placed,
            self.cs_min_per_civ,
            u8::from(self.fits),
            self.gen_ms,
            self.plan_ms,
            self.blad,
            self.gen,
        )
    }
}

/// One combination of requests (civilizations, city-states per cluster).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct Combo {
    k_label: &'static str,
    k: i64,
    c_label: &'static str,
    c: i64,
}

/// Result of one cluster placement run (before the row is assembled).
#[derive(Debug, Default, Clone, PartialEq, Eq)]
struct Outcome {
    requested_typy: i64,
    civs_raw: i64,
    cs_slots_raw: i64,
    civ_slots_raw: i64,
    pend_raw: i64,
    pend_kolizje: i64,
    status: String,
    civs_placed: i64,
    cs_placed: i64,
    cs_min_per_civ: i64,
    blad: String,
}

fn size_label_of(key: &str) -> Option<&'static str> {
    match key {
        "malenki" => Some("Malenki"),
        "maly" => Some("Mały"),
        "standardowy" => Some("Standardowy"),
        "duzy" => Some("Duży"),
        "ogromny" => Some("Ogromny"),
        "superogromny" => Some("Super Huge"),
        _ => None,
    }
}

/// Values from the wizard menu: `(min, default, max)`; the default comes from `domyslny` (index), as on the web.
fn menu_values(menu: &MenuBundle) -> (i64, i64, i64) {
    assert_eq!(
        menu.opts.len(),
        3,
        "wizard menu must have three options: min, default, max"
    );
    let v: Vec<i64> = menu
        .opts
        .iter()
        .map(|o| o.parse::<i64>().expect("menu option must be a number"))
        .collect();
    (v[0], v[menu.domyslny], v[2])
}

/// Request levels from the wizard for a size (default epoch, without a roster limit - the roster
/// limits the generator itself, and its result goes into `requested_typy`).
struct WizardLevels {
    civ_min: i64,
    civ_def: i64,
    civ_max: i64,
    cs_min: i64,
    cs_def: i64,
    cs_max: i64,
    pool: i64,
    sufit: i64,
}

fn wizard_levels(size: &str) -> WizardLevels {
    let civ = civ_types_menu_for_map_label(size, Some(default_start_epoch_id()), None);
    let (civ_min, civ_def, civ_max) = menu_values(&civ);
    let cs = miasta_panstwa_menu_for_map_label(size);
    let (cs_min, cs_def, cs_max) = menu_values(&cs);
    WizardLevels {
        civ_min,
        civ_def,
        civ_max,
        cs_min,
        cs_def,
        cs_max,
        pool: epoch_civ_type_pool(StartEpochId::Kamien),
        sufit: max_miast_panstwa(),
    }
}

fn push_unique(out: &mut Vec<Combo>, combo: Combo) {
    if !out.iter().any(|c| c.k == combo.k && c.c == combo.c) {
        out.push(combo);
    }
}

/// Labels for the number of civilizations `k0..k15` (the stone-age pool is 8; bronze/iron go up to 15).
const K_LABELS: [&str; 16] = [
    "k0", "k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8", "k9", "k10", "k11", "k12", "k13", "k14",
    "k15",
];

/// Labels for city-states per cluster `c0..c9` (the wizard ceiling is 9).
const C_LABELS: [&str; 10] = ["c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"];

fn k_label(k: i64) -> &'static str {
    K_LABELS[usize::try_from(k).expect("k >= 0")]
}

fn c_label(c: i64) -> &'static str {
    C_LABELS[usize::try_from(c).expect("c >= 0")]
}

/// Set of combinations for a size (stone-age epoch):
/// (a) the full curve of civilization counts `2..=pool` at 0, the minimum and the default number of city-states;
/// (b) the minimum and default number of civilizations at every number of city-states `1..=sufit`
///     (the maximum of city-states per civilization);
/// (c) the wizard maximum together (civilizations and city-states).
fn combos_for(size: &str) -> Vec<Combo> {
    let w = wizard_levels(size);
    let mut out = Vec::new();
    for k in 2..=w.pool {
        for c in [0, w.cs_min, w.cs_def] {
            push_unique(
                &mut out,
                Combo {
                    k_label: k_label(k),
                    k,
                    c_label: c_label(c),
                    c,
                },
            );
        }
    }
    for k in [w.civ_min, w.civ_def] {
        for c in 1..=w.sufit {
            push_unique(
                &mut out,
                Combo {
                    k_label: k_label(k),
                    k,
                    c_label: c_label(c),
                    c,
                },
            );
        }
    }
    push_unique(
        &mut out,
        Combo {
            k_label: k_label(w.civ_max),
            k: w.civ_max,
            c_label: c_label(w.cs_max),
            c: w.cs_max,
        },
    );
    out
}

/// Passability of a hex in the session map (a copy of `tile_at` + `tile.passable` from `playable_map_gen.rs`).
fn tile_passable(map: &PlayableMap, q: i32, r: i32) -> bool {
    let (Ok(q), Ok(r)) = (usize::try_from(q), usize::try_from(r)) else {
        return false;
    };
    if q >= usize::from(map.width) || r >= usize::from(map.height) {
        return false;
    }
    map.tiles
        .get(r * usize::from(map.width) + q)
        .is_some_and(|t| t.passable)
}

fn shifted(id: PlayerId) -> PlayerId {
    PlayerId::new(id.get() + OWNER_ID_SHIFT)
}

/// Which version of the session founding rule the copy below follows.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum FoundingRule {
    /// The rule of the saved CSV data (and of the wizard limits computed from them), from BEFORE the fix
    /// R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225: city-state threshold 5 (the cluster spacing), and
    /// the player's same-type rivals were not city-states when the foreign clusters were founded.
    StoredData,
    /// The current session, equal to the web: threshold 3 (`cities.ts:1119`, `:1303-1305`), and the
    /// rivals are city-states from their founding (`main.ts:11162-11164`).
    Session,
}

impl FoundingRule {
    fn city_state_threshold(self) -> i64 {
        match self {
            Self::StoredData => min_dist_start_city_state(),
            Self::Session => i64::from(min_city_distance_start_city_state()),
        }
    }

    fn rivals_are_city_states(self) -> bool {
        self == Self::Session
    }

    /// Whether the slot's city is a civilization capital. The plan promotes the first accepted city of a
    /// cluster whose capital slot it refused (`cluster-start.ts:300-312`), and the session follows
    /// the plan; the saved data counted such a city as a city-state, by the original slot flag.
    fn is_capital(self, slot: &ClusterSpawnSlot, cluster_capital_owner_ids: &[PlayerId]) -> bool {
        match self {
            Self::StoredData => slot.is_cluster_capital == Some(true),
            Self::Session => cluster_capital_owner_ids.contains(&slot.owner_id),
        }
    }

    fn from_env() -> Self {
        match env_or("D4_RULE", "stored").as_str() {
            "stored" => Self::StoredData,
            "session" => Self::Session,
            other => panic!("D4_RULE: stored or session, not {other}"),
        }
    }
}

/// Copy of `PlayableGame::check_can_found` (playable/first_city.rs) for a city founded
/// after the player's capital, without `cluster_start_slot`: outside the map, sea, mountains, then
/// distance to the cities already placed. Threshold: `rule.city_state_threshold()` when founding
/// a city-state or when the existing city belongs to a city-state; otherwise
/// `min_city_distance()` (4).
/// `placed`: hex and whether the owner of that city is a city-state.
fn session_can_found(
    rule: FoundingRule,
    generated: &GeneratedMap,
    placed: &[(HexCoord, bool)],
    hex: HexCoord,
    founding_city_state: bool,
) -> bool {
    let (Ok(q), Ok(r)) = (u32::try_from(hex.q), u32::try_from(hex.r)) else {
        return false;
    };
    let Some(tile) = generated.tile(q, r) else {
        return false;
    };
    if tile.terrain.is_water() || tile.terrain == Terrain::Mountains {
        return false;
    }
    let normal = i64::from(min_city_distance());
    let city_state = rule.city_state_threshold();
    placed.iter().all(|(other, other_is_city_state)| {
        let min_dist = if founding_city_state || *other_is_city_state {
            city_state
        } else {
            normal
        };
        i64::from(hex.distance(*other)) >= min_dist
    })
}

/// One cluster placement with the session filters for one combination of requests.
fn measure_combo(
    generated: &GeneratedMap,
    map: &PlayableMap,
    civs: &CivsFile,
    seed: u32,
    combo: Combo,
    rule: FoundingRule,
) -> Outcome {
    let player = default_player_civ_id();
    let epoch = default_start_epoch_id();
    let pools = session_city_name_pools();
    let input = BuildClusterSpawnInput {
        map: generated,
        civs,
        seed,
        player_typ: player,
        rywale_na_klaster: combo.c,
        aktywne_typy: Some(combo.k),
        start_epoch_id: Some(epoch),
        city_names_pools: Some(pools),
        preferred_civ_ids: None,
    };
    let spawn = match build_cluster_spawn_plan(&input) {
        Ok(plan) => plan,
        Err(err) => {
            return Outcome {
                status: "BLAD_KLASTROW".to_owned(),
                blad: sanitize(&err.to_string()),
                ..Outcome::default()
            }
        }
    };
    let placement = &spawn.placement;
    let mut out = Outcome {
        requested_typy: placement.requested_typy,
        civs_raw: placement
            .klastry
            .iter()
            .filter(|k| !k.miasta.is_empty())
            .count() as i64,
        cs_slots_raw: spawn
            .slots
            .iter()
            .filter(|s| s.is_cluster_capital != Some(true))
            .count() as i64,
        civ_slots_raw: spawn
            .slots
            .iter()
            .filter(|s| s.is_cluster_capital == Some(true))
            .count() as i64,
        ..Outcome::default()
    };
    let player_missing = placement
        .klastry
        .get(placement.player_typ_index)
        .is_none_or(|k| k.miasta.is_empty());
    let start = spawn.player_start_hex;
    if player_missing {
        out.status = "BRAK_KLASTRA_GRACZA".to_owned();
        return out;
    }
    if !tile_passable(map, start.q, start.r) {
        out.status = "START_NIEPRZEJEZDNY".to_owned();
        return out;
    }

    // Copy of the step in `build_session_cluster_start_plan` (shift of AI ids by OWNER_ID_SHIFT).
    let mut start_spawn = spawn.to_start_plan();
    for slot in &mut start_spawn.slots {
        slot.owner_id = shifted(slot.owner_id);
    }
    for group in &mut start_spawn.foreign_type_clusters {
        for owner in &mut group.owner_ids {
            *owner = shifted(*owner);
        }
    }
    for owner in &mut start_spawn.cluster_capital_owner_ids {
        *owner = shifted(*owner);
    }
    for owner in &mut start_spawn.pending_same_type_rival_owner_ids {
        *owner = shifted(*owner);
    }
    let land = land_hexes_from_terrain(
        generated
            .tiles
            .iter()
            .map(|tile| (HexCoord::new(tile.coord.q, tile.coord.r), tile.terrain)),
    );
    let start_input = BuildClusterStartInput {
        seed,
        player_civ_id: player,
        second_human_civ_id: None,
        human_distance_mode: None,
        second_human_owner_id: None,
    };
    let start_plan = match build_cluster_start_plan(&start_input, &start_spawn, &land, None) {
        Ok(plan) => plan,
        Err(err) => {
            out.status = "BLAD_START".to_owned();
            out.blad = sanitize(&format!("{err:?}"));
            return out;
        }
    };

    // Session filter in the order of `found_first_city` (first_city.rs): the player's capital,
    // then same-type rivals (`spawn_pending_same_type_rivals`), then the accepted slots
    // (`spawn_pending_foreign_clusters`). Every city passes `session_can_found` relative to the cities
    // already placed. Slots accepted by the plan are only candidates for the session.
    // City-states of the plan: `ctx.start_city_state_owners` (first_city.rs) = simplified
    // diplomacy + type copies from the plan; the session adds every rival when it is founded.
    let cs_owners: Vec<PlayerId> = start_plan
        .simplified_diplomacy_owners
        .iter()
        .chain(start_plan.typ_city_copy_owners.iter())
        .copied()
        .collect();
    let mut placed: Vec<(HexCoord, bool)> = vec![(start_plan.player_start_hex, false)];
    // Rivals: the session takes `plan.pending_same_type_rivals` as a number, candidates come from
    // `build_same_type_rival_candidate_hexes` (the plan's `pending_same_type_rival_hexes` is cleared),
    // and a city is founded only when `check_can_found(.., true, false)` passes.
    let rivals_target = i64::from(start_plan.pending_same_type_rivals);
    let rival_candidates = build_same_type_rival_candidate_hexes(
        generated,
        start_plan.player_start_hex,
        rivals_target,
        seed,
    );
    let mut rivals_placed = 0_i64;
    for hex in rival_candidates {
        if rivals_placed >= rivals_target {
            break;
        }
        if session_can_found(rule, generated, &placed, hex, true) {
            placed.push((hex, rule.rivals_are_city_states()));
            rivals_placed += 1;
        }
    }
    // Civilizations: the player (always, since the plan exists) plus accepted capitals of foreign types.
    // City-states: every accepted slot that is not a cluster capital. The player's rivals go into the
    // player's counter. A type = one cluster = one civilization, so the city-state counters are per type.
    let accepted: Vec<PlayerId> = start_plan
        .spawn_cities
        .iter()
        .map(|(_, owner, _)| *owner)
        .collect();
    let mut civ_typs: Vec<String> = vec![player.to_owned()];
    let mut civs_placed = 1_i64;
    let mut cs_placed = rivals_placed;
    let mut cs_by_typ: Vec<(String, i64)> = vec![(player.to_owned(), rivals_placed)];
    // Order of the slots = order of `spawn_cities` (both come from the same loop of the plan).
    for slot in &start_spawn.slots {
        if !accepted.contains(&slot.owner_id) {
            continue;
        }
        let owner_is_cs = cs_owners.contains(&slot.owner_id);
        if !session_can_found(rule, generated, &placed, slot.hex, owner_is_cs) {
            continue;
        }
        placed.push((slot.hex, owner_is_cs));
        if rule.is_capital(slot, &start_plan.cluster_capital_owner_ids) {
            civs_placed += 1;
            civ_typs.push(slot.typ.clone());
        } else {
            cs_placed += 1;
            match cs_by_typ.iter_mut().find(|(t, _)| *t == slot.typ) {
                Some((_, n)) => *n += 1,
                None => cs_by_typ.push((slot.typ.clone(), 1)),
            }
        }
    }
    let cs_of = |typ: &str| {
        cs_by_typ
            .iter()
            .find(|(t, _)| t == typ)
            .map_or(0, |(_, n)| *n)
    };
    let cs_min = civ_typs.iter().map(|typ| cs_of(typ)).min().unwrap_or(0);
    out.pend_raw = spawn.pending_same_type_rival_hexes.len() as i64;
    out.pend_kolizje = rivals_target - rivals_placed;
    out.status = "OK".to_owned();
    out.civs_placed = civs_placed;
    out.cs_placed = cs_placed;
    out.cs_min_per_civ = cs_min;
    out
}

fn sanitize(text: &str) -> String {
    text.chars()
        .map(|c| {
            if c == ',' || c == '\n' || c == '\r' {
                ';'
            } else {
                c
            }
        })
        .collect()
}

/// Session parameters for one map: size, world type, seed and an explicit land share (`custom`), as
/// the wizard does after the slider is moved. The civilization and city-state counters are the wizard
/// defaults for the size: the generator uses them only for villages (`pass_villages`), and the map
/// from `GeneratedMap` does not depend on them (proof in the round-2 report). Request combinations
/// go separately to the cluster placement.
fn measure_params(size: &str, typ: &str, land: u32, seed: u32) -> StartGameParams {
    let w = wizard_levels(size);
    let mut params = StartGameParams {
        map_size: size.to_owned(),
        world_type_id: typ.to_owned(),
        seed,
        civ_types_count: u16::try_from(w.civ_def).expect("civ_def >= 0"),
        city_states_count: u16::try_from(w.cs_def).expect("cs_def >= 0"),
        land_fraction_percent: u8::try_from(land).expect("land <= 100"),
        ..StartGameParams::default()
    };
    params.advanced.land_fraction_custom = true;
    params
}

/// Generation of a session map with marker `marker` (`SESSION_MAP_GENERATOR_*`). With `limit`, the
/// generation runs in a separate thread; after the limit is exceeded it returns `Err(None)` (the
/// thread stays, and the process ends the test and closes it together with the process; the
/// measurement is one seed per process).
fn generate_for(
    params: StartGameParams,
    marker: u8,
    limit: Option<Duration>,
) -> Result<GeneratedMap, Option<String>> {
    let Some(limit) = limit else {
        return session_generated_map(&params, marker)
            .map_err(|err| Some(format!("BLAD_GENERATORA:{err:?}")));
    };
    let (tx, rx) = mpsc::channel();
    std::thread::spawn(move || {
        // The result is irrelevant after the channel is closed (limit passed); ignore the send error.
        let _ = tx.send(session_generated_map(&params, marker));
    });
    match rx.recv_timeout(limit) {
        Ok(Ok(generated)) => Ok(generated),
        Ok(Err(err)) => Err(Some(format!("BLAD_GENERATORA:{err:?}"))),
        Err(_) => Err(None),
    }
}

/// All rows for one map size, world type, land share and seed.
/// `limit`: time limit of the map generation (`None` = no limit). When it is exceeded, the rows get
/// status `LIMIT_CZASU` (without placement results), and `gen_ms` = the limit.
#[allow(clippy::too_many_arguments)]
fn rows_for_seed(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combos: &[Combo],
    marker: u8,
    limit: Option<Duration>,
    rule: FoundingRule,
) -> Vec<Row> {
    let civs = parse_civs().expect("civs.json must parse");
    let t_gen = Instant::now();
    let generated = generate_for(measure_params(size, typ, land, seed), marker, limit);
    let gen_ms = t_gen.elapsed().as_millis();
    let (generated, map) = match generated {
        Ok(generated) => match playable_map_from_generated(&generated) {
            Ok(map) => (generated, map),
            Err(err) => {
                return error_rows(
                    size,
                    typ,
                    land,
                    seed,
                    combos,
                    gen_ms,
                    marker,
                    &format!("BLAD_MAPY:{err:?}"),
                )
            }
        },
        Err(Some(blad)) => return error_rows(size, typ, land, seed, combos, gen_ms, marker, &blad),
        Err(None) => {
            let blad = "LIMIT_CZASU:generacja przekroczyla limit";
            let limit_ms = limit.map_or(0, |l| l.as_millis());
            return error_rows(size, typ, land, seed, combos, limit_ms, marker, blad);
        }
    };
    combos
        .iter()
        .map(|combo| {
            let t_plan = Instant::now();
            let result = catch_unwind(AssertUnwindSafe(|| {
                measure_combo(&generated, &map, &civs, seed, *combo, rule)
            }));
            let plan_ms = t_plan.elapsed().as_millis();
            let outcome = result.unwrap_or_else(|_| Outcome {
                status: "PANIKA".to_owned(),
                blad: "panika w rozmieszczeniu klastrow (patrz stderr)".to_owned(),
                ..Outcome::default()
            });
            make_row(
                size, typ, land, seed, *combo, outcome, gen_ms, plan_ms, marker,
            )
        })
        .collect()
}

/// Rows without placement results (generator error, time limit). `blad` starts with the status
/// (before the colon); the `LIMIT_CZASU` status is excluded from the distributions in the aggregation.
#[allow(clippy::too_many_arguments)]
fn error_rows(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combos: &[Combo],
    gen_ms: u128,
    marker: u8,
    blad: &str,
) -> Vec<Row> {
    combos
        .iter()
        .map(|combo| {
            let outcome = Outcome {
                status: blad.split(':').next().unwrap_or("BLAD").to_owned(),
                blad: sanitize(blad),
                ..Outcome::default()
            };
            make_row(size, typ, land, seed, *combo, outcome, gen_ms, 0, marker)
        })
        .collect()
}

#[allow(clippy::too_many_arguments)]
fn make_row(
    size: &str,
    typ: &str,
    land: u32,
    seed: u32,
    combo: Combo,
    o: Outcome,
    gen_ms: u128,
    plan_ms: u128,
    marker: u8,
) -> Row {
    let fits = o.status == "OK" && o.civs_placed == o.requested_typy && o.cs_min_per_civ >= combo.c;
    Row {
        size: size.to_owned(),
        typ: typ.to_owned(),
        land,
        seed,
        k_label: combo.k_label,
        k_req: combo.k,
        c_label: combo.c_label,
        c_req: combo.c,
        requested_typy: o.requested_typy,
        civs_raw: o.civs_raw,
        cs_slots_raw: o.cs_slots_raw,
        civ_slots_raw: o.civ_slots_raw,
        pend_raw: o.pend_raw,
        pend_kolizje: o.pend_kolizje,
        status: o.status,
        civs_placed: o.civs_placed,
        cs_placed: o.cs_placed,
        cs_min_per_civ: o.cs_min_per_civ,
        fits,
        gen_ms,
        plan_ms,
        blad: o.blad,
        gen: marker,
    }
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| default.to_owned())
}

/// Measurement: one map size x one world type x 7 land shares x `D4_SEEDS` seeds.
#[test]
#[ignore = "D4 (civilization capacity) measurement: run in --release, parameters in D4_* and D4_OUT"]
fn d4_capacity_measure() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: unknown size");
    let typ = env_or("D4_TYP", "kontynenty");
    let seeds: u32 = env_or("D4_SEEDS", "20").parse().expect("D4_SEEDS: number");
    let seed_from: u32 = env_or("D4_SEED_FROM", "1")
        .parse()
        .expect("D4_SEED_FROM: number");
    let marker: u8 = env_or("D4_MARKER", &SESSION_MAP_GENERATOR_CURRENT.to_string())
        .parse()
        .expect("D4_MARKER: 1 (FAITHFUL) or 2 (CURRENT)");
    assert!(
        marker == SESSION_MAP_GENERATOR_FAITHFUL || marker == SESSION_MAP_GENERATOR_CURRENT,
        "D4_MARKER: allowed values are 1 or 2"
    );
    let limit_s: u64 = env_or("D4_LIMIT_S", "0")
        .parse()
        .expect("D4_LIMIT_S: number of seconds");
    let limit = (limit_s > 0).then(|| Duration::from_secs(limit_s));
    if limit.is_some() {
        assert_eq!(
            seeds, 1,
            "with D4_LIMIT_S only one seed per process (generation thread)"
        );
    }
    let out_path = PathBuf::from(std::env::var("D4_OUT").expect("D4_OUT: path of the CSV file"));
    let rule = FoundingRule::from_env();
    let combos = combos_for(size);
    let lands: Vec<u32> = match std::env::var("D4_LANDS") {
        Ok(list) => list
            .split(',')
            .map(|t| t.trim().parse().expect("D4_LANDS: percentage numbers"))
            .collect(),
        Err(_) => LAND_PERCENTS.to_vec(),
    };
    if let Some(parent) = out_path.parent() {
        std::fs::create_dir_all(parent).expect("output directory");
    }
    // Incremental write: every seed appends its rows immediately, so an interrupted run
    // does not lose the whole part.
    let mut out = std::fs::File::create(&out_path).expect("output file");
    writeln!(out, "{CSV_HEADER}").expect("header write");
    for land in lands {
        for seed in seed_from..seed_from + seeds {
            let t = Instant::now();
            for row in rows_for_seed(size, &typ, land, seed, &combos, marker, limit, rule) {
                writeln!(out, "{}", row.csv_line()).expect("row write");
            }
            out.flush().expect("flush");
            eprintln!(
                "d4: {size_key}/{typ} land={land} seed={seed} gen={marker} time_per_seed_s={:.1}",
                t.elapsed().as_secs_f64()
            );
        }
    }
}

/// Map generation time for each size (the generator alone, without placement): a sample of one seed.
#[test]
#[ignore = "D4 generator time measurement: run in --release"]
fn d4_capacity_map_time() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: unknown size");
    let typ = env_or("D4_TYP", "kontynenty");
    let land: u32 = env_or("D4_LAND", "30").parse().expect("D4_LAND: percent");
    let seed: u32 = env_or("D4_SEED", "1").parse().expect("D4_SEED: number");
    let marker: u8 = env_or("D4_MARKER", &SESSION_MAP_GENERATOR_CURRENT.to_string())
        .parse()
        .expect("D4_MARKER: 1 or 2");
    let t = Instant::now();
    let result = session_generated_map(&measure_params(size, &typ, land, seed), marker);
    let ms = t.elapsed().as_millis();
    assert!(result.is_ok(), "generator returned an error");
    eprintln!("d4-time: {size_key} {typ} land={land} seed={seed} gen={marker} generation_ms={ms}");
}

/// Proof for the measurement: the civilization and city-state counters (`civ_types_count`,
/// `city_states_count`) do not change the generator's map (they are only an input for villages),
/// so the map generated once per seed is the same for every combination of requests. Scope of the
/// proof: Malenki, 30%, seeds 1-3, both types. Other sizes and shares are not checked by this test;
/// for them the conclusion rests on the code (`pass_villages` in generate.rs, counters only for
/// villages; villages separately in `GeneratedWorld`).
#[test]
#[ignore = "D4 proof: run in --release"]
fn d4_capacity_counts_do_not_change_map() {
    for typ in ["kontynenty", "wyspy"] {
        for seed in 1..=3_u32 {
            let base = measure_params("Malenki", typ, 30, seed);
            let mut low = base.clone();
            low.civ_types_count = 2;
            low.city_states_count = 0;
            let mut high = base.clone();
            high.civ_types_count = 8;
            high.city_states_count = 9;
            let maps: Vec<GeneratedMap> = [base, low, high]
                .into_iter()
                .map(|p| {
                    session_generated_map(&p, SESSION_MAP_GENERATOR_CURRENT)
                        .expect("generator CURRENT")
                })
                .collect();
            for other in &maps[1..] {
                assert_eq!(maps[0].tiles.len(), other.tiles.len(), "map size");
                for (a, b) in maps[0].tiles.iter().zip(other.tiles.iter()) {
                    assert_eq!(
                        (a.coord.q, a.coord.r, a.terrain, a.forest),
                        (b.coord.q, b.coord.r, b.terrain, b.forest),
                        "tile differs with other counters: {typ} seed={seed}"
                    );
                }
            }
            eprintln!("d4-proof: {typ} seed={seed} map independent of counters");
        }
    }
}

/// The wizard levels written into the measurement code must match the port's menu (protection
/// against a silent change of the tables from `e-start-params.json` / `mapgen-nowa-gra.json`).
#[test]
fn d4_capacity_wizard_levels_match_table() {
    let w = wizard_levels("Malenki");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (2, 3, 5));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (3, 4, 5));
    let w = wizard_levels("Mały");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (3, 4, 6));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (4, 5, 6));
    let w = wizard_levels("Standardowy");
    assert_eq!((w.civ_min, w.civ_def, w.civ_max), (4, 5, 7));
    assert_eq!((w.cs_min, w.cs_def, w.cs_max), (5, 6, 7));
    assert_eq!(w.pool, 8, "civilization pool of the stone-age epoch");
    assert_eq!(w.sufit, 9, "city-state ceiling");
}

/// Control test: reconstructs selected cells from the saved data and compares them field by field
/// (without generation times and placement time). A change of the generator, of the placement or of
/// the CSV data fails this test. Cells (all gen 2, CURRENT): Malenki kontynenty 30%, Malenki wyspy 20%
/// and Malenki wyspy 80%, seeds 1-2.
#[test]
fn d4_capacity_control_cells() {
    const COMPARED: [&str; 12] = [
        "requested_typy",
        "civs_raw",
        "cs_slots_raw",
        "civ_slots_raw",
        "pend_raw",
        "pend_kolizje",
        "status",
        "civs_placed",
        "cs_placed",
        "cs_min_per_civ",
        "fits",
        "blad",
    ];
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/p6_d4_civ_capacity_data");
    let cells = [
        ("Malenki", "malenki", "kontynenty", 30_u32),
        ("Malenki", "malenki", "wyspy", 20_u32),
        ("Malenki", "malenki", "wyspy", 80_u32),
    ];
    for (size, key, typ, land) in cells {
        let path = dir.join(format!("{key}-{typ}.csv"));
        let stored = std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("missing data {}: {e}", path.display()));
        let mut lines = stored.lines();
        let header: Vec<&str> = lines.next().expect("CSV header").split(',').collect();
        let col = |name: &str| {
            header
                .iter()
                .position(|h| *h == name)
                .unwrap_or_else(|| panic!("missing column {name} in {}", path.display()))
        };
        let key_cols: Vec<usize> = [
            "size", "typ", "land", "seed", "k_label", "k_req", "c_label", "c_req",
        ]
        .iter()
        .map(|n| col(n))
        .collect();
        let value_cols: Vec<usize> = COMPARED.iter().map(|n| col(n)).collect();
        let body: Vec<Vec<&str>> = lines.map(|l| l.split(',').collect()).collect();
        // Generator marker stored in the data (`gen` column) for this cell.
        let gen_col = col("gen");
        let land_col = col("land");
        let cell_marker: u8 = body
            .iter()
            .find(|f| f.len() == header.len() && f[land_col] == land.to_string())
            .unwrap_or_else(|| panic!("no rows for cell {size}/{typ}/{land}"))[gen_col]
            .parse()
            .expect("gen column: 1 or 2");
        let combos = combos_for(size);
        for seed in 1..=2_u32 {
            let rule = FoundingRule::StoredData;
            for row in rows_for_seed(size, typ, land, seed, &combos, cell_marker, None, rule) {
                let key_vals = [
                    row.size.clone(),
                    row.typ.clone(),
                    row.land.to_string(),
                    row.seed.to_string(),
                    row.k_label.to_owned(),
                    row.k_req.to_string(),
                    row.c_label.to_owned(),
                    row.c_req.to_string(),
                ];
                let stored_row = body
                    .iter()
                    .find(|f| {
                        f.len() == header.len()
                            && key_cols
                                .iter()
                                .zip(key_vals.iter())
                                .all(|(&c, v)| f[c] == v.as_str())
                    })
                    .unwrap_or_else(|| panic!("no row in data: {}", key_vals.join(",")));
                let fresh = [
                    row.requested_typy.to_string(),
                    row.civs_raw.to_string(),
                    row.cs_slots_raw.to_string(),
                    row.civ_slots_raw.to_string(),
                    row.pend_raw.to_string(),
                    row.pend_kolizje.to_string(),
                    row.status.clone(),
                    row.civs_placed.to_string(),
                    row.cs_placed.to_string(),
                    row.cs_min_per_civ.to_string(),
                    u8::from(row.fits).to_string(),
                    row.blad.clone(),
                ];
                for (i, &c) in value_cols.iter().enumerate() {
                    assert_eq!(
                        stored_row[c],
                        fresh[i],
                        "mismatch in {} in cell {}",
                        COMPARED[i],
                        key_vals.join(",")
                    );
                }
            }
        }
    }
}

/// Validation of the filter emulation: a real session (`PlayableGame::new` + `found_first_city`) for the
/// same parameters as the measurement, one combination (`D4_K`, `D4_C`). Prints `sesja,...` lines with the
/// number of civilizations (the player plus capitals of foreign types) and city-states (cities that are
/// neither the capital nor the player's, including the rivals), and requires them to equal the emulation
/// with `FoundingRule::Session` for the same cell (`D4_SIZE`, `D4_TYP`, `D4_LAND`, `D4_SEED_FROM`,
/// `D4_SEEDS`). Slow: one session means generating the map twice, and the emulation once more.
#[test]
#[ignore = "D4 validation: real session for selected seeds, run in --release"]
fn d4_capacity_session_check() {
    let size_key = env_or("D4_SIZE", "malenki");
    let size = size_label_of(&size_key).expect("D4_SIZE: unknown size");
    let typ = env_or("D4_TYP", "kontynenty");
    let land: u32 = env_or("D4_LAND", "50").parse().expect("D4_LAND: percent");
    let seed_from: u32 = env_or("D4_SEED_FROM", "1").parse().expect("D4_SEED_FROM");
    let seeds: u32 = env_or("D4_SEEDS", "1").parse().expect("D4_SEEDS");
    let k: u16 = env_or("D4_K", "5").parse().expect("D4_K");
    let c: u16 = env_or("D4_C", "5").parse().expect("D4_C");
    let human = PlayerId::new(1);
    for seed in seed_from..seed_from + seeds {
        let mut params = measure_params(size, &typ, land, seed);
        params.civ_types_count = k;
        params.city_states_count = c;
        let mut game = PlayableGame::new(params).expect("session: new game");
        game.found_first_city(None).expect("session: first city");
        let cities = &game.state().cities;
        let mut capital_owners: Vec<PlayerId> = cities
            .iter()
            .filter(|city| city.is_capital && city.owner_id != human)
            .map(|city| city.owner_id)
            .collect();
        capital_owners.sort();
        capital_owners.dedup();
        let civs = 1 + capital_owners.len();
        let cs = cities
            .iter()
            .filter(|city| !city.is_capital && city.owner_id != human)
            .count();
        println!("sesja,{size_key},{typ},{land},{seed},{k},{c},{civs},{cs}");
        let combo = Combo {
            k_label: k_label(i64::from(k)),
            k: i64::from(k),
            c_label: c_label(i64::from(c)),
            c: i64::from(c),
        };
        let marker = SESSION_MAP_GENERATOR_CURRENT;
        let rule = FoundingRule::Session;
        let rows = rows_for_seed(size, &typ, land, seed, &[combo], marker, None, rule);
        assert_eq!(rows[0].status, "OK", "emulation status: seed {seed}");
        assert_eq!(
            (rows[0].civs_placed, rows[0].cs_placed),
            (civs as i64, cs as i64),
            "emulation (civilizations, city-states) differs from the session: seed {seed}"
        );
    }
}
