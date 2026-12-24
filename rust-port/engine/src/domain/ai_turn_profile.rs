//! R-CLAUDE-TURA-AI-D-B-20261222 (B1): civilization AI profile, power rank and power map for the AI turn.
//!
//! Web source (pin `07d2fbd72`): the options `main.ts` hands to `decideAITurn` that the earlier parts (A..D-A)
//! left undefined - `civAiProfile` (`main.ts:41042`, `civAiMatrixProfileForOwner` `main.ts:9855`),
//! `powerRank` (`main.ts:40941` -> `computeAbsolutePowerRank`, `power-ranking.ts`) and `powerOfOwner`
//! (`main.ts:41054`, the `objectivePowerByOwner` cache), plus the pure helpers the planner applies to them:
//! `aiProductionScoreBoosts` (`ai-production-priorities.ts`), `aiFoundingWorkReserve` /
//! `aiTreasuryPracaForFounding` / `aiBypassClusterConsolidation` / `aiPowerGoalFoundingInterval` /
//! `aiClusterOutsidePenalty` (`ai-expansion.ts`).
//!
//! ## What the planner reads (`ai_turn_core`)
//! - `chooseCityProduction` (`ai.ts:1973-1980`): panel boosts `(priority - 5) * 15` on the military / economy /
//!   science score, and `+40` economy every third turn while `powerRank > 1` outside the major early game;
//! - `planCityFounding` (`ai.ts:3194`): the Work reserve `max(0, 10 - 2 * expansiveness)` kept after the founding cost;
//! - `findCityFoundingHex` (`ai.ts:5832`): hex score scale `1 + 0.1 * expansiveness` and `+25` on the power-goal
//!   turns (`turn % interval == 0` with `powerRank > 1`);
//! - `decideAITurnCore` step 4 (`ai.ts:3867`, `4516`, `4613`): `conquestInclination >= 4` skips the home patrol and
//!   adds `0.3` to the weak-target weight; the march target weighs a city by `powerOfOwner(city owner)`.
//!
//! ## Deviations (documented, not parity)
//! 1. The power map is computed once per AI phase (web: the `objectivePowerByOwner` cache, refreshed outside the AI
//!    loop), from the same producers as the war phase / victory check (`power_raw_for_owner`). When the power inputs
//!    cannot be built (`Err`), the phase runs without `powerRank`/`powerOfOwner` (web fallbacks: rank 1, population).
//! 2. City-state owners are recognised by `start_plan.simplified_diplomacy_owners` and `typ_city_copy_owners`;
//!    the per-city `startCityState` flag (web `ownerCityStateOpts().cities`) does not exist in the session state.
//! 3. The civilization key is `PlayablePlayer.civilization` (the `ikonaId` of the civ, like web `civKeyForOwnerId`);
//!    an owner whose key has no matrix row gets no profile (web: `undefined`).

use std::cell::RefCell;
use std::collections::{BTreeMap, HashSet};

use crate::domain::ai_home_war::HomeWarMemory;
use crate::domain::ai_march_guard::AiMarchGuard;
use crate::domain::ai_turn_core::owner_epoch;
use crate::domain::ai_turn_purchase::owner_difficulty;
use crate::domain::brake_power::objective_power_for_owner;
use crate::domain::civ_matrix::ai_data::{
    civ_ai_profile_for, civ_ai_profile_for_typ, embedded_sources, CivGameData,
};
use crate::domain::civ_matrix::CivMatrixDifficulty;
use crate::domain::dto_bridge::engine_territory_nodes;
use crate::domain::playable::PlayableState;
use crate::domain::state::p6_6b::display_names::{is_owner_cluster_city_state, OwnerCityStateOpts};
use crate::domain::territory::TerritoryNode;
use crate::domain::turn_war_inputs::{power_raw_for_owner, production_config};
use crate::domain::types::Difficulty;
use crate::domain::PlayerId;

/// Web `AITurnOpts.civAiProfile` (`ai.ts:558`): the five fields the planner reads, on the matrix scale 0..10.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AiCivProfile {
    pub expansiveness: f64,
    pub conquest_inclination: f64,
    pub military_priority: f64,
    pub economy_priority: f64,
    pub science_priority: f64,
}

/// Production score additions per category (web `aiProductionScoreBoosts` result).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ProductionScoreBoosts {
    pub military: f64,
    pub economy: f64,
    pub science: f64,
}

/// Web `aiPanelPriorityDelta`: neutral at 5.
pub fn panel_priority_delta(priority: f64) -> f64 {
    (priority - 5.0) * 15.0
}

