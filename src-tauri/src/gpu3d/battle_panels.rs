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
//!
//! The panel "Tempo + minimap" (R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224;
//! web `_buildMinimapOverlay`, `:11756`) lives as long, also without a wall.
//! The web draws the minimap in every frame after the camera has moved (`:9287`)
//! from the field as it stands ([`BattlePanels::look`]); the page hears only of
//! changes. What the player does there comes through [`PanelInbox`] and goes to
//! the pause, the speed and the camera of the keys and the mouse
//! ([`super::siege_lead`]).
//!
//! The numbers of damage and the card of the unit under the cursor come from
//! [`super::battle_layer`]. The two signs of the pause (`_togglePause`,
//! `:10922`) follow [`Tempo::paused`], so they need nothing more than the text
//! that stands before the second one in the top bar ([`Panels::turn`]).

use std::collections::{BTreeMap, BTreeSet};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto};
use civ_engine::domain::battle_setup::WALL_TILE_HP;
use civ_renderer::battle::clock::SPEED_STEPS;
use civ_renderer::battle::field::{TerrainGrid, BF_COLS, BF_ROWS};
use civ_renderer::battle::view::{BattleView, Canvas};
use civ_view_model::battle::{BattleActionKindDto, BattleSide};
use civ_view_model::UnitId;
use serde::Serialize;
use serde_json::{json, Value};

use super::battle::ActiveBattle;
use super::battle_layer::{Card, Labels, Layer};
use super::panel_window::PanelInput;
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

/// The row "Tempo" (`_syncTempoPanelHighlight`, `:11883`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Tempo {
    pub paused: bool,
    pub speed_idx: usize,
    /// `SPEED_STEPS.length - 1`.
    pub speed_max: usize,
    pub speed_mul: f64,
}

/// The tiles of the minimap, one digit (`BTerrain`) each, row by row.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Field {
    pub cols: i32,
    pub rows: i32,
    pub terrain: Arc<str>,
}

/// A unit of the minimap: column, row, on the side of the player.
pub type MapUnit = (i32, i32, bool);

/// `BattleMinimapViewport`: tiles in the picture.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Viewport {
    pub col_min: i64,
    pub row_min: i64,
    pub col_max: i64,
    pub row_max: i64,
}

/// Everything the page draws.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Panels {
    /// `None` = no wall, no side panels (`siegeWallCol < 0`).
    pub siege: Option<SiegeHud>,
    /// [`ActiveBattle::id`], given back with each input.
    pub battle: u64,
    pub tempo: Tempo,
    pub field: Field,
    pub units: Vec<MapUnit>,
    pub viewport: Viewport,
    /// `roundNo` (`_topTurnLbl`, `:10140`).
    pub turn: i64,
    pub labels: Labels,
    /// Camera of the labels ([`Layer::camera`]).
    pub camera: Option<[f64; 16]>,
    pub card: Option<Card>,
    /// The cursor the card hangs on.
    pub cursor: Option<(f64, f64)>,
}

/// The panels as the page gets them ([`super::panel_window::State::panels`]).
#[must_use]
pub fn for_page(panels: &Panels) -> Value {
    json!(panels)
}

/// Inputs of the panels on the way to the render thread. Only the battle whose
/// panels are shown takes them.
#[derive(Debug, Clone, Default)]
pub struct PanelInbox(Arc<Mutex<Waiting>>);

#[derive(Debug, Default)]
struct Waiting {
    /// The battle with panels.
    battle: Option<u64>,
    inputs: Vec<PanelInput>,
}

impl PanelInbox {
    fn lock(&self) -> MutexGuard<'_, Waiting> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Takes one input of the battle `battle`.
    ///
    /// # Errors
    ///
    /// The battle is over, or the field has no such tile.
    pub fn accept(&self, battle: u64, input: PanelInput) -> Result<(), String> {
        let mut waiting = self.lock();
        if waiting.battle != Some(battle) {
            return Err(format!("battle {battle} is over"));
        }
        if let PanelInput::Go { col, row } = input {
            let inside = |at: u32, n: i32| i64::from(at) < i64::from(n);
            if !inside(col, BF_COLS) || !inside(row, BF_ROWS) {
                return Err(format!("no tile ({col}, {row})"));
            }
        }
        waiting.inputs.push(input);
        Ok(())
    }

    /// The panels of `battle` are shown; `None` = none are.
    fn open(&self, battle: Option<u64>) {
        let mut waiting = self.lock();
        if waiting.battle != battle {
            *waiting = Waiting {
                battle,
                inputs: Vec::new(),
            };
        }
    }

    /// The inputs since the last call.
    pub fn take(&self) -> Vec<PanelInput> {
        std::mem::take(&mut self.lock().inputs)
    }
}

