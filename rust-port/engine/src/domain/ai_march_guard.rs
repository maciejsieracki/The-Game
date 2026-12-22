//! R-CLAUDE-TURA-AI-D-B-20261222 (B1): AI march guard (web `ai-march-guard.ts`, R-WEB-AI-MARCH-AVOID-FOREIGN-
//! TERRITORY-Q1) and the guarded march path (`ai.ts:1021-1117` `guardedMarchPath`, `main.ts:14613` `aiMarchCostFn`).
//!
//! Rule (owner decision 2026-11-03): an AI at war with a civilization does not lead war units through the
//! territory of a THIRD civilization without a march treaty. Foreign territory without consent is a hard obstacle
//! in the route cost (`Infinity`); with no detour the march is deferred; either way the AI asks for a passage.
//!
//! ## Parity
//! - `isBlockedHex`, `blockedHexKeys`, `wrapCost`, the route cache and the statistics are 1:1 with the web guard;
//! - `guarded_march_path` repeats `guardedMarchPathUncached` step by step (destination check, one guarded route,
//!   the exit exception, the detour test `guarded cost > distance * 1.5 + 3`, the direct route, the sea fallback);
//! - consent (`hasAuthorizedBorderCrossing`, `diplomacy-border-march.ts:120`) is [`has_authorized_border_crossing`]:
//!   war, alliance, vassal march rights, the military march / barbarian cooperation treaties.
//!
//! ## Deviations (documented)
//! 1. Passage requests (`requestAiMarchPassage`, `main.ts:14630`: a diplomatic proposal with an 8-turn cooldown)
//!    are RECORDED in [`AiMarchGuard::requests`] but not executed - proposals belong to the diplomacy step (B2).
//! 2. No sea route: the port has no embarked transport for the AI (the planner already refuses naval units), so
//!    `seaCostFor` is always `undefined` and the sea fallback is skipped (`deferred` is counted instead).
//! 3. The barbarian cooperation grace window (`barbarianCooperationGrace`) is not stored in the session state; only
//!    live treaties authorise a march.
//! 4. The route cost needs hex coordinates while [`CostFn`] only sees the hex record: blocked hexes are matched by
//!    the address of their `RuchHex` in the `RuchMapa` the path is computed on (rebuilt per call, never cached).
//! 5. If the territory nodes cannot be built (`engine_territory_nodes` returns an error) [`AiMarchGuard::for_owner`]
//!    returns `None`: the guard is silently off for that owner (the web has no such failure path).
//!
//! The guard exists only while the owner is at war with another civilization that owns at least one city (web
//! `atWarWithCivFor`, `main.ts:35014`: barbarians and city-less / eliminated owners do not count).

use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use crate::domain::diplomacy::{is_relation_at_war, ActiveDeal, TreatyKind};
use crate::domain::dto_bridge::engine_territory_nodes;
use crate::domain::pathfinding::ruch_jednostek::{
    compute_path, hex_distance, terrain_move_cost, Klucz, RuchHex, RuchJednostka, RuchMapa,
};
use crate::domain::playable::PlayableState;
use crate::domain::territory::{city_territory_radius, territory_owner_at, TerritoryNode};
use crate::domain::PlayerId;

/// Web `AiMarchGuardStats` (`ai-march-guard.ts:21`).
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct MarchGuardStats {
    pub detours: u32,
    pub routed: u32,
    pub deferred: u32,
    pub destination_blocked: u32,
    pub exit_exceptions: u32,
    pub requests: u32,
    pub sea_routes: u32,
}

/// Web `MarchGuardRequestReason`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PassageReason {
    NoRoute,
    Detour,
}

/// One recorded request for a march passage (deviation 1).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PassageRequest {
    pub territory_owner: i64,
    pub reason: PassageReason,
}

type BlockedPointers = Rc<HashSet<usize>>;

/// Web `AiMarchGuard` (`ai-march-guard.ts:33`).
pub struct AiMarchGuard {
    owner: i64,
    nodes: Vec<TerritoryNode>,
    is_passage_allowed: Box<dyn Fn(i64) -> bool>,
    owner_cache: RefCell<HashMap<Klucz, i64>>,
    allowed_cache: RefCell<HashMap<i64, bool>>,
    blocked_sets: RefCell<HashMap<Option<i64>, Rc<HashSet<Klucz>>>>,
    path_cache: RefCell<HashMap<String, Vec<Klucz>>>,
    stats: RefCell<MarchGuardStats>,
    requests: RefCell<Vec<PassageRequest>>,
}

