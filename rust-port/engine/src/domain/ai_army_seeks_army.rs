//! R-CLAUDE-TURA-AI-D-B2-20261222 (B2a): port of web `ai-war-army-seeks-army.ts` (pin `07d2fbd72`,
//! `planArmySeeksArmy`): at war the strongest own army goes for the strongest enemy army first.
//!
//! Unit ids are decimal strings compared exactly like the web `a.id < b.id`. The port has no AI fog, so
//! every enemy combat unit counts as visible.

use std::collections::HashSet;

use crate::domain::pathfinding::ruch_jednostek::{hex_distance, RuchJednostka};

/// Web `SeekParams` (`ai-params.json`, `ai_wojna_armia_szuka_armii_*`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SeekParams {
    pub reach_moves: f64,
    pub min_ratio: f64,
    pub cluster_link: f64,
    pub reach_slack: f64,
    /// Movement of a unit without its own `ruch`.
    pub default_move: f64,
}

/// Web `SeekOrder`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SeekOrder {
    Attack {
        unit_id: String,
        target_unit_id: String,
    },
    Approach {
        unit_id: String,
        to: (i32, i32),
    },
}

impl SeekOrder {
    pub fn unit_id(&self) -> &str {
        match self {
            Self::Attack { unit_id, .. } | Self::Approach { unit_id, .. } => unit_id,
        }
    }
}

/// Web `clusters`: components under "within `link`", depth-first in id order.
fn clusters<'a>(units: &[&'a RuchJednostka], link: f64) -> Vec<Vec<&'a RuchJednostka>> {
    let mut sorted = units.to_vec();
    sorted.sort_by(|a, b| a.id.cmp(&b.id));
    let mut seen: HashSet<&str> = HashSet::new();
    let mut out = Vec::new();
    for &seed in &sorted {
        if !seen.insert(seed.id.as_str()) {
            continue;
        }
        let mut component = Vec::new();
        let mut stack = vec![seed];
        while let Some(current) = stack.pop() {
            component.push(current);
            for &other in &sorted {
                if !seen.contains(other.id.as_str())
                    && hex_distance(current.q, current.r, other.q, other.r) as f64 <= link
                {
                    seen.insert(other.id.as_str());
                    stack.push(other);
                }
            }
        }
        out.push(component);
    }
    out
}

/// Web `strongest`: highest total strength, ties (1e-9) by the lowest member id.
fn strongest<'a>(
    groups: Vec<Vec<&'a RuchJednostka>>,
    strength_of: &dyn Fn(&RuchJednostka) -> f64,
) -> Option<(Vec<&'a RuchJednostka>, f64)> {
    let min_id = |c: &[&RuchJednostka]| c.iter().map(|u| u.id.clone()).min();
    let mut best: Option<(Vec<&'a RuchJednostka>, f64)> = None;
    for group in groups {
        let strength: f64 = group.iter().map(|u| strength_of(u)).sum();
        let better = best.as_ref().is_none_or(|(members, total)| {
            strength > total + 1e-9
                || ((strength - total).abs() <= 1e-9 && min_id(&group) < min_id(members))
        });
        if better {
            best = Some((group, strength));
        }
    }
    best
}

/// Web `planArmySeeksArmy`: `my_army` excludes city garrisons, `locked` units already attack.
pub fn plan_army_seeks_army(
    my_army: &[&RuchJednostka],
    enemies: &[&RuchJednostka],
    locked: &HashSet<String>,
    strength_of: &dyn Fn(&RuchJednostka) -> f64,
    params: SeekParams,
) -> Vec<SeekOrder> {
    let Some((mine, mine_strength)) =
        strongest(clusters(my_army, params.cluster_link), strength_of)
    else {
        return Vec::new();
    };
    let Some((foe, foe_strength)) = strongest(clusters(enemies, params.cluster_link), strength_of)
    else {
        return Vec::new();
    };
    let distance = mine
        .iter()
        .flat_map(|u| foe.iter().map(|e| hex_distance(u.q, u.r, e.q, e.r)))
        .min()
        .unwrap_or(i64::MAX);
    let slowest = mine
        .iter()
        .map(|u| {
            let ruch = if u.ruch.is_nan() {
                params.default_move
            } else {
                u.ruch
            };
            ruch.max(1.0)
        })
        .fold(f64::INFINITY, f64::min)
        .max(1.0);
    if distance as f64 > params.reach_moves * slowest + params.reach_slack {
        return Vec::new();
    }
    if foe_strength <= 0.0 || mine_strength / foe_strength < params.min_ratio {
        return Vec::new();
    }
    let mut ordered = mine;
    ordered.sort_by(|a, b| a.id.cmp(&b.id));
    let mut orders = Vec::new();
    for unit in ordered {
        if locked.contains(&unit.id) {
            continue;
        }
        // Weakest enemy in reach (then id), else close on the nearest enemy of that army.
        let target = foe
            .iter()
            .filter(|e| unit.embarked != Some(true) && hex_distance(unit.q, unit.r, e.q, e.r) == 1)
            .min_by(|a, b| {
                strength_of(a)
                    .total_cmp(&strength_of(b))
                    .then_with(|| a.id.cmp(&b.id))
            });
        if let Some(enemy) = target {
            orders.push(SeekOrder::Attack {
                unit_id: unit.id.clone(),
                target_unit_id: enemy.id.clone(),
            });
            continue;
        }
        if let Some(near) = foe
            .iter()
            .min_by_key(|e| (hex_distance(unit.q, unit.r, e.q, e.r), e.id.clone()))
        {
            orders.push(SeekOrder::Approach {
                unit_id: unit.id.clone(),
                to: (near.q, near.r),
            });
        }
    }
    orders
}

#[cfg(test)]
mod tests {
    use super::*;

    const PARAMS: SeekParams = SeekParams {
        reach_moves: 3.0,
        min_ratio: 0.8,
        cluster_link: 3.0,
        reach_slack: 1.0,
        default_move: 2.0,
    };

    fn unit(id: &str, q: i32) -> RuchJednostka {
        let mut u = RuchJednostka::new(id, 2, "miecznik", q, 0);
        u.ruch = 2.0;
        u
    }

    #[test]
    fn strong_army_in_reach_attacks_and_approaches() {
        let (a, b, e) = (unit("1", 0), unit("2", 6), unit("9", 7));
        let orders = plan_army_seeks_army(&[&b, &a], &[&e], &HashSet::new(), &|_| 1.0, PARAMS);
        // Unit 1 is a separate (equally strong) cluster; the tie goes to the lowest id.
        assert_eq!(
            orders,
            vec![SeekOrder::Approach {
                unit_id: "1".to_owned(),
                to: (7, 0)
            }]
        );
        let adjacent = plan_army_seeks_army(&[&b], &[&e], &HashSet::new(), &|_| 1.0, PARAMS);
        assert_eq!(
            adjacent,
            vec![SeekOrder::Attack {
                unit_id: "2".to_owned(),
                target_unit_id: "9".to_owned()
            }]
        );
    }

    #[test]
    fn too_weak_or_out_of_reach_gives_no_orders() {
        let (a, e, far) = (unit("1", 0), unit("9", 4), unit("8", 8));
        let weak = |u: &RuchJednostka| if u.id == "1" { 0.5 } else { 1.0 };
        assert!(plan_army_seeks_army(&[&a], &[&e], &HashSet::new(), &weak, PARAMS).is_empty());
        assert!(plan_army_seeks_army(&[&a], &[&far], &HashSet::new(), &|_| 1.0, PARAMS).is_empty());
    }
}
