//! R-CLAUDE-TURA-AI-C-20261221: wykonanie komendy `Attack` tury AI i zdobycie pustego miasta ruchem.
//!
//! Zrodlo zachowania: web pin `07d2fbd72`.
//! - `attack` w `runAiPhase` (`gra/src/main.ts:42600-42684`): bramki (atakujacy nalezy do wlasciciela, stan wojny
//!   `areEnemyOwners`), sklady walczace `collectBattleRoster` (`units/battleRoster.ts:92`: wlasne jednostki w
//!   promieniu 1 od kotwicy; cywil tylko jako kotwica atakujacego albo na heksie starcia obroncy), potem
//!   `doAutoPowerMapBattle` (`main.ts:33964`): `rosterFieldPowerM` / `effectiveDefenderM` (`:33785`, `:33802`),
//!   `resolveAutoBattleByPower` (`game/auto-battle-power.ts:151`) i straty `applyAutoLosses`
//!   (`game/post-battle-map.ts:116`, `applyLossPctToRoster` `auto-battle-power.ts:222`).
//! - zdobycie: ruch na sasiednie, puste, nieufortyfikowane miasto wroga w stanie wojny
//!   (`game/ai-city-capture-executor.ts:86`, `game/city-hex-movement.ts:48` `canAiEnterEmptyEnemyCity`,
//!   `main.ts:36313` `tryAutoCaptureEmptyCityAt`): zdobycie przez [`apply_storm_capture`] (to samo wywolanie co
//!   szturm; `applyCityCaptureToMap`).
//!
//! ## Jawne odstepstwa od weba (NIE parytet; luki dla TURA-AI-D)
//! 1. Mgla i widocznosc celu (`aiTargetVisibleForAction`, `aiCityCaptureAllowed`): pelna widocznosc (jak plan A).
//! 2. Walka w polu na miescie z murem/palisada/fortem/basztą (bonus struktury `structureDefenseBonusFor`,
//!    `cityGatedTerrainMultiplier`), forty terenowe, oblezenie i szturm AI (`scanAutoSiegesAfterAiTurn`):
//!    komenda liczona jako `deferred`.
//! 3. `rosterSiegeMachinePowerM`, premia fortyfikacji polowej (`fortifyFieldScaledDefFor`), premia trudnosci
//!    (`applyDifficultyCombatToUnitDef`), kredyt dyplomacji (`chargeCombatCredibilityPenalties`), lupy
//!    (`BattleLoot`), odwrot przegranego, wejscie zwyciezcy na heks, awans weterana: nieportowane.
//! 4. Los `upset` (`Math.random` weba): deterministyczny generator splitmix z (tura, atakujacy, cel).
//! 5. Zdobycie miasta AI<->AI: [`apply_storm_capture`] zwraca blad D-ZMA-7 (nieportowane
//!    `maybeResolveRegularWarOnCityCapture`); komenda jest odrzucona, stan bez zmian (zdobycie dziala wobec gracza).
//! 7. Brak bramki `embarked` (web `:42603-42604`): `PlayableUnit`/`PlayableReplaceUnit` nie maja pola `embarked`
//!    (web-falsy, jak w `playable_movement`); planista odfiltrowuje zaokretowane, wiec bramka bylaby martwa.
//! 8. Atak AI na jednostki czlowieka (sklad obroncy zawiera jednostke gracza `is_human`): web odklada go do
//!    recznej bitwy (`aiTurnAwaitingBattle`, `launchIncomingMapFieldBattle`, `main.ts:42655-42682`); port nie ma
//!    recznej bitwy w fazie AI, wiec komenda zwraca `Deferred` (stan bez zmian, liczona jako `deferred`).
//! 6. Obroncy miasta liczeni po jednostkach na heksie miasta i w promieniu 1 ([`city_has_defenders`]); milicja
//!    miasta wchodzi tylko, gdy ma budynek garnizonu (jak adapter oblezenia).

use std::collections::BTreeSet;
use std::sync::OnceLock;

