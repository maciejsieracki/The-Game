//! R-CLAUDE-TURA-AI-A-20261221: tura AI w `advance_turn` (faza `TurnPhase::Ai`) - adapter stanu sesji na
//! wejscie planisty [`crate::domain::ai_turn`] oraz wykonawca podstawowych komend (budowa, ruch,
//! zalozenie miasta, koniec tury).
//!
//! Zrodlo zachowania: web pin `07d2fbd72`, `gra/src/main.ts` `runWorldEndTurn` (faza AI `:40305-43050`):
//! lista wlascicieli AI `aiOwnerList` (`:40378`: najpierw wlasciciele jednostek, potem miast, w kolejnosci
//! wystapienia), po niej petla `ownerLoop` (`:40779`) i wykonanie komend (`:42428+`): `endTurn` (nic),
//! `move` (`:42434`), `foundCityAt` (`:42551`), `attack` (`:42600`), `build` (`:42687`).
//!
//! ## Co robi ta czesc (A)
//! - lista wlascicieli AI w kolejnosci weba, bez miast-kopii typu (`typ_city_copy_owners`: web ma dla nich
//!   osobna sciezke `decideDefensiveCopyTurn`, czesc B/C);
//! - decyzje: [`crate::domain::ai_turn_core::decide_ai_turn_core`] (port `decideAITurnCore`: budowa, zakladanie
//!   miast, zbiorka armii, zwiadowcy, patrol; parytet z webem na wektorach `p6_tura_ai_a`);
//! - wykonawca: `Build` (budynek -> kolejka Pracy miasta jak web `enqueue`; jednostka -> NIE do kolejki Pracy, web
//!   kupuje ja ze skarbca - to czesc B), `Move` (jak `executeAiCityMove`: trasa, przyciecie do budzetu ruchu i do
//!   limitu stosu, ruch = 0 po marszu), `FoundCityAt` (afordancja jak `evaluateFoundCityAffordance`: Praca +
//!   miasto-zrodlo o ludnosci >= 3), `EndTurn` (nic).
//!
//! ## Jawne odstepstwa od weba (NIE parytet; do czesci B/C)
//! 1. Odstepstwa planisty (wojna, `canAfford`, `territoryNodes`, profil cywilizacji, wioski, epoka): naglowek
//!    `ai_turn_core.rs`. Stary uproszczony planista v0.1 (`ai_turn.rs`) nie jest juz uzywany w fazie AI.
//! 2. `Attack` i zdobycie pustego miasta ruchem: wykonuje `ai_turn_attack` (R-CLAUDE-TURA-AI-C-20261221);
//!    ruch na miasto ufortyfikowane jest odrzucany (jak web), a oblezenie/szturm zaklada skan po petli AI
//!    `ai_auto_siege` (R-CLAUDE-TURA-AI-D-B3-20261222; odstepstwa w jego naglowku).
//! 3. Produkcja jednostek (zakup za skarbiec) i badania: czesc B. Stan sesji nie symuluje ekonomii miast,
//!    wiec ludnosc nie rosnie, a kolejki Pracy sie nie koncza (znana luka calego portu, nie tej czesci):
//!    AI nie zalozy drugiego miasta, dopoki ludnosc miasta-zrodla < 3.
//! 4. Barbarzyncy i bitwy w trakcie tury AI: poza zakresem.
//!
//! RNG: planista jest deterministyczny, wykonawca nie losuje (web: `Math.random` w fazie AI tylko poza
//! decyzjami: id rekrutow, rzut klastra PM `hard`, barbarzyncy).

use std::cell::RefCell;
use std::collections::{BTreeSet, HashMap, HashSet};
use std::sync::OnceLock;

