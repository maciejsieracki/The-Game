//! R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71): the player's power components and the country ranking for the
//! power overlay (web `buildPowerOverlayData`, `gra/src/main.ts` around line 19154; `buildPowerRankingByOwner`, around
//! line 19245; pin `07d2fbd72`). Port side, no UI.
//!
//! Rules, mirroring the web:
//! * power of each owner: `power_raw_for_owner` + `compute_objective_power` (web `objectivePowerForOwner`, the same base
//!   function as the AI path). The effective variant (`R-MOC-RANKING-ROZJAZD-Q1=B`) is not ported: gap `mocEfektywna`;
//! * split: a component flagged `military` (web `wojskowy`, that is Army + Recruits) goes to Military, the rest to
//!   Economic; each sum is rounded like `Math.round` (`floor(x + 0.5)`);
//! * list: `owners_for_power_ranking` (web `filterOwnersForPowerRanking`, city-states excluded, the player always kept),
//!   then the fog filter of the production mode (web `fogOn = true`): only the contacts of the seat (web
//!   `getDiplomaticContacts`, the save read by `read_discovered`) and the player. The dev toggle (`showAllCivs`) is not
//!   in the port state: gap `trybMgly`;
//! * owners (web `allPowerOwnerIds`): the player, the city owners and the AI start owners (see `all_owner_ids`);
//!   the absolute position counts all of them, as web `computeAbsolutePowerRank` does;
//! * sorted descending by power, ties in owner id order (stable), position from 1;
//! * absolute position: `compute_absolute_power_rank` (web `computeAbsolutePowerRank`);
//! * an unknown seat, or a power calculation error for any owner, returns `Err` naming the field; no silent zero.

use std::collections::HashSet;

use civ_view_model::{
    AbsoluteRankDto, PowerComponentDto, PowerRankingDto, PowerRankingRowDto,
    KNOWN_POWER_RANKING_GAPS,
};

use crate::domain::ai_turn_core::owner_epoch;
use crate::domain::ai_turn_profile::{compute_absolute_power_rank, owners_for_power_ranking};
use crate::domain::brake_inputs::all_power_owner_ids;
use crate::domain::brake_power::{compute_objective_power, PowerComponent};
use crate::domain::playable::PlayableState;
use crate::domain::player_war_session::read_discovered;
use crate::domain::state::p6_6b::display_names::OwnerCityStateOpts;
use crate::domain::turn_war_inputs::{power_raw_for_owner, production_config};
use crate::domain::PlayerId;

/// Power of one owner after rounding, ready for the ranking (before the city-state filter).
#[derive(Debug, Clone, PartialEq)]
pub struct OwnerPowerSample {
    pub owner_id: i64,
    /// Web `objectivePowerForOwner` (already `Math.round`ed).
    pub power: i64,
    /// Web `powerMilitary` = `Math.round(sum of military points)`.
    pub power_military: i64,
    /// Web `powerEconomic` = `Math.round(sum of the other points)`.
    pub power_economic: i64,
    /// Label from `owner_labels`; `None` = not in the cache (see `GAP_ETYKIETA_RANKINGU`).
    pub name: Option<String>,
}

/// Web `Math.round` for non-negative values.
fn js_round(value: f64) -> i64 {
    (value + 0.5).floor() as i64
}

/// Splits components into (Military, Economic) (web `buildPowerOverlayData`: `c.military` vs the rest).
pub fn split_power(components: &[PowerComponent]) -> (i64, i64) {
    let mut military = 0.0_f64;
    let mut economic = 0.0_f64;
    for c in components {
        if c.military {
            military += c.points;
        } else {
            economic += c.points;
        }
    }
    (js_round(military), js_round(economic))
}

