//! R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (position 38 of D6, part A): field battle after a march with attack.
//!
//! Pin `07d2fbd72` (`gra/src/main.ts`):
//! - `tryLaunchMarchAttack` (`:31132-31143`): the target exists, is visible (`currentVisible().has`; the port checks it
//!   at the arrival of the segment, `execute_march_segment_for_unit`) and its distance is `<= 1`; then
//!   `clearPlannedMarch(atk, force=true)` and `openPlayerMapUnitAttack`;
//! - `openPlayerMapUnitAttack` (`:33396-33402`): war consent (`withPlayerWarConsent`); without war, a refusal;
//! - `openPlayerMapUnitAttackCore` (`:33404-33560`): rosters (`collectBarbarianAwareBattleRoster`), `atkStartSnap`,
//!   the pre-battle window (`showPreBattle`): `onCancel` = `hidePreBattle()` without a state change,
//!   `onAuto` = `doMapAutoResolve`;
//! - `doMapAutoResolve` (`:33540-33560`): `rosterFieldPowerM` / `effectiveDefenderM`, `resolveAutoBattleByPower`,
//!   `applyMapBattleOutcomeWithSummary` -> `applyMapBattleOutcome` (`:34431-34730`) -> `applyPostBattleMap`
//!   (`game/post-battle-map.ts:431-467`): losses (`applyAutoLosses`), the winner's move and the loser's retreat.
//!
//! Battle session: [`PlayableFieldBattle`] in [`PlayableState::field_battle`]. The web pre-battle window is not saved
//! (a save made from the window stores the state after the march plan was cleared), so the session is not part of the
//! save ([`PlayableGame::save_snapshot`]).
//!
//! ## Explicit deviations from web (NOT parity; K8 list of the round 1 defence, completed in round 2)
//! 1. Target visibility (`currentVisible().has`, `main.ts:31134`) is checked at the ARRIVAL of the segment
//!    (`execute_march_segment_for_unit`, as `tryLaunchMarchAttack` after `refreshFog`). The order itself refuses a
//!    target hidden by fog ([`PlayableError::AttackTargetHidden`], web `planMarchTo`, `main.ts:31248-31251`).
//! 2. Embarked anchor: `PlayableUnit` has no `embarked` field (web `atkUnit.embarked === true`, `main.ts:33410-33413`);
//!    the port reads the `embarked` field of the movement record of the unit, which is empty in the port state.
//! 3. City on the battle hex (K8 item; ruling of the owner's department, point 2): capture of the city, city walls and
//!    `cityDefenseBreakdownFor` are not ported. Web lines: the city branch of `structureDefenseBonusFor`
//!    (`main.ts:32962-32968`), `cityWallStatusAtHex` in `effectiveDefenderM` (`main.ts:33846`), the capture
//!    `applyCityCaptureAfterBattle` (`game/post-battle-map.ts:493`). Register positions D6-53, D6-54 and D6-73.
//!    The port refuses with [`PlayableError::FieldBattleUnsupported`] before any state change. Fort (+100 %) and
//!    outpost (+50 %) on the hex are ported (`structureDefenseBonusFor`, `main.ts:32961-32990`).
//! 4. Window conditions (`cityDefenseBreakdownFor`, `fieldBattlePlaceInfo`, `main.ts:33351`, `:10812`): the explanatory
//!    text is not ported. The odds (`preBattleSzanseAtkPct`) are kept in the battle session as
//!    [`PlayableFieldBattle::pre_battle_win_atk_pct`]; the bonus of the hex is [`PlayableFieldBattle::struct_bonus_pct`].
//! 5. `seaRaider` (anchor contract of cooperation, `diplomacy-barbarian-cooperation.ts:30`): no field in `PlayableUnit`.
//! 6. Effects of `applyMapBattleOutcome` (`main.ts:34431`) that the port state has no place for. Every item gives the
//!    web code at the pin `07d2fbd72`; none of them is ported here (outside this position or separate D6 positions):
//!    - loot `BattleLoot`: `computeBattleLoot` and the gold credit at `main.ts:34617-34628`; loot note
//!      `formatBattleLootNote` at `main.ts:33755`; register D6-55;
//!    - diplomacy credit `chargeCombatCredibilityPenalties`: definition `main.ts:12251`, call `main.ts:34458`;
//!    - power points after a defeat: `battlePowerPointsFromDefeatedEnemy` at `main.ts:34487-34490`
//!      (`game/power-objective.ts:103`);
//!    - chronicle `WPISY-KRONIKI`: `noteBattleOutcome` at `main.ts:34563` (body `ui/eliminationSpectacle.ts:102`);
//!      register D6-50;
//!    - `defLossesThisTurn`: `game/post-battle-map.ts:316` and `game/post-battle-map.ts:453`;
//!    - veteran promotion `registerVeteranProgressAfterBattle`: `game/post-battle-map.ts:411`, called at `:441`;
//!      register D6-56;
//!    - barbarian camp destroyed by a winning attacker entering the battle hex: `checkBarbCampDestroyedAt(battleQ, battleR)`
//!      at `main.ts:34612` (function `main.ts:32013`). The port has `barbarians::destroy_camp_at` (`barbarians.rs:601`),
//!      not called on the battle path; the barbarian owner is outside [`PlayableState`] (item 9);
//!    - `validateActiveSieges()` after the battle at `main.ts:34744` (function `main.ts:18019`): the battle path does not
//!      call any port validation of sieges (`validate_storm_siege`, `siege_battle_apply.rs:2031`, is used by the storm;
//!      `validate_active_sieges`, `ai_auto_siege.rs:155`, by the AI turn `ai_turn_exec.rs:748`). After a battle that
//!      killed the besiegers, `PlayableState::oblegane` keeps the city until the AI turn; the web clears it at once;
//!    - city militia: `applyMilitiaDestroyedCooldown` at `main.ts:34569-34578`, only when a city stands on the battle hex
//!      (item 3); the port state has no militia units;
//!    - loot in resources: `creditOwnerResourceStock` with the cap `ownerResourceCap` at `main.ts:34640-34644`, next to the
//!      gold credit above (same register D6-55).
//! 7. The manual battle and the post-battle report: outside the scope (part B). The web hand-off `onBattlefield`
//!    (`main.ts:33559`) hides the pre-battle window and opens `BattleScene`. The port has no manual battle state; the
//!    session [`PlayableFieldBattle`] holds only the window data and the automatic resolution.
//! 8. The `upset` draw and the seed: deterministic splitmix from (turn, anchor, defender, resolution counter). The
//!    counter [`PlayableState::field_battles_resolved`] is in the state and in the save (DEC-5).
//! 9. Cooperation with barbarians (`collectBarbarianAwareBattleRoster`, `main.ts:33248-33262`): the branch is
//!    unreachable in the port state. The owner of a [`PlayableUnit`] is `owner_id: PlayerId` (`playable.rs:766`), and
//!    the barbarian owner lives in a separate domain (`OwnerRef::Barbarian`, `barbarians.rs`) that is not part of
//!    [`PlayableState`] (`city_view.rs:443` comment). The web therefore returns the base roster in this case.
//! 10. The set `activeBattleUnitIds` (`diplomacy-barbarian-cooperation.ts:30`) is empty in the port, because a siege
//!     battle and a field session block each other (`ensure_no_siege_battle` / `ensure_no_field_battle`).
//! 11. Anchor tie: web `pickStackLeader` (`stack-leader.ts:35-40`) compares `RuntimeUnit.id` as a string; the port
//!     compares the numeric `UnitId` (`combat_anchor`). Web ids are random strings (`main.ts:4491`), so the web tie
//!     result is not reproducible either; this follows from the id system (D6-12).
//! 12. Fortification (`fortifyFieldScaledDefFor`, `main.ts:33081-33090`; `unitGetsFortifyBonus`, `main.ts:32915-32922`)
//!     is not ported: the port state has no fortified flag (`PlayableUnit` at `playable.rs:764` has no such field). The same gap is listed for the AI
//!     attack in the header of `ai_turn_attack.rs`.
//! 13. Marches that reach the target only in a later turn (D6-23): `advance_turn` does not process `planned_marches`,
//!     so such an order does not open a battle. Web: the planned marches run at the player's end turn in
//!     `runPlannedMarchesAtPlayerEndTurn` (`main.ts:31684`, called at `main.ts:43718`) through
//!     `executePlannedMarchesEndTurn` (`main.ts:31562`); the attack launch of a segment is `tryLaunchMarchAttack`
//!     (`main.ts:31663`) inside `applyMarchSegmentInstant` (`main.ts:31573`). Outside the scope of this position.
//! 14. Commands while the window is open (the window is modal in web, `ui/preBattle.ts:268` `pushOverlay`): refused
//!     with [`PlayableError::FieldBattleInProgress`] without a state change: `move_unit_with_attack`, `select_unit`,
//!     `cancel_planned_march`, `advance_turn`, `add_player`, `found_first_city`, `StartSiegeStorm`
//!     (`bridge.rs:1464`, `ensure_no_field_battle`). The city production and improvement commands are refused the same
//!     way (`ensure_no_field_battle` in `playable.rs`): `enqueue_city_production`, `remove_city_production`,
//!     `promote_city_production`, `set_city_production_paused`, `build_improvement`, `undo_improvement`. Web: the window
//!     is the modal overlay of `showPreBattle` (`ui/preBattle.ts:204-268`: full-screen `.pb-map-scrim`, z-index 9899,
//!     `pushOverlay('pre-battle')`), and `isWorldMapUnitMode` returns `false` while it is open (`main.ts:6735`). The web
//!     has no logic guard on the city queue or on `applyBuildRequest` (`main.ts:16637`); the scrim CSS is
//!     `pointer-events:none` (`ui/preBattle.ts:433`), so this refusal follows the modal convention of the window
//!     (decision recorded in round 4, D6-38 K5/K8). Test: `k5_production_and_improvements_are_refused_while_window_is_open`.
//!     `clear_selection` is a no-op (`playable.rs:2316`, guard at `playable.rs:2318`), as in web. Save from the window
//!     (`onSave` = `doQuickSave(false)`, `main.ts:33632`) is allowed and does not store the window.
//! 15. Scenario setters `set_human_treasury`, `set_owner_treasury`, `set_owner_praca_pool`, `set_capital_stock`
//!     have no UI command in web. They are refused while the window is open, because no web action can change the
//!     treasury under the modal window (`ui/preBattle.ts:268`). Test: `k5_scenario_setters_are_refused_while_window_is_open`.
//! 16. `LoadGame` while the window is open: web has no such path. The load dialog is reached only from the menu or
//!     the pause menu (`main.ts:26193`, `:26298`, `:44022`); `loadGameFromSlot` (`main.ts:46005`) runs
//!     `prepareSessionForLoad` (`main.ts:9774`), which does not close the pre-battle window explicitly. The port
//!     replaces the session; the window is not in the save, so it disappears (test `k5_save_with_window_...`).
//! 17. Effects of `sweepFortCaptures()` (web `main.ts:16114`, called at `main.ts:34615` after `applyPostBattleMap` for every
//!     decided battle). Ported: the capture of a fort or outpost by occupation (`apply_fort_capture_by_occupation`,
//!     `fort_territory.rs:134`, logic `game/fort-territory.ts:331`) and the wonder transfer around it: the snapshot before
//!     (web `beginWonderTransferWatch()`, `main.ts:16116`) and `settleWonderTransfer` (`main.ts:16124`) only when at least
//!     one fort was captured, as web `if (evs.length === 0) return 0`; the port helpers are `wonder_snapshot` and
//!     `settle_wonders` in `city_capture_apply.rs`. Not ported, because the port state has no place for them or the
//!     effect is UI: (a) `refreshFog()` after a capture that changes the owner of a fort of the human player
//!     (`main.ts:16134`, R-WEB-FORT-VISION-FOG-Q1); the port computes visibility on request, so nothing is stored;
//!     (b) `markCityStateDirty()` (`main.ts:16132`) and `refreshTerritoryBorderOverlay()` (`main.ts:16125`), both UI
//!     caches; (c) the hints `showHintMessage` and the console line (`main.ts:16126-16131`); (d) the wonder notices
//!     (`showWonderCompletedNoticeDeferred`, `settle_wonders` returns only the ids of the transferred wonders).
//!     Test: `k3_wonder_on_captured_fort_hex_passes_to_the_attacker`.
//!
//! Difficulty multiplier of the defending AI (`difficultyCombatMultForOwner`, `main.ts:9523-9527`): ported, see
//! `apply_difficulty` in this module; it is not a deviation.

