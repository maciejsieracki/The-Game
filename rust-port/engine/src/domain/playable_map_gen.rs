//! R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220: mapa sesji z przeniesionego generatora (`generate_map`).
//!
//! Web (pin `07d2fbd72`): start nowej gry z kreatora (`gra/src/main.ts:44941-44965`, `doStartGame`)
//! robi `rozmiar = rozmiarFromMenuLabel(_menuMapSize)` i `generujSwiatAsync(newSeed, rozmiar,
//! _menuTypSwiata, genOpts)` -> `generujSwiat` (`gra/src/map/generator.ts:837-851`) ->
//! `generateMap(w, h, seed, typ, genOpts)` z `[w, h] = ROZMIAR_DIMS[rozmiar]` (`generator.ts:786`;
//! dane `map-gen-params.json generator.rozmiar_dims`). Ten modul robi to samo dla `PlayableGame::new`:
//! wymiary = `menu_label_to_dims(map_size)`, typ swiata = `typSwiata`, seed = `params.seed`
//! (0 -> normalizacja `DEFAULT_SEED` w `StartGameParams::normalized`; `generate_map` robi to samo).
//!
//! R-CLAUDE-SESJA-MAPA-A-20261222: mapa sesji pochodzi z wiernego portu `generateMap`
//! (`mapgen::generate::generate`, `generator.ts:142-742`) zamiast uproszczonego rdzenia
//! `generate_map_opts`; marker generatora w planie startu ([`SESSION_MAP_GENERATOR_FAITHFUL`]) pozwala
//! sejwom sprzed zmiany odtworzyc dawna mape ([`SESSION_MAP_GENERATOR_LEGACY`]).
//!
//! R-CLAUDE-D4-GENOPTS-GENERATE-20261223: new sessions pass the full web `genOpts` of `doStartGame`
//! ([`session_web_gen_options`], marker [`SESSION_MAP_GENERATOR_WEB_OPTIONS`]).
//!
//! Luki wzgledem webu (NIE zgadywane, opisane w raporcie):
//! - (D2-A) rzeki, wioski i zloza generatora sa w [`PlayableMap::features`]; `startPositions`
//!   generatora nadal nie sa w stanie sesji;
//! - (MAPGEN-C) stolica = `find_best_player_start_hex` (port `startScoring.ts:102`, uzywany przez web
//!   `computeStartPlacements`, `units/setup.ts:522`); [`pick_start`] zostaje tylko jako awaryjny fallback
//!   (web: `bestStart ?? candidates[0]`), gdy algorytm nie znajdzie pola; jednostka = sasiad stolicy
//!   (web startuje bez jednostek, A-START-01 - sesja natywna potrzebuje jednej);
//! - (MAPGEN-C) seed 0 = web `params.seed > 0 ? seed : Math.floor(Math.random() * 1e9)` (`main.ts:44944`):
//!   losowanie z jawnego zrodla ([`random_session_seed`]), wynik zapisany w parametrach sesji.

use std::collections::HashSet;
use std::sync::{Arc, Mutex, OnceLock};

use crate::data::civilizations::{
    parse_city_names_pools, parse_civs, CityNamesPoolsFile, CivsFile,
};
use crate::domain::hex::HexCoord;
use crate::domain::map_generator::{generate_map_opts, GenOpts, GeneratedMap, Terrain, WorldType};
use crate::domain::map_snapshot::RiverPoint;
use crate::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan_player_first, placed_civ_type_count, BuildClusterSpawnInput,
};
use crate::domain::mapgen::cluster_mass::find_best_player_start_hex;
use crate::domain::mapgen::generate::{
    generate, generate_keeping_deleted_deposits, hex_record_to_generated_map, GeneratedWorld,
};
use crate::domain::mapgen::params::{
    default_land_fraction_percent_for_typ, default_world_density, menu_label_to_dims, DensityTier,
    Difficulty as GenDifficulty, WorldGenOptions, WorldGenerationPreset,
};
use crate::domain::mapgen::prims::hex_key as mapgen_hex_key;
use crate::domain::mapgen::prims::HEX_DIRECTIONS;
use crate::domain::mapgen::rivers_d::RiverPathKind;
use crate::domain::mapgen::terrain_class::Nakladka;
use crate::domain::playable::{
    PlayableError, PlayableHexFeatures, PlayableMap, PlayableMapFeatures, PlayableTerrain,
    PlayableTile, StartGameParams,
};
use crate::domain::start_city_names::StartCityNamePicker;
use crate::domain::start_found::difficulty_of_label;
use crate::domain::start_position::{
    build_cluster_start_plan, land_hexes_from_terrain, BuildClusterStartInput, ClusterSpawnPlan,
    ClusterStartPlan,
};
use crate::domain::types::Difficulty;
use crate::domain::{PlayerId, PositionDto};

