//! The battle scenes of `web_compare` (R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224):
//! the battle board, empty or (`battle_units*`,
//! R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225) with units, drawn by the functions the window uses
//! (`battle_view_inputs` -> `build_battle_scene_with_units_fort` ->
//! `render_battle_field`, `src-tauri/src/gpu3d/battle.rs:150-151`, `:412`; its
//! texture variant shares every setting) against the real `BattleScene` of the
//! pin (`tools/web_compare/battle_entry.ts`).
//!
//! The two sides get the same `BattleOpts` and nothing else: the port builds the
//! terrain with its engine, the web with its own generator, and the page
//! compares the tiles, the renderer settings and lights, every drawn object (in
//! order, with its flags, material and matrices), the projected points and the
//! draw order. The camera is moved by the same wheel / key events on both sides.
//!
//! Units: the scene names their types and values; the engine of the port and the
//! class of the web read the rest from their own `units.json` and place them
//! themselves. Steps and blows go through [`BattlePlayback`] and the bars through
//! [`billboard_all`], as in `BattleOverlay` (`src-tauri/src/gpu3d/battle.rs`).
//! The order arrows (`battle_orders*`, R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231) are
//! made by the same functions on both sides (`refresh_queued_order_visuals` /
//! `update_order_preview` against `_refreshQueuedOrderVisuals` / the pointer
//! handler of the class); the window does not call them yet (the port runs no
//! manual battle).
//!
//! `battle_towers_*` (R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231): the wall towers
//! standing, broken (`TowerDestroyed`) and firing (`TowerShot`, the volley of
//! the engine's rules), through [`BattlePlayback`]; the page calls
//! `_destroyTowerAtRow` / `_fireSiegeTowers` of the class. ROIs only on the
//! towers, their shadows and the projectiles ([`tower_rois`]); the positions of
//! towers and projectiles and which tower is hidden are compared as data too.
//!
//! `battle_deploy*` (R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101): the
//! deployment phase with what the player sees under the cursor: the zone of
//! either side, the selection rings, the ghost of a hovered cell (free and
//! occupied) and of a dragged line, with their outlines and the anchor. The
//! page sends real pointer events to the canvas of the class; the port takes
//! the same pixels through its picker, `handle_deploy_unit_pick` and
//! `update_deploy_placement_preview`.
//!
//! `battle_breach_*` (R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231): wall tiles and the
//! gate fall. The port takes the actions of the engine through
//! [`BattlePlayback`], the page calls `_breachWallTile` / `_breachGate` of the
//! class. Both sides draw the board before and after, and every ROI of a fallen
//! part must change, so a pair that did not breach at all can not pass.

use super::*;

use std::f64::consts::PI;

use civ_renderer::battle::dynamics::{
    billboard_all, breach_wall_tile, ProjectileKind, BLOW_HIT_T, BOULDER_ARC, BOULDER_MS,
    MOVE_STEP_MS, PROJECTILE_ARC, RAM_MS, RANGED_FLY_MS,
};
use civ_renderer::battle::field::{
    cell_to_world, tile_top_y, BattleField, FieldGeo, LightKind, BF_COLS, DEPLOY_DEF_MIN_COL,
    DEPLOY_MID_COL, PLAY_COL0, PLAY_COL1, PLAY_MID_COL, PLAY_MID_ROW, PLAY_ROW0, PLAY_ROW1,
};
use civ_renderer::battle::orders::QueuedOrders;
use civ_renderer::battle::picking::{
    handle_deploy_unit_pick, pick_ground_tile_at, DeploySelection, PickScene, PickUnit, RosterPick,
};
use civ_renderer::battle::playback::{
    pin_frame_time, BattlePlayback, PlaybackOpts, SceneCall, PIN_FRAME_MS,
};
use civ_renderer::battle::siege_towers::tower_projectile_kind;
use civ_renderer::battle::siege_wall::{build_siege_wall_web_id, SiegeWallOpts};
use civ_renderer::battle::units::UnitGeo;
use civ_renderer::battle::units::{
    build_battle_scene_with_units_fort, dir_yaw, refresh_queued_order_visuals, unit_world_pos,
    update_deploy_placement_preview, update_order_preview, world_at_tile, BattleQueries,
    BattleScene3, BattleSide, DeployDrag, OrderUnit, PlacedUnit, PlayerOrder, PreviewState,
    SelectionRings, ORDER_COLOR_ATTACK, ORDER_COLOR_MOVE, ORDER_LINE_Y,
};
use civ_renderer::battle::view::{BattleView, Canvas};
use civ_renderer::gpu::{battle_batches, render_battle_field};
use civ_renderer::scene::{Material, MaterialKind, NodeKind};
use civ_renderer::view::battle_view_inputs;
use civ_view_model::battle::{
    BattleActionDto, BattleActionKindDto, BattleFrameDto, BattleFrameUnitDto, BattleFrameWallDto,
};
use serde_json::{json, Value};

/// The siege machines in motion (`battle_machines_*`).
#[path = "battle_machines.rs"]
mod machines;

