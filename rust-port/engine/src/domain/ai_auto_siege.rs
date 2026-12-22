//! R-CLAUDE-TURA-AI-D-B3-20261222: AI sieges: start after the AI loop (web `scanAutoSiegesAfterAiTurn`) and the
//! new decision in every turn of a running siege (web `maybeAiAssaultAfterMachines`).
//!
//! Web source (pin `07d2fbd72`, `gra/src/main.ts`): `validateActiveSieges` (`:18019`), `scanAutoSiegesAfterAiTurn`
//! (`:18040`, run after the owner loop), `startMapSiege` / `commitBesiege` (`:17977`, `:17902`),
//! `buildAiSiegeEngine` (`:18279`, gates of `siege-engine-build.ts`), `executeSilentSiegeStorm` (`:36730`),
//! `maybeAiAssaultAfterMachines` (`:18126`, called by the siege tick `:38870-38873`, see
//! [`crate::domain::siege_surrender::run_siege_turn`]).
//! An AI never moves onto a foreign walled city (`executeAiCityMove` rejects the move); it takes such a city by
//! standing next to it, which this scan turns into a siege or a storm.
//!
//! ## Deviations (documented, not hidden)
//! 1. Silent storm with a siege engine against a defended city (`finishSiegeStormBattle`: auto battle, losses,
//!    retreat, capture) is not ported: the siege is started (or, in a running siege, goes on) and the result is
//!    [`AutoSiegeOutcome::StormDeferred`]. Web would fight the battle in that turn; here only starvation can take
//!    a defended city.
//! 2. An AI-AI capture without battle returns the D-ZMA-7 error of `apply_storm_capture`; the siege is started
//!    or goes on instead. Starvation capitulation works for both.
//! 3. A siege without a recorded besieger (imported saves) is left alone: web ends it, but the port cannot tell
//!    it from a web `siegeBesiegerByCity` entry it never stored.
//! 4. Barbarians are not units of the session state, so they never besiege here.
//! 5. `siegeTurnByCity` of an imported web save stays raw in `war.opaque` (web city ids): the typed counter of
//!    such a siege starts at 1 on its first tick.

use std::collections::BTreeSet;

use crate::domain::ai_siege::{
    decide_ai_siege_stance, AiSiegeStance, SiegeDefenceCity, SiegeStrengthUnit,
};
use crate::domain::ai_turn_attack::unit_record;
use crate::domain::ai_turn_purchase::{
    deduct_owner_stock, owner_stock, owner_treasury, recruited_unit_movement, unit_gold_cost,
};
use crate::domain::brake_power_army::is_siege_unit;
use crate::domain::city_capture_apply::{apply_storm_capture, end_map_siege_state};
use crate::domain::diplomacy::is_relation_at_war;
use crate::domain::diplomacy_siege_war_gate::{
    auto_siege_candidate_for_scan, is_siege_still_valid, siege_battle_side_owners,
    SiegeBattleSideOwners, SiegeCity, SiegeUnit,
};
use crate::domain::playable::{
    MovementPoints, PlayableReplaceUnit, PlayableState, PlayableTerrain, PlayableUnit,
    PlayableUnitKind,
};
use crate::domain::playable_movement::ruch_jednostka_of;
use crate::domain::recruitment::manpower::ManpowerHealUnit;
use crate::domain::siege_battle_adapter::{
    append_ready_machines_to_roster, city_has_defenders, collect_atk_roster_near_city,
    collect_siege_def_roster, MilitiaParams, RosterUnit,
};
use crate::domain::siege_battle_adapter_playable::{PlayableSiegeInputs, WALL_BUILDINGS};
use crate::domain::siege_battle_apply::{
    session_data, siege_inputs_with_deals, ApplyRosters, CityCaptureRequested,
};
use crate::domain::siege_engine_build::{
    is_siege_engine_def, siege_engine_build_option, ArmyUnit, SiegeEngineBuildContext,
    SiegeEngineUnitDef, TurnState,
};
use crate::domain::siege_nearby_lock::{besiege_lock_targets, LockUnit};
use crate::domain::siege_surrender::SiegeEngineBuilds;
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::unit_health::heal_max_hp;
use crate::domain::{CityId, PlayerId, UnitId};

