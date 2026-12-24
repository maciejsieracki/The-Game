//! Map objects of the session map (R-CLAUDE-R3D-MGLA-WOJNY-B): unit tokens,
//! cities with their outlines, decor (forest / jungle clumps, improvements,
//! deposits, villages) and wonders over the whole session map, under the fog
//! of war like the web.
//!
//! Nothing is modelled or placed here: the CPU renderers already port the web
//! (`MapUnitRenderer`, `CityRenderer`, `WonderRenderer`, `ForestPlacement`,
//! `MapObjectsLayer`). This module owns one of each for the session map and
//! calls them in the order of the pin (`07d2fbd72`, `gra/src/main.ts`):
//! - `syncWonderRender()` (`:4315-4318`): `wonderRenderer.sync(...)` then
//!   `reapplyWonderHexDecorHides()` (`:4311-4313`, forest hidden on wonder
//!   hexes, `hideDecorAtHex`);
//! - `refreshFog()` (`:13475-13519`):
//!   - `syncVillageMeshes()` (`:13489`) and the resource / improvement /
//!     settlement fog (`:13495-13497`, `:13507-13509`) →
//!     [`MapObjectsLayer::sync_snapshot`] (explored → `applyFogDimToObject3D`
//!     × `FOG_EXPLORED_BRIGHTNESS`, unexplored → `group.visible = false`);
//!   - `syncUnitsRender(visibleUnitsList(vis))` (`:13502`, `:13511`) with
//!     `unitsVisibleOnMap` (`game/visibility.ts:327-336`): own units always,
//!     garrisoned foreign units never, other foreign units only on a visible
//!     hex (explored is not enough) → [`units_visible_on_map`];
//!   - `cityRenderer.applyFogVisibility(vis, fogOn, ME())`
//!     (`render/cities.ts:740-763`): foreign cities only on a visible hex,
//!     the outline follows its city — hidden, not dimmed;
//!   - `wonderRenderer.applyFogVisibility(vis, fogOn)`
//!     (`render/wonderRenderer.ts:114-123`): every wonder (own too) only on a
//!     visible hex;
//! - forest / jungle: `applyLasFog` (`render/scene.ts:3307-3328`) at draw
//!   time (`gpu::forest_batches` with the fog sets).
//!
//! Zoom LOD (`render/zoomLod.ts:50-110`, `scene.ts:3252-3392`): with
//! `styledDecor = false` (levels 2+) the forest / jungle instances, the
//! mountain / hill solids and the coast instances are hidden; units, cities,
//! improvements, deposits, villages and wonders are not LOD-gated in the pin.
//! The flag is applied by the GPU draw list (`gpu::session_object_batches`).
//!
//! River ribbons (R-CLAUDE-R3D-RZEKI-GPU-20261222): built once from the
//! static map in [`SessionObjects::new`] ([`super::rivers`]), fogged at draw
//! time (`gpu::session_object_batches`, `applyZoomLodDecor` river loop of
//! `scene.ts:3431-3508`).
//!
//! `hideDecorAtHex` on city, wonder and improvement hexes (forest and
//! desert here, solids / coast in `gpu::session_world_batches` from [`SessionObjects::decor_hidden`]).
//!
//! Not done here (no input in the session payload yet, debt for the window
//! topic): `syncForestForUnits(unitForestHexKeys)` (`main.ts:14554-14562`,
//! forest thinned under visible units) and the unit selection / highlight
//! overlays.

use std::collections::{HashMap, HashSet};

use civ_view_model as vm;

use super::rivers::river_ribbons_of_view;
use super::{map_view, CompactSessionMap, SessionMapError};
use crate::decor::placement::desert::{place_desert, DesertHexInput, DesertPlacement};
use crate::decor::placement::{place_forests, ForestHexInput, ForestPlacement};
use crate::improvements::sync::{ExternalInputs, MapObjectsInput, MapObjectsLayer};
use crate::map_units::MapUnitRenderer;
use crate::models::cities::outline::CityMapOutlineKind;
use crate::models::cities::renderer::{City, CityRenderOptions, CityRenderer};
use crate::models::unit_core::registry::NotYetPorted;
use crate::models::wonders::{PlacedWonder, WonderRenderOptions, WonderRenderer};
use crate::pick::hex::HexCoord;
use crate::pick::terrain::Terrain;
use crate::rivers::{RiverRibbonError, RiverRibbons, DEFAULT_RIVER_RENDER_STAGE};
use crate::view::{pick_hex, seed_i32, solid_hidden_hexes, terrain, FogSets, ViewAdapterError};