/// One camera step: wheel `deltaY` (0 = none), held key, frames.
type Step = (f64, Option<&'static str>, u32);

/// One unit of a scene.
struct Soldier {
    id: u64,
    /// `Jednostka` of `units.json`.
    kind: &'static str,
    /// `bu.ownerColor`.
    color: u32,
    /// Fractions of the full bar.
    hp: f64,
    morale: f64,
    /// Projectiles left; `None` = as at the start of the battle.
    ammo: Option<u32>,
    /// `isArmyCommander`.
    commander: bool,
    /// `_moveDeployUnit` after the spawn.
    place: Option<(i32, i32)>,
}

const fn soldier(id: u64, kind: &'static str, color: u32, hp: f64, morale: f64) -> Soldier {
    Soldier {
        id,
        kind,
        color,
        hp,
        morale,
        ammo: None,
        commander: false,
        place: None,
    }
}

impl Soldier {
    const fn ammo(mut self, left: u32) -> Self {
        self.ammo = Some(left);
        self
    }
    const fn commander(mut self) -> Self {
        self.commander = true;
        self
    }
    const fn at(mut self, col: i32, row: i32) -> Self {
        self.place = Some((col, row));
        self
    }
}

/// What a unit begins to do at a moment of the virtual clock.
#[derive(Clone, Copy)]
enum Order {
    /// `_doMove(id, col, row)`: one tile.
    Move(u64, i32, i32),
    /// `_doMeleeAttack(attacker, target)`.
    Melee(u64, u64),
    /// `_doRangedAttack(attacker, target)`: one projectile.
    Shot(u64, u64),
    /// `_attackWallTile(catapult, wallRow)`: the catapult stone.
    Stone(u64, i32),
    /// `_attackGate(ram)`: the lunge of the battering ram at the gate.
    Ram(u64),
    /// `_fireOneTower` of the tower of wall row `row` at unit `target`
    /// (`TowerShot` of the engine). The web picks the target itself
    /// (`pickTowerTarget`); `target` is what the port is told, so a different
    /// pick shows up in the object comparison.
    Tower(i32, u64),
    /// `_destroyTowerAtRow(row)` (`TowerDestroyed`).
    TowerDown(i32),
    /// `_fireSiegeTowers()`: the shots of the engine's volley, each a
    /// [`Order::Tower`] at its frame.
    Volley,
}

/// `ru.playerOrder` of a unit.
#[derive(Clone, Copy)]
enum Command {
    /// `{ type: 'move', col, row }`.
    Move(i32, i32),
    /// `{ type: 'attack', targetId }`.
    Attack(u64),
    /// `{ type: 'attackMove', col, row }`.
    AttackMove(i32, i32),
}

/// What the pointer rests on: a free tile, or the tile of an enemy.
#[derive(Clone, Copy)]
enum Hover {
    Tile(i32, i32),
    Enemy(u64),
}

/// The orders of the player, given after the camera moved.
struct Commands {
    /// `(unit, order, queued with Ctrl/Shift)`.
    list: &'static [(u64, Command, bool)],
    /// `_selectedUnits` in insertion order (only matters with a pointer).
    selected: &'static [u64],
    hover: Option<Hover>,
    /// `_moveDestinationsForSelection` of the hovered tile; the page computes
    /// its own and the comparison of the objects checks these.
    destinations: &'static [(u64, i32, i32)],
}

/// No orders.
const CALM: Commands = Commands {
    list: &[],
    selected: &[],
    hover: None,
    destinations: &[],
};

struct Board {
    name: &'static str,
    /// Window in CSS px.
    css: (u32, u32),
    /// `opts.teren` (the seed) and `opts.worldTerrain` (`baza`, `las`, `rzeka`).
    teren: &'static str,
    world: (&'static str, bool, bool),
    /// `opts.siege`: `defCiv` and `builtBuildingIds`.
    siege: Option<(&'static str, &'static str)>,
    deploy: bool,
    script: &'static [Step],
    /// `opts.attacker`, `opts.defender` and `opts.deployPlayerSide`.
    atk: &'static [Soldier],
    def: &'static [Soldier],
    player: &'static str,
    /// Orders with their start (whole frames of 16 ms), and the moment shown.
    orders: &'static [(f64, Order)],
    now: f64,
    /// Orders of the player that draw arrows.
    commands: Commands,
    /// What falls after the camera has arrived, in this order.
    breach: &'static [Breach],
    /// What the player does in the deploy phase after the camera has arrived.
    acts: &'static [Act],
    /// Row of the ROIs of the border lines (deploy scenes).
    border_row: i32,
}

/// One thing the player does on the canvas in the deploy phase.
#[derive(Debug, Clone, Copy)]
enum Act {
    /// Ctrl + left click on the unit (multi selection).
    Pick(u64),
    /// The cursor moves over this cell.
    Hover(i32, i32),
    /// Left button held from one cell to another (not released). `layout`
    /// is what `_computeDeployGhostLayout` gives for the selected units (the
    /// formation logic is not a renderer part); the page compares its own.
    Drag {
        from: (i32, i32),
        to: (i32, i32),
        layout: &'static [(u64, i32, i32)],
    },
}

/// A part of the fortification that falls.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Breach {
    /// `_breachWallTile(row)`: a wall or palisade tile.
    Tile(i32),
    /// `_breachGate()`.
    Gate,
}

/// What one [`Breach`] did to the scene of the port.
struct Fallen {
    kind: Breach,
    /// Nodes with `visible` turned off: wall segments, the tower, the gate.
    hidden: Vec<usize>,
    /// Nodes the breach appended: the rubble.
    added: Vec<usize>,
}

/// The camera of the tower scenes: the wall from the field side, near the gate.
const TOWERS_SCRIPT: &[Step] = &[
    (-1500.0, None, 80),
    (0.0, Some("KeyD"), 24),
    (0.0, Some("KeyW"), 6),
];

/// Name prefix of the tower scenes: their ROIs are [`tower_rois`].
const TOWERS_PREFIX: &str = "battle_towers_";

/// Name prefix of the siege machine scenes ([`machines`]). Their stones have the
/// ROIs of [`machines::Machines`]; the catapult stone of another board is one of
/// the [`Flight`]s.
const MACHINES_PREFIX: &str = "battle_machines_";

/// Name prefix of the battle scenes (`run.sh` picks the web bundle by it).
pub const PREFIX: &str = "battle_";

/// The board without units.
const EMPTY: Board = Board {
    name: "",
    css: (1280, 800),
    teren: "Laka",
    world: ("laka", false, false),
    siege: None,
    deploy: false,
    script: &[],
    atk: &[],
    def: &[],
    player: "atk",
    orders: &[],
    now: 0.0,
    commands: CALM,
    breach: &[],
    acts: &[],
    border_row: PLAY_MID_ROW - 3,
};

/// The camera of the breach scenes: the wall from the field side, at the gate.
const BREACH_SCRIPT: &[Step] = &[
    (-1500.0, None, 80),
    (0.0, Some("KeyA"), 6),
    (0.0, Some("KeyS"), 4),
];

/// Two mirrored pairs about the middle of the wall, 74 / 81 and 73 / 82 (74 and
/// 82 carry a tower): the web opens the hole of one tile where the rubble of
/// the other falls (`rotation.y = PI / 2` of the wall group,
/// `battleScene.ts:4095`), so every heap lies in a hole.
const BREACH_ROWS: &[Breach] = &[
    Breach::Tile(74),
    Breach::Tile(81),
    Breach::Tile(73),
    Breach::Tile(82),
];

/// Owner colours of the units; not the two side colours (`sideColor`).
const GOLD: u32 = 0x00ff_d54a;
const GREEN: u32 = 0x0030_9050;

const BOARDS: [Board; 25] = [
    // The start camera of the web, without any input (13 px per tile).
    Board {
        name: "battle_field",
        css: (1920, 1200),
        teren: "Laka",
        world: ("laka", true, true),
        siege: None,
        deploy: false,
        script: &[],
        ..EMPTY
    },
    Board {
        name: "battle_desert",
        css: (1280, 800),
        teren: "Pustynia",
        world: ("pustynia", false, false),
        siege: None,
        deploy: false,
        script: &[(-1800.0, None, 60)],
        ..EMPTY
    },
    // The phase before the storm: wall, gate, towers, city and deploy zone. `A`
    // moves the board to the right, so the camera sees the front of the wall:
    // with the wall in the middle a tower hides the portcullis.
    Board {
        name: "battle_siege",
        css: (1280, 800),
        teren: "Laka",
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        deploy: true,
        script: &[
            (-1300.0, None, 60),
            (0.0, Some("KeyA"), 8),
            (0.0, Some("KeyW"), 4),
        ],
        ..EMPTY
    },
    // The board of `battle_field` close up: grass, pebbles, bushes.
    Board {
        name: "battle_field_near",
        css: (1280, 800),
        teren: "Laka",
        world: ("laka", true, true),
        siege: None,
        deploy: false,
        script: &[(-2100.0, None, 70)],
        ..EMPTY
    },
    // Units at rest: both sides, every bar from full to almost empty, a shooter
    // without ammunition, the commander.
    Board {
        name: "battle_units",
        css: (1920, 1200),
        world: ("laka", true, true),
        script: &[(-2050.0, None, 80)],
        atk: &[
            soldier(11, "Falanga", GOLD, 1.0, 1.0),
            soldier(12, "Hastati", GOLD, 0.55, 0.5).ammo(1),
            soldier(13, "Wojownik z toporem", GOLD, 0.25, 0.8).commander(), // i18n-allow: units.json type
            soldier(14, "Łucznik", GOLD, 0.8, 0.3).ammo(0), // i18n-allow: units.json type
            soldier(15, "Rydwan konny", GOLD, 0.65, 1.0),   // i18n-allow: units.json type
            soldier(16, "Katapulta", GOLD, 0.9, 0.6),       // i18n-allow: units.json type
        ],
        def: &[
            soldier(21, "Włócznik", GREEN, 0.05, 0.05), // i18n-allow: units.json type
            soldier(22, "Wojownik z maczugą (Chaska)", GREEN, 0.35, 1.0), // i18n-allow: units.json type
            soldier(23, "Berserker germański", GREEN, 1.0, 0.65), // i18n-allow: units.json type
            soldier(24, "Procarz", GREEN, 0.5, 0.15),             // i18n-allow: units.json type
            soldier(25, "Oszczepnik", GREEN, 0.95, 0.9).ammo(1),  // i18n-allow: units.json type
            soldier(26, "Konnica", GREEN, 0.3, 0.4),              // i18n-allow: units.json type
        ],
        ..EMPTY
    },
    // The storm: defenders on the wall walk beside the gate and one behind the
    // wall, attackers in front of it.
    Board {
        name: "battle_units_siege",
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: &[
            (-2050.0, None, 80),
            (0.0, Some("KeyD"), 62),
            (0.0, Some("KeyS"), 26),
        ],
        atk: &[
            soldier(11, "Taran", GOLD, 0.6, 1.0).at(38, 82),
            soldier(12, "Łucznik", GOLD, 0.7, 0.4).ammo(5).at(36, 81), // i18n-allow: units.json type
            soldier(13, "Hastati", GOLD, 0.2, 0.9).at(35, 79),
        ],
        def: &[
            soldier(21, "Hastati", GREEN, 0.5, 0.5),
            soldier(22, "Triari", GREEN, 0.5, 0.5),
            soldier(23, "Wojownik", GREEN, 0.9, 0.2), // i18n-allow: units.json type
            soldier(24, "Falanga", GREEN, 0.45, 0.8),
            soldier(25, "Łucznik", GREEN, 1.0, 0.6).ammo(3), // i18n-allow: units.json type
            soldier(26, "Procarz", GREEN, 0.5, 0.5),         // i18n-allow: units.json type
            soldier(27, "Oszczepnik", GREEN, 0.5, 0.5),      // i18n-allow: units.json type
            soldier(28, "Katapulta", GREEN, 0.15, 1.0),      // i18n-allow: units.json type
            soldier(29, "Konnica", GREEN, 0.75, 0.55).at(43, 81), // i18n-allow: units.json type
        ],
        ..EMPTY
    },
    // Steps on hilly ground, 32-160 ms into them: up onto a hill, from hill to
    // hill, on the flat; 14 has turned to the side.
    Board {
        name: "battle_units_move",
        css: (1920, 1200),
        world: ("wzgorza", false, false),
        script: &[(-2550.0, None, 80)],
        atk: &[
            soldier(11, "Włócznik", GOLD, 1.0, 0.7), // i18n-allow: units.json type
            soldier(12, "Hastati", GOLD, 0.6, 1.0),
            soldier(13, "Gaesatae", GOLD, 0.4, 0.3),
            soldier(14, "Konnica", GOLD, 0.8, 0.9), // i18n-allow: units.json type
        ],
        def: &[
            soldier(21, "Falanga", GREEN, 0.7, 0.6),
            soldier(22, "Wojownik z mieczem i tarczą", GREEN, 0.3, 1.0), // i18n-allow: units.json type
            soldier(23, "Łucznik nubijski", GREEN, 0.9, 0.4).ammo(9), // i18n-allow: units.json type
        ],
        orders: &[
            (0.0, Order::Move(21, 35, 76)),
            (0.0, Order::Move(14, 32, 75)),
            (240.0, Order::Move(21, 34, 76)),
            (240.0, Order::Move(14, 33, 75)),
            (432.0, Order::Move(22, 35, 77)),
            (480.0, Order::Move(14, 34, 75)),
            (480.0, Order::Move(11, 32, 76)),
            (512.0, Order::Move(23, 37, 78)),
            (560.0, Order::Move(13, 31, 79)),
        ],
        now: 592.0,
        ..EMPTY
    },
    // Blows after the walk to the enemy: going out (48 and 112 ms, one of them to
    // the side) and coming back (144 ms). The player defends here.
    Board {
        name: "battle_units_attack",
        css: (1920, 1200),
        world: ("rownina", false, false),
        script: &[(-2550.0, None, 80)],
        atk: &[
            soldier(11, "Falanga", GOLD, 0.8, 0.9),
            soldier(12, "Hastati", GOLD, 0.4, 0.6),
            soldier(13, "Triari", GOLD, 1.0, 0.2),
        ],
        def: &[
            soldier(21, "Impi", GREEN, 0.6, 1.0),
            soldier(22, "Wojownik z mieczem i tarczą", GREEN, 0.9, 0.5), // i18n-allow: units.json type
            soldier(23, "Rydwan egipski", GREEN, 0.5, 0.75).ammo(4), // i18n-allow: units.json type
        ],
        player: "def",
        orders: &[
            (0.0, Order::Move(11, 32, 76)),
            (0.0, Order::Move(12, 32, 77)),
            (0.0, Order::Move(21, 35, 76)),
            (0.0, Order::Move(22, 35, 77)),
            (0.0, Order::Move(23, 35, 75)),
            (240.0, Order::Move(11, 33, 76)),
            (240.0, Order::Move(12, 33, 77)),
            (240.0, Order::Move(23, 34, 75)),
            (480.0, Order::Move(11, 34, 76)),
            (480.0, Order::Move(12, 34, 77)),
            (720.0, Order::Melee(22, 12)),
            (752.0, Order::Melee(11, 21)),
            (816.0, Order::Melee(23, 11)),
        ],
        now: 864.0,
        ..EMPTY
    },
    // Four tiles of the stone wall fall, two of them under a tower.
    Board {
        name: "battle_breach_wall",
        css: (2400, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: BREACH_SCRIPT,
        breach: BREACH_ROWS,
        ..EMPTY
    },
    // The gate of the stone wall is broken.
    Board {
        name: "battle_breach_gate",
        css: (2400, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: BREACH_SCRIPT,
        breach: &[Breach::Gate],
        ..EMPTY
    },
    // The palisade: the same four tiles and the gate.
    Board {
        name: "battle_breach_palisade",
        css: (2400, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "palisada")),
        script: BREACH_SCRIPT,
        breach: &[
            Breach::Tile(74),
            Breach::Tile(81),
            Breach::Tile(73),
            Breach::Tile(82),
            Breach::Gate,
        ],
        ..EMPTY
    },
    SHOTS,
    SHOTS_SIEGE,
    // Order arrows at rest (`_refreshQueuedOrderVisuals`): move, attack and
    // attack-move, each given at once and queued (Ctrl/Shift), and a one-tile
    // arrow (short head).
    Board {
        name: "battle_orders",
        css: (1920, 1200),
        world: ("rownina", false, false),
        script: &[(-1900.0, None, 80)],
        atk: &[
            soldier(11, "Falanga", GOLD, 1.0, 1.0).at(28, 73),
            soldier(12, "Hastati", GOLD, 1.0, 1.0).at(28, 75),
            soldier(13, "Triari", GOLD, 1.0, 1.0).at(28, 77),
            soldier(14, "Procarz", GOLD, 1.0, 1.0).at(28, 79),
            soldier(15, "Konnica", GOLD, 1.0, 1.0).at(28, 81),
            soldier(16, "Falanga", GOLD, 1.0, 1.0).at(36, 73),
            soldier(17, "Hastati", GOLD, 1.0, 1.0).at(36, 78),
        ],
        def: &[
            soldier(21, "Impi", GREEN, 1.0, 1.0).at(36, 75),
            soldier(22, "Oszczepnik", GREEN, 1.0, 1.0).at(36, 81),
        ],
        commands: Commands {
            list: &[
                (11, Command::Move(34, 73), false),
                (12, Command::Attack(21), false),
                (13, Command::AttackMove(34, 77), false),
                (14, Command::Move(34, 79), true),
                (15, Command::Attack(22), true),
                (16, Command::AttackMove(36, 70), true),
                (17, Command::Move(37, 78), false),
            ],
            ..CALM
        },
        ..EMPTY
    },
    // The preview of a move (`_updateOrderPreview` over a free tile) on top of
    // the arrows at rest. Unit 11 already has an attack-move to the tile the
    // preview shows, so the two arrows lie exactly on each other (red under the
    // blue preview); 12 marches one row further, 13 has no order, 14 is queued
    // and not selected. The move ghosts are drawn too. (Blue exactly on blue is
    // in tests/battle_order_arrows.rs only: one arrow less there is within the
    // thresholds.)
    Board {
        name: "battle_orders_preview",
        css: (1920, 1200),
        world: ("rownina", false, false),
        script: &[(-1900.0, None, 80)],
        atk: &[
            soldier(11, "Falanga", GOLD, 1.0, 1.0).at(28, 74),
            soldier(12, "Hastati", GOLD, 1.0, 1.0).at(28, 76),
            soldier(13, "Triari", GOLD, 1.0, 1.0).at(28, 78),
            soldier(14, "Procarz", GOLD, 1.0, 1.0).at(28, 80),
        ],
        def: &[soldier(21, "Impi", GREEN, 1.0, 1.0).at(37, 72)],
        commands: Commands {
            list: &[
                (11, Command::AttackMove(34, 74), false),
                (12, Command::Move(34, 77), false),
                (14, Command::Move(34, 80), true),
            ],
            selected: &[11, 12, 13],
            hover: Some(Hover::Tile(34, 76)),
            destinations: &[(11, 34, 74), (12, 34, 76), (13, 34, 78)],
        },
        ..EMPTY
    },
    // The preview of an attack (the pointer over an enemy): 11 marches to the
    // tile of that enemy (blue under the red preview), 12 attacks it already
    // (red under red), 13 has no order.
    Board {
        name: "battle_orders_target",
        css: (1920, 1200),
        world: ("rownina", false, false),
        script: &[(-1900.0, None, 80)],
        atk: &[
            soldier(11, "Falanga", GOLD, 1.0, 1.0).at(28, 73),
            soldier(12, "Hastati", GOLD, 1.0, 1.0).at(28, 79),
            soldier(13, "Triari", GOLD, 1.0, 1.0).at(28, 76),
        ],
        def: &[soldier(21, "Impi", GREEN, 1.0, 1.0).at(36, 76)],
        commands: Commands {
            list: &[
                (11, Command::Move(36, 76), false),
                (12, Command::Attack(21), false),
            ],
            selected: &[11, 12, 13],
            hover: Some(Hover::Enemy(21)),
            ..CALM
        },
        ..EMPTY
    },
    // The wall towers as the siege starts: stone towers on the city wall.
    Board {
        name: "battle_towers_stone",
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: TOWERS_SCRIPT,
        ..EMPTY
    },
    // The same on the palisade: wooden towers.
    Board {
        name: "battle_towers_palisade",
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "palisada")),
        script: TOWERS_SCRIPT,
        ..EMPTY
    },
    // Two towers broken on a standing wall; the towers between them stay.
    Board {
        name: "battle_towers_destroyed",
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: TOWERS_SCRIPT,
        orders: &[(0.0, Order::TowerDown(70)), (0.0, Order::TowerDown(78))],
        ..EMPTY
    },
    // The volley: attackers two tiles in front of three towers, one tower
    // broken before it (its stagger slot is gone). Every tower of the wall takes
    // a slot of 180 ms, so the towers of rows 70 and 74 shoot at 2880 and 3072 ms
    // of the clock; at 3200 both javelins are in flight and no blow has landed.
    Board {
        name: "battle_towers_volley",
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: TOWERS_SCRIPT,
        atk: &[
            soldier(11, "Falanga", GOLD, 1.0, 1.0).at(38, 70),
            soldier(12, "Falanga", GOLD, 1.0, 1.0).at(38, 74),
            soldier(13, "Falanga", GOLD, 1.0, 1.0).at(38, 78),
        ],
        def: &[soldier(21, "Falanga", GREEN, 1.0, 1.0).at(43, 76)],
        orders: &[(0.0, Order::TowerDown(66)), (0.0, Order::Volley)],
        now: 3200.0,
        ..EMPTY
    },
    DEPLOY,
    DEPLOY_HOVER,
    DEPLOY_BLOCKED,
    DEPLOY_DRAG,
    DEPLOY_DEF,
];

/// The camera of the deploy scenes: close to the line between the two zones.
const DEPLOY_SCRIPT: &[Step] = &[(-2050.0, None, 80)];

/// One horseman, one swordsman and one archer a side: the web groups two units
/// of one kind by itself (`_autoGroupDeployByKind`), and the group frames are
/// not part of this scene.
const DEPLOY_ATK: &[Soldier] = &[
    soldier(11, "Konnica", GOLD, 1.0, 1.0).at(30, 75), // i18n-allow: units.json type
    soldier(12, "Hastati", GOLD, 0.8, 0.9).at(31, 78),
    soldier(13, "Łucznik", GOLD, 0.9, 0.7).at(29, 80), // i18n-allow: units.json type
];
const DEPLOY_DEF_ARMY: &[Soldier] = &[
    soldier(21, "Konnica", GREEN, 1.0, 1.0).at(36, 76), // i18n-allow: units.json type
    soldier(22, "Hastati", GREEN, 0.7, 0.8).at(35, 78),
    soldier(23, "Łucznik", GREEN, 0.6, 0.9).at(37, 80), // i18n-allow: units.json type
];

/// The deploy phase of the attacker, nothing selected: both zones and the line.
const DEPLOY: Board = Board {
    name: "battle_deploy",
    css: (1920, 1200),
    world: ("rownina", false, false),
    deploy: true,
    script: DEPLOY_SCRIPT,
    atk: DEPLOY_ATK,
    def: DEPLOY_DEF_ARMY,
    ..EMPTY
};

/// One unit selected, the cursor over a free cell of the zone.
const DEPLOY_HOVER: Board = Board {
    name: "battle_deploy_hover",
    acts: &[Act::Pick(12), Act::Hover(28, 77)],
    ..DEPLOY
};

/// One unit selected, the cursor over a cell another unit stands on.
const DEPLOY_BLOCKED: Board = Board {
    name: "battle_deploy_blocked",
    acts: &[Act::Pick(12), Act::Hover(30, 75)],
    ..DEPLOY
};

/// Two units dragged into a line on hilly ground; the third stands in its way.
const DEPLOY_DRAG: Board = Board {
    name: "battle_deploy_drag",
    world: ("wzgorza", false, false),
    // Between two hills.
    border_row: PLAY_MID_ROW,
    acts: &[
        Act::Pick(11),
        Act::Pick(12),
        Act::Drag {
            from: (28, 76),
            to: (29, 80),
            layout: &[(11, 29, 80), (12, 29, 78)],
        },
    ],
    ..DEPLOY
};

/// The defender deploys: the zones mirrored, a ghost on the right half.
const DEPLOY_DEF: Board = Board {
    name: "battle_deploy_def",
    player: "def",
    acts: &[Act::Pick(22), Act::Hover(38, 77)],
    ..DEPLOY
};

/// Every projectile of `_doRangedAttack` in flight at once, each at its own
/// progress: an arrow (bow), a javelin, a pilum (Hastati), a sling stone and the
/// shot of a siege machine at a unit (the pin draws it as an arrow). Hilly
/// ground, so some flights are pitched.
const SHOTS: Board = Board {
    name: "battle_shots",
    css: (1920, 1200),
    world: ("wzgorza", false, false),
    script: &[(-2550.0, None, 80)],
    atk: &[
        soldier(11, "Łucznik", GOLD, 1.0, 1.0).at(30, 75), // i18n-allow: units.json type
        soldier(12, "Oszczepnik", GOLD, 1.0, 1.0).at(37, 76), // i18n-allow: units.json type
        soldier(13, "Hastati", GOLD, 1.0, 1.0).at(30, 78),
        soldier(14, "Procarz", GOLD, 1.0, 1.0).at(33, 73), // i18n-allow: units.json type
        soldier(15, "Katapulta", GOLD, 1.0, 1.0).at(37, 79), // i18n-allow: units.json type
    ],
    def: &[
        soldier(21, "Falanga", GREEN, 1.0, 1.0).at(35, 75),
        soldier(22, "Falanga", GREEN, 1.0, 1.0).at(32, 77),
        soldier(23, "Falanga", GREEN, 1.0, 1.0).at(34, 79),
        soldier(24, "Falanga", GREEN, 1.0, 1.0).at(33, 80),
        soldier(25, "Falanga", GREEN, 1.0, 1.0).at(33, 78),
    ],
    orders: &[
        (0.0, Order::Shot(11, 21)),
        (16.0, Order::Shot(12, 22)),
        (48.0, Order::Shot(13, 23)),
        (64.0, Order::Shot(14, 24)),
        (96.0, Order::Shot(15, 25)),
    ],
    now: 192.0,
    ..EMPTY
};

