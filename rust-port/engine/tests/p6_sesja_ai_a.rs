//! R-CLAUDE-SESJA-AI-A-20261220: start sesji jak web (pin `07d2fbd72`) - bez stolicy i jednostek,
//! plan klastra i rejestr AI w stanie (id AI przesuniete +1), relacje startowe, round-trip sejwu.
//!
//! Odwolania do weba (pin `07d2fbd72`):
//! - start bez miasta i bez jednostek: `gra/src/units/setup.ts:476-480`, `gra/src/map/cluster-spawn.ts:212`;
//! - plan klastra przy nowej grze: `gra/src/main.ts:45176` -> `:10842` (`applyClusterStartPlan`);
//! - relacje startowe: `gra/src/main.ts:10980-11001`, `gra/src/game/diplomacy-layers.ts:42-77`,
//!   `gra/src/game/civ-ai-data.ts:205-216`, dane `gra/data/diplomacy.json` i `gra/data/civ-matrix.json`.

use std::collections::BTreeSet;

use civ_engine::data::civilizations::{parse_city_names_pools, parse_civs};
use civ_engine::domain::diplomacy::{CivilizationPair, RelationStatus};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::generate_map;
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::playable::{PlayableGame, PlayableStartPlan, StartGameParams};
use civ_engine::domain::playable_map_gen::{session_map_dimensions, world_type_of};
use civ_engine::domain::start_city_names::StartCityNamePicker;
use civ_engine::domain::start_diplomacy::{
    credibility_trust_modifier_d4, first_contact_trust_d4, major_pair_start_relations,
    start_relation_for_ai_major_same_civ_city_state, start_relation_for_major_pair,
    start_relation_for_player_same_civ_city_state,
};
use civ_engine::domain::start_position::{
    build_cluster_start_plan, land_hexes_from_terrain, BuildClusterStartInput,
};
use civ_engine::domain::PlayerId;

const HUMAN: PlayerId = PlayerId::new(1);

fn params(seed: u32) -> StartGameParams {
    StartGameParams {
        seed,
        ..StartGameParams::default()
    }
}

fn game(seed: u32) -> PlayableGame {
    PlayableGame::new(params(seed)).expect("sesja")
}

fn plan_of(game: &PlayableGame) -> &PlayableStartPlan {
    game.state().start_plan.as_ref().expect("plan startu")
}

#[test]
fn new_nie_zaklada_stolicy_ani_jednostek() {
    let game = game(11);
    let state = game.state();
    assert!(state.cities.is_empty(), "web: gracz startuje bez miasta");
    assert!(state.units.is_empty(), "web: gracz startuje bez jednostek");
    // SESJA-AI-C-A (D1): `players` = czlowiek + rejestr AI planu startu (wczesniej tylko czlowiek).
    let plan = plan_of(&game);
    assert_eq!(state.players.len(), 1 + plan.ai_owners.len());
    assert!(!state.gracz_kiedys_mial_miasto);
    let hex = plan.player_start_hex;
    assert!(
        state
            .map
            .tiles
            .iter()
            .any(|t| t.position == hex && t.passable),
        "heks startu gracza z planu musi byc przejezdny"
    );
}

#[test]
fn fixture_zachowuje_stolice_i_jednostke() {
    let game = PlayableGame::new_with_fixture_map(params(7)).expect("fixture");
    let state = game.state();
    assert_eq!(state.cities.len(), 1);
    assert_eq!(state.units.len(), 1);
    assert!(state.start_plan.is_none());
    assert!(state.war.diplomacy.relations.is_empty());
}

#[test]
fn plan_klastra_jest_deterministyczny_dla_seeda() {
    let a = game(11);
    let b = game(11);
    assert_eq!(plan_of(&a), plan_of(&b));
    assert_eq!(
        a.state().war.diplomacy.relations,
        b.state().war.diplomacy.relations
    );
    let c = game(12);
    assert_ne!(plan_of(&a).player_start_hex, plan_of(&c).player_start_hex);
}

