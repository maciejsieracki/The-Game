//! R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, czesc A): bitwa w polu po odcinku marszu z atakiem.
//!
//! Pin `07d2fbd72` (`gra/src/main.ts`):
//! - `tryLaunchMarchAttack` (`:31132-31143`): cel istnieje, jest widoczny (`currentVisible().has`, port: przy
//!   dojsciu odcinka, `execute_march_segment_for_unit`), dystans `<= 1`; wtedy `clearPlannedMarch(atk, force=true)`
//!   i `openPlayerMapUnitAttack`;
//! - `openPlayerMapUnitAttack` (`:33396-33402`): zgoda na wojne (`withPlayerWarConsent`); bez wojny -> odmowa;
//! - `openPlayerMapUnitAttackCore` (`:33404-33560`): sklady (`collectBarbarianAwareBattleRoster`), `atkStartSnap`,
//!   okno przed bitwa (`showPreBattle`): `onCancel` = `hidePreBattle()` bez zmiany stanu, `onAuto` = `doMapAutoResolve`;
//! - `doMapAutoResolve` (`:33540-33560`): `rosterFieldPowerM` / `effectiveDefenderM`, `resolveAutoBattleByPower`,
//!   `applyMapBattleOutcomeWithSummary` -> `applyMapBattleOutcome` (`:34431-34730`) -> `applyPostBattleMap`
//!   (`game/post-battle-map.ts:431-467`): straty (`applyAutoLosses`), ruch zwyciezcy i odwrot przegranego.
//!
//! Sesja bitwy: [`PlayableFieldBattle`] w [`PlayableState::field_battle`]. Okno przed bitwa web nie zapisuje (zapis
//! z okna zapisuje stan po skasowaniu planu marszu), wiec pole nie trafia do zapisu ([`PlayableGame::save_snapshot`]).
//!
//! ## Jawne odstepstwa od weba (NIE parytet; K8 raportu obrony r1)
//! 1. Widocznosc celu (`currentVisible().has`, `main.ts:31134`) sprawdzana PRZY DOJSCIU odcinka
//!    (`execute_march_segment_for_unit`, jak `tryLaunchMarchAttack` po `refreshFog`), nie przy rozkazie.
//! 2. Zaokretowana kotwica: brak pola `embarked` w `PlayableUnit` (web `atkUnit.embarked === true`,
//!    `main.ts:33410-33413`); port czyta `RuchJednostka::embarked`, ktore dla stanu portu jest puste.
//! 3. City on the battle hex (K8 item, ruling of the owner's department in 6fa009f55, point 2): capture of the city,
//!    city walls and `cityDefenseBreakdownFor` are not ported. Web lines: `structureDefenseBonusFor` city branch
//!    (`main.ts:32962-32968`), `cityWallStatusAtHex` in `effectiveDefenderM` (`main.ts:33846`), capture
//!    `applyCityCaptureAfterBattle` (`game/post-battle-map.ts:493`). Positions D6-53, D6-54 and D6-73 in the register.
//!    The port refuses with [`PlayableError::FieldBattleUnsupported`] before any state change. Fort (+100 %) and
//!    posterunek (+50 %) on the hex are ported (`structureDefenseBonusFor`, `main.ts:32961-32990`).
//! 4. Warunki okna (`cityDefenseBreakdownFor`, `preBattlePlaceInfo`, `main.ts:33351`, `:10812`): tekst
//!    wyjasnien, nieportowany; szanse (`preBattleSzanseAtkPct`) sa w stanie sesji.
//! 5. `seaRaider` (kontrakt kotwicy kooperacji, `diplomacy-barbarian-cooperation.ts:30`): brak pola w `PlayableUnit`.
//! 6. Lupy (`BattleLoot`), kredyt dyplomacji (`chargeCombatCredibilityPenalties`), punkty mocy po pokonaniu,
//!    kroniki (`WPISY-KRONIKI`), `defLossesThisTurn`, awans weterana (`registerVeteranProgressAfterBattle`, D6-56):
//!    nieportowane (poza zakresem tematu lub osobne pozycje D6).
//! 7. Reczna bitwa (`onBattlefield`, scena) i raport po bitwie: poza zakresem (czesc B).
//! 8. Los `upset` i ziarno: deterministyczny splitmix z (tura, kotwica, obronca, licznik rozstrzygniec),
//!    licznik [`PlayableState::field_battles_resolved`] jest w stanie i w zapisie (DEC-5).
//! 9. Wspolpraca z barbarzyncami (`collectBarbarianAwareBattleRoster`, `main.ts:33248-33262`): galaz nieosiagalna
//!    w stanie portu. `PlayerId` nie przyjmuje wlasciciela -1 (`ids.rs`), a stan gracza nigdy nie jest barbarzyncy
//!    (`player.rs:23`), wiec web zwraca tu roster bazowy (`if (!isBarbarian(...) && !isBarbarian(...)) return base`).
//! 10. Zbior `activeBattleUnitIds` (`diplomacy-barbarian-cooperation.ts:30`): w porcie pusty, bo bitwa
//!     oblezniczna i sesja w polu blokuja sie wzajemnie (`ensure_no_siege_battle` / `ensure_no_field_battle`).

