//! What moves over the field of a siege: the numbers of damage and the card of
//! the unit under the cursor (R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225; web
//! `battleScene.ts` @07d2fbd72). [`super::battle_panels`] sends both to the
//! page with the other panels.
//!
//! # Numbers (`_spawnDamageLabel`, `:9940`; `_spawnWallLabel`, `:7814`)
//!
//! The playback of the battle makes a label with each blow
//! ([`civ_renderer::battle::playback`]) and starts it on the wall clock, so it
//! rises and fades also in a pause and equally long at each speed
//! (`_tickFloatLabels(t)`, `:9285`). The page gets a label once, with its place
//! on the field and its age, and moves it itself; the camera comes only when
//! it has moved and only while a label is alive. So a resting camera costs no
//! message, and one that moves costs one message for all labels.
//!
//! # Card (`_onCanvasHoverMove`, `:12130`)
//!
//! A move of the cursor finds the unit in the picture on the screen (the
//! camera and the units of the last frame, as a DOM event between two frames
//! of the web). Several moves in one window frame are one, as in a browser.
//! After [`HOVER_TOOLTIP_MS`] over the same unit the card opens where the
//! cursor came to it, with the values of that moment; the next move takes it
//! along. Nothing but a move of the cursor closes it: in the web the timer and
//! the card do not follow a unit that walks away.

use civ_client::SiegeBattlePayload;
use civ_engine::data::units_combat::TERRAIN_COMBAT_JSON;
use civ_engine::domain::battle_setup::{cavalry_terrain_multiplier, terrain_combat_cavalry_rows};
use civ_engine::domain::battle_setup_terrain::{bterrain, combat_name_of, move_cost_of};
use civ_engine::domain::battle_setup_units::SetupUnit;
use civ_engine::domain::siege_battle_apply::session_data;
use civ_engine::domain::siege_battle_session::terrain_range_delta;
use civ_engine::domain::siege_tactics_inputs_terrain::{terrain_defense_multiplier, TerrainEntry};
use civ_renderer::battle::picking::{pick_unit_at_screen, Occupancy, PickScene, PickUnit};
use civ_renderer::battle::playback::WALL_BREACH_COLOR;
use civ_renderer::battle::units::PlacedUnit;
use civ_renderer::battle::view::{BattleView, Canvas};
use civ_renderer::pick::three::Mat4;
use civ_view_model::battle::{BattleFrameDto, BattleFrameUnitDto, BattleSide};
use serde::Serialize;

use super::battle::ActiveBattle;
use super::battle_camera::Pointer;
use super::siege_end::setup_unit;

/// `:693`.
pub const HOVER_TOOLTIP_MS: f64 = 300.0;

/// Colour and text of a number.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum LabelKind {
    /// A unit of the player lost HP (`battleLossTextColor(true)`).
    Own,
    /// A unit of the enemy did.
    Enemy,
    /// A tile of the wall did (`:7561`).
    Wall,
    /// The tile has fallen (`:7649`); no number.
    WallFallen,
}

/// One entry of `this.floatLabels`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Label {
    /// The same label has the same number in each state.
    pub id: usize,
    pub kind: LabelKind,
    /// `'-' + dmg`.
    pub loss: Option<String>,
    /// `worldPos`.
    pub at: [f64; 3],
    /// `startTime` on the clock of [`Labels::now`].
    pub start: f64,
}

/// The labels alive.
#[derive(Debug, Clone, PartialEq, Default, Serialize)]
pub struct Labels {
    /// `vLastWall` when `list` has last changed, ms.
    pub now: f64,
    pub list: Vec<Label>,
}

/// `_unitRoleLabel` (`:11968`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Role {
    Mounted,
    Ranged,
    Front,
}

/// `_unitPostawaLabel` (`:12020`) without the orders, the doctrines and the
/// groups of a commander: the battle in this window has none.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Stance {
    /// `dead || removed`.
    Out,
    Routed,
    NoOrder,
}

/// One part of the row "terrain" (`buildTerrainTerenTooltipParts`,
/// `battleTerrainTooltip.ts:36`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TerrainPart {
    Ford,
    Shore,
    /// `ranged` = only against shooters.
    Defence {
        pct: i64,
        ranged: bool,
    },
    Range {
        delta: f64,
    },
    Blocked {
        mounted: bool,
    },
    /// `mult` = times the cost of a unit on foot.
    Cost {
        cost: f64,
        mult: Option<f64>,
    },
}