use crate::data::buildings_tech::parse_buildings;
use crate::data::economy_society::parse_miasto_params;
use crate::data::units_combat::parse_units;
use crate::domain::ai_auto_siege::{scan_auto_sieges_after_ai_turn, AutoSiegeEntry};
use crate::domain::ai_home_war::HomeWarMemory;
use crate::domain::ai_march_guard::{AiMarchGuard, MarchGuardStats, PassageRequest};
use crate::domain::ai_move_range::truncate_path_within_budget;
use crate::domain::ai_turn::{
    AiCity, AiCommand, AiMap, AiTurnInput, AiTurnOptions, AiUnit, HexCoord, MapTile,
    ProductionItem as AiItem, Terrain, UnitKind,
};
use crate::domain::ai_turn_attack::{
    exec_ai_attack, try_capture_empty_city, AttackOutcome, CaptureOutcome,
};
use crate::domain::ai_turn_core::{decide_ai_turn_core, decide_ai_turn_session_with, is_civilian};
use crate::domain::ai_turn_profile::{AiPhaseInputs, AiTurnOpts};
use crate::domain::ai_turn_purchase::{
    complete_ai_recruitment, exec_ai_unit_purchase, PurchaseOutcome,
};
use crate::domain::army_follow_auto_merge::{trim_path_to_stack_room, FollowAutoMergeUnit};
use crate::domain::city_capture_apply::PlayableCityProduction;
use crate::domain::city_names::pick_next_city_name;
use crate::domain::pathfinding::can_unit_occupy_city_hex;
use crate::domain::pathfinding::ruch_jednostek::{
    compute_path, end_blocked_keys, terrain_move_cost,
};
use crate::domain::playable::{
    PlayableCity, PlayableState, PlayableTerrain, PlayableTile, FOUNDING_CITY_POPULATION,
};
use crate::domain::playable_map_gen::session_city_name_pools;
use crate::domain::playable_movement::{city_hex_refs, occupied_for_move, PlayableMoveModel};
use crate::domain::production_queue::enqueue;
use crate::domain::production_units::{
    AvailabilityContext, BuildingCostRow, CityProduction, ProductionData, UnitCostRow,
};
use crate::domain::save_migrations::ARMY_STACK_LIMIT;
use crate::domain::territory::{is_in_territory, CityNode};
use crate::domain::village_rewards_session;
use crate::domain::{CityId, PlayerId, PositionDto, UnitId};

/// Web `AI_FOUNDING_SOURCE_MIN_POP` (`city-founding.ts`): miasto-zrodlo AI wymaga ludnosci >= 3.
const AI_FOUNDING_SOURCE_MIN_POP: u32 = 3;

/// Wynik tury jednego wlasciciela AI (do testow i diagnostyki; stan zmienia sam wykonawca).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct AiOwnerReport {
    pub owner: u64,
    /// Komendy zwrocone przez planiste, w kolejnosci (bez zmian), wlacznie z `EndTurn`.
    pub planned: Vec<AiCommand>,
    pub built: u32,
    pub moved: u32,
    pub founded: u32,
    /// Rozstrzygniete bitwy `Attack` (R-CLAUDE-TURA-AI-C-20261221).
    pub attacked: u32,
    /// Miasta zdobyte ruchem na puste miasto wroga (web `executeAiCityMove`).
    pub captured: u32,
    /// Komendy poza zakresem czesci A (`Attack`, zakup jednostki, `FoundCity` osadnika).
    pub deferred: u32,
    /// Komendy odrzucone przez bramki wykonawcy (jak web `continue`).
    pub rejected: u32,
    /// Zakupy jednostek za zloto (web `purchaseRecruitmentUnit`, R-CLAUDE-TURA-AI-D-A-20261221).
    pub purchased: u32,
    /// Jednostki, ktorych zakup AI odrzucila bramka `shouldAIPurchaseUnit`/kosztu (web: komenda pomijana).
    pub purchase_declined: u32,
    /// March guard statistics of this owner (web `AiMarchGuard.stats`, R-CLAUDE-TURA-AI-D-B); `None` = no guard
    /// (the owner is at peace with every civilization).
    pub guard_stats: Option<MarchGuardStats>,
    /// Passage requests the guard recorded (web `requestAiMarchPassage`; recorded, not executed - see `ai_march_guard`).
    pub passage_requests: Vec<PassageRequest>,
}

/// Wynik calej fazy AI.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct AiPhaseReport {
    pub owners: Vec<AiOwnerReport>,
    /// Technologie ukonczone przez AI w tej fazie (R-CLAUDE-TURA-AI-D-A-20261221).
    pub researched: usize,
    /// Jednostki zrekrutowane z kolejek AI (zakupione wczesniej), zrodlo: `ai_turn_purchase`.
    pub recruited: usize,
    /// Sieges and storms started by the post-loop scan (`ai_auto_siege`, R-CLAUDE-TURA-AI-D-B3-20261222).
    pub auto_sieges: Vec<AutoSiegeEntry>,
}