use serde::{Deserialize, Serialize};

use crate::domain::ai_turn_attack::{
    apply_losses, collect_roster, effective_defender_m_struct, fighter,
    resolve_auto_battle_by_power, roster_field_m, seeded_rng, terrain_label, unit_record,
    AutoWinner, Fighter,
};
use crate::domain::pathfinding::ruch_jednostek::stack_group_id_of;
use crate::domain::playable::{PlayableError, PlayableState};
use crate::domain::playable_movement::ruch_jednostka_of;
use crate::domain::siege_battle_adapter::is_civilian_unit;
use crate::domain::siege_battle_apply::{pick_retreat_target, place_fan_out_group, RosterPos};
use crate::domain::UnitId;

/// Sesja bitwy w polu czekajaca na rozstrzygniecie (web: `preBattleInfo` + `atkRosterRef` / `defRosterRef` +
/// `atkStartSnap` z `openPlayerMapUnitAttackCore`, `main.ts:33404-33560`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableFieldBattle {
    /// Kotwica ataku (jednostka z marszu); pierwsza w `atk_roster_ids` (web `atkRosterRef[0]`).
    pub attacker_unit_id: UnitId,
    /// Obronca: jednostka na heksie bitwy.
    pub defender_unit_id: UnitId,
    /// Heks bitwy = heks obroncy (web `battleHex`).
    pub battle_q: i32,
    pub battle_r: i32,
    /// Sklad atakujacego w chwili otwarcia (web `atkRosterRef`), kotwica pierwsza.
    pub atk_roster_ids: Vec<u64>,
    /// Sklad obroncy w chwili otwarcia (web `defRosterRef`), obronca pierwszy.
    pub def_roster_ids: Vec<u64>,
    /// Pozycje atakujacych w chwili otwarcia (web `atkStartSnap`), `(id, q, r)`.
    pub atk_start: Vec<(u64, i32, i32)>,
    /// Etykieta terenu heksu bitwy (web `dTeren4`, ta sama tabela co `aiTurnAttack`).
    pub terrain: String,
    /// Web `canRetreat: true` (okno przed bitwa zawsze ma odwrot).
    pub can_retreat: bool,
    /// Web `dStructBonus4` (`structureDefenseBonusFor`, `main.ts:32961-32990`): fort 100, posterunek 50, inaczej 0.
    pub struct_bonus_pct: u32,
    /// Web `szanse4` = `preBattleSzanseAtkPct` (`main.ts:33287`): `autoBattleWinPct(mAtk, mDef)`, cale procenty.
    pub pre_battle_szanse_atk_pct: u32,
}

/// Rozstrzygniecie bitwy (web `winner` z `resolveAutoBattleByPower`, `auto-battle-power.ts:151`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FieldBattleWinner {
    /// Obie strony bez sily bojowej (web `winner === 'none'`): bitwa zamknieta bez zmian.
    None,
    Tie,
    Attacker,
    Defender,
}

/// Wynik [`resolve_field_battle_auto`].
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

/// Pomocnik `skip_serializing_if` dla licznika rozstrzygniec (zero = pole pominiete w JSON).
pub fn field_battles_resolved_is_zero(value: &u32) -> bool {
    *value == 0
}

