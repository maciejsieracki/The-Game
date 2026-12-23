//! R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: zgodnosc karty jednostki z webem (`unitCardCombatDisplay`,
//! `game/unit-card-stats.ts:97` @ pin `07d2fbd72`).
//!
//! Oczekiwane liczby to WYJSCIE KODU WEBA: `unitCardCombatDisplay` uruchomiono z pinu (zrodla przez `git show`,
//! transpilacja TS->CJS, wykonanie w Node) na przypadkach ponizej. Generator jest w repo:
//! `node rust-port/engine/tests/unit_card_gen_web_vectors.mjs` (wynik JSON, pole `web` = kolumny `web` tabeli).
//! Bazy to mapowanie `unitCardCombatFor` (`main.ts:33134-33148`) rekordow units.json z pinu. Zadna liczba tutaj
//! nie zostala wpisana recznie. Premia pancerza jest tu podawana wprost jako postep; w grze brak jej w stanie
//! silnika (patrz `bridge::unit_card_for_unit`, luka `pancerzBonusProc`).

use civ_engine::data::units_combat::parse_units;
use civ_engine::domain::combat::unit_building_bonuses::UnitBuildingProgress;
use civ_engine::domain::unit_card::{unit_card_combat_display, UnitCardBases};

/// Postep budynkowy i weteran przypadku (`null` w web = `None`).
struct ProgressIn {
    parametry: Option<f64>,
    pancerz: Option<f64>,
    battles: Option<f64>,
}

/// Przypadek z kodu weba. `bases` = [atak, obrona, hpMax, pancerz, weaponDamage, piercing, chargeBonus, missileAttack];
/// `web` = efektywne [atak, obrona, hpMax, pancerz, weaponDamage, piercing, chargeBonus, missileAttack].
struct WebCase {
    name: &'static str,
    jednostka: &'static str,
    typ: &'static str,
    progress: ProgressIn,
    bases: [f64; 8],
    web: [f64; 8],
    ranged_mult: f64,
}

// ─── Wektory z kodu weba (wygenerowane, nie pisane recznie) ─────────────────────────────────────────