/// The values of `_unitTooltipHtml` (`:12035`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Card {
    /// `bu.nazwa`.
    pub name: String,
    /// `bu.kategoria`.
    pub category: String,
    /// `None` = the engine refuses to classify the unit.
    pub role: Option<Role>,
    pub hp: i64,
    pub hp_max: i64,
    pub hp_pct: i64,
    pub morale_pct: i64,
    /// `None` = no ammunition to count (`ammoBarShown`).
    pub ammo_pct: Option<i64>,
    pub stance: Stance,
    pub terrain: Vec<TerrainPart>,
}

/// `_hoverUnit` with its timer and card.
#[derive(Debug)]
struct Hover {
    /// Index in `[...atk, ...def]`.
    unit: usize,
    /// Wall time at which the cursor came to it.
    since: f64,
    /// The cursor, CSS pixels: then, and with an open card now.
    at: (f64, f64),
    card: Option<Card>,
}

/// The layer of one battle.
#[derive(Debug, Default)]
pub struct Layer {
    /// The last frame of the engine.
    frame: Option<BattleFrameDto>,
    /// The canvas of the picture on the screen.
    canvas: Option<Canvas>,
    hover: Option<Hover>,
    labels: Labels,
}

impl Layer {
    /// Reads one answer of the engine.
    pub fn note(&mut self, battle: &SiegeBattlePayload) {
        if let Some(frame) = &battle.frame {
            self.frame = Some(frame.clone());
        }
    }

    /// What the cursor has done since the last frame; before the battle and
    /// its camera move on.
    pub fn follow_cursor(&mut self, battle: &ActiveBattle) {
        let (Some(canvas), Some(frame)) = (&self.canvas, &self.frame) else {
            return;
        };
        let now = battle.clock.v_last_wall();
        if let Some(hover) = &mut self.hover {
            if hover.card.is_none() && now - hover.since >= HOVER_TOOLTIP_MS {
                hover.card = card(battle, frame, hover.unit);
            }
        }
        for pointer in battle.camera_control.take_pointer() {
            let found = match pointer {
                Pointer::At(x, y) => unit_at(battle, frame, canvas, (x, y)).map(|u| (u, (x, y))),
                Pointer::Dragging | Pointer::Left => None,
            };
            match (found, &mut self.hover) {
                (None, hover) => *hover = None,
                (Some((unit, at)), Some(hover)) if hover.unit == unit => {
                    if hover.card.is_some() {
                        hover.at = at;
                    }
                }
                (Some((unit, at)), hover) => {
                    *hover = Some(Hover {
                        unit,
                        since: now,
                        at,
                        card: None,
                    });
                }
            }
        }
    }

    /// The labels of this frame; `canvas` = where the frame is drawn.
    pub fn look(&mut self, battle: &ActiveBattle, canvas: &Canvas) {
        self.canvas = Some(*canvas);
        let now = battle.clock.v_last_wall();
        let list = labels(battle, now);
        if list != self.labels.list {
            self.labels = Labels { now, list };
        }
    }

    #[must_use]
    pub const fn labels(&self) -> &Labels {
        &self.labels
    }

    /// `projectionMatrix * matrixWorldInverse` of the drawn frame, column by
    /// column; `None` = no label needs it.
    #[must_use]
    pub fn camera(&self, battle: &ActiveBattle) -> Option<[f64; 16]> {
        if self.labels.list.is_empty() {
            return None;
        }
        let mut view = BattleView::new(battle.scene.field.camera, (0.0, 0.0));
        view.update_matrix_world();
        Some(Mat4::multiply(&view.projection, &view.matrix_world_inverse).e)
    }

    /// The open card and the cursor.
    #[must_use]
    pub fn card(&self) -> Option<(&Card, (f64, f64))> {
        let hover = self.hover.as_ref()?;
        Some((hover.card.as_ref()?, hover.at))
    }
}

