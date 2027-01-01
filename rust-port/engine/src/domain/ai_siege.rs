//! R-CLAUDE-TURA-AI-D-B3-20261222: AI siege stance for an army next to a walled enemy city.
//!
//! Web source (pin `07d2fbd72`): `gra/src/game/siegeAi.ts` (`decideAISiegeStance`, strength estimation) with the
//! defence math it reuses from `gra/src/game/siege.ts` (`cityDefenseBonus`, `applyCityBonus`, `makeMilitia`,
//! `effectiveGarrison`). Vectors generated from the web code: `tests/p6_tura_ai_db3_vectors/vectors.json`.
//!
//! Wall constants: `wall_base_obrona` and `wall_per_level_obrona` are 0 at the pin (the wall bonus moved to the
//! battle scene), and the runtime city never sets `fortified`, so only the terrain multiplier and the militia
//! shape the defender strength. Thresholds come from `combat-params.json` `siege_ai`.

use crate::data::units_combat::parse_combat_params;
use crate::domain::siege_battle_adapter::MilitiaParams;

/// Web `DEFAULT_UNIT_HP_BASE` (`siegeAi.ts`).
const UNIT_HP_BASE: f64 = 30.0;
/// Web `HILL_DEFENSE_MULT` / `MOUNTAIN_DEFENSE_MULT` (`combat-params.json` `oblężenie`).
const HILL_DEFENSE_MULT: f64 = 1.5;
const MOUNTAIN_DEFENSE_MULT: f64 = 1.75;

/// Combat fields of one unit (web `SiegeUnit`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SiegeStrengthUnit {
    pub attack: f64,
    pub defence: f64,
    pub charge: f64,
    pub armour: f64,
    /// Web `weaponDamage`; `None` falls back to `attack`.
    pub weapon_damage: Option<f64>,
    pub health: f64,
}

/// Defender side of the decision (web `SiegeCity` fields read by the strength estimate).
#[derive(Debug, Clone, PartialEq)]
pub struct SiegeDefenceCity {
    /// Web `terenBazowy` of the city hex.
    pub terrain: String,
    pub garrison: Vec<SiegeStrengthUnit>,
    pub population: f64,
    /// A completed Garrison building raises the militia.
    pub has_garrison_building: bool,
}

/// Web `AISiegeStance`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AiSiegeStance {
    Assault,
    SiegeBuild,
    SiegeStarve,
    Retreat,
}

impl AiSiegeStance {
    /// Web literal of the stance.
    #[must_use]
    pub fn web_key(self) -> &'static str {
        match self {
            Self::Assault => "assault",
            Self::SiegeBuild => "siege_build",
            Self::SiegeStarve => "siege_starve",
            Self::Retreat => "retreat",
        }
    }
}

/// Web `AISiegeTier`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AiSiegeTier {
    T1,
    T2,
    T3,
    Unsafe,
}

/// Web `AISiegeDecision` without the log text.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AiSiegeDecision {
    pub stance: AiSiegeStance,
    pub tier: AiSiegeTier,
    pub ratio: f64,
    pub army_strength: f64,
    pub defender_strength: f64,
    pub machines_per_turn: u64,
}

/// Web `estimateUnitCombatStrength`.
#[must_use]
pub fn unit_strength(unit: &SiegeStrengthUnit) -> f64 {
    if unit.health <= 0.0 {
        return 0.0;
    }
    let hp_scale = (unit.health / UNIT_HP_BASE).max(0.1);
    let weapon = unit.weapon_damage.unwrap_or(unit.attack);
    (unit.attack + unit.defence + unit.armour * 0.5 + weapon * 0.5 + unit.charge * 0.25) * hp_scale
}

/// Web `estimateArmyStrength`.
#[must_use]
pub fn army_strength(units: &[SiegeStrengthUnit]) -> f64 {
    units
        .iter()
        .filter(|u| u.health > 0.0)
        .map(unit_strength)
        .fold(0.0, |sum, v| sum + v)
}