/// What the scan did with one candidate city.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AutoSiegeOutcome {
    /// `decideAISiegeStance` said `retreat`.
    Retreat,
    /// Siege started (`startMapSiege`), no engine built.
    Besieged,
    /// Siege started and one engine of the `siege_build` stance bought.
    BesiegedWithEngine,
    /// Undefended city taken by the storm.
    Captured,
    /// Storm against defenders not ported: siege started or continued instead (deviation 1 and 2).
    StormDeferred,
    /// Running siege lifted because the sides are no longer at war (`executeSilentSiegeStorm`).
    Lifted,
}

/// One candidate of the scan.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AutoSiegeEntry {
    pub city_id: u64,
    pub besieger: u64,
    pub stance: AiSiegeStance,
    pub outcome: AutoSiegeOutcome,
}

fn at_war(state: &PlayableState, a: i64, b: i64) -> bool {
    let (Ok(a), Ok(b)) = (u64::try_from(a), u64::try_from(b)) else {
        return false;
    };
    a != b
        && state
            .war
            .diplomacy
            .relation(PlayerId::new(a), PlayerId::new(b))
            .is_some_and(is_relation_at_war)
}

fn owner_raw(owner: PlayerId) -> i64 {
    i64::try_from(owner.get()).unwrap_or(i64::MAX)
}

/// The gate functions use web ids for the human seat (`0`); AI ids are used as they are.
fn web_owner(owner: PlayerId) -> i64 {
    let raw = owner_raw(owner);
    if raw == HUMAN_OWNER_ID {
        0
    } else {
        raw
    }
}

fn state_owner(web: i64) -> i64 {
    if web == 0 {
        HUMAN_OWNER_ID
    } else {
        web
    }
}

fn gate_city(state: &PlayableState, city_id: CityId) -> Option<SiegeCity> {
    let city = state.cities.iter().find(|c| c.id == city_id)?;
    let ma_mur = state
        .stores
        .buildings_by_city
        .get(&city_id.get())
        .is_some_and(|built| built.iter().any(|b| WALL_BUILDINGS.contains(&b.as_str())));
    Some(SiegeCity {
        q: i64::from(city.position.x()),
        r: i64::from(city.position.y()),
        owner_id: web_owner(city.owner_id),
        ma_mur,
        oblegane: state.oblegane.contains(&city_id),
    })
}

fn gate_units(state: &PlayableState) -> Vec<SiegeUnit> {
    state
        .units
        .iter()
        .map(|u| SiegeUnit {
            q: i64::from(u.position.x()),
            r: i64::from(u.position.y()),
            owner_id: web_owner(u.owner_id),
        })
        .collect()
}

/// Web `validateActiveSieges`: a siege ends without war or without a besieger unit next to the city.
/// Returns the cities whose siege ended.
pub fn validate_active_sieges(state: &mut PlayableState) -> Vec<u64> {
    let besieged: Vec<CityId> = state
        .cities
        .iter()
        .filter(|c| state.oblegane.contains(&c.id))
        .map(|c| c.id)
        .collect();
    let mut ended = Vec::new();
    for city_id in besieged {
        let Some(besieger) = state
            .siege_city
            .get(&city_id)
            .and_then(|f| f.oblegajacy_owner_id)
        else {
            continue;
        };
        let Some(city) = gate_city(state, city_id) else {
            continue;
        };
        let valid = is_siege_still_valid(&city, web_owner(besieger), &gate_units(state), |a, b| {
            at_war(state, state_owner(a), state_owner(b))
        });
        if !valid {
            end_map_siege_state(state, city_id);
            ended.push(city_id.get());
        }
    }
    ended
}

/// Web `startMapSiege` + `commitBesiege` for an AI besieger: every adjacent unit of the besieger is locked.
fn start_map_siege(state: &mut PlayableState, city_id: CityId, besieger: PlayerId) {
    let Some(city) = state.cities.iter().find(|c| c.id == city_id) else {
        return;
    };
    let (q, r) = (i64::from(city.position.x()), i64::from(city.position.y()));
    state.oblegane.insert(city_id);
    let fields = state.siege_city.entry(city_id).or_default();
    fields.oblegajacy_owner_id = Some(besieger);
    fields.siege_capitulation_pending = false;
    fields.siege_starve_start_max_hp = None;
    fields.siege_turn = 1;
    let lock: Vec<LockUnit> = state
        .units
        .iter()
        .map(|u| LockUnit {
            owner_id: owner_raw(u.owner_id),
            q: i64::from(u.position.x()),
            r: i64::from(u.position.y()),
            in_garnizon: false,
            oblega_city_id: None,
            explicit_stack_group_id: None,
        })
        .collect();
    let targets = besiege_lock_targets(&lock, q, r, owner_raw(besieger), None);
    if targets.is_empty() {
        end_map_siege_state(state, city_id);
        return;
    }
    for index in targets {
        let unit = &mut state.units[index];
        unit.movement = MovementPoints::new(0.0);
        state.oblega_city_by_unit.insert(unit.id, city_id);
    }
}

