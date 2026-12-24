//! R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: podgląd bitwy przed decyzją gracza (web `PreBattleInfo`, pin `07d2fbd72`).
//!
//! Trzy drogi webu:
//! * [`field_pre_battle`]: gracz atakuje jednostkę (`openPlayerMapUnitAttackCore`, `gra/src/main.ts:33404-33448`);
//! * [`incoming_pre_battle`]: wróg atakuje jednostki gracza (`launchIncomingMapFieldBattle`, `main.ts:34046-34131`);
//! * [`storm_pre_battle`]: szturm miasta z murem (`launchSiegeStormFromMap`, `main.ts:36799-36882`).
//!
//! Czysty odczyt: funkcje biorą `&PlayableState`, niczego nie losują i nie zmieniają. Szanse to `autoBattleWinPct`
//! (`gra/src/game/auto-battle-power.ts:138`) na mocy obu stron (`preBattleSzanseAtkPct`, `main.ts:33287`;
//! `rosterFieldPowerM` `:33785`, `rosterSiegeMachinePowerM` `:33793`, `effectiveDefenderM` `:33802`). Moc jednostki,
//! premie, mnożniki terenu i muru, składy oblężenia i Milicja pochodzą z istniejących funkcji silnika; tu są tylko
//! czyste reguły odczytu, których silnik nie miał: wzór szans, `siegePower`, miejsce bitwy, imię władcy i zestawienie
//! modyfikatorów obrony.
//!
//! `ai_turn_attack` (tura AI) liczy moc obrońcy uproszczoną regułą (bez struktur i premii trudności, las jako teren
//! „Las”), dlatego jej tu nie wołamy. Luki stanu: `civ_view_model::KNOWN_PRE_BATTLE_GAPS`.

use std::collections::{BTreeSet, HashSet};
use std::sync::OnceLock;

use civ_view_model::{
    PreBattleDto, PreBattleModifierDto, PreBattleModifierKind, PreBattlePlaceDto,
    PreBattlePlaceKind, PreBattleRoute, PreBattleSideDto, PreBattleUnitDto, KNOWN_PRE_BATTLE_GAPS,
};

use crate::data::civilizations::{parse_civ_matrix, parse_civs, CivMatrixFile, CivsFile};
use crate::data::economy_society_part2::parse_ai_params;
use crate::domain::brake_power_army::{army_field_power, is_siege_unit, ArmyUnitDef};
use crate::domain::city_view::civ_display_name;
use crate::domain::civ_bonuses::{
    bonus_applies, civ_matrix_bonusy_for_civ_key, is_combat_modifier_bonus, strip_diacritics,
    CivBonusEntry, CivBonusUnitShape, CivCombatContext, CombatSide,
};
use crate::domain::combat::unit_building_bonuses::{
    unit_parametry_bonus_frac, UnitBuildingProgress,
};
use crate::domain::diplomacy::RelationStatus;
use crate::domain::pathfinding::ruch_jednostek::hex_distance;
use crate::domain::playable::{PlayableFortKind, PlayableState, PlayableTerrain};
use crate::domain::playable_movement::{
    player_stack_at, ruch_jednostki_from_state, unit_with_planning_stack_ruch,
};
use crate::domain::siege_battle_adapter::{
    collect_atk_roster_near_city, collect_def_roster_near_city, collect_siege_rosters,
    is_civilian_unit, unit_def_index, RosterUnit, SiegeRosterInput,
};
use crate::domain::siege_battle_adapter_unit::{unit_def_for, unit_health_of, UnitDefFallback};
use crate::domain::siege_battle_apply::{
    prepare_storm, session_data, siege_inputs_with_deals, SiegeBattleError,
};
use crate::domain::siege_tactics_inputs_terrain::{
    city_gated_terrain_multiplier, terrain_defense_multiplier, TerrainEntry,
};
use crate::domain::siege_tactics_inputs_unit::{StatRow, UVal};
use crate::domain::siege_tactics_inputs_wall::{
    field_fortify_defense_bonus, has_mur, wall_defense_totals,
};
use crate::domain::state::p6_6b::display_names::{
    should_force_culture_icon_for_owner, ForceCultureIconOpts, OwnerCityStateOpts,
};
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::unit_health::{effective_max_hp, veteran_combat_bonus_frac, veteran_star_count};
use crate::domain::unit_power::{field_power, UnitPowerCoeffs, UnitPowerInput};
use crate::domain::{PlayerId, PositionDto};

/// Web `BATTLE_EXCLUDED_TYPES` (`gra/src/game/auto-battle-power.ts:37`).
const BATTLE_EXCLUDED_TYPES: [&str; 2] = ["Zwiadowca", "Osadnik"];
/// Web `structureDefenseBonusFor` (`main.ts:32981-32982`): fort terenowy +100%, posterunek +50%.
const FORT_BONUS_PCT: f64 = 100.0;
const POSTERUNEK_BONUS_PCT: f64 = 50.0;

/// Odmowa podglądu; stan gry bez zmian.
#[derive(Debug, Clone, PartialEq)]
pub enum PreBattleError {
    /// Atakujący nie istnieje albo nie należy do fotela (jedna odpowiedź na oba przypadki).
    AttackerNotAvailable(u64),
    /// Cel nie istnieje, jest własny albo fotel go nie widzi (jedna odpowiedź, żeby nie zdradzać mgły).
    TargetNotAvailable(u64),
    /// Cel dalej niż jeden heks (web `main.ts:31136`, `main.ts:32687`).
    NotAdjacent { unit_id: u64, target_id: u64 },
    /// Cel stoi na heksie miasta, a atak nie kończy marszu na ten cel. Web kieruje klik w heks miasta zawsze do gałęzi
    /// miasta (`main.ts:32509`, `resolveEnemyCityClick`, `gra/src/map/map-attack-city.ts:106`), nigdy do ataku na
    /// jednostkę: front pyta wtedy o cel `city`.
    TargetInCity { target_id: u64, city_id: u64 },
    /// Stos atakującego bez ruchu (web `stackCanMove`, `main.ts:32686`), a cel nie jest celem jego marszu.
    NoMovement(u64),
    /// Brak wojny z właścicielem celu (web `playerIsAtWarWith`, `main.ts:33397`).
    NotAtWar { target_id: u64 },
    /// Odmowa szturmu tą samą regułą co `StartSiegeStorm`.
    Storm(SiegeBattleError),
    /// Dane silnika nie pozwalają policzyć podglądu.
    Data(String),
}

