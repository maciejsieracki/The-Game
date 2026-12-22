//! R-CLAUDE-TURA-AI-D-B2-20261222 (B2a): pure war rules of the AI turn, shared by the core planner
//! (`ai_turn_core`) and its two overlays.
//!
//! Web source (pin `07d2fbd72`):
//! - home defense: `ai.ts` `isHomeDefenseThreatForCity` / `homeDefenderPool` / `assignHomeDefenders`;
//! - flank units: `ai.ts` `isFlankingUnit`;
//! - strength: `ai.ts` `aiUnitCombatStrength` with `siegeAi.ts` `estimateUnitCombatStrength`;
//! - concentration: `army-concentration.ts` `clusterUnitsByProximity`, `isEligibleForArmyConcentration`,
//!   `planArmyConcentration`, `planArmyFrontMerge`.
//!
//! Units are [`RuchJednostka`] (the session adapter). The port has no `seaRaider` / `isGeneral` flags, so
//! those web filters are vacuous here. Unit ids are decimal strings, so web `localeCompare` and `<` both
//! reduce to the plain string order.

use std::collections::{BTreeMap, HashSet, VecDeque};

use crate::domain::ai_turn_attack::unit_record;
use crate::domain::ai_turn_core::{is_civilian, is_scout};
use crate::domain::pathfinding::ruch_jednostek::{hex_distance, RuchJednostka};
use crate::domain::terrain::{city_territory_radius, CityNode};

/// Web `AI_HOME_DEFENSE_VICINITY_HEX` (`ai.ts`).
const HOME_DEFENSE_VICINITY_HEX: f64 = 2.0;
/// Web `ARMY_CONCENTRATION_MIN_UNITS` / `ARMY_CONCENTRATION_RADIUS` (`army-concentration.ts`).
pub const CONCENTRATION_MIN_UNITS: usize = 3;
pub const CONCENTRATION_RADIUS: i64 = 4;
/// Web `DEFAULT_UNIT_HP_BASE` (`siegeAi.ts:75`).
const DEFAULT_UNIT_HP_BASE: f64 = 30.0;

/// Web `isHomeDefenseThreatForCity`: within `territory radius + 2 * 2` of the city.
pub fn is_home_defense_threat(
    enemy_q: i32,
    enemy_r: i32,
    city_q: i32,
    city_r: i32,
    city_pop: u32,
) -> bool {
    let node = CityNode::city(city_q, city_r, f64::from(city_pop));
    let radius = city_territory_radius(&node);
    hex_distance(enemy_q, enemy_r, city_q, city_r) as f64
        <= radius + 2.0 * HOME_DEFENSE_VICINITY_HEX
}

/// Web `homeDefenderPool`: land combat units only.
pub fn home_defender_pool<'a>(units: &[&'a RuchJednostka]) -> Vec<&'a RuchJednostka> {
    units
        .iter()
        .copied()
        .filter(|u| !is_civilian(u) && u.embarked != Some(true))
        .collect()
}

/// Web `nearest`: the first item with the strictly smallest hex distance.
pub fn nearest_unit<'a>(q: i32, r: i32, items: &[&'a RuchJednostka]) -> Option<&'a RuchJednostka> {
    let mut best: Option<&'a RuchJednostka> = None;
    let mut best_dist = i64::MAX;
    for item in items {
        let d = hex_distance(q, r, item.q, item.r);
        if d < best_dist {
            best_dist = d;
            best = Some(item);
        }
    }
    best
}

/// Web `assignHomeDefenders`: threats sorted by distance to the nearest own city (stable), each gets
/// `group_size` nearest free defenders (with movement, not a scout). Result: defender id -> threat.
pub fn assign_home_defenders<'a>(
    threats: &[&'a RuchJednostka],
    pool: &[&RuchJednostka],
    cities: &[(i32, i32)],
    group_size: usize,
) -> BTreeMap<String, &'a RuchJednostka> {
    let mut assignments = BTreeMap::new();
    if threats.is_empty() || cities.is_empty() {
        return assignments;
    }
    let urgency = |u: &RuchJednostka| {
        cities
            .iter()
            .map(|&(q, r)| hex_distance(u.q, u.r, q, r))
            .min()
            .unwrap_or(i64::MAX)
    };
    let mut sorted: Vec<&'a RuchJednostka> = threats.to_vec();
    sorted.sort_by_key(|t| urgency(t));
    let mut used: HashSet<&str> = HashSet::new();
    let wanted = group_size.max(1);
    for threat in sorted {
        for _ in 0..wanted {
            let available: Vec<&RuchJednostka> = pool
                .iter()
                .copied()
                .filter(|u| u.ruch_left > 0.0 && !is_scout(u) && !used.contains(u.id.as_str()))
                .collect();
            let Some(defender) = nearest_unit(threat.q, threat.r, &available) else {
                break;
            };
            used.insert(defender.id.as_str());
            assignments.insert(defender.id.clone(), threat);
        }
    }
    assignments
}