/// Wynik generacji mapy sesji: mapa + pozycje startowe (stolica gracza i pierwsza jednostka).
///
/// R-CLAUDE-SESJA-AI-A-20261220: dla sesji z generatora (`web_start == true`) `capital` to
/// `plan.playerStartHex` (heks, na ktorym gracz ZALOZY pierwsze miasto - web startuje bez miasta i bez
/// jednostek, `units/setup.ts:476-480`, `cluster-spawn.ts:212`), a `unit` jest nieuzywane (rowne
/// `capital`). Dla fixture testowego (`web_start == false`) `capital`/`unit` to dawna stolica i jednostka.
#[derive(Debug, Clone)]
pub struct SessionMapPlan {
    pub map: PlayableMap,
    pub capital: PositionDto,
    pub unit: PositionDto,
    /// `true` = start jak web (bez stolicy i jednostek); `false` = fixture testowy.
    pub web_start: bool,
    /// Plan klastra (`buildClusterStartPlan`) w przestrzeni id portu (czlowiek = 1, AI od 2). `None`,
    /// gdy generator klastrow nie dal planu (wtedy start gracza z `find_best_player_start_hex`, bez AI).
    pub cluster_start: Option<ClusterStartPlan>,
}

/// Parametry kreatora czytane przez plan klastra (web `applyClusterStartPlan`, `main.ts:45176`).
#[derive(Debug, Clone, Copy)]
pub struct SessionClusterSpec<'a> {
    /// Web `playerCivId` (`_menuCivId`) = `playerTyp` planu.
    pub player_civ_id: &'a str,
    /// Web `_menuEpochId || 'kamien'`.
    pub epoch_id: &'a str,
    /// Web `aktywneTypy` (`_menuCivTypesCount`).
    pub civ_types_count: u16,
    /// Web `rywaleNaKlaster` (`_menuCityStates`).
    pub city_states_count: u16,
    /// Web `preferredCivIds` (`_menuSelectedAiCivIds`); puste = brak preferencji.
    pub selected_ai_civ_ids: &'a [String],
    /// Web `genOpts` of the map generator ([`session_web_gen_options`]).
    pub gen_opts: &'a WorldGenOptions,
}

fn civs_data() -> &'static CivsFile {
    static DATA: OnceLock<CivsFile> = OnceLock::new();
    DATA.get_or_init(|| parse_civs().expect("civs.json must parse"))
}

fn city_name_pools() -> &'static CityNamesPoolsFile {
    static DATA: OnceLock<CityNamesPoolsFile> = OnceLock::new();
    DATA.get_or_init(|| parse_city_names_pools().expect("city-names-pools.json must parse"))
}

/// Pule nazw miast sesji (web `data.cityNamesPools`) - wspolne dla planu klastra i spawnu po zalozeniu miasta.
pub fn session_city_name_pools() -> &'static CityNamesPoolsFile {
    city_name_pools()
}

/// Generator options of the saves with marker 0 and 1 ([`SESSION_MAP_GENERATOR_LEGACY`],
/// [`SESSION_MAP_GENERATOR_FAITHFUL`]); frozen, because those sessions must regenerate the same map.
/// New sessions use [`session_web_gen_options`].
///
/// Opcje generatora z parametrow kreatora (web `doStartGame`: `worldDensity` + `landFraction`,
/// `main.ts:44839`, `generator.ts:345-346,494`). Poziomy gestosci: `desert`/`forest` osobno, relief =
/// `relief ?? rivers ?? medium`. Udzial ladu = `land_fraction_percent`; gdy rowny domyslnemu dla typu swiata
/// (kreator ustawia go tak, gdy gracz nie ruszyl suwaka; patrz `explicit` nizej) generator dostaje `None`, wiec mapa jest
/// identyczna z bazowa (brak zaokraglen typu 0.21 -> 20%).
pub fn session_gen_opts(params: &StartGameParams) -> GenOpts {
    let preset = session_world_density(params);
    let world_density = (preset != default_world_density()).then_some(preset);
    let typ = world_type_of(&params.world_type_id);
    let percent = u32::from(params.land_fraction_percent);
    let default_percent = u32::try_from(default_land_fraction_percent_for_typ(typ)).ok();
    // 30 to wartosc domyslna DTO (`StartGameParams::default`), a nie wybor gracza: bez flagi
    // `advanced.landFractionCustom` traktujemy ja jako "nie ustawiono" i bierzemy domyslny udzial typu swiata
    // (kreator webu robi to samo: suwak sledzi typ swiata, dopoki gracz go nie ruszy,
    // `newGameFlow.ts:514-522`).
    let explicit = land_fraction_is_explicit(params);
    GenOpts {
        world_density,
        land_fraction_percent: (explicit && Some(percent) != default_percent).then_some(percent),
    }
}

/// Domyslny `landFractionPercent` DTO sesji (`StartGameParams::default`).
const DEFAULT_DTO_LAND_PERCENT: u8 = 30;

fn land_fraction_is_explicit(params: &StartGameParams) -> bool {
    params.advanced.land_fraction_custom || params.land_fraction_percent != DEFAULT_DTO_LAND_PERCENT
}

