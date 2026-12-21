//! Registry of the **open battle overlays** — port of
//! `battle/battleSceneOpen.ts` (web pin `07d2fbd72`, 35 LOC; topic
//! R-CLAUDE-R3D-BITWA-B-20261221, part B1).
//!
//! The web keeps a module-level `Set<object>`: `BattleScene` registers itself
//! when the overlay mounts (`battleScene.ts:3540` `markBattleSceneOpen(this)`)
//! and unregisters in `dispose()` (`:3764` `markBattleSceneClosed(this)`).
//! `dispose()` legitimately runs twice on the victory path, so a set (not a
//! counter) is used: removing is idempotent.
//!
//! The world map reads it (`main.ts`):
//! - `:6742` the world map is not interactive while a battle is open;
//! - `:44285` `if (!isBattleSceneOpen()) camCtrl.update();` — WASD /
//!   edge-pan must not move the world-map camera under the overlay.
//!
//! Here the registry is a value owned by the caller (no global state); scene
//! identity is an opaque `u64` handle.

use std::collections::BTreeSet;

/// Opaque identity of one battle scene instance (web: the `BattleScene` object).
pub type BattleSceneId = u64;

/// Set of battle scenes currently covering the world map.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct OpenBattleScenes {
    open: BTreeSet<BattleSceneId>,
}

impl OpenBattleScenes {
    /// Empty registry.
    pub fn new() -> Self {
        Self::default()
    }

    /// `markBattleSceneOpen(scene)` — the battle overlay mounted.
    pub fn mark_open(&mut self, scene: BattleSceneId) {
        self.open.insert(scene);
    }

    /// `markBattleSceneClosed(scene)` — the overlay unmounted (idempotent).
    pub fn mark_closed(&mut self, scene: BattleSceneId) {
        self.open.remove(&scene);
    }

    /// `isBattleSceneOpen()` — any battle overlay covers the world map.
    pub fn is_open(&self) -> bool {
        !self.open.is_empty()
    }

    /// `main.ts:44285` gate: the world-map camera controller is updated only
    /// while no battle overlay is open.
    pub fn world_camera_update_allowed(&self) -> bool {
        !self.is_open()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_registry_is_closed() {
        let r = OpenBattleScenes::new();
        assert!(!r.is_open());
        assert!(r.world_camera_update_allowed());
    }

    #[test]
    fn double_dispose_does_not_underflow() {
        // Victory path: dispose() runs twice (onFinish + afterSummary).
        let mut r = OpenBattleScenes::new();
        r.mark_open(1);
        assert!(r.is_open());
        assert!(!r.world_camera_update_allowed());
        r.mark_closed(1);
        r.mark_closed(1);
        assert!(!r.is_open());
        // A later battle still registers correctly.
        r.mark_open(2);
        assert!(r.is_open());
    }

    #[test]
    fn closing_one_of_two_keeps_open() {
        let mut r = OpenBattleScenes::new();
        r.mark_open(1);
        r.mark_open(2);
        r.mark_closed(1);
        assert!(r.is_open());
        r.mark_closed(2);
        assert!(!r.is_open());
        // Closing an unknown scene is a no-op.
        r.mark_closed(99);
        assert!(!r.is_open());
    }
}
