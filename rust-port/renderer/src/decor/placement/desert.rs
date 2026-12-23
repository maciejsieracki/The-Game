//! Desert decor on the world map (R-CLAUDE-R3D-DEKOR-PARYTET-20261223):
//! dunes and oases of `Pustynia` hexes, roblox style.
//!
//! Pin `07d2fbd72`, `gra/src/render/scene.ts` (main hex loop, `useStyledDecor`
//! = `renderStyle !== 'civ'`, true for the game style `roblox`):
//! - dune (`:2568-2576`): `buildStyleDune(renderStyle, q, r, x, z,
//!   vis.height + vis.yOffset, map.seed, R)` — present when
//!   `hash2D(q, r, seed, 9) < 0.34` ([`crate::decor::style::build_style_dune`]);
//!   pushed as a styled overlay of the hex;
//! - oasis (`:2594-2607`): one `rnd()` draw of the scene LCG
//!   (`:2041-2045`, `rndState = map.seed`, `Math.imul(s, 1664525) +
//!   1013904223 >>> 0`, `/ 2^32`) for EVERY `Pustynia` hex in
//!   `Object.values(map.hexes)` order; `oasisRoll < 1/6` → `buildOaza()` at
//!   `(x, baseY, z)`, `rotation.y = rotacjaOazy(q, r, map.seed)`, then
//!   `2 × palmCount` more draws (`palmCount = roll < 1/12 ? 1 : 2`) so the
//!   stream stays the one of the old `buildStyleOasis`. The LCG has no other
//!   consumer in the pin (`rnd()` is used only at `:2595-2644`);
//! - visibility (`applyZoomLodDecor`, `:3507-3513`): a styled overlay is
//!   drawn when `zoomFlags.styledDecor && !overlayHidden(hk)` with
//!   `overlayHidden = fogBrightnessForHex(k) <= 0 || decorHiddenHexKeys`
//!   (`:3257-3258`), dimmed by `applyFogDimToObject3D(group, bri)`;
//!   `hideDecorAtHex` hides it for good (`:3174-3177`).
//!
//! The non-styled (`civ`) instanced dunes / pools / palms (`:2577-2592`,
//! `:2608+`) are not the game style and are not ported.

use std::collections::HashSet;

use crate::core::fog_dim::{apply_fog_dim, fog_brightness_for_hex};
use crate::decor::desert::{build_oaza, rotacja_oazy};
use crate::decor::js::world_matrices;
use crate::decor::style::build_style_dune;
use crate::decor::DecorObject;
use crate::geom::{Euler, Mat4, Vec3};
use crate::pick::hex::{axial_to_world, HexCoord, HEX_R};
use crate::pick::terrain::{hash_heksa as hash2d, Terrain};
use crate::scene::ROOT;
use crate::view::FogSets;

/// The scene LCG of `buildScene` (`scene.ts:2041-2045`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SceneLcg {
    state: u32,
}

impl SceneLcg {
    /// `let rndState = map.seed` (`map.seed | 0` as the `Math.imul` input).
    #[must_use]
    pub const fn new(seed: i32) -> Self {
        Self {
            #[allow(clippy::cast_sign_loss)]
            state: seed as u32,
        }
    }

    /// `rnd()`: `rndState = (Math.imul(rndState, 1664525) + 1013904223) >>> 0`,
    /// returns `rndState / 4294967296`.
    pub fn next_f64(&mut self) -> f64 {
        self.state = self
            .state
            .wrapping_mul(1_664_525)
            .wrapping_add(1_013_904_223);
        f64::from(self.state) / 4_294_967_296.0
    }
}

/// Kind of a desert overlay.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum DesertKind {
    /// `buildStyleDune` group.
    Dune,
    /// `buildOaza()` group.
    Oasis,
}

/// One styled overlay (`styledOverlays` entry) of a desert hex.
#[derive(Clone, Debug)]
pub struct DesertOverlay {
    /// Model family.
    pub kind: DesertKind,
    /// `hexKey`.
    pub hex: HexCoord,
    /// The group as the web adds it to the scene (root transform set).
    pub group: DecorObject,
    /// Instance matrix over the kind's template ([`DesertPlacement::template`]):
    /// template-space → world, so every mesh of the template drawn with
    /// `placement × node matrix` lands where the web draws `group`.
    pub placement: Mat4,
}

/// One hex of the placement input, in `Object.values(map.hexes)` order.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DesertHexInput {
    /// Axial coordinate.
    pub coord: HexCoord,
    /// `terenBazowy`.
    pub terrain: Terrain,
}

/// Dunes and oases of one map plus the permanent `decorHiddenHexKeys`.
#[derive(Clone, Debug, Default)]
pub struct DesertPlacement {
    /// Overlays in `styledOverlays` push order (per hex: dune, then oasis).
    pub overlays: Vec<DesertOverlay>,
    decor_hidden: HashSet<HexCoord>,
    /// Dune template (the first dune with its mesh at the origin) and its
    /// `duneW`.
    dune_template: Option<(DecorObject, f64)>,
}

/// Mesh node of a dune group (`g.add(dune)`, the root's only child).
fn dune_mesh(group: &DecorObject) -> usize {
    group.nodes[ROOT].children[0]
}

