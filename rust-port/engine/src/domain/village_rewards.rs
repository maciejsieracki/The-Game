//! Nagrody z wiosek neutralnych (goodie huts): czysta logika portu 1:1 z web `gra/src/game/villageRewards.ts`
//! (pin `07d2fbd72`).
//!
//! Scope of this module: pure functions only (no session state, no RNG, no rendering).
//! - `pick_village_reward`            <- `pickVillageReward`            (villageRewards.ts:79-88)
//! - `should_exclude_unit_reward`     <- `shouldExcludeUnitReward`      (villageRewards.ts:113-123)
//! - `village_gold_amount`            <- `villageGoldAmount`            (villageRewards.ts:131-136)
//! - `village_tech_progress`          <- `villageTechProgress`          (villageRewards.ts:139-142)
//! - `village_unit_for_era`           <- `villageUnitForEra`            (villageRewards.ts:147-150)
//! - `find_village_reward_spawn_hex`  <- `findVillageRewardSpawnHex`    (villageRewards.ts:181-228)
//!
//! Applying a reward to session state (treasury, science, unit spawn, removing the village from the map) is in
//! `village_rewards_session.rs` (round 2, player path on a march; round 4: AI movement through `exec_move`, G5).
//! Known gaps (explicit): scouts (G6, auto-exploration is not in the turn loop), the march at end of turn
//! (G7, w porcie wykonywany jest tylko pierwszy odcinek przy rozkazie), awans epoki z nauki (D6-36), hot-seat
//! (second human seat), exclusion of military units on foreign territory (the state has no hex owner),
//! UI message/event. `PlayableGame` reports `villageRewardsEnabled:PARTIAL` with this gap list (playable.rs:510).

use super::pathfinding::{can_unit_occupy_city_hex, CityHexRef};
use std::collections::HashSet;

/// Kategoria nagrody (web `VillageRewardKind`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum VillageRewardKind {
    Zloto,
    Tech,
    Jednostka, // i18n-allow: variant mirrors web VillageRewardKind key
}

/// Wagi kategorii nagrody (web `VILLAGE_REWARD_WEIGHT_*`), suma = 1.
pub const VILLAGE_REWARD_WEIGHT_GOLD: f64 = 0.5;
pub const VILLAGE_REWARD_WEIGHT_TECH: f64 = 0.3;
pub const VILLAGE_REWARD_WEIGHT_UNIT: f64 = 0.2;

/// Gold base range (web `VILLAGE_GOLD_BASE_MIN/MAX`), era 1.
pub const VILLAGE_GOLD_BASE_MIN: i64 = 20;
pub const VILLAGE_GOLD_BASE_MAX: i64 = 50;
/// Gold multiplier per era above 1 (web `VILLAGE_GOLD_ERA_MULT`).
pub const VILLAGE_GOLD_ERA_MULT: f64 = 1.0;
/// Base science progress (web `VILLAGE_TECH_SCIENCE_BASE`).
pub const VILLAGE_TECH_SCIENCE_BASE: f64 = 25.0;
/// Science progress multiplier per era above 1 (web `VILLAGE_TECH_ERA_MULT`).
pub const VILLAGE_TECH_ERA_MULT: f64 = 1.0;
/// Max hex distance of the reward spawn search (web `VILLAGE_REWARD_SPAWN_MAX_RADIUS`).
pub const VILLAGE_REWARD_SPAWN_MAX_RADIUS: i32 = 2;

/// Reward category from a roll in [0,1) (web `pickVillageReward`). `exclude_unit` moves the unit share to gold and
/// tech proportionally (50:30 -> 0.625 / 0.375).
pub fn pick_village_reward(roll: f64, exclude_unit: bool) -> VillageRewardKind {
    let r = roll.clamp(0.0, 0.999_999_999);
    if exclude_unit {
        let gold_share =
            VILLAGE_REWARD_WEIGHT_GOLD / (VILLAGE_REWARD_WEIGHT_GOLD + VILLAGE_REWARD_WEIGHT_TECH);
        return if r < gold_share {
            VillageRewardKind::Zloto
        } else {
            VillageRewardKind::Tech
        };
    }
    if r < VILLAGE_REWARD_WEIGHT_GOLD {
        VillageRewardKind::Zloto
    } else if r < VILLAGE_REWARD_WEIGHT_GOLD + VILLAGE_REWARD_WEIGHT_TECH {
        VillageRewardKind::Tech
    } else {
        VillageRewardKind::Jednostka // i18n-allow: variant mirrors web VillageRewardKind key
    }
}

/// Input of web `shouldExcludeUnitReward`: a MILITARY unit does not spawn on foreign territory.
/// `spawn_hex_owner_id` = `None` means unowned terrain (no exclusion).
pub fn should_exclude_unit_reward(
    has_spawn_hex: bool,
    spawn_hex_owner_id: Option<i64>,
    player_owner_id: i64,
    reward_unit_is_military: bool,
) -> bool {
    if !has_spawn_hex || !reward_unit_is_military {
        return false;
    }
    match spawn_hex_owner_id {
        None => false,
        Some(owner) => owner != player_owner_id,
    }
}

