//! Single source of truth for stable entity identifiers (`data/entity-ids.json`).
//!
//! Maps entity type -> Polish display name -> English snake_case ASCII id. The data records
//! carry the same `id` next to their Polish name; a consistency test keeps both in sync.
//! The engine does not use the ids for logic yet (topic DATA-ID-B).

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const ENTITY_IDS_JSON: &str = include_str!("../../data/entity-ids.json");

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EntityIdsFile {
    #[serde(rename = "_opis")]
    pub opis: String,
    pub units: BTreeMap<String, String>,
    pub techs: BTreeMap<String, String>,
    pub civs: BTreeMap<String, String>,
    pub resources: BTreeMap<String, String>,
    pub epochs: BTreeMap<String, String>,
    pub religions: BTreeMap<String, String>,
    pub governments: BTreeMap<String, String>,
}

/// Parses the embedded `entity-ids.json`.
pub fn parse_entity_ids() -> Result<EntityIdsFile, serde_json::Error> {
    serde_json::from_str(ENTITY_IDS_JSON)
}
