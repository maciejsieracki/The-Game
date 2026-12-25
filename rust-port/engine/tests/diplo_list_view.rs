//! R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: zachowanie listy dyplomacji (`diplo_list_dto`) na stanie sesji.
//! Wartości progów i partnerów są też sprawdzone wektorami z webu w `diplo_list_web_vectors.rs`.

use std::collections::BTreeSet;

use civ_engine::domain::diplo_list_view::diplo_list_dto;
use civ_engine::domain::diplomacy::{
    ActiveDeal, CivilizationPair, Relation, RelationStatus, TreatyKind,
};
use civ_engine::domain::playable::{PlayableGame, PlayableState};
use civ_engine::domain::player_war_session::merge_discovered;
use civ_engine::domain::PlayerId;
use civ_engine::StartGameParams;
use civ_view_model::{validate_diplo_list, KNOWN_DIPLO_LIST_GAPS};

const HUMAN: u64 = 1;

fn base_state() -> PlayableState {
    PlayableGame::new(StartGameParams::default())
        .expect("start")
        .state()
        .clone()
}

fn pid(id: u64) -> PlayerId {
    PlayerId::new(id)
}

fn set_contacts(state: &mut PlayableState, ids: &[u64]) {
    set_contacts_for(state, HUMAN, ids);
}

/// Discovered contacts of seat `seat`, written by the save producer (`merge_discovered`, web numbering `[[humanWebId,[ids]]]`).
fn set_contacts_for(state: &mut PlayableState, seat: u64, ids: &[u64]) {
    let owners: BTreeSet<i64> = ids.iter().map(|&id| id as i64).collect();
    merge_discovered(&mut state.war.opaque, seat as i64, &owners)
        .expect("write discovered contacts");
}

fn set_relation(
    state: &mut PlayableState,
    a: u64,
    b: u64,
    trust: f64,
    respect: f64,
    status: RelationStatus,
) {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(pid(a), pid(b)),
        Relation::new(trust, respect, status),
    );
}

fn add_deal(state: &mut PlayableState, kind: TreatyKind, a: u64, b: u64, expires: Option<u32>) {
    state
        .war
        .diplomacy
        .add_deal(ActiveDeal::new(kind, pid(a), pid(b), 1, expires));
}

#[test]
fn without_discovered_contacts_the_list_is_empty_not_everyone() {
    let state = base_state();
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert!(dto.entries.is_empty(), "no contact key: nobody is listed");
    assert_eq!(dto.viewer_owner_id, HUMAN);
    validate_diplo_list(&dto).expect("valid answer");
    assert_eq!(
        dto.gaps,
        KNOWN_DIPLO_LIST_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect::<Vec<_>>()
    );
}

#[test]
fn contacts_are_listed_in_id_order_without_the_viewer_or_unlabelled_owners() {
    let mut state = base_state();
    set_contacts(&mut state, &[9, 2, 1, 999, 3, 2]);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    let ids: Vec<u64> = dto.entries.iter().map(|e| e.owner_id).collect();
    assert_eq!(
        ids,
        vec![2, 3, 9],
        "viewer 1 and unlabelled 999 are left out, duplicates merged"
    );
    validate_diplo_list(&dto).expect("valid answer");
}

#[test]
fn name_and_city_state_flag_come_from_the_owner_label() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    let civ = &dto.entries[0];
    assert_eq!(civ.name, "Grecy");
    assert!(!civ.is_city_state, "a civilization is not a city-state");
    let city_state = &dto.entries[1];
    assert_eq!(city_state.name, "Grecy · miasto-państwo");
    assert!(city_state.is_city_state);
}

#[test]
fn trust_is_rounded_and_clamped_for_the_line() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    set_relation(&mut state, HUMAN, 2, 44.6, 0.0, RelationStatus::Neutral);
    set_relation(&mut state, HUMAN, 3, 150.0, 0.0, RelationStatus::Neutral);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(dto.entries[0].zaufanie, 45);
    assert_eq!(dto.entries[1].zaufanie, 100);
}