use serde::{Deserialize, Serialize};

use crate::domain::ai_turn_attack::{
    apply_difficulty_to_fighter, apply_losses, collect_roster, effective_defender_m_struct,
    fighter, resolve_auto_battle_by_power, roster_field_m, seeded_rng, terrain_label, unit_record,
    AutoWinner, Fighter,
};
use crate::domain::brake_war_effects::war_partners;
use crate::domain::city_capture_apply::{settle_wonders, wonder_snapshot};
use crate::domain::fort_territory::{
    apply_fort_capture_by_occupation, FortCaptureUnit, OrderedFortNode,
};
use crate::domain::pathfinding::ruch_jednostek::stack_group_id_of;
use crate::domain::playable::{PlayableError, PlayableFortKind, PlayableState};
use crate::domain::playable_movement::ruch_jednostka_of as unit_move_of;
use crate::domain::siege_battle_adapter::is_civilian_unit;
use crate::domain::siege_battle_apply::{
    difficulty_combat_mult, pick_retreat_target, place_fan_out_group, RosterPos,
};
use crate::domain::terrain::{FortImprovementType, FortNode};
use crate::domain::PlayerId;
use crate::domain::UnitId;

/// Field battle session waiting for resolution (web: `preBattleInfo` + `atkRosterRef` / `defRosterRef` +
/// `atkStartSnap` from `openPlayerMapUnitAttackCore`, `main.ts:33404-33560`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableFieldBattle {
    /// Attack anchor (the unit from the march); first in `atk_roster_ids` (web `atkRosterRef[0]`).
    pub attacker_unit_id: UnitId,
    /// Defender: the unit on the battle hex.
    pub defender_unit_id: UnitId,
    /// Battle hex = the defender's hex (web `battleHex`).
    pub battle_q: i32,
    pub battle_r: i32,
    /// Attacking roster at the moment of opening (web `atkRosterRef`), anchor first.
    pub atk_roster_ids: Vec<u64>,
    /// Defending roster at the moment of opening (web `defRosterRef`), defender first.
    pub def_roster_ids: Vec<u64>,
    /// Positions of the attackers at the moment of opening (web `atkStartSnap`), `(id, q, r)`.
    pub atk_start: Vec<(u64, i32, i32)>,
    /// Terrain label of the battle hex (web `dTeren4`, the same table as `aiTurnAttack`).
    pub terrain: String,
    /// Web `canRetreat: true` (the pre-battle window always allows a retreat).
    pub can_retreat: bool,
    /// Web `dStructBonus4` (`structureDefenseBonusFor`, `main.ts:32961-32990`): fort 100, posterunek 50, inaczej 0.
    pub struct_bonus_pct: u32,
    /// Web `szanse4` = `preBattleSzanseAtkPct` (`main.ts:33287`): `autoBattleWinPct(mAtk, mDef)`, cale procenty.
    #[serde(rename = "preBattleSzanseAtkPct")]
    pub pre_battle_win_atk_pct: u32,
}

