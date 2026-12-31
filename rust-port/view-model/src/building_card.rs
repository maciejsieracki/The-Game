//! R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231: building card values computed by the engine (web `buildingAdapter.ts`
//! at pin `07d2fbd72`: `buildingEffectAtLevel`, `buildingWorkCost`, `buildingStockCost`, `buildingUpkeep`,
//! `buildingResourceUpkeep`, `cumulativeMnoznikForBuildingId`, `buildingStructuralDefenseBonusLine`, `stockResourceLabel`).
//!
//! Answer of `GetBuildingCardRules` (key `buildingCardRules`). The JSON fields (camelCase) match the front type
//! `BuildingCardRulesDto` in `viewmodel/types.ts`. The maps keep their order (the key order of the web data, e.g.
//! `drewno, kamien, cegla`), because the card lists them in that order. On the wire they are plain JSON objects.
//!
//! Static data (`baza`, `przyrost`, costs, names) is not repeated here: the static catalog (`GetStaticCatalog`) carries
//! it raw. This answer holds only the values that depend on level, difficulty, pace and session state.

use std::fmt;

use serde::de::{MapAccess, Visitor};
use serde::ser::SerializeMap;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// Gap: civilization bonuses (web `BuildingCardCityState.civBonusy`, passed to `buildingWorkCost`) are not part of
/// the query. The work cost is computed without them, as the building catalog does (`era_building_catalog`). Listed in `gaps`.
pub const GAP_CIV_BONUSY: &str = "civBonusy";

/// Gap names of this answer, in report-table order.
pub const KNOWN_BUILDING_CARD_GAPS: [&str; 1] = [GAP_CIV_BONUSY];

/// Map `key -> number` that keeps its insertion order (serialized as a JSON object).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct OrderedNumberMap(pub Vec<(String, f64)>);

/// Map `key -> list of numbers` that keeps its insertion order (serialized as a JSON object).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct OrderedNumberListMap(pub Vec<(String, Vec<f64>)>);

/// Map `key -> text` that keeps its insertion order (serialized as a JSON object).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct OrderedStringMap(pub Vec<(String, String)>);

macro_rules! impl_ordered_map {
    ($name:ident, $value:ty) => {
        impl Serialize for $name {
            fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
                let mut map = serializer.serialize_map(Some(self.0.len()))?;
                for (key, value) in &self.0 {
                    map.serialize_entry(key, value)?;
                }
                map.end()
            }
        }

        impl<'de> Deserialize<'de> for $name {
            fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
                struct MapVisitor;
                impl<'de> Visitor<'de> for MapVisitor {
                    type Value = $name;
                    fn expecting(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
                        f.write_str("a JSON object")
                    }
                    fn visit_map<A: MapAccess<'de>>(
                        self,
                        mut access: A,
                    ) -> Result<Self::Value, A::Error> {
                        let mut out = Vec::new();
                        while let Some((key, value)) = access.next_entry::<String, $value>()? {
                            if out.iter().any(|(k, _): &(String, $value)| *k == key) {
                                return Err(serde::de::Error::custom(format!(
                                    "duplicate key {key}"
                                )));
                            }
                            out.push((key, value));
                        }
                        Ok($name(out))
                    }
                }
                deserializer.deserialize_map(MapVisitor)
            }
        }
    };
}

impl_ordered_map!(OrderedNumberMap, f64);
impl_ordered_map!(OrderedNumberListMap, Vec<f64>);
impl_ordered_map!(OrderedStringMap, String);

