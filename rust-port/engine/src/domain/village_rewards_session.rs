//! R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (round 2): applying the reward of a neutral village to the session state.
//!
//! Pin: `07d2fbd72`, web `checkVillageRewardAt` (`gra/src/main.ts:31794-31974`) and `checkVillageRewardsAlongPath`
//! (`main.ts:31976-31989`). Pure functions (category roll, amount, science progress, unit choice, spawn hex search)
//! live in [`super::village_rewards`]; this module combines them with the session state.
//!
//! Scope of this round (player path):
//! - village removed from the map (`map.features`; web `hex.wioska.istnieje = false`, `ludnosc = 0`); the saved state
//!   includes the change, so a looted village does not come back after save and load (web `lootedVillageHexKeys`);
//! - reward: gold (player treasury), science (`grant_village_science`, `researchStep` at once), unit
//!   (`PlayableUnit` on the spawn hex, `economy.units` when the type is not `Wojownik`), fallback to gold
//!   (web fallbacks: no active research; no space or unit);
//! - rolls: stream injected as `FnMut() -> f64` (web `Math.random`); consumption order as in the web:
//!   category roll, then (only for gold or the gold fallback) amount roll.
//!
//! AI and city-state movement (web G5, `main.ts:42537`) is hooked in `ai_turn_exec::exec_move` (round 4).
//! Known gaps (explicit): scouts (G6), march at end of turn (G7), immediate `researchStep` for AI (here: pool +
//! `ai_research_current_by_owner`), exclusion of military units on foreign territory (state has no hex owner:
//! `None` = no exclusion), UI message/event, era change from research (`reconcilePlayerEraFromResearch`);
//! second human seat (D6-33 HOT-SEAT): the player-path hook (`playable_movement`) gates the owner with
//! [`is_primary_human_owner`], because research (`current_research`, `grant_village_science`) works only on the
//! primary seat. Village rewards are not executed for the second human seat (explicit gap).
//! AI hook in the harness without a session (`ai_turn_exec::execute_ai_commands`, `execute_ai_commands_with`,
//! `run_ai_phase_after_research`, `run_phase_with`) passes an empty set of explored hexes (the game path passes the
//! real set, `playable.rs`): only the spawn-hex choice of the AI reward is affected (explicit gap,
//! 22-operator-r4.md item 8).
//! Fog along a march route (web `main.ts:31636`, `:43637`, `:44137`): the player-path hook adds the route visibility
//! only to the set it passes to the reward; it is not stored in `PlayableFogSession::explored_by_human` (explicit
//! gap). So the AI hook (`playable.rs`) and later marches do not see hexes revealed only along an earlier route, and
//! a reward unit does not reveal hexes for a further village on the same route (web `refreshFog` in
//! `checkVillageRewardAt`): only the spawn-hex choice is affected.
//! Reward errors (`Err`) restore the village removed from the map; the caller gets `Err` and may report it.

use std::collections::{BTreeSet, HashMap, HashSet};

use crate::data::units_combat::parse_units;
use crate::domain::pathfinding::CityHexRef;
use crate::domain::playable::{
    MovementPoints, PlayableError, PlayableReplaceUnit, PlayableState, PlayableUnit,
    PlayableUnitKind,
};
use crate::domain::player_research::{
    current_research, grant_village_science, is_primary_human_owner,
};
use crate::domain::rng::Rng;
use crate::domain::save_migrations::ARMY_STACK_LIMIT;
use crate::domain::village_rewards::{
    find_village_reward_spawn_hex, pick_village_reward, should_exclude_unit_reward,
    village_gold_amount, village_tech_progress, village_unit_for_era, SpawnUnit, VillageRewardKind,
    VillageRewardSpawnInput,
};
use crate::domain::{PlayerId, PositionDto, UnitId};

/// Reward roll stream for one hex: derived from the game seed, the turn and the coordinates, so save and
/// the same input always gives the same result (no counter in the state). Web uses `Math.random`; the port injects this stream.
pub fn village_rolls(seed: u32, turn: u32, q: i32, r: i32) -> Rng {
    let mixed = seed
        ^ turn.wrapping_mul(0x9E37_79B9)
        ^ (q as u32).wrapping_mul(0x85EB_CA6B)
        ^ (r as u32).wrapping_mul(0xC2B2_AE35)
        ^ 0x5749_4F53; // "WIOS"
    Rng::from_seed(mixed)
}