/// The siege: the catapult stone at a wall tile and the shot of a wall tower
/// (the javelin of the strongest ranged unit of the era, from the tower top).
const SHOTS_SIEGE: Board = Board {
    name: "battle_shots_siege",
    css: (1920, 1200),
    world: ("rownina", false, false),
    siege: Some(("rzym", "mury_kamienne")),
    script: &[
        (-1800.0, None, 70),
        (0.0, Some("KeyD"), 40),
        (0.0, Some("KeyS"), 26),
    ],
    atk: &[
        soldier(11, "Łucznik", GOLD, 1.0, 1.0).at(38, 82), // i18n-allow: units.json type
        soldier(12, "Katapulta", GOLD, 1.0, 1.0).at(36, 84), // i18n-allow: units.json type
    ],
    def: &[soldier(21, "Łucznik", GREEN, 1.0, 1.0).at(43, 76)], // i18n-allow: units.json type
    orders: &[(0.0, Order::Stone(12, 80)), (128.0, Order::Tower(82, 11))],
    now: 320.0,
    ..EMPTY
};

/// One drawn arrow of the scene.
struct Arrow {
    /// `order@<unit>` (at rest) or `preview@<unit>`.
    label: String,
    /// The group of the arrow (shaft, then cone).
    group: usize,
    from: [f64; 3],
    to: [f64; 3],
}

/// The unit as the order functions read it.
fn order_unit(s: &BattleScene3, u: &PlacedUnit, order: PlayerOrder) -> OrderUnit {
    let at = s.field.field.scene.nodes[u.group].position;
    OrderUnit {
        id: u.spawn.id.clone(),
        side: u.spawn.side,
        col: u.col,
        row: u.row,
        x: at.x,
        z: at.z,
        dead: false,
        removed: false,
        routed: false,
        group_id: None,
        formation_offset: None,
        order,
    }
}

/// The lookups of `_updateOrderPreview` and of the deploy overlays
/// (`_findPlayerUnit`, `occByKey`, `_inDeployPlayerZone`, `_isDeployCellOk`)
/// for units without groups; `destinations` and `layout` stand in the place of
/// the formation logic.
struct Lookups<'a> {
    grid: &'a civ_renderer::battle::field::TerrainGrid,
    side: BattleSide,
    units: &'a [OrderUnit],
    destinations: &'a [(u64, i32, i32)],
    layout: &'a [(u64, i32, i32)],
}

/// `(unit, col, row)` with the ids as the queries give them.
fn placed(list: &[(u64, i32, i32)]) -> Vec<(String, i32, i32)> {
    list.iter()
        .map(|&(id, c, r)| (id.to_string(), c, r))
        .collect()
}

impl BattleQueries for Lookups<'_> {
    fn player_unit(&self, id: &str) -> Option<&OrderUnit> {
        self.units
            .iter()
            .find(|u| u.id == id && u.side == self.side)
    }
    fn occupant(&self, col: i32, row: i32) -> Option<&OrderUnit> {
        self.units.iter().find(|u| (u.col, u.row) == (col, row))
    }
    fn passable_for(&self, _unit: Option<&OrderUnit>, col: i32, row: i32) -> bool {
        self.grid.passable(col, row)
    }
    fn group_members(&self, _gid: &str) -> Vec<String> {
        Vec::new()
    }
    fn move_destinations(&self, _col: i32, _row: i32) -> Vec<(String, i32, i32)> {
        placed(self.destinations)
    }
    fn in_deploy_player_zone(&self, col: i32, row: i32) -> bool {
        let cols = match self.side {
            BattleSide::Atk => PLAY_COL0..=DEPLOY_MID_COL - 1,
            BattleSide::Def => DEPLOY_DEF_MIN_COL..=PLAY_COL1,
        };
        cols.contains(&col) && (PLAY_ROW0..=PLAY_ROW1).contains(&row)
    }
    fn deploy_placement_layout(
        &self,
        units: &[&OrderUnit],
        col: i32,
        row: i32,
    ) -> Vec<(String, i32, i32)> {
        // One unit goes to the cell itself (`_computeDeployPlacementLayout`).
        assert_eq!(units.len(), 1, "hover with one selected unit");
        vec![(units[0].id.clone(), col, row)]
    }
    fn deploy_ghost_layout(
        &self,
        _units: &[&OrderUnit],
        _drag: DeployDrag,
    ) -> Vec<(String, i32, i32)> {
        placed(self.layout)
    }
    fn deploy_cell_ok(&self, col: i32, row: i32, skip: &[String]) -> bool {
        self.in_deploy_player_zone(col, row)
            && self.grid.passable(col, row)
            && self.occupant(col, row).is_none_or(|o| skip.contains(&o.id))
    }
}

/// Gives the orders of the board to the scene, like the page does to the class;
/// returns the arrows drawn. `WEB_COMPARE_BATTLE=order-reversed` makes the
/// preview before the arrows at rest (the creation order of three.js, which
/// decides which of two arrows on each other is on top).
fn give_orders(b: &Board, s: &mut BattleScene3) -> Vec<Arrow> {
    let c = &b.commands;
    if c.list.is_empty() {
        return Vec::new();
    }
    let player = if b.player == "atk" {
        BattleSide::Atk
    } else {
        BattleSide::Def
    };
    let find = |n: u64| c.list.iter().find(|(id, ..)| *id == n);
    let all: Vec<&PlacedUnit> = s.atk.iter().chain(&s.def).collect();
    let units: Vec<OrderUnit> = all
        .iter()
        .map(|u| {
            let n = u.spawn.id.parse::<u64>().expect("id");
            let order = match find(n).map(|o| o.1) {
                Some(Command::Move(col, row)) => PlayerOrder::Move { col, row },
                Some(Command::AttackMove(col, row)) => PlayerOrder::AttackMove { col, row },
                Some(Command::Attack(t)) => PlayerOrder::Attack {
                    target: t.to_string(),
                },
                None => PlayerOrder::None,
            };
            order_unit(s, u, order)
        })
        .collect();
    let (roster, enemies): (Vec<OrderUnit>, Vec<OrderUnit>) =
        units.iter().cloned().partition(|u| u.side == player);
    let mut queued = QueuedOrders::new();
    for &(id, _, later) in c.list {
        if later {
            queued.add(&id.to_string());
        }
    }
    let hover = c.hover.map(|h| match h {
        Hover::Tile(col, row) => (None, (col, row)),
        Hover::Enemy(n) => {
            let u = units.iter().find(|u| u.id == n.to_string()).expect("enemy");
            (Some(u.clone()), (u.col, u.row))
        }
    });
    let grid = s.field.grid.clone();
    let mut layer = s.orders.clone();
    let rest = |s: &mut BattleScene3, layer: &mut civ_renderer::battle::units::OrderLayer| {
        refresh_queued_order_visuals(
            &mut s.field.field.scene,
            layer,
            &grid,
            true,
            &roster,
            &enemies,
            queued.ids(),
        );
    };
    let preview = |s: &mut BattleScene3, layer: &civ_renderer::battle::units::OrderLayer| {
        let Some((hover_unit, tile)) = hover.clone() else {
            return;
        };
        // `_startBattle` has made the ghost layer (`battleScene.ts:3591`).
        s.field.field.init_deploy_ghost_layer();
        let q = Lookups {
            grid: &grid,
            side: player,
            units: &units,
            destinations: c.destinations,
            layout: &[],
        };
        let st = PreviewState {
            deploy_phase: false,
            drag: None,
            manual_input_active: true,
            selected: c.selected.iter().map(u64::to_string).collect(),
            player_side: player,
            hover_unit,
            tile: Some(tile),
        };
        update_order_preview(&mut s.field.field, layer, &grid, &q, &st);
    };
    if negative().as_deref() == Some("order-reversed") {
        preview(s, &layer);
        rest(s, &mut layer);
    } else {
        rest(s, &mut layer);
        preview(s, &layer);
    }
    s.orders = layer.clone();
    // The arrows in the order of their lists: the player's roster with an order
    // on a live target, then the selection.
    let at = |u: &OrderUnit| {
        let p = unit_world_pos(&grid, u);
        [p.x, p.y, p.z]
    };
    let tile = |col: i32, row: i32| {
        let p = world_at_tile(&grid, col, row);
        [p.x, p.y, p.z]
    };
    let unit = |id: &str| units.iter().find(|u| u.id == id).expect("unit");
    let ordered = roster.iter().filter(|u| u.order != PlayerOrder::None);
    let mut out: Vec<Arrow> = layer
        .queued
        .iter()
        .zip(ordered)
        .map(|(&group, u)| Arrow {
            label: format!("order@{}", u.id),
            group,
            from: at(u),
            to: match &u.order {
                PlayerOrder::Move { col, row } | PlayerOrder::AttackMove { col, row } => {
                    tile(*col, *row)
                }
                PlayerOrder::Attack { target } => at(unit(target)),
                PlayerOrder::None => unreachable!("filtered"),
            },
        })
        .collect();
    assert_eq!(out.len(), layer.queued.len(), "arrows at rest");
    let previews = &s.field.field.scene.nodes[layer.preview].children;
    let selected = c.selected.iter().map(u64::to_string);
    out.extend(previews.iter().zip(selected).map(|(&group, id)| {
        let (hover_unit, _) = hover.as_ref().expect("preview without pointer");
        let to = match hover_unit {
            Some(h) => at(h),
            None => {
                let d = c.destinations.iter().find(|d| d.0.to_string() == id);
                let d = d.expect("destination");
                tile(d.1, d.2)
            }
        };
        Arrow {
            label: format!("preview@{id}"),
            group,
            from: at(unit(&id)),
            to,
        }
    }));
    out
}

/// The orders of the board for the page, the pointer in CSS px.
fn orders_json(b: &Board, s: &BattleScene3, view: &BattleView, canvas: &Canvas) -> Value {
    let list: Vec<Value> = b
        .commands
        .list
        .iter()
        .map(|&(id, order, queued)| {
            let mut v = match order {
                Command::Move(col, row) => json!({ "type": "move", "col": col, "row": row }),
                Command::AttackMove(col, row) => {
                    json!({ "type": "attackMove", "col": col, "row": row })
                }
                Command::Attack(target) => json!({ "type": "attack", "target": target }),
            };
            v["id"] = id.into();
            v["queued"] = queued.into();
            v
        })
        .collect();
    let mut out = json!({ "list": list, "selected": b.commands.selected });
    if let Some(h) = b.commands.hover {
        let (col, row) = match h {
            Hover::Tile(col, row) => (col, row),
            Hover::Enemy(n) => {
                let all = s.atk.iter().chain(&s.def);
                let u = all.into_iter().find(|u| u.spawn.id == n.to_string());
                let u = u.expect("enemy");
                (u.col, u.row)
            }
        };
        let (x, z) = cell_to_world(f64::from(col), f64::from(row));
        let y = tile_top_y(&s.field.grid, col, row) + ORDER_LINE_Y;
        out["pointer"] = json!(pixel(view, canvas, [x, y, z]));
    }
    out
}

/// The shaft and the head of every arrow, by name.
fn arrow_nodes(s: &BattleScene3, arrows: &[Arrow]) -> Vec<(String, usize)> {
    let scene = &s.field.field.scene;
    arrows
        .iter()
        .flat_map(|a| {
            scene.nodes[a.group]
                .children
                .iter()
                .map(move |&n| (a.label.clone(), n))
        })
        .collect()
}

/// The order arrows in the order the renderer draws them: colour, opacity and
/// sort point of each mesh (`arrowDraw` of `battle_entry.ts`).
fn arrow_draw(
    s: &BattleScene3,
    batches: &[civ_renderer::gpu::MeshBatch],
    arrows: &[Arrow],
    css: (u32, u32),
) -> Vec<Value> {
    let nodes: Vec<usize> = arrow_nodes(s, arrows).into_iter().map(|(_, n)| n).collect();
    let (world, projection) = s.field.camera.view_matrices(css.0, css.1);
    let scene = &s.field.field.scene;
    draw_order(batches, &sort_view_proj(&world, &projection))
        .into_iter()
        .filter_map(|i| {
            let b = &batches[i];
            let n: usize = b.label.rsplit('#').next()?.parse().ok()?;
            if !nodes.contains(&n) {
                return None;
            }
            let m = scene.material_of(n).expect("material");
            let c = b.sort_center.unwrap_or([0.0; 3]);
            let at = |r: usize| {
                let e = &b.matrices[0];
                f64::from(e[r]) * c[0]
                    + f64::from(e[4 + r]) * c[1]
                    + f64::from(e[8 + r]) * c[2]
                    + f64::from(e[12 + r])
            };
            let colour = format!("{:06x}", m.color.expect("colour").to_hex());
            Some(json!([colour, m.opacity, at(0), at(1), at(2)]))
        })
        .collect()
}

/// The ROIs of the arrows, two SSIM windows each way (16 x 16 px) inside the
/// arrow: the shaft past its middle (`:shaft`) and the head (`:head`). A head
/// under more than one other layer (the heads of other arrows at the same tip,
/// a move ghost at the `ghosts` tiles) gets no ROI: one arrow less there stays
/// within the thresholds; its shaft shows it.
fn arrow_rois(
    view: &BattleView,
    canvas: &Canvas,
    css: (u32, u32),
    arrows: &[Arrow],
    ghosts: &[(f64, f64)],
) -> Vec<Value> {
    let spot = |label: String, p: [f64; 3]| {
        let [x, y] = pixel(view, canvas, p);
        windows(&label, [x - 7.0, y - 7.0, x + 7.0, y + 7.0], css)
    };
    let mut out = Vec::new();
    for a in arrows {
        let (dx, dz) = (a.to[0] - a.from[0], a.to[2] - a.from[2]);
        let len = dx.hypot(dz);
        let along = |t: f64, y: f64| [a.from[0] + dx * t, y, a.from[2] + dz * t];
        let top = a.from[1] + 0.025;
        out.push(spot(format!("{}:shaft", a.label), along(0.55, top)));
        let at_tip = |x: f64, z: f64| (x - a.to[0]).hypot(z - a.to[2]) < 0.5;
        let heads = arrows.iter().filter(|b| at_tip(b.to[0], b.to[2])).count();
        if heads + ghosts.iter().filter(|g| at_tip(g.0, g.1)).count() <= 2 {
            // Behind the tip, where the cone is wide.
            let head = f64::min(0.48, len * 0.24);
            out.push(spot(
                format!("{}:head", a.label),
                along(1.0 - 0.3 * head / len, a.from[1]),
            ));
        }
    }
    out
}

/// `WEB_COMPARE_BATTLE=<name>`: a wrong setting of the Rust frame only.
const NEGATIVE_ENV: &str = "WEB_COMPARE_BATTLE";