/// Web `isFlankingUnit`: chariots / cavalry, or a `units.json` line role containing "flanka".
pub fn is_flanking_unit(unit: &RuchJednostka) -> bool {
    if unit.category == "rydwan" || unit.category == "konnica" {
        return true;
    }
    unit.type_id
        .as_deref()
        .and_then(unit_record)
        .is_some_and(|rec| rec.rola_linia.to_lowercase().contains("flanka"))
}

/// Web `_unitMaxHealth`: `units.json` `Health`, default 30.
fn unit_max_health(type_id: Option<&str>) -> f64 {
    type_id
        .and_then(unit_record)
        .map(|rec| rec.health as f64)
        .filter(|h| *h > 0.0)
        .unwrap_or(30.0)
}

/// Web `aiUnitCombatStrength(u, data)`; `hp` = `u.hp` (`None` = full health).
pub fn unit_combat_strength(type_id: Option<&str>, hp: Option<f64>) -> f64 {
    let max_hp = unit_max_health(type_id);
    let hp = hp.unwrap_or(max_hp);
    let mut power = 0.0;
    if let Some(rec) = type_id.and_then(unit_record) {
        if hp > 0.0 {
            let attack = rec.melee_attack as f64;
            let defence = rec.melee_defence as f64;
            let charge = rec.charge_bonus.unwrap_or(rec.uderzenie) as f64;
            let armor = rec.armor.unwrap_or(rec.pancerz) as f64;
            let weapon = rec.weapon_damage as f64;
            let hp_scale = (hp / DEFAULT_UNIT_HP_BASE.max(1.0)).max(0.1);
            power = (attack + defence + armor * 0.5 + weapon * 0.5 + charge * 0.25) * hp_scale;
        }
    }
    if power > 0.0 {
        return power;
    }
    if max_hp > 0.0 {
        (hp / max_hp).clamp(0.1, 1.0)
    } else {
        1.0
    }
}

/// Web `compareProximity`: `q`, `r`, id.
fn proximity_order(a: &RuchJednostka, b: &RuchJednostka) -> std::cmp::Ordering {
    a.q.cmp(&b.q)
        .then(a.r.cmp(&b.r))
        .then_with(|| a.id.cmp(&b.id))
}

/// Web `clusterUnitsByProximity`: connected components under "within `radius`", deterministic order.
pub fn cluster_units_by_proximity<'a>(
    items: &[&'a RuchJednostka],
    radius: i64,
) -> Vec<Vec<&'a RuchJednostka>> {
    let mut sorted = items.to_vec();
    sorted.sort_by(|a, b| proximity_order(a, b));
    let mut visited = vec![false; sorted.len()];
    let mut clusters = Vec::new();
    for seed in 0..sorted.len() {
        if visited[seed] {
            continue;
        }
        visited[seed] = true;
        let mut group = Vec::new();
        let mut queue = VecDeque::from([seed]);
        while let Some(index) = queue.pop_front() {
            let current = sorted[index];
            group.push(current);
            for (other, candidate) in sorted.iter().enumerate() {
                if !visited[other]
                    && hex_distance(current.q, current.r, candidate.q, candidate.r) <= radius
                {
                    visited[other] = true;
                    queue.push_back(other);
                }
            }
        }
        group.sort_by(|a, b| proximity_order(a, b));
        clusters.push(group);
    }
    clusters
}

/// Web `isEligibleForArmyConcentration(unit, ownerId)`.
pub fn eligible_for_concentration(unit: &RuchJednostka, owner: i64) -> bool {
    unit.owner_id == owner
        && unit.ruch_left > 0.0
        && !is_civilian(unit)
        && !unit.in_garnizon
        && unit.oblega_city_id.as_deref().is_none_or(str::is_empty)
        && unit.embarked != Some(true)
        && unit.category != "galera"
}