/// Web `aiProductionScoreBoosts(profile?)`: a missing profile (or priority) is neutral (5).
pub fn production_score_boosts(profile: Option<&AiCivProfile>) -> ProductionScoreBoosts {
    ProductionScoreBoosts {
        military: panel_priority_delta(profile.map_or(5.0, |p| p.military_priority)),
        economy: panel_priority_delta(profile.map_or(5.0, |p| p.economy_priority)),
        science: panel_priority_delta(profile.map_or(5.0, |p| p.science_priority)),
    }
}

/// Web `FOUNDING_WORK_RESERVE_BASE` (`ai-expansion.ts:12`).
const FOUNDING_WORK_RESERVE_BASE: f64 = 10.0;
/// Web `EKSPANSJA_KLASTR_BYPASS` (`ai-expansion.ts:8`).
const CLUSTER_BYPASS_THRESHOLD: f64 = 4.0;

/// Web `aiFoundingWorkReserve`.
pub fn founding_work_reserve(expansiveness: f64) -> f64 {
    (FOUNDING_WORK_RESERVE_BASE - expansiveness * 2.0).max(0.0)
}

/// Web `aiTreasuryPracaForFounding`.
pub fn treasury_praca_for_founding(treasury_praca: f64, expansiveness: f64) -> f64 {
    treasury_praca - founding_work_reserve(expansiveness)
}

/// Web `aiBypassClusterConsolidation` (`ai-expansion.ts:27`). The port has no cluster targets yet, so the planner
/// does not call it; kept as the tested building block for the cluster step.
pub fn bypass_cluster_consolidation(expansiveness: f64) -> bool {
    expansiveness >= CLUSTER_BYPASS_THRESHOLD
}

/// Web `aiPowerGoalFoundingInterval`.
pub fn power_goal_founding_interval(expansiveness: f64) -> u32 {
    if expansiveness >= 5.0 {
        2
    } else if expansiveness >= 3.0 {
        3
    } else {
        4
    }
}

/// Web `aiClusterOutsidePenalty` (used with a cluster centre, absent in the port; tested building block).
pub fn cluster_outside_penalty(expansiveness: f64) -> f64 {
    (20.0 - expansiveness * 4.0).max(0.0)
}

/// Result of [`compute_absolute_power_rank`] (web `AbsolutePowerRank`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AbsolutePowerRank {
    /// 1 = strongest among all eligible civilizations.
    pub rank: u32,
    /// Number of eligible civilizations considered.
    pub total: u32,
}

/// Web `filterOwnersForPowerRanking` with `showAllCivs = true` (`power-ranking.ts:22`): every owner id except the
/// city-state owners; `owner_id <= 0` (the web human) is always kept.
pub fn owners_for_power_ranking(
    owner_ids: &[i64],
    city_state_opts: Option<&OwnerCityStateOpts<'_>>,
) -> Vec<i64> {
    owner_ids
        .iter()
        .copied()
        .filter(|&oid| oid == 0 || !is_owner_cluster_city_state(oid, city_state_opts))
        .collect()
}

/// Web `computeAbsolutePowerRank(ownerId, allOwnerIds, powerOf, { cityStateOpts })` (`power-ranking.ts:55`).
pub fn compute_absolute_power_rank(
    owner_id: i64,
    all_owner_ids: &[i64],
    power_of: &dyn Fn(i64) -> f64,
    city_state_opts: Option<&OwnerCityStateOpts<'_>>,
) -> AbsolutePowerRank {
    let eligible = owners_for_power_ranking(all_owner_ids, city_state_opts);
    let powers: Vec<(i64, f64)> = eligible.iter().map(|&oid| (oid, power_of(oid))).collect();
    let mine = powers
        .iter()
        .find(|(oid, _)| *oid == owner_id)
        .map_or_else(|| power_of(owner_id), |(_, p)| *p);
    let better = powers
        .iter()
        .filter(|(oid, power)| *oid != owner_id && *power > mine)
        .count();
    AbsolutePowerRank {
        rank: u32::try_from(better).unwrap_or(u32::MAX) + 1,
        total: u32::try_from(powers.len()).unwrap_or(u32::MAX),
    }
}

/// Web `civAiMatrixProfileForOwner(ownerId, difficulty)` (`main.ts:9855`) -> the five planner fields.
pub fn owner_ai_profile(state: &PlayableState, owner: PlayerId) -> Option<AiCivProfile> {
    let civ_key = state
        .players
        .iter()
        .find(|p| p.id == owner)
        .map(|p| p.civilization.as_str())?;
    let difficulty = match owner_difficulty(state, owner) {
        Difficulty::Easy => CivMatrixDifficulty::Easy,
        Difficulty::Normal => CivMatrixDifficulty::Normal,
        Difficulty::Hard => CivMatrixDifficulty::Hard,
    };
    let sources = embedded_sources();
    let data = CivGameData::default();
    // Web `civAiProfileForTyp(civKey)`; a display name (older saves) resolves through the Excel name instead.
    let profile = civ_ai_profile_for_typ(&sources, &data, civ_key, difficulty)
        .or_else(|| civ_ai_profile_for(&sources, &data, civ_key, difficulty))?;
    Some(AiCivProfile {
        expansiveness: profile.ekspansywnosc,
        conquest_inclination: profile.sklonnosc_do_podboju,
        military_priority: profile.priorytet_militarny,
        economy_priority: profile.priorytet_ekonomia,
        science_priority: profile.priorytet_nauka,
    })
}