/// [`BattleScene3`] of the board, through the DTO of the window.
fn build(b: &Board) -> (BattleScene3, Value, Vec<Flight>, BattlePlayback) {
    let mut world = json!({ "baza": b.world.0 });
    for (key, on) in [("las", b.world.1), ("rzeka", b.world.2)] {
        if on {
            world[key] = true.into();
        }
    }
    let ids = b.siege.map(|(_, id)| [id]);
    let army = |list: &[Soldier]| -> Value {
        let unit = |u: &Soldier| {
            let mut v = json!({ "id": u.id, "type": u.kind, "color": u.color, "hp": u.hp,
                "morale": u.morale, "commander": u.commander });
            if let Some(n) = u.ammo {
                v["ammo"] = n.into();
            }
            if let Some((c, r)) = u.place {
                v["place"] = json!([c, r]);
            }
            v
        };
        list.iter().map(unit).collect()
    };
    let armies = (!b.atk.is_empty()).then(|| json!({ "atk": army(b.atk), "def": army(b.def) }));
    let mut setup = engine_inputs(&json!({
        "kind": "battle", "teren": b.teren, "worldTerrain": world, "builtBuildingIds": ids,
        "armies": armies, "playerSide": b.player, "timeline": steps(b),
        "defCiv": b.siege.map(|s| s.0),
    }));
    setup["siege"] = b.siege.is_some().into();
    setup["siegeCiv"] = b.siege.map_or("rzym", |s| s.0).into();
    setup["playerSide"] = b.player.into();
    setup["deploy"] = b.deploy.then_some(b.player).into();
    let facings = setup.as_object_mut().expect("setup").remove("facings");
    // `tower_shooter` of the engine, as `SiegeBattlePayload` carries it to the
    // window, and the shots of the volley by the engine's rules.
    let shooter = setup.as_object_mut().expect("setup").remove("towerShooter");
    let volley = setup.as_object_mut().expect("setup").remove("volley");
    if let Some(units) = setup["units"].as_array_mut() {
        for u in units {
            let mut all = b.atk.iter().chain(b.def);
            let s = all.find(|s| u["id"] == s.id).expect("unit of the scene");
            u["ownerColor"] = s.color.into();
            u["morale"] = (s.morale * u["moraleMax"].as_f64().expect("morale")).into();
            if let Some(n) = s.ammo {
                u["ammoLeft"] = f64::from(n).into();
            }
        }
    } else {
        setup["units"] = json!([]);
    }
    spoil_setup(&mut setup);
    if negative().as_deref() == Some("palette") {
        setup["desertPalette"] = (!setup["desertPalette"].as_bool().expect("palette")).into();
    }
    let view: vm::BattleViewDto = serde_json::from_value(json!({ "setup": setup })).expect("setup");
    let inputs = battle_view_inputs(&view).expect("battle inputs");
    let mut opts = json!({ "teren": b.teren, "worldTerrain": world });
    if let Some((civ, id)) = b.siege {
        opts["siege"] = json!({ "defCiv": civ, "builtBuildingIds": [id] });
    }
    if b.deploy {
        opts["deploy"] = true.into();
        opts["deployPlayerSide"] = b.player.into();
    }
    let mut scene = build_battle_scene_with_units_fort(inputs.opts, &inputs.fort);
    if let Some(armies) = armies {
        opts["armies"] = armies;
        opts["deployPlayerSide"] = b.player.into();
    }
    for u in b.atk.iter().chain(b.def) {
        if let Some((c, r)) = u.place {
            assert!(scene.move_deploy_unit(&u.id.to_string(), c, r));
        }
    }
    let tower_projectile = shooter
        .filter(|s| !s.is_null())
        .map(|s| tower_projectile_kind(s["typ"].as_str(), s["jednostka"].as_str()));
    let (flights, playback) = play(
        b,
        &mut scene,
        facings.as_ref(),
        volley.as_ref(),
        tower_projectile,
    );
    (scene, opts, flights, playback)
}

/// One projectile still in flight at `now`: its ROI label and root node.
struct Flight {
    name: String,
    node: usize,
    /// A catapult stone (a single sphere, casts a ground shadow worth an ROI).
    stone: bool,
    /// Height of the arc at `now` (`sin(prog · PI) · 0.6`, stone `· 3.5`).
    arc: f64,
    /// `t0`, `from` and `to` of a projectile (`towerData`); `None` for a
    /// catapult stone, whose ends the renderer keeps private.
    path: Option<(f64, [f64; 3], [f64; 3])>,
}

/// The orders of the board with [`Order::Volley`] replaced by the shots of
/// `volley`: the timer of delay `d` set at `at` fires in the first frame with
/// `vNow >= at + d` (`_drainTimers`).
fn expanded(b: &Board, volley: Option<&Value>) -> Vec<(usize, f64, Order)> {
    let mut out = Vec::new();
    for (k, &(at, order)) in b.orders.iter().enumerate() {
        if matches!(order, Order::Volley) {
            let shots = volley.and_then(Value::as_array).expect("volley");
            assert!(!shots.is_empty(), "a volley without a shot");
            for shot in shots {
                let delay = shot["delay"].as_f64().expect("delay");
                let t0 = at + pin_frame_time(PIN_FRAME_MS, delay);
                // A shot past the moment shown is not fired yet.
                if t0 <= b.now {
                    let row = shot["row"].as_i64().expect("row");
                    let row = i32::try_from(row).expect("row");
                    let target = shot["target"].as_u64().expect("target");
                    out.push((k, t0, Order::Tower(row, target)));
                }
            }
        } else {
            out.push((k, at, order));
        }
    }
    out
}

/// The orders of the board up to `now` through the playback of the window, frame
/// by frame; `facings` = the `Dir` the engine gives after each order (`null`
/// for an order that turns nobody). Returns the projectiles still in flight
/// (none on a `battle_machines_*` board, whose stones [`machines`] measures)
/// and the playback.
fn play(
    b: &Board,
    scene: &mut BattleScene3,
    facings: Option<&Value>,
    volley: Option<&Value>,
    tower_projectile: Option<ProjectileKind>,
) -> (Vec<Flight>, BattlePlayback) {
    let id = |n: u64| vm::UnitId::try_new(n).expect("unit id");
    let placed = |s: &BattleScene3, n: u64| -> PlacedUnit {
        let name = n.to_string();
        let mut all = s.atk.iter().chain(&s.def);
        all.find(|u| u.spawn.id == name).expect("unit").clone()
    };
    let cell = |s: &BattleScene3, n: u64| {
        let u = placed(s, n);
        (u.col, u.row)
    };
    let mut cells = std::collections::HashMap::new();
    let mut actions = Vec::new();
    // The ammunition after each shot (`ammoLeft -= 1`), sent as the engine does
    // it, in a frame beside the actions.
    let mut after_shot: Vec<BattleFrameUnitDto> = Vec::new();
    for (k, at, order) in expanded(b, volley) {
        #[allow(clippy::cast_possible_truncation)]
        let facing = |unit: u64| BattleActionKindDto::Facing {
            id: id(unit),
            dir: facings.and_then(|f| f[k].as_f64()).expect("facing") as i32,
        };
        let kinds = match order {
            Order::Move(unit, c, r) => {
                let from = cells.insert(unit, (c, r)).unwrap_or(cell(scene, unit));
                let step = BattleActionKindDto::Move {
                    id: id(unit),
                    from_col: from.0,
                    from_row: from.1,
                    to_col: c,
                    to_row: r,
                    arrive_at: at + MOVE_STEP_MS,
                };
                vec![step, facing(unit)]
            }
            Order::Melee(attacker, target) => {
                let blow = BattleActionKindDto::Melee {
                    attacker: id(attacker),
                    target: id(target),
                    hit_at: at + BLOW_HIT_T,
                };
                vec![facing(attacker), blow]
            }
            Order::Shot(attacker, target) => {
                let u = placed(scene, attacker);
                if u.spawn.ammo_left.is_finite() {
                    after_shot.push(BattleFrameUnitDto {
                        id: id(attacker),
                        col: u.col,
                        row: u.row,
                        facing: 0,
                        hp: u.spawn.hp,
                        morale: u.spawn.morale,
                        ammo_left: Some(u.spawn.ammo_left - 1.0),
                        routed: false,
                        dead: false,
                        removed: false,
                        on_wall_walkway: u.on_wall_walkway,
                    });
                }
                let shot = BattleActionKindDto::Shot {
                    attacker: id(attacker),
                    target: id(target),
                    land_at: at + RANGED_FLY_MS,
                };
                vec![facing(attacker), shot]
            }
            Order::Ram(unit) => vec![BattleActionKindDto::Ram {
                id: id(unit),
                until: at + RAM_MS,
            }],
            Order::Stone(unit, row) => vec![BattleActionKindDto::Boulder {
                id: id(unit),
                row,
                land_at: at + BOULDER_MS,
            }],
            Order::Tower(row, target) => vec![BattleActionKindDto::TowerShot {
                row,
                target: id(target),
                land_at: at + RANGED_FLY_MS,
            }],
            Order::TowerDown(row) => vec![BattleActionKindDto::TowerDestroyed { row }],
            Order::Volley => unreachable!("expanded"),
        };
        actions.extend(
            kinds
                .into_iter()
                .map(|action| BattleActionDto { t0: at, action }),
        );
    }
    let opts = PlaybackOpts {
        tower_projectile,
        ..PlaybackOpts::default()
    };
    let mut playback = BattlePlayback::new(scene, opts);
    playback.push_actions(&actions).expect("orders");
    let mut end = b.now;
    if negative().as_deref() == Some("other-moment") {
        end -= 3.0 * PIN_FRAME_MS;
    }
    let mut now = 0.0;
    while now <= end {
        playback.play_until(scene, now, now).expect("playback");
        now += PIN_FRAME_MS;
    }
    if !after_shot.is_empty() {
        let frame = BattleFrameDto {
            v_now: end,
            round_no: 1,
            units: after_shot,
            wall: BattleFrameWallDto {
                tile_hp: vec![],
                gate_hp: 0.0,
                gate_open: false,
                ever_breached: false,
                towers_destroyed: vec![],
            },
            finished: false,
        };
        playback.apply_frame(scene, &frame).expect("ammo frame");
    }
    let flights = if b.name.starts_with(MACHINES_PREFIX) {
        Vec::new()
    } else {
        flights(&playback, end)
    };
    (flights, playback)
}

/// The projectiles of `playback` in flight at `end`: one per launch call, in
/// launch order (the catapult stones last).
fn flights(playback: &BattlePlayback, end: f64) -> Vec<Flight> {
    let mut names = Vec::new();
    let mut stones = Vec::new();
    for call in playback.calls() {
        match call {
            SceneCall::UnitProjectile {
                attacker, kind, t0, ..
            } => names.push((format!("shot@{}:{}", kind.web_name(), attacker.get()), *t0)),
            SceneCall::TowerProjectile { row, t0, .. } => {
                names.push((format!("shot@tower:{row}"), *t0));
            }
            SceneCall::BoulderLaunch { id, t0, .. } => {
                stones.push((format!("shot@stone:{}", id.get()), *t0));
            }
            _ => {}
        }
    }
    let shots = playback.projectiles();
    let boulders = playback.boulders();
    assert_eq!(
        (shots.len(), boulders.len()),
        (names.len(), stones.len()),
        "every projectile of the scene is in flight at `now`"
    );
    let arc = |t0: f64, dur: f64, height: f64| (((end - t0) / dur).min(1.0) * PI).sin() * height;
    let mut out: Vec<Flight> = names
        .into_iter()
        .zip(shots)
        .map(|((name, t0), p)| Flight {
            name,
            node: p.node,
            stone: false,
            arc: arc(t0, RANGED_FLY_MS, PROJECTILE_ARC),
            path: Some((
                p.t0,
                [p.from.x, p.from.y, p.from.z],
                [p.to.x, p.to.y, p.to.z],
            )),
        })
        .collect();
    out.extend(
        stones
            .into_iter()
            .zip(boulders)
            .map(|((name, t0), b)| Flight {
                name,
                node: b.node,
                stone: true,
                arc: arc(t0, BOULDER_MS, BOULDER_ARC),
                path: None,
            }),
    );
    out
}

/// Every node of every projectile, for `WEB_COMPARE_DROP_LABEL`.
fn flight_nodes(s: &BattleScene3, flights: &[Flight]) -> Vec<(String, usize)> {
    let scene = &s.field.field.scene;
    flights
        .iter()
        .flat_map(|f| {
            let all = scene.subtree(f.node).into_iter();
            all.map(|(n, _)| (f.name.clone(), n))
        })
        .collect()
}

/// The ROIs of one projectile: for a sphere (sling, stone) its box; for a
/// shaft a window at the tail, in the middle and at the head, on the pixels
/// along the group's +X axis. The stone also has its ground shadow.
fn flight_rois(
    s: &BattleScene3,
    view: &BattleView,
    canvas: &Canvas,
    css: (u32, u32),
    f: &Flight,
) -> Vec<Value> {
    let scene = &s.field.field.scene;
    let world = scene.world_matrices(None);
    let meshes: Vec<usize> = scene
        .subtree(f.node)
        .into_iter()
        .map(|(n, _)| n)
        .filter(|&n| matches!(scene.nodes[n].kind, NodeKind::Mesh(_)))
        .collect();
    let points: Vec<[f64; 3]> = meshes
        .iter()
        .flat_map(|&n| world_vertices(s, &world, n))
        .flatten()
        .collect();
    let project = |pts: &mut dyn Iterator<Item = [f64; 3]>| {
        pts.map(|p| pixel(view, canvas, p)).fold(
            [f64::MAX, f64::MAX, f64::MIN, f64::MIN],
            |b, p| {
                [
                    b[0].min(p[0]),
                    b[1].min(p[1]),
                    b[2].max(p[0]),
                    b[3].max(p[1]),
                ]
            },
        )
    };
    let inside = |b: &[f64; 4]| {
        b[0] > 4.0 && b[1] > 4.0 && b[2] < f64::from(css.0) - 4.0 && b[3] < f64::from(css.1) - 4.0
    };
    let whole = project(&mut points.iter().copied());
    assert!(inside(&whole), "{} is off the frame: {whole:?}", f.name);
    let mut out = Vec::new();
    if meshes.len() == 1 {
        out.push(windows(&f.name, whole, css));
    } else {
        let m = &world[f.node].e;
        let at = [m[12], m[13], m[14]];
        let axis = [m[0], m[1], m[2]];
        let along = |p: &[f64; 3]| (0..3).map(|i| (p[i] - at[i]) * axis[i]).sum::<f64>();
        let ends = points.iter().map(along);
        let (lo, hi) = ends.fold((f64::MAX, f64::MIN), |(a, b), t| (a.min(t), b.max(t)));
        for (part, t) in [("tail", lo), ("mid", (lo + hi) / 2.0), ("head", hi)] {
            let p = [
                at[0] + axis[0] * t,
                at[1] + axis[1] * t,
                at[2] + axis[2] * t,
            ];
            let [x, y] = pixel(view, canvas, p);
            let b = [x - 4.0, y - 4.0, x + 4.0, y + 4.0];
            out.push(windows(&format!("{}/{part}", f.name), b, css));
        }
    }
    if f.stone {
        // Shadow of a point on the plane y = 0 (the sun of `_initScene`).
        let sun = [20.0, 70.0, -30.0];
        let cast = |p: [f64; 3]| {
            let k = p[1].max(0.0) / sun[1];
            [p[0] - sun[0] * k, 0.0, p[2] - sun[2] * k]
        };
        let b = project(&mut points.iter().map(|&p| cast(p)));
        if inside(&b) {
            let mut r = windows(&format!("shadow:{}", f.name), b, css);
            r["layer"] = "shadow".into();
            r["casts"] = true.into();
            out.push(r);
        }
    }
    out
}