impl AiMarchGuard {
    /// Web `createAiMarchGuard({ ownerId, nodes, isPassageAllowed })`.
    pub fn new(
        owner: i64,
        nodes: Vec<TerritoryNode>,
        is_passage_allowed: Box<dyn Fn(i64) -> bool>,
    ) -> Self {
        Self {
            owner,
            nodes,
            is_passage_allowed,
            owner_cache: RefCell::new(HashMap::new()),
            allowed_cache: RefCell::new(HashMap::new()),
            blocked_sets: RefCell::new(HashMap::new()),
            path_cache: RefCell::new(HashMap::new()),
            stats: RefCell::new(MarchGuardStats::default()),
            requests: RefCell::new(Vec::new()),
        }
    }

    /// Web `marchGuard: atWarWithCivFor(ownerId) ? createAiMarchGuard({...}) : undefined` (`main.ts:41014`): the
    /// guard of one owner, only while at war with another civilization. Territory nodes = cities + forts of every
    /// owner (`buildAllTerritoryNodes`), consent = [`has_authorized_border_crossing`] over the live treaties.
    pub fn for_owner(state: &PlayableState, owner: PlayerId) -> Option<Self> {
        let owner_raw = i64::try_from(owner.get()).ok()?;
        // Web `atWarWithCivFor` (`main.ts:35014`): only owners that HAVE cities count (`cities.map(c => c.ownerId)`);
        // a player without a city (eliminated, or before the first city) never switches the guard on.
        let has_city = |id: PlayerId| state.cities.iter().any(|c| c.owner_id == id);
        let at_war = state.players.iter().any(|p| {
            p.id != owner
                && has_city(p.id)
                && state
                    .war
                    .diplomacy
                    .relation(owner, p.id)
                    .is_some_and(is_relation_at_war)
        });
        if !at_war {
            return None;
        }
        // Deviation 5: a failing territory build silently disables the guard.
        let nodes = engine_territory_nodes(state).ok()?;
        let deals: Vec<ActiveDeal> = state.war.diplomacy.deals.clone();
        let relations: HashMap<i64, bool> = state
            .players
            .iter()
            .filter(|p| p.id != owner)
            .filter_map(|p| {
                let id = i64::try_from(p.id.get()).ok()?;
                let war = state
                    .war
                    .diplomacy
                    .relation(owner, p.id)
                    .is_some_and(is_relation_at_war);
                Some((id, war))
            })
            .collect();
        let allowed = move |territory_owner: i64| {
            // Web `isBarbarian(territoryOwnerId) ||`: a negative owner id is the barbarian pseudo-owner.
            if territory_owner < 0 {
                return true;
            }
            let at_war_with = relations.get(&territory_owner).copied().unwrap_or(false);
            // An owner outside `players` has no relation record: only treaties can authorise.
            has_authorized_border_crossing(owner_raw, territory_owner, &deals, true, at_war_with)
        };
        Some(Self::new(owner_raw, nodes, Box::new(allowed)))
    }

    pub fn owner(&self) -> i64 {
        self.owner
    }

    pub fn stats(&self) -> MarchGuardStats {
        *self.stats.borrow()
    }

    /// Recorded passage requests in call order (deviation 1).
    pub fn requests(&self) -> Vec<PassageRequest> {
        self.requests.borrow().clone()
    }

    /// Web `territoryOwnerAtHex`: the territory owner or -1 for free land (memoised).
    pub fn territory_owner_at_hex(&self, q: i32, r: i32) -> i64 {
        if let Some(&cached) = self.owner_cache.borrow().get(&(q, r)) {
            return cached;
        }
        let value = territory_owner_at(q, r, &self.nodes).unwrap_or(-1);
        self.owner_cache.borrow_mut().insert((q, r), value);
        value
    }

    /// Web `isPassageAllowed(territoryOwnerId)` (memoised; own territory is always allowed).
    pub fn is_passage_allowed(&self, territory_owner: i64) -> bool {
        if territory_owner == self.owner {
            return true;
        }
        if let Some(&cached) = self.allowed_cache.borrow().get(&territory_owner) {
            return cached;
        }
        let value = (self.is_passage_allowed)(territory_owner);
        self.allowed_cache
            .borrow_mut()
            .insert(territory_owner, value);
        value
    }