/// Web `aiOwnerList` (`main.ts:40378`): wlasciciele jednostek, potem miast (kolejnosc wystapienia),
/// tylko gracze AI zarejestrowani w `state.players`; bez miast-kopii typu (zob. naglowek modulu).
pub fn ai_owner_list(state: &PlayableState) -> Vec<PlayerId> {
    let copies: BTreeSet<PlayerId> = state
        .start_plan
        .as_ref()
        .map(|plan| plan.typ_city_copy_owners.iter().copied().collect())
        .unwrap_or_default();
    let is_ai = |owner: PlayerId| {
        !copies.contains(&owner)
            && state
                .players
                .iter()
                .any(|player| player.id == owner && !player.is_human)
    };
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for owner in state
        .units
        .iter()
        .map(|unit| unit.owner_id)
        .chain(state.cities.iter().map(|city| city.owner_id))
    {
        if is_ai(owner) && seen.insert(owner) {
            out.push(owner);
        }
    }
    out
}

/// Terrain of the simplified planner input ([`build_ai_turn_input`], no caller in the session turn). That
/// planner has no overlay: a forest on flat land is its `Forest` (cost 2), a forest on hills stays `Hills`
/// (cost 2, web 3).
fn ai_terrain(tile: &PlayableTile) -> Terrain {
    match tile.terrain {
        PlayableTerrain::Grassland | PlayableTerrain::Plains if tile.forest => Terrain::Forest,
        PlayableTerrain::Grassland => Terrain::Grassland,
        PlayableTerrain::Plains => Terrain::Plains,
        PlayableTerrain::Hills => Terrain::Hills,
        PlayableTerrain::Mountains => Terrain::Mountains,
        PlayableTerrain::Desert => Terrain::Desert,
        PlayableTerrain::Polar => Terrain::Tundra,
        PlayableTerrain::ShallowWater => Terrain::ShallowWater,
        PlayableTerrain::Water => Terrain::Ocean,
    }
}

/// Typ jednostki stanu (`economy.units[id].type_id`, domyslnie typ startowy `Wojownik`) -> rodzaj planisty.
fn unit_kind_of(type_id: &str) -> UnitKind {
    match type_id {
        "Wojownik" => UnitKind::Warrior,
        "Zwiadowca" => UnitKind::Scout,
        "Łucznik" => UnitKind::Archer,
        "Włócznik" => UnitKind::Spearman,
        "Procarz" => UnitKind::Slinger,
        "Osadnik" => UnitKind::Settler,
        "Robotnik" => UnitKind::Worker,
        other => UnitKind::Other(other.to_owned()),
    }
}

fn unit_type_id(state: &PlayableState, unit_id: UnitId) -> String {
    state
        .economy
        .units
        .get(&unit_id.get())
        .and_then(|entry| entry.type_id.clone())
        .unwrap_or_else(|| "Wojownik".to_owned())
}

fn hex_of(position: PositionDto) -> HexCoord {
    HexCoord::new(i32::from(position.x()), i32::from(position.y()))
}

fn position_of(q: i32, r: i32) -> Option<PositionDto> {
    Some(PositionDto::new(
        u16::try_from(q).ok()?,
        u16::try_from(r).ok()?,
    ))
}

fn ai_map_of(state: &PlayableState) -> AiMap {
    AiMap::from_tiles(
        state
            .map
            .tiles
            .iter()
            .map(|tile| (hex_of(tile.position), MapTile::new(ai_terrain(tile)))),
    )
}

/// Katalog produkcji AI z prawdziwych danych: budynki epoki 1 bez wymagan surowcowych/budynkowych i bez
/// pozycji stolicy (`palac*`), jednostki dostepne na starcie (`Wojownik`, `Łucznik`). To zastepuje
/// zabawkowa liste planisty (`Spichlerz`, `Koszary`, `Osadnik`... - nie istnieja w `buildings.json` /
/// `units.json`). NIE_ZMIERZONO: zgodnosc z `availableProduction` (epoka, tech, surowce) z weba.
fn production_catalog() -> &'static Vec<AiItem> {
    static CATALOG: OnceLock<Vec<AiItem>> = OnceLock::new();
    CATALOG.get_or_init(|| {
        let mut items = Vec::new();
        for building in parse_buildings().expect("embedded buildings.json must parse") {
            let free = building.wymagania.trim().is_empty() || building.wymagania.trim() == "-";
            if building.epoka_wejscia <= 1 && free && !building.id.starts_with("palac") {
                items.push(AiItem::building(building.id));
            }
        }
        items.push(AiItem::unit("Wojownik", UnitKind::Warrior));
        items.push(AiItem::unit("Łucznik", UnitKind::Archer));
        items
    })
}