const WEB_CASES: &[WebCase] = &[
    WebCase {
        name: "bez-premii",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: None,
            battles: None,
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "tylko-budynki-parametry",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: Some(20.0),
            pancerz: None,
            battles: None,
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.8, 4.8, 26.4, 2.0, 4.0, 1.0, 2.4, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "tylko-weteran-1",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: None,
            battles: Some(1.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.4, 4.4, 24.2, 2.0, 4.4, 1.1, 2.2, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "tylko-weteran-2",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: None,
            battles: Some(2.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.6, 4.6, 25.3, 2.0, 4.6, 1.2, 2.3, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "tylko-weteran-3",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: None,
            battles: Some(3.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.8, 4.8, 26.4, 2.0, 4.8, 1.2, 2.4, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "weteran-4-clamp",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: None,
            battles: Some(4.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.8, 4.8, 26.4, 2.0, 4.8, 1.2, 2.4, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "budynki+weteran",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: Some(20.0),
            pancerz: None,
            battles: Some(2.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [5.4, 5.4, 29.7, 2.0, 4.6, 1.2, 2.7, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "premia-pancerza",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: None,
            pancerz: Some(30.0),
            battles: None,
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.0, 4.0, 22.0, 2.6, 4.0, 1.0, 2.0, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "pancerz+parametry+weteran",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: Some(33.0),
            pancerz: Some(15.0),
            battles: Some(3.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [6.1, 6.1, 33.7, 2.3, 4.8, 1.2, 3.1, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "strzelec-procarz",
        jednostka: "Procarz",
        typ: "Slinger",
        progress: ProgressIn {
            parametry: Some(16.0),
            pancerz: None,
            battles: Some(2.0),
        },
        bases: [1.0, 1.0, 16.0, 0.0, 0.0, 0.0, 0.0, 4.0],
        web: [1.3, 1.3, 21.0, 0.0, 0.0, 0.0, 0.0, 5.2],
        ranged_mult: 3.0,
    },
    WebCase {
        name: "strzelec-lucznik-weteran",
        jednostka: "Łucznik",
        typ: "Distance",
        progress: ProgressIn {
            parametry: Some(10.0),
            pancerz: None,
            battles: Some(3.0),
        },
        bases: [2.0, 2.0, 16.0, 1.0, 2.0, 1.0, 0.0, 3.0],
        web: [2.6, 2.6, 20.8, 1.0, 2.4, 1.2, 0.0, 3.9],
        ranged_mult: 2.0,
    },
    WebCase {
        name: "zaokraglenie-0.1",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: Some(7.0),
            pancerz: None,
            battles: Some(1.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.7, 4.7, 25.7, 2.0, 4.4, 1.1, 2.3, 0.0],
        ranged_mult: 1.0,
    },
    WebCase {
        name: "ujemne-i-nan",
        jednostka: "Wojownik",
        typ: "Swordsman",
        progress: ProgressIn {
            parametry: Some(-5.0),
            pancerz: Some(f64::NAN),
            battles: Some(-2.0),
        },
        bases: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        web: [4.0, 4.0, 22.0, 2.0, 4.0, 1.0, 2.0, 0.0],
        ranged_mult: 1.0,
    },
];

fn bases_of(case: &WebCase) -> UnitCardBases {
    let b = case.bases;
    UnitCardBases {
        atak: b[0],
        obrona: b[1],
        hp_max: b[2],
        pancerz: b[3],
        weapon_damage: b[4],
        piercing: b[5],
        charge_bonus: b[6],
        missile_attack: b[7],
        typ: case.typ.to_owned(),
        jednostka: case.jednostka.to_owned(),
    }
}

fn progress_of(case: &WebCase) -> UnitBuildingProgress {
    UnitBuildingProgress {
        pancerz_bonus_proc: case.progress.pancerz,
        parametry_bonus_proc: case.progress.parametry,
    }
}

/// Every effective value of the card equals the value the web code produced, field by field (exact `f64` equality:
/// the rounding of `roundCardStat` must match the JS `Math.round`, not only approximately).
#[test]
fn unit_card_combat_display_matches_web_vectors() {
    assert!(
        WEB_CASES.len() >= 13,
        "the web vector table must keep every case"
    );
    for case in WEB_CASES {
        let bases = bases_of(case);
        let progress = progress_of(case);
        let dto = unit_card_combat_display(&bases, Some(&progress), case.progress.battles);
        let got = [
            dto.atak_effective,
            dto.obrona_effective,
            dto.hp_max_effective,
            dto.pancerz_effective,
            dto.weapon_damage_effective,
            dto.piercing_effective,
            dto.charge_bonus_effective,
            dto.missile_attack_effective,
        ];
        for (i, (g, w)) in got.iter().zip(case.web.iter()).enumerate() {
            assert!(
                g == w,
                "case {} field #{i}: rust {g:?} != web {w:?}",
                case.name
            );
        }
        let base_got = [
            dto.atak_base,
            dto.obrona_base,
            dto.hp_max_base,
            dto.pancerz_base,
            dto.weapon_damage_base,
            dto.piercing_base,
            dto.charge_bonus_base,
            dto.missile_attack_base,
        ];
        assert_eq!(base_got, case.bases, "case {} bases", case.name);
        assert_eq!(
            dto.ranged_damage_mult, case.ranged_mult,
            "case {} rangedDamageMult",
            case.name
        );
        assert_eq!(dto.typ, case.typ, "case {} Typ", case.name);
        assert_eq!(
            dto.jednostka, case.jednostka,
            "case {} Jednostka",
            case.name
        );
    }
}

/// The bases of the engine units.json record equal the web mapping of the same record (the pin vectors use the web
/// values). Falanga is deliberately absent: `engine/data/units.json` differs from the pin there (see the report).
#[test]
fn engine_units_json_gives_the_web_bases_for_the_vector_units() {
    let records = parse_units().expect("units.json");
    for case in WEB_CASES {
        let record = records
            .iter()
            .find(|r| r.jednostka == case.jednostka)
            .unwrap_or_else(|| panic!("unit {} missing from units.json", case.jednostka));
        let from_engine = UnitCardBases::from_record(record);
        assert_eq!(
            from_engine,
            bases_of(case),
            "case {}: engine record != web bases",
            case.name
        );
    }
}

/// Mutation guard for the `BUG-TOOLTIP-MOC-BUDYNKI-Q1=A` rule: with a building bonus only (no veteran), weapon damage
/// and piercing must stay at base, while attack, health and charge take the full bonus.
#[test]
fn building_bonus_does_not_scale_weapon_damage_or_piercing() {
    let case = WEB_CASES
        .iter()
        .find(|c| c.name == "tylko-budynki-parametry")
        .expect("case");
    let dto = unit_card_combat_display(&bases_of(case), Some(&progress_of(case)), None);
    assert_eq!(dto.weapon_damage_effective, dto.weapon_damage_base);
    assert_eq!(dto.piercing_effective, dto.piercing_base);
    assert!(dto.atak_effective > dto.atak_base);
    assert!(dto.hp_max_effective > dto.hp_max_base);
    assert!(dto.charge_bonus_effective > dto.charge_bonus_base);
}
