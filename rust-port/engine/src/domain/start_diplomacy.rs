//! R-CLAUDE-SESJA-AI-A-20261220: relacje startowe nowej sesji jak web (pin `07d2fbd72`).
//!
//! Port czesci dyplomacji startu, ktorej nie mial `start_position.rs` (pin `edb8fb56`):
//!
//! - `startRelationForMajorPair` (`gra/src/game/diplomacy-layers.ts:60-77`) wraz z
//!   `majorPairStartTrust` (`:80-87`),
//! - `startRelationForPlayerSameCivCityState` (`diplomacy-layers.ts:93-101`),
//! - `startRelationForAiMajorSameCivCityState` (`diplomacy-layers.ts:107-113`),
//! - `zaufaniePierwszyKontaktZD4` / `modyfikatorZaufaniaD4OdWiarygodnosci`
//!   (`gra/src/game/diplomacy-credibility.ts:665-686`) i `applyWiarygodnoscD4ToRelation`
//!   (`diplomacy-layers.ts:166-175`),
//! - `majorPairStartRelations` (`gra/src/game/cluster-start.ts:380-404`, pole planu pinu),
//! - zapis relacji startowych do magazynu dyplomacji (`gra/src/main.ts:10980-11001`):
//!   najpierw `startRelations` gracz <-> AI, potem NADPISANIE/rozszerzenie parami major <-> major.
//!
//! Przestrzen id: wejscie to plan juz w przestrzeni id portu (czlowiek = 1, AI od 2; przesuniecie
//! web + 1 robi `playable_map_gen`). Relacje miast-panstw same-civ (`startRelationFor*SameCivCityState`)
//! sa przeniesione jako funkcje; zapisuje je dopiero spawn miast (czesc B), bo web ustawia je w
//! `spawnPendingSameTypeRivals` / `spawnPendingForeignClusters` (po zalozeniu miasta gracza).

use super::civ_matrix::ai_data::{embedded_sources, nastawienie_bazowe_zaufanie_delta};
use super::civ_matrix::CivMatrixDifficulty;
use super::credibility::{credibility_start, credibility_sum, CredibilityParams};
use super::diplomacy::{CivilizationPair, DiplomacyState, Relation, RelationStatus};
use super::start_position::ClusterStartPlan;
use super::types::Difficulty;
use super::PlayerId;
use crate::data::civilizations::{parse_diplomacy, Params};

/// Web `clamp(n, 0, 100)` (skala zaufania).
fn clamp_trust(value: f64) -> f64 {
    value.clamp(0.0, 100.0)
}

fn diplomacy_params() -> &'static Params {
    static PARAMS: std::sync::OnceLock<Params> = std::sync::OnceLock::new();
    PARAMS.get_or_init(|| parse_diplomacy().expect("diplomacy.json must parse").params)
}

/// JS `Math.round` (polowki w gore, takze dla ujemnych).
fn js_round(value: f64) -> f64 {
    (value + 0.5).floor()
}

/// Web `modyfikatorZaufaniaD4OdWiarygodnosci` (`diplomacy-credibility.ts:665`):
/// `round(clamp(w, skalaMin, skalaMax) / dzielnikPerTura)`.
pub fn credibility_trust_modifier_d4(credibility: f64) -> f64 {
    let params = CredibilityParams::load();
    let clamped = credibility.clamp(params.scale_min, params.scale_max);
    let divisor = diplomacy_params().wiarygodnosc_zaufanie_dzielnik_per_tura as f64;
    js_round(clamped / divisor)
}

/// Web `zaufaniePierwszyKontaktZD4` (`diplomacy-credibility.ts:675`): suma modyfikatorow obu stron.
pub fn first_contact_trust_d4(base_trust: f64, credibility_a: f64, credibility_b: f64) -> f64 {
    let delta =
        credibility_trust_modifier_d4(credibility_a) + credibility_trust_modifier_d4(credibility_b);
    clamp_trust(base_trust + delta)
}

/// Web `applyWiarygodnoscD4ToRelation` (`diplomacy-layers.ts:166`).
pub fn apply_credibility_d4_to_relation(
    relation: &Relation,
    credibility_a: f64,
    credibility_b: f64,
) -> Relation {
    Relation {
        trust: first_contact_trust_d4(relation.trust, credibility_a, credibility_b),
        respect: relation.respect,
        status: relation.status.clone(),
    }
}

/// Web `wiarygodnoscStartowa(difficulty)` po `sumaWiarygodnosciCalkowita` bez zdarzen: wartosc
/// poczatkowa obcieta do skali; jednakowa dla gracza i kazdego AI (parytet, WIAR-Q6).
pub fn starting_credibility(difficulty: Difficulty) -> f64 {
    let params = CredibilityParams::load();
    credibility_sum(
        &[],
        credibility_start(difficulty, params),
        1.0,
        difficulty,
        params,
    )
}

/// Web `majorPairStartTrust` (`diplomacy-layers.ts:80`).
pub fn major_pair_start_trust(
    start_trust: f64,
    delta_a: f64,
    delta_b: f64,
    pair_modifier: f64,
) -> f64 {
    clamp_trust(start_trust + delta_a + delta_b + pair_modifier)
}

