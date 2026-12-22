//! R-CLAUDE-TURA-AI-D-B2-20261222 (B2a): port of web `ai-war-home-defense.ts` (pin `07d2fbd72`,
//! `planHomeWar`): defend own territory and recapture lost cities before conquering foreign ones.
//!
//! Order of precedence: S1 (invaders nearest to a founded city) -> S2 (recapture) -> S3 (invaders nearest
//! to a conquered city) -> the core offensive (untouched units). The planner is pure; the hysteresis memory
//! is passed in by the caller ([`HomeWarMemory`], web module-level `memoryByOwner`).
//!
//! Unit ids are decimal strings and city ids are compared as their decimal strings, exactly like the web
//! `a.id < b.id`.

use std::collections::{BTreeMap, BTreeSet, HashSet};

use serde::{Deserialize, Serialize};

use crate::domain::pathfinding::ruch_jednostek::{hex_distance, RuchJednostka};
use crate::domain::war_city_founder::{city_founder_id, is_city_lost_of};

const ATTACK_RATIO_ENTER: f64 = 0.8;
const ATTACK_RATIO_LEAVE: f64 = 0.6;
const MIN_COMMIT_TURNS: u32 = 3;
const MAX_HOLD_TURNS: u32 = 12;
const SMALL_THREAT_SHARE: f64 = 0.25;
const DETACH_MARGIN: f64 = 1.25;
const PRESENT_RADIUS: i64 = 8;
const CLUSTER_LINK: i64 = 3;
const RECAPTURE_MAX_AGE: u32 = 60;
const RECAPTURE_RATIO_ENTER: f64 = 1.0;
const RECAPTURE_RATIO_LEAVE: f64 = 0.8;

/// Defense mode against one enemy owner and threat class.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DefenseMode {
    Attack,
    Hold,
    Released,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModeMemory {
    pub mode: DefenseMode,
    pub since: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecaptureMemory {
    pub city_id: u64,
    pub go: bool,
    pub since: u32,
}

/// Web `HomeWarMemory` (hysteresis of one AI owner).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HomeWarMemory {
    #[serde(default)]
    pub last_turn: u32,
    /// Key `"{enemyOwner}|S1"` / `"{enemyOwner}|S3"`.
    #[serde(default)]
    pub defense: BTreeMap<String, ModeMemory>,
    #[serde(default)]
    pub recapture: Option<RecaptureMemory>,
    /// First turn each lost city was seen as lost.
    #[serde(default)]
    pub lost_seen: BTreeMap<u64, u32>,
}

/// City as seen by the planner (web `HomeWarCity`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HomeWarCity {
    pub id: u64,
    pub q: i32,
    pub r: i32,
    pub owner_id: i64,
    pub captured_from: Option<i64>,
    /// Web `City.foundedBy` (`PlayableState::founded_by_city`).
    pub founded_by: Option<i64>,
}

impl HomeWarCity {
    fn key(&self) -> String {
        self.id.to_string()
    }

    /// Web `cityFounderId`. A captured city without a recorded founder counts as `foundedByOwner === false`
    /// (unknown founder): the usual case of a save made before founders were stored.
    fn founder(&self) -> Option<i64> {
        city_founder_id(
            self.owner_id,
            self.founded_by,
            self.captured_from.map(|_| false),
        )
    }

    /// Web `isCityLostOf`: the founder, or the previous owner when the founder is unknown.
    pub fn is_lost_of(&self, owner: i64) -> bool {
        is_city_lost_of(self.owner_id, self.founded_by, self.captured_from, owner)
    }
}

/// Web `HomeWarOrder`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HomeWarOrder {
    Attack {
        unit_id: String,
        target_unit_id: String,
    },
    Approach {
        unit_id: String,
        to: (i32, i32),
        /// The destination is a city to take (web `targetCityId`).
        takes_city: bool,
    },
    Hold {
        unit_id: String,
        to: (i32, i32),
    },
}