/// Battle resolution (web `winner` from `resolveAutoBattleByPower`, `auto-battle-power.ts:151`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FieldBattleWinner {
    /// Both sides without combat strength (web `winner === 'none'`): the battle closes unchanged.
    None,
    Tie,
    Attacker,
    Defender,
}

/// Result of [`resolve_field_battle_auto`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FieldBattleOutcome {
    pub winner: FieldBattleWinner,
    pub m_atk: f64,
    pub m_def: f64,
    pub loss_atk_pct: f64,
    pub loss_def_pct: f64,
    pub dead_attacker_ids: Vec<u64>,
    pub dead_defender_ids: Vec<u64>,
}

/// Helper for `skip_serializing_if` of the resolution counter (zero = field omitted from the JSON).
pub fn field_battles_resolved_is_zero(value: &u32) -> bool {
    *value == 0
}

/// Web `openPlayerMapUnitAttackCore` (without the window and UI): builds the battle session and sets it in the state.
///
/// Called after `clearPlannedMarch(force)` (`main.ts:31132-31143`). The attack anchor = [`combat_anchor`]
/// (`combatAnchorFor`, `main.ts:33406-33409`); sklad: [`collect_roster`] (`collectBattleRoster`, promien 1);
/// hex bonus: fort/outpost ([`field_structure_bonus_pct`]); odds: [`pre_battle_win_atk_pct`].
/// A city on the hex gives [`PlayableError::FieldBattleUnsupported`] before any state change (deviation 3).
///
/// # Errors
/// [`PlayableError::FieldBattleUnsupported`] (city on the hex), [`PlayableError::UnitNotFound`].
pub fn open_field_battle(
    state: &mut PlayableState,
    attacker: UnitId,
    defender: UnitId,
) -> Result<(), PlayableError> {
    let def_unit = state
        .units
        .iter()
        .find(|u| u.id == defender)
        .ok_or(PlayableError::UnitNotFound(defender.get()))?;
    let (battle_q, battle_r) = (
        i32::from(def_unit.position.x()),
        i32::from(def_unit.position.y()),
    );
    if !state.units.iter().any(|u| u.id == attacker) {
        return Err(PlayableError::UnitNotFound(attacker.get()));
    }
    if state
        .cities
        .iter()
        .any(|c| (i32::from(c.position.x()), i32::from(c.position.y())) == (battle_q, battle_r))
    {
        return Err(PlayableError::FieldBattleUnsupported(
            "city on the battle hex: capture and city walls are not ported (D6-53, D6-54)"
                .to_owned(),
        ));
    }
    let anchor = combat_anchor(state, attacker)?;
    let mut atk_roster = collect_roster(state, anchor.get(), true, (battle_q, battle_r));
    let mut def_roster = collect_roster(state, defender.get(), false, (battle_q, battle_r));
    apply_difficulty(state, &mut atk_roster)?;
    apply_difficulty(state, &mut def_roster)?;
    let terrain = terrain_label(state, battle_q, battle_r).to_owned();
    let struct_bonus_pct = field_structure_bonus_pct(state, battle_q, battle_r);
    let atk_start = atk_roster
        .iter()
        .filter_map(|f| {
            state
                .units
                .iter()
                .find(|u| u.id.get() == f.id)
                .map(|u| (f.id, i32::from(u.position.x()), i32::from(u.position.y())))
        })
        .collect();
    let win_chance = pre_battle_win_atk_pct(&atk_roster, &def_roster, &terrain, struct_bonus_pct);
    state.field_battle = Some(PlayableFieldBattle {
        attacker_unit_id: anchor,
        defender_unit_id: defender,
        battle_q,
        battle_r,
        atk_roster_ids: atk_roster.iter().map(|f| f.id).collect(),
        def_roster_ids: def_roster.iter().map(|f| f.id).collect(),
        atk_start,
        terrain,
        can_retreat: true,
        struct_bonus_pct,
        pre_battle_win_atk_pct: win_chance,
    });
    state.status = format!(
        "Field battle: unit {} against {} (hex {battle_q},{battle_r}).",
        anchor.get(),
        defender.get()
    );
    Ok(())
}