fn production_data() -> &'static ProductionData {
    static DATA: OnceLock<ProductionData> = OnceLock::new();
    DATA.get_or_init(|| ProductionData {
        buildings: parse_buildings()
            .expect("embedded buildings.json must parse")
            .into_iter()
            .map(|b| BuildingCostRow {
                id: b.id,
                nazwa: b.nazwa,
                koszt_budowy: b.koszt_budowy as f64,
                przyrost_kosztu: b.przyrost_kosztu as f64,
                epoka_wejscia: Some(b.epoka_wejscia as f64),
                lokalizacja: None,
            })
            .collect(),
        units: parse_units()
            .expect("embedded units.json must parse")
            .into_iter()
            .map(|u| UnitCostRow {
                jednostka: u.jednostka,
                pieniadz_koszt: Some(u.pieniadz_koszt as f64),
                ..UnitCostRow::default()
            })
            .collect(),
    })
}

/// Web `foundCityWorkCost` / `foundCityPopulationCost` (`city-founding.ts`, `miasto-params.json`).
fn founding_costs() -> (f64, u32) {
    let params = parse_miasto_params().expect("embedded miasto-params.json must parse");
    (
        params.zaloz_miasto_koszt_praca.wartosc as f64,
        params.zaloz_miasto_koszt_ludnosci.wartosc as u32,
    )
}

/// Web `pickSourceCityForFounding` (AI major: `ownerId > 0` => ludnosc >= max(koszt + 1, 3)): najwieksze
/// miasto spelniajace prog; remis -> wyznaczone deterministycznie najnizszym id (web: losowanie remisu
/// `aiFoundingRand(playerId, turn)`; NIE_ZMIERZONO zgodnosc remisu z LCG weba).
fn founding_source_city(state: &PlayableState, owner: PlayerId) -> Option<CityId> {
    let (_, pop_cost) = founding_costs();
    let min_pop = (pop_cost + 1).max(AI_FOUNDING_SOURCE_MIN_POP);
    let max_pop = state
        .cities
        .iter()
        .filter(|city| city.owner_id == owner && city.population >= min_pop)
        .map(|city| city.population)
        .max()?;
    state
        .cities
        .iter()
        .filter(|city| city.owner_id == owner && city.population == max_pop)
        .map(|city| city.id)
        .min()
}

/// Web `evaluateFoundCityAffordance` dla AI (`city-founding.ts`): pierwsze miasto wolne; kolejne wymaga
/// Pracy z puli wlasciciela i miasta-zrodla. `Some(zrodlo)` = mozna (zrodlo `None` dla pierwszego miasta).
fn founding_affordance(state: &PlayableState, owner: PlayerId) -> Option<Option<CityId>> {
    let owns_city = state.cities.iter().any(|city| city.owner_id == owner);
    if !owns_city {
        return Some(None);
    }
    let (work_cost, _) = founding_costs();
    let praca = state
        .economy
        .praca_pool_by_owner
        .get(&owner.get())
        .copied()
        .unwrap_or(0.0);
    if praca < work_cost {
        return None;
    }
    founding_source_city(state, owner).map(Some)
}

fn founding_territory(state: &PlayableState, owner: PlayerId) -> Option<BTreeSet<HexCoord>> {
    let nodes: Vec<CityNode> = state
        .cities
        .iter()
        .filter(|city| city.owner_id == owner)
        .map(|city| {
            CityNode::city(
                i32::from(city.position.x()),
                i32::from(city.position.y()),
                f64::from(city.population),
            )
        })
        .collect();
    if nodes.is_empty() {
        return None;
    }
    Some(
        state
            .map
            .tiles
            .iter()
            .map(|tile| hex_of(tile.position))
            .filter(|hex| is_in_territory(hex.q, hex.r, &nodes))
            .collect(),
    )
}