impl std::fmt::Display for PreBattleError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::AttackerNotAvailable(id) => write!(f, "attacker {id} is not available"),
            Self::TargetNotAvailable(id) => write!(f, "target unit {id} is not available"),
            Self::NotAdjacent { unit_id, target_id } => {
                write!(f, "unit {unit_id} is not adjacent to unit {target_id}")
            }
            Self::TargetInCity { target_id, city_id } => {
                write!(
                    f,
                    "unit {target_id} stands in city {city_id}: the city is the target"
                )
            }
            Self::NoMovement(id) => write!(f, "unit {id} has no movement left"),
            Self::NotAtWar { target_id } => {
                write!(f, "not at war with the owner of unit {target_id}")
            }
            Self::Storm(error) => write!(f, "{error}"),
            Self::Data(message) => write!(f, "{message}"),
        }
    }
}

impl std::error::Error for PreBattleError {}

impl From<SiegeBattleError> for PreBattleError {
    fn from(error: SiegeBattleError) -> Self {
        Self::Storm(error)
    }
}

fn data_error(error: impl std::fmt::Display) -> PreBattleError {
    PreBattleError::Data(error.to_string())
}

/// Web `autoBattleWinPct(mAtk, mDef)` (`gra/src/game/auto-battle-power.ts:138-145`): szansa atakującego 0–100.
#[must_use]
pub fn auto_battle_win_pct(m_atk: f64, m_def: f64) -> u8 {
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
    // Iloraz leży w 0..=1, więc wynik mieści się w 0..=100.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let pct = js_round(a / (a + d) * 100.0) as u8;
    pct
}

/// JS `Math.round` dla wartości nieujemnych.
fn js_round(v: f64) -> f64 {
    (v + 0.5).floor()
}

fn round1(v: f64) -> f64 {
    js_round(v * 10.0) / 10.0
}

fn owner_i64(p: PlayerId) -> i64 {
    i64::try_from(p.get()).unwrap_or(i64::MAX)
}

fn owner_u64(owner: i64) -> Result<u64, PreBattleError> {
    u64::try_from(owner).map_err(data_error)
}

fn coeffs() -> &'static UnitPowerCoeffs {
    static COEFFS: OnceLock<UnitPowerCoeffs> = OnceLock::new();
    COEFFS.get_or_init(UnitPowerCoeffs::from_params)
}

fn civs() -> Result<&'static CivsFile, PreBattleError> {
    static CIVS: OnceLock<Result<CivsFile, String>> = OnceLock::new();
    CIVS.get_or_init(|| parse_civs().map_err(|e| e.to_string()))
        .as_ref()
        .map_err(data_error)
}

fn civ_matrix() -> Result<&'static CivMatrixFile, PreBattleError> {
    static MATRIX: OnceLock<Result<CivMatrixFile, String>> = OnceLock::new();
    MATRIX
        .get_or_init(|| parse_civ_matrix().map_err(|e| e.to_string()))
        .as_ref()
        .map_err(data_error)
}

/// Web `num(v)` (`gra/src/game/unit-power.ts:81`): brak, tekst nieliczbowy i wartość nieskończona = 0.
fn stat(row: &StatRow, key: &str) -> f64 {
    let v = match row.get(key) {
        Some(UVal::Num(n)) => *n,
        Some(UVal::Str(s)) => s.trim().parse().unwrap_or(0.0),
        _ => 0.0,
    };
    if v.is_finite() {
        v
    } else {
        0.0
    }
}

fn text(row: &StatRow, key: &str) -> Option<String> {
    match row.get(key) {
        Some(UVal::Str(s)) => Some(s.clone()),
        _ => None,
    }
}

/// Definicja mocy z wiersza `units.json` albo Milicji (`unitDefFor`, `main.ts:33027`).
fn army_def(row: &StatRow) -> ArmyUnitDef {
    ArmyUnitDef {
        power: UnitPowerInput {
            melee_attack: stat(row, "meleeAttack"),
            melee_defence: stat(row, "meleeDefence"),
            weapon_damage: stat(row, "weaponDamage"),
            piercing: stat(row, "piercing"),
            armor: stat(row, "armor"),
            charge_bonus: stat(row, "chargeBonus"),
            health: stat(row, "health"),
            missile_attack: stat(row, "missileAttack"),
            typ: text(row, "Typ"),
            jednostka: text(row, "Jednostka"),
        },
        rola_linia: text(row, "Rola (linia)"),
        field_power_cache: match row.get("fieldPower") {
            Some(UVal::Num(n)) => Some(*n),
            _ => None,
        },
    }
}

/// Jednostka składu z definicją i mnożnikiem trudności właściciela.
struct Fighter {
    unit: RosterUnit,
    row: StatRow,
    base: ArmyUnitDef,
    veteran_frac: f64,
    difficulty_mult: f64,
}

impl Fighter {
    /// Web `combatPowerScaledDefFor` (`main.ts:9543`): weteran (`:33063`), fortyfikacja (`:33081`), trudność
    /// (`gra/src/game/ai-difficulty-bonus.ts:41`). Każda premia unieważnia zapisane `fieldPower`.
    fn scaled(&self, fortify_pct: f64) -> ArmyUnitDef {
        let mut def = self.base.clone();
        let p = &mut def.power;
        if self.veteran_frac > 0.0 {
            let up = 1.0 + self.veteran_frac;
            p.melee_attack *= up;
            p.melee_defence *= up;
            p.weapon_damage *= up;
            p.piercing *= up;
            p.charge_bonus *= up;
            p.health *= up;
            p.missile_attack *= up;
            def.field_power_cache = None;
        }
        if self.unit.fortified_in_field {
            p.melee_defence = field_fortify_defense_bonus(p.melee_defence, true, fortify_pct);
            def.field_power_cache = None;
        }
        #[allow(clippy::float_cmp)] // web `mult === 1`
        if self.difficulty_mult != 1.0 {
            p.melee_attack *= self.difficulty_mult;
            p.melee_defence *= self.difficulty_mult;
            p.missile_attack *= self.difficulty_mult;
            def.field_power_cache = None;
        }
        def
    }