/// Building card values (answer of `GetBuildingCardRules`). Every field has its source in the engine; fields the engine
/// does not carry in this query are listed in [`BuildingCardRulesDto::gaps`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct BuildingCardRulesDto {
    /// `buildingEffectAtLevel(baza, przyrost, displayLevel)` per yield key (the 7 keys of `Efekty` without `mnoznik`).
    pub yield_at_display_level: OrderedNumberMap,
    /// `buildingEffectAtLevel(baza, przyrost, l)` for l = 1..maksPoziom (index l-1) per yield key.
    pub yield_scale: OrderedNumberListMap,
    /// `buildingHappinessAtLevel(budynek, displayLevel)`; `null` when the building gives no happiness (`dajeSzczescie`).
    pub zadowolenie_at_display_level: Option<f64>,
    /// `buildingHappinessAtLevel(budynek, l)` for l = 1..maksPoziom. Empty list = no scale (web `null`).
    pub zadowolenie_scale: Vec<f64>,
    /// `mnoznikRoleForBuildingId(id)`: `pancerz`, `parametry` or `null`.
    pub mnoznik_role: Option<String>,
    /// `cumulativeMnoznikForBuildingId(id, ALL_BUILDINGS)`.
    pub cumulative_mnoznik: f64,
    /// `buildingStructuralDefenseBonusLine(id)`; `null` when the building gives no structural defence.
    pub structural_defense_line: Option<String>,
    /// `buildingWorkCost(itemCost('budynek', id, …, 1), …, pace, ownerId, difficulty)` (without civilization bonuses, see gap).
    pub work_cost: f64,
    /// `buildingStockCost(def)`: one-off resources from the state stock (data order).
    pub stock_cost: OrderedNumberMap,
    /// `buildingUpkeep(def, upkeepLevel)` (gold per turn).
    pub upkeep_gold: f64,
    /// `buildingResourceUpkeep(def, upkeepLevel, ratio)` (resources per turn, data order).
    pub upkeep_resources: OrderedNumberMap,
    /// `stockResourceLabel(k)` for the keys of `stockCost` ∪ `upkeepResources`.
    pub resource_labels: OrderedStringMap,
    /// Gap names (`GAP_*`). Empty = every field computed.
    pub gaps: Vec<String>,
}

// Every number is finite (checked by `validate_building_card_rules`), so equality is total.
impl Eq for OrderedNumberMap {}
impl Eq for OrderedNumberListMap {}
impl Eq for BuildingCardRulesDto {}

/// Reason an answer [`BuildingCardRulesDto`] is rejected by [`validate_building_card_rules`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BuildingCardInvalid(pub String);

impl fmt::Display for BuildingCardInvalid {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

fn finite(field: &str, value: f64) -> Result<(), BuildingCardInvalid> {
    if value.is_finite() {
        Ok(())
    } else {
        Err(BuildingCardInvalid(format!("{field}: not finite")))
    }
}

/// Checks the shape of the answer before it is sent: finite numbers, non-empty keys, known roles and gaps.
///
/// # Errors
///
/// Returns [`BuildingCardInvalid`] naming the field that fails the check.
pub fn validate_building_card_rules(dto: &BuildingCardRulesDto) -> Result<(), BuildingCardInvalid> {
    for (key, value) in &dto.yield_at_display_level.0 {
        if key.is_empty() {
            return Err(BuildingCardInvalid("yieldAtDisplayLevel: empty key".into()));
        }
        finite("yieldAtDisplayLevel", *value)?;
    }
    for (key, values) in &dto.yield_scale.0 {
        if key.is_empty() {
            return Err(BuildingCardInvalid("yieldScale: empty key".into()));
        }
        for v in values {
            finite("yieldScale", *v)?;
        }
    }
    if let Some(v) = dto.zadowolenie_at_display_level {
        finite("zadowolenieAtDisplayLevel", v)?;
    }
    for v in &dto.zadowolenie_scale {
        finite("zadowolenieScale", *v)?;
    }
    if let Some(role) = dto.mnoznik_role.as_deref() {
        if role != "pancerz" && role != "parametry" {
            return Err(BuildingCardInvalid(format!(
                "mnoznikRole: unknown role {role}"
            )));
        }
    }
    finite("cumulativeMnoznik", dto.cumulative_mnoznik)?;
    finite("workCost", dto.work_cost)?;
    finite("upkeepGold", dto.upkeep_gold)?;
    for (key, value) in dto.stock_cost.0.iter().chain(dto.upkeep_resources.0.iter()) {
        if key.is_empty() {
            return Err(BuildingCardInvalid(
                "stockCost/upkeepResources: empty key".into(),
            ));
        }
        finite("stockCost/upkeepResources", *value)?;
    }
    for (key, _) in &dto.resource_labels.0 {
        if key.is_empty() {
            return Err(BuildingCardInvalid("resourceLabels: empty key".into()));
        }
    }
    for gap in &dto.gaps {
        if !KNOWN_BUILDING_CARD_GAPS.contains(&gap.as_str()) {
            return Err(BuildingCardInvalid(format!("gaps: unknown gap {gap}")));
        }
    }
    Ok(())
}