/// The labels the web would still draw at `now`, in the order of their blows.
fn labels(battle: &ActiveBattle, now: f64) -> Vec<Label> {
    let playback = &battle.playback;
    // The playback keeps every label of the battle; the last ones are alive.
    let units = playback.labels().iter().enumerate().rev();
    let units = units.take_while(|(_, l)| l.label.sample(now).is_some());
    let units = units.map(|(i, l)| {
        let kind = if l.player_side_loss {
            LabelKind::Own
        } else {
            LabelKind::Enemy
        };
        (2 * i, kind, Some(l.text.clone()), l.label)
    });
    let wall = playback.wall_labels().iter().enumerate().rev();
    let wall = wall.take_while(|(_, l)| l.label.sample(now).is_some());
    let wall = wall.map(|(i, l)| {
        let fallen = l.color == WALL_BREACH_COLOR;
        // `-386 (mur)`: the word is a text of the page.
        let loss = l.text.split(' ').next().filter(|_| !fallen);
        let kind = if fallen {
            LabelKind::WallFallen
        } else {
            LabelKind::Wall
        };
        (2 * i + 1, kind, loss.map(str::to_owned), l.label)
    });
    let mut list: Vec<Label> = units
        .chain(wall)
        .map(|(id, kind, loss, label)| Label {
            id,
            kind,
            loss,
            at: [label.world.x, label.world.y, label.world.z],
            start: label.start,
        })
        .collect();
    list.sort_by(|a, b| a.start.total_cmp(&b.start).then(a.id.cmp(&b.id)));
    list
}

fn placed(battle: &ActiveBattle) -> impl Iterator<Item = &PlacedUnit> {
    battle.scene.atk.iter().chain(&battle.scene.def)
}

fn in_frame<'a>(frame: &'a BattleFrameDto, unit: &PlacedUnit) -> Option<&'a BattleFrameUnitDto> {
    let id: u64 = unit.spawn.id.parse().ok()?;
    frame.units.iter().find(|u| u.id.get() == id)
}

/// `_pickUnitAtScreen(cx, cy)` (`:11978`): index in `[...atk, ...def]`.
#[must_use]
pub fn unit_at(
    battle: &ActiveBattle,
    frame: &BattleFrameDto,
    canvas: &Canvas,
    at: (f64, f64),
) -> Option<usize> {
    let units: Vec<PickUnit<'_>> = placed(battle)
        .map(|unit| PickUnit {
            unit,
            // A dead unit is `removed` in the same moment (`_startFade`).
            dead: unit.removed,
            fading_out: false,
            removed: unit.removed,
            routed: in_frame(frame, unit).is_some_and(|u| u.routed),
        })
        .collect();
    // A unit that flees has left its tile (`_startRout`, `:9812`).
    let there = units
        .iter()
        .enumerate()
        .filter(|(_, u)| u.live() && !u.routed);
    let occ: Occupancy = there.map(|(i, u)| ((u.unit.col, u.unit.row), i)).collect();
    let mut view = BattleView::new(battle.scene.field.camera, (0.0, 0.0));
    let scene = PickScene::new(&battle.scene.field.field);
    let grid = &battle.scene.field.grid;
    pick_unit_at_screen(&mut view, &scene, grid, &units, &occ, at, canvas)
}

/// `Math.round`.
#[allow(clippy::cast_possible_truncation)]
fn round(x: f64) -> i64 {
    (x + 0.5).floor() as i64
}

/// `max > 0 ? Math.round(100 * Math.max(0, now) / max) : 0`.
fn percent(now: f64, max: f64) -> i64 {
    if max > 0.0 {
        round(100.0 * now.max(0.0) / max)
    } else {
        0
    }
}

/// `_unitTooltipHtml(ru)`; `None` = no such unit in the battle.
#[must_use]
pub fn card(battle: &ActiveBattle, frame: &BattleFrameDto, unit: usize) -> Option<Card> {
    let unit = placed(battle).nth(unit)?;
    let now = in_frame(frame, unit)?;
    let spawn = battle.setup.units.iter().find(|u| u.id == now.id)?;
    let class = setup_unit(spawn);
    let ammo = unit.ammo_bar_shown.then_some(spawn.ammo_max).flatten();
    let ammo = ammo.filter(|max| *max > 0.0);
    Some(Card {
        name: spawn.model_name.clone(),
        category: spawn.category.trim().to_owned(),
        role: class.as_ref().map(|class| role(class, spawn.side, unit)),
        hp: round(now.hp).max(0),
        hp_max: round(spawn.max_hp).max(0),
        hp_pct: percent(now.hp, spawn.max_hp),
        morale_pct: percent(now.morale, spawn.morale_max),
        ammo_pct: ammo.map(|max| percent(now.ammo_left.unwrap_or(max), max)),
        stance: match (now.dead || now.removed, now.routed) {
            (true, _) => Stance::Out,
            (false, true) => Stance::Routed,
            (false, false) => Stance::NoOrder,
        },
        terrain: class.map_or_else(Vec::new, |class| {
            terrain(battle, now, &class, ranged(&class, spawn.side, unit))
        }),
    })
}