use crate::data::units_combat::{
    parse_auto_battle_params, parse_terrain_combat, parse_units, UnitRecord,
};
use crate::domain::brake_power_army::{army_field_power, is_siege_unit, ArmyUnitDef};
use crate::domain::city_capture_apply::apply_storm_capture;
use crate::domain::diplomacy::RelationStatus;
use crate::domain::pathfinding::ruch_jednostek::hex_distance;
use crate::domain::playable::PlayableState;
use crate::domain::playable_movement::ruch_jednostka_of;
use crate::domain::recruitment::manpower::ManpowerHealUnit;
use crate::domain::siege_battle_adapter::{
    city_has_defenders, is_civilian_unit, MilitiaParams, RosterUnit,
};
use crate::domain::siege_battle_apply::{
    siege_inputs_with_deals, ApplyRosters, CityCaptureRequested,
};
use crate::domain::siege_tactics_inputs_terrain::{terrain_defense_multiplier, TerrainEntry};
use crate::domain::unit_health::{heal_max_hp, veteran_combat_bonus_frac};
use crate::domain::unit_power::{field_power, UnitPowerCoeffs};
use crate::domain::{PlayerId, UnitId};

/// Web `BATTLE_EXCLUDED_TYPES` (`auto-battle-power.ts:37`).
const BATTLE_EXCLUDED_TYPES: [&str; 2] = ["Zwiadowca", "Osadnik"];
/// Web `UPSET_R_THRESHOLD`, `UPSET_CHANCE`, `TIE_EPS` (`auto-battle-params.ts`).
const UPSET_R_THRESHOLD: f64 = 1.15;
const UPSET_CHANCE: f64 = 0.2;
const TIE_EPS: f64 = 0.01;
/// Budynki, ktore czynia miasto ufortyfikowanym (`canAiEnterEmptyEnemyCity`, `city-hex-movement.ts:62`).
const FORTIFICATION_BUILDINGS: [&str; 5] = ["palisada", "mury", "mury_kamienne", "fort", "baszta"];

/// Zwyciezca auto-walki mocy (`AutoBattleWinner`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AutoWinner {
    Attacker,
    Defender,
    Tie,
    None,
}

/// Wynik `resolveAutoBattleByPower`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AutoBattleResult {
    pub winner: AutoWinner,
    pub ratio: f64,
    pub loss_atk_pct: f64,
    pub loss_def_pct: f64,
    pub upset: bool,
}

/// Wynik wykonania komendy `Attack`.
#[derive(Debug, Clone, PartialEq)]
pub enum AttackOutcome {
    /// Bitwa rozstrzygnieta, straty zastosowane.
    Resolved(AttackReport),
    /// Bramka odrzucila komende (web `continue`): stan bez zmian.
    Rejected(&'static str),
    /// Poza zakresem portu (zob. naglowek modulu): stan bez zmian.
    Deferred(&'static str),
}

/// Raport rozstrzygnietej bitwy.
#[derive(Debug, Clone, PartialEq)]
pub struct AttackReport {
    pub winner: AutoWinner,
    pub m_atk: f64,
    pub m_def: f64,
    pub loss_atk_pct: f64,
    pub loss_def_pct: f64,
    pub dead_attackers: Vec<u64>,
    pub dead_defenders: Vec<u64>,
}

fn units_table() -> &'static Vec<UnitRecord> {
    static UNITS: OnceLock<Vec<UnitRecord>> = OnceLock::new();
    UNITS.get_or_init(|| parse_units().expect("embedded units.json must parse"))
}

fn coeffs() -> &'static UnitPowerCoeffs {
    static COEFFS: OnceLock<UnitPowerCoeffs> = OnceLock::new();
    COEFFS.get_or_init(UnitPowerCoeffs::from_params)
}

/// Web `data.units.find(u => u.Jednostka === typeId)`: pierwszy wiersz o nazwie.
pub(crate) fn unit_record(type_id: &str) -> Option<&'static UnitRecord> {
    units_table().iter().find(|rec| rec.jednostka == type_id)
}

/// Web `isFieldBattleUnit` (`auto-battle-power.ts:39`) + `armyFieldPower`.
fn field_battle_power(type_id: &str, def: &ArmyUnitDef) -> Option<f64> {
    if is_siege_unit(def.rola_linia.as_deref()) || BATTLE_EXCLUDED_TYPES.contains(&type_id) {
        return None;
    }
    let power = army_field_power(def, coeffs());
    (power > 0.0).then_some(power)
}