/// Web `worldDensity` of the wizard DTO.
fn session_world_density(params: &StartGameParams) -> WorldGenerationPreset {
    let density = &params.world_density;
    let tier = |key: &str| DensityTier::from_key(key);
    let medium = DensityTier::Medium;
    let rivers = tier(&density.rivers).unwrap_or(medium);
    WorldGenerationPreset {
        resources: tier(&density.resources).unwrap_or(medium),
        rivers,
        desert: tier(&density.desert).unwrap_or(medium),
        forest: tier(&density.forest).unwrap_or(medium),
        // Web: `relief ?? rivers ?? medium`.
        relief: tier(&density.relief).unwrap_or(rivers),
    }
}

/// Web `genOpts` of `doStartGame` (`main.ts:44956-44964`) for the session parameters: all seven
/// fields are always set, also for untouched wizard settings (the mere presence of `worldDensity`
/// changes the deposit baseline, `newGameMapDefaults.ts:512`).
///
/// `landFraction`: the web wizard always sends the slider value, and an untouched slider follows the
/// world type (`newGameFlow.ts` `syncAdvLandFromWorldType`). The session DTO defaults to 30 for every
/// world type, so 30 without `advanced.landFractionCustom` means "untouched" and resolves to
/// `defaultLandFractionPercentForTyp` (Earth 20, not the 0.21 of the generator's own fallback).
///
/// `cityStatesCount` is the session value; the web 0 for "city-states off" is not handled here.
pub fn session_web_gen_options(params: &StartGameParams) -> WorldGenOptions {
    let land_percent = if land_fraction_is_explicit(params) {
        i64::from(params.land_fraction_percent)
    } else {
        default_land_fraction_percent_for_typ(world_type_of(&params.world_type_id))
    };
    WorldGenOptions {
        world_density: Some(session_world_density(params)),
        map_size_menu_label: Some(params.map_size.clone()),
        land_fraction: Some(land_percent as f64 / 100.0),
        difficulty: Some(match difficulty_of_label(&params.difficulty) {
            Difficulty::Easy => GenDifficulty::Easy,
            Difficulty::Normal => GenDifficulty::Normal,
            Difficulty::Hard => GenDifficulty::Hard,
        }),
        civ_types_count: Some(i64::from(params.civ_types_count)),
        city_states_count: Some(i64::from(params.city_states_count)),
        village_rewards_enabled: Some(params.village_rewards_enabled),
    }
}

/// Session map generator marker stored in the save (`PlayableStartPlan::map_generator`).
/// `0` = legacy simplified core (`generate_map_opts`), kept only so saves made before
/// R-CLAUDE-SESJA-MAPA-A-20261222 regenerate the very map they were started on.
pub const SESSION_MAP_GENERATOR_LEGACY: u8 = 0;
/// `1` = faithful web generator (`mapgen::generate::generate`, port of `generator.ts:142-742`) with the
/// partial options of [`session_gen_opts`] and without the web deletion of deposit names
/// ([`generate_keeping_deleted_deposits`]); kept so saves made before
/// R-CLAUDE-D4-GENOPTS-GENERATE-20261223 regenerate their map.
pub const SESSION_MAP_GENERATOR_FAITHFUL: u8 = 1;
/// `2` = faithful web generator with the full web `genOpts` ([`session_web_gen_options`]).
pub const SESSION_MAP_GENERATOR_WEB_OPTIONS: u8 = 2;
/// Marker written to new sessions.
pub const SESSION_MAP_GENERATOR_CURRENT: u8 = SESSION_MAP_GENERATOR_WEB_OPTIONS;

/// Options of a marker 1 session: only the fields of [`GenOpts`] and `mapSizeMenuLabel` (frozen).
fn marker_1_gen_options(params: &StartGameParams) -> WorldGenOptions {
    let gen_opts = session_gen_opts(params);
    WorldGenOptions {
        world_density: gen_opts.world_density,
        map_size_menu_label: Some(params.map_size.clone()),
        land_fraction: gen_opts
            .land_fraction_percent
            .map(|percent| f64::from(percent) / 100.0),
        ..WorldGenOptions::default()
    }
}

/// Session `GeneratedMap` for the wizard parameters, from the generator that `map_generator` names
/// (`SESSION_MAP_GENERATOR_*`). Deterministic: a saved session regenerates with its own marker the map
/// it was started on. The first-city command needs it because the map of a save made before
/// R-CLAUDE-D4-TERENY-8-20261223 lacks mountains, polar and grassland (`canFoundCity`,
/// `landHexesFromMap`).
pub fn session_generated_map(
    params: &StartGameParams,
    map_generator: u8,
) -> Result<GeneratedMap, PlayableError> {
    let options = match map_generator {
        SESSION_MAP_GENERATOR_LEGACY => {
            let (width, height) = session_map_dimensions(&params.map_size);
            return generate_map_opts(
                u32::from(width),
                u32::from(height),
                params.seed,
                world_type_of(&params.world_type_id),
                &session_gen_opts(params),
            )
            .map_err(|e| PlayableError::InvalidStartParams(format!("generate_map: {e:?}")));
        }
        SESSION_MAP_GENERATOR_FAITHFUL => marker_1_gen_options(params),
        _ => session_web_gen_options(params),
    };
    faithful_map_with_features(
        &params.map_size,
        &params.world_type_id,
        params.seed,
        &options,
        map_generator,
    )
    .map(|(map, _)| map)
}