/// Adapter `PlayableState -> AiTurnInput` dla jednego wlasciciela (pelna widocznosc - jawne odstepstwo).
pub fn build_ai_turn_input(state: &PlayableState, owner: PlayerId) -> AiTurnInput {
    let units: Vec<AiUnit> = state
        .units
        .iter()
        .map(|unit| {
            let kind = unit_kind_of(&unit_type_id(state, unit.id));
            let movement = unit.movement.get();
            let movement_left = if movement > 0.0 {
                movement.ceil() as u32
            } else {
                0
            };
            AiUnit::new(
                unit.id.get(),
                unit.owner_id,
                kind,
                i32::from(unit.position.x()),
                i32::from(unit.position.y()),
            )
            .with_movement(movement_left)
        })
        .collect();
    let cities: Vec<AiCity> = state
        .cities
        .iter()
        .map(|city| {
            let mut ai_city = AiCity::new(
                city.id.get(),
                city.owner_id,
                i32::from(city.position.x()),
                i32::from(city.position.y()),
            )
            .with_population(city.population);
            if let Some(built) = state.stores.buildings_by_city.get(&city.id.get()) {
                ai_city = ai_city.with_built_buildings(built.iter().cloned());
            }
            if let Some(front) = state
                .city_prod_by_city
                .get(&city.id)
                .and_then(|prod| prod.kolejka.first())
            {
                ai_city = ai_city.with_production(front.id.clone());
            }
            ai_city
        })
        .collect();
    let civ_type = state
        .players
        .iter()
        .find(|player| player.id == owner)
        .map(|player| player.civilization.clone());
    let can_found = founding_affordance(state, owner).is_some();
    let options = AiTurnOptions {
        civ_type,
        production_items: production_catalog().clone(),
        allow_founding: can_found,
        founding_territory: if can_found {
            founding_territory(state, owner)
        } else {
            None
        },
        ..AiTurnOptions::default()
    };
    AiTurnInput::new(owner, units, cities, ai_map_of(state)).with_options(options)
}

fn owner_i64(owner: PlayerId) -> i64 {
    i64::try_from(owner.get()).expect("PlayerId miesci sie w i64")
}

/// Web `build` (`main.ts:42687`) dla budynku: kolejka Pracy miasta (`enqueue`). Jednostka: czesc B.
fn exec_build(state: &mut PlayableState, owner: PlayerId, city_id: CityId, item_id: &str) -> bool {
    if !state
        .cities
        .iter()
        .any(|city| city.id == city_id && city.owner_id == owner)
    {
        return false;
    }
    let data = production_data();
    let Some(item) = AvailabilityContext {
        owner_id: owner_i64(owner),
        ..AvailabilityContext::default()
    }
    .building_item(item_id, data, 1.0) else {
        return false;
    };
    let current: CityProduction = state
        .city_prod_by_city
        .get(&city_id)
        .map(CityProduction::from)
        .unwrap_or_default();
    if current.kolejka.iter().any(|queued| queued.id == item.id) {
        return false;
    }
    let next = enqueue(&current, &item, None);
    state
        .city_prod_by_city
        .insert(city_id, PlayableCityProduction::from(&next));
    true
}