/// One frame of session map objects (what the caller reads from the
/// `render_session` frame).
#[derive(Debug, Clone, Default)]
pub struct SessionObjectsFrame {
    /// `frame.hexState`, full (one entry per hex, `hexes` order).
    pub hex_state: Vec<vm::HexDynDto>,
    /// All units of the frame (filtered here with [`units_visible_on_map`]).
    pub units: Vec<vm::UnitViewDto>,
    /// Cities (`cityRenderer.sync` input).
    pub cities: Vec<City>,
    /// Placed wonders (`placedWonderSnapshot()`).
    pub wonders: Vec<PlacedWonder>,
    /// `ME()`: the viewing player (legacy owner id).
    pub me: i64,
    /// `cityMapOutlineKindForOwner(ownerId)` (`main.ts:2972`, `:22660-22675`)
    /// for foreign owners (diplomacy is not read here); `ME()` is always
    /// `'player'`, an owner absent here has no outline.
    pub outline_kinds: HashMap<i64, CityMapOutlineKind>,
}

/// `unitsVisibleOnMap(units, vis, ME())` (`game/visibility.ts:327-336`);
/// with the fog off every unit is listed (`visibleUnitsList(ALL_KEYS)`,
/// `main.ts:13511`).
#[must_use]
pub fn units_visible_on_map(
    units: &[vm::UnitViewDto],
    fog: &FogSets,
    me: i64,
) -> Vec<vm::UnitViewDto> {
    units
        .iter()
        .filter(|u| {
            let own = u.owner_id.legacy_i64() == me;
            if u.in_garnizon {
                return own;
            }
            own || !fog.fog_on || fog.visible.contains(&HexCoord::new(u.hex.q, u.hex.r))
        })
        .cloned()
        .collect()
}

/// The object renderers of the session map.
#[derive(Debug)]
pub struct SessionObjects {
    /// Map seed (`map.seed | 0`).
    pub seed: i32,
    /// Unit tokens.
    pub units: MapUnitRenderer,
    /// City models and outlines.
    pub cities: CityRenderer,
    /// Wonder models.
    pub wonders: WonderRenderer,
    /// Forest / jungle clumps (rebuilt from `hexState.nakladka`).
    pub forests: ForestPlacement,
    /// Dunes and oases of the desert hexes (static terrain; placed again only
    /// when a hex leaves [`Self::decor_hidden`]).
    pub desert: DesertPlacement,
    /// Improvements, deposits, villages.
    pub map_objects: MapObjectsLayer,
    /// River ribbons of the static map (default river stage).
    pub rivers: RiverRibbons,
    /// `decorHiddenHexKeys` of the last frame ([`solid_hidden_hexes`]: city,
    /// placed wonder and improvement hexes); applied to the terrain solids / coast
    /// by `gpu::session_world_batches`.
    pub decor_hidden: HashSet<HexCoord>,
    view: vm::MapViewDto,
    grid: Vec<(HexCoord, Terrain)>,
    map_height: u32,
}

/// The dunes and oases of the hex grid, nothing hidden.
fn desert_of(seed: i32, grid: &[(HexCoord, Terrain)]) -> DesertPlacement {
    let input: Vec<DesertHexInput> = grid
        .iter()
        .map(|&(coord, terrain)| DesertHexInput { coord, terrain })
        .collect();
    place_desert(seed, &input)
}

impl SessionObjects {
    /// Empty renderers over the hex grid of the compact session map `map`
    /// (the same [`map_view`] as the terrain).
    ///
    /// # Errors
    ///
    /// [`SessionObjectsError::Map`] for a defective compact map,
    /// [`SessionObjectsError::Rivers`] when the river render paths are not
    /// 1:1 with the rivers.
    pub fn new(map: &CompactSessionMap) -> Result<Self, SessionObjectsError> {
        let view = map_view(map).map_err(SessionObjectsError::Map)?;
        let rivers = river_ribbons_of_view(&view, DEFAULT_RIVER_RENDER_STAGE)
            .map_err(SessionObjectsError::Rivers)?;
        let grid: Vec<(HexCoord, Terrain)> = view
            .hexes
            .iter()
            .map(|h| (pick_hex(h.coord), terrain(h.teren_bazowy)))
            .collect();
        let seed = seed_i32(view.seed);
        Ok(Self {
            desert: desert_of(seed, &grid),
            seed,
            units: MapUnitRenderer::new(grid.clone()),
            cities: CityRenderer::new(grid.clone()),
            wonders: WonderRenderer::new(grid.clone()),
            forests: place_forests(seed, view.height, &[]),
            decor_hidden: HashSet::new(),
            map_objects: MapObjectsLayer::new(),
            rivers,
            map_height: view.height,
            view,
            grid,
        })
    }