    /// Web `isFieldBattleUnit` (`auto-battle-power.ts:39`): moc polowa albo `None`.
    fn field_battle_power(&self, def: &ArmyUnitDef) -> Option<f64> {
        if BATTLE_EXCLUDED_TYPES.contains(&self.unit.type_id.as_str()) {
            return None;
        }
        // `army_field_power` daje 0 dla jednostek oblężniczych, jak web.
        let power = army_field_power(def, coeffs());
        (power > 0.0).then_some(power)
    }

    /// Web `civBonusUnitShapeFromDef` (`gra/src/game/defenseBreakdown.ts:137`).
    fn cel_shape(&self) -> CivBonusUnitShape {
        CivBonusUnitShape {
            typ_nazwa: text(&self.row, "Jednostka").unwrap_or_else(|| self.unit.type_id.clone()),
            rola: text(&self.row, "Rola (linia)").unwrap_or_else(|| "Wrecz".to_owned()),
            missile_attack: Some(stat(&self.row, "missileAttack")),
            counter_typ: None,
        }
    }
}

/// Web `rosterFieldPowerM` (`main.ts:33785`) = `sumRosterFieldM` (`auto-battle-power.ts:50`).
fn roster_field_power(roster: &[Fighter], fortify_pct: f64) -> f64 {
    round1(
        roster
            .iter()
            .filter_map(|f| f.field_battle_power(&f.scaled(fortify_pct)))
            .sum(),
    )
}

/// Web `rosterSiegeMachinePowerM` (`main.ts:33793`): suma `siegePower(def).total` (`unit-power.ts:165`) machin.
fn roster_siege_power(roster: &[Fighter]) -> f64 {
    let sum: f64 = roster
        .iter()
        .filter(|f| is_siege_unit(f.base.rola_linia.as_deref()))
        .map(|f| {
            let row = &f.row;
            let attack = stat(row, "wallAttack") + stat(row, "missileAttack");
            let defense = stat(row, "meleeDefence")
                + stat(row, "armor")
                + stat(row, "health") / coeffs().hp_siege_divisor;
            round1(attack + defense)
        })
        .sum();
    round1(sum)
}

/// Teren i struktury heksu bitwy.
struct BattleHex {
    q: i32,
    r: i32,
    terrain: &'static str,
    is_city: bool,
    has_mur: bool,
    struct_bonus_pct: f64,
}

/// Web `hex.terenBazowy`; mapowanie terenów stanu jak w bitwie oblężniczej (`siege_battle_apply::hex_terrain`): las to
/// nakładka na równinie, więc nie daje premii obronnej, tak jak w webie (`main.ts` czyta tylko `terenBazowy`).
fn base_terrain(terrain: PlayableTerrain) -> &'static str {
    match terrain {
        PlayableTerrain::Plains | PlayableTerrain::Forest => "rownina",
        PlayableTerrain::Hills => "wzgorza",
        PlayableTerrain::Water => "morze",
    }
}

fn battle_hex(state: &PlayableState, position: PositionDto) -> Result<BattleHex, PreBattleError> {
    let tile = state
        .map
        .tile(position)
        .ok_or_else(|| data_error(format!("hex {position} is not on the map")))?;
    let city = state.cities.iter().find(|c| c.position == position);
    // `cityWallStatusAtHex` (`main.ts:32950`) i miejska część `structureDefenseBonusFor` (`main.ts:32961`).
    let wall_pct = city.map_or(Ok(0.0), |c| {
        let built = state.stores.buildings_by_city.get(&c.id.get());
        session_data()
            .map(|data| wall_defense_totals(built.map(Vec::as_slice), &data.wall_params).total_proc)
    })?;
    Ok(BattleHex {
        q: i32::from(position.x()),
        r: i32::from(position.y()),
        terrain: base_terrain(tile.terrain),
        is_city: city.is_some(),
        has_mur: has_mur(wall_pct),
        struct_bonus_pct: if wall_pct > 0.0 {
            wall_pct
        } else {
            field_structure_pct(state, position)
        },
    })
}

/// Terenowa część `structureDefenseBonusFor` (`main.ts:32978-32982`): `hex.ulepszenie` = fort albo posterunek. Stan
/// trzyma forty osobno (`forts`), więc czytamy oba miejsca.
fn field_structure_pct(state: &PlayableState, position: PositionDto) -> f64 {
    let improvement = state
        .map
        .improvements
        .iter()
        .find(|h| h.position == position)
        .and_then(|h| h.ulepszenie.as_deref())
        .map(str::to_lowercase);
    match improvement.as_deref() {
        Some("fort") => return FORT_BONUS_PCT,
        Some("posterunek") => return POSTERUNEK_BONUS_PCT,
        _ => {}
    }
    let (q, r) = (i32::from(position.x()), i32::from(position.y()));
    match state
        .forts
        .iter()
        .find(|f| (f.q, f.r) == (q, r))
        .map(|f| f.kind)
    {
        Some(PlayableFortKind::Fort) => FORT_BONUS_PCT,
        Some(PlayableFortKind::Posterunek) => POSTERUNEK_BONUS_PCT,
        None => 0.0,
    }
}

/// Web `effectiveDefenderM` (`main.ts:33802-33877`) bez zaokrętowania (luka `zaokretowanie`).
fn effective_defender_power(
    roster: &[Fighter],
    hex: &BattleHex,
    attacker_rola: &str,
) -> Result<f64, PreBattleError> {
    let data = session_data()?;
    let (mut attack, mut defense) = (0.0, 0.0);
    for f in roster {
        let def = f.scaled(data.fortify_obrona_proc);
        if f.field_battle_power(&def).is_none() {
            continue;
        }
        let split = field_power(&def.power, coeffs());
        attack += split.attack;
        defense += split.defense;
    }
    let (attack, defense) = (round1(attack), round1(defense));
    let entries: Vec<TerrainEntry<'_>> = data
        .terrain_rows
        .iter()
        .map(|t| TerrainEntry {
            teren: &t.teren,
            bonus_obrona: t.bonus_obrona.as_deref(),
        })
        .collect();
    if hex.is_city {
        // Miasto: struktura i wzniesienie dodają się w punktach procentowych, tylko do Obrony.
        let gated = city_gated_terrain_multiplier(hex.has_mur, hex.terrain, &entries);
        let pct = hex.struct_bonus_pct + (gated - 1.0) * 100.0;
        return Ok(round1(attack + defense * (1.0 + pct / 100.0)));
    }
    // Pole: teren mnoży całość, struktura tylko Obronę.
    let terrain = terrain_defense_multiplier(hex.terrain, attacker_rola, &entries);
    let structure = 1.0 + hex.struct_bonus_pct / 100.0;
    Ok(round1(attack * terrain + defense * terrain * structure))
}