/// Web `HomeWarInput`.
pub struct HomeWarInput<'a> {
    pub owner: i64,
    pub turn: u32,
    pub all_units: &'a [&'a RuchJednostka],
    /// Own field units (not civilian, not scout), any movement left.
    pub my_units: &'a [&'a RuchJednostka],
    pub my_cities: &'a [HomeWarCity],
    pub all_cities: &'a [HomeWarCity],
    /// Field units of civilizations at war with the owner (no barbarians).
    pub enemy_units: &'a [&'a RuchJednostka],
    pub can_engage: &'a dyn Fn(i64) -> bool,
    /// Web `hasContactWith`: recapture only targets civilizations the owner has diplomatic contact with.
    pub has_contact: &'a dyn Fn(i64) -> bool,
    /// Units that already attack or enter a threatening city this turn.
    pub locked_unit_ids: &'a HashSet<String>,
    pub is_own_territory: &'a dyn Fn(i32, i32) -> bool,
    pub is_relevant_siege: &'a dyn Fn(&str) -> bool,
    pub strength_of: &'a dyn Fn(&RuchJednostka) -> f64,
    pub is_field_unit: &'a dyn Fn(&RuchJednostka) -> bool,
}

struct Cluster<'a> {
    members: Vec<&'a RuchJednostka>,
    anchor: &'a RuchJednostka,
    anchor_city_dist: i64,
    strength: f64,
    enemy_owner: i64,
}

fn build_clusters<'a>(
    invaders: &[&'a RuchJednostka],
    input: &HomeWarInput<'a>,
) -> Vec<Cluster<'a>> {
    let mut sorted = invaders.to_vec();
    sorted.sort_by(|a, b| a.id.cmp(&b.id));
    let mut parent: Vec<usize> = (0..sorted.len()).collect();
    fn find(parent: &mut [usize], mut i: usize) -> usize {
        while parent[i] != i {
            parent[i] = parent[parent[i]];
            i = parent[i];
        }
        i
    }
    for i in 0..sorted.len() {
        for j in (i + 1)..sorted.len() {
            let (a, b) = (sorted[i], sorted[j]);
            if a.owner_id != b.owner_id || hex_distance(a.q, a.r, b.q, b.r) > CLUSTER_LINK {
                continue;
            }
            let ra = find(&mut parent, i);
            let rb = find(&mut parent, j);
            if ra != rb {
                parent[ra.max(rb)] = ra.min(rb);
            }
        }
    }
    // Roots are the smallest member index, so ordering by root = web `Map` insertion order.
    let mut groups: BTreeMap<usize, Vec<&RuchJednostka>> = BTreeMap::new();
    for (i, unit) in sorted.iter().enumerate() {
        let root = find(&mut parent, i);
        groups.entry(root).or_default().push(*unit);
    }
    let mut out: Vec<Cluster<'a>> = groups
        .into_values()
        .map(|members| {
            let mut anchor = members[0];
            let mut best = i64::MAX;
            for m in &members {
                let d = input
                    .my_cities
                    .iter()
                    .map(|c| hex_distance(m.q, m.r, c.q, c.r))
                    .min()
                    .unwrap_or(i64::MAX);
                if d < best {
                    best = d;
                    anchor = m;
                }
            }
            let strength = members.iter().map(|m| (input.strength_of)(m)).sum();
            Cluster {
                anchor_city_dist: best,
                strength,
                enemy_owner: anchor.owner_id,
                anchor,
                members,
            }
        })
        .collect();
    out.sort_by(|a, b| {
        a.anchor_city_dist
            .cmp(&b.anchor_city_dist)
            .then_with(|| a.anchor.id.cmp(&b.anchor.id))
    });
    out
}