/// The panels of the battle the window runs.
#[derive(Debug, Default)]
pub struct BattlePanels {
    /// The fight goes on.
    fight: bool,
    siege: Option<Siege>,
    hud: Option<SiegeHud>,
    turn: i64,
    layer: Layer,
    /// The tiles last read and the text made of them.
    field: Option<(Vec<u8>, Field)>,
    now: Option<Panels>,
    told: Option<Panels>,
    inbox: PanelInbox,
}

impl BattlePanels {
    #[must_use]
    pub fn new(inbox: PanelInbox) -> Self {
        Self {
            inbox,
            ..Self::default()
        }
    }

    /// Reads one answer of the engine; `city_name` is asked at the start.
    pub fn note(
        &mut self,
        battle: &SiegeBattlePayload,
        city_name: impl FnOnce() -> Option<String>,
    ) {
        if let Some(setup) = &battle.setup {
            self.close();
            self.fight = true;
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
            // No wall, no side panels (`siegeWallCol < 0`).
            if setup.siege {
                self.hud = Some(siege.count(false));
                self.siege = Some(siege);
            }
        }
        self.layer.note(battle);
        for action in &battle.actions {
            if let BattleActionKindDto::Turn { round_no } = action.action {
                self.turn = round_no;
            }
        }
        if let Some(siege) = &mut self.siege {
            for action in &battle.actions {
                if siege.act(&action.action) {
                    self.hud = Some(siege.count(true));
                }
            }
        }
        if battle.phase != SiegeBattlePhaseDto::Running {
            self.close();
        }
    }

    /// No battle, or its end screen.
    pub fn close(&mut self) {
        self.fight = false;
        self.siege = None;
        self.hud = None;
        self.now = None;
        self.turn = 0;
        self.layer = Layer::default();
        self.inbox.open(None);
    }

    /// The cursor since the last frame ([`Layer::follow_cursor`]).
    pub fn follow_cursor(&mut self, battle: Option<&ActiveBattle>) {
        if let Some(battle) = battle.filter(|_| self.fight) {
            self.layer.follow_cursor(battle);
        }
    }

    /// The battle as this frame shows it on `canvas`, after its camera has
    /// moved (`_drawMinimap`, `:9287`).
    pub fn look(&mut self, battle: Option<&ActiveBattle>, canvas: &Canvas) {
        let Some(battle) = battle.filter(|_| self.fight) else {
            return;
        };
        self.inbox.open(Some(battle.id));
        let scene = &battle.scene;
        // `_collectMinimapData` (`:11917`); a dead unit is `removed` here.
        let units = scene.atk.iter().chain(&scene.def).filter(|u| !u.removed);
        let units = units.map(|u| (u.col, u.row, u.spawn.side == scene.player_side));
        // A tile changes only when a wall or the gate falls.
        let grid = &scene.field.grid;
        let same = |(tiles, _): &&(Vec<u8>, Field)| *tiles == grid.tiles;
        let field = match self.field.as_ref().filter(same) {
            Some((_, field)) => field.clone(),
            None => {
                let new = field(grid);
                self.field = Some((grid.tiles.clone(), new.clone()));
                new
            }
        };
        self.layer.look(battle, canvas);
        let card = self.layer.card();
        self.now = Some(Panels {
            siege: self.hud.clone(),
            battle: battle.id,
            tempo: Tempo {
                paused: battle.clock.paused(),
                speed_idx: battle.clock.speed_idx(),
                speed_max: SPEED_STEPS.len() - 1,
                speed_mul: battle.clock.speed_mul(),
            },
            field,
            units: units.collect(),
            viewport: viewport(battle, canvas),
            turn: self.turn,
            labels: self.layer.labels().clone(),
            camera: self.layer.camera(battle),
            card: card.map(|(card, _)| card.clone()),
            cursor: card.map(|(_, at)| at),
        });
    }

    /// The panels to show, once after each change; `Some(None)` = none.
    pub fn take_change(&mut self) -> Option<Option<Panels>> {
        if self.now == self.told {
            return None;
        }
        self.told.clone_from(&self.now);
        Some(self.now.clone())
    }
}

/// The tiles for the page. `BTerrain` has the values 0-7.
fn field(grid: &TerrainGrid) -> Field {
    let digits = grid.tiles.iter().map(|t| char::from(b'0' + t.min(&9)));
    Field {
        cols: grid.cols,
        rows: grid.rows,
        terrain: digits.collect::<String>().into(),
    }
}

fn viewport(battle: &ActiveBattle, canvas: &Canvas) -> Viewport {
    let camera = BattleView::new(battle.scene.field.camera, (0.0, 0.0));
    let v = camera.minimap_viewport(canvas);
    // Whole numbers of tiles.
    #[allow(clippy::cast_possible_truncation)]
    let whole = |v: f64| v as i64;
    Viewport {
        col_min: whole(v.col_min),
        row_min: whole(v.row_min),
        col_max: whole(v.col_max),
        row_max: whole(v.row_max),
    }
}