/// Niezalezne przeliczenie planu z publicznych elementow (mapa -> `build_cluster_spawn_plan` ->
/// przesuniecie id +1 -> `build_cluster_start_plan`), porownane ze stanem sesji.
#[test]
fn stan_sesji_rowna_sie_planowi_klastra_po_przesunieciu_id() {
    let p = params(11);
    let game = PlayableGame::new(p.clone()).expect("sesja");
    let (w, h) = session_map_dimensions(&p.map_size);
    let generated = generate_map(
        u32::from(w),
        u32::from(h),
        p.seed,
        world_type_of(&p.world_type_id),
    )
    .expect("mapa");
    let civs = parse_civs().expect("civs");
    let pools = parse_city_names_pools().expect("pools");
    let spawn = build_cluster_spawn_plan(&BuildClusterSpawnInput {
        map: &generated,
        civs: &civs,
        seed: p.seed,
        player_typ: &p.civ_id,
        rywale_na_klaster: i64::from(p.city_states_count),
        aktywne_typy: Some(i64::from(p.civ_types_count)),
        start_epoch_id: Some(&p.epoch_id),
        city_names_pools: Some(&pools),
        preferred_civ_ids: None,
    })
    .expect("plan spawn");
    let mut start_spawn = spawn.to_start_plan();
    let shift = |id: PlayerId| PlayerId::new(id.get() + 1);
    for slot in &mut start_spawn.slots {
        slot.owner_id = shift(slot.owner_id);
    }
    for group in &mut start_spawn.foreign_type_clusters {
        for owner in &mut group.owner_ids {
            *owner = shift(*owner);
        }
    }
    for owner in &mut start_spawn.cluster_capital_owner_ids {
        *owner = shift(*owner);
    }
    for owner in &mut start_spawn.pending_same_type_rival_owner_ids {
        *owner = shift(*owner);
    }
    let land = land_hexes_from_terrain(
        generated
            .tiles
            .iter()
            .map(|t| (HexCoord::new(t.coord.q, t.coord.r), t.terrain)),
    );
    let mut picker = StartCityNamePicker::new(&pools, &start_spawn.player_start_city_name);
    let expected = build_cluster_start_plan(
        &BuildClusterStartInput {
            seed: p.seed,
            player_civ_id: &p.civ_id,
            second_human_civ_id: None,
            human_distance_mode: None,
            second_human_owner_id: None,
        },
        &start_spawn,
        &land,
        Some(&mut picker),
    )
    .expect("plan startu");

    let got = plan_of(&game);
    let want = PlayableStartPlan::from_cluster_plan(got.player_start_hex, Some(&expected));
    assert_eq!(*got, want);
    assert!(
        !got.ai_owners.is_empty() || got.pending_same_type_rivals > 0,
        "domyslne parametry musza dac rywali/miasta-panstwa w planie"
    );
    // Relacje: kazdy zaakceptowany wlasciciel AI ma relacje z czlowiekiem, pary major sa kompletne.
    let majors = major_pair_start_relations(HUMAN, &p.civ_id, &expected);
    for pair in &majors {
        assert!(game
            .state()
            .war
            .diplomacy
            .relation(pair.owner_a, pair.owner_b)
            .is_some());
    }
    for (owner, _) in &expected.start_relations {
        assert!(game.state().war.diplomacy.relation(HUMAN, *owner).is_some());
    }
}