/// Web `decideMode`: 0.8/0.6 band (or the recapture band) with a minimum commitment of 3 turns.
fn decide_mode(
    prev: Option<&ModeMemory>,
    ratio: f64,
    turn: u32,
    enter: f64,
    leave: f64,
) -> DefenseMode {
    let attack_if = |yes: bool| {
        if yes {
            DefenseMode::Attack
        } else {
            DefenseMode::Hold
        }
    };
    if let Some(prev) = prev.filter(|p| p.mode != DefenseMode::Released) {
        if turn.saturating_sub(prev.since) < MIN_COMMIT_TURNS {
            return prev.mode;
        }
        if prev.mode == DefenseMode::Attack {
            return attack_if(ratio >= leave);
        }
    }
    attack_if(ratio >= enter)
}

/// Web `nearestHome`: nearest own city, ties by the smaller id string.
fn nearest_home(cities: &[HomeWarCity], q: i32, r: i32) -> Option<&HomeWarCity> {
    let mut best: Option<(&HomeWarCity, i64)> = None;
    for city in cities {
        let d = hex_distance(q, r, city.q, city.r);
        if best.is_none_or(|(b, bd)| d < bd || (d == bd && city.key() < b.key())) {
            best = Some((city, d));
        }
    }
    best.map(|(c, _)| c)
}

struct Planner<'i, 'a> {
    input: &'i HomeWarInput<'a>,
    field: Vec<&'a RuchJednostka>,
    field_strength_total: f64,
    /// Free units by id (web `Map`, inserted in id order).
    pool: BTreeMap<String, &'a RuchJednostka>,
    initial_pool: BTreeSet<String>,
    clusters: Vec<Cluster<'a>>,
    seen_keys: BTreeSet<String>,
    orders: Vec<HomeWarOrder>,
}