/// Result of entering a village: whether it was collected (web returns `boolean`) and which reward.
#[derive(Debug, Clone, PartialEq)]
pub enum VillageRewardOutcome {
    /// Hex without a village (or already looted): nothing happens.
    NoVillage,
    /// Gold: amount (player treasury or `ai_treasury_by_owner`).
    Gold { amount: i64 },
    /// Science progress: amount and the technologies completed at once by `researchStep`.
    Science { amount: i64, completed: Vec<String> },
    /// Science progress for AI: pool credited, research executed in the AI phase (gap, see module).
    AiScience { amount: i64 },
    /// Reward unit on the spawn hex.
    Unit {
        type_id: String,
        position: PositionDto,
    },
}

/// Whether the owner is a human player (web `ownerId === 0`, in the port `players[].is_human`).
fn is_human(state: &PlayableState, owner: PlayerId) -> bool {
    state
        .players
        .iter()
        .any(|player| player.is_human && player.id == owner)
}

/// Hex coordinates as `(q, r)` (`PositionDto.x` = q, `.y` = r).
fn key_of(position: PositionDto) -> (i32, i32) {
    (i32::from(position.x()), i32::from(position.y()))
}

/// Web `checkVillageRewardAt(q, r, ownerId)` on the session state. `explored` = the owner's explored hexes
/// (web `exploredHexes`). `rolls` = injected roll stream (web `Math.random`).
///
/// Returns `Ok(VillageRewardOutcome::NoVillage)` when there is no village on the hex; the state is then unchanged.
/// If the reward fails (`Err` from the atomic science step), the village returns to the map with its previous population:
/// the village state does not change without a reward.
pub fn check_village_reward_at(
    state: &mut PlayableState,
    explored: &HashSet<(i32, i32)>,
    q: i32,
    r: i32,
    owner: PlayerId,
    rolls: &mut impl FnMut() -> f64,
) -> Result<VillageRewardOutcome, PlayableError> {
    // Explicit gap (hot-seat, D6-33): the second human seat gets no village rewards. Guard here, not only
    // in the march hook, closes the public function: the village stays on the map and no rolls are consumed.
    if is_human(state, owner) && !is_primary_human_owner(owner) {
        return Ok(VillageRewardOutcome::NoVillage);
    }
    let position = PositionDto::new(
        u16::try_from(q).unwrap_or(u16::MAX),
        u16::try_from(r).unwrap_or(u16::MAX),
    );
    let Some(index) = state
        .map
        .features
        .hexes
        .iter()
        .position(|hex| hex.position == position && hex.village)
    else {
        return Ok(VillageRewardOutcome::NoVillage);
    };
    // Web `hex.wioska.istnieje = false; hex.wioska.ludnosc = 0;` (main.ts:31797-31798).
    let hex = &mut state.map.features.hexes[index];
    let (village_before, population_before) = (hex.village, hex.village_population);
    hex.village = false;
    hex.village_population = 0;

    match apply_village_reward(state, explored, q, r, owner, rolls) {
        Ok(outcome) => Ok(outcome),
        Err(error) => {
            let hex = &mut state.map.features.hexes[index];
            hex.village = village_before;
            hex.village_population = population_before;
            Err(error)
        }
    }
}