/// Web `veteranScaledDefFor` (`applyVeteranFracToCombatUnit`, `veteran.ts:362-385`): skala `(1 + frac)`.
#[allow(clippy::float_cmp)]
fn scaled_def(rec: &UnitRecord, battles_survived: Option<f64>) -> ArmyUnitDef {
    let frac = veteran_combat_bonus_frac(battles_survived);
    let mut def = ArmyUnitDef::from_unit_record(rec);
    if frac != 0.0 && !frac.is_nan() {
        let up = 1.0 + frac;
        let p = &mut def.power;
        p.melee_attack *= up;
        p.melee_defence *= up;
        p.weapon_damage *= up;
        p.piercing *= up;
        p.charge_bonus *= up;
        p.health *= up;
        p.missile_attack *= up;
        def.field_power_cache = None;
    }
    def
}

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

/// Web `combatPowerScaledDefFor` (`main.ts:9543-9546`) = `applyDifficultyCombatToUnitDef` (`ai-difficulty-bonus.ts:41-60`):
/// Attack, defence and missile attack of the combat definition of the stack multiplied by `mult` (the difficulty
/// multiplier of the owner). `mult == 1` changes nothing; otherwise the `fieldPower` cache is dropped (the pin's
/// `delete scaled.fieldPower`), so that `armyFieldPower` sees the scaling.
#[allow(clippy::float_cmp)]
pub(crate) fn apply_difficulty_to_fighter(fighter: &mut Fighter, mult: f64) {
    if mult == 1.0 {
        return;
    }
    let power = &mut fighter.def.power;
    power.melee_attack *= mult;
    power.melee_defence *= mult;
    power.missile_attack *= mult;
    fighter.def.field_power_cache = None;
}

/// Web `lineWeightForDef` (`auto-battle-power.ts:30-35`).
fn line_weight(rola: &str) -> f64 {
    match rola.trim() {
        "Flanka" | "Morska" | "Wsparcie" => 0.5,
        "Dystans" => 0.25,
        _ => 1.0,
    }
}

/// Jednostka skladu bitwy z danymi mocy.
pub(crate) struct Fighter {
    pub(crate) id: u64,
    pub(crate) type_id: String,
    hp: f64,
    max_hp: f64,
    def: ArmyUnitDef,
    line: f64,
}

/// Web `resolveAutoBattleByPower` (`auto-battle-power.ts:151-218`); `rng` = `Math.random`.
pub fn resolve_auto_battle_by_power(
    m_atk: f64,
    m_def: f64,
    rng: &mut dyn FnMut() -> f64,
) -> AutoBattleResult {
    let params = parse_auto_battle_params()
        .expect("embedded auto-battle-params.json must parse")
        .straty;
    if m_atk <= 0.0 && m_def <= 0.0 {
        return AutoBattleResult {
            winner: AutoWinner::None,
            ratio: 1.0,
            loss_atk_pct: 0.0,
            loss_def_pct: 0.0,
            upset: false,
        };
    }
    let denom = m_atk.max(m_def).max(1.0);
    if (m_atk - m_def).abs() / denom < TIE_EPS {
        return AutoBattleResult {
            winner: AutoWinner::Tie,
            ratio: 1.0,
            loss_atk_pct: params.remis_pct,
            loss_def_pct: params.remis_pct,
            upset: false,
        };
    }
    let mut attacker_wins = m_atk > m_def;
    let m_w = m_atk.max(m_def);
    let m_l = m_atk.min(m_def).max(1.0);
    let ratio = m_w / m_l;
    let mut upset = false;
    if ratio < UPSET_R_THRESHOLD && rng() < UPSET_CHANCE {
        attacker_wins = !attacker_wins;
        upset = true;
    }
    let core = |p_exp: f64| params.l_max / ratio.max(1.0).powf(p_exp);
    let winner_loss = |p_exp: f64| {
        let raw = params.coef_zwyciezca * core(p_exp);
        let cap = (params.coef_zwyciezca * params.l_max).min(1.0);
        let floor = params.l_min / ratio.max(1.0);
        let rounded = ((raw.min(cap)) * 10000.0).round() / 10000.0;
        floor.max(rounded)
    };
    let loser_loss = |p_exp: f64| {
        (((params.coef_przegrany * (1.0 - core(p_exp))).min(1.0)) * 10000.0).round() / 10000.0
    };
    let (loss_atk_pct, loss_def_pct) = if attacker_wins {
        (winner_loss(params.p_atk), loser_loss(params.p_def))
    } else {
        (loser_loss(params.p_atk), winner_loss(params.p_def))
    };
    AutoBattleResult {
        winner: if attacker_wins {
            AutoWinner::Attacker
        } else {
            AutoWinner::Defender
        },
        ratio: (ratio * 1000.0).round() / 1000.0,
        loss_atk_pct,
        loss_def_pct,
        upset,
    }
}

