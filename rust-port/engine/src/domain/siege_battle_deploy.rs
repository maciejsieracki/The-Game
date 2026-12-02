//! Domyślne rozstawienie na pierwszym deploy szturmu z dowódcą (#422).
//!
//! Pin `07d2fbd72`, `battleScene.ts:13929`, `:16243-16509`, `:16675-16735`,
//! `:17292-17307`, `:17864-17900`, `:19780-19822` i `:20345-20365`.

use std::collections::HashSet;

use super::battle_setup::PLAY_COL0;
use super::battle_setup_terrain::{js_round, BattleTerrainMap};
use super::battle_setup_units::{
    Occupancy, SetupUnit, Side, UnitPlacement, DEPLOY_MAX_COL, DEPLOY_MAX_ROW, DEPLOY_MIN_ROW,
    SIEGE_ATK_FRONT_COL,
};
use super::siege_tactics_classify::norm_name;
use super::siege_tactics_doctrine_state::BattleUnitClass;

/// `(kolumna, wiersz)` lub przesunięcie w tych osiach.
type Cell = (i64, i64);

/// Indeks runtime w `placement.atk` i offset `formationOffset` każdej jednostki grupy.
pub(super) type DeployGroup = Vec<(usize, Cell)>;

#[derive(Clone, Copy, PartialEq, Eq)]
enum DeployRole {
    Mounted,
    Siege,
    Melee,
    Javelin,
    Archer,
}

fn roles(unit: &SetupUnit) -> (BattleUnitClass, DeployRole) {
    use BattleUnitClass::{Melee, Mounted, Ranged};
    if unit.is_mounted() {
        return (Mounted, DeployRole::Mounted);
    }
    let primary_ranged = unit.is_primary_ranged();
    let class = if primary_ranged { Ranged } else { Melee };
    let role = if unit.is_siege_unit() {
        DeployRole::Siege
    } else if !primary_ranged {
        DeployRole::Melee
    } else if norm_name(unit.kategoria.as_deref().unwrap_or_default()).contains("oszczep") {
        DeployRole::Javelin
    } else {
        DeployRole::Archer
    };
    (class, role)
}

/// `_inferDefaultFormation` i `_formationSlotsForUnits` przy jednej linii każdego pasma
/// i domyślnych skrzydłach jazdy. Indeksy zachowują kolejność rosteru w pasmie.
fn formation_slots(members: &[(usize, DeployRole)]) -> DeployGroup {
    use DeployRole::{Archer, Javelin, Melee, Mounted, Siege};
    let has_role = |wanted| members.iter().any(|&(_, role)| role == wanted);
    let melee = has_role(Melee) || has_role(Javelin);
    let (bands, flank_at) = if has_role(Siege) && !melee {
        ([Siege, Archer, Javelin, Melee], Archer) // F3
    } else if !melee && has_role(Archer) {
        ([Javelin, Archer, Melee, Siege], Melee) // F1
    } else {
        ([Melee, Javelin, Archer, Siege], Melee) // F2
    };
    let mut slots = Vec::with_capacity(members.len());
    let mut flank_rank = 0;
    let mut half_width = 0;
    for (rank, band) in bands.into_iter().filter(|&role| has_role(role)).enumerate() {
        let line = members.iter().filter(|&&(_, role)| role == band);
        let count = line.clone().count();
        if band == flank_at {
            flank_rank = rank;
        }
        half_width = half_width.max(count.div_ceil(2));
        for (i, &(member, _)) in line.enumerate() {
            slots.push((
                member,
                (-(rank as i64), i as i64 - ((count - 1) / 2) as i64),
            ));
        }
    }
    for (i, &(member, _)) in members
        .iter()
        .filter(|&&(_, role)| role == Mounted)
        .enumerate()
    {
        let wing = i / 2;
        let col = -((flank_rank + wing / 3) as i64);
        let row = (half_width + 1 + wing % 3) as i64;
        slots.push((member, (col, if i % 2 == 0 { row } else { -row })));
    }
    slots
}