/// Web `isCityStateOwner` (`main.ts:8310`).
fn is_city_state_owner(state: &PlayableState, owner: PlayerId) -> bool {
    state.start_plan.as_ref().is_some_and(|plan| {
        plan.simplified_diplomacy_owners.contains(&owner)
            || plan.typ_city_copy_owners.contains(&owner)
    })
}

/// Web `difficultyCombatMultForOwner` (`main.ts:9523`): 1 dla fotela głównego i miast-państw, inaczej `1 + bonusWalka`
/// poziomu trudności gry (`qualifiesForMajorAiDifficultyBonus`, `gra/src/game/ai-difficulty-bonus.ts:18`).
fn difficulty_mult(state: &PlayableState, owner: i64) -> Result<f64, PreBattleError> {
    if owner == HUMAN_OWNER_ID || is_city_state_owner(state, PlayerId::new(owner_u64(owner)?)) {
        return Ok(1.0);
    }
    let params = parse_ai_params().map_err(data_error)?;
    let bonus = match state.params.difficulty.as_str() {
        "Łatwy" | "easy" => params.trudnosc_poziom1_bonus_walka.wartosc,
        #[allow(clippy::cast_precision_loss)]
        "Normalny" | "normal" => params.trudnosc_poziom2_bonus_walka.wartosc as f64,
        "Trudny" | "hard" => params.trudnosc_poziom3_bonus_walka.wartosc,
        other => return Err(data_error(format!("unknown difficulty {other}"))),
    };
    Ok(1.0 + if bonus.is_finite() { bonus } else { 0.0 })
}

/// Jednostki stanu jako `RuntimeUnit` składu (to samo mapowanie co `siege_battle_adapter_playable`, bez miasta).
fn roster_units(state: &PlayableState) -> Vec<RosterUnit> {
    ruch_jednostki_from_state(state)
        .iter()
        .zip(&state.units)
        .map(|(rj, unit)| {
            let economy = state.economy.units.get(&unit.id.get());
            let mut out = RosterUnit::new(
                &rj.id,
                rj.owner_id,
                rj.type_id.as_deref().unwrap_or(""),
                &rj.category,
                i64::from(rj.q),
                i64::from(rj.r),
            );
            out.hp = economy.and_then(|e| e.hp);
            out.battles_survived = economy.and_then(|e| e.battles_survived);
            out.parametry_bonus_proc = economy.and_then(|e| e.parametry_bonus_proc);
            out
        })
        .collect()
}

/// Definicje jednostek składu (`unitDefFor`: Milicja ma własną definicję).
fn fighters(
    state: &PlayableState,
    roster: Vec<RosterUnit>,
    militia_defs: &[(String, StatRow)],
) -> Result<Vec<Fighter>, PreBattleError> {
    let data = session_data()?;
    let index = unit_def_index(&data.unit_rows);
    roster
        .into_iter()
        .map(|unit| {
            let row = unit_def_for(
                &unit,
                &data.unit_rows,
                &index,
                militia_defs,
                UnitDefFallback::PinRecord,
            )
            .map_err(data_error)?;
            Ok(Fighter {
                base: army_def(&row),
                veteran_frac: veteran_combat_bonus_frac(unit.battles_survived),
                difficulty_mult: difficulty_mult(state, unit.owner_id)?,
                row,
                unit,
            })
        })
        .collect()
}

/// Web `collectBattleRoster` (`gra/src/units/battleRoster.ts:92`): jednostki właściciela kotwicy w promieniu 1 od niej,
/// kotwica pierwsza; cywil atakującego tylko jako kotwica, cywil obrońcy tylko na heksie starcia. Bez filtra mgły, jak
/// w webie: skład obejmuje też sąsiadów, których gracz nie widzi (`main.ts:33415-33416`).
fn battle_roster(anchor: &RosterUnit, all: &[RosterUnit], attacker: bool) -> Vec<RosterUnit> {
    let hex = (anchor.q, anchor.r);
    if attacker {
        return collect_atk_roster_near_city(hex, anchor, all, None);
    }
    let (mut lead, rest): (Vec<_>, Vec<_>) = collect_def_roster_near_city(hex, all)
        .into_iter()
        .filter(|u| u.owner_id == anchor.owner_id)
        .partition(|u| u.id == anchor.id);
    lead.extend(rest);
    lead
}

/// Web `combatAnchorFor` (`gra/src/game/stack-leader.ts:53`): cywil w stosie z wojskiem oddaje dowodzenie najsilniejszej
/// jednostce bojowej (`meleeAttack` definicji, remis: mniejsze id jako napis).
fn combat_anchor(
    state: &PlayableState,
    unit: &RosterUnit,
    all: &[RosterUnit],
) -> Result<RosterUnit, PreBattleError> {
    if !is_civilian_unit(&unit.category, &unit.type_id) {
        return Ok(unit.clone());
    }
    let mates: Vec<RosterUnit> = all
        .iter()
        .filter(|u| {
            u.owner_id == unit.owner_id
                && (u.q, u.r) == (unit.q, unit.r)
                && !is_civilian_unit(&u.category, &u.type_id)
        })
        .cloned()
        .collect();
    let leader = fighters(state, mates, &[])?.into_iter().reduce(|best, f| {
        let (a, b) = (f.base.power.melee_attack, best.base.power.melee_attack);
        if a > b || (a >= b && f.unit.id < best.unit.id) {
            f
        } else {
            best
        }
    });
    Ok(leader.map_or_else(|| unit.clone(), |f| f.unit))
}

/// Web `preBattleUnitFromRuntime` (`main.ts:33266`).
fn unit_dto(f: &Fighter) -> PreBattleUnitDto {
    let parametry = unit_parametry_bonus_frac(Some(&UnitBuildingProgress {
        pancerz_bonus_proc: None,
        parametry_bonus_proc: f.unit.parametry_bonus_proc,
    }));
    let max_hp = effective_max_hp(unit_health_of(&f.row), parametry, f.veteran_frac);
    // Gwiazdki 0..=3, premia 0..=20%: rzutowania są dokładne.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let (veteran_stars, veteran_bonus_pct) = (
        veteran_star_count(f.unit.battles_survived) as u8,
        js_round(f.veteran_frac * 100.0) as u8,
    );
    PreBattleUnitDto {
        unit_type: f.unit.type_id.clone(),
        category: f.unit.category.clone(),
        hp: f.unit.hp.map_or(max_hp, |hp| hp.clamp(0.0, max_hp)),
        max_hp,
        attack: f.base.power.melee_attack,
        field_power: army_field_power(&f.base, coeffs()),
        veteran_stars,
        veteran_bonus_pct,
        is_militia: f.unit.militia.is_some(),
    }
}