/// Web `combatPowerScaledDefFor` (`main.ts:9543-9546`) in the field battle roster: the difficulty multiplier of the owner of each
/// unit (`difficultyCombatMultForOwner`, `main.ts:9523-9527`), the same for attackers and defenders, as in
/// `rosterFieldPowerM` (`main.ts:33785-33787`) and `effectiveDefenderM` (`main.ts:33840-33845`). The player: 1.
///
/// # Errors
/// [`PlayableError::UnitNotFound`] for a unit outside the state; [`PlayableError::FieldBattleUnsupported`] for an
/// unknown difficulty level (a data error, before any state change).
fn apply_difficulty(state: &PlayableState, roster: &mut [Fighter]) -> Result<(), PlayableError> {
    for fighter in roster.iter_mut() {
        let unit = state
            .units
            .iter()
            .find(|u| u.id.get() == fighter.id)
            .ok_or(PlayableError::UnitNotFound(fighter.id))?;
        let owner = i64::try_from(unit.owner_id.get()).map_err(|_| {
            PlayableError::FieldBattleUnsupported(format!(
                "owner id of unit {} is out of the i64 range",
                fighter.id
            ))
        })?;
        let mult = difficulty_combat_mult(state, owner).map_err(|error| {
            PlayableError::FieldBattleUnsupported(format!("difficulty multiplier: {error}"))
        })?;
        apply_difficulty_to_fighter(fighter, mult);
    }
    Ok(())
}