/// The acts of the board on the scene of the port; returns them for the page
/// with the canvas pixel of every cell.
fn act(b: &Board, s: &mut BattleScene3, view: &mut BattleView, canvas: &Canvas) -> Vec<Value> {
    let side = if b.player == "atk" {
        BattleSide::Atk
    } else {
        BattleSide::Def
    };
    let mut rings = SelectionRings::default();
    let mut sel = DeploySelection::default();
    let mut out = Vec::new();
    for &a in b.acts {
        // The cell of the cursor as the canvas pixel of its top, and back
        // through the picker of the port.
        let aim = |s: &BattleScene3, view: &mut BattleView, (col, row): (i32, i32)| {
            let (x, z) = cell_to_world(f64::from(col), f64::from(row));
            let y = tile_top_y(&s.field.grid, col, row);
            let px = pixel(view, canvas, [x, y, z]);
            let ps = PickScene::new(&s.field.field);
            let hit = pick_ground_tile_at(view, &ps, &s.field.grid, (px[0], px[1]), canvas);
            assert_eq!(hit, Some((col, row)), "the pixel of cell {col},{row}");
            px
        };
        match a {
            Act::Pick(id) => {
                let name = id.to_string();
                let unit = s.atk.iter().chain(&s.def).find(|u| u.spawn.id == name);
                let unit = unit.expect("picked unit");
                let px = aim(s, view, (unit.col, unit.row));
                let all: Vec<PlacedUnit> = s.atk.iter().chain(&s.def).cloned().collect();
                let all: Vec<PickUnit> = all
                    .iter()
                    .map(|unit| PickUnit {
                        unit,
                        dead: false,
                        fading_out: false,
                        removed: false,
                        routed: false,
                    })
                    .collect();
                let roster: Vec<RosterPick> = all
                    .iter()
                    .filter(|u| u.unit.spawn.side == side)
                    .map(|&pick| RosterPick {
                        pick,
                        group_id: None,
                    })
                    .collect();
                let at = roster.iter().position(|r| r.pick.unit.spawn.id == name);
                let at = at.expect("a unit of the player");
                assert!(handle_deploy_unit_pick(
                    &mut s.field.field,
                    &mut rings,
                    &mut sel,
                    &roster,
                    &all,
                    at,
                    true,
                    false,
                ));
                out.push(json!({ "pick": px }));
            }
            Act::Hover(col, row) => {
                let px = aim(s, view, (col, row));
                preview(b, s, side, &sel, &[], Some((col, row)), None);
                out.push(json!({ "hover": px }));
            }
            Act::Drag { from, to, layout } => {
                let (a, c) = (aim(s, view, from), aim(s, view, to));
                let drag = DeployDrag {
                    anchor_col: from.0,
                    anchor_row: from.1,
                    cur_col: to.0,
                    cur_row: to.1,
                };
                preview(b, s, side, &sel, layout, Some(to), Some(drag));
                let cells: Vec<_> = layout.iter().map(|&(id, c, r)| json!([id, c, r])).collect();
                out.push(json!({ "drag": [a, c], "layout": cells }));
            }
        }
    }
    out
}

/// `_updateDeployPlacementPreview` of the port with the selection `sel`.
fn preview(
    b: &Board,
    s: &mut BattleScene3,
    side: BattleSide,
    sel: &DeploySelection,
    layout: &[(u64, i32, i32)],
    tile: Option<(i32, i32)>,
    drag: Option<DeployDrag>,
) {
    let units: Vec<OrderUnit> = s
        .atk
        .iter()
        .chain(&s.def)
        .map(|u| order_unit(s, u, PlayerOrder::None))
        .collect();
    let grid = s.field.grid.clone();
    let q = Lookups {
        grid: &grid,
        side,
        units: &units,
        destinations: &[],
        layout,
    };
    let st = PreviewState {
        deploy_phase: b.deploy,
        drag,
        manual_input_active: false,
        selected: sel.selected.clone(),
        player_side: side,
        hover_unit: None,
        tile,
    };
    update_deploy_placement_preview(&mut s.field.field, &grid, &q, &st);
}

/// The breaches of the board as the engine sends them (`TowerDestroyed` before
/// the `WallBreach` of a tile with a live tower, `breach_wall_tile` of
/// `siege_tactics_loop.rs`), through the playback of the window.
fn breach(b: &Board, scene: &mut BattleScene3) -> Vec<Fallen> {
    let mut playback = BattlePlayback::new(scene, PlaybackOpts::default());
    let mut out = Vec::new();
    for &kind in b.breach {
        let before: Vec<bool> = scene
            .field
            .field
            .scene
            .nodes
            .iter()
            .map(|n| n.visible)
            .collect();
        let actions = match kind {
            Breach::Tile(row) => {
                let towers = &scene.wall.as_ref().expect("wall").towers;
                let tower = towers.iter().any(|t| t.row == row && !t.destroyed);
                let destroyed = tower.then_some(BattleActionKindDto::TowerDestroyed { row });
                destroyed
                    .into_iter()
                    .chain([BattleActionKindDto::WallBreach { row }])
                    .collect()
            }
            Breach::Gate => vec![BattleActionKindDto::GateBreach {}],
        };
        let actions: Vec<_> = actions
            .into_iter()
            .map(|action| BattleActionDto { t0: 0.0, action })
            .collect();
        playback.push_actions(&actions).expect("breach actions");
        playback.play_until(scene, 0.0, 0.0).expect("breach");
        let nodes = &scene.field.field.scene.nodes;
        out.push(Fallen {
            kind,
            hidden: (0..before.len())
                .filter(|&n| before[n] && !nodes[n].visible)
                .collect(),
            added: (before.len()..nodes.len()).collect(),
        });
    }
    out
}

/// The ROIs of the fallen parts, `breach: true`: the gap of a tile (its hidden
/// segment), the tower, the rubble, and the hole of the gate; each clipped to
/// the frame.
fn breach_rois(
    s: &BattleScene3,
    view: &BattleView,
    canvas: &Canvas,
    css: (u32, u32),
    fallen: &[Fallen],
) -> Vec<Value> {
    let scene = &s.field.field.scene;
    let world = scene.world_matrices(None);
    let towers: Vec<usize> = tower_roots(s).into_iter().map(|(_, n)| n).collect();
    let mut out = Vec::new();
    for f in fallen {
        let (tower, rest): (Vec<usize>, Vec<usize>) =
            f.hidden.iter().partition(|n| towers.contains(n));
        let parts = match f.kind {
            Breach::Tile(row) => vec![
                (format!("gap@{row}"), rest),
                (format!("tower@{row}"), tower),
                (format!("rubble@{row}"), f.added.clone()),
            ],
            Breach::Gate => vec![("gate-gone".to_owned(), rest)],
        };
        for (label, nodes) in parts {
            let pixels: Vec<[f64; 2]> = nodes
                .iter()
                .flat_map(|&n| scene.subtree(n))
                .flat_map(|(n, _)| world_vertices(s, &world, n))
                .flatten()
                .map(|p| pixel(view, canvas, p))
                .collect();
            if pixels.is_empty() {
                // A tile without a segment or without a tower.
                continue;
            }
            let b = pixels
                .iter()
                .fold([f64::MAX, f64::MAX, f64::MIN, f64::MIN], |b, p| {
                    [
                        b[0].min(p[0]),
                        b[1].min(p[1]),
                        b[2].max(p[0]),
                        b[3].max(p[1]),
                    ]
                });
            // A tall tower reaches out of the frame: the part inside it.
            let (w, h) = (f64::from(css.0), f64::from(css.1));
            let b = [b[0].max(0.0), b[1].max(0.0), b[2].min(w), b[3].min(h)];
            assert!(
                b[2] - b[0] >= 16.0 && b[3] - b[1] >= 16.0,
                "{label} is not in the frame: {b:?}"
            );
            let mut roi = windows(&label, b, css);
            roi["breach"] = true.into();
            out.push(roi);
        }
    }
    out
}

/// Share of the pixels of a fallen ROI that differ by more than `BAD_DELTA` of
/// compare.mjs (48) between the frames before and after; `battle_entry.ts`
/// measures the web frames the same way and with the same minimum.
const BREACH_MIN_CHANGED: f64 = 0.05;

fn assert_breach_shows(rois: &[Value], before: &[u8], after: &[u8], width: u32) {
    let fallen = rois.iter().filter(|r| r["breach"] == true);
    let mut seen = 0;
    for r in fallen {
        let at = |k: &str| usize::try_from(r[k].as_f64().expect("roi") as i64).expect("roi");
        let (x0, y0, w, h) = (at("x"), at("y"), at("w"), at("h"));
        let mut changed = 0;
        for y in y0..y0 + h {
            for x in x0..x0 + w {
                let p = (y * width as usize + x) * 4;
                let delta = (0..3).map(|c| before[p + c].abs_diff(after[p + c])).max();
                changed += usize::from(delta > Some(48));
            }
        }
        let share = changed as f64 / (w * h) as f64;
        report(&format!(
            "WEB COMPARE: breach {} changed {:.3} of the ROI",
            r["label"], share
        ));
        assert!(
            share >= BREACH_MIN_CHANGED,
            "the breach does not show at {r}: {share}"
        );
        seen += 1;
    }
    assert!(seen > 0, "no breach ROI");
}

/// The negative tests of the breach scenes: the Rust frame only.
fn spoil_breach(s: &mut BattleScene3, fallen: &[Fallen], mode: &str) {
    let towers: Vec<usize> = tower_roots(s).into_iter().map(|(_, n)| n).collect();
    let mut touched = 0;
    for f in fallen {
        let scene = &mut s.field.field.scene;
        match (mode, f.kind) {
            ("no-rubble", Breach::Tile(_)) => {
                for &n in &f.added {
                    scene.nodes[n].visible = false;
                    touched += 1;
                }
            }
            ("wall-kept", Breach::Tile(_)) | ("tower-kept", Breach::Tile(_)) => {
                let tower = mode == "tower-kept";
                for &n in f.hidden.iter().filter(|n| towers.contains(n) == tower) {
                    scene.nodes[n].visible = true;
                    touched += 1;
                }
            }
            ("gate-kept", Breach::Gate) => {
                for &n in &f.hidden {
                    scene.nodes[n].visible = true;
                    touched += 1;
                }
            }
            // The heap of the next row (another seed of `tileJitter`), moved
            // back onto the fallen tile.
            ("rubble-seed", Breach::Tile(row)) => {
                for &n in &f.added {
                    scene.nodes[n].visible = false;
                }
                let mut wall = s.wall.clone().expect("wall");
                wall.user_data.row_wall_meshes = None;
                let mut grid = s.field.grid.clone();
                let wall_col = s.field.siege.as_ref().expect("siege").wall_col;
                let (rubble, _) =
                    breach_wall_tile(scene, &mut grid, Some(&wall), wall_col, row + 1, 0.0);
                let (_, z) = cell_to_world(f64::from(wall_col), f64::from(row));
                let (_, next) = cell_to_world(f64::from(wall_col), f64::from(row + 1));
                for &n in &rubble {
                    scene.nodes[n].position.z += z - next;
                    touched += 1;
                }
            }
            _ => {}
        }
    }
    assert!(touched > 0, "{mode}: nothing of the board to spoil");
}

/// The negative tests of the units: a wrong input of the Rust side.
fn spoil_setup(setup: &mut Value) {
    let Some(mode) = negative() else { return };
    if mode == "wrong-side" {
        let def = setup["playerSide"] == "atk";
        setup["playerSide"] = if def { "def" } else { "atk" }.into();
    }
    for u in setup["units"].as_array_mut().into_iter().flatten() {
        let mut turn = |value: &str, max: &str| {
            if let (Some(v), Some(m)) = (u[value].as_f64(), u[max].as_f64()) {
                let other = if v / m > 0.5 {
                    v - 0.4 * m
                } else {
                    v + 0.4 * m
                };
                u[value] = other.into();
            }
        };
        match mode.as_str() {
            "wrong-hp" => turn("hp", "maxHp"),
            "wrong-morale" => turn("morale", "moraleMax"),
            // The rest of the bar instead of the filled part: 0.4 of a bar passes or
            // fails by a hair here.
            "wrong-ammo" => {
                if let (Some(v), Some(m)) = (u["ammoLeft"].as_f64(), u["ammoMax"].as_f64()) {
                    u["ammoLeft"] = (m - v).into();
                }
            }
            "wrong-owner" => {
                u["ownerColor"] = if u["side"] == "atk" { GREEN } else { GOLD }.into();
            }
            _ => {}
        }
    }
}

/// The parts of every unit, for the ROIs and `WEB_COMPARE_DROP_LABEL`.
fn unit_nodes(s: &BattleScene3) -> Vec<(String, usize)> {
    let mut out = Vec::new();
    for u in s.atk.iter().chain(&s.def) {
        let (id, bars) = (&u.spawn.id, &u.bars);
        let model = s.field.field.scene.subtree(u.group);
        out.extend(model.into_iter().map(|(n, _)| (format!("unit@{id}"), n)));
        for (name, nodes) in [
            ("frame", &[bars.frame][..]),
            ("hp", &[bars.hp_bg, bars.hp_fg]),
            ("morale", &[bars.morale_bg, bars.morale_fg]),
            ("ammo", &[bars.ammo_bg, bars.ammo_fg]),
            ("flag", &[bars.mast, bars.flag]),
        ] {
            out.extend(nodes.iter().map(|&n| (format!("{name}@{id}"), n)));
        }
    }
    out
}

/// `unitValues` of `battle_entry.ts`.
fn unit_values(s: &BattleScene3) -> Vec<Value> {
    let scene = &s.field.field.scene;
    let world = scene.world_matrices(None);
    let color = |n: usize| {
        let c = scene.material_of(n).and_then(|m| m.color).expect("colour");
        [c.r, c.g, c.b]
    };
    let fill = |n: usize| {
        let node = &scene.nodes[n];
        let shown = f64::from(u8::from(node.visible));
        let mut v = vec![node.scale.x, node.position.x, shown];
        v.extend(color(n));
        v
    };
    let value = |u: &PlacedUnit| {
        let g = &scene.nodes[u.group];
        json!({
            "id": [u.spawn.id.parse::<u64>().expect("id")], "cell": [u.col, u.row],
            "place": [g.position.x, g.position.y, g.position.z], "yaw": [g.rotation.y],
            "scale": [g.scale.x, g.scale.y, g.scale.z],
            "model": world[u.group].e, "bars": world[u.bars.group].e,
            "hp": fill(u.bars.hp_fg), "morale": fill(u.bars.morale_fg),
            "ammo": fill(u.bars.ammo_fg), "side": color(u.bars.frame),
        })
    };
    s.atk.iter().chain(&s.def).map(value).collect()
}

/// The orders of the board as JSON (the engine and the page start them alike).
fn steps(b: &Board) -> Vec<Value> {
    let step = |(at, order): &(f64, Order)| match order {
        Order::Move(id, c, r) => json!({ "at": at, "move": [id, c, r] }),
        Order::Melee(a, d) => json!({ "at": at, "melee": [a, d] }),
        Order::Shot(a, d) => json!({ "at": at, "shot": [a, d] }),
        Order::Stone(id, row) => json!({ "at": at, "stone": [id, row] }),
        Order::Tower(row, target) => json!({ "at": at, "tower": [row, target] }),
        Order::TowerDown(row) => json!({ "at": at, "destroy": [row] }),
        Order::Volley => json!({ "at": at, "volley": true }),
        Order::Ram(id) => json!({ "at": at, "ram": [id] }),
    };
    b.orders.iter().map(step).collect()
}