/// Web `civTypeForOwner` (`main.ts:4031`): rekord gracza, potem rejestr AI z planu startu.
fn civ_id_of(state: &PlayableState, owner: PlayerId) -> Option<String> {
    state
        .players
        .iter()
        .find(|p| p.id == owner)
        .map(|p| p.civilization.clone())
        .or_else(|| {
            let plan = state.start_plan.as_ref()?;
            let entry = plan.ai_owners.iter().find(|e| e.owner_id == owner)?;
            Some(entry.civ_id.clone())
        })
}

/// Web `civBonusyForOwnerId` (`main.ts:9842`), część bojowa (koszt produkcji nie jest bonusem walki).
fn civ_bonuses(
    state: &PlayableState,
    owner: PlayerId,
) -> Result<Vec<CivBonusEntry>, PreBattleError> {
    let matrix = civ_matrix()?;
    Ok(civ_id_of(state, owner)
        .map(|civ| civ_matrix_bonusy_for_civ_key(matrix, &civ))
        .unwrap_or_default())
}

/// Web `leaderNameForOwnerId` (`main.ts:33307`) z `leaderNameFromPool` (`gra/src/ui/leaderPortraits.ts:56`): indeks w
/// puli imion = pozycja właściciela wśród właścicieli tej samej cywilizacji (`allPowerOwnerIds`, `main.ts:19124`: fotel
/// główny, właściciele miast, AI z planu startu). Każda z 15 cywilizacji ma pulę, więc imię per epoka jest zbędne.
fn leader_name(state: &PlayableState, owner: PlayerId) -> Result<Option<String>, PreBattleError> {
    let Some(civ) = civ_id_of(state, owner) else {
        return Ok(None);
    };
    let mut owners: BTreeSet<PlayerId> = state.cities.iter().map(|c| c.owner_id).collect();
    owners.insert(PlayerId::new(owner_u64(HUMAN_OWNER_ID)?));
    if let Some(plan) = &state.start_plan {
        owners.extend(plan.ai_owners.iter().map(|e| e.owner_id));
    }
    let index = owners
        .iter()
        .filter(|id| civ_id_of(state, **id).as_deref() == Some(civ.as_str()))
        .position(|id| *id == owner)
        .unwrap_or(0);
    let key = civ.to_lowercase();
    let pool = civs()?
        .cywilizacje
        .iter()
        .find(|c| c.ikona_id.to_lowercase() == key)
        .map(|c| c.wodzowie_pula.as_slice())
        .filter(|pool| !pool.is_empty());
    Ok(pool.map(|pool| pool[index % pool.len()].clone()))
}

/// Web `ownerDiploLabel` (`main.ts:10500`): etykieta AI z `owner_labels`, dla człowieka nazwa cywilizacji.
fn civ_label(state: &PlayableState, owner: PlayerId) -> Result<Option<String>, PreBattleError> {
    if let Some(label) = state.owner_labels.iter().find(|l| l.owner_id == owner) {
        return Ok(Some(label.label.clone()));
    }
    let Some(civ) = civ_id_of(state, owner) else {
        return Ok(None);
    };
    Ok(civ_display_name(civs()?, &civ))
}

/// Web `portraitForceCultureIcon` (`main.ts:10442`): fotel główny (web id 0) nigdy.
fn force_culture_icon(state: &PlayableState, viewer: PlayerId, owner: PlayerId) -> bool {
    if owner_i64(owner) == HUMAN_OWNER_ID {
        return false;
    }
    let ids = |list: &[PlayerId]| {
        list.iter()
            .copied()
            .map(owner_i64)
            .collect::<HashSet<i64>>()
    };
    let plan = state.start_plan.as_ref();
    let simplified = plan.map(|p| ids(&p.simplified_diplomacy_owners));
    let copies = plan.map(|p| ids(&p.typ_city_copy_owners));
    let capitals = plan.map(|p| ids(&p.cluster_capital_owner_ids));
    should_force_culture_icon_for_owner(
        owner_i64(owner),
        Some(&ForceCultureIconOpts {
            base: OwnerCityStateOpts {
                simplified_owners: simplified.as_ref(),
                typ_copy_owners: copies.as_ref(),
                cities: None,
            },
            cluster_capital_owner_ids: capitals.as_ref(),
            player_civ_key: civ_id_of(state, viewer).as_deref(),
            owner_civ_key: civ_id_of(state, owner).as_deref(),
        }),
    )
}

/// Web `civCombatUnitShapeFromCategory` (`gra/src/game/civ-bonuses.ts:99`).
fn shape_from_category(unit_type: &str, category: &str) -> CivBonusUnitShape {
    let normalized = strip_diacritics(category);
    let has = |tokens: &[&str]| tokens.iter().any(|t| normalized.contains(t));
    let ranged = has(&["dystans", "lucz", "łucz", "kusz", "procar"]);
    let cavalry = has(&["kawal", "kon", "flank"]);
    let naval = has(&["morsk", "naval"]) || normalized == "galera";
    let siege = has(&["oblez", "siege"]);
    CivBonusUnitShape {
        typ_nazwa: if cavalry {
            format!("Konnica {unit_type}")
        } else {
            unit_type.to_owned()
        },
        rola: if ranged {
            "Dystans"
        } else if naval {
            "Morska"
        } else if siege {
            "Oblężnicza"
        } else if cavalry {
            "Flanka"
        } else {
            category
        }
        .to_owned(),
        missile_attack: Some(if ranged { 1.0 } else { 0.0 }),
        counter_typ: None,
    }
}

/// Web `effectiveCombatBonusChipTexts` (`civ-bonuses.ts:213`), id zamiast tekstu `Matrix:<id>`.
fn bonus_param_ids(
    bonuses: &[CivBonusEntry],
    roster: &[Fighter],
    side: CombatSide,
    terrain: &str,
) -> Vec<String> {
    let ctx = CivCombatContext {
        terrain: terrain.to_owned(),
        ..CivCombatContext::new(side)
    };
    let mut out: Vec<String> = Vec::new();
    for f in roster {
        let shape = shape_from_category(&f.unit.type_id, &f.unit.category);
        for bonus in bonuses {
            let Some(id) = &bonus.matrix_param_id else {
                continue;
            };
            if bonus_applies(bonus, &shape, &ctx)
                && is_combat_modifier_bonus(bonus)
                && !out.contains(id)
            {
                out.push(id.clone());
            }
        }
    }
    out
}

