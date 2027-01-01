//! The signs of the unit tokens and the band of a general in the draw list of
//! the map window (R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231): veteran stars,
//! commander star, Barracks / Forge badges, owner medallion of the stat plate
//! and the 7-hex band (`UnitRenderer.sync`, `units.ts:6204-6237`, pin
//! `07d2fbd72`).
//!
//! The batches are made by the renderer ([`unit_sign_batches`],
//! [`general_ring_batches`]); this module only keeps them: the signs are
//! exported again when a token they depend on or the small-part cut-off of the
//! camera changes, and a batch equal to the last one of its label stays the
//! very same [`SharedBatch`] (`civ_renderer::gpu::list_cache`).
//!
//! In the list of the window the signs are the last objects (after the
//! cities), so a camera step or a glide frame replaces the tail and nothing
//! else ([`is_sign`]).

use std::collections::HashMap;
use std::sync::Arc;

use civ_renderer::gpu::{
    general_ring_batches, unit_sign_batches, MeshBatch, SharedBatch, TokenSignTextures,
    BARRACKS_LABEL, COMMANDER_LABEL, FORGE_LABEL, GENERAL_LABEL, OWNER_LABEL, STARS_LABEL,
};
use civ_renderer::map_units::{MapUnitRenderer, TokenOverlays};
use civ_renderer::pick::three::Mat4;
use civ_renderer::units::overlay::bundled::BundledTokenAssets;

/// Whether a batch of the window list is a sign of a unit or a band.
#[must_use]
pub(super) fn is_sign(b: &SharedBatch) -> bool {
    [
        STARS_LABEL,
        COMMANDER_LABEL,
        BARRACKS_LABEL,
        FORGE_LABEL,
        OWNER_LABEL,
        GENERAL_LABEL,
    ]
    .iter()
    .any(|p| b.label.starts_with(p))
}

/// Replaces the signs at the end of `list[from..to]` with `signs`; `to` is the
/// end of the objects. Returns the new end of the objects.
pub(super) fn replace_signs(
    list: &mut Vec<SharedBatch>,
    from: usize,
    to: usize,
    signs: &[SharedBatch],
) -> usize {
    let at = list[from..to].iter().position(is_sign);
    let start = at.map_or(to, |i| from + i);
    list.splice(start..to, signs.iter().cloned());
    start + signs.len()
}

/// Whether the signs at the end of `list` are exactly `signs`.
#[must_use]
pub(super) fn shows_signs(list: &[SharedBatch], signs: &[SharedBatch]) -> bool {
    let at = list.iter().position(is_sign).unwrap_or(list.len());
    let shown = &list[at..];
    shown.len() == signs.len() && shown.iter().zip(signs).all(|(a, b)| Arc::ptr_eq(a, b))
}

/// What the signs of one visible token depend on.
#[derive(Debug, PartialEq)]
struct TokenKey {
    id: String,
    world: Mat4,
    overlays: TokenOverlays,
}

/// The kept signs of the window list.
#[derive(Debug, Default)]
pub(super) struct SignList {
    textures: TokenSignTextures,
    key: Option<(Option<u64>, Vec<TokenKey>)>,
    tokens: Vec<SharedBatch>,
    bands: Vec<SharedBatch>,
    /// Exports of the token signs (cache diagnostics).
    exports: u64,
}

/// `fresh` with the batches of `old` for every equal batch of a label.
fn keep_equal(old: &[SharedBatch], fresh: Vec<MeshBatch>) -> Vec<SharedBatch> {
    let known: HashMap<&str, &SharedBatch> = old.iter().map(|b| (b.label.as_str(), b)).collect();
    fresh
        .into_iter()
        .map(|b| match known.get(b.label.as_str()) {
            Some(kept) if ***kept == b => Arc::clone(kept),
            _ => Arc::new(b),
        })
        .collect()
}

impl SignList {
    /// Appends the signs of every visible token at the small-part cut-off
    /// `cutoff` (`None` = no LOD), then the bands of the visible generals.
    pub(super) fn extend(
        &mut self,
        units: &MapUnitRenderer,
        cutoff: Option<f64>,
        out: &mut Vec<SharedBatch>,
    ) {
        let visible = units.tokens().filter(|t| t.visible());
        let keys = visible
            .map(|t| TokenKey {
                id: t.id.clone(),
                world: Mat4 {
                    e: t.model.local_matrix(civ_renderer::scene::ROOT).e,
                },
                overlays: t.overlays.clone(),
            })
            .collect();
        let key = (cutoff.map(f64::to_bits), keys);
        if self.key.as_ref() != Some(&key) {
            let fresh = unit_sign_batches(units, &BundledTokenAssets, &mut self.textures, cutoff);
            self.tokens = keep_equal(&self.tokens, fresh);
            self.key = Some(key);
            self.exports += 1;
        }
        // Few generals, and their width follows the camera: compared each time.
        self.bands = keep_equal(&self.bands, general_ring_batches(units));
        out.extend_from_slice(&self.tokens);
        out.extend_from_slice(&self.bands);
    }

    /// Times the token signs were exported.
    #[must_use]
    pub(super) const fn exports(&self) -> u64 {
        self.exports
    }
}
