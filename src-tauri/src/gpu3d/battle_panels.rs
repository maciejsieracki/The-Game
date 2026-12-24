//! Values of the side panels of a siege, "wall" and "forces"
//! (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224; web `_updateSiegeHud`,
//! `battleScene.ts:7833-7877` @07d2fbd72, drawn by `siegeHud1E.ts`).
//!
//! The web does not refresh these panels every frame. It counts once while the
//! wall is built, before the units are placed (`:3480` before `:3487`), and
//! then on each hit of a wall tile (`:7560`), each hit of the gate (`:7331`)
//! and when the gate falls (`:7760`). So until the first hit all the numbers of
//! units are 0, and a tile that falls leaves the count only with the next hit.
//! The panels are here the same, on the same moments: the actions of the engine
//! are the calls of the web in their order.
//!
//! The panels are there from the start of the fight (`:7884`; a storm in this
//! window has no deployment) to its end, where the end screen covers them
//! (`_setBattleChromeForEndScreen`, `:10631`, `:10672`).

use std::collections::{BTreeMap, BTreeSet};

use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto};
use civ_engine::domain::battle_setup::WALL_TILE_HP;
use civ_view_model::battle::{BattleActionKindDto, BattleSide};
use civ_view_model::UnitId;
use serde::Serialize;
use serde_json::{json, Value};

use super::siege_end::setup_unit;

/// Web `breachLabel` (`:7846-7848`); the text is in `battle-panels.ftl`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum WallState {
    /// "Wyłom w bramie głównej".
    GateBreached,
    /// "Uszkodzenie segmentu muru".
    SegmentDamaged,
    /// "Mur miejski".
    Whole,
}

/// Web `SiegeHudState` (`siegeHud1E.ts:13-24`). `None` = the engine has no such
/// value.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SiegeHud {
    pub city_name: Option<String>,
    pub turn: i64,
    pub wall_integrity_pct: i64,
    /// Always 0 in the web (`:7866`).
    pub wall_delta_per_turn: i64,
    pub wall_state: WallState,
    pub catapults: Option<usize>,
    pub rams: Option<usize>,
    pub infantry: Option<usize>,
    pub garrison: usize,
    pub gate_open: bool,
}

/// Row of the panel "forces" for one attacker (`:7850-7856`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Force {
    Catapult,
    Ram,
    Infantry,
}

/// What `_updateSiegeHud` reads.
#[derive(Debug, Clone)]
struct Siege {
    city_name: Option<String>,
    /// `this.atk` / `this.def`; `None` = refused by the engine.
    attackers: Vec<(UnitId, Option<Force>)>,
    defenders: Vec<UnitId>,
    /// `dead || removed`.
    gone: BTreeSet<UnitId>,
    /// `wallTileHp`.
    tiles: BTreeMap<i32, f64>,
    gate_open: bool,
    /// `lastAttackedWallRow >= 0`.
    wall_hit: bool,
    round_no: i64,
}

impl Siege {
    /// `units` = the units are placed.
    fn count(&self, units: bool) -> SiegeHud {
        let sum: f64 = self.tiles.values().map(|hp| hp.max(0.0)).sum();
        #[allow(clippy::cast_precision_loss)]
        let max = (self.tiles.len().max(1)) as f64 * WALL_TILE_HP;
        // `Math.round`.
        #[allow(clippy::cast_possible_truncation)]
        let pct = (sum / max * 100.0 + 0.5).floor() as i64;
        let alive = |id: &UnitId| units && !self.gone.contains(id);
        let known = self.attackers.iter().all(|(_, force)| force.is_some());
        let force = |wanted: Force| {
            known.then(|| {
                let of = |(id, f): &&(UnitId, Option<Force>)| *f == Some(wanted) && alive(id);
                self.attackers.iter().filter(of).count()
            })
        };
        SiegeHud {
            city_name: self.city_name.clone(),
            turn: self.round_no.max(1),
            wall_integrity_pct: pct.clamp(0, 100),
            wall_delta_per_turn: 0,
            wall_state: match (self.gate_open, self.wall_hit) {
                (true, _) => WallState::GateBreached,
                (false, true) => WallState::SegmentDamaged,
                (false, false) => WallState::Whole,
            },
            catapults: force(Force::Catapult),
            rams: force(Force::Ram),
            infantry: force(Force::Infantry),
            garrison: self.defenders.iter().filter(|id| alive(id)).count(),
            gate_open: self.gate_open,
        }
    }