/// Web `combatAnchorFor` (`game/stack-leader.ts:53`) z `unitAttackScore` (`main.ts:14436`, `meleeAttack`):
/// A scout or civilian in a stack with a combat unit (same owner, hex, stack group, not embarked) is not the anchor;
/// the anchor is the strongest combat unit of that stack (tie: smaller id). Otherwise the unit is unchanged.
fn combat_anchor(state: &PlayableState, attacker: UnitId) -> Result<UnitId, PlayableError> {
    let unit = state
        .units
        .iter()
        .find(|u| u.id == attacker)
        .ok_or(PlayableError::UnitNotFound(attacker.get()))?;
    let own = unit_move_of(state, unit);
    if !is_civilian_unit(&own.category, own.type_id.as_deref().unwrap_or("")) {
        return Ok(attacker);
    }
    let group = stack_group_id_of(&own);
    let mut best: Option<(UnitId, f64)> = None;
    for mate in &state.units {
        if mate.owner_id != unit.owner_id || mate.position != unit.position {
            continue;
        }
        let rj = unit_move_of(state, mate);
        let civilian = is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or(""));
        if civilian || rj.embarked == Some(true) || stack_group_id_of(&rj) != group {
            continue;
        }
        let record = rj.type_id.as_deref().and_then(unit_record).ok_or_else(|| {
            PlayableError::FieldBattleUnsupported(format!(
                "no unit record for stack mate {}",
                mate.id.get()
            ))
        })?;
        let score = record.melee_attack as f64;
        let better = match best {
            None => true,
            Some((id, s)) => score > s || (score == s && mate.id < id),
        };
        if better {
            best = Some((mate.id, score));
        }
    }
    Ok(best.map_or(attacker, |(id, _)| id))
}

/// Web `structureDefenseBonusFor` (`main.ts:32961-32990`) outside a city: fort +100 %, outpost +50 %
/// on the hex (terrain improvement); other improvements (roads, fields) give no bonus.
fn field_structure_bonus_pct(state: &PlayableState, q: i32, r: i32) -> u32 {
    let mut bonus = 0;
    for imp in state
        .map
        .improvements
        .iter()
        .filter(|imp| (i32::from(imp.position.x()), i32::from(imp.position.y())) == (q, r))
    {
        for name in imp.ulepszenie.iter().chain(imp.ulepszenia.iter().flatten()) {
            match name.to_lowercase().as_str() {
                "fort" => return 100,
                "posterunek" => bonus = bonus.max(50),
                _ => {}
            }
        }
    }
    bonus
}

/// Web `preBattleSzanseAtkPct` (`main.ts:33287`) = `autoBattleWinPct(rosterFieldPowerM(atk), effectiveDefenderM(def))`.
fn pre_battle_win_atk_pct(
    atk: &[Fighter],
    def: &[Fighter],
    terrain: &str,
    struct_bonus_pct: u32,
) -> u32 {
    let lead_role = atk
        .first()
        .and_then(|f| unit_record(&f.type_id))
        .map(|rec| rec.rola_linia.clone())
        .unwrap_or_default();
    let m_atk = roster_field_m(atk);
    let m_def = effective_defender_m_struct(def, terrain, &lead_role, struct_bonus_pct);
    auto_battle_win_pct(m_atk, m_def)
}