/// Faithful generator run for a new session (web `generujSwiat(seed, rozmiar, typ, genOpts)`), before
/// the projection to the session map.
pub fn session_generated_world(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
    options: &WorldGenOptions,
) -> Result<GeneratedWorld, PlayableError> {
    faithful_world(
        map_size,
        world_type_id,
        seed,
        options,
        SESSION_MAP_GENERATOR_CURRENT,
    )
}

/// [`session_generated_world`] for a given marker: marker 1 keeps the generator of its time.
fn faithful_world(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
    options: &WorldGenOptions,
    map_generator: u8,
) -> Result<GeneratedWorld, PlayableError> {
    let (width, height) = session_map_dimensions(map_size);
    if width == 0 || height == 0 {
        return Err(PlayableError::InvalidStartParams(format!(
            "generate: empty map {width}x{height}"
        )));
    }
    let run = if map_generator == SESSION_MAP_GENERATOR_FAITHFUL {
        generate_keeping_deleted_deposits
    } else {
        generate
    };
    Ok(run(
        u32::from(width),
        u32::from(height),
        seed,
        world_type_of(world_type_id),
        Some(options),
    ))
}

/// [`faithful_world`] as `GeneratedMap` plus the generator rivers, villages and deposits that
/// the session state keeps in [`PlayableMap::features`] (R-CLAUDE-MAPGEN-D2-A-20261222); memoised.
fn faithful_map_with_features(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
    options: &WorldGenOptions,
    map_generator: u8,
) -> Result<(GeneratedMap, PlayableMapFeatures), PlayableError> {
    let key = format!("{map_generator}|{map_size}|{world_type_id}|{seed}|{options:?}");
    let slot = {
        let cache = FAITHFUL_MAP_CACHE.get_or_init(|| Mutex::new(Vec::new()));
        let mut entries = cache
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        match entries.iter().find(|(k, _)| *k == key) {
            Some((_, slot)) => Arc::clone(slot),
            None => {
                if entries.len() >= FAITHFUL_MAP_CACHE_CAPACITY {
                    entries.remove(0);
                }
                let slot = Arc::new(OnceLock::new());
                entries.push((key, Arc::clone(&slot)));
                slot
            }
        }
    };
    // Generation runs outside the list lock: different keys generate in parallel, while callers
    // of the same key wait on one shared run.
    slot.get_or_init(|| {
        let world = faithful_world(map_size, world_type_id, seed, options, map_generator)?;
        let map = hex_record_to_generated_map(
            &world.hexes,
            world.width,
            world.height,
            world.seed,
            world.typ,
        );
        Ok((map, map_features_of_world(&world)))
    })
    .clone()
}