    /// One action of the scene; `true` = the web calls `_updateSiegeHud`.
    fn act(&mut self, action: &BattleActionKindDto) -> bool {
        match action {
            BattleActionKindDto::Turn { round_no } => self.round_no = *round_no,
            BattleActionKindDto::Kill { id } | BattleActionKindDto::Leave { id } => {
                self.gone.insert(*id);
            }
            BattleActionKindDto::WallDamage { row, hp_after, .. } => {
                self.tiles.insert(*row, *hp_after);
                self.wall_hit = true;
                return true;
            }
            BattleActionKindDto::WallBreach { row } => {
                self.tiles.remove(row);
            }
            // At 0 the web only breaches the gate, which is the next action.
            BattleActionKindDto::GateDamage { hp_after, .. } => return *hp_after > 0.0,
            BattleActionKindDto::GateBreach {} => {
                self.gate_open = true;
                return true;
            }
            _ => {}
        }
        false
    }
}

/// The panels as the page gets them ([`super::panel_window::State::panels`]).
#[must_use]
pub fn for_page(siege: &SiegeHud) -> Value {
    json!({ "siege": siege })
}

/// The panels of the battle the window runs.
#[derive(Debug, Default)]
pub struct BattlePanels {
    siege: Option<Siege>,
    now: Option<SiegeHud>,
    told: Option<SiegeHud>,
}

impl BattlePanels {
    /// Reads one answer of the engine; `city_name` is asked at the start.
    pub fn note(
        &mut self,
        battle: &SiegeBattlePayload,
        city_name: impl FnOnce() -> Option<String>,
    ) {
        if let Some(setup) = &battle.setup {
            self.close();
            let tiles = battle.frame.iter().flat_map(|f| &f.wall.tile_hp);
            let tiles: BTreeMap<_, _> = tiles.map(|t| (t.row, t.hp)).collect();
            let side = |side: BattleSide| setup.units.iter().filter(move |u| u.side == side);
            let force = |unit: &_| {
                let unit = setup_unit(unit)?;
                Some(match (unit.is_siege_unit(), unit.is_catapult()) {
                    (true, true) => Force::Catapult,
                    (true, false) => Force::Ram,
                    (false, _) => Force::Infantry,
                })
            };
            let siege = Siege {
                city_name: city_name(),
                attackers: side(BattleSide::Atk).map(|u| (u.id, force(u))).collect(),
                defenders: side(BattleSide::Def).map(|u| u.id).collect(),
                gone: BTreeSet::new(),
                tiles,
                gate_open: false,
                wall_hit: false,
                round_no: 0,
            };
            // No wall, no panels (`siegeWallCol < 0`).
            if setup.siege {
                self.now = Some(siege.count(false));
                self.siege = Some(siege);
            }
        }
        let Some(siege) = &mut self.siege else {
            return;
        };
        for action in &battle.actions {
            if siege.act(&action.action) {
                self.now = Some(siege.count(true));
            }
        }
        if battle.phase != SiegeBattlePhaseDto::Running {
            self.close();
        }
    }

    /// No battle, or its end screen.
    pub fn close(&mut self) {
        self.siege = None;
        self.now = None;
    }

    /// The panels to show, once after each change; `Some(None)` = none.
    pub fn take_change(&mut self) -> Option<Option<SiegeHud>> {
        if self.now == self.told {
            return None;
        }
        self.told.clone_from(&self.now);
        Some(self.now.clone())
    }
}