fn negative() -> Option<String> {
    std::env::var(NEGATIVE_ENV).ok()
}

/// What an object is, for the ROIs and `WEB_COMPARE_DROP_LABEL`: every node of
/// the board with a name.
fn named_nodes(s: &BattleScene3) -> Vec<(String, usize)> {
    let f = &s.field.field;
    let scene = &f.scene;
    let has = |kinds: &[u8]| s.field.grid.tiles.iter().any(|t| kinds.contains(t));
    // `FieldScene::instanced` in the order of `_buildBattlefield`.
    let mut names: Vec<&str> = Vec::new();
    for (on, group) in [
        (has(&[1]), &["crown", "trunk"][..]),
        (has(&[2]), &["hill", "shrub"]),
        (has(&[3, 4]), &["water"]),
        (has(&[5]), &["rock"]),
        (true, &["grass", "pebble", "bush"]),
        (s.wall.is_some(), &["house", "gable", "flat-roof"]),
    ] {
        if on {
            names.extend(group);
        }
    }
    assert_eq!(names.len(), f.instanced.len(), "instanced meshes");
    let mut out: Vec<(String, usize)> = names
        .iter()
        .zip(&f.instanced)
        .map(|(n, m)| ((*n).to_owned(), m.node))
        .collect();
    let in_group = |root: usize| scene.subtree(root).into_iter().map(|(n, _)| n);
    if let Some(w) = &s.wall {
        let gate: Vec<usize> = in_group(w.user_data.gate).collect();
        for n in in_group(w.group) {
            let name = if gate.contains(&n) { "gate" } else { "wall" };
            out.push((name.to_owned(), n));
        }
        for t in &w.towers {
            let root = t.mesh.expect("tower");
            out.extend(in_group(root).map(|n| (format!("tower@{}", t.row), n)));
        }
    }
    for &n in f
        .deploy_ghost_group
        .iter()
        .flat_map(|&g| &scene.nodes[g].children)
    {
        out.push((ghost_name(s, n), n));
    }
    let zone = &f.deploy_zone_meshes;
    for (k, &n) in zone.iter().enumerate() {
        let name = match (k, zone.len() - k) {
            (0, _) => "zone-light",
            (_, 5) => "zone-enemy-dark",
            (_, 4) => "zone-enemy-grey",
            (_, 3) => "zone-line-gold",
            (_, 2) => "zone-line-blue",
            (_, 1) => "zone-line-red",
            _ => "zone-tiles",
        };
        out.push((name.to_owned(), n));
    }
    let tiles = (BF_COLS as usize) * s.field.grid.rows as usize;
    let floor = &f.ground_pick[..tiles];
    out.extend(floor.iter().enumerate().map(|(k, &n)| {
        let (col, row) = (
            k / s.field.grid.rows as usize,
            k % s.field.grid.rows as usize,
        );
        let inside = (PLAY_COL0..=PLAY_COL1).contains(&(col as i32))
            && (PLAY_ROW0..=PLAY_ROW1).contains(&(row as i32));
        let name = match s.field.grid.at(col as i32, row as i32) {
            _ if !inside => "outer-tile",
            0 => "tile-plains",
            1 => "tile-forest",
            2 => "tile-hill",
            3 => "tile-river",
            4 => "tile-ford",
            5 => "tile-rock",
            _ => "tile-wall",
        };
        (format!("{name}@{col},{row}"), n)
    }));
    for &n in &scene.nodes[0].children {
        let NodeKind::Mesh(m) = &scene.nodes[n].kind else {
            continue;
        };
        match m.geo.body_as::<FieldGeo>() {
            Some(FieldGeo::Plane { .. }) => out.push(("ground".to_owned(), n)),
            Some(FieldGeo::FlatPlane { .. }) if scene.nodes[n].render_order == 5 => {
                out.push(("margin".to_owned(), n));
            }
            Some(FieldGeo::FlatPlane { .. }) => out.push(("frame".to_owned(), n)),
            _ => {}
        }
    }
    out
}

/// What a child of `deployGhosts` is: a disc, a ring or the anchor of a
/// ghost, or an outline.
fn ghost_name(s: &BattleScene3, n: usize) -> String {
    let f = &s.field.field;
    if f.line_at(n).is_some() {
        return "outline".to_owned();
    }
    let NodeKind::Mesh(m) = &f.scene.nodes[n].kind else {
        panic!("ghost node {n}");
    };
    match m.geo.body_as::<UnitGeo>() {
        Some(UnitGeo::FlatCircle { .. }) => "ghost-disc".to_owned(),
        Some(UnitGeo::FlatRing { inner, .. }) if *inner > 0.3 => "ghost-ring".to_owned(),
        Some(UnitGeo::FlatRing { .. }) => "ghost-anchor".to_owned(),
        _ => panic!("ghost node {n}: unknown geometry"),
    }
}

/// The selection rings (`ring@<unit>`), children of the unit models.
fn ring_nodes(s: &BattleScene3) -> Vec<(String, usize)> {
    let scene = &s.field.field.scene;
    let mut out = Vec::new();
    for u in s.atk.iter().chain(&s.def) {
        for &n in &scene.nodes[u.group].children {
            let NodeKind::Mesh(m) = &scene.nodes[n].kind else {
                continue;
            };
            if matches!(m.geo.body_as::<UnitGeo>(), Some(UnitGeo::FlatRing { inner, .. }) if *inner == SELECTION_RING_INNER)
            {
                out.push((format!("ring@{}", u.spawn.id), n));
            }
        }
    }
    out
}

/// Where on an edge of an outline its ROI may lie, from its first corner: off
/// the middle, which a unit on the cell hides on the far edge.
const EDGE_AT: [f64; 3] = [0.8, 0.65, 0.35];

/// Inner radius of `_addSelectionRing` (`battleScene.ts:18876`).
const SELECTION_RING_INNER: f64 = 0.45;

/// Name prefix of the deploy scenes.
const DEPLOY_PREFIX: &str = "battle_deploy";

/// The ROIs of the deploy phase, one per drawn part: the two fills of the
/// player half and of the other half, each of the three lines of the border,
/// every selection ring, ghost disc, ghost ring and anchor, and every edge of
/// an outline.
fn deploy_rois(b: &Board, s: &BattleScene3, view: &BattleView, canvas: &Canvas) -> Vec<Value> {
    let css = b.css;
    let f = &s.field.field;
    let world = f.scene.world_matrices(None);
    let atk = b.player == "atk";
    let mid = f64::from(PLAY_MID_COL);
    let row = f64::from(PLAY_MID_ROW);
    let toward = if atk { -1.0 } else { 1.0 };
    let mut out = Vec::new();
    let boxed = |label: &str, [x, y]: [f64; 2], (hw, hh): (f64, f64)| {
        windows(label, [x - hw, y - hh, x + hw, y + hh], css)
    };
    // Flat surfaces: three tiles into each half, away from units and ghosts.
    let inside = [mid - 0.5 + toward * 3.5, 0.04, row - 4.0];
    let outside = [mid - 0.5 - toward * 3.5, 0.06, row - 4.0];
    for (label, p) in [
        ("zone-light", inside),
        ("zone-tiles", inside),
        ("zone-enemy-dark", outside),
        ("zone-enemy-grey", outside),
    ] {
        out.push(boxed(label, pixel(view, canvas, p), (19.0, 19.0)));
    }
    // The border: a narrow box along each line, on the row `border_row` of the
    // board (on a hill the line is coplanar with the summit or hidden by it).
    let border = mid - 0.5;
    for (label, dx, y) in [
        ("zone-line-gold", 0.0, 0.18),
        ("zone-line-blue", toward * 0.12, 0.145),
        ("zone-line-red", -toward * 0.12, 0.145),
    ] {
        let p = pixel(view, canvas, [border + dx, y, f64::from(b.border_row)]);
        out.push(boxed(label, p, (7.0, 23.0)));
    }
    let mut parts: Vec<(String, usize)> = ring_nodes(s);
    let ghosts = f.deploy_ghost_group.iter();
    let ghosts = ghosts.flat_map(|&g| &f.scene.nodes[g].children);
    parts.extend(
        ghosts
            .enumerate()
            .map(|(k, &n)| (format!("{}@{k}", ghost_name(s, n)), n)),
    );
    for (label, n) in parts {
        if let Some(line) = f.line_at(n) {
            let points: Vec<[f64; 3]> = line
                .geo
                .mesh()
                .positions
                .as_chunks::<3>()
                .0
                .iter()
                .map(|p| p.map(f64::from))
                .collect();
            for (k, pair) in points.windows(2).enumerate() {
                let on = |t: f64| -> [f64; 3] {
                    std::array::from_fn(|i| pair[0][i] + (pair[1][i] - pair[0][i]) * t)
                };
                let (a, c) = (pixel(view, canvas, pair[0]), pixel(view, canvas, pair[1]));
                let along = (c[0] - a[0]).abs() > (c[1] - a[1]).abs();
                let half = if along { (15.0, 7.0) } else { (7.0, 15.0) };
                // The first place of `EDGE_AT` inside the frame.
                let at = EDGE_AT
                    .iter()
                    .map(|&t| pixel(view, canvas, on(t)))
                    .find(|p| {
                        p[0] > 32.0
                            && p[1] > 32.0
                            && p[0] < f64::from(css.0) - 32.0
                            && p[1] < f64::from(css.1) - 32.0
                    })
                    .expect("an edge inside the frame");
                out.push(boxed(&format!("{label}/edge{k}"), at, half));
            }
            continue;
        }
        let pixels: Vec<[f64; 2]> = world_vertices(s, &world, n)
            .into_iter()
            .flatten()
            .map(|p| pixel(view, canvas, p))
            .collect();
        let bounds = pixels
            .iter()
            .fold([f64::MAX, f64::MAX, f64::MIN, f64::MIN], |b, p| {
                [
                    b[0].min(p[0]),
                    b[1].min(p[1]),
                    b[2].max(p[0]),
                    b[3].max(p[1]),
                ]
            });
        out.push(windows(&label, bounds, css));
    }
    for r in &out {
        let at = |k: &str| r[k].as_f64().expect("roi");
        assert!(
            at("x") > 0.0
                && at("y") > 0.0
                && at("x") + at("w") < f64::from(css.0)
                && at("y") + at("h") < f64::from(css.1),
            "a deploy ROI is off the frame: {r}"
        );
    }
    out
}

/// The negative tests of the deploy overlays.
fn spoil_deploy(s: &mut BattleScene3, mode: &str) {
    let rings = ring_nodes(s);
    let f = &mut s.field.field;
    let mut touched = 0;
    let ghosts: Vec<usize> = f
        .deploy_ghost_group
        .map(|g| f.scene.nodes[g].children.clone())
        .unwrap_or_default();
    // The colour of the other state: free <-> occupied, plain <-> grouped.
    let other = |hex: u32| match hex {
        0x0044_ffcc => 0x00ff_5555,
        0x00ff_5555 => 0x0044_ffcc,
        0x00d4_af37 => 0x00ff_8888,
        0x00ff_8888 => 0x00d4_af37,
        0x0000_ffcc => 0x00ff_d700,
        0x00ff_d700 => 0x0000_ffcc,
        0x00ff_ffff => 0x0000_0000,
        hex => hex,
    };
    match mode {
        "ghost-colour" => {
            let outlines: Vec<usize> = ghosts
                .iter()
                .filter_map(|&n| f.line_at(n).map(|l| l.material))
                .collect();
            let meshes = ghosts.iter().chain(rings.iter().map(|(_, n)| n));
            let materials: Vec<usize> = meshes
                .filter_map(|&n| match &f.scene.nodes[n].kind {
                    NodeKind::Mesh(m) => Some(m.materials[0]),
                    _ => None,
                })
                .chain(outlines)
                .collect();
            for m in materials {
                let hex = f.scene.materials[m].color.expect("colour").to_hex();
                f.scene.materials[m].set_hex(other(hex));
                touched += 1;
            }
        }
        // One cell aside.
        "ghost-shift" => {
            let g = f.deploy_ghost_group.expect("ghost layer");
            f.scene.nodes[g].position.x += 1.0;
            touched += ghosts.len();
        }
        "zone-shift" => {
            let g = f.deploy_group.expect("zone");
            f.scene.nodes[g].position.x += 1.0;
            touched += 1;
        }
        "edge-swap" => {
            let zone = f.deploy_zone_meshes.clone();
            let material = |n: usize| f.scene.material_of(n).expect("material").color;
            let (a, b) = (zone[zone.len() - 2], zone[zone.len() - 1]);
            let (x, y) = (material(a), material(b));
            for (n, c) in [(a, y), (b, x)] {
                let NodeKind::Mesh(m) = &f.scene.nodes[n].kind else {
                    panic!("zone node {n}");
                };
                let m = m.materials[0];
                f.scene.materials[m].color = c;
                touched += 1;
            }
        }
        "dash-solid" => {
            for line in &mut f.lines {
                touched += usize::from(line.dash.take().is_some());
            }
        }
        other => panic!("{NEGATIVE_ENV}: {other}"),
    }
    assert!(touched > 0, "{mode}: nothing of the board to spoil");
}