/// Web `RiverPathKind` key (`'main' | 'medium' | 'short' | 'tributary'`).
const fn river_path_kind_key(kind: RiverPathKind) -> &'static str {
    match kind {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

fn session_position(q: i64, r: i64) -> Option<PositionDto> {
    Some(PositionDto::new(
        u16::try_from(q).ok()?,
        u16::try_from(r).ok()?,
    ))
}

/// Generator output -> [`PlayableMapFeatures`]: `riverPaths`/`riverPathKinds` as produced
/// (`generator.ts:731-740`), and per hex `rzeka`, `wioska` (`generator.ts:681-684`, `ludnosc: 1`),
/// `zloze`/`zlozeMinEra` and the deposit overlay of `nakladka` (clay, horses). Hexes are listed in row-major
/// order (`r`, then `q`).
pub fn map_features_of_world(world: &GeneratedWorld) -> PlayableMapFeatures {
    let river_paths = world
        .river_paths
        .iter()
        .map(|path| {
            path.iter()
                .map(|c| RiverPoint {
                    q: i32::try_from(c.q).unwrap_or(i32::MAX),
                    r: i32::try_from(c.r).unwrap_or(i32::MAX),
                })
                .collect()
        })
        .collect();
    let river_path_kinds = Some(
        world
            .river_path_kinds
            .iter()
            .map(|&k| river_path_kind_key(k).to_owned())
            .collect(),
    );
    let villages: HashSet<(i64, i64)> = world.villages.iter().map(|v| (v.q, v.r)).collect();
    let mut hexes = Vec::new();
    for r in 0..i64::from(world.height) {
        for q in 0..i64::from(world.width) {
            let key = mapgen_hex_key(q, r);
            let hex = world.hexes.get(&key);
            let (river, river_edges) = hex.map_or((false, Vec::new()), |h| {
                (h.river_present, h.river_edges.clone())
            });
            let overlay_deposit = hex
                .map(|h| h.overlay)
                .filter(|&o| !matches!(o, Nakladka::Brak | Nakladka::Las))
                .map(|o| o.key().to_owned());
            let village = villages.contains(&(q, r));
            let deposit = world.deposits.get(&key);
            let zloze = deposit.and_then(|d| d.zloze.clone());
            let zloze_min_era = deposit.and_then(|d| d.zloze_min_era).map(|era| era as i32);
            if !river
                && river_edges.is_empty()
                && !village
                && zloze.is_none()
                && zloze_min_era.is_none()
                && overlay_deposit.is_none()
            {
                continue;
            }
            let Some(position) = session_position(q, r) else {
                continue;
            };
            hexes.push(PlayableHexFeatures {
                position,
                river,
                river_edges,
                village,
                village_population: u32::from(village),
                deposit: zloze,
                deposit_min_era: zloze_min_era,
                overlay_deposit,
            });
        }
    }
    PlayableMapFeatures {
        river_paths,
        river_path_kinds,
        hexes,
    }
}

/// Bounded memo of faithful-generator results keyed by (map size, world type, seed, genOpts).
/// `generate` is deterministic for these inputs, so a hit returns exactly the map a fresh run
/// would produce; it only avoids re-running the full pipeline (seconds per Standard map) when a
/// session is created and its first city is founded, or when tests build many sessions.
const FAITHFUL_MAP_CACHE_CAPACITY: usize = 8;
type FaithfulMapSlot = Arc<OnceLock<Result<(GeneratedMap, PlayableMapFeatures), PlayableError>>>;
static FAITHFUL_MAP_CACHE: OnceLock<Mutex<Vec<(String, FaithfulMapSlot)>>> = OnceLock::new();

/// Przesuniecie przestrzeni id web -> port (`rust = web + 1`, `turn_war_inputs.rs:150-157`): czlowiek ma
/// w porcie id 1, a plan klastra numeruje AI od 1 (kolizja z graczem bez przesuniecia).
pub const OWNER_ID_SHIFT: u64 = 1;

fn shifted(id: PlayerId) -> PlayerId {
    PlayerId::new(id.get() + OWNER_ID_SHIFT)
}

/// Plan klastra `buildClusterSpawnPlan` z id AI przesunietymi o [`OWNER_ID_SHIFT`] (sloty, grupy obcych
/// typow, stolice klastrow i zarezerwowane id miast-panstw tego samego typu).
fn shift_spawn_plan_owner_ids(plan: &mut ClusterSpawnPlan) {
    for slot in &mut plan.slots {
        slot.owner_id = shifted(slot.owner_id);
    }
    for group in &mut plan.foreign_type_clusters {
        for owner in &mut group.owner_ids {
            *owner = shifted(*owner);
        }
    }
    for owner in &mut plan.cluster_capital_owner_ids {
        *owner = shifted(*owner);
    }
    for owner in &mut plan.pending_same_type_rival_owner_ids {
        *owner = shifted(*owner);
    }
}

/// Web `buildClusterStartPlan` (`cluster-start.ts:128`) dla mapy sesji: plan rozmieszczenia klastrow
/// (`buildClusterSpawnPlan` -> `computeClusters`, in the player-first variant of the approved deviation), przesuniecie id AI +1 i akceptacja slotow z kolizja
/// dystansu miast, nazwy miast z globalnym zbiorem uzytych. `None` przy bledzie generatora klastrow
/// albo gdy stolica gracza z planu nie lezy na przejezdnym heksie mapy sesji.
pub fn build_session_cluster_start_plan(
    generated: &GeneratedMap,
    map: &PlayableMap,
    seed: u32,
    spec: &SessionClusterSpec<'_>,
) -> Option<ClusterStartPlan> {
    let preferred = (!spec.selected_ai_civ_ids.is_empty()).then_some(spec.selected_ai_civ_ids);
    let pools = city_name_pools();
    let spawn_plan = build_cluster_spawn_plan_player_first(&BuildClusterSpawnInput {
        map: generated,
        civs: civs_data(),
        seed,
        player_typ: spec.player_civ_id,
        rywale_na_klaster: i64::from(spec.city_states_count),
        aktywne_typy: Some(i64::from(spec.civ_types_count)),
        start_epoch_id: Some(spec.epoch_id),
        city_names_pools: Some(pools),
        preferred_civ_ids: preferred,
    })
    .ok()?;
    // Brak klastra gracza = zastepcze (0,0) bez slotow: to nie jest plan startu (web: `capitalOf(...) ??
    // fallbackHex`, `cluster-spawn.ts:248`). Player first: only a map without any land gets here.
    let player_cluster_missing = spawn_plan
        .placement
        .klastry
        .get(spawn_plan.placement.player_typ_index)
        .is_none_or(|k| k.miasta.is_empty());
    let start = spawn_plan.player_start_hex;
    if player_cluster_missing || !tile_at(map, start.q, start.r).is_some_and(|t| t.passable) {
        return None;
    }
    let mut start_spawn = spawn_plan.to_start_plan();
    shift_spawn_plan_owner_ids(&mut start_spawn);
    let land = land_hexes_from_terrain(
        generated
            .tiles
            .iter()
            .map(|tile| (HexCoord::new(tile.coord.q, tile.coord.r), tile.terrain)),
    );
    let mut picker = StartCityNamePicker::new(pools, &start_spawn.player_start_city_name);
    build_cluster_start_plan(
        &BuildClusterStartInput {
            seed,
            player_civ_id: spec.player_civ_id,
            second_human_civ_id: None,
            human_distance_mode: None,
            second_human_owner_id: None,
        },
        &start_spawn,
        &land,
        Some(&mut picker),
    )
    .ok()
}

/// Civilisations other than the player that a session asks the cluster placement for: `civTypesCount`
/// capped by the roster of the start epoch, without the player.
pub fn session_foreign_civ_count(epoch_id: &str, civ_types_count: u16) -> usize {
    let types = placed_civ_type_count(civs_data(), epoch_id, i64::from(civ_types_count));
    usize::try_from(types.saturating_sub(1)).unwrap_or(0)
}

/// Web `menuLabelToDims(label)` (`generator.ts:823`): wymiary `(szerokosc, wysokosc)` siatki hex.
pub fn session_map_dimensions(map_size: &str) -> (u16, u16) {
    let (w, h) = menu_label_to_dims(map_size);
    (
        u16::try_from(w).unwrap_or(u16::MAX),
        u16::try_from(h).unwrap_or(u16::MAX),
    )
}

/// `typSwiata` (klucz DTO) -> `WorldType`. Nieznany klucz = domyslny typ weba (`kontynenty`, parametr
/// domyslny `generujSwiat(..., typ = 'kontynenty')`).
pub fn world_type_of(world_type_id: &str) -> WorldType {
    match world_type_id.trim().to_lowercase().as_str() {
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        _ => WorldType::Continents,
    }
}

/// Generator terrain -> session terrain, one to one (the forest overlay is copied separately).
pub const fn playable_terrain_of(terrain: Terrain) -> PlayableTerrain {
    match terrain {
        Terrain::Sea => PlayableTerrain::Water,
        Terrain::ShallowSea => PlayableTerrain::ShallowWater,
        Terrain::Grassland => PlayableTerrain::Grassland,
        Terrain::Plains => PlayableTerrain::Plains,
        Terrain::Desert => PlayableTerrain::Desert,
        Terrain::Hills => PlayableTerrain::Hills,
        Terrain::Mountains => PlayableTerrain::Mountains,
        Terrain::Polar => PlayableTerrain::Polar,
    }
}

/// Mapa generatora -> mapa sesji (ta sama kolejnosc wierszowa `r`, potem `q`; `position = (q, r)`).
pub fn playable_map_from_generated(generated: &GeneratedMap) -> Result<PlayableMap, PlayableError> {
    let width = u16::try_from(generated.width).map_err(|_| too_big(generated))?;
    let height = u16::try_from(generated.height).map_err(|_| too_big(generated))?;
    let tiles = generated
        .tiles
        .iter()
        .map(|tile| {
            let terrain = playable_terrain_of(tile.terrain);
            let x = u16::try_from(tile.coord.q).map_err(|_| too_big(generated))?;
            let y = u16::try_from(tile.coord.r).map_err(|_| too_big(generated))?;
            Ok(PlayableTile {
                position: PositionDto::new(x, y),
                terrain,
                forest: tile.forest,
                passable: terrain.is_passable(),
            })
        })
        .collect::<Result<Vec<_>, PlayableError>>()?;
    Ok(PlayableMap {
        width,
        height,
        tiles,
        improvements: Vec::new(),
        features: PlayableMapFeatures::default(),
    })
}

fn too_big(generated: &GeneratedMap) -> PlayableError {
    PlayableError::InvalidStartParams(format!(
        "mapa {}x{} przekracza zakres wspolrzednych sesji",
        generated.width, generated.height
    ))
}

/// Generuje mape sesji jak web: wymiary z rozmiaru menu, typ swiata, seed. Bez planu klastra: stolica =
/// `findBestPlayerStartHex`, jednostka = sasiad (dawna sciezka, zachowana dla testow generatora). Opcje
/// generatora = nietkniete ustawienia kreatora.
pub fn generate_session_map(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
) -> Result<SessionMapPlan, PlayableError> {
    let options = session_web_gen_options(&StartGameParams {
        map_size: map_size.to_owned(),
        world_type_id: world_type_id.to_owned(),
        seed,
        ..StartGameParams::default()
    });
    generate_session_map_inner(map_size, world_type_id, seed, &options, None)
}

/// Jak [`generate_session_map`], ale z planem klastra (web `doStartGame` -> `applyClusterStartPlan`,
/// `main.ts:45176`): start gracza = `plan.playerStartHex`, rejestr AI i relacje startowe w
/// [`SessionMapPlan::cluster_start`]. Sesja startuje BEZ miasta i BEZ jednostek (`web_start == true`).
pub fn generate_session_map_with_clusters(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
    spec: &SessionClusterSpec<'_>,
) -> Result<SessionMapPlan, PlayableError> {
    generate_session_map_inner(map_size, world_type_id, seed, spec.gen_opts, Some(spec))
}

fn generate_session_map_inner(
    map_size: &str,
    world_type_id: &str,
    seed: u32,
    gen_opts: &WorldGenOptions,
    spec: Option<&SessionClusterSpec<'_>>,
) -> Result<SessionMapPlan, PlayableError> {
    let (generated, features) = faithful_map_with_features(
        map_size,
        world_type_id,
        seed,
        gen_opts,
        SESSION_MAP_GENERATOR_CURRENT,
    )?;
    let mut map = playable_map_from_generated(&generated)?;
    map.features = features;
    let Some(spec) = spec else {
        let (capital, unit) = match best_start_with_neighbor(&generated, &map) {
            Some(start) => start,
            None => pick_start(&map)?,
        };
        return Ok(SessionMapPlan {
            map,
            capital,
            unit,
            web_start: false,
            cluster_start: None,
        });
    };
    let cluster_start = build_session_cluster_start_plan(&generated, &map, seed, spec);
    let (capital, unit) = match &cluster_start {
        Some(plan) => {
            let hex = plan.player_start_hex;
            let here = PositionDto::new(
                u16::try_from(hex.q).unwrap_or_default(),
                u16::try_from(hex.r).unwrap_or_default(),
            );
            (here, here)
        }
        None => {
            // Zastepczo (generator klastrow bez planu): dawny wybor pola startu, ale BEZ AI i bez
            // jednostki - tak samo jak web, gracz zaklada miasto sam.
            let (capital, _) = match best_start_with_neighbor(&generated, &map) {
                Some(start) => start,
                None => pick_start(&map)?,
            };
            (capital, capital)
        }
    };
    Ok(SessionMapPlan {
        map,
        capital,
        unit,
        web_start: true,
        cluster_start,
    })
}

/// Web `Math.floor(Math.random() * 1e9)` (`main.ts:44944`): seed `1..=999_999_999` z jawnego `entropy`
/// (splitmix64). Deterministyczne dla danego `entropy` - zrodlo entropii podaje wolajacy
/// ([`fresh_entropy`]), dzieki czemu test moze podac stala. 0 z losowania webu -> w Rust 1 (0 oznacza
/// "losuj" w DTO).
pub fn random_session_seed(entropy: u64) -> u32 {
    let mut z = entropy.wrapping_add(0x9E37_79B9_7F4A_7C15);
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^= z >> 31;
    u32::try_from(z % 1_000_000_000).unwrap_or(1).max(1)
}

/// Zrodlo entropii dla seeda 0 (czas systemowy w nanosekundach; odpowiednik `Math.random()` weba).
pub fn fresh_entropy() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| u64::try_from(d.as_nanos()).unwrap_or(u64::MAX))
        .unwrap_or(0)
}