/// Web `runtimeUnitToSiegeUnit`.
fn strength_unit(state: &PlayableState, unit_id: &str) -> Option<SiegeStrengthUnit> {
    let id: u64 = unit_id.parse().ok()?;
    let unit = state.units.iter().find(|u| u.id.get() == id)?;
    let rj = ruch_jednostka_of(state, unit);
    let type_id = rj.type_id.clone().unwrap_or_else(|| "Wojownik".to_owned());
    let record = unit_record(&type_id).or_else(|| unit_record("Wojownik"))?;
    let entry = state.economy.units.get(&id);
    let health = entry.and_then(|e| e.hp).unwrap_or_else(|| {
        let live = ManpowerHealUnit {
            id: id.to_string(),
            owner_id: rj.owner_id,
            type_id: type_id.clone(),
            category: rj.category.clone(),
            hp: None,
            hp_max: entry.and_then(|e| e.hp_max),
            parametry_bonus_proc: entry.and_then(|e| e.parametry_bonus_proc),
            battles_survived: entry.and_then(|e| e.battles_survived),
            q: None,
            r: None,
            in_garnizon: None,
        };
        heal_max_hp(Some(record), Some(&live))
    });
    #[allow(clippy::cast_precision_loss)]
    let stat = |v: i64| v as f64;
    Some(SiegeStrengthUnit {
        attack: stat(record.melee_attack),
        defence: stat(record.melee_defence),
        charge: stat(record.charge_bonus.unwrap_or(record.uderzenie)),
        armour: stat(record.armor.unwrap_or(record.pancerz)),
        weapon_damage: Some(stat(record.weapon_damage)),
        health,
    })
}

/// Web `terenBazowy` of the city hex in the session terrain model.
fn base_terrain(state: &PlayableState, city_id: CityId) -> &'static str {
    let tile = state
        .cities
        .iter()
        .find(|c| c.id == city_id)
        .and_then(|c| state.map.tile(c.position));
    match tile.map(|t| t.terrain) {
        Some(PlayableTerrain::Hills) => "Wzgorza",
        Some(PlayableTerrain::Water) => "Morze",
        _ => "Rownina",
    }
}

/// Web `buildSiegeCityFromRuntime`: the garrison is every unit of the city owner within one hex.
fn defence_city(state: &PlayableState, city_id: CityId) -> Option<SiegeDefenceCity> {
    let city = state.cities.iter().find(|c| c.id == city_id)?;
    let (q, r) = (i32::from(city.position.x()), i32::from(city.position.y()));
    let garrison = state
        .units
        .iter()
        .filter(|u| {
            u.owner_id == city.owner_id
                && crate::domain::pathfinding::ruch_jednostek::hex_distance(
                    i32::from(u.position.x()),
                    i32::from(u.position.y()),
                    q,
                    r,
                ) <= 1
        })
        .filter_map(|u| strength_unit(state, &u.id.get().to_string()))
        .collect();
    let has_garrison_building = state
        .stores
        .buildings_by_city
        .get(&city_id.get())
        .is_some_and(|built| built.iter().any(|b| b == "garnizon"));
    Some(SiegeDefenceCity {
        terrain: base_terrain(state, city_id).to_owned(),
        garrison,
        population: f64::from(city.population),
        has_garrison_building,
    })
}

/// Web `siegeRosterOwnerIds` for a siege anchored on `anchor`.
fn side_owners(inputs: &PlayableSiegeInputs, anchor: &RosterUnit) -> SiegeBattleSideOwners {
    siege_battle_side_owners(
        anchor.owner_id,
        inputs.city.owner_id,
        inputs.units.iter().map(|u| u.owner_id),
        |a, b| inputs.relations.are_enemies(a, b),
        |a, b| inputs.relations.allied(a, b),
    )
}

