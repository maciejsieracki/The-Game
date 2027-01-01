//! R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (runda 2): wykonanie nagrody z wioski neutralnej na stanie sesji.
//!
//! Pin: `07d2fbd72`, web `checkVillageRewardAt` (`gra/src/main.ts:31794-31974`) i `checkVillageRewardsAlongPath`
//! (`main.ts:31976-31989`). Pure functions (category roll, amount, science progress, unit choice, spawn hex search)
//! heksu spawnu) sa w [`super::village_rewards`]; ten modul je skleja ze stanem sesji.
//!
//! Scope of this round (player path):
//! - zdjecie wioski z mapy (`map.features`, web `hex.wioska.istnieje = false`, `ludnosc = 0`); zapis stanu
//!   obejmuje zmiane, wiec zlupiona wioska nie wraca po zapisie i wczytaniu (web `lootedVillageHexKeys`);
//! - reward: gold (player treasury), science (`grant_village_science`, `researchStep` at once), unit
//!   (`PlayableUnit` na heksie spawnu, `economy.units` gdy typ inny niz `Wojownik`), fallback na zloto
//!   (web fallbacks: no active research; no space or unit);
//! - rolls: stream injected as `FnMut() -> f64` (web `Math.random`); consumption order as in the web:
//!   roll kategorii, potem (tylko dla zlota lub fallbacku zlota) roll kwoty.
//!
//! AI and city-state movement (web G5, `main.ts:42537`) is hooked in `ai_turn_exec::exec_move` (round 4).
//! Known gaps (explicit): scouts (G6), march at end of turn (G7), immediate `researchStep` for AI (here: pool +
//! `ai_research_current_by_owner`), exclusion of military units on foreign territory (state has no hex owner:
//! `None` = no exclusion), UI message/event, era change from research (`reconcilePlayerEraFromResearch`);
//! second human seat (D6-33 HOT-SEAT): the player-path hook (`playable_movement`) gates the owner with
//! [`is_primary_human_owner`], because research (`current_research`, `grant_village_science`) works only on the
//! primary seat. Village rewards are not executed for the second human seat (explicit gap).
//! Bledy nagrody (`Err`) cofaja zdjecie wioski z mapy; wywolujacy dostaje `Err` i moze je zglosic.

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

/// Strumien losowan nagrod dla jednego heksu: pochodny od ziarna gry, tury i wspolrzednych, wiec zapis i
/// the same input always gives the same result (no counter in the state). Web uses `Math.random`; the port injects this stream.
pub fn village_rolls(seed: u32, turn: u32, q: i32, r: i32) -> Rng {
    let mixed = seed
        ^ turn.wrapping_mul(0x9E37_79B9)
        ^ (q as u32).wrapping_mul(0x85EB_CA6B)
        ^ (r as u32).wrapping_mul(0xC2B2_AE35)
        ^ 0x5749_4F53; // "WIOS"
    Rng::from_seed(mixed)
}

/// Wynik wejscia na wioske: czy zebrano (web zwraca `boolean`) i jaka nagroda.
#[derive(Debug, Clone, PartialEq)]
pub enum VillageRewardOutcome {
    /// Heks bez wioski (albo juz zlupiony): nic sie nie dzieje.
    NoVillage,
    /// Gold: amount (player treasury or `ai_treasury_by_owner`).
    Gold { amount: i64 },
    /// Postep nauki: kwota i technologie ukonczone od razu przez `researchStep`.
    Science { amount: i64, completed: Vec<String> },
    /// Postep nauki dla AI: pula zasilona, wykonanie badan w fazie AI (luka, zob. modul).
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

/// Wspolrzedne heksu jako `(q, r)` (`PositionDto.x` = q, `.y` = r).
fn key_of(position: PositionDto) -> (i32, i32) {
    (i32::from(position.x()), i32::from(position.y()))
}

/// Web `checkVillageRewardAt(q, r, ownerId)` na stanie sesji. `explored` = odkryte heksy wlasciciela
/// (web `exploredHexes`). `rolls` = wstrzykiwany strumien losowan (web `Math.random`).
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
    // Luka jawna (hot-seat, D6-33): drugie miejsce ludzkie nie dostaje nagrod z wiosek. Guard tu, a nie tylko
    // w haku marszu, zamyka publiczna funkcje: wioska zostaje na mapie, a losowania nie sa zuzywane.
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

/// Czesc nagrody po zdjeciu wioski z mapy (od losowania kategorii). Bledy pochodza tylko z krokow atomowych.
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