/// Builds the answer from ready samples. `all_owner_ids` is every owner of the session (web `allPowerOwnerIds`);
/// each of them that passes the ranking filter must have a sample. `contacts` is the fog filter (web
/// `filterOwnersForPowerRanking` with `showAllCivs = false`): `Some(set)` lists only the owners in `set` and the
/// viewer; `None` lists every civilization (web `showAllCivs = true`).
///
/// # Errors
///
/// A seat outside `all_owner_ids`, or a missing sample for an owner in the ranking.
pub fn assemble_power_ranking(
    viewer: i64,
    all_owner_ids: &[i64],
    city_state_opts: Option<&OwnerCityStateOpts<'_>>,
    contacts: Option<&HashSet<i64>>,
    samples: &[OwnerPowerSample],
    components: Vec<PowerComponentDto>,
) -> Result<PowerRankingDto, String> {
    if !all_owner_ids.contains(&viewer) {
        return Err(format!(
            "powerRanking: owner {viewer} is not in the session"
        ));
    }
    let eligible: Vec<i64> = owners_for_power_ranking(all_owner_ids, city_state_opts)
        .into_iter()
        .filter(|oid| contacts.is_none_or(|seen| *oid == viewer || seen.contains(oid)))
        .collect();
    let mut rows: Vec<OwnerPowerSample> = Vec::with_capacity(eligible.len());
    for oid in &eligible {
        let sample = samples
            .iter()
            .find(|s| s.owner_id == *oid)
            .ok_or_else(|| format!("powerRanking: no power sample for owner {oid}"))?;
        rows.push(sample.clone());
    }
    // Web `rows.sort((a, b) => b.power - a.power)`: stable, ties keep owner id order.
    rows.sort_by_key(|s| std::cmp::Reverse(s.power));
    let ranking = rows
        .iter()
        .enumerate()
        .map(|(index, s)| {
            Ok(PowerRankingRowDto {
                owner_id: u64::try_from(s.owner_id)
                    .map_err(|_| format!("powerRanking: owner id {} out of range", s.owner_id))?,
                name: s.name.clone(),
                power: s.power,
                power_military: s.power_military,
                power_economic: s.power_economic,
                rank: u32::try_from(index + 1).unwrap_or(u32::MAX),
                is_player: s.owner_id == viewer,
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    let viewer_power = samples
        .iter()
        .find(|s| s.owner_id == viewer)
        .map_or(0, |s| s.power);
    let absolute = compute_absolute_power_rank(
        viewer,
        all_owner_ids,
        &|oid| {
            samples
                .iter()
                .find(|s| s.owner_id == oid)
                .map_or(0.0, |s| s.power as f64)
        },
        city_state_opts,
    );
    Ok(PowerRankingDto {
        viewer_owner_id: u64::try_from(viewer)
            .map_err(|_| format!("powerRanking: viewer id {viewer} out of range"))?,
        power: viewer_power,
        components,
        ranking,
        absolute_rank: Some(AbsoluteRankDto {
            rank: absolute.rank,
            total: absolute.total,
        }),
        gaps: KNOWN_POWER_RANKING_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    })
}

/// Ids of all owners of the session, as web `allPowerOwnerIds` (`main.ts:19124`): the player (web `0`), the city owners
/// and the AI start owners (web `aiStartHexes`; here the non-human players, the same mapping as the war pipeline's
/// `all_power_owner_ids`). Ascending, without duplicates. The port numbers players from 1, so the literal `0` of the
/// shared helper is dropped and the viewer takes its place.
fn all_owner_ids(state: &PlayableState, viewer: i64) -> Vec<i64> {
    let city_owners: Vec<i64> = state
        .cities
        .iter()
        .map(|c| i64::try_from(c.owner_id.get()).unwrap_or(i64::MAX))
        .collect();
    let ai_starts: Vec<i64> = state
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| i64::try_from(p.id.get()).unwrap_or(i64::MAX))
        .collect();
    let mut ids: Vec<i64> = all_power_owner_ids(&city_owners, &ai_starts)
        .into_iter()
        .filter(|&id| id != 0)
        .collect();
    ids.push(viewer);
    ids.sort_unstable();
    ids.dedup();
    ids
}

/// Answer of `GetPowerRanking` for the seat `viewer` in state `state`. Pure function: does not change the state.
///
/// # Errors
///
/// Unknown seat, or an input error in the power of any owner (named in the message).
pub fn power_ranking_dto(
    state: &PlayableState,
    viewer: PlayerId,
) -> Result<PowerRankingDto, String> {
    let config = production_config(state).map_err(|e| format!("powerRanking: {e:?}"))?;
    if !state.players.iter().any(|p| p.id.get() == viewer.get()) {
        return Err(format!(
            "powerRanking: owner {} is not in the session",
            viewer.get()
        ));
    }
    let viewer_id = i64::try_from(viewer.get())
        .map_err(|_| "powerRanking: viewer id out of range".to_owned())?;
    let all = all_owner_ids(state, viewer_id);
    // Fog filter of the production mode (web `fogOn = true`): the seat's contacts (web `getDiplomaticContacts`).
    let contacts: HashSet<i64> = read_discovered(&state.war.opaque, viewer_id)
        .map_err(|e| format!("powerRanking: contacts of seat {viewer_id}: {e}"))?
        .into_iter()
        .collect();
    let (simplified, typ_copy): (HashSet<i64>, HashSet<i64>) =
        state.start_plan.as_ref().map_or_else(
            || (HashSet::new(), HashSet::new()),
            |plan| {
                let to_set = |owners: &[PlayerId]| -> HashSet<i64> {
                    owners
                        .iter()
                        .map(|o| i64::try_from(o.get()).unwrap_or(i64::MAX))
                        .collect()
                };
                (
                    to_set(&plan.simplified_diplomacy_owners),
                    to_set(&plan.typ_city_copy_owners),
                )
            },
        );
    let opts = OwnerCityStateOpts {
        simplified_owners: Some(&simplified),
        typ_copy_owners: Some(&typ_copy),
        cities: None,
    };
    let mut samples = Vec::with_capacity(all.len());
    let mut viewer_components: Vec<PowerComponentDto> = Vec::new();
    for &oid in &all {
        let owner =
            PlayerId::new(u64::try_from(oid).map_err(|_| format!("powerRanking: owner id {oid}"))?);
        let raw = power_raw_for_owner(state, oid, owner_epoch(state, owner))
            .map_err(|e| format!("powerRanking: owner {oid}: {e:?}"))?;
        let result = compute_objective_power(
            &raw,
            &config.power.coeffs,
            config.power.battle,
            &config.power.military,
        )
        .map_err(|e| format!("powerRanking: owner {oid}: {e:?}"))?;
        let (power_military, power_economic) = split_power(&result.components);
        if oid == viewer_id {
            viewer_components = result
                .components
                .iter()
                .map(|c| PowerComponentDto {
                    key: c.key.to_owned(),
                    raw_count: c.raw_count,
                    weight: c.coefficient,
                    points: c.points,
                    military: c.military,
                })
                .collect();
        }
        samples.push(OwnerPowerSample {
            owner_id: oid,
            power: result.power as i64,
            power_military,
            power_economic,
            name: state
                .owner_labels
                .iter()
                .find(|l| l.owner_id == owner)
                .map(|l| l.label.clone()),
        });
    }
    assemble_power_ranking(
        viewer_id,
        &all,
        Some(&opts),
        Some(&contacts),
        &samples,
        viewer_components,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample(owner_id: i64, power: i64, military: i64) -> OwnerPowerSample {
        OwnerPowerSample {
            owner_id,
            power,
            power_military: military,
            power_economic: power - military,
            name: Some(format!("P{owner_id}")),
        }
    }

    fn no_components() -> Vec<PowerComponentDto> {
        Vec::new()
    }

    #[test]
    fn ranking_is_sorted_descending_and_numbered_from_one() {
        let all = [0, 1, 2];
        let samples = [sample(0, 50, 10), sample(1, 90, 30), sample(2, 70, 20)];
        let dto = assemble_power_ranking(0, &all, None, None, &samples, no_components()).unwrap();
        let order: Vec<u64> = dto.ranking.iter().map(|r| r.owner_id).collect();
        assert_eq!(order, vec![1, 2, 0]);
        let ranks: Vec<u32> = dto.ranking.iter().map(|r| r.rank).collect();
        assert_eq!(ranks, vec![1, 2, 3]);
        assert_eq!(dto.power, 50);
        assert!(
            dto.ranking
                .iter()
                .find(|r| r.owner_id == 0)
                .unwrap()
                .is_player
        );
    }

    #[test]
    fn ties_keep_owner_id_order() {
        let all = [0, 1, 2, 3];
        let samples = [
            sample(0, 40, 0),
            sample(1, 60, 0),
            sample(2, 60, 0),
            sample(3, 40, 0),
        ];
        let dto = assemble_power_ranking(0, &all, None, None, &samples, no_components()).unwrap();
        let order: Vec<u64> = dto.ranking.iter().map(|r| r.owner_id).collect();
        assert_eq!(order, vec![1, 2, 0, 3]);
    }

    #[test]
    fn city_state_is_excluded_from_ranking_and_absolute_total() {
        let simplified: HashSet<i64> = [2].into_iter().collect();
        let typ: HashSet<i64> = HashSet::new();
        let opts = OwnerCityStateOpts {
            simplified_owners: Some(&simplified),
            typ_copy_owners: Some(&typ),
            cities: None,
        };
        let all = [0, 1, 2];
        let samples = [sample(0, 50, 0), sample(1, 40, 0), sample(2, 999, 0)];
        let dto =
            assemble_power_ranking(0, &all, Some(&opts), None, &samples, no_components()).unwrap();
        assert!(dto.ranking.iter().all(|r| r.owner_id != 2));
        assert_eq!(
            dto.absolute_rank,
            Some(AbsoluteRankDto { rank: 1, total: 2 })
        );
    }

    #[test]
    fn absolute_rank_counts_only_stronger_civilizations() {
        let all = [0, 1, 2];
        let samples = [sample(0, 50, 0), sample(1, 80, 0), sample(2, 30, 0)];
        let dto = assemble_power_ranking(0, &all, None, None, &samples, no_components()).unwrap();
        assert_eq!(
            dto.absolute_rank,
            Some(AbsoluteRankDto { rank: 2, total: 3 })
        );
    }

    #[test]
    fn unknown_viewer_is_an_error_not_a_zero() {
        let all = [0, 1];
        let samples = [sample(0, 50, 0), sample(1, 40, 0)];
        assert!(assemble_power_ranking(7, &all, None, None, &samples, no_components()).is_err());
    }

    #[test]
    fn missing_sample_for_ranked_owner_is_an_error() {
        let all = [0, 1];
        let samples = [sample(0, 50, 0)];
        assert!(assemble_power_ranking(0, &all, None, None, &samples, no_components()).is_err());
    }

    #[test]
    fn split_puts_military_flagged_components_apart() {
        let comp = |key: &'static str, points: f64, military: bool| PowerComponent {
            key,
            raw_count: points,
            coefficient: 1.0,
            points,
            military,
        };
        let components = [
            comp("armia", 10.2, true),
            comp("rekruci", 4.4, true),
            comp("miasta", 7.0, false),
        ];
        // military = 14.6 -> 15; economic = 7.0 -> 7
        assert_eq!(split_power(&components), (15, 7));
    }

    #[test]
    fn fog_lists_only_contacts_and_the_player_but_absolute_counts_all() {
        let all = [0, 1, 2, 3];
        let samples = [
            sample(0, 50, 0),
            sample(1, 90, 0),
            sample(2, 40, 0),
            sample(3, 20, 0),
        ];
        let contacts: HashSet<i64> = [2].into_iter().collect();
        let dto = assemble_power_ranking(0, &all, None, Some(&contacts), &samples, no_components())
            .unwrap();
        let order: Vec<u64> = dto.ranking.iter().map(|r| r.owner_id).collect();
        assert_eq!(order, vec![0, 2]);
        // Web computeAbsolutePowerRank ignores the fog: the position is counted among all four.
        assert_eq!(
            dto.absolute_rank,
            Some(AbsoluteRankDto { rank: 2, total: 4 })
        );
    }

    #[test]
    fn gaps_are_the_known_list_in_order() {
        let all = [0];
        let samples = [sample(0, 50, 0)];
        let dto = assemble_power_ranking(0, &all, None, None, &samples, no_components()).unwrap();
        assert_eq!(
            dto.gaps.iter().map(String::as_str).collect::<Vec<_>>(),
            KNOWN_POWER_RANKING_GAPS.to_vec()
        );
    }
}
