//! R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231: list of the player's armies (web `buildPlayerArmyListEntries`,
//! `gra/src/main.ts:8218` @ pin `07d2fbd72`; entry fields `ArmyListEntry`, `gra/src/ui/armyListHud.ts:24`).
//!
//! The DTO carries NUMBERS and IDENTIFIERS only (representative unit id, unit type ids, unit count, hex, movement).
//! Display texts (stack name, `Army - N units`, status badges, `Movement used up this turn`) are formatted by the front.
//! A field the engine state does not carry is OMITTED from the JSON (never zero, never an empty string) and its gap
//! is listed in `gaps`. The port has no HP, garrison flag, fortify flag, sentry flag, auto-explore flag or general
//! flag on `PlayableUnit`, so those fields are not in the DTO; each has its own name in [`KNOWN_ARMY_LIST_GAPS`].

use serde::{Deserialize, Serialize};

/// Gap: total HP of the stack (web `hp` / `hpMax`, `main.ts:8240-8249`, sum of `effectiveRuntimeUnitMaxHp`).
/// The port has no HP on `PlayableUnit`, so the health bar and the `hp` / `hpMax` fields are omitted.
pub const GAP_ZDROWIE_STOSU: &str = "zdrowieStosu";
/// Gap: unit held in a city garrison (web `inGarnizon`, `main.ts:8252`). The port has no garrison flag on the unit
/// state (candidate D6-74), so the flag is omitted.
pub const GAP_GARNIZON: &str = "garnizonJednostki";
/// Gap: unit fortified in the field (web `ufortyfikowanyWPolu`, `main.ts:8253`). Not in the port state (D6-74).
pub const GAP_UFORTYFIKACJA_W_POLU: &str = "ufortyfikowanyWPolu";
/// Gap: unit on sentry duty (web `sentry`, `main.ts:8254`). Not in the port state (D6-28).
pub const GAP_CZUWANIE: &str = "czuwanieJednostki";
/// Gap: scout on auto-explore (web `autoExplore`, `main.ts:8255`). Not in the port state.
pub const GAP_AUTO_EKSPLORACJA: &str = "autoEksploracja";
/// Gap: general or commander in the stack (web `generalInGroup`, title from `armyLeaderTitle`, and the
/// commander-first ordering, `main.ts:8243-8246` and `8286-8292`). The port has no `isGeneral` flag on the unit.
pub const GAP_GENERAL_W_STOSIE: &str = "generalWStosie";
/// Gap: stack grouping by `stackRenderKey` (web `main.ts:8226-8232`: stack identity, position and garrison).
/// The port carries no `stackGroupId` and no garrison, so all units of the player on one hex form one entry.
pub const GAP_GRUPOWANIE_STOSU: &str = "grupowanieStosu";
/// Gap: web order is `localeCompare(..., 'pl')` on the display name (`main.ts:8292`). The port orders by type,
/// count and id bytewise; the front has to sort display names with `localeCompare` when it builds the list.
pub const GAP_SORTOWANIE_NAZW: &str = "sortowanieNazwPl";
/// Gap: unit types other than the warrior. The port's `PlayableUnitKind` has only `Warrior` (start type `Wojownik`),
/// so the list carries only that type.
pub const GAP_TYPY_JEDNOSTEK: &str = "typyJednostekPozaWojownikiem";

/// All known gaps of the army list in the order of the report table. [`validate_army_list`] requires exactly this
/// list in `gaps` (order and content), because the DTO always lists every gap of its shape.
pub const KNOWN_ARMY_LIST_GAPS: [&str; 9] = [
    GAP_ZDROWIE_STOSU,
    GAP_GARNIZON,
    GAP_UFORTYFIKACJA_W_POLU,
    GAP_CZUWANIE,
    GAP_AUTO_EKSPLORACJA,
    GAP_GENERAL_W_STOSIE,
    GAP_GRUPOWANIE_STOSU,
    GAP_SORTOWANIE_NAZW,
    GAP_TYPY_JEDNOSTEK,
];

