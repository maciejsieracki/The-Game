//! The siege machines in motion (R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231): the
//! ram lunge at the gate (`_animateRam`, pin `07d2fbd72`, `battleScene.ts`
//! `:7339-7361`) and the catapult stone at a wall tile (`_attackWallTile` /
//! `_spawnCatapultBoulder`, `:7540-7605`). The web has no other animation of
//! these machines: the arm of the catapult keeps its loaded pose while the stone
//! flies.
//!
//! Two scenes of one board, 64 ms apart in the life of every machine
//! (`now` 608 and 672 ms): two rams (one started 64 ms later) and three
//! catapults whose stones left at 64, 256 and 512 ms, so each frame shows the
//! rams at two points of the lunge and three points of the flight.
//!
//! The rams stand at column 38, one tile further back than the game attacks
//! from (column 39): there a log point at full reach goes into the gate, and no
//! wheel / pan position tried showed both points in both scenes. The game's own
//! cells are compared as data in `tests/battle_machines_web.rs`. Camera, stone
//! starts and ram cells are chosen so that both log points, all three stones and
//! their ground shadows are on screen in both scenes.

use super::*;

use civ_renderer::battle::dynamics::wall_shot_endpoints;

use civ_renderer::battle::field::DEF_FRONT_COL;
use civ_renderer::battle::playback::SceneCall;

const ATK: &[Soldier] = &[
    soldier(11, "Taran", GOLD, 1.0, 1.0).at(38, 76),
    soldier(15, "Taran", GOLD, 1.0, 1.0).at(38, 77),
    soldier(12, "Katapulta", GOLD, 1.0, 1.0).at(35, 79),
    soldier(13, "Katapulta", GOLD, 1.0, 1.0).at(33, 81),
    soldier(14, "Katapulta", GOLD, 1.0, 1.0).at(37, 80),
];
const DEF: &[Soldier] = &[soldier(21, "Hastati", GREEN, 1.0, 1.0).at(43, 78)];
const ORDERS: &[(f64, Order)] = &[
    (64.0, Order::Stone(12, 79)),
    (256.0, Order::Stone(13, 81)),
    (448.0, Order::Ram(11)),
    (512.0, Order::Stone(14, 80)),
    (512.0, Order::Ram(15)),
];

const fn machine_board(name: &'static str, now: f64) -> Board {
    Board {
        name,
        css: (1920, 1200),
        world: ("rownina", false, false),
        siege: Some(("rzym", "mury_kamienne")),
        script: &[
            (-1800.0, None, 75),
            (0.0, Some("KeyD"), 28),
            (0.0, Some("KeyS"), 8),
        ],
        atk: ATK,
        def: DEF,
        orders: ORDERS,
        now,
        ..EMPTY
    }
}

/// `strike`: ram 11 at full reach, ram 15 going out; `recoil`: 64 ms later,
/// ram 11 coming back, ram 15 at full reach.
pub(super) const BOARDS: [Board; 2] = [
    machine_board("battle_machines_strike", 608.0),
    machine_board("battle_machines_recoil", 672.0),
];

/// One catapult stone in flight.
struct Stone {
    /// Unit id of the catapult.
    id: u64,
    node: usize,
    row: i32,
}

/// The moving parts of a `battle_machines_*` board (empty on any other board).
#[derive(Default)]
pub(super) struct Machines {
    /// Unit ids of the rams that lunge.
    rams: Vec<u64>,
    /// In launch order.
    stones: Vec<Stone>,
}

impl Machines {
    pub(super) fn of(b: &Board, playback: &BattlePlayback) -> Self {
        if !b.name.starts_with(MACHINES_PREFIX) {
            return Self::default();
        }
        let rams = b.orders.iter().filter_map(|(_, o)| match o {
            Order::Ram(id) => Some(*id),
            _ => None,
        });
        let launches = playback.calls().iter().filter_map(|c| match c {
            SceneCall::BoulderLaunch { id, row, .. } => Some((id.get(), *row)),
            _ => None,
        });
        let launches: Vec<(u64, i32)> = launches.collect();
        assert_eq!(
            launches.len(),
            playback.boulders().len(),
            "{}: every stone is in flight at `now`",
            b.name
        );
        let rams: Vec<u64> = rams.collect();
        assert_eq!(rams.len(), playback.rams_in_flight(), "{}: rams", b.name);
        let stones = launches.into_iter().zip(playback.boulders());
        Self {
            rams,
            stones: stones
                .map(|((id, row), stone)| Stone {
                    id,
                    node: stone.node,
                    row,
                })
                .collect(),
        }
    }

