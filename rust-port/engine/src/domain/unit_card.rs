//! R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: treść karty jednostki (web `unitCardCombatDisplay`,
//! `game/unit-card-stats.ts:97` @ pin `07d2fbd72`; `unitCardCombatFor`, `main.ts:33134-33148`).
//!
//! Ten moduł NIE ma drugiej kopii wzoru premii: składa istniejące cegiełki silnika
//! (`unit_parametry_bonus_frac` / `unit_pancerz_bonus_frac` z `combat::unit_building_bonuses`,
//! `veteran_combat_bonus_frac` i `effective_max_hp` z `unit_health`, `ranged_damage_mult_for` z `unit_power`).
//!
//! Reguły web, które tu odtwarzamy:
//! * `softFrac = parametry + weteran`; `armorFrac = pancerz`; `hpMaxEffective` = `effectiveMaxHp(hp, parametry, weteran)`;
//! * `weaponDamage` i `piercing` skaluje WYŁĄCZNIE weteran (`BUG-TOOLTIP-MOC-BUDYNKI-Q1=A`);
//! * `applyMultiplier(base, frac) = base * (1 + frac)`, potem `roundCardStat` (zaokr. do 0,1; całkowite bez części).

use civ_view_model::{
    UnitCardBadgesDto, UnitCardCombatDisplayDto, UnitCardDto, UnitCardVitalsDto, UnitId,
    GAP_PANCERZ_BONUS_PROC,
};

use crate::data::units_combat::UnitRecord;
use crate::domain::civ_bonuses::apply_multiplier;
use crate::domain::combat::unit_building_bonuses::{
    armor_path_badge_level, soft_path_badge_level, unit_pancerz_bonus_frac,
    unit_parametry_bonus_frac, UnitBuildingProgress,
};
use crate::domain::unit_health::{
    effective_max_hp, round_card_stat, veteran_combat_bonus_frac, veteran_star_count,
};
use crate::domain::unit_power::ranged_damage_mult_for;

/// Web `rng` karty = `normFieldVal(def['Zasięg'] ?? def['Zasieg'], 0)` (`main.ts:6940`). Przy pinie `07d2fbd72`
/// units.json NIE ma kluczy `Zasięg` ani `Zasieg` (jest tylko `Zasięg ataku (hex)`), więc web czyta nieistniejący
/// klucz i zawsze pokazuje 0. Port zostaje przy 0 (parytet z webem). Zmiana na kolumnę `Zasięg ataku (hex)` zmienia
/// zachowanie względem weba i WYMAGA DECYZJI WŁAŚCICIELA (runda 2, D1); bez tej decyzji tej stałej nie wolno zmieniać.
pub const WEB_CARD_ZASIEG: f64 = 0.0;

/// Bazowe wartości karty z definicji units.json (web `UnitCardCombatBases`, `unit-card-stats.ts:17`).
#[derive(Debug, Clone, PartialEq)]
pub struct UnitCardBases {
    /// `meleeAttack`.
    pub atak: f64,
    /// `meleeDefence`.
    pub obrona: f64,
    /// `health` (małymi literami, web `unitHealth`).
    pub hp_max: f64,
    /// `armor` ?? `Pancerz`.
    pub pancerz: f64,
    /// `weaponDamage`.
    pub weapon_damage: f64,
    /// `piercing` (brak = 0).
    pub piercing: f64,
    /// `chargeBonus` (brak = 0).
    pub charge_bonus: f64,
    /// `missileAttack`.
    pub missile_attack: f64,
    /// `Typ`.
    pub typ: String,
    /// `Jednostka`.
    pub jednostka: String,
}

impl UnitCardBases {
    /// Web `unitCardCombatFor` (`main.ts:33134-33148`) dla rekordu units.json.
    #[must_use]
    pub fn from_record(record: &UnitRecord) -> Self {
        Self {
            atak: record.melee_attack as f64,
            obrona: record.melee_defence as f64,
            hp_max: record.health_lc as f64,
            pancerz: record.armor.unwrap_or(record.pancerz) as f64,
            weapon_damage: record.weapon_damage as f64,
            piercing: record.piercing.unwrap_or(0) as f64,
            charge_bonus: record.charge_bonus.unwrap_or(0) as f64,
            missile_attack: record.missile_attack as f64,
            typ: record.typ.clone(),
            jednostka: record.jednostka.clone(),
        }
    }
}

/// Web `applyMultiplier` (`civ-bonuses.ts:229`) i `roundCardStat` (`unit-card-stats.ts:71`). Statystyki karty
/// (atak, obrona, pancerz, obrażenia, przebicie, szarża, pocisk) liczy `civ_bonuses::apply_multiplier` i tylko
/// zaokrągla. UWAGA: HP maksymalne idzie przez `unit_health::effective_max_hp` (ta sama funkcja co HP w walce), który
/// ma WŁASNĄ kopię wzoru `base * (1 + frac)` (`unit_health.rs:159`), więc wzór istnieje w silniku dwa razy. Usunięcie
/// drugiej kopii wymaga zmiany `unit_health.rs` (poza allowlistą tematu, osobny temat). Test
/// `hp_max_uses_the_same_formula_as_the_card_multiplier` pilnuje, że obie kopie dają ten sam wynik.
fn scaled(base: f64, frac: f64) -> f64 {
    round_card_stat(apply_multiplier(base, frac))
}