/// Web `move` (`main.ts:42434`, `executeAiCityMove`): trasa do celu, przyciecie do budzetu ruchu
/// (`truncatePathWithinBudget`), przyciecie do limitu stosu (`trimPathToStackRoom`), jednostka staje na
/// ostatnim heksie, a jej ruch spada do 0 (jedna komenda = caly marsz tury).
fn exec_move(
    state: &mut PlayableState,
    owner: PlayerId,
    unit_id: u64,
    to_q: i32,
    to_r: i32,
    guard: Option<&AiMarchGuard>,
    explored: &HashSet<(i32, i32)>,
) -> bool {
    let uid = UnitId::new(unit_id);
    let Some(unit) = state
        .units
        .iter()
        .find(|unit| unit.id == uid && unit.owner_id == owner)
    else {
        return false;
    };
    if unit.movement.get() <= 0.0 {
        return false;
    }
    let model = PlayableMoveModel::from_state(state);
    let Some(mover) = model.jednostka(uid).cloned() else {
        return false;
    };
    let occ = occupied_for_move(state, owner_i64(owner), &[uid]);
    let cities = city_hex_refs(state);
    let owner_raw = owner_i64(owner);
    // Web `aiMarchCostFn(u, guard)`: civilians keep the plain terrain cost; a war unit pays `Infinity` on the
    // forbidden foreign territory (with the exit exception for the territory it stands on).
    let full = match guard {
        Some(guard) if !is_civilian(&mover) => {
            let cost = guard.move_cost_for(&mover, &model.mapa);
            compute_path(
                &mover,
                &model.mapa,
                f64::from(to_q),
                f64::from(to_r),
                &occ.blocked,
                Some(&cost),
            )
        }
        _ => compute_path(
            &mover,
            &model.mapa,
            f64::from(to_q),
            f64::from(to_r),
            &occ.blocked,
            None,
        ),
    };
    let full64: Vec<(i64, i64)> = full
        .iter()
        .map(|&(q, r)| (i64::from(q), i64::from(r)))
        .collect();
    let costs: HashMap<(i64, i64), f64> = full
        .iter()
        .filter_map(|&(q, r)| {
            model
                .mapa
                .get((q, r))
                .map(|hex| ((i64::from(q), i64::from(r)), terrain_move_cost(hex)))
        })
        .collect();
    if full.is_empty() || !can_unit_occupy_city_hex(owner_raw, to_q, to_r, &cities) {
        return false;
    }
    let mut cut = truncate_path_within_budget(&full64, mover.ruch_left, &costs);
    // Web `executeAiCityMove`: tylko przy skroceniu trasy budzetem heksy konca na zajetych / przejsciowych
    // (`endBlockedKeys`) sa odcinane; pelna trasa konczy sie na celu (laczenie ze stosem wlasnych).
    if cut.len() < full64.len() {
        let end_blocked = end_blocked_keys(&occ);
        while let Some(&(q, r)) = cut.last() {
            if end_blocked.contains(&(q as i32, r as i32)) {
                cut.pop();
            } else {
                break;
            }
        }
    }
    if cut.is_empty() {
        return false;
    }
    let all_units: Vec<FollowAutoMergeUnit> = model
        .jednostki
        .iter()
        .map(|u| FollowAutoMergeUnit {
            id: u.id.clone(),
            owner_id: u.owner_id,
            q: i64::from(u.q),
            r: i64::from(u.r),
            follow_general: false,
            is_general: false,
        })
        .collect();
    let moving = vec![FollowAutoMergeUnit {
        id: mover.id.clone(),
        owner_id: mover.owner_id,
        q: i64::from(mover.q),
        r: i64::from(mover.r),
        follow_general: false,
        is_general: false,
    }];
    let path = trim_path_to_stack_room(&all_units, &moving, &cut, |key| *key, ARMY_STACK_LIMIT);
    let Some(last) = path.last().copied() else {
        return false;
    };
    let Some(to) = position_of(last.0 as i32, last.1 as i32) else {
        return false;
    };
    if let Some(unit) = state.units.iter_mut().find(|unit| unit.id == uid) {
        unit.position = to;
        unit.movement = crate::domain::playable::MovementPoints::new(0.0);
    }
    // Web `checkVillageRewardsAlongPath(path, u.ownerId)` (`main.ts:42537`) po ruchu, kazdy unikalny heks trasy
    // in route order. The same path serves AI and city-states (web: one hook). The AI reward goes to the
    // owner's research pool and treasury; an error is impossible for AI (player science applies only to the primary seat); if it happened, the session would roll back the village removal.
    // miejsca), a gdyby wystapil, sesja cofnelaby zdjecie wioski.
    let (seed, turn) = (state.params.seed, state.turn);
    let route: Vec<(i32, i32)> = path.iter().map(|&(q, r)| (q as i32, r as i32)).collect();
    let _ = village_rewards_session::check_village_rewards_along_path(
        state,
        explored,
        &route,
        owner,
        &mut |q, r| village_rewards_session::village_rolls(seed, turn, q, r),
    );
    true
}

/// Web `foundCityAt` (`main.ts:42551`): afordancja, minimalny dystans do WSZYSTKICH miast (`canFoundCity`),
/// teren (nie woda i nie gory). Koszt: Praca z puli wlasciciela i ludnosc miasta-zrodla.
fn exec_found_city(state: &mut PlayableState, owner: PlayerId, q: i32, r: i32) -> bool {
    let Some(position) = position_of(q, r) else {
        return false;
    };
    let Some(source) = founding_affordance(state, owner) else {
        return false;
    };
    let Some(tile) = state.map.tile(position) else {
        return false;
    };
    if !tile.terrain.is_open_land() {
        return false;
    }
    let min_dist = crate::domain::start_position::min_city_distance();
    let too_close = state.cities.iter().any(|city| {
        let distance = hex_of(city.position).distance(hex_of(position));
        i64::from(distance) < i64::from(min_dist)
    });
    if too_close {
        return false;
    }
    let civilization = state
        .players
        .iter()
        .find(|player| player.id == owner)
        .map(|player| player.civilization.clone())
        .unwrap_or_default();
    let used: HashSet<String> = state.cities.iter().map(|city| city.name.clone()).collect();
    let name = pick_next_city_name(session_city_name_pools(), &civilization, &used, None);
    let id = CityId::new(
        state
            .cities
            .iter()
            .map(|city| city.id.get())
            .max()
            .unwrap_or(0)
            + 1,
    );
    if let Some(source_id) = source {
        let (work_cost, pop_cost) = founding_costs();
        if let Some(pool) = state.economy.praca_pool_by_owner.get_mut(&owner.get()) {
            *pool -= work_cost;
        }
        if let Some(city) = state.cities.iter_mut().find(|city| city.id == source_id) {
            city.population = city.population.saturating_sub(pop_cost).max(1);
        }
    }
    state.cities.push(PlayableCity {
        id,
        owner_id: owner,
        name,
        position,
        is_capital: false,
        population: FOUNDING_CITY_POPULATION,
        culture: 0,
    });
    state.map.clear_forest_under_city(position);
    state.record_ever_owned_city(owner);
    state.record_city_founder(id, owner);
    true
}