/// Web `preBattleSideFromRoster` (`main.ts:33318`); właściciel = pierwsza jednostka.
fn side_dto(
    state: &PlayableState,
    viewer: PlayerId,
    roster: &[Fighter],
    side: CombatSide,
    terrain: &str,
) -> Result<PreBattleSideDto, PreBattleError> {
    let lead = roster
        .first()
        .ok_or_else(|| data_error("empty battle roster"))?;
    let owner_id = owner_u64(lead.unit.owner_id)?;
    let owner = PlayerId::new(owner_id);
    let civ_id = civ_id_of(state, owner)
        .ok_or_else(|| data_error(format!("owner {owner_id} has no civilization")))?;
    let (era, _) = empire_epoch_for_owner(
        lead.unit.owner_id,
        &owner_era_facts(state),
        game_start_era(&state.params.epoch_id),
    )
    .map_err(data_error)?;
    Ok(PreBattleSideDto {
        owner_id,
        civ_id,
        civ_label: civ_label(state, owner)?,
        leader_name: leader_name(state, owner)?,
        era,
        is_city_state: force_culture_icon(state, viewer, owner),
        bonus_param_ids: bonus_param_ids(&civ_bonuses(state, owner)?, roster, side, terrain),
        units: roster.iter().map(unit_dto).collect(),
    })
}

/// Web `cityDefenseBreakdownFor` (`main.ts:33351`) z `cityDefenseBreakdownLines` (`defenseBreakdown.ts:296`): garnizon,
/// najlepszy weteran, bonusy obrony cywilizacji, premia trudności. `per_owner` (szturm): osobno dla każdego właściciela.
fn defense_modifiers(
    state: &PlayableState,
    roster: &[Fighter],
    terrain: &str,
    per_owner: bool,
) -> Result<Vec<PreBattleModifierDto>, PreBattleError> {
    let Some(lead) = roster.first().map(|f| f.unit.owner_id) else {
        return Ok(Vec::new());
    };
    let mut owners = vec![lead];
    if per_owner {
        for f in roster {
            if !owners.contains(&f.unit.owner_id) {
                owners.push(f.unit.owner_id);
            }
        }
    }
    let ctx = CivCombatContext {
        terrain: terrain.to_owned(),
        ..CivCombatContext::new(CombatSide::Defender)
    };
    let mut out = Vec::new();
    for owner in owners {
        let units: Vec<&Fighter> = roster
            .iter()
            .filter(|f| !per_owner || f.unit.owner_id == owner)
            .collect();
        let owner_id = owner_u64(owner)?;
        let player = PlayerId::new(owner_id);
        let owner_label = if owner == lead {
            None
        } else {
            civ_label(state, player)?
        };
        let total = count(units.len());
        let mut push = |modifier| {
            out.push(PreBattleModifierDto {
                owner_id,
                owner_label: owner_label.clone(),
                modifier,
            });
        };

        let fortified = units.iter().filter(|f| f.unit.fortified_in_field).count();
        if fortified > 0 {
            push(PreBattleModifierKind::GarrisonFortify {
                pct: percent(session_data()?.fortify_obrona_proc),
                affected: count(fortified),
                total,
            });
        }
        let best = units.iter().map(|f| f.veteran_frac).fold(0.0, f64::max);
        if best > 0.0 {
            #[allow(clippy::float_cmp)] // web `u.veteranFrac === maxFrac`
            let affected = units.iter().filter(|f| f.veteran_frac == best).count();
            push(PreBattleModifierKind::Veteran {
                pct: percent(best * 100.0),
                affected: count(affected),
                total,
            });
        }
        for bonus in &civ_bonuses(state, player)? {
            // `isDefenseOnlyCivBonus` (`defenseBreakdown.ts:80`); `realizuje` i liczbę sprawdza `bonus_applies`.
            if bonus.typ != "bonus_obrona" {
                continue;
            }
            let Some(param_id) = &bonus.matrix_param_id else {
                continue;
            };
            let affected = units
                .iter()
                .filter(|f| bonus_applies(bonus, &f.cel_shape(), &ctx))
                .count();
            if affected > 0 {
                push(PreBattleModifierKind::CivBonus {
                    param_id: param_id.clone(),
                    affected: count(affected),
                    total,
                });
            }
        }
        let mult = difficulty_mult(state, owner)?;
        if mult > 1.0 {
            push(PreBattleModifierKind::Difficulty {
                pct: percent((mult - 1.0) * 100.0),
            });
        }
    }
    Ok(out)
}

fn count(n: usize) -> u32 {
    u32::try_from(n).unwrap_or(u32::MAX)
}

/// `Math.round(pct)` dla nieujemnych procentów.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn percent(pct: f64) -> u32 {
    js_round(pct) as u32
}

/// Web `fieldBattlePlaceInfo` (`main.ts:10812`): miasto na heksie, pierwsze miasto obok albo otwarte pole.
fn field_place(state: &PlayableState, viewer: PlayerId, hex: &BattleHex) -> PreBattlePlaceDto {
    let distance = |c: &&crate::domain::playable::PlayableCity| {
        hex_distance(
            i32::from(c.position.x()),
            i32::from(c.position.y()),
            hex.q,
            hex.r,
        )
    };
    let (kind, city_name) = if let Some(c) = state.cities.iter().find(|c| distance(c) == 0) {
        let kind = if c.owner_id == viewer {
            PreBattlePlaceKind::CityDefense
        } else {
            PreBattlePlaceKind::CityAttack
        };
        (kind, Some(c.name.clone()))
    } else if let Some(c) = state.cities.iter().find(|c| distance(c) == 1) {
        (PreBattlePlaceKind::NearCity, Some(c.name.clone()))
    } else {
        (PreBattlePlaceKind::Field, None)
    };
    PreBattlePlaceDto {
        kind,
        q: hex.q,
        r: hex.r,
        city_name,
    }
}