fn legal_cell(
    map: &BattleTerrainMap,
    occupancy: &Occupancy,
    group: &HashSet<usize>,
    cell: Cell,
) -> bool {
    let (col, row) = cell;
    (PLAY_COL0..=DEPLOY_MAX_COL).contains(&col)
        && (DEPLOY_MIN_ROW..=DEPLOY_MAX_ROW).contains(&row)
        && map.passable_f(col as f64, row as f64)
        && occupancy
            .get(col, row)
            .is_none_or(|(side, index)| side == Side::Atk && group.contains(&index))
}

fn resolve_cell(want: Cell, is_legal: impl Fn(Cell) -> bool) -> Option<Cell> {
    if is_legal(want) {
        return Some(want);
    }
    let (col, row) = want;
    for radius in 1..=3 {
        for (dx, dy) in [
            (0, 1),
            (1, 0),
            (0, -1),
            (-1, 0),
            (1, 1),
            (1, -1),
            (-1, 1),
            (-1, -1),
        ] {
            let dest = (col + dx * radius, row + dy * radius);
            if is_legal(dest) {
                return Some(dest);
            }
        }
    }
    None
}

fn place_group(map: &BattleTerrainMap, placement: &mut UnitPlacement, slots: &DeployGroup) {
    let group: HashSet<_> = slots.iter().map(|&(i, _)| placement.atk[i].index).collect();
    let mean = |coordinate: fn(i64, i64) -> i64| {
        let sum: i64 = slots
            .iter()
            .map(|&(i, _)| coordinate(placement.atk[i].col, placement.atk[i].row))
            .sum();
        js_round(sum as f64 / slots.len() as f64) as i64
    };
    let center_col = mean(|col, _| col).clamp(PLAY_COL0 + 4, DEPLOY_MAX_COL - 2);
    let center_row = mean(|_, row| row).clamp(DEPLOY_MIN_ROW + 6, DEPLOY_MAX_ROW - 6);
    let mut taken: HashSet<_> = placement
        .atk
        .iter()
        .chain(&placement.def)
        .filter(|unit| unit.side != Side::Atk || !group.contains(&unit.index))
        .map(|unit| (unit.col, unit.row))
        .collect();
    for &(i, (dc, dr)) in slots {
        let unit = &mut placement.atk[i];
        let want = (
            (center_col + dc).clamp(PLAY_COL0, DEPLOY_MAX_COL),
            (center_row + dr).clamp(DEPLOY_MIN_ROW, DEPLOY_MAX_ROW),
        );
        taken.remove(&(unit.col, unit.row));
        // Pin wybiera pierwszy legalny kafel z `_resolveDeployCell`, a dopiero później
        // odrzuca ten wybór, gdy kafel figuruje już w `taken`.
        let candidate = resolve_cell(want, |cell| {
            legal_cell(map, &placement.occupancy, &group, cell)
        });
        if let Some((col, row)) = candidate.filter(|cell| !taken.contains(cell)) {
            taken.insert((col, row));
            placement.occupancy.remove(unit.col, unit.row);
            (unit.col, unit.row) = (col, row);
            placement.occupancy.set(col, row, (Side::Atk, unit.index));
        }
    }
}

/// `_autoGroupDeployByKind` po `_placeUnits`, potem ranki z `_endDeployPhase`.
/// W szturmie gracza stroną deploy jest `atk`, zgodnie z `main.ts:36985-36987`.
pub(super) fn default_siege_deploy(
    map: &BattleTerrainMap,
    wall_col: i64,
    units: &[SetupUnit],
    placement: &mut UnitPlacement,
) -> Vec<DeployGroup> {
    let classes: Vec<_> = placement
        .atk
        .iter()
        .map(|unit| roles(&units[unit.index]))
        .collect();
    let mut groups = Vec::new();
    for kind in [
        BattleUnitClass::Mounted,
        BattleUnitClass::Melee,
        BattleUnitClass::Ranged,
    ] {
        let members: Vec<_> = classes
            .iter()
            .enumerate()
            .filter_map(|(i, &(class, role))| (class == kind).then_some((i, role)))
            .collect();
        if members.len() >= 2 {
            let slots = formation_slots(&members);
            place_group(map, placement, &slots);
            groups.push(slots);
        }
    }
    for (list, front) in [
        (&mut placement.atk, SIEGE_ATK_FRONT_COL),
        (&mut placement.def, wall_col),
    ] {
        for unit in list {
            unit.formation_rank = Some((unit.col - front).abs());
        }
    }
    groups
}
