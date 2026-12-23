//! R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: treść karty jednostki (web `unitCardCombatDisplay`,
//! `game/unit-card-stats.ts:97` @ pin `07d2fbd72`; odznaki: `softPathBadgeLevel`, `armorPathBadgeLevel`, `veteranStarCount`).
//!
//! Pola w JSON (camelCase) są zgodne z typami frontu `UnitCardCombatDisplayDto`, `UnitCardBadgesDto` i
//! `vitals` z `viewmodel/types.ts`. Wartości liczy silnik (`civ_engine::domain::unit_card`).

use crate::ids::UnitId;
use serde::{Deserialize, Serialize};

/// Nazwa luki: poziom ścieżki pancerza (`pancerzBonusProc`, web `unit-building-bonuses.ts:218`) nie jest
/// trwałym stanem jednostki w silniku. `pancerzEffective` i `badges.armorPath` są wtedy liczone bez tej premii
/// i są wpisane do [`UnitCardDto::gaps`]. Nie wolno ich czytać jak wartości autorytatywnych.
pub const GAP_PANCERZ_BONUS_PROC: &str = "pancerzBonusProc";

/// Wartości bazowe i efektywne karty (web `UnitCardCombatDisplay`, `game/unit-card-stats.ts:40`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UnitCardCombatDisplayDto {
    /// `atakBase` (`meleeAttack` z units.json).
    pub atak_base: f64,
    /// `atakEffective`: `roundCardStat(atak * (1 + parametry + weterana))`.
    pub atak_effective: f64,
    /// `obronaBase` (`meleeDefence`).
    pub obrona_base: f64,
    /// `obronaEffective`: jak atak.
    pub obrona_effective: f64,
    /// `hpMaxBase` (`health`, klucz małymi literami).
    pub hp_max_base: f64,
    /// `hpMaxEffective` (`effectiveMaxHp`): premie dodane PRZED jednym mnożeniem.
    pub hp_max_effective: f64,
    /// `pancerzBase` (`armor` ?? `Pancerz`).
    pub pancerz_base: f64,
    /// `pancerzEffective`: premia pancerza. Patrz [`GAP_PANCERZ_BONUS_PROC`].
    pub pancerz_effective: f64,
    /// `weaponDamageBase`.
    pub weapon_damage_base: f64,
    /// `weaponDamageEffective`: WYŁĄCZNIE premia weterana (`BUG-TOOLTIP-MOC-BUDYNKI-Q1=A`).
    pub weapon_damage_effective: f64,
    /// `piercingBase`.
    pub piercing_base: f64,
    /// `piercingEffective`: WYŁĄCZNIE premia weterana.
    pub piercing_effective: f64,
    /// `chargeBonusBase`.
    pub charge_bonus_base: f64,
    /// `chargeBonusEffective`: parametry + weteran.
    pub charge_bonus_effective: f64,
    /// `missileAttackBase`.
    pub missile_attack_base: f64,
    /// `missileAttackEffective`: parametry + weteran.
    pub missile_attack_effective: f64,
    /// `Typ` z units.json (pusty napis gdy brak).
    pub typ: String,
    /// `Jednostka` z units.json.
    pub jednostka: String,
    /// `rangedDamageMult` (`rangedDamageMultFor`, `game/unit-power.ts:26`).
    pub ranged_damage_mult: f64,
}

/// Poziomy odznak karty (web `UnitCardBadgesDto`, `viewmodel/types.ts`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UnitCardBadgesDto {
    /// `softPath`: poziom 0-3 ścieżki parametrów (`softPathBadgeLevel`).
    pub soft_path: u8,
    /// `armorPath`: poziom 0-3 ścieżki pancerza (`armorPathBadgeLevel`). Patrz [`GAP_PANCERZ_BONUS_PROC`].
    pub armor_path: u8,
    /// `veteranStars`: `veteranStarCount` (0-3).
    pub veteran_stars: u8,
}

/// Parametry żywotności karty (front `UnitCardDto.vitals`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UnitCardVitalsDto {
    /// `hp`: `u.hp`, a gdy brak pola, `hpMaxEffective` (jak stos: `u.hp ?? hpMax`, `main.ts:25717`).
    /// Zawsze w `[0, hpMaxEffective]` (jak `syncRuntimeUnitHpState`, `main.ts:33110`).
    pub hp: f64,
    /// `hpMax` = `hpMaxEffective`.
    pub hp_max: f64,
    /// `ruchLeft` (`RuntimeUnit.ruchLeft`).
    pub ruch_left: f64,
    /// `ruchMax` (`RuntimeUnit.ruch`).
    pub ruch_max: f64,
    /// `mov` = `movMax` stosu (`u.ruch`, `main.ts:25706`).
    pub mov: f64,
    /// `rng` = web `zasieg`: `normFieldVal(def['Zasięg'] ?? def['Zasieg'], 0)` (`main.ts:6940`).
    /// W units.json przy pinie nie ma żadnego z tych kluczy, więc wartość to zawsze 0 (patrz raport).
    pub rng: f64,
}

/// Treść karty jednostki (odpowiedź `GetUnitCard`, klucz `unitCard`). Pola statusu, nazwy i właściciela są poza tym zakresem.
///
/// UWAGA (nazwa kolizyjna, R-CLAUDE-R3D-D3-KARTA, dispatch r2 kryterium 3): to NIE jest ten sam kształt co front
/// `UnitCardDto` z `src-tauri/frontend-v2/src/viewmodel/types.ts` (kontrakt P5-0 §6.8). Wspólne są `combat`
/// (= `UnitCardCombatDisplayDto`), `badges` i `vitals`. Różnice:
/// * front wymaga pól, których silnik dziś NIE niesie: `label`, `category`, `owner`, `status` (`UnitCardStatusDto`),
///   `displayName`, `buildingBonusLabel`; `power` (Moc pola) idzie osobną komendą `GetFieldPower`, nie tą odpowiedzią;
/// * ten DTO ma pole, którego front nie zna: `gaps` (luki `GAP_*`, dziś `pancerzBonusProc`).
///
/// Front nie dekoduje tego DTO do `UnitCardDto`: dekoder mostu używa `UnitCardBridgeDto` (`controller/bridgeTypes.ts`),
/// który jest podzbiorem z dokładnie tymi kluczami. Dopełnienie `UnitCardDto` frontu to kandydaci D6, nie ten temat.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UnitCardDto {
    /// `RuntimeUnit.id`.
    pub unit_id: UnitId,
    /// `RuntimeUnit.typeId` (klucz units.json).
    pub unit_type: String,
    /// Wartości bojowe.
    pub combat: UnitCardCombatDisplayDto,
    /// Odznaki.
    pub badges: UnitCardBadgesDto,
    /// Żywotność i ruch.
    pub vitals: UnitCardVitalsDto,
    /// Wpisy `GAP_*`: wartości, których stan silnika nie niesie (kandydaci D6). Pusta = pełne dane.
    pub gaps: Vec<String>,
}

// Wszystkie liczby są skończone (sprawdza `validate::validate_unit_card`), więc równość jest całkowita.
impl Eq for UnitCardDto {}
impl Eq for UnitCardCombatDisplayDto {}
impl Eq for UnitCardVitalsDto {}