/// The negative tests of the Rust frame (module docs of the run script).
fn spoil(
    s: &mut BattleScene3,
    arrows: &[Arrow],
    fallen: &[Fallen],
    flights: &[Flight],
    m: &machines::Machines,
) -> Option<String> {
    if let Ok(prefix) = std::env::var("WEB_COMPARE_DROP_LABEL") {
        let drop: Vec<usize> = named_nodes(s)
            .into_iter()
            .chain(unit_nodes(s))
            .chain(ring_nodes(s))
            .chain(arrow_nodes(s, arrows))
            .chain(flight_nodes(s, flights))
            .chain(m.nodes(s))
            .filter(|(name, _)| name.starts_with(&prefix))
            .map(|(_, n)| n)
            .collect();
        assert!(
            !drop.is_empty(),
            "WEB_COMPARE_DROP_LABEL {prefix}: no object"
        );
        report(&format!(
            "WEB COMPARE: negative test, {} `{prefix}` left out",
            drop.len()
        ));
        for n in drop {
            s.field.field.scene.nodes[n].visible = false;
        }
        return Some("WEB_COMPARE_DROP_LABEL".to_owned());
    }
    let mode = negative()?;
    report(&format!("WEB COMPARE: negative test, battle {mode}"));
    let directional = |s: &mut BattleScene3, shadow: bool| {
        let f = &mut s.field.field;
        let at = f.lights.iter().position(|l| {
            matches!(l.kind, LightKind::Directional { .. })
                && f.scene.nodes[l.node].cast_shadow == shadow
        });
        f.lights[at.expect("light")].intensity = 0.0;
    };
    match mode.as_str() {
        "palette" | "aliased" => {}
        "no-shadow" => s.field.renderer.shadow_map_enabled = false,
        "no-fog" => s.field.env.fog_density = 0.0,
        "first-fog" => s.field.env.fog_density = 0.012,
        "no-fill" => directional(s, false),
        "no-tone" => s.field.renderer.tone_mapping = 0,
        "background" => s.field.env.background = s.field.env.background.scale(8.0),
        // A broken tower that stays in sight; on a breach board the tower of a
        // fallen tile (`spoil_breach`).
        "tower-kept" if fallen.is_empty() => {
            let kept: Vec<usize> = tower_roots(s)
                .into_iter()
                .filter(|&(_, n)| !s.field.field.scene.nodes[n].visible)
                .map(|(_, n)| n)
                .collect();
            assert!(!kept.is_empty(), "tower-kept: no broken tower");
            for n in kept {
                s.field.field.scene.nodes[n].visible = true;
            }
        }
        "no-rubble" | "wall-kept" | "tower-kept" | "gate-kept" | "rubble-seed" => {
            spoil_breach(s, fallen, &mode);
        }
        "ghost-colour" | "ghost-shift" | "zone-shift" | "edge-swap" | "dash-solid" => {
            spoil_deploy(s, &mode);
        }
        // Wrong before the scene was built or posed (or ordered).
        "wrong-side" | "wrong-hp" | "wrong-morale" | "wrong-ammo" | "wrong-owner"
        | "other-moment" | "flat-bars" | "order-reversed" => {}
        "order-color" => {
            let scene = &mut s.field.field.scene;
            let meshes = arrows
                .iter()
                .flat_map(|a| scene.nodes[a.group].children.clone());
            for n in meshes.collect::<Vec<_>>() {
                let NodeKind::Mesh(mesh) = &scene.nodes[n].kind else {
                    panic!("arrow node {n}");
                };
                let m = &mut scene.materials[mesh.materials[0]];
                let other = if m.color.expect("colour").to_hex() == ORDER_COLOR_MOVE {
                    ORDER_COLOR_ATTACK
                } else {
                    ORDER_COLOR_MOVE
                };
                m.color = Some(Material::basic(other).color.expect("colour"));
            }
        }
        // Projectiles: turned by 90 degrees, or at the straight line
        // without the arc (a wrong point of the trajectory).
        "shot-turned" => {
            for f in flights {
                let node = &mut s.field.field.scene.nodes[f.node];
                node.rot_y(node.rotation.y + PI / 2.0);
            }
        }
        "shot-flat" => {
            for f in flights {
                s.field.field.scene.nodes[f.node].position.y -= f.arc;
            }
        }
        "ram-still" => m.still_rams(s),
        "stone-still" => m.still_stones(s),
        "wrong-facing" => {
            for u in s.atk.iter().chain(&s.def) {
                let node = &mut s.field.field.scene.nodes[u.group];
                node.rot_y(node.rotation.y + dir_yaw(1));
            }
        }
        other => panic!("{NEGATIVE_ENV}: {other}"),
    }
    Some(NEGATIVE_ENV.to_owned())
}

/// FNV-1a of the bytes of `a`, a value under 1e-12 as 0 (`hash` of
/// `battle_entry.ts`).
fn fnv1a(a: &[f32]) -> String {
    let h = a
        .iter()
        .map(|v| if v.abs() < 1e-12 { 0.0 } else { *v })
        .flat_map(f32::to_le_bytes)
        .fold(0x811c_9dc5_u32, |h, b| {
            (h ^ u32::from(b)).wrapping_mul(0x0100_0193)
        });
    format!("{h:x}")
}

/// `objects` of `battle_entry.ts`.
#[allow(clippy::cast_possible_truncation)]
fn object_lines(s: &BattleScene3) -> Vec<String> {
    let f = &s.field.field;
    let world = f.scene.world_matrices(None);
    let mut out = Vec::new();
    let mut stack = vec![0usize];
    while let Some(n) = stack.pop() {
        let node = &f.scene.nodes[n];
        if !node.visible {
            continue;
        }
        stack.extend(node.children.iter().rev());
        let inst = f.instanced_at(n);
        let line = f.line_at(n);
        let (geo, mat) = match (&node.kind, inst) {
            (_, Some(i)) => (&i.geo, i.material),
            (NodeKind::Mesh(m), _) => (&m.geo, m.materials[0]),
            (NodeKind::Object3D, _) if line.is_some() => {
                let l = line.expect("line");
                (&l.geo, l.material)
            }
            (NodeKind::Group | NodeKind::Object3D, _) => continue,
            other => panic!("node {n}: {other:?}"),
        };
        let m = &f.scene.materials[mat];
        let flag = |on: bool, c: char| if on { c } else { '-' };
        let opacity = if m.transparent { m.opacity } else { 1.0 };
        let mut parts = vec![
            inst.map_or("mesh".to_owned(), |i| format!("instanced x{}", i.count)),
            (geo.mesh().positions.len() / 3).to_string(),
            format!(
                "{}{}",
                flag(node.cast_shadow, 'c'),
                flag(node.receive_shadow, 'r')
            ),
            format!("order {}", node.render_order),
            fnv1a(&geo.mesh().positions),
            if line.is_some_and(|l| l.dash.is_some()) {
                "LineDashedMaterial".to_owned()
            } else {
                m.kind.three_type().to_owned()
            },
            format!("{:06x}", m.color.expect("colour").to_hex()),
            format!("opacity {opacity}"),
            format!("depthWrite {}", m.depth_write),
        ];
        if m.kind == MaterialKind::Standard {
            parts.push(m.metalness.to_string());
            parts.push(m.roughness.to_string());
            parts.push(format!("{:06x}", m.emissive.to_hex()));
        }
        parts.push(format!("side {}", m.side.three_value()));
        for (on, name) in [
            (m.flat_shading, "flat"),
            (m.vertex_colors, "vertex colours"),
            (m.map.is_some(), "map"),
        ] {
            if on {
                parts.push(name.to_owned());
            }
        }
        parts.push(fnv1a(&world[n].e.map(|v| v as f32)));
        if let Some(i) = inst {
            parts.push(fnv1a(&i.matrices[..i.count * 16]));
            parts.push(
                i.colors
                    .as_ref()
                    .map_or("-".to_owned(), |c| fnv1a(&c[..i.count * 3])),
            );
        }
        if let Some((dash, distances)) = line.and_then(|l| l.dash.zip(l.line_distances.as_ref())) {
            parts.extend([dash.dash_size, dash.gap_size, dash.scale].map(|v| v.to_string()));
            parts.push(fnv1a(distances));
        }
        out.push(parts.join(" "));
    }
    out
}

/// `settings` of `battle_entry.ts`, from what the renderer reads: the clear
/// colour, the effects and the lights of the scene.
#[allow(clippy::cast_possible_truncation)]
fn setting_lines(ctx: &GpuContext, field: &BattleField) -> Vec<String> {
    let f = |v: f64| v.to_string();
    let list = |v: &[f64]| v.iter().map(|&v| f(v)).collect::<Vec<_>>().join(",");
    let r = &field.renderer;
    let mut out = vec![
        format!("background {:06x}", field.env.background.to_hex()),
        format!(
            "fog exp2 {:06x} {}",
            field.env.fog_color.to_hex(),
            f(field.env.fog_density)
        ),
        format!("tone {} {}", r.tone_mapping, f(r.tone_mapping_exposure)),
        format!("shadow map {} {}", r.shadow_map_enabled, r.shadow_map_type),
        format!("antialias {}", ctx.antialiased().msaa_samples > 1),
    ];
    for l in &field.field.lights {
        let node = &field.field.scene.nodes[l.node];
        let p = node.position;
        let mut line = format!(
            "{} {:06x} {} at {}",
            l.three_type(),
            l.color.to_hex(),
            f(l.intensity),
            list(&[p.x, p.y, p.z])
        );
        match &l.kind {
            LightKind::Ambient => {}
            LightKind::Hemisphere { ground } => {
                write!(line, " ground {:06x}", ground.to_hex()).expect("write");
            }
            LightKind::Directional {
                target_position: t,
                shadow: s,
                ..
            } => {
                write!(line, " to {}", list(&[t.x, t.y, t.z])).expect("write");
                if node.cast_shadow {
                    write!(
                        line,
                        " shadow {} {} bias {} {}",
                        list(&[s.map_size.0, s.map_size.1]),
                        list(&[s.left, s.right, s.top, s.bottom, s.near, s.far]),
                        f(s.bias),
                        f(s.normal_bias)
                    )
                    .expect("write");
                }
            }
        }
        out.push(line);
    }
    out
}

/// Eight points of the board: the corners of the play zone, its middle and
/// points above the ground.
fn board_points() -> Vec<[f64; 3]> {
    let at = |c: i32, r: i32, y: f64| {
        let (x, z) = cell_to_world(f64::from(c), f64::from(r));
        [x, y, z]
    };
    vec![
        at(PLAY_MID_COL, PLAY_MID_ROW, 0.0),
        at(PLAY_COL0, PLAY_ROW0, 0.0),
        at(PLAY_COL1, PLAY_ROW0, 0.0),
        at(PLAY_COL0, PLAY_ROW1, 0.0),
        at(PLAY_COL1, PLAY_ROW1, 0.0),
        at(PLAY_MID_COL + 7, PLAY_MID_ROW, 2.5),
        at(PLAY_MID_COL - 4, PLAY_MID_ROW - 6, 0.34),
        at(PLAY_MID_COL + 3, PLAY_MID_ROW + 5, 1.0),
    ]
}

/// The pixel of a world point, also behind or outside the frame, as
/// `Vector3.project` of the page.
fn pixel(view: &BattleView, canvas: &Canvas, p: [f64; 3]) -> [f64; 2] {
    let (x, y) = view
        .world_to_screen(Vec3::new(p[0], p[1], p[2]), canvas)
        .expect("canvas");
    [x, y]
}

/// The drawn vertices of `node` in world space, one list per instance.
fn world_vertices(
    s: &BattleScene3,
    world: &[civ_renderer::geom::Mat4],
    node: usize,
) -> Vec<Vec<[f64; 3]>> {
    let f = &s.field.field;
    let list = |geo: &civ_renderer::scene::Geo, m: &Mat4| {
        geo.mesh()
            .positions
            .as_chunks::<3>()
            .0
            .iter()
            .map(|v| {
                let p = Vec3::new(f64::from(v[0]), f64::from(v[1]), f64::from(v[2]));
                let p = p.apply_matrix4(m);
                [p.x, p.y, p.z]
            })
            .collect::<Vec<_>>()
    };
    if let Some(i) = f.instanced_at(node) {
        return (0..i.count)
            .map(|k| list(&i.geo, &i.matrix_at(k)))
            .collect();
    }
    match &f.scene.nodes[node].kind {
        NodeKind::Mesh(m) => vec![list(&m.geo, &Mat4 { e: world[node].e })],
        _ => Vec::new(),
    }
}

/// Whole 8 x 8 SSIM windows (at least two) around `[x0, y0, x1, y1]`, inside
/// the frame.
fn windows(label: &str, b: [f64; 4], (w, h): (u32, u32)) -> Value {
    let span = |lo: f64, hi: f64, max: u32| {
        let max = f64::from(max);
        let (lo, hi) = (lo.max(0.0), hi.min(max));
        let len = ((hi - lo + 2.0) / 8.0).ceil().max(2.0) * 8.0;
        let at = ((lo + hi - len) / 2.0).round().clamp(0.0, max - len);
        (at, len)
    };
    let ((x, bw), (y, bh)) = (span(b[0], b[2], w), span(b[1], b[3], h));
    json!({ "label": label, "x": x, "y": y, "w": bw, "h": bh })
}

/// Row and root node of every wall tower.
fn tower_roots(s: &BattleScene3) -> Vec<(i32, usize)> {
    let towers = s.wall.iter().flat_map(|w| &w.towers);
    towers.map(|t| (t.row, t.mesh.expect("tower"))).collect()
}

/// The ROIs of the tower scenes: every tower wholly in the frame (`tower@<row>`,
/// a broken one `gone@<row>`: where it stood) with its ground shadow, and each
/// projectile at its tail, middle and head along the group's +X axis.
fn tower_rois(
    s: &BattleScene3,
    view: &BattleView,
    canvas: &Canvas,
    css: (u32, u32),
    flights: &[Flight],
) -> Vec<Value> {
    let scene = &s.field.field.scene;
    let world = scene.world_matrices(None);
    let vertices = |root: usize| -> Vec<[f64; 3]> {
        let nodes = scene.subtree(root).into_iter();
        nodes
            .flat_map(|(n, _)| world_vertices(s, &world, n))
            .flatten()
            .collect()
    };
    let project = |pts: &mut dyn Iterator<Item = [f64; 3]>| {
        pts.map(|p| pixel(view, canvas, p)).fold(
            [f64::MAX, f64::MAX, f64::MIN, f64::MIN],
            |b, p| {
                [
                    b[0].min(p[0]),
                    b[1].min(p[1]),
                    b[2].max(p[0]),
                    b[3].max(p[1]),
                ]
            },
        )
    };
    let inside = |b: &[f64; 4]| {
        b[0] > 4.0 && b[1] > 4.0 && b[2] < f64::from(css.0) - 4.0 && b[3] < f64::from(css.1) - 4.0
    };
    // Shadow of a point on the plane y = 0 (the sun of `_initScene`).
    let sun = [20.0, 70.0, -30.0];
    let cast = |p: [f64; 3]| {
        let k = p[1].max(0.0) / sun[1];
        [p[0] - sun[0] * k, 0.0, p[2] - sun[2] * k]
    };
    let mut out = Vec::new();
    for (row, root) in tower_roots(s) {
        let points = vertices(root);
        let body = project(&mut points.iter().copied());
        if !inside(&body) {
            continue;
        }
        let stands = scene.nodes[root].visible;
        let kind = if stands { "tower" } else { "gone" };
        out.push(windows(&format!("{kind}@{row}"), body, css));
        let shadow = project(&mut points.iter().map(|&p| cast(p)));
        if inside(&shadow) {
            let mut r = windows(&format!("shadow:{kind}@{row}"), shadow, css);
            r["layer"] = "shadow".into();
            if stands {
                r["casts"] = true.into();
            }
            out.push(r);
        }
    }
    for f in flights {
        out.extend(flight_rois(s, view, canvas, css, f));
    }
    out
}

/// Per node: it and every ancestor are `visible`.
fn visible_nodes(s: &BattleScene3) -> Vec<bool> {
    let scene = &s.field.field.scene;
    let mut out = vec![false; scene.nodes.len()];
    let mut stack = vec![0usize];
    while let Some(n) = stack.pop() {
        if scene.nodes[n].visible {
            out[n] = true;
            stack.extend(&scene.nodes[n].children);
        }
    }
    out
}

/// The towers and projectiles of the Rust side as data (`towerData` of
/// `battle_entry.ts`).
fn tower_data(s: &BattleScene3, flights: &[Flight]) -> Value {
    let scene = &s.field.field.scene;
    let at = |n: usize| {
        let p = scene.nodes[n].position;
        [p.x, p.y, p.z]
    };
    let towers: Vec<Value> = s
        .wall
        .iter()
        .flat_map(|w| &w.towers)
        .map(|t| {
            let n = t.mesh.expect("tower");
            json!({ "row": t.row, "destroyed": t.destroyed,
                "visible": scene.nodes[n].visible, "pos": at(n) })
        })
        .collect();
    let shots: Vec<Value> = flights
        .iter()
        .map(|f| {
            let (t0, from, to) = f.path.expect("a tower shot");
            json!({ "t0": t0, "from": from, "to": to, "pos": at(f.node),
                "visible": scene.nodes[f.node].visible })
        })
        .collect();
    json!({ "towers": towers, "shots": shots })
}