/// Web `peacefulArchetypeForOwner(ownerId)` (main.ts:23751): `resolveDiplomacyCivBias(...).peaceful`.
/// Z profilu macierzy: `agresywnosc <= 3 && sklonnosc_do_podboju <= 2` (ai.ts `resolveDiplomacyCivBias`, gdy
/// `agresywnoscRaw` podane). Brak profilu (gracz, nieznana cywilizacja) = false.
pub fn peaceful_archetype_for_owner(state: &PlayableState, owner: PlayerId) -> bool {
    let Some(civ_key) = state
        .players
        .iter()
        .find(|p| p.id == owner)
        .map(|p| p.civilization.as_str())
    else {
        return false;
    };
    let difficulty = match owner_difficulty(state, owner) {
        Difficulty::Easy => CivMatrixDifficulty::Easy,
        Difficulty::Normal => CivMatrixDifficulty::Normal,
        Difficulty::Hard => CivMatrixDifficulty::Hard,
    };
    let sources = embedded_sources();
    let data = CivGameData::default();
    civ_ai_profile_for_typ(&sources, &data, civ_key, difficulty)
        .or_else(|| civ_ai_profile_for(&sources, &data, civ_key, difficulty))
        .is_some_and(|p| p.agresywnosc <= 3.0 && p.sklonnosc_do_podboju <= 2.0)
}

/// Objective power of every owner of the session (players and city owners), Rust owner ids. `None` when the power
/// producers fail (deviation 1).
pub fn objective_power_by_owner(state: &PlayableState) -> Option<BTreeMap<i64, f64>> {
    let config = production_config(state).ok()?;
    let mut ids: Vec<i64> = state
        .players
        .iter()
        .map(|p| i64::try_from(p.id.get()).unwrap_or(i64::MAX))
        .chain(
            state
                .cities
                .iter()
                .map(|c| i64::try_from(c.owner_id.get()).unwrap_or(i64::MAX)),
        )
        .collect();
    ids.sort_unstable();
    ids.dedup();
    let mut powers = BTreeMap::new();
    for id in ids {
        let epoch = owner_epoch(state, PlayerId::new(u64::try_from(id).ok()?));
        let raw = power_raw_for_owner(state, id, epoch).ok()?;
        let power = objective_power_for_owner(
            &raw,
            &config.power.coeffs,
            config.power.battle,
            &config.power.military,
        )
        .ok()?;
        powers.insert(id, power);
    }
    Some(powers)
}

/// Per-owner options of one AI decision (web `AITurnOpts` fields added by B1). `Default` = every field absent,
/// the behaviour of the earlier parts and of the web vectors generated without these options.
#[derive(Default)]
pub struct AiTurnOpts {
    pub civ_profile: Option<AiCivProfile>,
    /// Web `powerRank`; `None` reads as 1 (web `opts.powerRank ?? 1`).
    pub power_rank: Option<u32>,
    /// Web `powerOfOwner` as a lookup table (missing owner = 0, web `?.power ?? 0`).
    pub power_of_owner: Option<BTreeMap<i64, f64>>,
    /// Web `marchGuard` (set only while the owner is at war with a civilization).
    pub march_guard: Option<AiMarchGuard>,
    /// Web `territoryNodes` (`buildAllTerritoryNodes`); `None` = radius around own cities.
    pub territory_nodes: Option<Vec<TerritoryNode>>,
    /// Home-war hysteresis of this owner (web module memory `memoryByOwner`); the planner updates it in
    /// place and the caller stores it. `None` = stateless (web `currentTurn === undefined`).
    pub home_war_memory: Option<RefCell<HomeWarMemory>>,
}

impl AiTurnOpts {
    /// Web `opts.powerOfOwner(ownerId)`: the table value, 0 for an unknown owner; `None` without a table.
    pub fn power_of(&self, owner_id: i64) -> Option<f64> {
        self.power_of_owner
            .as_ref()
            .map(|map| map.get(&owner_id).copied().unwrap_or(0.0))
    }
}

/// Phase-level inputs computed once per AI phase and shared by every owner decision.
pub struct AiPhaseInputs {
    pub power: Option<BTreeMap<i64, f64>>,
    pub ai_owners: Vec<PlayerId>,
    simplified: HashSet<i64>,
    typ_copy: HashSet<i64>,
}