/// Places the desert overlays (`scene.ts:2568-2607`). `seed` is
/// `map.seed | 0`.
#[must_use]
pub fn place_desert(seed: i32, hexes: &[DesertHexInput]) -> DesertPlacement {
    let mut rnd = SceneLcg::new(seed);
    let mut overlays = Vec::new();
    let mut dune_template: Option<(DecorObject, f64)> = None;
    for h in hexes {
        if h.terrain != Terrain::Pustynia {
            continue;
        }
        let (q, r) = (h.coord.q, h.coord.r);
        let (x, z) = axial_to_world(h.coord, HEX_R);
        let base_y = h.terrain.top_y();
        if let Some(group) = build_style_dune(q, r, x, z, base_y, seed, HEX_R) {
            // `duneW` (`mapRenderStyle.ts:1922`, the `hash2D` of `build_style_dune`): the icosahedron radius is
            // `R * 0.35 * duneW`, i.e. the template geometry scaled by
            // `duneW / duneW_template`.
            let dune_w = 0.7 + hash2d(q, r, seed, 12) * 0.5;
            let (_, w0) = dune_template.get_or_insert_with(|| {
                let mut t = group.clone();
                let m = dune_mesh(&t);
                t.nodes[m].position = Vec3::new(0.0, 0.0, 0.0);
                t.nodes[m].scale = Vec3::new(1.0, 1.0, 1.0);
                (t, dune_w)
            });
            let k = dune_w / *w0;
            let mesh_world = world_matrices(&group)[1];
            let placement = mesh_world.mul(&Mat4::compose(
                Vec3::new(0.0, 0.0, 0.0),
                crate::geom::Quat::from_euler(Euler::xyz(0.0, 0.0, 0.0)),
                Vec3::new(k, k, k),
            ));
            overlays.push(DesertOverlay {
                kind: DesertKind::Dune,
                hex: h.coord,
                group,
                placement,
            });
        }
        let roll = rnd.next_f64();
        if roll < 1.0 / 6.0 {
            let palm_count = if roll < 1.0 / 12.0 { 1 } else { 2 };
            let mut group = build_oaza();
            let root = &mut group.nodes[ROOT];
            root.position = crate::geom::Vec3::new(x, base_y, z);
            root.set_rotation(Euler::xyz(0.0, rotacja_oazy(q, r, seed), 0.0));
            let placement = root.local_matrix();
            overlays.push(DesertOverlay {
                kind: DesertKind::Oasis,
                hex: h.coord,
                group,
                placement,
            });
            for _ in 0..palm_count {
                rnd.next_f64();
                rnd.next_f64();
            }
        }
    }
    DesertPlacement {
        overlays,
        decor_hidden: HashSet::new(),
        dune_template,
    }
}

impl DesertPlacement {
    /// `hideDecorAtHex(hexKey)` for the styled overlays (`scene.ts:3174-3177`).
    pub fn hide_decor_at_hex(&mut self, hex: HexCoord) {
        self.decor_hidden.insert(hex);
    }

    /// `decorHiddenHexKeys.has(hex)`.
    #[must_use]
    pub fn is_decor_hidden(&self, hex: HexCoord) -> bool {
        self.decor_hidden.contains(&hex)
    }

    /// Number of overlays of `kind`.
    #[must_use]
    pub fn count(&self, kind: DesertKind) -> usize {
        self.overlays.iter().filter(|o| o.kind == kind).count()
    }

    /// Template of `kind` (identity root): `buildOaza()`, or the first dune
    /// with its mesh at the origin; `None` for a kind with no overlay.
    #[must_use]
    pub fn template(&self, kind: DesertKind) -> Option<DecorObject> {
        if self.count(kind) == 0 {
            return None;
        }
        match kind {
            DesertKind::Oasis => Some(build_oaza()),
            DesertKind::Dune => self.dune_template.as_ref().map(|(t, _)| t.clone()),
        }
    }

    /// Overlays of `kind` drawn under `fog` with their fog brightness, in
    /// push order (`applyZoomLodDecor`, `:3507-3513`: skipped when
    /// `fogBrightnessForHex <= 0` or decor-hidden).
    #[must_use]
    pub fn visible_instances(
        &self,
        kind: DesertKind,
        fog: Option<&FogSets>,
    ) -> Vec<(&DesertOverlay, f64)> {
        let empty = HashSet::new();
        let (visible, explored, has_fog) = match fog {
            Some(f) => (&f.visible, &f.explored, true),
            None => (&empty, &empty, false),
        };
        self.overlays
            .iter()
            .filter(|o| o.kind == kind)
            .filter_map(|o| {
                let bri = fog_brightness_for_hex(&o.hex, visible, explored, has_fog);
                (bri > 0.0 && !self.decor_hidden.contains(&o.hex)).then_some((o, bri))
            })
            .collect()
    }

    /// The overlays drawn under `fog` (`applyZoomLodDecor`, `:3507-3513`),
    /// each dimmed by its fog brightness, in push order. `fog = None`: no
    /// fog yet (`hasFog = false`, brightness 1).
    #[must_use]
    pub fn visible_groups(&self, fog: Option<&FogSets>) -> Vec<(&DesertOverlay, DecorObject)> {
        let empty = HashSet::new();
        let (visible, explored, has_fog) = match fog {
            Some(f) => (&f.visible, &f.explored, true),
            None => (&empty, &empty, false),
        };
        let mut out = Vec::new();
        for o in &self.overlays {
            let bri = fog_brightness_for_hex(&o.hex, visible, explored, has_fog);
            if bri <= 0.0 || self.decor_hidden.contains(&o.hex) {
                continue;
            }
            let mut g = o.group.clone();
            apply_fog_dim(&mut g, bri);
            out.push((o, g));
        }
        out
    }
}
