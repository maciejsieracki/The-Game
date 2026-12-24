//! Forest / jungle clumps, dunes and oases of the map window kept between
//! frames (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223).
//!
//! The pin (`07d2fbd72`, `gra/src/render/scene.ts`) places them once in
//! `buildScene` (`:2348-2374`, `:2568-2607`) and afterwards only hides or
//! dims them: `hideDecorAtHex` (`:3172-3216`, for good), `syncForestForUnits`
//! (`:3164-3170`) and `applyZoomLodDecor` (`:3252-3513`). The window gets
//! whole frames instead of events, so [`DecorSync`] turns each frame into
//! those calls over the existing [`ForestPlacement`] / [`DesertPlacement`]:
//! - a hex of the scene's hidden set ([`DecorHiddenHexes`]: cities, placed
//!   wonders, improvements that hide the decor, cut forests) →
//!   `hideDecorAtHex`. Which hexes those are and for how long is decided only
//!   there; the terrain solids follow the same set;
//! - a hex that gained `Nakladka.Las` (no event of the pin does that; also
//!   the first frame) → the clumps are placed again, the hidden hexes stay
//!   hidden.
//!
//! Drawing is not done here. [`DecorSync::forest_revision`] and
//! [`DecorSync::desert_revision`] grow only when a drawn instance or its fog
//! brightness changed (keys of the GPU batch cache).

use std::collections::HashSet;

use super::desert::{place_desert, DesertHexInput, DesertPlacement};
use super::{place_forests, ForestHexInput, ForestPlacement};
use crate::core::fog_dim::fog_brightness_for_hex;
use crate::pick::hex::HexCoord;
use crate::pick::terrain::Terrain;
use crate::view::{DecorHiddenHexes, FogSets};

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
            forest_drawn: Vec::new(),
            desert_drawn: Vec::new(),
            forest_revision: 0,
            desert_revision: 0,
            placements: 0,
        }
    }

    /// Brings the decor to one frame: `hexes` in `map.hexes` order,
    /// `decor_hidden` = the hidden set of the scene, advanced to the frame,
    /// `unit_hexes` = the hexes of the displayed units (`unitForestHexKeys`,
    /// `main.ts:14554-14562`).
    pub fn sync(
        &mut self,
        hexes: impl IntoIterator<Item = ForestHexInput, IntoIter: Clone>,
        decor_hidden: &DecorHiddenHexes,
        unit_hexes: impl IntoIterator<Item = HexCoord>,
        fog: &FogSets,
    ) {
        let forest = hexes
            .into_iter()
            .filter(|h| h.las && h.terrain.is_dry_land());
        let mut replaced = false;
        if !forest.clone().map(|h| h.coord).eq(self.las.iter().copied()) {
            let forest: Vec<ForestHexInput> = forest.collect();
            self.las = forest.iter().map(|h| h.coord).collect();
            if !self.las.iter().all(|h| self.placed.contains(h)) {
                self.forests = place_forests(self.seed, self.map_height, &forest);
                self.placed = self.las.iter().copied().collect();
                self.placements += 1;
                replaced = true;
            }
        }
        for h in decor_hidden.iter() {
            if !self.forests.is_decor_hidden(*h) {
                self.forests.hide_decor_at_hex(*h);
                self.desert.hide_decor_at_hex(*h);
            }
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