fn eligible_sorted<'a>(
    units: &[&'a RuchJednostka],
    owner: i64,
    excluded: &HashSet<String>,
) -> Vec<&'a RuchJednostka> {
    let mut eligible: Vec<&RuchJednostka> = units
        .iter()
        .copied()
        .filter(|u| !excluded.contains(&u.id) && eligible_for_concentration(u, owner))
        .collect();
    eligible.sort_by(|a, b| proximity_order(a, b));
    eligible
}

/// Web `ArmyConcentrationPlan`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ConcentrationPlan {
    pub rally: (i32, i32),
    pub unit_ids: Vec<String>,
    pub move_unit_ids: Vec<String>,
    pub deferred_unit_ids: Vec<String>,
}

/// Web `planArmyConcentration(ownerId, units, { excludedUnitIds })`.
pub fn plan_army_concentration(
    owner: i64,
    units: &[&RuchJednostka],
    excluded: &HashSet<String>,
) -> Option<ConcentrationPlan> {
    let eligible = eligible_sorted(units, owner, excluded);
    if eligible.len() < CONCENTRATION_MIN_UNITS {
        return None;
    }
    let mut best: Option<(&RuchJednostka, Vec<&RuchJednostka>, i64)> = None;
    for anchor in &eligible {
        let group: Vec<&RuchJednostka> = eligible
            .iter()
            .copied()
            .filter(|u| hex_distance(anchor.q, anchor.r, u.q, u.r) <= CONCENTRATION_RADIUS)
            .collect();
        if group.len() < CONCENTRATION_MIN_UNITS {
            continue;
        }
        let sum: i64 = group
            .iter()
            .map(|u| hex_distance(anchor.q, anchor.r, u.q, u.r))
            .sum();
        let better = best
            .as_ref()
            .is_none_or(|(best_anchor, best_group, best_sum)| {
                group.len() > best_group.len()
                    || (group.len() == best_group.len() && sum < *best_sum)
                    || (group.len() == best_group.len()
                        && sum == *best_sum
                        && proximity_order(anchor, best_anchor).is_lt())
            });
        if better {
            best = Some((anchor, group, sum));
        }
    }
    let (anchor, group, _) = best?;
    let unit_ids: Vec<String> = group.iter().map(|u| u.id.clone()).collect();
    let gathered = group.iter().all(|u| (u.q, u.r) == (anchor.q, anchor.r));
    Some(ConcentrationPlan {
        rally: (anchor.q, anchor.r),
        move_unit_ids: if gathered {
            Vec::new()
        } else {
            group
                .iter()
                .filter(|u| u.id != anchor.id)
                .map(|u| u.id.clone())
                .collect()
        },
        deferred_unit_ids: if gathered {
            Vec::new()
        } else {
            unit_ids.clone()
        },
        unit_ids,
    })
}

/// One march order of the front merge (web `ArmyFrontMergeOrder`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FrontMergeOrder {
    pub unit_id: String,
    pub toward: (i32, i32),
}

struct MergeEntry {
    q: i32,
    r: i32,
    weight: usize,
    unit_ids: Vec<String>,
}

/// JS `Math.round` (halves round towards +inf).
fn js_round(value: f64) -> i32 {
    (value + 0.5).floor() as i32
}