/// Web `autoBattleWinPct` (`game/auto-battle-power.ts:138-145`): calkowity procent `a / (a + d)`.
fn auto_battle_win_pct(m_atk: f64, m_def: f64) -> u32 {
    let a = m_atk.max(0.0);
    let d = m_def.max(0.0);
    if a <= 0.0 && d <= 0.0 {
        return 50;
    }
    if a <= 0.0 {
        return 0;
    }
    if d <= 0.0 {
        return 100;
    }
    ((a / (a + d)) * 100.0).round() as u32
}

/// Web `onCancel: () => hidePreBattle()` (`main.ts:33630-33632`): zamkniecie okna bez zmiany stanu
/// (the march plan was already cleared in `tryLaunchMarchAttack`). The session disappears; the units stay on their hexes.
///
/// # Errors
/// [`PlayableError::NoFieldBattle`] without an open battle.
pub fn cancel_field_battle(state: &mut PlayableState) -> Result<(), PlayableError> {
    if state.field_battle.take().is_none() {
        return Err(PlayableError::NoFieldBattle);
    }
    state.status = "Retreat from the pre-battle window.".to_owned();
    Ok(())
}

/// Web `doMapAutoResolve` (`main.ts:33540-33560`) + `applyMapBattleOutcome` (`:34431-34730`), within the port's scope:
/// rosters from the session, `rosterFieldPowerM` / `effectiveDefenderM`, `resolveAutoBattleByPower`, losses
/// (`applyAutoLosses`), the winner's move and the loser's retreat (`applyPostBattleMap`, `post-battle-map.ts:431-467`).
/// The session is closed (`finishMapBattleUi`).
///
/// # Errors
/// [`PlayableError::NoFieldBattle`] without an open session. A city on the hex is already refused by
/// [`open_field_battle`]; forts and outposts are ported and do not refuse, so there is no structure refusal here.
pub fn resolve_field_battle_auto(
    state: &mut PlayableState,
) -> Result<FieldBattleOutcome, PlayableError> {
    let battle = state
        .field_battle
        .clone()
        .ok_or(PlayableError::NoFieldBattle)?;
    let mut atk: Vec<Fighter> = battle
        .atk_roster_ids
        .iter()
        .filter_map(|id| fighter(state, *id))
        .collect();
    let mut def: Vec<Fighter> = battle
        .def_roster_ids
        .iter()
        .filter_map(|id| fighter(state, *id))
        .collect();
    apply_difficulty(state, &mut atk)?;
    apply_difficulty(state, &mut def)?;
    let lead_role = atk
        .first()
        .and_then(|f| unit_record(&f.type_id))
        .map(|rec| rec.rola_linia.clone())
        .unwrap_or_default();
    let m_atk = roster_field_m(&atk);
    let m_def =
        effective_defender_m_struct(&def, &battle.terrain, &lead_role, battle.struct_bonus_pct);
    let counter = state.field_battles_resolved;
    let mut rng = seeded_rng(
        state.turn,
        battle.attacker_unit_id.get(),
        battle
            .defender_unit_id
            .get()
            .wrapping_add(u64::from(counter).wrapping_mul(1_000_003)),
    );
    let result = resolve_auto_battle_by_power(m_atk, m_def, &mut rng);
    state.field_battles_resolved = counter.saturating_add(1);
    let winner = match result.winner {
        AutoWinner::None => FieldBattleWinner::None,
        AutoWinner::Tie => FieldBattleWinner::Tie,
        AutoWinner::Attacker => FieldBattleWinner::Attacker,
        AutoWinner::Defender => FieldBattleWinner::Defender,
    };
    state.field_battle = None;
    if winner == FieldBattleWinner::None {
        state.status = "Attack: no combat strength in the roster.".to_owned();
        return Ok(FieldBattleOutcome {
            winner,
            m_atk,
            m_def,
            loss_atk_pct: 0.0,
            loss_def_pct: 0.0,
            dead_attacker_ids: Vec::new(),
            dead_defender_ids: Vec::new(),
        });
    }
    // Roster positions at the moment of resolution (web `RuntimeUnit` keeps its position after a death too).
    let mut rp = RosterPos::from_positions(state, &battle.atk_roster_ids, &battle.def_roster_ids);
    let dead_atk = apply_losses(state, &atk, result.loss_atk_pct);
    let dead_def = apply_losses(state, &def, result.loss_def_pct);
    apply_movement(state, &battle, winner, &mut rp)?;
    sweep_fort_captures(state);
    if winner == FieldBattleWinner::Defender {
        state.selected_unit_id = None;
        for unit in &mut state.units {
            unit.selected = false;
        }
    }
    state.status = format!("Field battle resolved: {winner:?}.");
    Ok(FieldBattleOutcome {
        winner,
        m_atk,
        m_def,
        loss_atk_pct: result.loss_atk_pct,
        loss_def_pct: result.loss_def_pct,
        dead_attacker_ids: dead_atk,
        dead_defender_ids: dead_def,
    })
}