/// Web `startRelationForMajorPair(civA, civB)` (`diplomacy-layers.ts:60`): zaufanie startowe plus
/// modyfikator pary (ten sam typ / roznica kulturowa) plus polowy delty `nastawienieBazowe` obu
/// cywilizacji (trudnosc macierzy zawsze `normal`, jak w webie).
pub fn start_relation_for_major_pair(civ_a: &str, civ_b: &str) -> Relation {
    let params = diplomacy_params();
    let modifier = if civ_a == civ_b {
        params.rywalizacja_ten_sam_typ_zaufanie as f64
    } else {
        params.roznica_kulturowa_zaufanie as f64
    };
    let sources = embedded_sources();
    let delta = |civ: &str| {
        nastawienie_bazowe_zaufanie_delta(&sources, civ, Some(50.0), CivMatrixDifficulty::Normal)
    };
    Relation {
        trust: major_pair_start_trust(
            params.start_zaufanie as f64,
            delta(civ_a),
            delta(civ_b),
            modifier,
        ),
        respect: params.start_respekt as f64,
        status: RelationStatus::Neutral,
    }
}

/// Web `startRelationForPlayerSameCivCityState` (`diplomacy-layers.ts:93`): wspolnota +20 bez kary
/// rywalizacji tego samego typu.
pub fn start_relation_for_player_same_civ_city_state() -> Relation {
    let params = diplomacy_params();
    Relation {
        trust: clamp_trust(
            (params.start_zaufanie + params.miasto_panstwo_same_civ_zaufanie) as f64,
        ),
        respect: params.start_respekt as f64,
        status: RelationStatus::Neutral,
    }
}

/// Web `startRelationForAiMajorSameCivCityState` (`diplomacy-layers.ts:107`): AI major <-> miasto-panstwo
/// kopii tego samego typu startuje jako sojusz z pelnym zaufaniem.
pub fn start_relation_for_ai_major_same_civ_city_state() -> Relation {
    let params = diplomacy_params();
    Relation {
        trust: 100.0,
        respect: params.prog_wchloniecie_respekt as f64,
        status: RelationStatus::Alliance,
    }
}

/// Jedna para major <-> major z planu (web `ClusterStartPlan.majorPairStartRelations[i]`).
#[derive(Debug, Clone, PartialEq)]
pub struct MajorPairStartRelation {
    pub owner_a: PlayerId,
    pub owner_b: PlayerId,
    pub relation: Relation,
}

/// Web `majorPairStartRelations` (`cluster-start.ts:380-404`): lista par wszystkich aktywnych major
/// (czlowiek, potem zaakceptowane stolice klastrow w kolejnosci `clusterCapitalOwnerIds`; miasta-panstwa
/// poza lista), kolejnosc `i < j` jak w petli weba. Bez drugiego fotela ludzkiego (poza zakresem portu).
pub fn major_pair_start_relations(
    human_owner: PlayerId,
    human_civ_id: &str,
    plan: &ClusterStartPlan,
) -> Vec<MajorPairStartRelation> {
    let mut majors: Vec<(PlayerId, &str)> = vec![(human_owner, human_civ_id)];
    for owner in &plan.cluster_capital_owner_ids {
        if let Some((_, civ)) = plan.ai_owner_civ_map.iter().find(|(id, _)| id == owner) {
            majors.push((*owner, civ.as_str()));
        }
    }
    let mut pairs = Vec::new();
    for (i, (owner_a, civ_a)) in majors.iter().enumerate() {
        for (owner_b, civ_b) in majors.iter().skip(i + 1) {
            pairs.push(MajorPairStartRelation {
                owner_a: *owner_a,
                owner_b: *owner_b,
                relation: start_relation_for_major_pair(civ_a, civ_b),
            });
        }
    }
    pairs
}

/// Web `main.ts:10980-11001`: zapis relacji startowych do magazynu dyplomacji. Najpierw
/// `plan.startRelations` (czlowiek <-> kazdy zaakceptowany wlasciciel AI), potem pary major <-> major
/// NADPISUJA/rozszerzaja wpisy; kazda relacja przechodzi przez `applyWiarygodnoscD4ToRelation`
/// z wiarygodnoscia startowa (jednakowa dla wszystkich, bo nikt nie ma jeszcze zdarzen).
pub fn apply_start_relations(
    diplomacy: &mut DiplomacyState,
    human_owner: PlayerId,
    human_civ_id: &str,
    plan: &ClusterStartPlan,
    difficulty: Difficulty,
) {
    let credibility = starting_credibility(difficulty);
    for (owner, relation) in &plan.start_relations {
        diplomacy.relations.insert(
            CivilizationPair::new(human_owner, *owner),
            apply_credibility_d4_to_relation(relation, credibility, credibility),
        );
    }
    for pair in major_pair_start_relations(human_owner, human_civ_id, plan) {
        diplomacy.relations.insert(
            CivilizationPair::new(pair.owner_a, pair.owner_b),
            apply_credibility_d4_to_relation(&pair.relation, credibility, credibility),
        );
    }
}