    /// Web `isBlockedHex(q, r, extraAllowedOwner)`.
    pub fn is_blocked_hex(&self, q: i32, r: i32, extra_allowed_owner: Option<i64>) -> bool {
        let t = self.territory_owner_at_hex(q, r);
        if t < 0 || t == self.owner || Some(t) == extra_allowed_owner {
            return false;
        }
        !self.is_passage_allowed(t)
    }

    /// Web `blockedHexKeys(exceptOwners)` for at most one excepted owner (the only form the AI uses).
    pub fn blocked_hex_keys(&self, except_owner: Option<i64>) -> Rc<HashSet<Klucz>> {
        if let Some(cached) = self.blocked_sets.borrow().get(&except_owner) {
            return Rc::clone(cached);
        }
        let mut keys: HashSet<Klucz> = HashSet::new();
        for node in &self.nodes {
            if node.owner_id == self.owner || Some(node.owner_id) == except_owner {
                continue;
            }
            if self.is_passage_allowed(node.owner_id) {
                continue;
            }
            let radius = city_territory_radius(&node.node).floor() as i32;
            for dq in -radius..=radius {
                for dr in (-radius).max(-dq - radius)..=radius.min(-dq + radius) {
                    let q = node.node.q + dq;
                    let r = node.node.r + dr;
                    if self.territory_owner_at_hex(q, r) == node.owner_id {
                        keys.insert((q, r));
                    }
                }
            }
        }
        let rc = Rc::new(keys);
        self.blocked_sets
            .borrow_mut()
            .insert(except_owner, Rc::clone(&rc));
        rc
    }

    fn blocked_pointers_for(&self, map: &RuchMapa, extra: Option<i64>) -> BlockedPointers {
        // Not cached across calls: the addresses are only valid for the map instance passed in.
        let keys = self.blocked_hex_keys(extra);
        let pointers: HashSet<usize> = keys
            .iter()
            .filter_map(|&key| map.get(key))
            .map(|hex| std::ptr::from_ref(hex) as usize)
            .collect();
        Rc::new(pointers)
    }

    /// Web `wrapCost(base, extraAllowedOwner)` over the terrain cost: a forbidden hex costs `Infinity`.
    pub fn wrapped_cost(
        &self,
        map: &RuchMapa,
        extra_allowed_owner: Option<i64>,
    ) -> impl Fn(&RuchHex) -> f64 {
        let blocked = self.blocked_pointers_for(map, extra_allowed_owner);
        move |hex: &RuchHex| {
            let cost = terrain_move_cost(hex);
            if cost == f64::INFINITY {
                return cost;
            }
            if blocked.contains(&(std::ptr::from_ref(hex) as usize)) {
                f64::INFINITY
            } else {
                cost
            }
        }
    }

    /// Web `aiMarchCostFn(u, guard)` (`main.ts:14613`) for a non-civilian unit: the guarded cost with the exit
    /// exception for the owner of the territory the unit stands on.
    pub fn move_cost_for(&self, unit: &RuchJednostka, map: &RuchMapa) -> impl Fn(&RuchHex) -> f64 {
        let start_owner = self
            .is_blocked_hex(unit.q, unit.r, None)
            .then(|| self.territory_owner_at_hex(unit.q, unit.r));
        self.wrapped_cost(map, start_owner)
    }

    fn request_passage(&self, territory_owner: i64, reason: PassageReason) {
        self.stats.borrow_mut().requests += 1;
        self.requests.borrow_mut().push(PassageRequest {
            territory_owner,
            reason,
        });
    }

    /// Web `firstBlockedOwnerOnPath`.
    fn first_blocked_owner_on_path(&self, path: &[Klucz]) -> Option<i64> {
        path.iter()
            .find(|&&(q, r)| self.is_blocked_hex(q, r, None))
            .map(|&(q, r)| self.territory_owner_at_hex(q, r))
    }