/// Web `planArmyFrontMerge`; `preferred` = `(q, r, weight)` of already known hubs. Every returned order also
/// marks its unit as deferred (web `deferredUnitIds`).
pub fn plan_army_front_merge(
    owner: i64,
    units: &[&RuchJednostka],
    excluded: &HashSet<String>,
    target_cluster_count: usize,
    preferred: Option<(i32, i32, usize)>,
) -> Vec<FrontMergeOrder> {
    let eligible = eligible_sorted(units, owner, excluded);
    let mut entries: Vec<MergeEntry> = cluster_units_by_proximity(&eligible, CONCENTRATION_RADIUS)
        .into_iter()
        .map(|group| {
            let count = group.len() as f64;
            let q = group.iter().map(|u| f64::from(u.q)).sum::<f64>() / count;
            let r = group.iter().map(|u| f64::from(u.r)).sum::<f64>() / count;
            MergeEntry {
                q: js_round(q),
                r: js_round(r),
                weight: group.len(),
                unit_ids: group.iter().map(|u| u.id.clone()).collect(),
            }
        })
        .collect();
    if let Some((q, r, weight)) = preferred {
        entries.push(MergeEntry {
            q,
            r,
            weight,
            unit_ids: Vec::new(),
        });
    }
    let target = target_cluster_count.max(1);
    if entries.len() <= target {
        return Vec::new();
    }
    entries.sort_by(|a, b| {
        b.weight
            .cmp(&a.weight)
            .then(a.q.cmp(&b.q))
            .then(a.r.cmp(&b.r))
    });
    let excess = entries.split_off(target);
    let anchors = entries;
    let mut orders = Vec::new();
    for entry in excess.iter().filter(|e| !e.unit_ids.is_empty()) {
        let mut best = &anchors[0];
        let mut best_dist = hex_distance(entry.q, entry.r, best.q, best.r);
        for anchor in &anchors {
            let d = hex_distance(entry.q, entry.r, anchor.q, anchor.r);
            if d < best_dist || (d == best_dist && (anchor.q, anchor.r) < (best.q, best.r)) {
                best_dist = d;
                best = anchor;
            }
        }
        orders.extend(entry.unit_ids.iter().map(|id| FrontMergeOrder {
            unit_id: id.clone(),
            toward: (best.q, best.r),
        }));
    }
    orders
}

#[cfg(test)]
mod tests {
    use super::*;

    fn unit(id: &str, category: &str, q: i32, r: i32) -> RuchJednostka {
        let mut u = RuchJednostka::new(id, 2, category, q, r);
        u.ruch = 2.0;
        u.ruch_left = 2.0;
        u.type_id = Some("Wojownik".to_owned());
        u
    }

    #[test]
    fn home_threat_radius_follows_city_population() {
        // radius(pop 1) + 4 is the exact boundary.
        let node = CityNode::city(0, 0, 1.0);
        let reach = city_territory_radius(&node) as i32 + 4;
        assert!(is_home_defense_threat(reach, 0, 0, 0, 1));
        assert!(!is_home_defense_threat(reach + 1, 0, 0, 0, 1));
    }

    #[test]
    fn defenders_are_assigned_in_groups_nearest_first() {
        let a = unit("1", "miecznik", 1, 0);
        let b = unit("2", "miecznik", 2, 0);
        let c = unit("3", "miecznik", 9, 0);
        let threat = unit("30", "miecznik", 4, 0);
        let out = assign_home_defenders(&[&threat], &[&a, &b, &c], &[(0, 0)], 2);
        assert_eq!(
            out.keys().map(String::as_str).collect::<Vec<_>>(),
            vec!["1", "2"]
        );
    }

    #[test]
    fn warrior_strength_matches_web_formula() {
        // Wojownik: meleeAttack 4, meleeDefence 4, armor 2, weaponDamage 4, chargeBonus 2, Health 60.
        let expected = (4.0 + 4.0 + 2.0 * 0.5 + 4.0 * 0.5 + 2.0 * 0.25) * (60.0 / 30.0);
        assert_eq!(unit_combat_strength(Some("Wojownik"), None), expected);
        assert_eq!(unit_combat_strength(Some("Nieznany"), Some(15.0)), 0.5);
    }

    #[test]
    fn concentration_needs_three_units_and_picks_the_densest_anchor() {
        let a = unit("1", "miecznik", 0, 0);
        let b = unit("2", "miecznik", 1, 0);
        let c = unit("3", "miecznik", 2, 0);
        assert_eq!(plan_army_concentration(2, &[&a, &b], &HashSet::new()), None);
        let plan = plan_army_concentration(2, &[&a, &b, &c], &HashSet::new()).unwrap();
        assert_eq!(plan.rally, (1, 0));
        assert_eq!(plan.move_unit_ids, vec!["1".to_owned(), "3".to_owned()]);
    }

    #[test]
    fn front_merge_marches_the_small_cluster_to_the_big_one() {
        let a = unit("1", "miecznik", 0, 0);
        let b = unit("2", "miecznik", 1, 0);
        let c = unit("3", "miecznik", 12, 0);
        let orders = plan_army_front_merge(2, &[&a, &b, &c], &HashSet::new(), 1, None);
        assert_eq!(
            orders,
            vec![FrontMergeOrder {
                unit_id: "3".to_owned(),
                toward: (1, 0)
            }]
        );
    }
}