#[test]
fn id_ai_nie_koliduja_z_czlowiekiem_i_sa_unikalne() {
    let game = game(11);
    let plan = plan_of(&game);
    let mut all: Vec<PlayerId> = plan.ai_owners.iter().map(|a| a.owner_id).collect();
    all.extend(plan.pending_same_type_rival_owner_ids.iter().copied());
    all.extend(plan.cluster_capital_owner_ids.iter().copied());
    all.extend(plan.simplified_diplomacy_owners.iter().copied());
    all.extend(plan.foreign_type_owners.iter().copied());
    all.extend(plan.typ_city_copy_owners.iter().copied());
    all.extend(plan.spawn_cities.iter().map(|c| c.owner_id));
    assert!(!all.is_empty(), "plan ma wlascicieli");
    eprintln!(
        "plan seed 11: ai_owners={} spawn_cities={} stolice_klastrow={} pending_pm_gracza={} relacje={}",
        plan.ai_owners.len(),
        plan.spawn_cities.len(),
        plan.cluster_capital_owner_ids.len(),
        plan.pending_same_type_rivals,
        game.state().war.diplomacy.relations.len()
    );
    assert!(all.iter().all(|id| id.get() >= 2), "AI od id 2: {all:?}");
    let registry: Vec<_> = plan.ai_owners.iter().map(|a| a.owner_id).collect();
    let unique: BTreeSet<_> = registry.iter().collect();
    assert_eq!(unique.len(), registry.len(), "rejestr AI bez duplikatow");
    let pending: BTreeSet<_> = plan.pending_same_type_rival_owner_ids.iter().collect();
    assert!(
        pending.iter().all(|id| !registry.contains(id)),
        "zarezerwowane id miast-panstw gracza nie koliduja z rejestrem AI"
    );
}

// ---------------------------------------------------------------------------------------------
// Relacje startowe = wartosci weba (reczny rachunek z danych weba, nie z kodu portu).
// ---------------------------------------------------------------------------------------------

/// `diplomacy.json`: startZaufanie 20, startRespekt 30, roznicaKulturowa_zaufanie -5,
/// rywalizacjaTenSamTyp_zaufanie -20. `civ-matrix.json` dip_nastawienie_bazowe: grecy 59, rzymianie 44,
/// chinczycy 66; delta = (wartosc - 50) / 2 (`civ-ai-data.ts:205-216`).
/// Przyklad 1 (`startRelationForMajorPair('rzymianie','grecy')`): 20 + (-3) + 4.5 + (-5) = 16.5.
#[test]
fn relacja_major_pair_rzymianie_grecy_jak_web() {
    let relation = start_relation_for_major_pair("rzymianie", "grecy");
    assert_eq!(relation.trust, 16.5);
    assert_eq!(relation.respect, 30.0);
    assert_eq!(relation.status, RelationStatus::Neutral);
    let flipped = start_relation_for_major_pair("grecy", "rzymianie");
    assert_eq!(flipped, relation, "para jest symetryczna");
}

/// Przyklad 2 (`startRelationForMajorPair('grecy','grecy')`, ten sam typ): 20 + 4.5 + 4.5 - 20 = 9.
/// Przyklad 3 (rzymianie x rzymianie): 20 - 3 - 3 - 20 = -6 -> clamp 0 (`majorPairStartTrust`).
#[test]
fn relacja_major_pair_ten_sam_typ_i_clamp_jak_web() {
    assert_eq!(start_relation_for_major_pair("grecy", "grecy").trust, 9.0);
    assert_eq!(
        start_relation_for_major_pair("rzymianie", "rzymianie").trust,
        0.0
    );
    assert_eq!(
        start_relation_for_major_pair("chinczycy", "rzymianie").trust,
        20.0
    );
}

/// `diplomacy-layers.ts:93-113`: gracz <-> PM same-civ = 20 + 20 = 40, respekt 30; AI major <-> PM
/// same-civ = zaufanie 100, respekt `progWchloniecieRespekt` 90, status sojusz.
#[test]
fn relacje_miast_panstw_same_civ_jak_web() {
    let player = start_relation_for_player_same_civ_city_state();
    assert_eq!((player.trust, player.respect), (40.0, 30.0));
    assert_eq!(player.status, RelationStatus::Neutral);
    let ai = start_relation_for_ai_major_same_civ_city_state();
    assert_eq!((ai.trust, ai.respect), (100.0, 90.0));
    assert_eq!(ai.status, RelationStatus::Alliance);
}

/// `diplomacy-credibility.ts:665-686`: `round(clamp(w, -100, 100) / 20)` na strone; start normal = 20.
#[test]
fn modyfikator_d4_jak_web() {
    assert_eq!(credibility_trust_modifier_d4(20.0), 1.0);
    assert_eq!(credibility_trust_modifier_d4(40.0), 2.0);
    assert_eq!(credibility_trust_modifier_d4(0.0), 0.0);
    assert_eq!(
        credibility_trust_modifier_d4(-30.0),
        -1.0,
        "Math.round(-1.5) = -1"
    );
    assert_eq!(first_contact_trust_d4(15.0, 20.0, 20.0), 17.0);
    assert_eq!(first_contact_trust_d4(99.0, 100.0, 100.0), 100.0);
}