/// Web `makeMilitia` (one pooled unit, halved Stone Age warrior); `None` without population.
#[must_use]
pub fn militia_unit(population: f64) -> Option<SiegeStrengthUnit> {
    // Web `MILITIA_POP_FRACTION` / `MILITIA_STRENGTH_FRACTION` = `combat-params.json` (jak `siege.ts:144-151`).
    let params = MilitiaParams::pin();
    let count = (population.max(0.0) * params.pop_fraction).floor();
    if count <= 0.0 {
        return None;
    }
    // Web `roundHalfUp` over the `STONE_WARRIOR` fields.
    let half = |v: f64| (v * params.strength_fraction + 0.5).floor();
    let health_each = half(17.0).max(1.0);
    Some(SiegeStrengthUnit {
        attack: half(4.0).max(1.0),
        defence: half(4.0).max(1.0),
        charge: half(2.0).max(0.0),
        armour: half(2.0).max(0.0),
        weapon_damage: Some(half(4.0).max(1.0)),
        health: (count * health_each).max(1.0),
    })
}

/// Web `terrainDefenseMult`: diacritic-insensitive hills / mountains.
#[must_use]
pub fn terrain_defence_multiplier(terrain: &str) -> f64 {
    let folded: String = terrain
        .chars()
        .map(|c| match c {
            'ó' | 'Ó' => 'o',
            'ą' | 'Ą' => 'a',
            'ę' | 'Ę' => 'e',
            'ś' | 'Ś' => 's',
            'ż' | 'Ż' | 'ź' | 'Ź' => 'z',
            'ć' | 'Ć' => 'c',
            'ń' | 'Ń' => 'n',
            other => other.to_ascii_lowercase(),
        })
        .collect();
    if folded.contains("gory") {
        MOUNTAIN_DEFENSE_MULT
    } else if folded.contains("wzg") {
        HILL_DEFENSE_MULT
    } else {
        1.0
    }
}

/// Web `estimateDefenderStrength`: effective garrison (militia appended) with the city bonus folded in.
#[must_use]
pub fn defender_strength(city: &SiegeDefenceCity) -> f64 {
    let multiplier = terrain_defence_multiplier(&city.terrain);
    let militia = city
        .has_garrison_building
        .then(|| militia_unit(city.population))
        .flatten();
    city.garrison
        .iter()
        .filter(|u| u.health > 0.0)
        .copied()
        .chain(militia)
        .map(|unit| {
            unit_strength(&SiegeStrengthUnit {
                defence: unit.defence * multiplier,
                ..unit
            })
        })
        .fold(0.0, |sum, v| sum + v)
}

/// Web `decideAISiegeStance`; `siege_turn` / `machines_ready` are the persisted `SiegeAiState`.
#[must_use]
pub fn decide_ai_siege_stance(
    army: &[SiegeStrengthUnit],
    city: &SiegeDefenceCity,
    siege_turn: u32,
    machines_ready: u32,
) -> AiSiegeDecision {
    let cfg = parse_combat_params()
        .expect("embedded combat-params.json must parse")
        .siege_ai;
    let army_str = army_strength(army);
    let defence_str = defender_strength(city);
    let ratio = army_str / defence_str.max(0.001);
    let alive = army.iter().filter(|u| u.health > 0.0).count() as u64;
    let per_extra = u64::try_from(cfg.units_per_extra_machine.max(1)).unwrap_or(1);
    let tier = if ratio >= cfg.t1_assault_ratio {
        AiSiegeTier::T1
    } else if ratio >= cfg.t2_build_min_ratio {
        AiSiegeTier::T2
    } else if ratio >= cfg.t3_starve_min_ratio {
        AiSiegeTier::T3
    } else {
        AiSiegeTier::Unsafe
    };
    let stance = match tier {
        AiSiegeTier::Unsafe => AiSiegeStance::Retreat,
        AiSiegeTier::T1 => AiSiegeStance::Assault,
        AiSiegeTier::T3 => AiSiegeStance::SiegeStarve,
        AiSiegeTier::T2
            if machines_ready >= 1 || i64::from(siege_turn) >= cfg.t2_max_wait_turns =>
        {
            AiSiegeStance::Assault
        }
        AiSiegeTier::T2 => AiSiegeStance::SiegeBuild,
    };
    AiSiegeDecision {
        stance,
        tier,
        ratio,
        army_strength: army_str,
        defender_strength: defence_str,
        machines_per_turn: 1 + alive / per_extra,
    }
}