/// Wykonanie komend jednego wlasciciela (web `ownerLoop`, kolejnosc listy komend zachowana).
pub fn execute_ai_commands(
    state: &mut PlayableState,
    owner: PlayerId,
    commands: &[AiCommand],
) -> AiOwnerReport {
    execute_ai_commands_with(state, owner, commands, None)
}

/// [`execute_ai_commands_with`] with the explored hexes of the primary human seat (web `explored`, used by the
/// village spawn search `findVillageRewardSpawnHex`, `main.ts:42537` -> `checkVillageRewardAt`).
pub fn execute_ai_commands_explored(
    state: &mut PlayableState,
    owner: PlayerId,
    commands: &[AiCommand],
    guard: Option<&AiMarchGuard>,
    explored: &HashSet<(i32, i32)>,
) -> AiOwnerReport {
    execute_ai_commands_inner(state, owner, commands, guard, explored)
}

/// [`execute_ai_commands`] with the march guard of the owner (web `aiMarchCostFn(u, guard)`, `main.ts:42483`):
/// a war unit's move route avoids the territory of third civilizations without a march treaty.
pub fn execute_ai_commands_with(
    state: &mut PlayableState,
    owner: PlayerId,
    commands: &[AiCommand],
    guard: Option<&AiMarchGuard>,
) -> AiOwnerReport {
    execute_ai_commands_inner(state, owner, commands, guard, &HashSet::new())
}

fn execute_ai_commands_inner(
    state: &mut PlayableState,
    owner: PlayerId,
    commands: &[AiCommand],
    guard: Option<&AiMarchGuard>,
    explored: &HashSet<(i32, i32)>,
) -> AiOwnerReport {
    let mut report = AiOwnerReport {
        owner: owner.get(),
        planned: commands.to_vec(),
        ..AiOwnerReport::default()
    };
    for command in commands {
        match command {
            AiCommand::EndTurn => {}
            AiCommand::Build {
                city_id,
                building_id,
            } => {
                let is_unit = parse_units()
                    .expect("embedded units.json must parse")
                    .iter()
                    .any(|u| &u.jednostka == building_id);
                if is_unit {
                    // R-CLAUDE-TURA-AI-D-A-20261221: AI buys the unit for gold (web `purchaseRecruitmentUnit`).
                    match exec_ai_unit_purchase(state, owner, *city_id, building_id) {
                        PurchaseOutcome::Purchased => report.purchased += 1,
                        PurchaseOutcome::Declined(_) => report.purchase_declined += 1,
                    }
                } else if exec_build(state, owner, *city_id, building_id) {
                    report.built += 1;
                } else {
                    report.rejected += 1;
                }
            }
            AiCommand::Move {
                unit_id,
                to_q,
                to_r,
            } => {
                match try_capture_empty_city(state, owner, *unit_id, *to_q, *to_r) {
                    CaptureOutcome::Captured => {
                        report.captured += 1;
                        continue;
                    }
                    CaptureOutcome::Failed(_) => {
                        report.rejected += 1;
                        continue;
                    }
                    CaptureOutcome::NotApplicable => {}
                }
                if exec_move(state, owner, *unit_id, *to_q, *to_r, guard, explored) {
                    report.moved += 1;
                } else {
                    report.rejected += 1;
                }
            }
            AiCommand::FoundCityAt { q, r } => {
                if exec_found_city(state, owner, *q, *r) {
                    report.founded += 1;
                } else {
                    report.rejected += 1;
                }
            }
            AiCommand::Attack {
                unit_id,
                target_unit_id,
            } => match exec_ai_attack(state, owner, *unit_id, *target_unit_id) {
                AttackOutcome::Resolved(_) => report.attacked += 1,
                AttackOutcome::Rejected(_) => report.rejected += 1,
                AttackOutcome::Deferred(_) => report.deferred += 1,
            },
            AiCommand::FoundCity { .. } => report.deferred += 1,
        }
    }
    report
}

