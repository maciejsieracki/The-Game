//! Consistency of stable entity ids (topic R-CLAUDE-DATA-ID-A-20261221).
//!
//! `data/entity-ids.json` (type -> Polish name -> id) is the single source of truth; every data
//! record that names an entity must carry the same `id`. Ids are English snake_case ASCII
//! (`^[a-z0-9_]+$`) and unique within a type.

use civ_engine::data::buildings_tech::parse_tech;
use civ_engine::data::civilizations::parse_civs;
use civ_engine::data::economy_society::{parse_resources, parse_society_params};
use civ_engine::data::entity_ids::{parse_entity_ids, EntityIdsFile};
use civ_engine::data::units_combat::parse_units;
use std::collections::{BTreeMap, BTreeSet};

fn is_valid_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_')
}

fn tables(f: &EntityIdsFile) -> [(&'static str, &BTreeMap<String, String>); 7] {
    [
        ("units", &f.units),
        ("techs", &f.techs),
        ("civs", &f.civs),
        ("resources", &f.resources),
        ("epochs", &f.epochs),
        ("religions", &f.religions),
        ("governments", &f.governments),
    ]
}

#[test]
fn ids_match_regex_and_are_unique_per_type() {
    let f = parse_entity_ids().expect("entity-ids.json");
    for (kind, table) in tables(&f) {
        let mut seen = BTreeSet::new();
        for (name, id) in table {
            assert!(is_valid_id(id), "{kind}: bad id {id:?} for {name:?}");
            assert!(seen.insert(id.as_str()), "{kind}: duplicate id {id:?}");
        }
    }
}

/// Checks one record list against its mapping table: same name set, same id per record,
/// every record has an id.
fn check_records(kind: &str, table: &BTreeMap<String, String>, rows: Vec<(String, String)>) {
    // Rows with an empty id are those whose file carries no `id` (see `_opis` in entity-ids.json):
    // the name must still be mapped. Rows with an id must match the mapping.
    let names: BTreeSet<&str> = rows.iter().map(|(n, _)| n.as_str()).collect();
    assert_eq!(names.len(), rows.len(), "{kind}: duplicate record name");
    for (name, id) in &rows {
        assert!(
            table.contains_key(name),
            "{kind}: record {name:?} missing in entity-ids.json"
        );
        if !id.is_empty() {
            assert_eq!(
                table.get(name),
                Some(id),
                "{kind}: record {name:?} id differs from entity-ids.json"
            );
        }
    }
}

#[test]
fn units_have_ids_matching_mapping() {
    let f = parse_entity_ids().unwrap();
    let rows: Vec<_> = parse_units()
        .unwrap()
        .into_iter()
        .map(|u| (u.jednostka, u.id.unwrap_or_default()))
        .collect();
    assert_eq!(rows.len(), 75);
    check_records("units", &f.units, rows);
    assert_eq!(f.units.len(), 75, "mapping has an entry without a record");
}

#[test]
fn units_slinger_and_javelineer_variants_keep_parenthesis_variant() {
    let f = parse_entity_ids().unwrap();
    assert_eq!(f.units["Procarz"], "slinger");
    assert_eq!(f.units["Procarz (Huaracoc)"], "slinger_huaraca");
    assert_eq!(f.units["Oszczepnik"], "javelineer");
    assert_eq!(f.units["Oszczepnik (Estólica)"], "javelineer_estolica");
}

#[test]
fn techs_have_ids_matching_mapping() {
    let f = parse_entity_ids().unwrap();
    let rows: Vec<_> = parse_tech()
        .unwrap()
        .technologie
        .into_iter()
        .map(|t| (t.technologia, t.id.expect("record must carry id")))
        .collect();
    assert_eq!(rows.len(), 32);
    check_records("techs", &f.techs, rows);
    assert_eq!(f.techs.len(), 32);
}

#[test]
fn civs_have_ids_matching_mapping() {
    let f = parse_entity_ids().unwrap();
    let rows: Vec<_> = parse_civs()
        .unwrap()
        .cywilizacje
        .into_iter()
        .map(|c| (c.cywilizacja, c.id.unwrap_or_default()))
        .collect();
    assert_eq!(rows.len(), 15);
    check_records("civs", &f.civs, rows);
    assert_eq!(f.civs.len(), 15);
}

#[test]
fn resources_have_ids_matching_mapping() {
    let f = parse_entity_ids().unwrap();
    let rows: Vec<_> = parse_resources()
        .unwrap()
        .into_iter()
        .map(|r| (r.surowiec, r.id.expect("record must carry id")))
        .collect();
    assert_eq!(rows.len(), 15);
    check_records("resources", &f.resources, rows);
    assert_eq!(f.resources.len(), 15);
}

#[test]
fn religions_have_ids_matching_mapping() {
    let f = parse_entity_ids().unwrap();
    let rows: Vec<_> = parse_society_params()
        .unwrap()
        .religie_cywilizacji
        .into_iter()
        .map(|r| (r.religia_wyznanie, r.id.expect("record must carry id")))
        .collect();
    assert_eq!(rows.len(), 9);
    check_records("religions", &f.religions, rows);
    // civs.json names all 15 religions; each must be mapped.
    for c in parse_civs().unwrap().cywilizacje {
        assert!(
            f.religions.contains_key(&c.religia),
            "religion {:?} of civ {:?} missing in entity-ids.json",
            c.religia,
            c.cywilizacja
        );
    }
    assert_eq!(f.religions.len(), 15);
}

#[test]
fn epochs_are_mapped_and_cover_all_data_epochs() {
    let f = parse_entity_ids().unwrap();
    for u in parse_units().unwrap() {
        assert!(f.epochs.contains_key(&u.epoka), "unit epoch {:?}", u.epoka);
    }
    for t in parse_tech().unwrap().technologie {
        assert!(f.epochs.contains_key(&t.epoka), "tech epoch {:?}", t.epoka);
    }
    assert_eq!(f.epochs.len(), 3);
}

#[test]
fn governments_table_is_empty_because_data_has_no_government_entities() {
    // Engine data has no government records yet; the table exists so that the shape is stable.
    assert!(parse_entity_ids().unwrap().governments.is_empty());
}

#[test]
fn units_and_civs_files_carry_no_id_because_of_fnv_pins() {
    // units.json / civs.json are byte-pinned (FNV) to web vectors; ids live only in entity-ids.json.
    assert!(parse_units().unwrap().iter().all(|u| u.id.is_none()));
    assert!(parse_civs()
        .unwrap()
        .cywilizacje
        .iter()
        .all(|c| c.id.is_none()));
}