/// Stolica = `findBestPlayerStartHex`; musi byc przejezdna po rzutowaniu i miec przejezdnego sasiada
/// (jednostka). Inaczej `None` -> fallback [`pick_start`].
fn best_start_with_neighbor(
    generated: &GeneratedMap,
    map: &PlayableMap,
) -> Option<(PositionDto, PositionDto)> {
    let best = find_best_player_start_hex(generated)?;
    let here = (best.q, best.r);
    if !tile_at(map, here.0, here.1).is_some_and(|t| t.passable) {
        return None;
    }
    let neighbor = HEX_DIRECTIONS.iter().find_map(|(dq, dr)| {
        let (nq, nr) = (here.0 + dq, here.1 + dr);
        tile_at(map, nq, nr)
            .filter(|n| n.passable)
            .map(|_| (nq, nr))
    })?;
    let to_dto = |(q, r): (i32, i32)| {
        Some(PositionDto::new(
            u16::try_from(q).ok()?,
            u16::try_from(r).ok()?,
        ))
    };
    Some((to_dto(here)?, to_dto(neighbor)?))
}

/// Pierwszy przejezdny sasiad heksu wg `HEX_DIRECTIONS` (kolejnosc jak przy dawnym wyborze jednostki
/// startowej). `None`, gdy heks nie ma przejezdnego sasiada.
pub fn first_passable_neighbor(map: &PlayableMap, position: PositionDto) -> Option<PositionDto> {
    let (q, r) = (i32::from(position.x()), i32::from(position.y()));
    HEX_DIRECTIONS.iter().find_map(|(dq, dr)| {
        let (nq, nr) = (q + dq, r + dr);
        tile_at(map, nq, nr).filter(|n| n.passable)?;
        Some(PositionDto::new(
            u16::try_from(nq).ok()?,
            u16::try_from(nr).ok()?,
        ))
    })
}