/// Wspólne złożenie `PreBattleInfo` dla trzech dróg.
fn assemble(
    state: &PlayableState,
    viewer: PlayerId,
    route: PreBattleRoute,
    (attackers, defenders): (&[Fighter], &[Fighter]),
    hex: &BattleHex,
    place: PreBattlePlaceDto,
) -> Result<PreBattleDto, PreBattleError> {
    let storm = route == PreBattleRoute::Storm;
    let fortify = session_data()?.fortify_obrona_proc;
    // `preBattleSzanseAtkPct` (`main.ts:33287`); machiny liczą się tylko w szturmie (`main.ts:36852`).
    let machines = if storm {
        roster_siege_power(attackers)
    } else {
        0.0
    };
    let m_atk = roster_field_power(attackers, fortify) + machines;
    let rola = attackers
        .first()
        .and_then(|f| f.base.rola_linia.clone())
        .unwrap_or_default();
    let m_def = effective_defender_power(defenders, hex, &rola)?;
    Ok(PreBattleDto {
        route,
        viewer_owner_id: viewer.get(),
        turn: state.turn,
        terrain: hex.terrain.to_owned(),
        place,
        attacker_win_pct: auto_battle_win_pct(m_atk, m_def),
        can_retreat: route != PreBattleRoute::Incoming,
        attacker: side_dto(state, viewer, attackers, CombatSide::Attacker, hex.terrain)?,
        defender: side_dto(state, viewer, defenders, CombatSide::Defender, hex.terrain)?,
        defense_modifiers: defense_modifiers(state, defenders, hex.terrain, storm)?,
        gaps: KNOWN_PRE_BATTLE_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    })
}

/// Podgląd bitwy polowej dla pary kotwic, wspólny dla ataku gracza i ataku przychodzącego.
fn unit_battle(
    state: &PlayableState,
    viewer: PlayerId,
    route: PreBattleRoute,
    all: &[RosterUnit],
    attacker: &RosterUnit,
    target: &RosterUnit,
) -> Result<PreBattleDto, PreBattleError> {
    let position = state
        .units
        .iter()
        .find(|u| u.id.to_string() == target.id)
        .map(|u| u.position)
        .ok_or_else(|| data_error(format!("unit {} is not on the map", target.id)))?;
    let hex = battle_hex(state, position)?;
    let attackers = fighters(state, battle_roster(attacker, all, true), &[])?;
    let defenders = fighters(state, battle_roster(target, all, false), &[])?;
    let place = field_place(state, viewer, &hex);
    assemble(state, viewer, route, (&attackers, &defenders), &hex, place)
}

fn at_war(state: &PlayableState, a: i64, b: i64) -> Result<bool, PreBattleError> {
    let (a, b) = (PlayerId::new(owner_u64(a)?), PlayerId::new(owner_u64(b)?));
    Ok(state
        .war
        .diplomacy
        .relation(a, b)
        .is_some_and(|r| r.status == RelationStatus::War))
}

fn adjacent(a: &RosterUnit, b: &RosterUnit) -> bool {
    let axis = |v: i64| i32::try_from(v).unwrap_or(i32::MAX);
    hex_distance(axis(a.q), axis(a.r), axis(b.q), axis(b.r)) <= 1
}

/// Podgląd ataku jednostki fotela `viewer` na jednostkę `target_id` (`openPlayerMapUnitAttack`, `main.ts:33396`).
/// `target_visible` mówi, czy fotel widzi cel (mgła jest w sesji, nie w stanie); niewidoczny cel daje tę samą odmowę co
/// nieistniejący.
///
/// # Errors
/// [`PreBattleError`]: bramki rozkazu ataku webu albo błąd danych.
pub fn field_pre_battle(
    state: &PlayableState,
    viewer: PlayerId,
    unit_id: u64,
    target_id: u64,
    target_visible: bool,
) -> Result<PreBattleDto, PreBattleError> {
    let all = roster_units(state);
    let me = owner_i64(viewer);
    let find = |id: u64| all.iter().find(|u| u.id == id.to_string());
    let selected = find(unit_id)
        .filter(|u| u.owner_id == me)
        .ok_or(PreBattleError::AttackerNotAvailable(unit_id))?;
    let target = find(target_id)
        .filter(|u| target_visible && u.owner_id != me)
        .ok_or(PreBattleError::TargetNotAvailable(target_id))?;
    if !adjacent(selected, target) {
        return Err(PreBattleError::NotAdjacent { unit_id, target_id });
    }
    // Atak po dojściu marszem (`tryLaunchMarchAttack`, `main.ts:31132`) omija bramki kliknięcia: miasto i ruch stosu.
    let marched = state
        .march_attack_targets
        .iter()
        .any(|(unit, goal)| unit.get() == unit_id && goal.get() == target_id);
    if !marched {
        // Klik w heks miasta kończy się w gałęzi miasta (`main.ts:32509-32667`).
        let hex = (target.q, target.r);
        let city = state.cities.iter().find(|c| {
            let (q, r) = (i64::from(c.position.x()), i64::from(c.position.y()));
            (q, r) == hex
        });
        if let Some(city) = city {
            return Err(PreBattleError::TargetInCity {
                target_id,
                city_id: city.id.get(),
            });
        }
        if !stack_can_move(state, unit_id) {
            return Err(PreBattleError::NoMovement(unit_id));
        }
    }
    if !at_war(state, me, target.owner_id)? {
        return Err(PreBattleError::NotAtWar { target_id });
    }
    let anchor = combat_anchor(state, selected, &all)?;
    unit_battle(state, viewer, PreBattleRoute::Field, &all, &anchor, target)
}

/// Web `stackCanMove` (`main.ts:14701`).
fn stack_can_move(state: &PlayableState, unit_id: u64) -> bool {
    let units = ruch_jednostki_from_state(state);
    units
        .iter()
        .find(|u| u.id == unit_id.to_string())
        .is_some_and(|u| {
            unit_with_planning_stack_ruch(u, &player_stack_at(&units, u)).ruch_left > 0.0
        })
}