/// Deterministyczny zamiennik `Math.random` (splitmix64) z (tura, atakujacy, cel).
pub(crate) fn seeded_rng(turn: u32, attacker: u64, target: u64) -> impl FnMut() -> f64 {
    let mut state = (u64::from(turn) << 40) ^ (attacker << 20) ^ target ^ 0x9E37_79B9_7F4A_7C15;
    move || {
        state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z >> 11) as f64 / (1u64 << 53) as f64
    }
}

fn owner_is_human(state: &PlayableState, owner: PlayerId) -> bool {
    state.players.iter().any(|p| p.id == owner && p.is_human)
}

pub(crate) fn is_war(state: &PlayableState, a: PlayerId, b: PlayerId) -> bool {
    state
        .war
        .diplomacy
        .relation(a, b)
        .is_some_and(|relation| relation.status == RelationStatus::War)
}

fn city_is_fortified(state: &PlayableState, city_id: u64) -> bool {
    state
        .stores
        .buildings_by_city
        .get(&city_id)
        .is_some_and(|built| {
            built
                .iter()
                .any(|b| FORTIFICATION_BUILDINGS.contains(&b.as_str()))
        })
}

pub(crate) fn terrain_label(state: &PlayableState, q: i32, r: i32) -> &'static str {
    use crate::domain::playable::PlayableTerrain;
    let tile = u16::try_from(q)
        .ok()
        .zip(u16::try_from(r).ok())
        .and_then(|(x, y)| state.map.tile(crate::domain::PositionDto::new(x, y)));
    match tile.map(|t| t.terrain) {
        Some(PlayableTerrain::Hills) => "Wzgórza",
        Some(PlayableTerrain::Water) => "Morze",
        Some(PlayableTerrain::Forest) => "Las",
        _ => "Równina",
    }
}

/// Web `collectBattleRoster` (`units/battleRoster.ts:92`): wlasne jednostki w promieniu 1 od kotwicy, kotwica
/// pierwsza; cywil tylko jako kotwica atakujacego albo na heksie starcia (obronca).
pub(crate) fn collect_roster(
    state: &PlayableState,
    anchor_id: u64,
    attacker_side: bool,
    battle_hex: (i32, i32),
) -> Vec<Fighter> {
    let Some(anchor) = state.units.iter().find(|u| u.id.get() == anchor_id) else {
        return Vec::new();
    };
    let (aq, ar) = (
        i32::from(anchor.position.x()),
        i32::from(anchor.position.y()),
    );
    let mut ids: Vec<u64> = Vec::new();
    for unit in &state.units {
        if unit.owner_id != anchor.owner_id {
            continue;
        }
        let (uq, ur) = (i32::from(unit.position.x()), i32::from(unit.position.y()));
        if hex_distance(aq, ar, uq, ur) > 1 {
            continue;
        }
        let rj = ruch_jednostka_of(state, unit);
        let civilian = is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or(""));
        let included = if !civilian {
            true
        } else if attacker_side {
            unit.id.get() == anchor_id
        } else {
            (uq, ur) == battle_hex
        };
        if included && !ids.contains(&unit.id.get()) {
            ids.push(unit.id.get());
        }
    }
    // Kotwica zawsze pierwsza (web: `splice` + `unshift`), reszta w kolejnosci stanu.
    if let Some(pos) = ids.iter().position(|&id| id == anchor_id) {
        let anchor_first = ids.remove(pos);
        ids.insert(0, anchor_first);
    }
    ids.into_iter()
        .filter_map(|id| fighter(state, id))
        .collect()
}