/// Web `sweepFortCaptures()` (`main.ts:34615`, logic `applyFortCaptureByOccupation`, `game/fort-territory.ts:331`), called
/// after `applyPostBattleMap` for every decided battle: a military unit of an owner at war with the fort owner, standing
/// alone on a fort or outpost hex without units of the owner, takes the fort. Barbarians are not in [`PlayableState`],
/// so no owner is a barbarian here.
fn sweep_fort_captures(state: &mut PlayableState) {
    if state.forts.is_empty() {
        return;
    }
    // Web `beginWonderTransferWatch()` before the capture (`main.ts:16116`): a captured fort changes the territory.
    let wonder_before = wonder_snapshot(state);
    let mut ordered: Vec<OrderedFortNode> = state
        .forts
        .iter()
        .map(|f| {
            OrderedFortNode::new(
                FortNode {
                    q: f.q,
                    r: f.r,
                    owner_id: owner_as_i64(f.owner_id),
                    kind: match f.kind {
                        PlayableFortKind::Fort => FortImprovementType::Fort,
                        PlayableFortKind::Posterunek => FortImprovementType::Posterunek,
                    },
                    contested_useless: f.contested_useless,
                },
                f.built_at_turn,
                f.seq,
            )
        })
        .collect();
    let units: Vec<FortCaptureUnit> = (0..state.units.len())
        .map(|idx| {
            let unit = &state.units[idx];
            FortCaptureUnit {
                owner_id: owner_as_i64(unit.owner_id),
                q: i32::from(unit.position.x()),
                r: i32::from(unit.position.y()),
                military: !is_civilian_unit_state(state, idx),
            }
        })
        .collect();
    let war = &state.war;
    let is_enemy =
        |unit_owner: i64, fort_owner: i64| war_partners(war, unit_owner).contains(&fort_owner);
    let events = apply_fort_capture_by_occupation(&mut ordered, &units, &is_enemy, &|_: i64| false);
    for (fort, node) in state.forts.iter_mut().zip(ordered.iter()) {
        fort.owner_id =
            PlayerId::new(u64::try_from(node.fort.owner_id).expect("fort owner id is a player id"));
    }
    // Web `sweepFortCaptures` (`main.ts:16124`): `settleWonderTransfer` only when at least one fort was captured.
    if !events.is_empty() {
        settle_wonders(state, wonder_before.as_ref());
    }
}

fn owner_as_i64(owner: PlayerId) -> i64 {
    i64::try_from(owner.get()).expect("PlayerId fits in i64")
}

/// Movement after the battle (web `applyPostBattleMap`, `game/post-battle-map.ts:431-467`, branches without a city on the hex):
/// - attacker wins: the defenders retreat 1 hex from the attackers (`retreatDefendersAfterAtkWin`, `:331`), the anchor
///   and the units on its start hex enter the battle hex (`moveAtkRosterOntoBattleHex`, `:357`);
/// - defender wins: the attackers return to their start hexes (`retreatAtkRosterToStart`, `:380`);
/// - tie: the attackers toward their side, then the defenders away from the attackers (`:455-462`);
/// - movement cost 1 for living attackers (`spendAttackMpOnLive`, `:392`).
fn apply_movement(
    state: &mut PlayableState,
    battle: &PlayableFieldBattle,
    winner: FieldBattleWinner,
    rp: &mut RosterPos,
) -> Result<(), PlayableError> {
    let hex = (battle.battle_q, battle.battle_r);
    let anchor = battle.attacker_unit_id.get().to_string();
    let atk_ids: Vec<String> = battle.atk_roster_ids.iter().map(u64::to_string).collect();
    let def_ids: Vec<String> = battle.def_roster_ids.iter().map(u64::to_string).collect();
    let atk_alive = live_ids(state, &atk_ids);
    let def_alive = live_ids(state, &def_ids);
    match winner {
        FieldBattleWinner::Attacker => {
            if !def_alive.is_empty() {
                let lead = def_alive
                    .iter()
                    .find(|id| position_of_id(state, id) == Some(hex))
                    .or_else(|| def_alive.first())
                    .cloned();
                if let Some(lead) = lead {
                    let dir = pick_retreat_target(state, hex, rp.centroid_ids(&atk_ids), true);
                    place_fan_out_group(state, rp, &def_alive, &lead, hex, dir, None);
                }
            }
            move_atk_onto_hex(state, battle, rp, &anchor, &atk_alive, hex)?;
        }
        FieldBattleWinner::Defender => {
            for id in &atk_alive {
                let Ok(uid) = id.parse::<u64>() else { continue };
                let Some((_, q, r)) = battle.atk_start.iter().find(|(s, _, _)| *s == uid) else {
                    continue;
                };
                set_position(state, uid, *q, *r)?;
                rp.set(id, (*q, *r));
            }
        }
        FieldBattleWinner::Tie => {
            if !atk_alive.is_empty() {
                let dir = pick_retreat_target(state, hex, rp.centroid_ids(&atk_ids), false);
                place_fan_out_group(state, rp, &atk_alive, &anchor, hex, dir, None);
            }
            if !def_alive.is_empty() {
                let lead = def_alive
                    .iter()
                    .find(|id| position_of_id(state, id) == Some(hex))
                    .or_else(|| def_alive.first())
                    .cloned();
                if let Some(lead) = lead {
                    let dir = pick_retreat_target(state, hex, rp.centroid_ids(&atk_ids), true);
                    place_fan_out_group(state, rp, &def_alive, &lead, hex, dir, None);
                }
            }
        }
        FieldBattleWinner::None => {}
    }
    spend_attack_mp(state, battle, &atk_ids);
    Ok(())
}