/// The ROIs of a board: per kind of element the object nearest to the middle
/// of the frame that lies in it completely; surfaces larger than the frame
/// (margin, zones, grass field) a fixed box on them; and the ground shadows of
/// the casters, by geometry only (`shadow:` on the shadow layer).
fn rois(
    b: &Board,
    s: &BattleScene3,
    view: &BattleView,
    canvas: &Canvas,
    flights: &[Flight],
    m: &machines::Machines,
) -> Vec<Value> {
    let (board, css, breached) = (b.name, b.css, !b.breach.is_empty());
    let world = s.field.field.scene.world_matrices(None);
    let mut nodes = named_nodes(s);
    if breached {
        // A fallen part has no ROI of its own kind.
        let visible = visible_nodes(s);
        nodes.retain(|(_, n)| visible[*n]);
    }
    let (fw, fh) = (f64::from(css.0), f64::from(css.1));
    let bounds = |pts: &mut dyn Iterator<Item = [f64; 3]>| {
        pts.map(|p| pixel(view, canvas, p)).fold(
            [f64::MAX, f64::MAX, f64::MIN, f64::MIN],
            |b, p| {
                [
                    b[0].min(p[0]),
                    b[1].min(p[1]),
                    b[2].max(p[0]),
                    b[3].max(p[1]),
                ]
            },
        )
    };
    // Shadow of a point on the plane y = 0.
    let sun = [20.0, 70.0, -30.0];
    let cast = |p: [f64; 3]| {
        let k = p[1].max(0.0) / sun[1];
        [p[0] - sun[0] * k, 0.0, p[2] - sun[2] * k]
    };
    // Candidates of a kind: every instance and mesh; the meshes of one tower and
    // the three blades of one tuft of grass together.
    let mut parts: Vec<(&str, Vec<[f64; 3]>)> = Vec::new();
    for (name, n) in &nodes {
        for (k, v) in world_vertices(s, &world, *n).into_iter().enumerate() {
            let joined = name.starts_with("tower@") || (name == "grass" && k % 3 != 0);
            match parts.last_mut() {
                Some((last, all)) if joined && *last == name => all.extend(v),
                _ => parts.push((name, v)),
            }
        }
    }
    let boxes = |kind: &str, shadow: bool| -> Vec<[f64; 4]> {
        parts
            .iter()
            .filter(|(n, _)| n.split('@').next() == Some(kind))
            .map(|(_, v)| {
                let flat = |&p: &[f64; 3]| if shadow { cast(p) } else { p };
                bounds(&mut v.iter().map(flat))
            })
            .collect()
    };
    let crowns = boxes("crown", false);
    let nearest = |kind: &str, shadow: bool| {
        boxes(kind, shadow)
            .into_iter()
            // Smaller than this the picture is the rasteriser's, not the
            // object's: an instance of 2-3 px has its ROI in a closer scene.
            .filter(|b| (b[2] - b[0]).max(b[3] - b[1]) >= if shadow { 24.0 } else { 8.0 })
            .filter(|b| b[0] > 16.0 && b[1] > 16.0 && b[2] < fw - 16.0 && b[3] < fh - 16.0)
            .min_by(|a, b| {
                let d = |b: &[f64; 4]| {
                    if kind != "trunk" {
                        return (b[0] + b[2] - fw).hypot(b[1] + b[3] - fh);
                    }
                    // A trunk shows under its crown only far from the camera
                    // (flatter view) and in the first row of a forest.
                    let (x, y) = ((b[0] + b[2]) / 2.0, b[3]);
                    let hidden = crowns
                        .iter()
                        .any(|c| c[0] < x && x < c[2] && c[1] < y && y < c[3]);
                    b[3] + if hidden { fh } else { 0.0 }
                };
                d(a).total_cmp(&d(b))
            })
    };
    let mut out = Vec::new();
    for name in [
        "tile-plains",
        "tile-forest",
        "tile-rock",
        "tile-river",
        "tile-ford",
        "crown",
        "trunk",
        "hill",
        "shrub",
        "water",
        "rock",
        "grass",
        "pebble",
        "bush",
        "wall",
        "gate",
        "tower",
        "house",
        "gable",
        "flat-roof",
    ] {
        if let Some(mut b) = nearest(name, false) {
            if matches!(name, "tile-river" | "tile-ford" | "water") {
                // One tile of water is a flat colour: with its surroundings.
                b = [b[0] - 12.0, b[1] - 12.0, b[2] + 12.0, b[3] + 12.0];
            }
            if name == "grass" {
                // Blades of 1-2 px.
                b = [b[0] - 8.0, b[1] - 8.0, b[2] + 8.0, b[3] + 8.0];
            }
            out.push(windows(name, b, css));
        }
    }
    // Every unit in the frame: its model, its three bars and its flag.
    let units = unit_nodes(s);
    for u in s.atk.iter().chain(&s.def) {
        for (label, kinds) in [
            ("unit", &["unit"][..]),
            ("bars", &["frame", "hp", "morale", "ammo"]),
            ("flag", &["flag"]),
        ] {
            let part = |name: &str| {
                let (kind, id) = name.split_once('@').expect("part");
                id == u.spawn.id && kinds.contains(&kind)
            };
            let points = units.iter().filter(|(name, _)| part(name));
            let points: Vec<[f64; 3]> = points
                .flat_map(|(_, n)| world_vertices(s, &world, *n))
                .flatten()
                .collect();
            let b = bounds(&mut points.into_iter());
            if b[0] > 4.0 && b[1] > 4.0 && b[2] < fw - 4.0 && b[3] < fh - 4.0 {
                out.push(windows(&format!("{label}@{}", u.spawn.id), b, css));
            }
        }
    }
    // Surfaces larger than the frame: a box around a point of them.
    let (mid, row) = (f64::from(PLAY_MID_COL), f64::from(PLAY_MID_ROW));
    let mut spots = vec![
        ("margin", [f64::from(PLAY_COL0) - 5.0, 0.04, row]),
        ("frame", [f64::from(PLAY_COL0) - 0.5, 0.04, row]),
        ("ground", [-12.0, 0.0, row]),
        ("background", [-70.0, 0.0, row - 90.0]),
    ];
    // The deploy scenes have their own boxes ([`deploy_rois`]).
    if !s.field.field.deploy_zone_meshes.is_empty() && !board.starts_with(DEPLOY_PREFIX) {
        spots.push(("zone-player", [mid - 3.0, 0.04, row]));
        spots.push(("zone-line", [mid - 0.5, 0.1, row]));
        spots.push(("zone-enemy", [mid + 2.0, 0.05, row]));
    }
    for (name, p) in spots {
        let [x, y] = pixel(view, canvas, p);
        if x > 24.0 && y > 24.0 && x < fw - 24.0 && y < fh - 24.0 {
            out.push(windows(name, [x - 19.0, y - 19.0, x + 19.0, y + 19.0], css));
        }
    }
    // The scenes of the empty board measure its shadows; units cast none (their
    // `castShadow` is off in the web too, see the objects).
    let casters = ["crown", "rock", "bush", "house", "tower"];
    for name in casters.into_iter().filter(|_| units.is_empty()) {
        if let Some(b) = nearest(name, true) {
            let mut r = windows(&format!("shadow:{name}"), b, css);
            r["layer"] = "shadow".into();
            r["casts"] = true.into();
            out.push(r);
        }
    }
    for f in flights {
        out.extend(flight_rois(s, view, canvas, css, f));
    }
    out.extend(m.rois(s, view, canvas, css));
    out
}

/// Draws the board `scene`, writes the frames and the JSON files of `run.sh`.
pub fn run(ctx: &GpuContext, scene: &str) {
    let b = BOARDS
        .iter()
        .chain(&machines::BOARDS)
        .find(|b| b.name == scene)
        .expect("battle scene");
    let (mut s, opts, flights, playback) = build(b);
    let machines = machines::Machines::of(b, &playback);
    let canvas = Canvas::new(f64::from(b.css.0), f64::from(b.css.1), 0.0, 0.0);
    // The frames of the window (`BattleCameraControl::frame`).
    let mut view = BattleView::new(s.field.camera, (0.0, 0.0));
    let at = |view: &BattleView| -> Vec<[f64; 2]> {
        let points = board_points();
        points.iter().map(|&p| pixel(view, &canvas, p)).collect()
    };
    view.frame(&canvas);
    view.render();
    let start = at(&view);
    let mut script = Vec::new();
    for &(wheel, key, frames) in b.script {
        if wheel != 0.0 {
            view.on_wheel(wheel);
        }
        if let Some(k) = key {
            assert!(view.set_pan_key(k, true, false), "pan key {k}");
        }
        for _ in 0..frames {
            view.frame(&canvas);
        }
        if let Some(k) = key {
            view.set_pan_key(k, false, false);
        }
        script.push(json!({ "wheel": wheel, "key": key, "frames": frames }));
    }
    // The page draws its picture in one more frame.
    view.frame(&canvas);
    view.render();
    s.field.camera = view.camera;
    // The tiles before the breach; `tilesAfter` below.
    let tiles = s.field.grid.tiles.clone();
    let before = (!b.breach.is_empty()).then(|| {
        let f = &s.field;
        render_battle_field(ctx, b.css.0, b.css.1, f, &f.camera).expect("render")
    });
    let fallen = breach(b, &mut s);
    let acts = act(b, &mut s, &mut view, &canvas);
    if negative().as_deref() != Some("flat-bars") {
        // `BattleOverlay::drawn`: every frame before it is drawn.
        let eye = view.camera.position;
        let units: Vec<_> = s
            .atk
            .iter()
            .chain(&s.def)
            .map(|u| (u, !u.removed))
            .collect();
        let eye = civ_renderer::geom::Vec3::new(eye.x, eye.y, eye.z);
        billboard_all(&mut s.field.field.scene, &units, eye);
    }
    let arrows = give_orders(b, &mut s);
    // What the board orders, not what the port drew: an arrow per order and,
    // under the pointer, an arrow per selected unit.
    let previews = b.commands.hover.map_or(0, |_| b.commands.selected.len());
    let ordered = b.commands.list.len() + previews;
    assert_eq!(arrows.len(), ordered, "order arrows of {scene:?}");
    let points: Vec<Value> = board_points()
        .iter()
        .zip(start.iter().zip(at(&view)))
        .map(|(p, (a, b))| json!({ "at": p, "start": a, "end": b }))
        .collect();
    let mut roi = if b.name.starts_with(TOWERS_PREFIX) {
        tower_rois(&s, &view, &canvas, b.css, &flights)
    } else {
        rois(b, &s, &view, &canvas, &flights, &machines)
    };
    if b.name.starts_with(DEPLOY_PREFIX) {
        roi.extend(deploy_rois(b, &s, &view, &canvas));
    }
    if let Some(before) = before {
        roi.extend(breach_rois(&s, &view, &canvas, b.css, &fallen));
        // On the clean frame, before a negative test spoils it.
        let f = &s.field;
        let after = render_battle_field(ctx, b.css.0, b.css.1, f, &f.camera).expect("render");
        assert_breach_shows(&roi, &before.data, &after.data, b.css.0);
        before
            .save_png(&out_dir().join("rust_before.png"))
            .expect("png");
    }
    let ghosts: Vec<(f64, f64)> = b
        .commands
        .destinations
        .iter()
        .map(|&(_, c, r)| cell_to_world(f64::from(c), f64::from(r)))
        .collect();
    roi.extend(arrow_rois(&view, &canvas, b.css, &arrows, &ghosts));
    let mut ctx = ctx.clone();
    if negative().as_deref() == Some("aliased") {
        // As an adapter without MSAA: the picture the port drew at map quality
        // below `high` before it had its own antialiasing.
        ctx.msaa_max = 1;
    }
    let ctx = &ctx;
    let mut json = json!({
        "frame": [b.css.0, b.css.1],
        "battle": { "opts": opts, "tiles": tiles },
        "script": script,
        "points": points,
        "roi": roi,
    });
    if b.siege.is_some() {
        json["brickWall"] = brick_wall();
    }
    if !acts.is_empty() {
        json["acts"] = acts.into();
    }
    let has_orders = !b.commands.list.is_empty();
    if has_orders {
        json["orders"] = orders_json(b, &s, &view, &canvas);
    }
    if !b.breach.is_empty() {
        let step = |br: &Breach| match *br {
            Breach::Tile(row) => json!({ "row": row }),
            Breach::Gate => json!({ "gate": true }),
        };
        json["breach"] = b.breach.iter().map(step).collect();
        json["battle"]["tilesAfter"] = json!(s.field.grid.tiles);
    }
    if let Some(name) = spoil(&mut s, &arrows, &fallen, &flights, &machines) {
        // The page compares the data first; a negative test of the picture has to
        // get past it, a test of the data (`WEB_COMPARE_BATTLE_DATA=1`) not.
        if std::env::var_os("WEB_COMPARE_BATTLE_DATA").is_none() {
            json["webOnlyAllowed"] = name.into();
        }
    }
    if !b.atk.is_empty() {
        json["units"] = unit_values(&s).into();
    }
    if b.name.starts_with(TOWERS_PREFIX) {
        // After a negative test: a missing or kept part differs as data too.
        json["towerData"] = tower_data(&s, &flights);
    }
    if !b.orders.is_empty() {
        json["timeline"] = json!({ "steps": steps(b), "now": b.now });
    }
    json["settings"] = setting_lines(ctx, &s.field).into();
    json["objects"] = object_lines(&s).into();
    let batches = battle_batches(&s.field.field);
    json["drawOrder"] = draw_order_json(&batches, &s.field.camera, b.css);
    if has_orders {
        json["arrowDraw"] = arrow_draw(&s, &batches, &arrows, b.css).into();
    }
    let draw = |field: &BattleField| {
        render_battle_field(ctx, b.css.0, b.css.1, field, &field.camera).expect("render")
    };
    let img = draw(&s.field);
    assert_eq!(img.data, draw(&s.field).data, "deterministic frame");
    let dir = out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    // The two ends of the shadow layer of compare.mjs.
    let mut field = s.field.clone();
    field.renderer.shadow_map_enabled = false;
    draw(&field)
        .save_png(&dir.join("rust_lit.png"))
        .expect("png");
    let f = &mut field.field;
    for l in &mut f.lights {
        if f.scene.nodes[l.node].cast_shadow {
            l.intensity = 0.0;
        }
    }
    draw(&field)
        .save_png(&dir.join("rust_dark.png"))
        .expect("png");
    std::fs::write(dir.join("map.json"), "{}").expect("map.json");
    std::fs::write(dir.join("scene.json"), json.to_string()).expect("scene.json");
    report(&format!(
        "WEB COMPARE: scene {scene:?} frame {}x{}, {} batches, camera dist {}, written {}",
        b.css.0,
        b.css.1,
        batches.len(),
        s.field.camera.dist,
        dir.display()
    ));
}

/// The wall of a city with `mury` (`brickRed`): the colour of every mesh.
fn brick_wall() -> Value {
    let opts = SiegeWallOpts::battle(8.0, 1.0);
    let wall = build_siege_wall_web_id("rzym", &opts.with_brick_red(true));
    let colors: Vec<String> = wall
        .scene
        .meshes()
        .iter()
        .filter_map(|&n| wall.scene.material_of(n))
        .inspect(|m| assert_eq!(m.kind, MaterialKind::Standard))
        .map(|m| format!("{:06x}", m.color.expect("colour").to_hex()))
        .collect();
    json!({
        "civ": "rzym", "colors": colors,
        "opts": { "lengthTiles": 8, "tileSize": 1, "height": 2.5, "gateWidthTiles": 2, "kind": "mur" },
    })
}