    // Web `findVillageRewardSpawnHex` liczone raz, przed losowaniem (main.ts:31823-31833).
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

/// Web `grantGold` (main.ts:31811-31819): kwota z `villageGoldAmount(era)` (jeden roll) i zapis do skarbca.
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

/// Web `checkVillageRewardsAlongPath(hexes, ownerId)` (main.ts:31976-31989): kazdy unikalny heks trasy raz,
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
    //! Testy rundy 2 (R-CLAUDE-D6-WIOSKI-NAGRODY-20270101). Oczekiwania liczone z pinu `07d2fbd72`:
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
            .expect("scenariusz startowy")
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
        move || iter.next().expect("za malo losowan w skrypcie")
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
        // roll kategorii 0.1 -> zloto; roll kwoty 0.5 -> baza 20 + floor(0.5 * 31) = 35.
        let mut rolls = scripted(&[0.1, 0.5]);
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut rolls,
        )
        .expect("nagroda");
        assert_eq!(outcome, VillageRewardOutcome::Gold { amount: 35 * era });
        assert!((state.economy.treasury - before - (35 * era) as f64).abs() < 1e-9);
        assert!(!has_village(&state, 2), "zlupiona wioska znika z mapy");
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
        .expect("pierwsza wizyta");
        let after_first = state.clone();
        let mut never = || -> f64 { panic!("druga wizyta nie losuje") };
        let outcome = check_village_reward_at(
            &mut state,
            &HashSet::new(),
            2,
            0,
            PlayerId::new(HUMAN),
            &mut never,
        )
        .expect("druga wizyta");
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
        .expect("nagroda");
        match village_unit_for_era(era) {
            Some(type_id) => {
                // Bez zajetych heksow: sort (dist 1, nieodkryty, q asc) -> (1, 0).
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
                // Web `units.push({... ruch, ruchLeft: 0})` (main.ts:31926-31936): bez ruchu w turze pojawienia.
                assert_eq!(
                    spawned.movement.get(),
                    0.0,
                    "reward unit does not move in the turn it appears (web ruchLeft: 0)"
                );
                assert!(spawned.movement_max.get() > 0.0, "ruch maksymalny zostaje");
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
        .expect("nagroda");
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
        .expect("nagroda");
        assert_eq!(outcome, VillageRewardOutcome::Gold { amount: 20 * era });
    }

    #[test]
    fn failed_science_step_keeps_village_on_map() {
        use crate::domain::player_research::FORCE_VILLAGE_SCIENCE_ERROR;
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        // Badanie w toku, zeby galaz nauki doszla do kroku atomowego.
        state
            .economy
            .human_research_by_owner
            .entry(HUMAN)
            .or_default()
            .current = Some("rolnictwo".to_owned());
        FORCE_VILLAGE_SCIENCE_ERROR.with(|flag| flag.set(true));
        // roll kategorii 0.6 -> nauka; test seam wymusza blad `grant_village_science`.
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
        assert!(result.is_err(), "blad kroku nauki wraca do wywolujacego");
        assert!(
            has_village(&state, 2),
            "wioska zostaje na mapie po bledzie nagrody"
        );
        let population = state
            .map
            .features
            .hexes
            .iter()
            .find(|hex| hex.position == PositionDto::new(2, 0))
            .map(|hex| hex.village_population);
        assert_eq!(population, Some(1), "populacja wioski przywrocona");
    }

    #[test]
    fn village_reward_gate_is_primary_human_seat_only() {
        use crate::domain::player_research::is_primary_human_owner;
        assert!(is_primary_human_owner(PlayerId::new(HUMAN)));
        assert!(!is_primary_human_owner(PlayerId::new(2)));
    }

    #[test]
    fn check_village_reward_at_refuses_secondary_human_seat() {
        // Nit z zarzutu 2 (runda 2): publiczna funkcja nie moze zaliczyc nauki na glownym miejscu dla drugiego
        // miejsca ludzkiego. Pusty skrypt losowan: kazde zuzycie losowania wywola `expect` i przerwie test.
        let mut state = plains_corridor(5);
        village_at(&mut state, 2);
        state.players.push(PlayablePlayer {
            id: PlayerId::new(2),
            name: "Drugie miejsce".to_owned(),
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
        assert!(has_village(&state, 2), "wioska zostaje na mapie");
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
        // Web `checkVillageRewardsAlongPath(path, u.ownerId)` (main.ts:42537) dla ruchu AI: wioska zniknie z mapy,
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
        assert_eq!(report.moved, 1, "ruch AI wykonany");
        assert!(!has_village(&state, 2), "ruch AI przez wioske zbiera ja");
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
        game.select_unit(900).expect("zaznaczenie");
        game.move_unit(900, PositionDto::new(3, 0))
            .expect("ruch przez wioske");
        assert!(!has_village(game.state(), 2), "ruch przez wioske zbiera ja");
        // Stan sesji (w tym `map.features`) przechodzi przez serde bez regeneracji mapy z ziarna, wiec
        // zlupiona wioska zostaje zlupiona po wczytaniu. Sciezka `save_json`/`load_json` jest
        // `cfg(not(test))` i nie jest tu wykonywana.
        let saved = serde_json::to_string(game.state()).expect("zapis stanu");
        let loaded: PlayableState = serde_json::from_str(&saved).expect("wczytanie stanu");
        assert!(
            !has_village(&loaded, 2),
            "zlupiona wioska nie wraca po wczytaniu"
        );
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