    /// Web `guardedMarchPath` (`ai.ts:1040`): the route cache keyed by start, destination and the embarked flag.
    pub fn guarded_march_path(
        &self,
        unit: &RuchJednostka,
        map: &RuchMapa,
        dest: Klucz,
        occupied: &HashSet<Klucz>,
    ) -> Vec<Klucz> {
        let key = format!(
            "{},{}>{},{}{}",
            unit.q,
            unit.r,
            dest.0,
            dest.1,
            if unit.embarked == Some(true) { "e" } else { "" }
        );
        if let Some(cached) = self.path_cache.borrow().get(&key) {
            return cached.clone();
        }
        let result = self.guarded_march_path_uncached(unit, map, dest, occupied);
        self.path_cache.borrow_mut().insert(key, result.clone());
        result
    }

    fn guarded_march_path_uncached(
        &self,
        unit: &RuchJednostka,
        map: &RuchMapa,
        dest: Klucz,
        occupied: &HashSet<Klucz>,
    ) -> Vec<Klucz> {
        let (dq, dr) = dest;
        if self.is_blocked_hex(dq, dr, None) {
            self.stats.borrow_mut().destination_blocked += 1;
            self.request_passage(self.territory_owner_at_hex(dq, dr), PassageReason::NoRoute);
            return Vec::new();
        }
        let plan = |extra: Option<i64>| -> Vec<Klucz> {
            let cost = self.wrapped_cost(map, extra);
            compute_path(
                unit,
                map,
                f64::from(dq),
                f64::from(dr),
                occupied,
                Some(&cost),
            )
        };
        let direct = || -> Vec<Klucz> {
            compute_path(unit, map, f64::from(dq), f64::from(dr), occupied, None)
        };
        let mut path = plan(None);
        if path.is_empty() && self.is_blocked_hex(unit.q, unit.r, None) {
            // Exit exception: the unit stands on forbidden land - let it cross its own start territory.
            path = plan(Some(self.territory_owner_at_hex(unit.q, unit.r)));
            if !path.is_empty() {
                self.stats.borrow_mut().exit_exceptions += 1;
            }
        }
        if !path.is_empty() {
            self.stats.borrow_mut().routed += 1;
            let guarded_cost = path_cost_of(&path, map);
            let straight =
                f64::from(i32::try_from(hex_distance(unit.q, unit.r, dq, dr)).unwrap_or(i32::MAX));
            if guarded_cost > straight * 1.5 + 3.0 {
                let direct_path = direct();
                let crossing = if direct_path.is_empty() {
                    None
                } else {
                    self.first_blocked_owner_on_path(&direct_path)
                };
                if let Some(owner) = crossing {
                    self.stats.borrow_mut().detours += 1;
                    if is_detour_significant(path_cost_of(&direct_path, map), guarded_cost) {
                        self.request_passage(owner, PassageReason::Detour);
                    }
                }
            }
            return path;
        }
        let direct_path = direct();
        if direct_path.is_empty() {
            return Vec::new();
        }
        let Some(crossing) = self.first_blocked_owner_on_path(&direct_path) else {
            return Vec::new();
        };
        // Deviation 2: no sea route for the AI in the port.
        self.stats.borrow_mut().deferred += 1;
        self.request_passage(crossing, PassageReason::NoRoute);
        Vec::new()
    }
}

/// Web `pathCostOf` (`ai.ts:1027`): sum of the entry costs, 1 for a hex missing from the map.
pub fn path_cost_of(path: &[Klucz], map: &RuchMapa) -> f64 {
    path.iter()
        .map(|&key| map.get(key).map_or(1.0, terrain_move_cost))
        .sum()
}

/// Web `isDetourSignificant` (`ai-march-guard.ts:196`).
pub fn is_detour_significant(direct_cost: f64, detour_cost: f64) -> bool {
    detour_cost > direct_cost * 1.5 + 3.0
}

/// Web `isMarchPassageCooldownActive` (`ai-march-guard.ts:177`): a past request inside the cooldown mutes a new one;
/// an entry from the FUTURE (`last > turn`, an older save) does not.
pub fn is_march_passage_cooldown_active(last: Option<u32>, turn: u32, cooldown_turns: u32) -> bool {
    last.is_some_and(|l| l <= turn && turn - l < cooldown_turns)
}

fn deal_between(deal: &ActiveDeal, a: i64, b: i64) -> bool {
    let first = i64::try_from(deal.parties.first.get()).ok();
    let second = i64::try_from(deal.parties.second.get()).ok();
    (first == Some(a) && second == Some(b)) || (first == Some(b) && second == Some(a))
}