/// Web `collectSiegeAtkRoster` (besieger and allies at war with the city owner).
fn attack_roster(inputs: &PlayableSiegeInputs, anchor: &RosterUnit) -> Vec<RosterUnit> {
    let owners = side_owners(inputs, anchor);
    collect_atk_roster_near_city(
        (inputs.city.q, inputs.city.r),
        anchor,
        &inputs.units,
        Some(&owners.attacker),
    )
}

fn roster_has_engine(roster: &[RosterUnit]) -> bool {
    roster.iter().any(|u| {
        unit_record(&u.type_id).is_some_and(|rec| is_siege_unit(Some(rec.rola_linia.as_str())))
    })
}

/// Web `executeSilentSiegeStorm` for the cases without a battle. `None` = the storm needs the unported battle
/// (the caller starts the siege).
fn silent_storm(
    state: &mut PlayableState,
    city_id: CityId,
    anchor_id: u64,
    inputs: &PlayableSiegeInputs,
    atk_roster: &[RosterUnit],
) -> Option<AutoSiegeOutcome> {
    // Web `fortifiedCityCaptureBlocked`: the city is walled, so only an engine (breach) allows a capture.
    let with_machines = append_ready_machines_to_roster(
        atk_roster,
        &inputs.city,
        atk_roster.first().map_or(-1, |u| u.owner_id),
        inputs.turn,
        &inputs.ready_machines,
    );
    if !roster_has_engine(&with_machines) {
        return Some(AutoSiegeOutcome::Besieged);
    }
    let militia = MilitiaParams::pin();
    let owners = side_owners(inputs, atk_roster.first()?);
    let defended = city_has_defenders(&inputs.city, &inputs.units, &inputs.def_opts, &militia)
        && !collect_siege_def_roster(
            &inputs.city,
            &inputs.units,
            &inputs.def_opts,
            &owners.defender,
            &session_data().ok()?.unit_rows,
            &militia,
        )
        .ok()?
        .roster
        .is_empty();
    if defended {
        return None;
    }
    let anchor = state.units.iter().find(|u| u.id.get() == anchor_id)?;
    let attacker = anchor.owner_id.get();
    let rosters = ApplyRosters {
        city_id: city_id.get(),
        anchor_unit_id: anchor_id,
        atk_roster: &with_machines,
        def_roster: &[],
    };
    let request = CityCaptureRequested {
        city_id: city_id.get(),
        attacker_owner_id: attacker,
        anchor_unit_id: anchor_id,
    };
    let mut trial = state.clone();
    trial.siege_machines_ready.remove(&city_id);
    match apply_storm_capture(&mut trial, &rosters, &request) {
        Ok(result) if result.captured => {
            *state = trial;
            Some(AutoSiegeOutcome::Captured)
        }
        _ => None,
    }
}

/// Web `siegeEngineArmy`: the units locked on the siege of `city_id`; without any, every unit of the besieger
/// next to the city (session units have no stack group).
fn engine_army(state: &PlayableState, city_id: CityId, besieger: PlayerId) -> Vec<&PlayableUnit> {
    let locked: Vec<&PlayableUnit> = state
        .units
        .iter()
        .filter(|u| {
            u.owner_id == besieger && state.oblega_city_by_unit.get(&u.id) == Some(&city_id)
        })
        .collect();
    if !locked.is_empty() {
        return locked;
    }
    state
        .units
        .iter()
        .filter(|u| u.owner_id == besieger && is_next_to_city(state, u, city_id))
        .collect()
}

fn is_next_to_city(state: &PlayableState, unit: &PlayableUnit, city_id: CityId) -> bool {
    state.cities.iter().any(|c| {
        c.id == city_id
            && crate::domain::pathfinding::ruch_jednostek::hex_distance(
                i32::from(unit.position.x()),
                i32::from(unit.position.y()),
                i32::from(c.position.x()),
                i32::from(c.position.y()),
            ) == 1
    })
}