impl<'a> Planner<'_, 'a> {
    fn by_distance_then_id(&self, q: i32, r: i32) -> Vec<&'a RuchJednostka> {
        let mut out: Vec<&RuchJednostka> = self.pool.values().copied().collect();
        out.sort_by(|a, b| {
            hex_distance(a.q, a.r, q, r)
                .cmp(&hex_distance(b.q, b.r, q, r))
                .then_with(|| a.id.cmp(&b.id))
        });
        out
    }

    /// Web `runP2(wantS1)`: invaders on own territory.
    fn defend(&mut self, want_s1: bool, memory: &mut HomeWarMemory) {
        let input = self.input;
        let clusters = std::mem::take(&mut self.clusters);
        for cluster in &clusters {
            let home = nearest_home(input.my_cities, cluster.anchor.q, cluster.anchor.r);
            let is_s1 = home.is_some_and(|c| c.founder() == Some(input.owner));
            if is_s1 != want_s1 {
                continue;
            }
            let key = format!(
                "{}|{}",
                cluster.enemy_owner,
                if want_s1 { "S1" } else { "S3" }
            );
            self.seen_keys.insert(key.clone());
            let present: Vec<&RuchJednostka> = self
                .field
                .iter()
                .copied()
                .filter(|u| {
                    cluster
                        .members
                        .iter()
                        .any(|m| hex_distance(u.q, u.r, m.q, m.r) <= PRESENT_RADIUS)
                })
                .collect();
            let small = cluster.strength <= SMALL_THREAT_SHARE * self.field_strength_total;
            // Present strength that cannot be assigned (locked, no movement, besieging) counts too.
            let fixed: f64 = present
                .iter()
                .filter(|u| !self.initial_pool.contains(&u.id))
                .map(|u| (input.strength_of)(u))
                .sum();
            let candidates = self.by_distance_then_id(cluster.anchor.q, cluster.anchor.r);
            let mut chosen: Vec<&RuchJednostka> = Vec::new();
            let mut chosen_strength = 0.0;
            let mut cumulative = fixed;
            for unit in candidates {
                if small && cumulative >= DETACH_MARGIN * cluster.strength {
                    break;
                }
                let strength = (input.strength_of)(unit);
                chosen.push(unit);
                cumulative += strength;
                chosen_strength += strength;
            }
            let ratio = if cluster.strength > 0.0 {
                (chosen_strength + fixed) / cluster.strength
            } else {
                f64::INFINITY
            };
            let prev = memory.defense.get(&key).cloned();
            let mode = match &prev {
                Some(p) if p.mode == DefenseMode::Released => DefenseMode::Released,
                Some(p)
                    if p.mode == DefenseMode::Hold
                        && input.turn.saturating_sub(p.since) >= MAX_HOLD_TURNS =>
                {
                    memory.defense.insert(
                        key.clone(),
                        ModeMemory {
                            mode: DefenseMode::Released,
                            since: input.turn,
                        },
                    );
                    DefenseMode::Released
                }
                _ => {
                    let mode = decide_mode(
                        prev.as_ref(),
                        ratio,
                        input.turn,
                        ATTACK_RATIO_ENTER,
                        ATTACK_RATIO_LEAVE,
                    );
                    if prev.as_ref().is_none_or(|p| p.mode != mode) {
                        memory.defense.insert(
                            key.clone(),
                            ModeMemory {
                                mode,
                                since: input.turn,
                            },
                        );
                    }
                    mode
                }
            };
            if mode == DefenseMode::Released || chosen.is_empty() {
                continue;
            }
            if mode == DefenseMode::Attack {
                for unit in chosen {
                    self.pool.remove(&unit.id);
                    self.orders.push(engage_order(unit, cluster));
                }
            } else {
                // Muster in the city nearest to the invaders instead of a suicidal sally.
                let Some(city) = home.or_else(|| input.my_cities.first()) else {
                    continue;
                };
                for unit in chosen {
                    self.pool.remove(&unit.id);
                    self.orders.push(HomeWarOrder::Hold {
                        unit_id: unit.id.clone(),
                        to: (city.q, city.r),
                    });
                }
            }
        }
        self.clusters = clusters;
    }

    /// Web P1 (S2): recapture own lost cities.
    fn recapture(&mut self, memory: &mut HomeWarMemory) {
        let input = self.input;
        let lost_all: Vec<&HomeWarCity> = input
            .all_cities
            .iter()
            .filter(|c| {
                c.is_lost_of(input.owner)
                    && (input.can_engage)(c.owner_id)
                    && (input.has_contact)(c.owner_id)
            })
            .collect();
        let lost_ids: BTreeSet<u64> = lost_all.iter().map(|c| c.id).collect();
        for city in &lost_all {
            memory.lost_seen.entry(city.id).or_insert(input.turn);
        }
        memory.lost_seen.retain(|id, _| lost_ids.contains(id));
        let mut lost: Vec<&HomeWarCity> = lost_all
            .into_iter()
            .filter(|c| {
                let seen = memory.lost_seen.get(&c.id).copied().unwrap_or(input.turn);
                input.turn.saturating_sub(seen) <= RECAPTURE_MAX_AGE
            })
            .collect();
        if lost.is_empty() {
            memory.recapture = None;
            return;
        }
        if self.pool.is_empty() {
            return;
        }
        let near_own = |c: &HomeWarCity| {
            input
                .my_cities
                .iter()
                .map(|m| hex_distance(c.q, c.r, m.q, m.r))
                .min()
                .unwrap_or(0)
        };
        lost.sort_by(|a, b| {
            near_own(a)
                .cmp(&near_own(b))
                .then_with(|| a.key().cmp(&b.key()))
        });
        let remembered = memory.recapture.clone();
        let target = remembered
            .as_ref()
            .and_then(|m| lost.iter().find(|c| c.id == m.city_id))
            .copied()
            .unwrap_or(lost[0]);
        let defense: f64 = input
            .all_units
            .iter()
            .filter(|u| {
                u.owner_id == target.owner_id
                    && (input.is_field_unit)(u)
                    && hex_distance(u.q, u.r, target.q, target.r) <= 1
            })
            .map(|u| (input.strength_of)(u))
            .sum();
        let ratio = if defense > 0.0 {
            self.field_strength_total / defense
        } else {
            f64::INFINITY
        };
        let prev = remembered
            .as_ref()
            .filter(|m| m.city_id == target.id)
            .map(|m| ModeMemory {
                mode: if m.go {
                    DefenseMode::Attack
                } else {
                    DefenseMode::Hold
                },
                since: m.since,
            });
        let go = decide_mode(
            prev.as_ref(),
            ratio,
            input.turn,
            RECAPTURE_RATIO_ENTER,
            RECAPTURE_RATIO_LEAVE,
        ) == DefenseMode::Attack;
        if remembered
            .as_ref()
            .is_none_or(|m| m.city_id != target.id || m.go != go)
        {
            memory.recapture = Some(RecaptureMemory {
                city_id: target.id,
                go,
                since: input.turn,
            });
        }
        if go {
            for unit in self.by_distance_then_id(target.q, target.r) {
                self.pool.remove(&unit.id);
                self.orders.push(HomeWarOrder::Approach {
                    unit_id: unit.id.clone(),
                    to: (target.q, target.r),
                    takes_city: true,
                });
            }
        } else if let Some(city) = nearest_home(input.my_cities, target.q, target.r) {
            // Too weak: muster in the own city nearest to the lost one (no offensive in the background).
            for unit in std::mem::take(&mut self.pool).into_values() {
                self.orders.push(HomeWarOrder::Hold {
                    unit_id: unit.id.clone(),
                    to: (city.q, city.r),
                });
            }
        }
    }
}