pub(crate) fn fighter(state: &PlayableState, id: u64) -> Option<Fighter> {
    let unit = state.units.iter().find(|u| u.id.get() == id)?;
    let rj = ruch_jednostka_of(state, unit);
    let type_id = rj.type_id.clone().unwrap_or_else(|| "Wojownik".to_owned());
    let rec = unit_record(&type_id)?;
    let entry = state.economy.units.get(&id);
    let battles = entry.and_then(|e| e.battles_survived);
    let live = ManpowerHealUnit {
        id: id.to_string(),
        owner_id: rj.owner_id,
        type_id: type_id.clone(),
        category: rj.category.clone(),
        hp: entry.and_then(|e| e.hp),
        hp_max: entry.and_then(|e| e.hp_max),
        parametry_bonus_proc: entry.and_then(|e| e.parametry_bonus_proc),
        battles_survived: battles,
        q: None,
        r: None,
        in_garnizon: None,
    };
    let max_hp = heal_max_hp(Some(rec), Some(&live));
    let hp = entry
        .and_then(|e| e.hp)
        .map_or(max_hp, |hp| hp.clamp(0.0, max_hp));
    Some(Fighter {
        id,
        type_id,
        hp,
        max_hp,
        def: scaled_def(rec, battles),
        line: line_weight(&rec.rola_linia),
    })
}

/// Web `rosterFieldPowerM`: suma `armyFieldPower` jednostek walczacych polowo, `round(sum * 10) / 10`.
pub(crate) fn roster_field_m(roster: &[Fighter]) -> f64 {
    round1(
        roster
            .iter()
            .filter_map(|f| field_battle_power(&f.type_id, &f.def))
            .sum(),
    )
}

/// Web `effectiveDefenderM` (`main.ts:33802`) bez struktur obronnych: miasto bez muru = `atak + obrona`;
/// pole = `(atak + obrona) * terrainDefenseMultiplier(teren, rola atakujacego)`.
pub(crate) fn effective_defender_m(
    roster: &[Fighter],
    terrain: &str,
    atk_lead_rola: &str,
    on_city: bool,
) -> f64 {
    if on_city {
        let (attack, defense) = defender_split(roster);
        return round1(attack + defense);
    }
    effective_defender_m_struct(roster, terrain, atk_lead_rola, 0)
}

/// Web `effectiveDefenderM`, galaz pola (`main.ts:33861-33868`): `structMult = 1 + structBonusPct / 100`
/// mnozy tylko obrone, teren mnozy cala sume; `structBonusPct` = fort +100 %, posterunek +50 % (`:32961-32990`).
pub(crate) fn effective_defender_m_struct(
    roster: &[Fighter],
    terrain: &str,
    atk_lead_rola: &str,
    struct_bonus_pct: u32,
) -> f64 {
    let (attack, defense) = defender_split(roster);
    let table = parse_terrain_combat().expect("embedded terrain-combat.json must parse");
    let entries: Vec<TerrainEntry<'_>> = table
        .iter()
        .map(|t| TerrainEntry {
            teren: &t.teren,
            bonus_obrona: Some(t.bonus_obrona.as_str()),
        })
        .collect();
    let mult = terrain_defense_multiplier(terrain, atk_lead_rola, &entries);
    let struct_mult = 1.0 + f64::from(struct_bonus_pct) / 100.0;
    round1(attack * mult + defense * mult * struct_mult)
}

/// Podzial M obrony na atak i obrone (`sumRosterFieldMSplit`, zaokraglony do 0,1 jak w pinie).
fn defender_split(roster: &[Fighter]) -> (f64, f64) {
    let mut attack = 0.0;
    let mut defense = 0.0;
    for f in roster {
        if field_battle_power(&f.type_id, &f.def).is_none() {
            continue;
        }
        let split = field_power(&f.def.power, coeffs());
        attack += split.attack;
        defense += split.defense;
    }
    (round1(attack), round1(defense))
}