/// Part of the reward after the village is removed from the map (from the category roll on). Errors come only from atomic steps.
fn apply_village_reward(
    state: &mut PlayableState,
    explored: &HashSet<(i32, i32)>,
    q: i32,
    r: i32,
    owner: PlayerId,
    rolls: &mut impl FnMut() -> f64,
) -> Result<VillageRewardOutcome, PlayableError> {
    let human = is_human(state, owner);
    let raw_owner = i64::try_from(owner.get()).unwrap_or(i64::MAX);
    // Web `era = isPlayer ? player.era : empireEpochForOwner(ownerId)` (main.ts:31805-31808).
    let era = crate::domain::ai_turn_core::owner_epoch(state, owner)
        .floor()
        .max(1.0) as i64;

    // Web `findVillageRewardSpawnHex` computed once, before the roll (main.ts:31823-31833).
    let unit_type = village_unit_for_era(era);
    let spawn = unit_type.and_then(|_| find_spawn(state, explored, q, r, raw_owner));
    // The state has no hex owner (`ma_wlasciciela = false`): the exclusion never applies.
    let exclude_unit = should_exclude_unit_reward(spawn.is_some(), None, raw_owner, false);

    let kind = pick_village_reward(rolls(), exclude_unit);
    let outcome = match kind {
        VillageRewardKind::Zloto => grant_gold(state, owner, human, era, rolls),
        VillageRewardKind::Tech => {
            let badana = if human {
                current_research(state, owner)
            } else {
                state
                    .stores
                    .ai_research_current_by_owner
                    .get(&owner.get())
                    .cloned()
            };
            match badana {
                None => grant_gold(state, owner, human, era, rolls),
                Some(_) => {
                    let amount = village_tech_progress(era);
                    if human {
                        let completed = grant_village_science(state, amount as f64)?
                            .into_iter()
                            .map(|done| done.id)
                            .collect();
                        VillageRewardOutcome::Science { amount, completed }
                    } else {
                        *state
                            .economy
                            .ai_science_pool_by_owner
                            .entry(owner.get())
                            .or_insert(0.0) += amount as f64;
                        VillageRewardOutcome::AiScience { amount }
                    }
                }
            }
        }
        VillageRewardKind::Jednostka => match (unit_type, spawn) {
            // i18n-allow: variant mirrors web VillageRewardKind key
            (Some(type_id), Some((dq, dr))) => {
                let position = PositionDto::new(
                    u16::try_from(dq).unwrap_or(u16::MAX),
                    u16::try_from(dr).unwrap_or(u16::MAX),
                );
                spawn_reward_unit(state, owner, type_id, position);
                VillageRewardOutcome::Unit {
                    type_id: type_id.to_owned(),
                    position,
                }
            }
            _ => grant_gold(state, owner, human, era, rolls),
        },
    };
    Ok(outcome)
}

/// Web `grantGold` (main.ts:31811-31819): amount from `villageGoldAmount(era)` (one roll) and credit to the treasury.
fn grant_gold(
    state: &mut PlayableState,
    owner: PlayerId,
    human: bool,
    era: i64,
    rolls: &mut impl FnMut() -> f64,
) -> VillageRewardOutcome {
    let amount = village_gold_amount(era, &mut *rolls);
    if human {
        state.economy.treasury += amount as f64;
    } else {
        *state
            .economy
            .ai_treasury_by_owner
            .entry(owner.get())
            .or_insert(0.0) += amount as f64;
    }
    VillageRewardOutcome::Gold { amount }
}

/// Search for the reward-unit spawn hex on the state (`find_village_reward_spawn_hex`): passability from
/// terrain of the tile, cities via `city_hex_refs`, units from `state.units`, stack limit `ARMY_STACK_LIMIT`.
fn find_spawn(
    state: &PlayableState,
    explored: &HashSet<(i32, i32)>,
    q: i32,
    r: i32,
    raw_owner: i64,
) -> Option<(i32, i32)> {
    let passable: HashMap<(i32, i32), bool> = state
        .map
        .tiles
        .iter()
        .map(|tile| (key_of(tile.position), tile.terrain.is_passable()))
        .collect();
    let units: Vec<SpawnUnit> = state
        .units
        .iter()
        .map(|unit| {
            let (uq, ur) = key_of(unit.position);
            SpawnUnit {
                owner_id: i64::try_from(unit.owner_id.get()).unwrap_or(i64::MAX),
                q: uq,
                r: ur,
                in_garnizon: false,
            }
        })
        .collect();
    let cities: Vec<CityHexRef> = crate::domain::playable_movement::city_hex_refs(state);
    let input = VillageRewardSpawnInput {
        hut_q: q,
        hut_r: r,
        owner_id: raw_owner,
        units: &units,
        cities: &cities,
        is_passable: |hq: i32, hr: i32| passable.get(&(hq, hr)).copied().unwrap_or(false),
        explored,
        max_radius: None,
        stack_limit: Some(usize::try_from(ARMY_STACK_LIMIT).unwrap_or(usize::MAX)),
    };
    find_village_reward_spawn_hex(&input)
}

