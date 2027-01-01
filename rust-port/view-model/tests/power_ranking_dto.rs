//! R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231: shape and validation of the `GetPowerRanking` answer (`PowerRankingDto`).

use civ_view_model::{
    validate_power_ranking, AbsoluteRankDto, PowerComponentDto, PowerRankingDto,
    PowerRankingRowDto, KNOWN_POWER_RANKING_GAPS,
};

fn row(owner_id: u64, power: i64, rank: u32) -> PowerRankingRowDto {
    PowerRankingRowDto {
        owner_id,
        name: Some(format!("Civ {owner_id}")),
        power,
        power_military: power / 2,
        power_economic: power - power / 2,
        rank,
        is_player: owner_id == 0,
    }
}

fn valid() -> PowerRankingDto {
    PowerRankingDto {
        viewer_owner_id: 0,
        power: 80,
        components: vec![PowerComponentDto {
            key: "armia".to_owned(),
            raw_count: 4.0,
            weight: 2.0,
            points: 8.0,
            military: true,
        }],
        ranking: vec![row(1, 90, 1), row(0, 80, 2), row(2, 10, 3)],
        absolute_rank: Some(AbsoluteRankDto { rank: 2, total: 3 }),
        gaps: KNOWN_POWER_RANKING_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

#[test]
fn valid_answer_passes() {
    validate_power_ranking(&valid()).expect("valid power ranking");
}

#[test]
fn ranking_must_be_sorted_by_power() {
    let mut dto = valid();
    dto.ranking.swap(0, 1);
    for (i, r) in dto.ranking.iter_mut().enumerate() {
        r.rank = i as u32 + 1;
    }
    let err = validate_power_ranking(&dto).expect_err("unsorted ranking");
    assert_eq!(err.reason, "ranking not sorted by power");
}

#[test]
fn rank_must_be_one_based_position() {
    let mut dto = valid();
    dto.ranking[1].rank = 5;
    assert!(validate_power_ranking(&dto).is_err());
}

#[test]
fn duplicate_owner_is_rejected() {
    let mut dto = valid();
    dto.ranking[2].owner_id = 1;
    assert!(validate_power_ranking(&dto).is_err());
}

#[test]
fn gaps_must_be_the_known_list_in_order() {
    let mut dto = valid();
    dto.gaps.pop();
    assert_eq!(
        validate_power_ranking(&dto).expect_err("gaps").field,
        "gaps"
    );
}

#[test]
fn non_finite_component_is_rejected() {
    let mut dto = valid();
    dto.components[0].points = f64::NAN;
    assert!(validate_power_ranking(&dto).is_err());
}

#[test]
fn absolute_rank_outside_total_is_rejected() {
    let mut dto = valid();
    dto.absolute_rank = Some(AbsoluteRankDto { rank: 4, total: 3 });
    assert!(validate_power_ranking(&dto).is_err());
}

#[test]
fn absent_optional_fields_stay_out_of_json() {
    let mut dto = valid();
    dto.absolute_rank = None;
    dto.ranking[0].name = None;
    dto.ranking[1].is_player = false;
    let json = serde_json::to_value(&dto).expect("serialize");
    assert!(json.get("absoluteRank").is_none());
    assert!(json["ranking"][0].get("name").is_none());
    assert!(json["ranking"][1].get("isPlayer").is_none());
    assert!(json["components"][0].get("military").is_some());
}