/// Web `moveAtkRosterOntoBattleHex` (`post-battle-map.ts:357-379`): the anchor and the units from its start hex
/// (civilians other than the anchor skipped) enter the battle hex; the stack movement = minimum (`syncStackRuchLeft`).
fn move_atk_onto_hex(
    state: &mut PlayableState,
    battle: &PlayableFieldBattle,
    rp: &mut RosterPos,
    anchor: &str,
    atk_alive: &[String],
    hex: (i32, i32),
) -> Result<(), PlayableError> {
    let anchor_start = battle
        .atk_start
        .iter()
        .find(|(id, _, _)| id.to_string() == anchor)
        .map(|(_, q, r)| (*q, *r));
    let mut moved: Vec<usize> = Vec::new();
    for id in atk_alive {
        let Some(idx) = unit_index_of(state, id) else {
            continue;
        };
        let uid = state.units[idx].id.get();
        if uid.to_string() != anchor && is_civilian_unit_state(state, idx) {
            continue;
        }
        let start = battle
            .atk_start
            .iter()
            .find(|(s, _, _)| *s == uid)
            .map(|(_, q, r)| (*q, *r));
        let on_anchor_start =
            uid.to_string() == anchor || (start.is_some() && start == anchor_start);
        if !on_anchor_start {
            continue;
        }
        set_position(state, uid, hex.0, hex.1)?;
        rp.set(id, hex);
        moved.push(idx);
    }
    if moved.len() > 1 {
        let min_left = moved
            .iter()
            .map(|i| f64::from(state.units[*i].movement))
            .fold(f64::INFINITY, f64::min);
        for i in moved {
            state.units[i].movement = crate::domain::playable::MovementPoints::new(min_left);
        }
    }
    Ok(())
}

/// Web `spendAttackMpOnLive` (`post-battle-map.ts:392-402`): living attackers (civilians other than the anchor skipped) lose 1 MP.
fn spend_attack_mp(state: &mut PlayableState, battle: &PlayableFieldBattle, atk_ids: &[String]) {
    let anchor = battle.attacker_unit_id.get().to_string();
    for id in atk_ids {
        let Some(idx) = unit_index_of(state, id) else {
            continue;
        };
        if id != &anchor && is_civilian_unit_state(state, idx) {
            continue;
        }
        let left = f64::from(state.units[idx].movement);
        state.units[idx].movement =
            crate::domain::playable::MovementPoints::new((left - 1.0).max(0.0));
    }
}

fn live_ids(state: &PlayableState, ids: &[String]) -> Vec<String> {
    ids.iter()
        .filter(|id| unit_index_of(state, id).is_some())
        .cloned()
        .collect()
}

fn unit_index_of(state: &PlayableState, id: &str) -> Option<usize> {
    let n: u64 = id.parse().ok()?;
    state.units.iter().position(|u| u.id.get() == n)
}

fn position_of_id(state: &PlayableState, id: &str) -> Option<(i32, i32)> {
    let idx = unit_index_of(state, id)?;
    Some((
        i32::from(state.units[idx].position.x()),
        i32::from(state.units[idx].position.y()),
    ))
}

/// Moves a unit to `(q, r)`. A coordinate outside `u16` is an error (no silent no-op); the callers pass
/// positions that were `u16` values when the battle opened, so the error is not reachable from the battle path.
fn set_position(state: &mut PlayableState, uid: u64, q: i32, r: i32) -> Result<(), PlayableError> {
    let (Ok(x), Ok(y)) = (u16::try_from(q), u16::try_from(r)) else {
        return Err(PlayableError::FieldBattleUnsupported(format!(
            "position ({q},{r}) of unit {uid} is outside the map coordinate range"
        )));
    };
    if let Some(unit) = state.units.iter_mut().find(|u| u.id.get() == uid) {
        unit.position = crate::domain::PositionDto::new(x, y);
    }
    Ok(())
}

fn is_civilian_unit_state(state: &PlayableState, idx: usize) -> bool {
    let rj = unit_move_of(state, &state.units[idx]);
    is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or(""))
}