/// Relacja czlowiek <-> zaakceptowana stolica obcego typu w stanie = `startRelationForMajorPair` + D4
/// (pary major NADPISUJA `startRelations`, `main.ts:10991-11001`); AI <-> czlowiek poza majorami
/// (miasta-panstwa) = `startRelationForPair` + D4 (`main.ts:10980-10986`).
#[test]
fn relacje_w_stanie_to_wartosci_weba_z_d4() {
    let game = game(11);
    let plan = plan_of(&game);
    let relations = &game.state().war.diplomacy.relations;
    // normal: start 20 -> modyfikator +1 na strone -> +2.
    let d4 = 2.0;
    let human_civ = &game.state().params.civ_id;
    let mut majors_checked = 0;
    for capital in &plan.cluster_capital_owner_ids {
        let civ = &plan
            .ai_owners
            .iter()
            .find(|a| a.owner_id == *capital)
            .expect("stolica w rejestrze")
            .civ_id;
        let want = start_relation_for_major_pair(human_civ, civ);
        let got = relations
            .get(&CivilizationPair::new(HUMAN, *capital))
            .expect("relacja");
        assert_eq!(got.trust, (want.trust + d4).clamp(0.0, 100.0));
        assert_eq!(got.respect, want.respect);
        assert_eq!(got.status, RelationStatus::Neutral);
        majors_checked += 1;
    }
    for owner in plan
        .ai_owners
        .iter()
        .map(|a| a.owner_id)
        .filter(|id| !plan.cluster_capital_owner_ids.contains(id))
    {
        let same_type = plan.simplified_diplomacy_owners.contains(&owner);
        // startRelationForPair: 20 + (-20 | -5) = 0 | 15, respekt 30.
        let base = if same_type { 0.0 } else { 15.0 };
        let got = relations
            .get(&CivilizationPair::new(HUMAN, owner))
            .expect("relacja");
        assert_eq!(got.trust, base + d4);
        assert_eq!(got.respect, 30.0);
    }
    assert!(
        majors_checked > 0 || plan.ai_owners.is_empty(),
        "plan z AI ma co najmniej jedna stolice klastra"
    );
}

// ---------------------------------------------------------------------------------------------
// Zapis / wczytanie
// ---------------------------------------------------------------------------------------------

#[test]
fn round_trip_sejwu_obejmuje_plan_i_relacje() {
    let game = game(11);
    let json = game.save_json().expect("zapis");
    assert!(json.contains("startPlan"), "plan startu w zapisie");
    let (loaded, _) = PlayableGame::load_json(&json).expect("wczytanie");
    assert_eq!(loaded.state().start_plan, game.state().start_plan);
    assert_eq!(
        loaded.state().war.diplomacy.relations,
        game.state().war.diplomacy.relations
    );
    assert!(loaded.state().cities.is_empty());
    assert!(loaded.state().units.is_empty());
    let again = loaded.save_json().expect("zapis 2");
    assert_eq!(again, json, "zapis -> wczytanie -> zapis jest bajt w bajt");
}

#[test]
fn zapis_bez_planu_nie_ma_nowych_pol_i_wczytuje_sie_bez_zmian() {
    let game = PlayableGame::new_with_fixture_map(params(7)).expect("fixture");
    let json = game.save_json().expect("zapis");
    assert!(
        !json.contains("startPlan"),
        "stan bez AI: brak nowych pol w zapisie (bajt w bajt jak dawniej)"
    );
    let (loaded, _) = PlayableGame::load_json(&json).expect("wczytanie");
    assert!(loaded.state().start_plan.is_none());
    assert_eq!(loaded.state().cities, game.state().cities);
    assert_eq!(loaded.state().units, game.state().units);
    assert_eq!(loaded.save_json().expect("zapis 2"), json);
}