/// Faza `TurnPhase::Ai` w wersji harnessu bez `canAfford` (wektory czesci A, pokoj): dla kazdego wlasciciela
/// z [`ai_owner_list`] adapter -> planista ([`decide_ai_turn_core`]) -> wykonawca.
pub fn run_ai_phase(state: &mut PlayableState) -> AiPhaseReport {
    run_phase_with(state, false)
}

/// Faza `TurnPhase::Ai` jak w grze (`advance_turn`): planista z `canAfford`, epoka wlasciciela i wojna
/// ([`decide_ai_turn_session`], R-CLAUDE-TURA-AI-B-20261221).
pub fn run_ai_phase_session(state: &mut PlayableState) -> AiPhaseReport {
    run_phase_with(state, true)
}

/// AI research selection of the end of the turn (web `runWorldEndTurn`, `main.ts:38990`, `runAiResearchForOwner`).
/// The web runs it before the human research step (`main.ts:39013`) and before the AI phase, so `advance_turn`
/// calls this function first, then the human step, then [`run_ai_phase_after_research`] with the returned count.
pub fn run_ai_phase_research(state: &mut PlayableState) -> usize {
    let owners = ai_owner_list(state);
    crate::domain::ai_turn_research::run_ai_research_selection(state, &owners)
}

/// The AI phase of `advance_turn` after the AI research selection: recruitment, decisions and execution.
/// `researched` is the count returned by [`run_ai_phase_research`]. Equal to [`run_ai_phase_session`] when called
/// in that order with nothing in between.
pub fn run_ai_phase_after_research(state: &mut PlayableState, researched: usize) -> AiPhaseReport {
    run_phase_body(state, true, researched, &HashSet::new())
}

/// [`run_ai_phase_after_research`] with the explored hexes of the primary human seat (the game path in
/// `advance_turn`). The village rewards of AI moves (web `checkVillageRewardsAlongPath`, `main.ts:42537`) read them.
pub fn run_ai_phase_after_research_explored(
    state: &mut PlayableState,
    researched: usize,
    explored: &HashSet<(i32, i32)>,
) -> AiPhaseReport {
    run_phase_body(state, true, researched, explored)
}

/// `session = false`: the harness (no `canAfford`, no B1 options); `session = true`: the game phase with the
/// per-owner profile, power rank / power map and march guard (R-CLAUDE-TURA-AI-D-B, web `main.ts:40941-41054`).
fn run_phase_with(state: &mut PlayableState, session: bool) -> AiPhaseReport {
    let researched = run_ai_phase_research(state);
    run_phase_body(state, session, researched, &HashSet::new())
}

fn run_phase_body(
    state: &mut PlayableState,
    session: bool,
    researched: usize,
    explored: &HashSet<(i32, i32)>,
) -> AiPhaseReport {
    let mut phase = AiPhaseReport {
        researched,
        ..AiPhaseReport::default()
    };
    let owners = ai_owner_list(state);
    // Web ECONOMY phase (`main.ts:39800`): units paid in earlier turns leave the recruitment queue.
    phase.recruited = complete_ai_recruitment(state, &owners);
    // The power map is computed once per phase, after research and recruitment (deviation 1 of `ai_turn_profile`).
    let inputs = session.then(|| AiPhaseInputs::new(state, &owners));
    for owner in owners {
        let opts = inputs
            .as_ref()
            .map_or_else(AiTurnOpts::default, |inputs| inputs.opts_for(state, owner));
        let commands = if session {
            decide_ai_turn_session_with(state, owner, &opts)
        } else {
            decide_ai_turn_core(state, owner)
        };
        // Home-war hysteresis the planner updated for this owner (untouched memory is not stored).
        if let Some(memory) = opts.home_war_memory.as_ref().map(RefCell::borrow) {
            if *memory != HomeWarMemory::default() {
                state
                    .stores
                    .ai_home_war_memory_by_owner
                    .insert(owner.get(), memory.clone());
            }
        }
        let mut report = execute_ai_commands_explored(
            state,
            owner,
            &commands,
            opts.march_guard.as_ref(),
            explored,
        );
        if let Some(guard) = opts.march_guard.as_ref() {
            report.guard_stats = Some(guard.stats());
            report.passage_requests = guard.requests();
        }
        phase.owners.push(report);
    }
    // Web `main.ts:43046`: sieges and storms of the AI armies after the whole loop.
    if session {
        phase.auto_sieges = scan_auto_sieges_after_ai_turn(state);
    }
    phase
}