/// Web `openPlayerMapUnitAttackCore` (bez okna i UI): buduje sesje bitwy i ustawia ja w stanie.
///
/// Wywolywane po `clearPlannedMarch(force)` (`main.ts:31132-31143`). Kotwica ataku = [`combat_anchor`]
/// (`combatAnchorFor`, `main.ts:33406-33409`); sklad: [`collect_roster`] (`collectBattleRoster`, promien 1);
/// bonus heksu: fort/posterunek ([`field_structure_bonus_pct`]); szanse: [`pre_battle_szanse_atk_pct`].
/// Heks z miastem daje [`PlayableError::FieldBattleUnsupported`] przed zmiana stanu (odstepstwo 3).
///
/// # Errors
/// [`PlayableError::FieldBattleUnsupported`] (miasto na heksie), [`PlayableError::UnitNotFound`].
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
            "miasto na heksie bitwy: zdobycie i mur miasta nieportowane (D6-53, D6-54)".to_owned(),
        ));
    }
    let anchor = combat_anchor(state, attacker)?;
    let atk_roster = collect_roster(state, anchor.get(), true, (battle_q, battle_r));
    let def_roster = collect_roster(state, defender.get(), false, (battle_q, battle_r));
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
    let szanse = pre_battle_szanse_atk_pct(&atk_roster, &def_roster, &terrain, struct_bonus_pct);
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
        pre_battle_szanse_atk_pct: szanse,
    });
    state.status = format!(
        "Bitwa w polu: jednostka {} kontra {} (hex {battle_q},{battle_r}).",
        anchor.get(),
        defender.get()
    );
    Ok(())
}