/// (odleglosc od srodka, pole stolicy, pole jednostki) w `(q, r)`.
type StartCandidate = (i32, (i32, i32), (i32, i32));

fn axial_distance(a: (i32, i32), b: (i32, i32)) -> i32 {
    let dq = a.0 - b.0;
    let dr = a.1 - b.1;
    (dq.abs() + (dq + dr).abs() + dr.abs()) / 2
}

fn tile_at(map: &PlayableMap, q: i32, r: i32) -> Option<&PlayableTile> {
    if q < 0 || r < 0 || q >= i32::from(map.width) || r >= i32::from(map.height) {
        return None;
    }
    let index = usize::try_from(r).ok()? * usize::from(map.width) + usize::try_from(q).ok()?;
    map.tiles.get(index)
}

/// FALLBACK pozycji startowej (gdy `find_best_player_start_hex` nie da przejezdnego pola z sasiadem): stolica = przejezdny heks ladowy NAJBLIZSZY srodka mapy
/// (remis: pierwszy w kolejnosci wierszowej), ktory ma przejezdnego sasiada; jednostka = pierwszy taki
/// sasiad wg `HEX_DIRECTIONS`. Deterministyczne, zalezne tylko od mapy.
fn pick_start(map: &PlayableMap) -> Result<(PositionDto, PositionDto), PlayableError> {
    let center = (i32::from(map.width) / 2, i32::from(map.height) / 2);
    let mut best: Option<StartCandidate> = None;
    for tile in &map.tiles {
        if !tile.passable {
            continue;
        }
        let here = (i32::from(tile.position.x()), i32::from(tile.position.y()));
        let distance = axial_distance(here, center);
        if best.is_some_and(|(d, _, _)| d <= distance) {
            continue;
        }
        let neighbor = HEX_DIRECTIONS.iter().find_map(|(dq, dr)| {
            let (nq, nr) = (here.0 + dq, here.1 + dr);
            tile_at(map, nq, nr)
                .filter(|n| n.passable)
                .map(|_| (nq, nr))
        });
        if let Some(neighbor) = neighbor {
            best = Some((distance, here, neighbor));
        }
    }
    let (_, capital, unit) = best.ok_or_else(|| {
        PlayableError::InvalidStartParams("wygenerowana mapa nie ma pola startowego".to_owned())
    })?;
    let to_dto = |(q, r): (i32, i32)| {
        PositionDto::new(
            u16::try_from(q).unwrap_or_default(),
            u16::try_from(r).unwrap_or_default(),
        )
    };
    Ok((to_dto(capital), to_dto(unit)))
}

