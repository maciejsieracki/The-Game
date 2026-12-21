//! R-CLAUDE-PM-DISPLAYNAME-A-20261221: display labels of AI owners and city-states in the session state.
//!
//! Web source (pin `07d2fbd72`, `gra/src`):
//! - `ownerDiploLabel` (`main.ts:10500-10538`): label of an AI owner = `resolveOwnerBaseName` +
//!   `sanitizeOwnerDisplayBase` + `formatOwnerDiploLabel`; a city-state reads
//!   `"<city> · <civilization> · miasto-państwo"` (`display-names.ts:262-296`, `:198-206`,
//!   `formatEntityDisplayName` `:17-24`);
//! - `ownerDisplayName` (`main.ts:9431`) is only the cache of the base name (a city name) and is
//!   what `start_plan.ai_owners[].display_name` mirrors; it is NOT the label;
//! - `civDisplayNameForOwner` (`main.ts:10451-10466`): civilization name from `civs.json`.
//!
//! The web derives the label on every read. The port derives it from persisted data (`players`,
//! `cities`, `start_plan`), so the labels are NOT part of the save body in a way that could go stale:
//! `PlayableState::owner_labels` is a derived cache refreshed by [`PlayableState::refresh_owner_labels`]
//! (new session, load of any save - an old save without the field gets it computed on load -, first
//! city of the human, `ai_turn` founding is not hooked: see report). Deterministic: no randomness,
//! only the stored names.
//!
//! Deviation from the web (documented): the `poolCityStateNameForOwner` fallback
//! (`main.ts:10468-10497`) is not ported - it is reachable only when the base name is empty after
//! `resolveOwnerBaseName`, i.e. for an owner with no city, no cached name AND no civilization name.

use std::collections::HashSet;

use serde::{Deserialize, Serialize};

use super::playable::{PlayableCity, PlayableState};
use super::state::p6_6b::display_names::{
    format_owner_diplo_label, is_technical_owner_label, resolve_owner_base_name,
    sanitize_owner_display_base, OwnerCityStateOpts, ResolveOwnerBaseNameInput,
};
use super::PlayerId;
use crate::data::civilizations::{parse_civs, CivsFile};

const HUMAN_OWNER: u64 = 1;

/// Label of one non-human owner (web `ownerDiploLabel`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableOwnerLabel {
    pub owner_id: PlayerId,
    /// Base name before the `" · miasto-państwo"` suffix, e.g. `"Sparta · Grecja"`.
    pub base_name: String,
    /// Full label, e.g. `"Sparta · Grecja · miasto-państwo"` (a full civilization: just its name).
    pub label: String,
    /// Web `isOwnerClusterCityState` for this owner.
    pub is_city_state: bool,
}

fn civ_display_name(civs: &CivsFile, civ_key: &str) -> Option<String> {
    super::city_view::civ_display_name(civs, civ_key)
}

fn as_i64(id: PlayerId) -> i64 {
    i64::try_from(id.get()).unwrap_or(i64::MAX)
}

