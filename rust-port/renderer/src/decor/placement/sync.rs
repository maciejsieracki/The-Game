//! Forest / jungle clumps, dunes and oases of the map window kept between
//! frames (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223).
//!
//! The pin (`07d2fbd72`, `gra/src/render/scene.ts`) places them once in
//! `buildScene` (`:2348-2374`, `:2568-2607`) and afterwards only hides or
//! dims them: `hideDecorAtHex` (`:3172-3216`, for good), `syncForestForUnits`
//! (`:3164-3170`) and `applyZoomLodDecor` (`:3252-3513`). The window gets
//! whole frames instead of events, so [`DecorSync`] turns each frame into
//! those calls over the existing [`ForestPlacement`] / [`DesertPlacement`]:
//! - a hex of the frame's hidden set ([`solid_hidden_hexes`]: cities, placed
//!   wonders, improvements that hide the decor) → `hideDecorAtHex`. Which
//!   hexes those are is decided only there, never here;
//! - a hex that lost `Nakladka.Las` → `hideDecorAtHex` too
//!   (`finalizeHexClearing`, `main.ts:17008-17018`; `:16799-16802`);
//! - a hex that gained it (no event of the pin does that; also the first
//!   frame) → the clumps are placed again, the hidden hexes stay hidden.
//!
//! A hide is for good, as in the pin: a hex that leaves the set (razed city,
//! removed improvement) keeps its decor hidden until the scene is built again
//! (session load). The terrain solids of the window follow the set of the
//! current frame instead, so a hill comes back there while its forest does not
//! (the pin keeps both hidden); one rule for both is topic HIDE-DECOR-ZRODLO.
//!
//! Drawing is not done here. [`DecorSync::forest_revision`] and
//! [`DecorSync::desert_revision`] grow only when a drawn instance or its fog
//! brightness changed (keys of the GPU batch cache).
//!
//! [`solid_hidden_hexes`]: crate::view::solid_hidden_hexes

use std::collections::HashSet;

use super::desert::{place_desert, DesertHexInput, DesertPlacement};
use super::{place_forests, ForestHexInput, ForestPlacement};
use crate::core::fog_dim::fog_brightness_for_hex;
use crate::pick::hex::HexCoord;
use crate::pick::terrain::Terrain;
use crate::view::FogSets;

/// Forest and desert decor of one map between frames.
#[derive(Debug)]
pub struct DecorSync {
    seed: i32,
    map_height: u32,
    forests: ForestPlacement,
    desert: DesertPlacement,
    /// Hexes with a clump instance in `forests`.
    placed: HashSet<HexCoord>,
    /// Hexes with `Nakladka.Las` on dry land in the last frame.
    las: Vec<HexCoord>,
    /// `decorHiddenHexKeys` as far as this decor goes: every hex of the
    /// hidden sets so far and every cleared forest.
    hidden: HashSet<HexCoord>,
    /// Drawn brightness per instance (0 = hidden), draw order.
    forest_drawn: Vec<f64>,
    desert_drawn: Vec<f64>,
    forest_revision: u64,
    desert_revision: u64,
    placements: u64,
}

impl DecorSync {
    /// Dunes and oases of the static terrain `grid` (`map.hexes` order);
    /// `seed` is `map.seed | 0`, `map_height` is `map.wysokoscR`. The forest
    /// comes with the first [`Self::sync`].
    #[must_use]
    pub fn new(
        seed: i32,
        map_height: u32,
        grid: impl IntoIterator<Item = (HexCoord, Terrain)>,
    ) -> Self {
        let desert: Vec<DesertHexInput> = grid
            .into_iter()
            .map(|(coord, terrain)| DesertHexInput { coord, terrain })
            .collect();
        Self {
            seed,
            map_height,
            forests: place_forests(seed, map_height, &[]),
            desert: place_desert(seed, &desert),
            placed: HashSet::new(),
            las: Vec::new(),
            hidden: HashSet::new(),
            forest_drawn: Vec::new(),
            desert_drawn: Vec::new(),
            forest_revision: 0,
            desert_revision: 0,
            placements: 0,
        }
    }