    /// Coordinates of every hex of the map (`hexes` order).
    pub fn hexes(&self) -> impl Iterator<Item = HexCoord> + '_ {
        self.grid.iter().map(|(h, _)| *h)
    }

    /// Synchronises every renderer with `frame` and applies the fog `fog`
    /// in the pin order (module docs).
    ///
    /// # Errors
    ///
    /// [`SessionObjectsError`] for a `hexState` of the wrong length or a
    /// missing unit model builder.
    pub fn sync(
        &mut self,
        frame: &SessionObjectsFrame,
        ext: &ExternalInputs,
        fog: &FogSets,
    ) -> Result<(), SessionObjectsError> {
        if frame.hex_state.len() != self.grid.len() {
            return Err(SessionObjectsError::Adapter(
                ViewAdapterError::LengthMismatch {
                    field: "hexState",
                    expected: self.grid.len(),
                    actual: frame.hex_state.len(),
                },
            ));
        }
        // Forest placement (`scene.ts:2348-2374`) from `nakladka === Las`.
        let forest_input: Vec<ForestHexInput> = self
            .grid
            .iter()
            .zip(&frame.hex_state)
            .map(|((coord, terrain), d)| ForestHexInput {
                coord: *coord,
                terrain: *terrain,
                las: d.nakladka == vm::Nakladka::Las,
            })
            .collect();
        self.forests = place_forests(self.seed, self.map_height, &forest_input);

        // syncWonderRender (its hides: with the cities below).
        self.wonders
            .sync(&frame.wonders, WonderRenderOptions::default());

        // cityRenderer.sync.
        let city_hexes: HashSet<HexCoord> = frame
            .cities
            .iter()
            .map(|c| HexCoord::new(c.q, c.r))
            .collect();
        let me = frame.me;
        let kinds = &frame.outline_kinds;
        let outline_kind = move |owner: i32| {
            let owner = i64::from(owner);
            if owner == me {
                Some(CityMapOutlineKind::Player)
            } else {
                kinds.get(&owner).copied()
            }
        };
        let opts = CityRenderOptions {
            get_map_outline_kind: Some(&outline_kind),
            ..CityRenderOptions::default()
        };
        self.cities.sync(&frame.cities, &opts);
        // hideDecorAtHex on city, wonder and improvement hexes
        // (`view::decor_hide`): forest and desert here, solids / coast by the caller.
        let wonder_hexes = frame.wonders.iter().map(|w| HexCoord::new(w.q, w.r));
        let hidden = solid_hidden_hexes(
            &self.view,
            &frame.hex_state,
            city_hexes.iter().copied().chain(wonder_hexes),
        )
        .map_err(SessionObjectsError::Adapter)?;
        // The desert overlays are placed once and only collect hides: a hex
        // that left the set (razed city) needs them placed again.
        if !self.decor_hidden.is_subset(&hidden) {
            self.desert = desert_of(self.seed, &self.grid);
        }
        for h in &hidden {
            self.forests.hide_decor_at_hex(*h);
            self.desert.hide_decor_at_hex(*h);
        }
        self.decor_hidden = hidden;

        // refreshFog: villages + object fog.
        let input = MapObjectsInput::from_dto(&self.view, &frame.hex_state)
            .map_err(SessionObjectsError::Adapter)?;
        self.map_objects.sync_snapshot(&input, ext, fog);

        // syncUnitsRender(visibleUnitsList(vis)).
        self.units.set_city_hex_keys(city_hexes);
        let visible = units_visible_on_map(&frame.units, fog, frame.me);
        self.units
            .sync(&visible, None)
            .map_err(SessionObjectsError::Units)?;

        // applyFogVisibility of cities and wonders.
        let me = i32::try_from(frame.me).map_err(|_| SessionObjectsError::Owner(frame.me))?;
        self.cities
            .apply_fog_visibility(&fog.visible_keys, fog.fog_on, me);
        self.wonders
            .apply_fog_visibility(&fog.visible_keys, fog.fog_on);
        Ok(())
    }
}

/// A frame [`SessionObjects::sync`] cannot take.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SessionObjectsError {
    /// Defective compact map.
    Map(SessionMapError),
    /// Adapter defect (e.g. `hexState` length).
    Adapter(ViewAdapterError),
    /// A unit model builder is missing.
    Units(NotYetPorted),
    /// `ME()` does not fit the city renderer's `i32`.
    Owner(i64),
    /// River render paths not 1:1 with the rivers.
    Rivers(RiverRibbonError),
}

impl std::fmt::Display for SessionObjectsError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Map(e) => write!(f, "session map: {e}"),
            Self::Adapter(e) => write!(f, "view adapter: {e}"),
            Self::Units(e) => write!(f, "units: {e:?}"),
            Self::Owner(o) => write!(f, "viewer owner {o} does not fit i32"),
            Self::Rivers(e) => write!(f, "rivers: {e}"),
        }
    }
}

impl std::error::Error for SessionObjectsError {}