/// Web `ownerDiploLabel` for one owner (without the unported pool fallback).
fn label_for_owner(
    state: &PlayableState,
    civs: &CivsFile,
    owner: PlayerId,
    simplified: &HashSet<i64>,
    typ_copy: &HashSet<i64>,
) -> Option<PlayableOwnerLabel> {
    let plan = state.start_plan.as_ref()?;
    let opts = OwnerCityStateOpts {
        simplified_owners: Some(simplified),
        typ_copy_owners: Some(typ_copy),
        cities: None,
    };
    let owner_i64 = as_i64(owner);
    let is_city_state =
        super::state::p6_6b::display_names::is_owner_cluster_city_state(owner_i64, Some(&opts));
    let registered = plan.ai_owners.iter().find(|entry| entry.owner_id == owner);
    // Web `civTypeForOwner`: registry civilization, then the player record; a pending same-type
    // rival (no registry entry yet) belongs to the human's civilization.
    let civ_key: String = registered
        .map(|entry| entry.civ_id.clone())
        .or_else(|| {
            state
                .players
                .iter()
                .find(|p| p.id == owner)
                .map(|p| p.civilization.clone())
        })
        .unwrap_or_else(|| state.params.civ_id.clone());
    let civ_display = civ_display_name(civs, &civ_key);
    let city_name: Option<&str> = state
        .cities
        .iter()
        .find(|city: &&PlayableCity| city.owner_id == owner)
        .map(|city| city.name.as_str());
    let cached = registered.map(|entry| entry.display_name.as_str());
    let is_cluster_capital = plan.cluster_capital_owner_ids.contains(&owner);

    let mut base = resolve_owner_base_name(&ResolveOwnerBaseNameInput {
        owner_id: owner_i64,
        cached,
        city_name,
        civ_display_name: civ_display.as_deref(),
        is_city_state,
        is_cluster_capital: Some(is_cluster_capital),
    });
    base = sanitize_owner_display_base(Some(&base), civ_display.as_deref());
    if base.trim().is_empty() {
        base = sanitize_owner_display_base(cached, civ_display.as_deref());
    }
    if base.trim().is_empty() {
        if let Some(civ) = civ_display
            .as_deref()
            .filter(|c| !is_technical_owner_label(Some(c)))
        {
            base = civ.to_owned();
        }
    }
    let formatted = format_owner_diplo_label(&base, owner_i64, Some(&opts));
    let label = if !is_technical_owner_label(Some(&formatted)) && !formatted.trim().is_empty() {
        formatted
    } else if let Some(civ) = civ_display
        .as_deref()
        .filter(|c| !is_technical_owner_label(Some(c)))
    {
        format_owner_diplo_label(civ, owner_i64, Some(&opts))
    } else {
        let trimmed = formatted.trim();
        if trimmed.is_empty() {
            civ_display.clone().unwrap_or_default()
        } else {
            trimmed.to_owned()
        }
    };
    Some(PlayableOwnerLabel {
        owner_id: owner,
        base_name: base,
        label,
        is_city_state,
    })
}

impl PlayableState {
    /// Labels of every non-human owner known to the start plan (registry, city-states, copies,
    /// cluster capitals, pending same-type rivals), ascending by owner id.
    pub fn compute_owner_labels(&self) -> Vec<PlayableOwnerLabel> {
        let Some(plan) = self.start_plan.as_ref() else {
            return Vec::new();
        };
        let Ok(civs) = parse_civs() else {
            return Vec::new();
        };
        let simplified: HashSet<i64> = plan
            .simplified_diplomacy_owners
            .iter()
            .chain(plan.pending_same_type_rival_owner_ids.iter())
            .map(|id| as_i64(*id))
            .collect();
        let typ_copy: HashSet<i64> = plan
            .typ_city_copy_owners
            .iter()
            .map(|id| as_i64(*id))
            .collect();
        let mut owners: Vec<PlayerId> = plan
            .ai_owners
            .iter()
            .map(|entry| entry.owner_id)
            .chain(plan.simplified_diplomacy_owners.iter().copied())
            .chain(plan.typ_city_copy_owners.iter().copied())
            .chain(plan.cluster_capital_owner_ids.iter().copied())
            .chain(plan.pending_same_type_rival_owner_ids.iter().copied())
            .filter(|id| id.get() != HUMAN_OWNER)
            .collect();
        owners.sort();
        owners.dedup();
        owners
            .into_iter()
            .filter_map(|owner| label_for_owner(self, &civs, owner, &simplified, &typ_copy))
            .collect()
    }

    /// Recomputes `start_plan.owner_labels` (empty for a session without a start plan).
    pub fn refresh_owner_labels(&mut self) {
        self.owner_labels = self.compute_owner_labels();
    }
}