// ---------------------------------------------------------------------------
// Fixture testowy (dawna mapa sesji sprzed podlaczenia generatora)
// ---------------------------------------------------------------------------

/// Wymiary fixture (dawna `map_dimensions`): Standardowy 8x5, Maly 6x4, Duzy 10x6, itd.
fn fixture_dimensions(map_size: &str) -> (u16, u16) {
    let normalized = map_size.to_lowercase();
    if normalized.contains("malenki")
        || normalized.contains("maleńki")
        || normalized.contains("tiny")
    {
        (5, 4)
    } else if normalized.contains("mały")
        || normalized.contains("maly")
        || normalized.contains("small")
    {
        (6, 4)
    } else if normalized.contains("duż")
        || normalized.contains("duz")
        || normalized.contains("large")
    {
        (10, 6)
    } else if normalized.contains("super") {
        (16, 10)
    } else if normalized.contains("ogrom") || normalized.contains("huge") {
        (12, 8)
    } else {
        (8, 5)
    }
}

/// Fixture testowy: STARA, reczna mapa sesji (LCG po seedzie, stala dolina rownin na `y == 1`, woda w
/// `(0,0)` i `(0,1)`), stolica `(1, 1)`, jednostka `(2, 1)`; wymiary jak dawna `map_dimensions`
/// (Standardowy 8x5). To NIE jest sciezka produkcyjna: sesje z kreatora buduje [`generate_session_map`].
/// Fixture istnieje po to, by testy ruchu / mgly / zapisu / barbarzyncow, ktore sprawdzaja logike na
/// malej, znanej siatce, dalej testowaly to samo zachowanie na jawnie zadanym stanie (a nie na losowym
/// fragmencie mapy generatora). Uzycie: `PlayableGame::new_with_fixture_map(params)` albo
/// `CivEngineAdapter::with_fixture_map()`.
pub fn fixture_session_map(map_size: &str, seed: u32) -> SessionMapPlan {
    const MOVE_TARGET_X: u16 = 3;
    let (width, height) = fixture_dimensions(map_size);
    let mut state = if seed == 0 { 42 } else { seed };
    let mut tiles = Vec::with_capacity(usize::from(width) * usize::from(height));
    for y in 0..height {
        for x in 0..width {
            state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let (terrain, forest) = if (x == 0 && y == 0) || (x == 0 && y == 1) {
                (PlayableTerrain::Water, false)
            } else if y == 1 && x <= MOVE_TARGET_X + 1 {
                (PlayableTerrain::Plains, false)
            } else {
                match state % 10 {
                    0 => (PlayableTerrain::Water, false),
                    1..=2 => (PlayableTerrain::Hills, false),
                    3..=4 => (PlayableTerrain::Plains, true),
                    _ => (PlayableTerrain::Plains, false),
                }
            };
            tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain,
                forest,
                passable: terrain.is_passable(),
            });
        }
    }
    SessionMapPlan {
        map: PlayableMap {
            width,
            height,
            tiles,
            improvements: Vec::new(),
            features: PlayableMapFeatures::default(),
        },
        capital: PositionDto::new(1, 1),
        unit: PositionDto::new(2, 1),
        web_start: false,
        cluster_start: None,
    }
}