/// Web `units.push({... ruch, ...})` for the reward unit (main.ts:31920-31935): movement at world pace,
/// type in `economy.units` (when not `Wojownik`, as for the starting scout).
fn spawn_reward_unit(state: &mut PlayableState, owner: PlayerId, type_id: &str, at: PositionDto) {
    let id = UnitId::new(
        state
            .units
            .iter()
            .map(|unit| unit.id.get())
            .max()
            .unwrap_or(0)
            + 1,
    );
    let ruch = MovementPoints::new(crate::domain::start_found::apply_ruch_swiata_pace(
        base_ruch(type_id),
        &state.params.advanced.world_movement_pace,
    ));
    state.units.push(PlayableUnit {
        id,
        owner_id: owner,
        kind: PlayableUnitKind::Warrior,
        position: at,
        // Web `ruchLeft: 0` in units.push: the reward unit does not move in the turn it appears;
        // full movement (`movement_max`) returns when movement refreshes at the start of the next turn.
        movement: MovementPoints::new(0.0),
        movement_max: ruch,
        selected: false,
    });
    if type_id != "Wojownik" {
        state.economy.units.insert(
            id.get(),
            PlayableReplaceUnit {
                type_id: Some(type_id.to_owned()),
                ..PlayableReplaceUnit::default()
            },
        );
    }
}

/// Web `units.json` `Ruch` for the type (as `first_city::base_ruch`: no definition = 2).
fn base_ruch(type_id: &str) -> f64 {
    parse_units()
        .expect("embedded units.json must parse")
        .into_iter()
        .find(|record| record.jednostka == type_id) // i18n-allow: field name of units.json (game data key)
        .map_or(2.0, |record| record.ruch as f64)
}

/// Web `checkVillageRewardsAlongPath(hexes, ownerId)` (main.ts:31976-31989): each unique hex of the route once,
/// in route order. Returns `true` when at least one village was collected.
pub fn check_village_rewards_along_path(
    state: &mut PlayableState,
    explored: &HashSet<(i32, i32)>,
    path: &[(i32, i32)],
    owner: PlayerId,
    rolls_for: &mut impl FnMut(i32, i32) -> Rng,
) -> Result<bool, PlayableError> {
    let mut seen: BTreeSet<(i32, i32)> = BTreeSet::new();
    let mut collected = false;
    for &(q, r) in path {
        if !seen.insert((q, r)) {
            continue;
        }
        let mut rng = rolls_for(q, r);
        let outcome =
            check_village_reward_at(state, explored, q, r, owner, &mut || rng.next_f64())?;
        if outcome != VillageRewardOutcome::NoVillage {
            collected = true;
        }
    }
    Ok(collected)
}

#[cfg(test)]
mod tests {
    //! Round 2 tests (R-CLAUDE-D6-WIOSKI-NAGRODY-20270101). Expectations computed from pin `07d2fbd72`:
    //! `villageGoldAmount(era)` = `round((20 + floor(rand * 31)) * era)` (era >= 1, mnoznik 1 za epoke),
    //! `pickVillageReward(roll)`: roll < 0.5 gold, < 0.8 science, the rest unit (`villageRewards.ts:79-88`).
    use super::*;
    use crate::domain::ai_turn_core::owner_epoch;
    use crate::domain::playable::{MovementPoints, PlayableUnitKind};
    use crate::domain::playable::{
        PlayableGame, PlayableHexFeatures, PlayableMap, PlayableMapFeatures, PlayablePlayer,
        PlayableTerrain, PlayableTile, StartGameParams,
    };

    const HUMAN: u64 = 1;

    fn plains_corridor(n: u16) -> PlayableState {
        let mut state = PlayableGame::new(StartGameParams::default())
            .expect("start scenario")
            .state()
            .clone();
        state.map = PlayableMap {
            width: n,
            height: 1,
            tiles: (0..n)
                .map(|x| PlayableTile {
                    position: PositionDto::new(x, 0),
                    terrain: PlayableTerrain::Plains,
                    forest: false,
                    passable: true,
                })
                .collect(),
            improvements: Vec::new(),
            features: PlayableMapFeatures::default(),
        };
        state.cities.clear();
        state.units.clear();
        state.planned_marches.clear();
        state.economy = Default::default();
        state
    }