    /// Brings the decor to one frame: `hexes` in `map.hexes` order,
    /// `decor_hidden` = the hidden set of the frame
    /// ([`crate::view::solid_hidden_hexes`]), `unit_hexes` = the hexes of the
    /// displayed units (`unitForestHexKeys`, `main.ts:14554-14562`).
    pub fn sync(
        &mut self,
        hexes: impl IntoIterator<Item = ForestHexInput>,
        decor_hidden: &HashSet<HexCoord>,
        unit_hexes: impl IntoIterator<Item = HexCoord>,
        fog: &FogSets,
    ) {
        let forest: Vec<ForestHexInput> = hexes
            .into_iter()
            .filter(|h| h.las && h.terrain.is_dry_land())
            .collect();
        let mut replaced = false;
        if !forest.iter().map(|h| &h.coord).eq(&self.las) {
            let now: HashSet<HexCoord> = forest.iter().map(|h| h.coord).collect();
            let cut: Vec<HexCoord> = self
                .las
                .iter()
                .filter(|h| !now.contains(h))
                .copied()
                .collect();
            for h in cut {
                self.hide(h);
            }
            if !now.is_subset(&self.placed) {
                self.forests = place_forests(self.seed, self.map_height, &forest);
                for h in &self.hidden {
                    self.forests.hide_decor_at_hex(*h);
                }
                self.placed = now;
                self.placements += 1;
                replaced = true;
            }
            self.las = forest.iter().map(|h| h.coord).collect();
        }
        for h in decor_hidden {
            self.hide(*h);
        }
        self.forests.sync_forest_for_units(unit_hexes);

        let brightness =
            |h: &HexCoord| fog_brightness_for_hex(h, &fog.visible, &fog.explored, true);
        let forest_drawn: Vec<f64> = self
            .forests
            .layers()
            .flat_map(|l| &l.hexes)
            .map(|h| {
                if self.forests.forest_hidden(*h) {
                    0.0
                } else {
                    brightness(h)
                }
            })
            .collect();
        // New clumps can have the brightness list of the old ones.
        if replaced || forest_drawn != self.forest_drawn {
            self.forest_drawn = forest_drawn;
            self.forest_revision += 1;
        }
        let desert_drawn: Vec<f64> = self
            .desert
            .overlays
            .iter()
            .map(|o| {
                if self.desert.is_decor_hidden(o.hex) {
                    0.0
                } else {
                    brightness(&o.hex)
                }
            })
            .collect();
        if desert_drawn != self.desert_drawn {
            self.desert_drawn = desert_drawn;
            self.desert_revision += 1;
        }
    }

    /// `hideDecorAtHex(hexKey)`.
    fn hide(&mut self, hex: HexCoord) {
        if self.hidden.insert(hex) {
            self.forests.hide_decor_at_hex(hex);
            self.desert.hide_decor_at_hex(hex);
        }
    }

    /// Forest / jungle clumps with their hidden hexes.
    #[must_use]
    pub const fn forests(&self) -> &ForestPlacement {
        &self.forests
    }

    /// Dunes and oases with their hidden hexes.
    #[must_use]
    pub const fn desert(&self) -> &DesertPlacement {
        &self.desert
    }

    /// Grows by one with every [`Self::sync`] that changed a drawn clump.
    #[must_use]
    pub const fn forest_revision(&self) -> u64 {
        self.forest_revision
    }

    /// Grows by one with every [`Self::sync`] that changed a drawn dune or
    /// oasis.
    #[must_use]
    pub const fn desert_revision(&self) -> u64 {
        self.desert_revision
    }

    /// How many times the clumps were placed (diagnostics / tests).
    #[must_use]
    pub const fn placements(&self) -> u64 {
        self.placements
    }
}