/// Attack an adjacent invader (lowest id), else approach the nearest one.
fn engage_order(unit: &RuchJednostka, cluster: &Cluster<'_>) -> HomeWarOrder {
    let adjacent = cluster
        .members
        .iter()
        .filter(|m| hex_distance(unit.q, unit.r, m.q, m.r) == 1)
        .min_by(|a, b| a.id.cmp(&b.id));
    if let Some(enemy) = adjacent {
        return HomeWarOrder::Attack {
            unit_id: unit.id.clone(),
            target_unit_id: enemy.id.clone(),
        };
    }
    let target = cluster
        .members
        .iter()
        .min_by_key(|m| hex_distance(unit.q, unit.r, m.q, m.r))
        .unwrap_or(&cluster.anchor);
    HomeWarOrder::Approach {
        unit_id: unit.id.clone(),
        to: (target.q, target.r),
        takes_city: false,
    }
}

/// Web `planHomeWar`. `memory` is reset when the turn counter goes back.
pub fn plan_home_war(input: &HomeWarInput<'_>, memory: &mut HomeWarMemory) -> Vec<HomeWarOrder> {
    if input.turn < memory.last_turn {
        *memory = HomeWarMemory::default();
    }
    memory.last_turn = input.turn;

    let field: Vec<&RuchJednostka> = input
        .my_units
        .iter()
        .copied()
        .filter(|u| (input.is_field_unit)(u) && u.embarked != Some(true))
        .collect();
    let field_strength_total = field.iter().map(|u| (input.strength_of)(u)).sum();
    let pool: BTreeMap<String, &RuchJednostka> = field
        .iter()
        .copied()
        .filter(|u| {
            let holds_siege = u
                .oblega_city_id
                .as_deref()
                .is_some_and(|city| (input.is_relevant_siege)(city));
            u.ruch_left > 0.0 && !input.locked_unit_ids.contains(&u.id) && !holds_siege
        })
        .map(|u| (u.id.clone(), u))
        .collect();
    let invaders: Vec<&RuchJednostka> = input
        .enemy_units
        .iter()
        .copied()
        .filter(|u| {
            (input.is_field_unit)(u)
                && u.embarked != Some(true)
                && (input.is_own_territory)(u.q, u.r)
        })
        .collect();
    let clusters = if invaders.is_empty() || input.my_cities.is_empty() {
        Vec::new()
    } else {
        build_clusters(&invaders, input)
    };
    let mut planner = Planner {
        input,
        field,
        field_strength_total,
        initial_pool: pool.keys().cloned().collect(),
        pool,
        clusters,
        seen_keys: BTreeSet::new(),
        orders: Vec::new(),
    };
    planner.defend(true, memory);
    planner.recapture(memory);
    planner.defend(false, memory);
    memory
        .defense
        .retain(|key, _| planner.seen_keys.contains(key));
    planner.orders
}