/// One entry of the army list (web `ArmyListEntry`) for one stack of the player.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ArmyListEntryDto {
    /// Id of the stack representative: the first unit of the stack in engine order (web `lead.id`).
    pub id: u64,
    /// Unit types in the stack, each once, in order of first appearance (web `types`).
    pub unit_type_ids: Vec<String>,
    /// Number of units in the stack (web `unitCount` = `group.length`).
    pub unit_count: u64,
    /// Stack hex, column (web `lead.q`; port: `PositionDto::x`).
    pub hex_x: u64,
    /// Stack hex, row (web `lead.r`; port: `PositionDto::y`).
    pub hex_y: u64,
    /// Movement left of the stack: the smallest `movement` in the stack (web `planningStackRuchLeft`, `armyMerge.ts:717`).
    pub ruch_left: f64,
    /// Maximum movement of the stack: the largest `movement_max` in the stack (web `Math.max` over `ruch`, `main.ts:8268`).
    pub ruch_max: f64,
}

// Movement is `f64`, so `Eq` is implemented by hand. The producer (engine) and `validate_army_list` only let finite
// values through (`NaN` is rejected), and for finite values `==` is reflexive. The engine's `MovementPoints` does the same.
impl Eq for ArmyListEntryDto {}

/// Answer of `GetArmyList` (key `armyList`): the armies of the active seat and the names of the gaps.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ArmyListDto {
    /// Id of the active seat the list was built for (web `ME()`).
    pub viewer_owner_id: u64,
    /// Entries in engine order (type, count, id). The web display order (name sort) is done by the front.
    pub entries: Vec<ArmyListEntryDto>,
    /// Gaps of this answer: exactly [`KNOWN_ARMY_LIST_GAPS`], in this order.
    pub gaps: Vec<String>,
}

/// A field of the army list answer breaks a rule (error of [`validate_army_list`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ArmyListInvalid {
    /// JSON path of the field, e.g. `entries[1].ruchLeft` or `gaps[2]`.
    pub field: String,
    /// The rule the field breaks.
    pub reason: &'static str,
}

impl std::fmt::Display for ArmyListInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for ArmyListInvalid {}

/// Checks the army list answer: ids unique, stack non-empty (unit count at least the number of types, types non-empty),
/// movement finite and non-negative, `ruchLeft` not above `ruchMax`, and `gaps` exactly [`KNOWN_ARMY_LIST_GAPS`].
///
/// # Errors
///
/// Returns [`ArmyListInvalid`] with the first broken field.
pub fn validate_army_list(list: &ArmyListDto) -> Result<(), ArmyListInvalid> {
    for (index, entry) in list.entries.iter().enumerate() {
        let invalid = |field: &str, reason: &'static str| ArmyListInvalid {
            field: format!("entries[{index}].{field}"),
            reason,
        };
        if list.entries[..index]
            .iter()
            .any(|other| other.id == entry.id)
        {
            return Err(invalid("id", "unit listed twice"));
        }
        if entry.unit_count == 0 {
            return Err(invalid("unitCount", "empty stack"));
        }
        if entry.unit_type_ids.is_empty() || entry.unit_type_ids.iter().any(String::is_empty) {
            return Err(invalid("unitTypeIds", "empty unit type"));
        }
        if (entry.unit_type_ids.len() as u64) > entry.unit_count {
            return Err(invalid("unitTypeIds", "more types than units"));
        }
        if !entry.ruch_left.is_finite() || entry.ruch_left < 0.0 {
            return Err(invalid(
                "ruchLeft",
                "movement not a finite non-negative number",
            ));
        }
        if !entry.ruch_max.is_finite() || entry.ruch_max < 0.0 {
            return Err(invalid(
                "ruchMax",
                "movement not a finite non-negative number",
            ));
        }
        if entry.ruch_left > entry.ruch_max {
            return Err(invalid("ruchLeft", "movement left above maximum"));
        }
    }
    let expected: Vec<&str> = KNOWN_ARMY_LIST_GAPS.to_vec();
    let actual: Vec<&str> = list.gaps.iter().map(String::as_str).collect();
    if actual != expected {
        return Err(ArmyListInvalid {
            field: "gaps".to_owned(),
            reason: "gaps must be the known list in order",
        });
    }
    Ok(())
}