/// Gold amount (web `villageGoldAmount`). `rand` returns a value in [0,1) (web `Math.random`).
pub fn village_gold_amount(era: i64, mut rand: impl FnMut() -> f64) -> i64 {
    let e = era.max(1);
    let span = VILLAGE_GOLD_BASE_MAX - VILLAGE_GOLD_BASE_MIN + 1;
    let base = VILLAGE_GOLD_BASE_MIN + (rand() * span as f64).floor() as i64;
    (base as f64 * (1.0 + (e - 1) as f64 * VILLAGE_GOLD_ERA_MULT)).round() as i64
}

/// Science progress (web `villageTechProgress`).
pub fn village_tech_progress(era: i64) -> i64 {
    let e = era.max(1);
    (VILLAGE_TECH_SCIENCE_BASE * (1.0 + (e - 1) as f64 * VILLAGE_TECH_ERA_MULT)).round() as i64
}

/// Reward unit type for an era (web `villageUnitForEra`, `VILLAGE_UNIT_BY_ERA`); `None` -> gold fallback.
pub fn village_unit_for_era(era: i64) -> Option<&'static str> {
    match era.max(1) {
        1 => Some("Zwiadowca"),
        2 => Some("Włócznik"), // i18n-allow: unit type id from game data (units.json)
        _ => None,
    }
}

/// Unit seen by the spawn search (web `RuntimeUnit`, only the fields the rule uses).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SpawnUnit {
    pub owner_id: i64,
    pub q: i32,
    pub r: i32,
    pub in_garnizon: bool,
}

/// Input of web `VillageRewardSpawnInput`. `is_passable` and `explored` are injected (web: `isHexPassableForUnit`,
/// `exploredHexes`).
pub struct VillageRewardSpawnInput<'a, P: Fn(i32, i32) -> bool> {
    pub hut_q: i32,
    pub hut_r: i32,
    pub owner_id: i64,
    pub units: &'a [SpawnUnit],
    pub cities: &'a [CityHexRef],
    pub is_passable: P,
    pub explored: &'a HashSet<(i32, i32)>,
    pub max_radius: Option<i32>,
    pub stack_limit: Option<usize>,
}

/// Reward unit spawn hex (web `findVillageRewardSpawnHex`). Order: closer to the hut -> explored ->
/// (q, r). Rejects: impassable, occupied (except the garrison), foreign city, stack limit exceeded.
pub fn find_village_reward_spawn_hex<P: Fn(i32, i32) -> bool>(
    input: &VillageRewardSpawnInput<'_, P>,
) -> Option<(i32, i32)> {
    let max_radius = input.max_radius.unwrap_or(VILLAGE_REWARD_SPAWN_MAX_RADIUS);
    let mut visited: HashSet<(i32, i32)> = HashSet::new();
    visited.insert((input.hut_q, input.hut_r));
    let mut ring: Vec<(i32, i32)> = vec![(input.hut_q, input.hut_r)];
    // (dist, explored, q, r)
    let mut candidates: Vec<(i32, bool, i32, i32)> = Vec::new();

    for dist in 1..=max_radius {
        let mut next_ring: Vec<(i32, i32)> = Vec::new();
        for &(cq, cr) in &ring {
            for (nq, nr) in hex_neighbors(cq, cr) {
                if !visited.insert((nq, nr)) {
                    continue;
                }
                next_ring.push((nq, nr));
                if !(input.is_passable)(nq, nr) {
                    continue;
                }
                if !can_unit_occupy_city_hex(input.owner_id, nq, nr, input.cities) {
                    continue;
                }
                let occupied = input
                    .units
                    .iter()
                    .any(|u| u.q == nq && u.r == nr && !u.in_garnizon);
                if occupied {
                    continue;
                }
                if let Some(limit) = input.stack_limit {
                    let stacked = input
                        .units
                        .iter()
                        .filter(|u| u.owner_id == input.owner_id && u.q == nq && u.r == nr)
                        .count();
                    if stacked >= limit {
                        continue;
                    }
                }
                let explored = input.explored.contains(&(nq, nr));
                candidates.push((dist, explored, nq, nr));
            }
        }
        ring = next_ring;
    }

    // Web sortuje: dist asc, odkryty przed nieodkrytym, potem q, potem r.
    candidates.sort_by(|a, b| {
        a.0.cmp(&b.0)
            .then_with(|| b.1.cmp(&a.1))
            .then_with(|| a.2.cmp(&b.2))
            .then_with(|| a.3.cmp(&b.3))
    });
    candidates.first().map(|&(_, _, q, r)| (q, r))
}

/// Neighbours of a hex, same axis pair as web `hexNeighborCoords`.
fn hex_neighbors(q: i32, r: i32) -> [(i32, i32); 6] {
    [
        (q + 1, r),
        (q + 1, r - 1),
        (q, r - 1),
        (q - 1, r),
        (q - 1, r + 1),
        (q, r + 1),
    ]
}