/// `rangedBase`: a catapult put on the wall shoots from there (`:4709`).
fn ranged(class: &SetupUnit, side: BattleSide, unit: &PlacedUnit) -> bool {
    let on_wall = side == BattleSide::Def && unit.spawn.on_wall_walkway;
    class.ranged || (on_wall && class.is_catapult())
}

fn role(class: &SetupUnit, side: BattleSide, unit: &PlacedUnit) -> Role {
    if class.is_mounted() {
        Role::Mounted
    } else if ranged(class, side, unit) || class.is_primary_ranged() {
        Role::Ranged
    } else {
        Role::Front
    }
}

/// `buildTerrainTerenTooltipParts` with the inputs of `:12052-12067`.
fn terrain(
    battle: &ActiveBattle,
    unit: &BattleFrameUnitDto,
    class: &SetupUnit,
    ranged: bool,
) -> Vec<TerrainPart> {
    let mut parts = Vec::new();
    let data = session_data().ok();
    let (Some(data), false) = (data, unit.on_wall_walkway) else {
        return parts;
    };
    let grid = &battle.scene.field.grid;
    let (col, row) = (unit.col, unit.row);
    let kind = grid.at(col, row);
    // No battle of the port lies in mountains (`presetForWorldTerrain`, base
    // "gory"): the only battle is a city storm, and no city stands on mountains
    // (`canFoundCity`).
    let name = combat_name_of(Some(kind), false);
    let beside = [(0, -1), (1, 0), (0, 1), (-1, 0)];
    if kind == bterrain::FORD {
        parts.push(TerrainPart::Ford);
    } else if kind != bterrain::RIVER
        && beside
            .iter()
            .any(|(dc, dr)| grid.at(col + dc, row + dr) == bterrain::FORD)
    {
        parts.push(TerrainPart::Shore);
    }
    let rows: Vec<_> = data
        .terrain_rows
        .iter()
        .map(|r| TerrainEntry {
            teren: &r.teren,
            bonus_obrona: r.bonus_obrona.as_deref(),
        })
        .collect();
    let against = |role| terrain_defense_multiplier(name, role, &rows);
    let (melee, shooters) = (against("Wrecz"), against("Dystans"));
    // The web looks for "las" in the name, so it finds the plains ("Plaskie") too,
    // on the card as in the blow itself.
    let forest = name.to_lowercase().contains("las");
    if forest && shooters > 1.001 {
        let pct = round((shooters - 1.0) * 100.0);
        parts.push(TerrainPart::Defence { pct, ranged: true });
    } else if melee > 1.001 {
        let pct = round((melee - 1.0) * 100.0);
        parts.push(TerrainPart::Defence { pct, ranged: false });
    }
    if ranged && !class.is_catapult() {
        let delta = terrain_range_delta(name, &data.terrain_range_rows);
        if delta != 0.0 {
            parts.push(TerrainPart::Range { delta });
        }
    }
    let mounted = class.is_mounted();
    let mult = if mounted {
        terrain_combat_cavalry_rows(TERRAIN_COMBAT_JSON)
            .map_or(1.0, |rows| cavalry_terrain_multiplier(name, &rows))
    } else {
        1.0
    };
    let base = move_cost_of(Some(kind));
    let cost = base * mult;
    if !cost.is_finite() {
        parts.push(TerrainPart::Blocked { mounted });
    } else if mult > 1.0 || base > 1.0 {
        let mult = (mult > 1.0).then_some(mult);
        parts.push(TerrainPart::Cost { cost, mult });
    }
    parts
}