/// Web `hasAuthorizedBorderCrossing(intruder, territoryOwner, { treaties, isMilitary, relation })`
/// (`diplomacy-border-march.ts:120`): own land, war, alliance, vassal march rights (payer = intruder, receiver =
/// territory owner), and for military units the military march / barbarian cooperation treaties; civilians need
/// open borders. The cooperation grace window is not in the session state (deviation 3).
pub fn has_authorized_border_crossing(
    intruder: i64,
    territory_owner: i64,
    treaties: &[ActiveDeal],
    is_military: bool,
    at_war: bool,
) -> bool {
    if intruder == territory_owner || at_war {
        return true;
    }
    let between = |deal: &&ActiveDeal| deal_between(deal, intruder, territory_owner);
    if treaties
        .iter()
        .filter(between)
        .any(|deal| deal.kind.is_alliance())
    {
        return true;
    }
    let vassal_rights = treaties.iter().filter(between).any(|deal| {
        deal.kind == TreatyKind::Vassalization
            && deal.economy.is_some_and(|eco| {
                i64::try_from(eco.payer_owner_id.get()).ok() == Some(intruder)
                    && i64::try_from(eco.receiver_owner_id.get()).ok() == Some(territory_owner)
            })
    });
    if vassal_rights {
        return true;
    }
    if is_military {
        return treaties.iter().filter(between).any(|deal| {
            deal.kind == TreatyKind::MilitaryMarch
                || deal.kind == TreatyKind::BarbarianCooperation
                || deal.barbarian_cooperation
        });
    }
    treaties
        .iter()
        .filter(between)
        .any(|deal| deal.kind == TreatyKind::OpenBorders)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::diplomacy::TreatyEconomy;

    fn deal(kind: TreatyKind, a: u64, b: u64) -> ActiveDeal {
        ActiveDeal::new(kind, PlayerId::new(a), PlayerId::new(b), 1, None)
    }

    #[test]
    fn war_and_own_land_are_always_allowed() {
        assert!(has_authorized_border_crossing(2, 2, &[], true, false));
        assert!(has_authorized_border_crossing(2, 3, &[], true, true));
        assert!(!has_authorized_border_crossing(2, 3, &[], true, false));
    }

    #[test]
    fn military_march_treaty_authorises_military_only() {
        let deals = [deal(TreatyKind::MilitaryMarch, 2, 3)];
        assert!(has_authorized_border_crossing(2, 3, &deals, true, false));
        assert!(!has_authorized_border_crossing(2, 3, &deals, false, false));
        assert!(!has_authorized_border_crossing(2, 4, &deals, true, false));
    }

    #[test]
    fn open_borders_authorise_civilians_but_not_military() {
        let deals = [deal(TreatyKind::OpenBorders, 3, 2)];
        assert!(has_authorized_border_crossing(2, 3, &deals, false, false));
        assert!(!has_authorized_border_crossing(2, 3, &deals, true, false));
    }

    #[test]
    fn alliance_authorises_and_vassal_direction_matters() {
        let alliance = [deal(TreatyKind::DefensiveAlliance, 2, 3)];
        assert!(has_authorized_border_crossing(2, 3, &alliance, true, false));
        let mut vassal = deal(TreatyKind::Vassalization, 2, 3);
        vassal.economy = Some(TreatyEconomy {
            payer_owner_id: PlayerId::new(2),
            receiver_owner_id: PlayerId::new(3),
            money_per_turn: 1.0,
        });
        let deals = [vassal];
        assert!(has_authorized_border_crossing(2, 3, &deals, true, false));
        assert!(!has_authorized_border_crossing(3, 2, &deals, true, false));
    }

    #[test]
    fn detour_threshold_and_cooldown_match_the_web_formulas() {
        assert!(is_detour_significant(10.0, 18.5));
        assert!(!is_detour_significant(10.0, 18.0));
        assert!(is_march_passage_cooldown_active(Some(5), 8, 8));
        assert!(!is_march_passage_cooldown_active(Some(5), 13, 8));
        assert!(!is_march_passage_cooldown_active(Some(20), 10, 8));
        assert!(!is_march_passage_cooldown_active(None, 10, 8));
    }
}