/// Web `applyLossPctToRoster` + `applyAutoLosses`: `hp' = floor(hp * (1 - min(1, loss * waga)))`; `hp' <= 0` = zgon.
pub(crate) fn apply_losses(
    state: &mut PlayableState,
    roster: &[Fighter],
    loss_pct: f64,
) -> Vec<u64> {
    let mut dead = Vec::new();
    if loss_pct <= 0.0 {
        return dead;
    }
    for f in roster {
        if field_battle_power(&f.type_id, &f.def).is_none() {
            continue;
        }
        let eff = (loss_pct * f.line).min(1.0);
        let after = (f.hp * (1.0 - eff)).floor().max(0.0);
        if after <= 0.0 {
            dead.push(f.id);
        } else {
            let entry = state.economy.units.entry(f.id).or_default();
            entry.hp = Some(after);
            entry.hp_max = Some(f.max_hp);
        }
    }
    for id in &dead {
        state.units.retain(|u| u.id.get() != *id);
        state.drop_unit_records(*id);
    }
    dead
}

/// Wykonanie komendy `Attack` (web `cmd.type === 'attack'`, `main.ts:42600`).
pub fn exec_ai_attack(
    state: &mut PlayableState,
    owner: PlayerId,
    unit_id: u64,
    target_unit_id: u64,
) -> AttackOutcome {
    let Some(attacker) = state.units.iter().find(|u| u.id.get() == unit_id) else {
        return AttackOutcome::Rejected("brak atakujacego");
    };
    let Some(defender) = state.units.iter().find(|u| u.id.get() == target_unit_id) else {
        return AttackOutcome::Rejected("brak celu");
    };
    if attacker.owner_id != owner {
        return AttackOutcome::Rejected("atakujacy nie nalezy do wlasciciela");
    }
    if !is_war(state, owner, defender.owner_id) {
        return AttackOutcome::Rejected("atak bez wojny");
    }
    let def_hex = (
        i32::from(defender.position.x()),
        i32::from(defender.position.y()),
    );
    let city_on_hex = state
        .cities
        .iter()
        .find(|c| (i32::from(c.position.x()), i32::from(c.position.y())) == def_hex);
    if let Some(city) = city_on_hex {
        if city_is_fortified(state, city.id.get()) {
            return AttackOutcome::Deferred("miasto ufortyfikowane (bonus struktur, szturm)");
        }
    }
    let on_city = city_on_hex.is_some();
    let atk_roster = collect_roster(state, unit_id, true, def_hex);
    let def_roster = collect_roster(state, target_unit_id, false, def_hex);
    if atk_roster.is_empty() || def_roster.is_empty() {
        return AttackOutcome::Rejected("pusty sklad");
    }
    // Web `main.ts:42655-42682`: gdy sklad obroncy zawiera jednostke czlowieka, bitwa NIE jest rozstrzygana
    // automatem, tylko odkladana do recznej bitwy (`aiTurnAwaitingBattle`).
    if def_roster.iter().any(|f| {
        state
            .units
            .iter()
            .find(|u| u.id.get() == f.id)
            .is_some_and(|u| owner_is_human(state, u.owner_id))
    }) {
        return AttackOutcome::Deferred("obronca to jednostka czlowieka (reczna bitwa)");
    }
    let lead_rola = unit_record(&atk_roster[0].type_id)
        .map(|rec| rec.rola_linia.clone())
        .unwrap_or_default();
    let m_atk = roster_field_m(&atk_roster);
    let terrain = terrain_label(state, def_hex.0, def_hex.1);
    let m_def = effective_defender_m(&def_roster, terrain, &lead_rola, on_city);
    let mut rng = seeded_rng(state.turn, unit_id, target_unit_id);
    let result = resolve_auto_battle_by_power(m_atk, m_def, &mut rng);
    if result.winner == AutoWinner::None {
        return AttackOutcome::Rejected("brak mocy po obu stronach");
    }
    let dead_attackers = apply_losses(state, &atk_roster, result.loss_atk_pct);
    let dead_defenders = apply_losses(state, &def_roster, result.loss_def_pct);
    AttackOutcome::Resolved(AttackReport {
        winner: result.winner,
        m_atk,
        m_def,
        loss_atk_pct: result.loss_atk_pct,
        loss_def_pct: result.loss_def_pct,
        dead_attackers,
        dead_defenders,
    })
}