#[test]
fn war_gives_tier_zero_and_an_alliance_deal_gives_tier_four() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    set_relation(&mut state, HUMAN, 2, 100.0, 100.0, RelationStatus::War);
    set_relation(&mut state, HUMAN, 3, 100.0, 100.0, RelationStatus::Peace);
    add_deal(&mut state, TreatyKind::FullAlliance, HUMAN, 3, None);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(dto.entries[0].tier, 0, "war is tier 0");
    assert_eq!(dto.entries[1].tier, 4, "active alliance is tier 4");
}

#[test]
fn high_score_without_alliance_deal_shows_tier_three() {
    let mut state = base_state();
    set_contacts(&mut state, &[2]);
    set_relation(&mut state, HUMAN, 2, 100.0, 100.0, RelationStatus::Peace);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(
        dto.entries[0].tier, 3,
        "score >= 130 without a deal is shown as 3 (web relationTierDisplay)"
    );
}

#[test]
fn treaty_kinds_are_the_active_deals_between_viewer_and_owner() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    add_deal(&mut state, TreatyKind::Nap, HUMAN, 2, None);
    add_deal(&mut state, TreatyKind::Exchange, HUMAN, 2, Some(9));
    add_deal(&mut state, TreatyKind::FullAlliance, HUMAN, 2, Some(1));
    add_deal(&mut state, TreatyKind::TradeRoute, 2, 3, None);
    state.turn = 5;
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(
        dto.entries[0].treaty_kinds,
        vec!["pakt_nieagresji".to_owned(), "umowa_wymiany".to_owned()],
        "expired alliance is left out, deals between other owners are not the viewer's"
    );
    assert!(dto.entries[1].treaty_kinds.is_empty());
}

#[test]
fn war_partners_are_visible_ones_only() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    set_relation(&mut state, 2, 3, 0.0, 0.0, RelationStatus::War);
    set_relation(&mut state, 2, 9, 0.0, 0.0, RelationStatus::War);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(
        dto.entries[0].war_partner_ids,
        vec![3],
        "9 is not a contact, so it is hidden (web fog filter)"
    );
}

#[test]
fn the_viewer_appears_as_a_partner_and_the_perspective_changes_with_the_seat() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    set_contacts_for(&mut state, 2, &[2, 3]);
    set_relation(&mut state, HUMAN, 2, 0.0, 0.0, RelationStatus::War);

    let from_one = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(from_one.entries.len(), 2);
    assert_eq!(from_one.entries[0].war_partner_ids, vec![HUMAN]);

    let from_two = diplo_list_dto(&state, pid(2)).expect("diplo list");
    assert_eq!(from_two.viewer_owner_id, 2);
    let ids: Vec<u64> = from_two.entries.iter().map(|e| e.owner_id).collect();
    assert_eq!(ids, vec![3], "seat 2 is not listed to itself");
    assert_eq!(
        from_one.entries[0].tier, 0,
        "war with the viewer is tier 0 from seat 1"
    );
}

#[test]
fn population_and_army_are_sums_of_the_owners_cities_and_units() {
    let mut state = base_state();
    set_contacts(&mut state, &[2]);
    let dto = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    let expected_population: u64 = state
        .cities
        .iter()
        .filter(|c| c.owner_id == pid(2))
        .map(|c| u64::from(c.population))
        .sum();
    let expected_army = state.units.iter().filter(|u| u.owner_id == pid(2)).count() as u64;
    assert_eq!(dto.entries[0].population, expected_population);
    assert_eq!(dto.entries[0].army_count, expected_army);
}

#[test]
fn building_the_list_does_not_change_the_state() {
    let mut state = base_state();
    set_contacts(&mut state, &[2, 3]);
    set_relation(&mut state, HUMAN, 2, 10.0, 10.0, RelationStatus::Peace);
    let before = state.clone();
    let _ = diplo_list_dto(&state, pid(HUMAN)).expect("diplo list");
    assert_eq!(state, before);
}
