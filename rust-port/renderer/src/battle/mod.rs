//! `battle` — MOD-14 "battle 3D" of the P4.4 model catalogue
//! (`dyspozycje/rust-port/p4/P4-4-MODEL-CATALOG.md` §5, row 14; owner
//! decision D-REND-8 = B: the whole 3D battle is part of P4; topic
//! R-RUSTPORT-P4-36-MOD14-BATTLE-3D-Q1, document
//! `dyspozycje/rust-port/p4/P4-36-MOD14-BATTLE-3D.md`).
//!
//! CPU port, 1:1 with the web at pin `edb8fb56`:
//!
//! | web file | module | output | round |
//! |---|---|---|---|
//! | `battle/siegeWall.ts` (1 047 LOC) | [`siege_wall`] | [`siege_wall::SiegeWall`]: the wall group as a [`crate::scene::Scene`] + its `userData` contract | 1 |
//! | `battle/battleScene.ts` (static field: `_buildBattlefield`, margins, `_carveWallTiles`, city interior, deploy zone, constructor lights/fog/camera) | [`field`] | [`field::BattleField`]: [`crate::scene::Scene`] + side tables (instanced meshes, lights, outlines) + render metadata | 2 (topic …-Q2) |
//! | `battle/battleScene.ts` (units, dynamics, picking) | [`units`], [`dynamics`], [`picking`] | units / bars, motion, pick results | 3–5 |
//! | static battlefield + deployment drawn on the GPU (R-CLAUDE-R3D-BITWA-B B1) | `crate::gpu::battle` (feature `gpu`) | offscreen RGBA frame | BITWA-B |
//! | `battle/battleSceneOpen.ts` @ `07d2fbd72` (open-overlay registry; `main.ts:6742`, `:44285` world-camera gate) | [`open`] | [`open::OpenBattleScenes`] | R-CLAUDE-R3D-BITWA-B B1 |
//! | `battle/battleScene.ts` @ `origin/main` (order queue, attack-move, immediate removal of the killed) | [`orders`], [`units::kill_unit`], [`units::PlayerOrder::AttackMove`] | queue state + arrows | REPIN-3D A1 (`dyspozycje/rust-port/p4/P4-REPIN-3D.md`) |
//! | `battle/siegeWall.ts` + `battle/battleScene.ts` @ `origin/main` (palisade `kind`, `buildPalisade`, `buildWallTower`, `_placeSiegeTowers`, `fortKind`) | [`siege_wall::build_palisade`], [`siege_towers`], [`units::place_siege_wall_fort`] | palisade / tower models + placed towers | REPIN-3D A2 |
//! | `battle/battleScene.ts` @ `origin/main` (`_destroyTowerAtRow`, `_fireSiegeTowers`, `_fireOneTower`, `_breachWallTile` with towers / palisade, `_breachGate` on the palisade) | [`siege_towers::destroy_tower_at_row`], [`siege_towers::fire_siege_towers`], [`siege_towers::fire_one_tower`], [`dynamics::breach_wall_tile_fort`] | tower break / shot, palisade breach | REPIN-3D A3 |
//! | `battle/battleScene.ts` @ `origin/main` (constructor with `fortKind`: `_placeSiegeWall` kind + `_placeSiegeTowers`; Militia / siege towers = spawn DTOs) | [`units::build_battle_scene_with_units_fort`] | the scene with wall towers | REPIN-3D A4 |
//! | `battle/battleScene.ts` @ `origin/main` (parts 4–5 re-pinned: `dynamics.json` / `picking.json` regenerated; `_startFade` → `_removeUnitFromScene`; pickers vs palisade / towers / `fortKind`) | [`units::kill_unit`] (fade + breach catapult), [`picking`] unchanged; [`dynamics::Fade`] / [`dynamics::tick_fades`] = pin-only, kept for the A1 no-op test | picking ignores towers / wall (web: ground meshes + unit groups only) | REPIN-3D A5 |
//!
//! Only the 3D scene is ported here. Battle game logic (turn order, AI,
//! damage) belongs to `domain/combat.rs` (P6.13) and the DOM UI to P5; the
//! scene takes a battle-state DTO and returns a `Scene` tree.
//!
//! Nothing here needs a GPU; `Math.*` goes through [`crate::jsmath`]. Models
//! are verified against vectors produced by running the web code
//! (`tests/battle3d_siege_wall.rs`, `tests/battle3d_field.rs`,
//! `tests/fixtures/battle3d/`).

pub mod clock;
pub mod dynamics;
pub mod field;
pub mod open;
pub mod orders;
pub mod picking;
pub mod playback;
pub mod siege_towers;
pub mod siege_wall;
pub mod units;
pub mod view;

pub use siege_towers::{
    build_wall_tower, destroy_tower_at_row, fire_one_tower, fire_siege_towers, place_siege_towers,
    tower_projectile_kind, SiegeTower, TowerMaterial, TowerShot, TowerShotPlan, TowerTarget,
    TowerVolley, WallTower,
};
pub use siege_wall::{
    attach_row_breach_panels, build_palisade, build_siege_wall, build_siege_wall_web_id, SiegeWall,
    SiegeWallOpts, SiegeWallUserData, WallKind,
};