    /// The parts of the machines for the ROIs and `WEB_COMPARE_DROP_LABEL`:
    /// `head@<ram>` (the point of the log), `arm@<catapult>` (arm, sling and the
    /// stone in it) and `stone@<catapult>` (the stone in flight).
    pub(super) fn nodes(&self, s: &BattleScene3) -> Vec<(String, usize)> {
        let scene = &s.field.field.scene;
        let unit = |id: u64| unit_of(s, id);
        let mut out = Vec::new();
        for &id in &self.rams {
            let children = scene.nodes[unit(id).group].children.iter();
            // The front of the log: the parts 0.2 ahead of the middle, above
            // the runners.
            let head = children.filter(|&&n| {
                let p = scene.nodes[n].position;
                p.z >= 0.2 && p.y > 0.1
            });
            let before = out.len();
            out.extend(head.map(|&n| (format!("head@{id}"), n)));
            assert!(out.len() > before, "ram {id}: no log point found");
        }
        for stone in &self.stones {
            let parts = scene.subtree(unit(stone.id).group).into_iter();
            let arm = parts.filter(|&(n, _)| {
                let name = scene.nodes[n].name.as_str();
                name.starts_with("kt-arm") || name.starts_with("kt-sling") || name == "kt-stone"
            });
            let before = out.len();
            out.extend(arm.map(|(n, _)| (format!("arm@{}", stone.id), n)));
            assert!(out.len() > before, "catapult {}: no arm found", stone.id);
            out.push((format!("stone@{}", stone.id), stone.node));
        }
        out
    }

    /// One window per part, and the ground shadow of every flying stone.
    pub(super) fn rois(
        &self,
        s: &BattleScene3,
        view: &BattleView,
        canvas: &Canvas,
        css: (u32, u32),
    ) -> Vec<Value> {
        let world = s.field.field.scene.world_matrices(None);
        let nodes = self.nodes(s);
        let mut labels: Vec<&String> = nodes.iter().map(|(l, _)| l).collect();
        labels.dedup();
        let project = |pts: &[[f64; 3]]| {
            pts.iter().map(|&p| pixel(view, canvas, p)).fold(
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
            b[0] > 4.0
                && b[1] > 4.0
                && b[2] < f64::from(css.0) - 4.0
                && b[3] < f64::from(css.1) - 4.0
        };
        let mut out = Vec::new();
        for label in labels {
            let points: Vec<[f64; 3]> = nodes
                .iter()
                .filter(|(l, _)| l == label)
                .flat_map(|(_, n)| world_vertices(s, &world, *n))
                .flatten()
                .collect();
            let b = project(&points);
            assert!(inside(&b), "{label} is off the frame: {b:?}");
            out.push(windows(label, b, css));
            if label.starts_with("stone@") {
                // Shadow of a point on the plane y = 0 (the sun of `_initScene`).
                let sun = [20.0, 70.0, -30.0];
                let cast: Vec<[f64; 3]> = points
                    .iter()
                    .map(|p| {
                        let k = p[1].max(0.0) / sun[1];
                        [p[0] - sun[0] * k, 0.0, p[2] - sun[2] * k]
                    })
                    .collect();
                let b = project(&cast);
                assert!(inside(&b), "shadow:{label} is off the frame: {b:?}");
                let mut r = windows(&format!("shadow:{label}"), b, css);
                r["layer"] = "shadow".into();
                r["casts"] = true.into();
                out.push(r);
            }
        }
        out
    }

    /// Negative `ram-still`: every ram at the centre of its tile.
    pub(super) fn still_rams(&self, s: &mut BattleScene3) {
        assert!(!self.rams.is_empty(), "no ram in the scene");
        for &id in &self.rams {
            let (group, col, row) = {
                let u = unit_of(s, id);
                (u.group, u.col, u.row)
            };
            let (x, z) = cell_to_world(f64::from(col), f64::from(row));
            let node = &mut s.field.field.scene.nodes[group];
            node.position.x = x;
            node.position.z = z;
        }
    }

    /// Negative `stone-still`: every stone where it left its catapult.
    pub(super) fn still_stones(&self, s: &mut BattleScene3) {
        assert!(!self.stones.is_empty(), "no stone in the scene");
        // `wall_col` of `_carveWallTiles`.
        let wall_col = (BF_COLS - 2).min(DEF_FRONT_COL + 4);
        for stone in &self.stones {
            let u = unit_of(s, stone.id);
            let (from, _) = wall_shot_endpoints(&s.field.grid, (u.col, u.row), wall_col, stone.row);
            s.field.field.scene.nodes[stone.node].position = from;
        }
    }
}

fn unit_of(s: &BattleScene3, id: u64) -> &PlacedUnit {
    let name = id.to_string();
    let mut all = s.atk.iter().chain(&s.def);
    all.find(|u| u.spawn.id == name).expect("unit")
}