/// Web `combatAnchorFor` (`game/stack-leader.ts:53`) z `unitAttackScore` (`main.ts:14436`, `meleeAttack`):
/// zwiadowca/cywil w stosie z jednostka bojowa (ten sam wlasciciel, heks, grupa stosu, bez zaokretowania)
/// nie jest kotwica; kotwica = najsilniejsza bojowa z tego stosu (remis: mniejsze id). Inaczej jednostka bez zmian.
fn combat_anchor(state: &PlayableState, attacker: UnitId) -> Result<UnitId, PlayableError> {
    let unit = state
        .units
        .iter()
        .find(|u| u.id == attacker)
        .ok_or(PlayableError::UnitNotFound(attacker.get()))?;
    let own = ruch_jednostka_of(state, unit);
    if !is_civilian_unit(&own.category, own.type_id.as_deref().unwrap_or("")) {
        return Ok(attacker);
    }
    let group = stack_group_id_of(&own);
    let mut best: Option<(UnitId, f64)> = None;
    for mate in &state.units {
        if mate.owner_id != unit.owner_id || mate.position != unit.position {
            continue;
        }
        let rj = ruch_jednostka_of(state, mate);
        let civilian = is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or(""));
        if civilian || rj.embarked == Some(true) || stack_group_id_of(&rj) != group {
            continue;
        }
        let score = rj
            .type_id
            .as_deref()
            .and_then(unit_record)
            .map_or(0.0, |rec| rec.melee_attack as f64);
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

/// Web `structureDefenseBonusFor` (`main.ts:32961-32990`) poza miastem: fort +100 %, posterunek +50 %
/// na heksie (ulepszenie terenu); inne ulepszenia (drogi, uprawy) bonusu nie daja.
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
fn pre_battle_szanse_atk_pct(
    atk: &[Fighter],
    def: &[Fighter],
    terrain: &str,
    struct_bonus_pct: u32,
) -> u32 {
    let lead_rola = atk
        .first()
        .and_then(|f| unit_record(&f.type_id))
        .map(|rec| rec.rola_linia.clone())
        .unwrap_or_default();
    let m_atk = roster_field_m(atk);
    let m_def = effective_defender_m_struct(def, terrain, &lead_rola, struct_bonus_pct);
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
/// (plan marszu skasowano juz w `tryLaunchMarchAttack`). Sesja znika; jednostki zostaja na heksach.
///
/// # Errors
/// [`PlayableError::NoFieldBattle`] bez otwartej bitwy.
pub fn cancel_field_battle(state: &mut PlayableState) -> Result<(), PlayableError> {
    if state.field_battle.take().is_none() {
        return Err(PlayableError::NoFieldBattle);
    }
    state.status = "Odwrót z okna przed bitwą.".to_owned(); // i18n-allow: user-facing engine status text (Polish UI string)
    Ok(())
}

/// Web `doMapAutoResolve` (`main.ts:33540-33560`) + `applyMapBattleOutcome` (`:34431-34730`) w zakresie portu:
/// sklady z sesji, `rosterFieldPowerM` / `effectiveDefenderM`, `resolveAutoBattleByPower`, straty
/// (`applyAutoLosses`), ruch zwyciezcy i odwrot przegranego (`applyPostBattleMap`, `post-battle-map.ts:431-467`).
/// Sesja zostaje zamknieta (`finishMapBattleUi`).
///
/// # Errors
/// [`PlayableError::NoFieldBattle`] bez otwartej sesji. Heksy z miastem i fortem/posterunkiem odrzuca juz
/// [`open_field_battle`], wiec tu nie ma odmowy z powodu struktur.
pub fn resolve_field_battle_auto(
    state: &mut PlayableState,
) -> Result<FieldBattleOutcome, PlayableError> {
    let battle = state
        .field_battle
        .clone()
        .ok_or(PlayableError::NoFieldBattle)?;
    let atk: Vec<Fighter> = battle
        .atk_roster_ids
        .iter()
        .filter_map(|id| fighter(state, *id))
        .collect();
    let def: Vec<Fighter> = battle
        .def_roster_ids
        .iter()
        .filter_map(|id| fighter(state, *id))
        .collect();
    let lead_rola = atk
        .first()
        .and_then(|f| unit_record(&f.type_id))
        .map(|rec| rec.rola_linia.clone())
        .unwrap_or_default();
    let m_atk = roster_field_m(&atk);
    let m_def =
        effective_defender_m_struct(&def, &battle.terrain, &lead_rola, battle.struct_bonus_pct);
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
        state.status = "Atak: brak sił bojowych w składzie.".to_owned(); // i18n-allow: user-facing engine status text (Polish UI string)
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
    // Pozycje rosterow z chwili rozstrzygniecia (web `RuntimeUnit` zachowuje pozycje takze po zgonie).
    let mut rp = RosterPos::from_positions(state, &battle.atk_roster_ids, &battle.def_roster_ids);
    let dead_atk = apply_losses(state, &atk, result.loss_atk_pct);
    let dead_def = apply_losses(state, &def, result.loss_def_pct);
    apply_movement(state, &battle, winner, &mut rp);
    if winner == FieldBattleWinner::Defender {
        state.selected_unit_id = None;
        for unit in &mut state.units {
            unit.selected = false;
        }
    }
    state.status = format!("Bitwa w polu rozstrzygnieta: {winner:?}.");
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

/// Ruch po bitwie (web `applyPostBattleMap`, `game/post-battle-map.ts:431-467`, galezie bez miasta na heksie):
/// - atakujacy wygrywa: obroncy odchodza o 1 heks od atakujacych (`retreatDefendersAfterAtkWin`, `:331`), kotwica
///   i jednostki na jej heksie startowym wchodza na heks bitwy (`moveAtkRosterOntoBattleHex`, `:357`);
/// - obronca wygrywa: atakujacy wracaja na heksy startu (`retreatAtkRosterToStart`, `:380`);
/// - remis: atakujacy w strone swojej strony, potem obroncy od atakujacych (`:455-462`);
/// - koszt ruchu 1 dla zywych atakujacych (`spendAttackMpOnLive`, `:392`).
fn apply_movement(
    state: &mut PlayableState,
    battle: &PlayableFieldBattle,
    winner: FieldBattleWinner,
    rp: &mut RosterPos,
) {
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
            move_atk_onto_hex(state, battle, rp, &anchor, &atk_alive, hex);
        }
        FieldBattleWinner::Defender => {
            for id in &atk_alive {
                let Ok(uid) = id.parse::<u64>() else { continue };
                let Some((_, q, r)) = battle.atk_start.iter().find(|(s, _, _)| *s == uid) else {
                    continue;
                };
                set_position(state, uid, *q, *r);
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
}

/// Web `moveAtkRosterOntoBattleHex` (`post-battle-map.ts:357-379`): kotwica i jednostki z jej heksu startu
/// (cywile poza kotwica pomijane) wchodza na heks bitwy; ruch stosu = minimum (`syncStackRuchLeft`).
fn move_atk_onto_hex(
    state: &mut PlayableState,
    battle: &PlayableFieldBattle,
    rp: &mut RosterPos,
    anchor: &str,
    atk_alive: &[String],
    hex: (i32, i32),
) {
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
        set_position(state, uid, hex.0, hex.1);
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
}

/// Web `spendAttackMpOnLive` (`post-battle-map.ts:392-402`): zywi atakujacy (cywile poza kotwica pomijani) traca 1 MP.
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

fn set_position(state: &mut PlayableState, uid: u64, q: i32, r: i32) {
    let (Ok(x), Ok(y)) = (u16::try_from(q), u16::try_from(r)) else {
        return;
    };
    if let Some(unit) = state.units.iter_mut().find(|u| u.id.get() == uid) {
        unit.position = crate::domain::PositionDto::new(x, y);
    }
}

fn is_civilian_unit_state(state: &PlayableState, idx: usize) -> bool {
    let rj = ruch_jednostka_of(state, &state.units[idx]);
    is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or(""))
}
