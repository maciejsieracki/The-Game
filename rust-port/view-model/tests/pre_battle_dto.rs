//! R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: kształt JSON i walidacja podglądu bitwy.

use civ_view_model::{
    validate_pre_battle, PreBattleDto, PreBattleModifierDto, PreBattleModifierKind,
    PreBattlePlaceDto, PreBattlePlaceKind, PreBattleRoute, PreBattleSideDto, PreBattleUnitDto,
    KNOWN_PRE_BATTLE_GAPS,
};
use serde_json::json;

fn unit() -> PreBattleUnitDto {
    PreBattleUnitDto {
        unit_type: "Wojownik".to_owned(),
        category: "miecznik".to_owned(),
        hp: 20.0,
        max_hp: 22.0,
        attack: 4.0,
        field_power: 27.0,
        veteran_stars: 0,
        veteran_bonus_pct: 0,
        is_militia: false,
    }
}

fn side(owner_id: u64) -> PreBattleSideDto {
    PreBattleSideDto {
        owner_id,
        civ_id: "grecy".to_owned(),
        civ_label: None,
        leader_name: None,
        era: 1.0,
        is_city_state: false,
        bonus_param_ids: Vec::new(),
        units: vec![unit()],
    }
}

fn preview() -> PreBattleDto {
    PreBattleDto {
        route: PreBattleRoute::Field,
        viewer_owner_id: 1,
        turn: 3,
        terrain: "rownina".to_owned(),
        place: PreBattlePlaceDto {
            kind: PreBattlePlaceKind::Field,
            q: 4,
            r: 3,
            city_name: None,
        },
        attacker_win_pct: 50,
        can_retreat: true,
        attacker: side(1),
        defender: side(2),
        defense_modifiers: vec![PreBattleModifierDto {
            owner_id: 2,
            owner_label: None,
            modifier: PreBattleModifierKind::CivBonus {
                param_id: "walka_obrona_piechota".to_owned(),
                affected: 1,
                total: 1,
            },
        }],
        gaps: KNOWN_PRE_BATTLE_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

/// Zera, `false` i brak etykiety są pominięte; modyfikator jest płaskim obiektem z `kind`.
#[test]
fn unknown_and_empty_values_are_left_out_of_the_json() {
    let dto = preview();
    validate_pre_battle(&dto).expect("valid");
    let value = serde_json::to_value(&dto).expect("json");
    assert_eq!(
        value["attacker"],
        json!({
            "ownerId": 1, "civId": "grecy", "era": 1.0, "bonusParamIds": [],
            "units": [{
                "unitType": "Wojownik", "category": "miecznik", "hp": 20.0, "maxHp": 22.0,
                "attack": 4.0, "fieldPower": 27.0
            }]
        })
    );
    assert_eq!(value["place"], json!({ "kind": "field", "q": 4, "r": 3 }));
    assert_eq!(
        value["defenseModifiers"][0],
        json!({
            "ownerId": 2, "kind": "civBonus", "paramId": "walka_obrona_piechota",
            "affected": 1, "total": 1
        })
    );
    let back: PreBattleDto = serde_json::from_value(value).expect("round trip");
    assert_eq!(back, dto);
}

#[test]
fn validation_names_the_broken_field() {
    type Break = fn(&mut PreBattleDto);
    let cases: [(&str, Break); 11] = [
        ("attackerWinPct", |d| d.attacker_win_pct = 101),
        ("terrain", |d| d.terrain.clear()),
        ("place.cityName", |d| {
            d.place.kind = PreBattlePlaceKind::Storm;
        }),
        ("attacker.units", |d| d.attacker.units.clear()),
        ("defender.civId", |d| d.defender.civ_id.clear()),
        ("defender.units[0].hp", |d| d.defender.units[0].hp = 23.0),
        ("defender.units[0].maxHp", |d| {
            d.defender.units[0].max_hp = f64::NAN;
        }),
        ("attacker.units[0].veteranBonusPct", |d| {
            d.attacker.units[0].veteran_stars = 1;
        }),
        ("attacker.leaderName", |d| {
            d.attacker.leader_name = Some(String::new());
        }),
        ("defenseModifiers[0]", |d| {
            d.defense_modifiers[0].modifier = PreBattleModifierKind::Veteran {
                pct: 10,
                affected: 2,
                total: 1,
            };
        }),
        ("gaps", |d| {
            d.gaps.pop();
        }),
    ];
    for (field, break_it) in cases {
        let mut dto = preview();
        break_it(&mut dto);
        let error = validate_pre_battle(&dto).expect_err(field);
        assert_eq!(error.field, field);
    }
}