/// Podgląd ataku wroga na jednostkę fotela `viewer` (`launchIncomingMapFieldBattle`, `main.ts:34046`; składy
/// `main.ts:42631-42632`). Wołający musi mieć REALNY atak: funkcja ujawnia cały skład atakującego, tak jak web w chwili
/// ataku. Most jej nie wystawia, bo tura AI nie zapamiętuje odłożonego ataku (luka `atakPrzychodzacy`).
///
/// # Errors
/// [`PreBattleError`]: atakujący własny albo nieznany, cel nie należy do fotela, brak sąsiedztwa, brak wojny, dane.
pub fn incoming_pre_battle(
    state: &PlayableState,
    viewer: PlayerId,
    unit_id: u64,
    target_id: u64,
) -> Result<PreBattleDto, PreBattleError> {
    let all = roster_units(state);
    let me = owner_i64(viewer);
    let find = |id: u64| all.iter().find(|u| u.id == id.to_string());
    let attacker = find(unit_id)
        .filter(|u| u.owner_id != me)
        .ok_or(PreBattleError::AttackerNotAvailable(unit_id))?;
    let target = find(target_id)
        .filter(|u| u.owner_id == me)
        .ok_or(PreBattleError::TargetNotAvailable(target_id))?;
    if !adjacent(attacker, target) {
        return Err(PreBattleError::NotAdjacent { unit_id, target_id });
    }
    if !at_war(state, attacker.owner_id, me)? {
        return Err(PreBattleError::NotAtWar { target_id });
    }
    unit_battle(
        state,
        viewer,
        PreBattleRoute::Incoming,
        &all,
        attacker,
        target,
    )
}

/// Podgląd szturmu miasta (`launchSiegeStormFromMap`, `main.ts:36799`). Bramki to [`prepare_storm`], ta sama funkcja co
/// rozkaz `StartSiegeStorm`; machiny są tylko podejrzane (`peekReadyMachines`), nie zużyte. `city_visible`: fotel widzi
/// miasto (web `isCityVisible`, `main.ts:32646`); niewidoczne miasto daje tę samą odmowę co nieistniejące.
///
/// # Errors
/// [`PreBattleError::Storm`] z odmową rozkazu szturmu albo błąd danych.
pub fn storm_pre_battle(
    state: &PlayableState,
    viewer: PlayerId,
    city_id: u64,
    unit_id: u64,
    city_visible: bool,
) -> Result<PreBattleDto, PreBattleError> {
    let city = state
        .cities
        .iter()
        .find(|c| c.id.get() == city_id)
        .filter(|_| city_visible)
        .ok_or(SiegeBattleError::CityNotFound(city_id))?;
    prepare_storm(state, city_id, unit_id, 0)?;
    let (city_era, _) = empire_epoch_for_owner(
        owner_i64(city.owner_id),
        &owner_era_facts(state),
        game_start_era(&state.params.epoch_id),
    )
    .map_err(data_error)?;
    let data = session_data()?;
    let inputs =
        siege_inputs_with_deals(state, city_id, Some(city_era)).map_err(SiegeBattleError::from)?;
    let rosters = collect_siege_rosters(&SiegeRosterInput {
        city: &inputs.city,
        anchor_id: &unit_id.to_string(),
        units: &inputs.units,
        relations: &inputs.relations,
        def_opts: inputs.def_opts.clone(),
        ready_machines: &inputs.ready_machines,
        turn: inputs.turn,
        unit_rows: &data.unit_rows,
        militia: &data.militia,
    })
    .map_err(SiegeBattleError::from)?;
    let attackers = fighters(state, rosters.atk, &rosters.militia_defs)?;
    let defenders = fighters(state, rosters.def, &rosters.militia_defs)?;
    let hex = battle_hex(state, city.position)?;
    let place = PreBattlePlaceDto {
        kind: PreBattlePlaceKind::Storm,
        q: hex.q,
        r: hex.r,
        city_name: Some(city.name.clone()),
    };
    assemble(
        state,
        viewer,
        PreBattleRoute::Storm,
        (&attackers, &defenders),
        &hex,
        place,
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::playable::{PlayableGame, StartGameParams};

    /// Reguły gałęzi, których stan nie potrafi dziś uruchomić (luka `ufortyfikowanie`), na wstrzykniętej fladze i
    /// wartości z KODU WEBA (`gapScenarios` w `tests/pre_battle_vectors.json`). Bez flagi ta sama bitwa daje inne szanse:
    /// tyle wynosi błąd luki.
    #[test]
    fn fortified_defender_follows_the_web_when_the_flag_is_known() {
        let vectors: serde_json::Value =
            serde_json::from_str(include_str!("../../tests/pre_battle_vectors.json"))
                .expect("vectors");
        let web = &vectors["gapScenarios"][0]["expected"];
        let mut state = PlayableGame::new(StartGameParams::default())
            .expect("start")
            .state()
            .clone();
        state.params.difficulty = "Normalny".to_owned();
        let hex = BattleHex {
            q: 4,
            r: 3,
            terrain: "rownina",
            is_city: false,
            has_mur: false,
            struct_bonus_pct: 0.0,
        };
        let pct = |fortified: bool| {
            let unit = |id: &str, owner| RosterUnit::new(id, owner, "Wojownik", "miecznik", 4, 3);
            let mut lead = unit("21", 2);
            lead.fortified_in_field = fortified;
            let attackers =
                fighters(&state, vec![unit("11", 1), unit("12", 1)], &[]).expect("attackers");
            let defenders = fighters(&state, vec![lead, unit("22", 2)], &[]).expect("defenders");
            let m_def = effective_defender_power(&defenders, &hex, "Wręcz").expect("power");
            let lines = defense_modifiers(&state, &defenders, hex.terrain, false).expect("lines");
            (
                auto_battle_win_pct(roster_field_power(&attackers, 50.0), m_def),
                lines[0].modifier.clone(),
            )
        };
        let (with_flag, first) = pct(true);
        assert_eq!(serde_json::json!(with_flag), web["szanseAtkPct"]);
        assert_eq!(
            first,
            PreBattleModifierKind::GarrisonFortify {
                pct: 50,
                affected: 1,
                total: 2
            }
        );
        assert!(web["warunki"][0]["tekst"]
            .as_str()
            .expect("tekst")
            .starts_with("Garnizon (Ufortyfikuj) +50% Obrony — 1 z 2"));
        let (without_flag, _) = pct(false);
        assert!(without_flag > with_flag, "the gap overstates the attacker");
    }

    /// Każda cywilizacja ma pulę imion, więc zapasowe imię per epoka (`leaderName`) nie jest potrzebne.
    #[test]
    fn every_civilization_has_a_leader_pool() {
        for civ in &civs().expect("civs").cywilizacje {
            assert!(!civ.wodzowie_pula.is_empty(), "{}", civ.ikona_id);
        }
    }
}