impl AiPhaseInputs {
    pub fn new(state: &PlayableState, ai_owners: &[PlayerId]) -> Self {
        let to_set = |owners: &[PlayerId]| -> HashSet<i64> {
            owners
                .iter()
                .map(|o| i64::try_from(o.get()).unwrap_or(i64::MAX))
                .collect()
        };
        let (simplified, typ_copy) = state.start_plan.as_ref().map_or_else(
            || (HashSet::new(), HashSet::new()),
            |plan| {
                (
                    to_set(&plan.simplified_diplomacy_owners),
                    to_set(&plan.typ_city_copy_owners),
                )
            },
        );
        Self {
            power: objective_power_by_owner(state),
            ai_owners: ai_owners.to_vec(),
            simplified,
            typ_copy,
        }
    }

    /// Web `computeAbsolutePowerRank(ownerId, aiOwnerList, power, { cityStateOpts })` (`main.ts:40941`).
    pub fn power_rank(&self, owner: PlayerId) -> Option<u32> {
        let power = self.power.as_ref()?;
        let opts = OwnerCityStateOpts {
            simplified_owners: Some(&self.simplified),
            typ_copy_owners: Some(&self.typ_copy),
            cities: None,
        };
        let ids: Vec<i64> = self
            .ai_owners
            .iter()
            .map(|o| i64::try_from(o.get()).unwrap_or(i64::MAX))
            .collect();
        let owner_id = i64::try_from(owner.get()).unwrap_or(i64::MAX);
        let power_of = |oid: i64| power.get(&oid).copied().unwrap_or(0.0);
        Some(compute_absolute_power_rank(owner_id, &ids, &power_of, Some(&opts)).rank)
    }

    /// Options for one owner decision, with the guard attached when the owner is at war with a civilization.
    pub fn opts_for(&self, state: &PlayableState, owner: PlayerId) -> AiTurnOpts {
        AiTurnOpts {
            civ_profile: owner_ai_profile(state, owner),
            power_rank: self.power_rank(owner),
            power_of_owner: self.power.clone(),
            march_guard: AiMarchGuard::for_owner(state, owner),
            territory_nodes: engine_territory_nodes(state).ok(),
            home_war_memory: Some(RefCell::new(
                state
                    .stores
                    .ai_home_war_memory_by_owner
                    .get(&owner.get())
                    .cloned()
                    .unwrap_or_default(),
            )),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn neutral_profile_has_no_boost() {
        let boosts = production_score_boosts(None);
        assert_eq!(boosts.military, 0.0);
        assert_eq!(boosts.economy, 0.0);
        assert_eq!(boosts.science, 0.0);
    }

    #[test]
    fn panel_delta_is_fifteen_per_point() {
        let profile = AiCivProfile {
            expansiveness: 0.0,
            conquest_inclination: 2.0,
            military_priority: 9.0,
            economy_priority: 2.0,
            science_priority: 5.0,
        };
        let boosts = production_score_boosts(Some(&profile));
        assert_eq!(boosts.military, 60.0);
        assert_eq!(boosts.economy, -45.0);
        assert_eq!(boosts.science, 0.0);
    }

    #[test]
    fn founding_reserve_shrinks_with_expansiveness() {
        assert_eq!(founding_work_reserve(0.0), 10.0);
        assert_eq!(founding_work_reserve(3.0), 4.0);
        assert_eq!(founding_work_reserve(7.0), 0.0);
        assert_eq!(treasury_praca_for_founding(26.0, 3.0), 22.0);
    }

    #[test]
    fn power_goal_interval_steps() {
        assert_eq!(power_goal_founding_interval(0.0), 4);
        assert_eq!(power_goal_founding_interval(3.0), 3);
        assert_eq!(power_goal_founding_interval(5.0), 2);
    }

    #[test]
    fn rank_counts_stronger_civilizations() {
        let power = |oid: i64| match oid {
            2 => 10.0,
            3 => 30.0,
            4 => 20.0,
            _ => 0.0,
        };
        let rank = compute_absolute_power_rank(2, &[2, 3, 4], &power, None);
        assert_eq!(rank, AbsolutePowerRank { rank: 3, total: 3 });
        let rank = compute_absolute_power_rank(3, &[2, 3, 4], &power, None);
        assert_eq!(rank.rank, 1);
    }

    #[test]
    fn rank_skips_city_states() {
        let power = |oid: i64| if oid == 9 { 99.0 } else { 5.0 };
        let simplified: HashSet<i64> = [9_i64].into_iter().collect();
        let opts = OwnerCityStateOpts {
            simplified_owners: Some(&simplified),
            typ_copy_owners: None,
            cities: None,
        };
        let rank = compute_absolute_power_rank(2, &[2, 3, 9], &power, Some(&opts));
        assert_eq!(rank, AbsolutePowerRank { rank: 1, total: 2 });
    }
}
