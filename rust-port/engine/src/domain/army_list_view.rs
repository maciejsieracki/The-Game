//! R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231: army list of the active seat (web `buildPlayerArmyListEntries`,
//! `gra/src/main.ts:8218` @ pin `07d2fbd72`; entry `ArmyListEntry`, `gra/src/ui/armyListHud.ts:24`).
//!
//! Read rules, equivalent to the web ones:
//! * only the units of the seat `viewer` (web `units.filter(u => isMe(u.ownerId))`, `main.ts:8219`);
//! * a stack is the set of units on one hex (the port carries no `stackGroupId` and no garrison, see `GAP_GRUPOWANIE_STOSU`);
//! * the representative is the first unit of the stack in state order (web `group[0]`);
//! * `ruchLeft` = the smallest `movement` in the stack (web `planningStackRuchLeft`; the port has no fortify snapshot,
//!   so `planningUnitRuchLeft` = `ruchLeft`); `ruchMax` = the largest `movement_max` (web `Math.max` over `ruch`);
//! * entry order: by unit types, then count, then representative id (bytewise). The web sorts by display name with
//!   `localeCompare 'pl'` and puts commanders first; that is the gap `GAP_SORTOWANIE_NAZW`, and the front must do it.
//!
//! Fields the state does not carry (HP, garrison, fortify, sentry, auto-explore, general) are not in the DTO; each has
//! a name in `civ_view_model::KNOWN_ARMY_LIST_GAPS`. Pure function: it does not change the state.

use std::collections::BTreeMap;

use civ_view_model::{ArmyListDto, ArmyListEntryDto, KNOWN_ARMY_LIST_GAPS};

use crate::domain::playable::{base_type_id, PlayableState, PlayableUnit};
use crate::domain::PlayerId;

/// Answer of `GetArmyList` for the seat `viewer` at state `state`. Pure function: does not change the state.
#[must_use]
pub fn army_list_dto(state: &PlayableState, viewer: PlayerId) -> ArmyListDto {
    // Stack = units of the seat on one hex; the (x, y) key also gives a deterministic order of the groups.
    let mut stacks: BTreeMap<(u16, u16), Vec<&PlayableUnit>> = BTreeMap::new();
    for unit in state.units.iter().filter(|u| u.owner_id == viewer) {
        stacks
            .entry((unit.position.x(), unit.position.y()))
            .or_default()
            .push(unit);
    }

    let mut entries: Vec<ArmyListEntryDto> = stacks
        .values()
        .filter_map(|group| stack_entry(group))
        .collect();
    entries.sort_by(|a, b| {
        a.unit_type_ids
            .join(",")
            .cmp(&b.unit_type_ids.join(","))
            .then(a.unit_count.cmp(&b.unit_count))
            .then(a.id.cmp(&b.id))
    });

    ArmyListDto {
        viewer_owner_id: viewer.get(),
        entries,
        gaps: KNOWN_ARMY_LIST_GAPS
            .iter()
            .map(|gap| (*gap).to_owned())
            .collect(),
    }
}

/// Entry of one stack; `None` for an empty group (cannot happen when built from a `BTreeMap`, but no panic).
fn stack_entry(group: &[&PlayableUnit]) -> Option<ArmyListEntryDto> {
    let lead = group.first()?;
    let mut unit_type_ids: Vec<String> = Vec::new();
    for unit in group {
        let type_id = base_type_id(unit.kind);
        if !unit_type_ids.iter().any(|known| known == type_id) {
            unit_type_ids.push(type_id.to_owned());
        }
    }
    let ruch_left = group
        .iter()
        .map(|u| u.movement.get())
        .fold(f64::INFINITY, f64::min);
    let ruch_max = group
        .iter()
        .map(|u| u.movement_max.get())
        .fold(f64::NEG_INFINITY, f64::max);
    Some(ArmyListEntryDto {
        id: lead.id.get(),
        unit_type_ids,
        unit_count: group.len() as u64,
        hex_x: u64::from(lead.position.x()),
        hex_y: u64::from(lead.position.y()),
        ruch_left,
        ruch_max,
    })
}