    fn village_at(state: &mut PlayableState, x: u16) {
        state.map.features.hexes.push(PlayableHexFeatures {
            position: PositionDto::new(x, 0),
            river: false,
            river_edges: Vec::new(),
            village: true,
            village_population: 1,
            deposit: None,
            overlay_deposit: None,
            deposit_min_era: None,
        });
    }

    fn has_village(state: &PlayableState, x: u16) -> bool {
        state
            .map
            .features
            .hexes
            .iter()
            .any(|hex| hex.position == PositionDto::new(x, 0) && hex.village)
    }

    fn scripted(values: &[f64]) -> impl FnMut() -> f64 + '_ {
        let mut iter = values.iter().copied();
        move || iter.next().expect("script has too few rolls")
    }

    fn era_of(state: &PlayableState) -> i64 {
        owner_epoch(state, PlayerId::new(HUMAN)).floor().max(1.0) as i64
    }

    #[test]
    fn gold_branch_grants_pinned_amount_and_clears_village() {
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        let era = era_of(&state);
        let before = state.economy.treasury;
        // category roll 0.1 -> gold; amount roll 0.5 -> base 20 + floor(0.5 * 31) = 35.
        let mut rolls = scripted(&[0.1, 0.5]);
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("reward");
        assert_eq!(outcome, VillageRewardOutcome::Gold { amount: 35 * era });
        assert!((state.economy.treasury - before - (35 * era) as f64).abs() < 1e-9);
        assert!(
            !has_village(&state, 2),
            "looted village disappears from the map"
        );
    }

    #[test]
    fn looted_village_does_not_reward_again() {
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        let mut rolls = scripted(&[0.1, 0.5]);
        check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("first visit");
        let after_first = state.clone();
        let mut never = || -> f64 { panic!("second visit does not roll") };
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut never,
        )
        .expect("second visit");
        assert_eq!(outcome, VillageRewardOutcome::NoVillage);
        assert_eq!(state, after_first, "second visit does not change state");
    }

    #[test]
    fn unit_branch_spawns_era_unit_on_free_neighbour() {
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        let era = era_of(&state);
        let before_units = state.units.len();
        let mut rolls = scripted(&[0.9]);
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("reward");
        match village_unit_for_era(era) {
            Some(type_id) => {
                // No occupied hexes: sort (dist 1, undiscovered, q asc) -> (1, 0).
                assert_eq!(
                    outcome,
                    VillageRewardOutcome::Unit {
                        type_id: type_id.to_owned(),
                        position: PositionDto::new(1, 0),
                    }
                );
                assert_eq!(state.units.len(), before_units + 1);
                let spawned = state.units.last().expect("reward unit");
                assert_eq!(spawned.owner_id, PlayerId::new(HUMAN));
                assert_eq!(spawned.kind, PlayableUnitKind::Warrior);
                assert_eq!(spawned.position, PositionDto::new(1, 0));
                // Web `units.push({... ruch, ruchLeft: 0})` (main.ts:31926-31936): no movement in the turn it appears.
                assert_eq!(
                    spawned.movement.get(),
                    0.0,
                    "reward unit does not move in the turn it appears (web ruchLeft: 0)"
                );
                assert!(spawned.movement_max.get() > 0.0, "maximum movement is kept");
            }
            None => {
                // Era >= 3: no reward unit -> gold fallback (web: no space/unit).
                assert!(matches!(outcome, VillageRewardOutcome::Gold { .. }));
            }
        }
    }

    #[test]
    fn unit_reward_regains_full_movement_next_turn() {
        // Web: ruchLeft 0 in the turn the unit appears; the next turn refreshes movement (`advance_turn`: movement = movement_max).
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        let mut rolls = scripted(&[0.9]);
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("reward");
        assert!(
            matches!(outcome, VillageRewardOutcome::Unit { .. }),
            "era 1 yields a reward unit"
        );
        let spawned_id = state.units.last().expect("reward unit").id;
        let mut game = PlayableGame::from_state(state);
        game.advance_turn().expect("next turn");
        let after = game
            .state()
            .units
            .iter()
            .find(|unit| unit.id == spawned_id)
            .expect("reward unit after the turn");
        assert!(
            after.movement.get() > 0.0,
            "movement returns in the next turn"
        );
        assert_eq!(after.movement, after.movement_max);
    }

    #[test]
    fn tech_branch_without_research_falls_back_to_gold() {
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        let era = era_of(&state);
        // roll 0.6 -> science; no research (`player.badana` null) -> gold; amount roll 0.0 -> base 20.
        let mut rolls = scripted(&[0.6, 0.0]);
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("reward");
        assert_eq!(outcome, VillageRewardOutcome::Gold { amount: 20 * era });
    }

    #[test]
    fn failed_science_step_keeps_village_on_map() {
        use crate::domain::player_research::FORCE_VILLAGE_SCIENCE_ERROR;
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        // Research in progress, so the science branch reaches the atomic step.
        state
            .economy
            .human_research_by_owner
            .entry(HUMAN)
            .or_default()
            .current = Some("rolnictwo".to_owned());
        FORCE_VILLAGE_SCIENCE_ERROR.with(|flag| flag.set(true));
        // category roll 0.6 -> science; test seam forces an error in `grant_village_science`.
        let mut rolls = scripted(&[0.6]);
        let result = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        );
        FORCE_VILLAGE_SCIENCE_ERROR.with(|flag| flag.set(false));
        assert!(result.is_err(), "science step error returns to the caller");
        assert!(
            has_village(&state, 2),
            "village stays on the map after the reward error"
        );
        let population = state
            .map
            .features
            .hexes
            .iter()
            .find(|hex| hex.position == PositionDto::new(2, 0))
            .map(|hex| hex.village_population);
        assert_eq!(population, Some(1), "village population restored");
    }

    #[test]
    fn village_reward_gate_is_primary_human_seat_only() {
        use crate::domain::player_research::is_primary_human_owner;
        assert!(is_primary_human_owner(PlayerId::new(HUMAN)));
        assert!(!is_primary_human_owner(PlayerId::new(2)));
    }

    #[test]
    fn check_village_reward_at_refuses_secondary_human_seat() {
        // Nit from review finding 2 (round 2): the public function must not credit science to the primary seat for the second
        // human seat. Empty roll script: every roll consumption calls `expect` and aborts the test.
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        state.players.push(PlayablePlayer {
            id: PlayerId::new(2),
            name: "Second seat".to_owned(),
            civilization: "test".to_owned(),
            is_human: true,
        });
        let mut rolls = scripted(&[]);
        let result = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(2),
            &mut rolls,
        );
        assert_eq!(result, Ok(VillageRewardOutcome::NoVillage));
        assert!(has_village(&state, 2), "village stays on the map");
        assert_eq!(
            state
                .economy
                .human_research_by_owner
                .get(&HUMAN)
                .and_then(|p| p.current.clone()),
            None,
            "no research for the primary seat"
        );
    }

    #[test]
    fn ai_move_over_village_loots_it_and_pays_ai_owner() {
        // Web `checkVillageRewardsAlongPath(path, u.ownerId)` (main.ts:42537) for AI movement: the village disappears from the map,
        // and the reward goes to the treasury/science pool/unit of the AI owner (not the player).
        use crate::domain::ai_turn::AiCommand;
        use crate::domain::ai_turn_exec::execute_ai_commands_explored;
        let ai = PlayerId::new(2);
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        state.units.push(PlayableUnit {
            id: UnitId::new(901),
            owner_id: ai,
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(0, 0),
            movement: MovementPoints::new(5.0),
            movement_max: MovementPoints::new(5.0),
            selected: false,
        });
        let treasury_before = state.economy.treasury;
        let units_before = state.units.len();
        let commands = [AiCommand::Move {
            unit_id: 901,
            to_q: 3,
            to_r: 0,
        }];
        let report = execute_ai_commands_explored(&mut state, ai, &commands, None, &HashSet::new());
        assert_eq!(report.moved, 1, "AI move executed");
        assert!(
            !has_village(&state, 2),
            "AI move through the village collects it"
        );
        assert!(
            (state.economy.treasury - treasury_before).abs() < 1e-9,
            "player treasury untouched"
        );
        let ai_gold = state
            .economy
            .ai_treasury_by_owner
            .get(&ai.get())
            .copied()
            .unwrap_or(0.0);
        let ai_science = state
            .economy
            .ai_science_pool_by_owner
            .get(&ai.get())
            .copied()
            .unwrap_or(0.0);
        let spawned = state.units.len() > units_before;
        assert!(
            ai_gold > 0.0 || ai_science > 0.0 || spawned,
            "reward goes to the AI owner (gold, science or unit)"
        );
    }

    #[test]
    fn move_unit_over_village_loots_it_and_serde_keeps_it_looted() {
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        state.units.push(PlayableUnit {
            id: UnitId::new(900),
            owner_id: PlayerId::new(HUMAN),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(0, 0),
            movement: MovementPoints::new(5.0),
            movement_max: MovementPoints::new(5.0),
            selected: false,
        });
        let mut game = PlayableGame::from_state(state);
        game.select_unit(900).expect("unit selection");
        game.move_unit(900, PositionDto::new(3, 0))
            .expect("move through the village");
        assert!(
            !has_village(game.state(), 2),
            "move through the village collects it"
        );
        // The session state (including `map.features`) goes through serde without regenerating the map from the seed, so
        // the looted village stays looted after loading. The `save_json`/`load_json` path is
        // `cfg(not(test))` and is not executed here.
        let saved = serde_json::to_string(game.state()).expect("save state");
        let loaded: PlayableState = serde_json::from_str(&saved).expect("load state");
        assert!(
            !has_village(&loaded, 2),
            "looted village does not come back after load"
        );
    }

    #[test]
    fn march_reveals_route_before_choosing_reward_spawn_hex() {
        // Web `main.ts:31636` adds the route visibility to `explored` before `checkVillageRewardsAlongPath`
        // (`:31643`). Warrior (8, 0) marches to (3, 0) through the village (5, 0): both free neighbours (4, 0) and
        // (6, 0) are explored by then, so the smaller `q` wins. Without the route reveal (4, 0) is still unexplored.
        let mut state = plains_corridor(14);
        village_at(&mut state, 5);
        let turn = state.turn;
        state.params.seed = (0..100_000u32)
            .find(|&seed| village_rolls(seed, turn, 5, 0).next_f64() > 0.9)
            .expect("seed with a unit reward");
        state.units.push(PlayableUnit {
            id: UnitId::new(900),
            owner_id: PlayerId::new(HUMAN),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(8, 0),
            movement: MovementPoints::new(5.0),
            movement_max: MovementPoints::new(5.0),
            selected: false,
        });
        let mut game = PlayableGame::from_state(state);
        crate::domain::dto_bridge::session_render_layers(&mut game, None).expect("initial fog");
        game.select_unit(900).expect("unit selection");
        game.move_unit(900, PositionDto::new(3, 0))
            .expect("move through the village");
        let spawned = game
            .state()
            .units
            .iter()
            .find(|unit| unit.id != UnitId::new(900))
            .expect("reward unit");
        assert_eq!(spawned.position, PositionDto::new(4, 0));
    }

    #[test]
    fn spawn_search_skips_foreign_city_hex_g10() {
        // Hand-written (independent of the web vectors): the only passable neighbour of the hut (1, 0) has a foreign city.
        // All other hexes are out of range; without the city the same hex is a valid spawn (control).
        let passable = |q: i32, r: i32| (q, r) == (1, 0);
        let explored = HashSet::new();
        let units: [SpawnUnit; 0] = [];
        let foreign = [CityHexRef {
            q: 1,
            r: 0,
            owner_id: 2,
            ma_mur: None,
        }];
        let with_city = VillageRewardSpawnInput {
            hut_q: 0,
            hut_r: 0,
            owner_id: 1,
            units: &units,
            cities: &foreign,
            is_passable: passable,
            explored: &explored,
            max_radius: Some(1),
            stack_limit: None,
        };
        assert_eq!(find_village_reward_spawn_hex(&with_city), None);
        let without: [CityHexRef; 0] = [];
        let control = VillageRewardSpawnInput {
            cities: &without,
            ..with_city
        };
        assert_eq!(find_village_reward_spawn_hex(&control), Some((1, 0)));
    }
}