#[cfg(test)]
mod tests {
    use super::*;

    fn unit(id: &str, owner: i64, q: i32, r: i32) -> RuchJednostka {
        let mut u = RuchJednostka::new(id, owner, "miecznik", q, r);
        u.ruch = 2.0;
        u.ruch_left = 2.0;
        u
    }

    fn plan(
        mine: &[&RuchJednostka],
        enemies: &[&RuchJednostka],
        turn: u32,
        memory: &mut HomeWarMemory,
    ) -> Vec<HomeWarOrder> {
        let cities = [HomeWarCity {
            id: 1,
            q: 0,
            r: 0,
            owner_id: 2,
            captured_from: None,
            founded_by: None,
        }];
        let all: Vec<&RuchJednostka> = mine.iter().chain(enemies).copied().collect();
        let input = HomeWarInput {
            owner: 2,
            turn,
            all_units: &all,
            my_units: mine,
            my_cities: &cities,
            all_cities: &cities,
            enemy_units: enemies,
            can_engage: &|_| true,
            has_contact: &|_| true,
            locked_unit_ids: &HashSet::new(),
            is_own_territory: &|_, _| true,
            is_relevant_siege: &|_| true,
            strength_of: &|_| 1.0,
            is_field_unit: &|_| true,
        };
        plan_home_war(&input, memory)
    }

    #[test]
    fn weak_defense_holds_then_releases_after_twelve_turns() {
        let a = unit("1", 2, 3, 0);
        let enemies: Vec<RuchJednostka> = (10..14).map(|i| unit(&i.to_string(), 3, 5, 0)).collect();
        let refs: Vec<&RuchJednostka> = enemies.iter().collect();
        let mut memory = HomeWarMemory::default();
        let hold = vec![HomeWarOrder::Hold {
            unit_id: "1".to_owned(),
            to: (0, 0),
        }];
        assert_eq!(plan(&[&a], &refs, 5, &mut memory), hold);
        assert_eq!(plan(&[&a], &refs, 16, &mut memory), hold);
        assert!(plan(&[&a], &refs, 17, &mut memory).is_empty());
        assert_eq!(memory.defense["3|S1"].mode, DefenseMode::Released);
        // A turn counter going back (new game / older save) drops the memory.
        assert_eq!(plan(&[&a], &refs, 2, &mut memory), hold);
    }

    #[test]
    fn attack_mode_is_kept_for_three_turns() {
        let a = unit("1", 2, 3, 0);
        let b = unit("2", 2, 3, 1);
        let e1 = unit("10", 3, 4, 0);
        let e2 = unit("11", 3, 5, 0);
        let mut memory = HomeWarMemory::default();
        let first = plan(&[&a, &b], &[&e1, &e2], 5, &mut memory);
        assert_eq!(
            first[0],
            HomeWarOrder::Attack {
                unit_id: "1".to_owned(),
                target_unit_id: "10".to_owned()
            }
        );
        let e3 = unit("12", 3, 5, 0);
        let e4 = unit("13", 3, 5, 0);
        // Ratio 2/4 is below the leave threshold, but the mode is committed until turn 8.
        plan(&[&a, &b], &[&e1, &e2, &e3, &e4], 7, &mut memory);
        assert_eq!(memory.defense["3|S1"].mode, DefenseMode::Attack);
        plan(&[&a, &b], &[&e1, &e2, &e3, &e4], 8, &mut memory);
        assert_eq!(memory.defense["3|S1"].mode, DefenseMode::Hold);
    }
}