/// Web `buildAiSiegeEngine` + `buildSiegeEngine`: the first allowed engine is bought and joins the siege.
fn build_ai_siege_engine(state: &mut PlayableState, city_id: CityId, besieger: PlayerId) -> bool {
    let Some(city_owner) = state
        .cities
        .iter()
        .find(|c| c.id == city_id)
        .map(|c| c.owner_id)
    else {
        return false;
    };
    let army = engine_army(state, city_id, besieger);
    let Some(anchor_position) = army.first().map(|u| u.position) else {
        return false;
    };
    let members: Vec<ArmyUnit> = army
        .iter()
        .map(|u| ArmyUnit {
            owner_id: owner_raw(u.owner_id),
            obleznicza: ruch_jednostka_of(state, u).category == "obleznicza",
        })
        .collect();
    let unlocked: BTreeSet<String> = state
        .stores
        .researched_techs_by_owner
        .get(&besieger.get())
        .cloned()
        .unwrap_or_default();
    let treasury = owner_treasury(state, besieger);
    let stock = owner_stock(state, besieger);
    let builds = state
        .siege_city
        .get(&city_id)
        .and_then(|f| f.siege_engine_builds_this_turn);
    let built_this_turn = builds
        .filter(|b| b.turn == state.turn)
        .map_or(0, |b| b.count);
    let context = SiegeEngineBuildContext {
        active_siege: state.oblegane.contains(&city_id),
        at_war: at_war(state, owner_raw(besieger), owner_raw(city_owner)),
        owner_id: owner_raw(besieger),
        turn: i64::from(state.turn),
        army: &members,
        turn_state: builds.map(|b| TurnState {
            turn: i64::from(b.turn),
            count: f64::from(b.count),
        }),
        unlocked_techs: &unlocked,
        treasury,
        stock: &stock,
    };
    let Ok(records) = crate::data::units_combat::parse_units() else {
        return false;
    };
    let choice = records
        .iter()
        .filter(|rec| is_siege_engine_def(Some(rec.typ.as_str())))
        .find_map(|rec| {
            let def = SiegeEngineUnitDef {
                typ: Some(rec.typ.clone()),
                tech: Some(rec.tech.clone()),
                stock_source: crate::domain::ai_turn_purchase::stock_source_of(rec),
            };
            let cost = unit_gold_cost(state, besieger, &rec.jednostka).unwrap_or(f64::INFINITY);
            let option = siege_engine_build_option(&def, &context, cost);
            option
                .allowed
                .then(|| (rec.jednostka.clone(), option.cost_money, option.cost_stock))
        });
    let Some((type_id, cost_money, cost_stock)) = choice else {
        return false;
    };
    state
        .economy
        .ai_treasury_by_owner
        .insert(besieger.get(), treasury - cost_money);
    deduct_owner_stock(state, besieger, &cost_stock);
    let turn = state.turn;
    state
        .siege_city
        .entry(city_id)
        .or_default()
        .siege_engine_builds_this_turn = Some(SiegeEngineBuilds {
        turn,
        count: built_this_turn.saturating_add(1),
    });
    let id = UnitId::new(state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1);
    let movement = MovementPoints::new(recruited_unit_movement(
        &type_id,
        &state.params.advanced.world_movement_pace,
    ));
    state.units.push(PlayableUnit {
        id,
        owner_id: besieger,
        kind: PlayableUnitKind::Warrior,
        position: anchor_position,
        movement: MovementPoints::new(0.0),
        movement_max: movement,
        selected: false,
    });
    state.economy.units.insert(
        id.get(),
        PlayableReplaceUnit {
            type_id: Some(type_id),
            ..PlayableReplaceUnit::default()
        },
    );
    state.oblega_city_by_unit.insert(id, city_id);
    true
}