/// Web `unitCardCombatDisplay` (`unit-card-stats.ts:97`): wartości bazowe i efektywne karty.
/// `progress` to postęp budynkowy jednostki (`None` = brak premii); `battles_survived` to `battlesSurvived`.
#[must_use]
pub fn unit_card_combat_display(
    bases: &UnitCardBases,
    progress: Option<&UnitBuildingProgress>,
    battles_survived: Option<f64>,
) -> UnitCardCombatDisplayDto {
    let veteran = veteran_combat_bonus_frac(battles_survived);
    let soft = unit_parametry_bonus_frac(progress) + veteran;
    let armor = unit_pancerz_bonus_frac(progress);
    UnitCardCombatDisplayDto {
        atak_base: bases.atak,
        atak_effective: scaled(bases.atak, soft),
        obrona_base: bases.obrona,
        obrona_effective: scaled(bases.obrona, soft),
        hp_max_base: bases.hp_max,
        hp_max_effective: effective_max_hp(
            bases.hp_max,
            unit_parametry_bonus_frac(progress),
            veteran,
        ),
        pancerz_base: bases.pancerz,
        pancerz_effective: scaled(bases.pancerz, armor),
        weapon_damage_base: bases.weapon_damage,
        // BUG-TOOLTIP-MOC-BUDYNKI-Q1=A: wyłącznie weteran, nie pełna premia budynkowa.
        weapon_damage_effective: scaled(bases.weapon_damage, veteran),
        piercing_base: bases.piercing,
        piercing_effective: scaled(bases.piercing, veteran),
        charge_bonus_base: bases.charge_bonus,
        charge_bonus_effective: scaled(bases.charge_bonus, soft),
        missile_attack_base: bases.missile_attack,
        missile_attack_effective: scaled(bases.missile_attack, soft),
        typ: bases.typ.clone(),
        jednostka: bases.jednostka.clone(),
        ranged_damage_mult: ranged_damage_mult_for(Some(&bases.typ), Some(&bases.jednostka)),
    }
}

/// Odznaki karty (web `softPathBadgeLevel`, `armorPathBadgeLevel`, `veteranStarCount`).
#[must_use]
pub fn unit_card_badges(
    progress: Option<&UnitBuildingProgress>,
    battles_survived: Option<f64>,
) -> UnitCardBadgesDto {
    UnitCardBadgesDto {
        soft_path: soft_path_badge_level(progress),
        armor_path: armor_path_badge_level(progress),
        veteran_stars: veteran_star_count(battles_survived) as u8,
    }
}

/// Stan runtime jednostki potrzebny do karty (`RuntimeUnit.hp`, `ruchLeft`, `ruch`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct UnitCardRuntime {
    /// `RuntimeUnit.hp`; `None` = brak pola (web `u.hp ?? hpMax`).
    pub hp: Option<f64>,
    /// `RuntimeUnit.ruchLeft`.
    pub ruch_left: f64,
    /// `RuntimeUnit.ruch`.
    pub ruch_max: f64,
}

/// Pełna karta jednostki z danych stanu. `hp` jest zaciśnięte do `[0, hpMaxEffective]` (jak
/// `syncRuntimeUnitHpState`, `main.ts:33110`). Gdy `progress.pancerz_bonus_proc` to `None`, wpis
/// [`GAP_PANCERZ_BONUS_PROC`] trafia do `gaps`.
#[must_use]
pub fn unit_card_dto(
    unit_id: UnitId,
    unit_type: &str,
    bases: &UnitCardBases,
    progress: Option<&UnitBuildingProgress>,
    battles_survived: Option<f64>,
    runtime: UnitCardRuntime,
) -> UnitCardDto {
    let combat = unit_card_combat_display(bases, progress, battles_survived);
    let hp_max = combat.hp_max_effective;
    let hp = match runtime.hp {
        Some(h) if h.is_finite() => h.min(hp_max).max(0.0),
        _ => hp_max,
    };
    let (ruch_left, ruch_max) = (runtime.ruch_left, runtime.ruch_max);
    let mut gaps = Vec::new();
    if progress.and_then(|p| p.pancerz_bonus_proc).is_none() {
        gaps.push(GAP_PANCERZ_BONUS_PROC.to_owned());
    }
    UnitCardDto {
        unit_id,
        unit_type: unit_type.to_owned(),
        badges: unit_card_badges(progress, battles_survived),
        vitals: UnitCardVitalsDto {
            hp,
            hp_max,
            ruch_left,
            ruch_max,
            mov: ruch_max,
            rng: WEB_CARD_ZASIEG,
        },
        combat,
        gaps,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// HP maksymalne karty (`effective_max_hp`, ta sama funkcja co HP w walce) i statystyki karty (`scaled`, czyli
    /// `civ_bonuses::apply_multiplier` + zaokrąglenie) muszą dać tę samą wartość dla tej samej sumy premii. Dwie kopie
    /// wzoru `base * (1 + frac)` w silniku nie mogą się rozjechać.
    #[test]
    fn hp_max_uses_the_same_formula_as_the_card_multiplier() {
        for base in [0.0, 1.0, 7.0, 22.0, 26.0, 33.3] {
            for (parametry, veteran) in [
                (0.0, 0.0),
                (0.15, 0.0),
                (0.0, 0.3),
                (0.15, 0.33),
                (0.3, 0.3),
                (0.16, 0.66),
            ] {
                assert_eq!(
                    effective_max_hp(base, parametry, veteran),
                    scaled(base, parametry + veteran),
                    "base {base}, parametry {parametry}, veteran {veteran}"
                );
            }
        }
    }
}