/// Wynik proby zdobycia miasta ruchem.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CaptureOutcome {
    /// Miasto zdobyte; jednostka stoi na heksie miasta.
    Captured,
    /// Cel nie jest zdobywalny teraz (bramki `canAiEnterEmptyEnemyCity`): wolajacy traktuje ruch jak zwykly
    /// (obce miasto blokuje).
    NotApplicable,
    /// Bramka przeszla, ale zdobycie sie nie powiodlo (blad portu, np. AI<->AI): stan bez zmian.
    Failed(String),
}

/// Web `executeAiCityMove` (`canEnterEmptyCity`) + `tryAutoCaptureEmptyCityAt`: jednostka wojskowa sasiadujaca z
/// pustym, nieufortyfikowanym miastem wroga w stanie wojny wchodzi i je zdobywa. Operuje na kopii stanu
/// (blad = brak zmian).
pub fn try_capture_empty_city(
    state: &mut PlayableState,
    owner: PlayerId,
    unit_id: u64,
    to_q: i32,
    to_r: i32,
) -> CaptureOutcome {
    let Some(unit) = state.units.iter().find(|u| u.id.get() == unit_id) else {
        return CaptureOutcome::NotApplicable;
    };
    if unit.owner_id != owner || unit.movement.get() <= 0.0 {
        return CaptureOutcome::NotApplicable;
    }
    let Some(city) = state.cities.iter().find(|c| {
        (i32::from(c.position.x()), i32::from(c.position.y())) == (to_q, to_r)
            && c.owner_id != owner
    }) else {
        return CaptureOutcome::NotApplicable;
    };
    let city_id = city.id.get();
    let city_owner = city.owner_id;
    let rj = ruch_jednostka_of(state, unit);
    if is_civilian_unit(&rj.category, rj.type_id.as_deref().unwrap_or("")) {
        return CaptureOutcome::NotApplicable;
    }
    let (uq, ur) = (i32::from(unit.position.x()), i32::from(unit.position.y()));
    if hex_distance(uq, ur, to_q, to_r) != 1 || !is_war(state, owner, city_owner) {
        return CaptureOutcome::NotApplicable;
    }
    if city_is_fortified(state, city_id) {
        return CaptureOutcome::NotApplicable;
    }
    let Ok(inputs) = siege_inputs_with_deals(state, city_id, None) else {
        return CaptureOutcome::NotApplicable;
    };
    if city_has_defenders(
        &inputs.city,
        &inputs.units,
        &inputs.def_opts,
        &MilitiaParams::pin(),
    ) {
        return CaptureOutcome::NotApplicable;
    }
    let anchor = RosterUnit::new(
        &unit_id.to_string(),
        i64::try_from(owner.get()).unwrap_or(i64::MAX),
        rj.type_id.as_deref().unwrap_or("Wojownik"),
        &rj.category,
        i64::from(uq),
        i64::from(ur),
    );
    let atk_roster = vec![anchor];
    let def_roster: Vec<RosterUnit> = Vec::new();
    let rosters = ApplyRosters {
        city_id,
        anchor_unit_id: unit_id,
        atk_roster: &atk_roster,
        def_roster: &def_roster,
    };
    let request = CityCaptureRequested {
        city_id,
        attacker_owner_id: owner.get(),
        anchor_unit_id: unit_id,
    };
    let mut scratch = state.clone();
    match apply_storm_capture(&mut scratch, &rosters, &request) {
        Ok(result) if result.captured => {
            *state = scratch;
            CaptureOutcome::Captured
        }
        Ok(result) => CaptureOutcome::Failed(format!("zdobycie pominiete: {:?}", result.skipped)),
        Err(error) => CaptureOutcome::Failed(error.to_string()),
    }
}

/// Zbior id jednostek, ktore zginely (do testow): pomocnik porownan.
#[must_use]
pub fn unit_ids(state: &PlayableState) -> BTreeSet<u64> {
    state.units.iter().map(|u| u.id.get()).collect()
}

/// Jednostka istnieje w stanie (pomocnik testow).
#[must_use]
pub fn unit_alive(state: &PlayableState, id: UnitId) -> bool {
    state.units.iter().any(|u| u.id == id)
}