/// Web `maybeAiAssaultAfterMachines(city, siegeTurn)` (`main.ts:18126-18152`): an AI besieger decides again in a
/// running siege. `siege_build` buys one engine, `assault` runs the silent storm, the other stances wait. `None`
/// when there is no AI besieger with a unit next to the city.
pub fn ai_siege_turn(
    state: &mut PlayableState,
    city_id: CityId,
    siege_turn: u32,
) -> Option<AutoSiegeEntry> {
    if !state.oblegane.contains(&city_id) {
        return None;
    }
    let besieger = state.siege_city.get(&city_id)?.oblegajacy_owner_id?;
    let city = gate_city(state, city_id)?;
    if owner_raw(besieger) == HUMAN_OWNER_ID || web_owner(besieger) == city.owner_id {
        return None;
    }
    let anchor_id = state
        .units
        .iter()
        .find(|u| u.owner_id == besieger && is_next_to_city(state, u, city_id))?
        .id
        .get();
    let inputs = siege_inputs_with_deals(state, city_id.get(), None).ok()?;
    let anchor = inputs
        .units
        .iter()
        .find(|u| u.id == anchor_id.to_string())?;
    let atk_roster = attack_roster(&inputs, anchor);
    let army: Vec<SiegeStrengthUnit> = atk_roster
        .iter()
        .filter_map(|u| strength_unit(state, &u.id))
        .collect();
    let defence = defence_city(state, city_id)?;
    let machines_ready = state
        .siege_machines_ready
        .get(&city_id)
        .map_or(0, |ready| u32::try_from(ready.len()).unwrap_or(u32::MAX));
    let stance = decide_ai_siege_stance(&army, &defence, siege_turn, machines_ready).stance;
    let outcome = match stance {
        AiSiegeStance::SiegeBuild => {
            if build_ai_siege_engine(state, city_id, besieger) {
                AutoSiegeOutcome::BesiegedWithEngine
            } else {
                AutoSiegeOutcome::Besieged
            }
        }
        // Web `classifyCityAttack`: only a walled city is a siege.
        AiSiegeStance::Assault if city.ma_mur => {
            if at_war(state, owner_raw(besieger), state_owner(city.owner_id)) {
                silent_storm(state, city_id, anchor_id, &inputs, &atk_roster)
                    .unwrap_or(AutoSiegeOutcome::StormDeferred)
            } else {
                end_map_siege_state(state, city_id);
                AutoSiegeOutcome::Lifted
            }
        }
        AiSiegeStance::Assault | AiSiegeStance::SiegeStarve | AiSiegeStance::Retreat => {
            AutoSiegeOutcome::Besieged
        }
    };
    Some(AutoSiegeEntry {
        city_id: city_id.get(),
        besieger: besieger.get(),
        stance,
        outcome,
    })
}

/// Web `scanAutoSiegesAfterAiTurn`: validate active sieges, then every walled city with an enemy unit next to
/// it gets a stance (`decideAISiegeStance`, a fresh siege state since ended sieges are forgotten).
pub fn scan_auto_sieges_after_ai_turn(state: &mut PlayableState) -> Vec<AutoSiegeEntry> {
    validate_active_sieges(state);
    let city_ids: Vec<CityId> = state.cities.iter().map(|c| c.id).collect();
    let mut entries = Vec::new();
    for city_id in city_ids {
        let Some(city) = gate_city(state, city_id) else {
            continue;
        };
        let units = gate_units(state);
        let Some(context) = auto_siege_candidate_for_scan(
            &city,
            &units,
            |a, b| at_war(state, state_owner(a), state_owner(b)),
            |owner| owner == 0,
            |_| false,
        ) else {
            continue;
        };
        let anchor_id = state.units[context.atakujacy_idx].id.get();
        let besieger = state.units[context.atakujacy_idx].owner_id;
        let Ok(inputs) = siege_inputs_with_deals(state, city_id.get(), None) else {
            continue;
        };
        let Some(anchor) = inputs.units.iter().find(|u| u.id == anchor_id.to_string()) else {
            continue;
        };
        let atk_roster = attack_roster(&inputs, anchor);
        let army: Vec<SiegeStrengthUnit> = atk_roster
            .iter()
            .filter_map(|u| strength_unit(state, &u.id))
            .collect();
        let Some(defence) = defence_city(state, city_id) else {
            continue;
        };
        let stance = decide_ai_siege_stance(&army, &defence, 0, 0).stance;
        let outcome = match stance {
            AiSiegeStance::Retreat => AutoSiegeOutcome::Retreat,
            AiSiegeStance::Assault => {
                let outcome = silent_storm(state, city_id, anchor_id, &inputs, &atk_roster);
                if outcome != Some(AutoSiegeOutcome::Captured) {
                    start_map_siege(state, city_id, besieger);
                }
                outcome.unwrap_or(AutoSiegeOutcome::StormDeferred)
            }
            AiSiegeStance::SiegeStarve => {
                start_map_siege(state, city_id, besieger);
                AutoSiegeOutcome::Besieged
            }
            AiSiegeStance::SiegeBuild => {
                start_map_siege(state, city_id, besieger);
                if build_ai_siege_engine(state, city_id, besieger) {
                    AutoSiegeOutcome::BesiegedWithEngine
                } else {
                    AutoSiegeOutcome::Besieged
                }
            }
        };
        entries.push(AutoSiegeEntry {
            city_id: city_id.get(),
            besieger: besieger.get(),
            stance,
            outcome,
        });
    }
    entries
}
