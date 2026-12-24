//! R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, czesc A): bitwa w polu po odcinku marszu z atakiem.
//!
//! Pin `07d2fbd72` (`gra/src/main.ts`): `tryLaunchMarchAttack` (`:31132-31143`) -> `openPlayerMapUnitAttack`
//! (`:33396-33402`, zgoda na wojne) -> `openPlayerMapUnitAttackCore` (`:33404-33560`, okno przed bitwa) ->
//! `doMapAutoResolve` / `applyMapBattleOutcome` (`:34431-34730`) i `applyPostBattleMap` (`game/post-battle-map.ts`).
//!
//! Droga do bitwy zawsze idzie komenda `move_unit_with_attack` przez most ([`PlayableGame`]), bez recznego
//! ustawiania stanu bitwy (REGULA PRZECIW SAMOOSZUKIWANIU, dispatch).
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::field_battle::{FieldBattleWinner, PlayableFieldBattle};
use civ_engine::domain::playable::{MovementPoints, PlayableHexImprovement};
use civ_engine::domain::PlayerId;
use civ_engine::{
    PlayableCity, PlayableError, PlayableGame, PlayableMap, PlayablePlayer, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind, PositionDto, StartGameParams,
    UnitId,
};

const HUMAN: u64 = 1;
const ENEMY: u64 = 2;
const MOVER: u64 = 900;
const TARGET: u64 = 950;

fn tile(x: u16, terrain: PlayableTerrain) -> PlayableTile {
    PlayableTile {
        position: PositionDto::new(x, 0),
        terrain,
        passable: terrain.is_passable(),
    }
}

fn unit(id: u64, owner: u64, x: u16, movement: f64) -> PlayableUnit {
    PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, 0),
        movement: MovementPoints::new(movement),
        movement_max: MovementPoints::new(movement),
        selected: false,
    }
}

/// Korytarz jednego rzedu z plaskim terenem; jednostka gracza `MOVER` na `x=0`, wrog `TARGET` na `target_x`.
fn corridor(width: u16, movement: f64, target_x: u16) -> PlayableState {
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("scenariusz startowy")
        .state()
        .clone();
    state.map = PlayableMap {
        width,
        height: 1,
        tiles: (0..width)
            .map(|x| tile(x, PlayableTerrain::Plains))
            .collect(),
        improvements: Vec::new(),
        features: Default::default(),
    };
    state.cities.clear();
    state.units = vec![
        unit(MOVER, HUMAN, 0, movement),
        unit(TARGET, ENEMY, target_x, 2.0),
    ];
    state.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "AI".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: false,
    });
    state.planned_marches.clear();
    state.economy = Default::default();
    state
}

/// Stan z wojna miedzy graczem a wrogiem (web: `playerIsAtWarWith`).
fn at_war(mut state: PlayableState) -> PlayableState {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
        Relation::new(0.0, 0.0, RelationStatus::War),
    );
    state
}

fn game(state: PlayableState) -> PlayableGame {
    let mut game = PlayableGame::from_state(state);
    game.select_unit(MOVER).expect("zaznaczenie");
    game
}

fn unit_pos(game: &PlayableGame, id: u64) -> Option<PositionDto> {
    game.state()
        .units
        .iter()
        .find(|u| u.id.get() == id)
        .map(|u| u.position)
}

fn pos(x: u16) -> PositionDto {
    PositionDto::new(x, 0)
}

// --- K1: otwarcie bitwy po odcinku marszu z atakiem ----------------------------------------------

/// K1 (obrona r1, pkt 1): cel ataku ukryty mgla przy ROZKAZIE (web `planMarchTo`, `main.ts:31248-31251`) jest odrzucany
/// bez planu i bez zmiany stanu. Korytarz 6 heksow: jednostka na x=0 widzi do x=2 (`Wojownik` widok 2), cel na x=4.
#[test]
fn k1_cel_ukryty_przy_rozkazie_odrzucany_bez_zmiany_stanu() {
    let mut game = game(at_war(corridor(6, 1.0, 4)));
    let before = game.state().clone();
    let err = game
        .move_unit_with_attack(MOVER, pos(3), Some(TARGET))
        .expect_err("cel ukryty mgla");
    assert!(
        matches!(
            err,
            PlayableError::AttackTargetHidden {
                target_unit_id: TARGET
            }
        ),
        "{err:?}"
    );
    assert_eq!(game.state(), &before);
    assert!(game.field_battle().is_none());
}

/// K1 (obrona r1, pkt 1): ten sam cel widoczny (sasiad) otwiera bitwe przy dojsciu; kontrola dla testu wyzej.
#[test]
fn k1_cel_widoczny_przy_rozkazie_przechodzi_do_bitwy() {
    let mut game = game(at_war(corridor(6, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("cel widoczny");
    assert!(game.field_battle().is_some());
}

#[test]
fn k1_cel_w_zasiegu_po_marszu_otwiera_bitwe_i_kasuje_plan() {
    // Cel na x=2, ruch 1: pierwszy odcinek konczy na x=1 (dystans 1 od celu) -> bitwa, plan skasowany.
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let battle = game.field_battle().expect("bitwa w polu otwarta");
    assert_eq!(battle.attacker_unit_id, UnitId::new(MOVER));
    assert_eq!(battle.defender_unit_id, UnitId::new(TARGET));
    assert_eq!((battle.battle_q, battle.battle_r), (2, 0));
    assert!(
        game.state().planned_marches.is_empty(),
        "plan z force skasowany"
    );
    assert!(game.state().march_attack_targets.is_empty());
    assert_eq!(
        unit_pos(&game, MOVER),
        Some(pos(1)),
        "marsz zostal wykonany do konca odcinka"
    );
}

#[test]
fn k1_cel_dalej_niz_1_nie_otwiera_bitwy() {
    // Cel na x=2 (widoczny z x=0, widok 2), ruch 0: odcinek nie dochodzi, dystans 2 > 1 -> brak bitwy, plan z atakiem
    // zostaje (web `tryLaunchMarchAttack` falsz -> `finishMarchSegmentHints`). Cel ukryty: test `k1_cel_ukryty_...`.
    let mut game = game(at_war(corridor(6, 0.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    assert!(game.field_battle().is_none());
    assert_eq!(game.state().planned_marches.len(), 1);
    assert_eq!(
        game.state().march_attack_targets.get(&UnitId::new(MOVER)),
        Some(&UnitId::new(TARGET))
    );
}

#[test]
fn k1_cel_nieistniejacy_nie_otwiera_bitwy() {
    // Nieistniejacy `attackUnitId` = zwykly marsz (web `units.find` undefined).
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(1), Some(123_456))
        .expect("rozkaz");
    assert!(game.field_battle().is_none());
    assert!(game.state().planned_marches.is_empty());
}

// --- K6: brak wojny -> jawna odmowa bez zmiany stanu ----------------------------------------------

#[test]
fn k6_brak_wojny_odmawia_bez_zmiany_stanu() {
    let state = corridor(4, 1.0, 2);
    let mut game = game(state.clone());
    let before = game.state().clone();
    let err = game
        .move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect_err("bez wojny bitwy nie ma");
    assert_eq!(
        err,
        PlayableError::WarConsentRequired {
            defender_owner_id: ENEMY
        }
    );
    assert_eq!(game.state(), &before, "odmowa nie zmienia stanu");
    assert!(game.field_battle().is_none());
}

// --- K4: rezygnacja z okna przed bitwa ------------------------------------------------------------

#[test]
fn k4_rezygnacja_zamyka_okno_bez_zmiany_stanu() {
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let before = game.state().clone();
    game.cancel_field_battle().expect("zamkniecie okna");
    assert!(game.field_battle().is_none());
    // Web `onCancel` -> `hidePreBattle()`: plan i pozycje juz po `tryLaunchMarchAttack`, nic wiecej nie zmienia sie.
    let mut expected = before;
    expected.field_battle = None;
    expected.status = game.state().status.clone();
    assert_eq!(game.state(), &expected);
    assert_eq!(unit_pos(&game, MOVER), Some(pos(1)));
    assert_eq!(unit_pos(&game, TARGET), Some(pos(2)));
}

#[test]
fn k4_bez_okna_odwolanie_i_rozstrzygniecie_odrzucone() {
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    assert_eq!(
        game.cancel_field_battle(),
        Err(PlayableError::NoFieldBattle)
    );
    assert_eq!(
        game.resolve_field_battle_auto().map(|o| o.winner),
        Err(PlayableError::NoFieldBattle)
    );
}

// --- K5: stan w trakcie czekajacej bitwy ----------------------------------------------------------

#[test]
fn k5_w_trakcie_bitwy_ruch_zaznaczenie_i_koniec_tury_odrzucone() {
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let before = game.state().clone();
    assert!(matches!(
        game.move_unit_with_attack(MOVER, pos(0), None),
        Err(PlayableError::FieldBattleInProgress { .. })
    ));
    assert!(matches!(
        game.cancel_planned_march(MOVER, true),
        Err(PlayableError::FieldBattleInProgress { .. })
    ));
    assert!(matches!(
        game.advance_turn(),
        Err(PlayableError::FieldBattleInProgress { .. })
    ));
    assert_eq!(
        game.state(),
        &before,
        "odrzucone komendy nie zmieniaja stanu"
    );
}

#[test]
fn k5_zapis_z_oknem_nie_zawiera_bitwy_jak_web() {
    // Web: zapis z okna przed bitwa zapisuje stan po skasowaniu planu; po wczytaniu bitwy nie ma.
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let text = game.save_json().expect("zapis z oknem");
    assert!(!text.contains("fieldBattle"), "okno nie trafia do zapisu");
    let (loaded, _) = PlayableGame::load_json(&text).expect("odczyt");
    assert!(loaded.field_battle().is_none());
    assert!(loaded.state().planned_marches.is_empty());
    assert_eq!(unit_pos(&loaded, MOVER), Some(pos(1)));
}

// --- K2: dane bitwy w stanie (dodatkowe pole DTO) -------------------------------------------------

#[test]
fn k2_dane_bitwy_w_dto_stanu_sa_addytywne() {
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    let before = serde_json::to_value(game.state()).expect("json");
    assert!(
        before.get("fieldBattle").is_none(),
        "bez bitwy pole pominiete"
    );
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let after = serde_json::to_value(game.state()).expect("json");
    let battle = after.get("fieldBattle").expect("pole fieldBattle");
    assert_eq!(battle["attackerUnitId"], serde_json::json!(MOVER));
    assert_eq!(battle["defenderUnitId"], serde_json::json!(TARGET));
    assert_eq!(battle["battleQ"], serde_json::json!(2));
    assert_eq!(battle["battleR"], serde_json::json!(0));
    assert_eq!(battle["atkRosterIds"], serde_json::json!([MOVER]));
    assert_eq!(battle["defRosterIds"], serde_json::json!([TARGET]));
    assert_eq!(battle["terrain"], serde_json::json!("Równina")); // i18n-allow: game data terrain label (terrain-combat table)
    assert_eq!(battle["canRetreat"], serde_json::json!(true));
}

#[test]
fn k2_miasto_na_heksie_bitwy_odrzuca_rozkaz_bez_zmiany_stanu() {
    // Jawna luka (bonus struktur, zdobycie): port nie odwzorowuje bitwy o miasto -> odmowa, stan bez zmian.
    let mut state = at_war(corridor(4, 1.0, 2));
    state.cities.push(city_at(2, ENEMY));
    let mut game = game(state);
    let before = game.state().clone();
    let err = game
        .move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect_err("miasto na heksie bitwy");
    assert!(
        matches!(err, PlayableError::FieldBattleUnsupported(_)),
        "{err:?}"
    );
    assert_eq!(game.state(), &before);
}

#[test]
fn k2_droga_na_heksie_bitwy_nie_blokuje_bitwy() {
    // Web `structureDefenseBonusFor` (`main.ts:32961-32990`): tylko fort/posterunek daje bonus; droga nie wplywa.
    let mut state = at_war(corridor(4, 1.0, 2));
    state.map.improvements.push(PlayableHexImprovement {
        position: pos(2),
        ulepszenie: Some("Droga".to_owned()),
        ulepszenia: None,
    });
    let mut game = game(state);
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    assert!(game.field_battle().is_some());
}

/// Okno przed bitwa po marszu z atakiem na heks `pos(2)`; `ulepszenie` = ulepszenie heksu bitwy (fort/posterunek).
fn okno_po_marszu(ulepszenie: Option<&str>) -> PlayableFieldBattle {
    let mut state = at_war(corridor(4, 1.0, 2));
    if let Some(nazwa) = ulepszenie {
        state.map.improvements.push(PlayableHexImprovement {
            position: pos(2),
            ulepszenie: None,
            ulepszenia: Some(vec![nazwa.to_owned()]),
        });
    }
    let mut game = game(state);
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("marsz z atakiem na sasiada");
    game.field_battle().expect("okno bitwy").clone()
}

/// K2 (obrona r1, pkt 5): fort (+100 %) i posterunek (+50 %) na heksie bitwy daja bonus obrony jak web
/// (`structureDefenseBonusFor`, `main.ts:32961-32990`) zamiast odmowy; bonus obniza szanse atakujacego.
#[test]
fn k2_fort_i_posterunek_daja_bonus_i_obnizaja_szanse() {
    let goly = okno_po_marszu(None);
    let posterunek = okno_po_marszu(Some("posterunek"));
    let fort = okno_po_marszu(Some("fort"));
    assert_eq!(goly.struct_bonus_pct, 0);
    assert_eq!(posterunek.struct_bonus_pct, 50);
    assert_eq!(fort.struct_bonus_pct, 100);
    assert!(
        goly.pre_battle_szanse_atk_pct > posterunek.pre_battle_szanse_atk_pct,
        "goly {} posterunek {}",
        goly.pre_battle_szanse_atk_pct,
        posterunek.pre_battle_szanse_atk_pct
    );
    assert!(
        posterunek.pre_battle_szanse_atk_pct > fort.pre_battle_szanse_atk_pct,
        "posterunek {} fort {}",
        posterunek.pre_battle_szanse_atk_pct,
        fort.pre_battle_szanse_atk_pct
    );
    assert!(fort.pre_battle_szanse_atk_pct <= 100);
}

/// K2 (obrona r1, pkt 3): kotwica ataku = `combatAnchorFor` (`game/stack-leader.ts:53`). Bojowa jednostka z marszu
/// jest swoja kotwica (pierwsza linia `combatAnchorFor`: `!isNonCombatStackMember` -> `return unit`), a jej stos
/// wchodzi do skladu (`collectBattleRoster`, promien 1), kotwica pierwsza. Zwiadowca jako kotwica wymaga cywila w
/// stosie; stan portu ma tylko `PlayableUnitKind::Warrior` (`playable.rs`), wiec ta galaz jest w K8.
#[test]
fn k2_bojowa_jednostka_z_marszu_jest_kotwica_a_stos_wchodzi_do_skladu() {
    let mut state = at_war(corridor(4, 1.0, 2));
    state.units.push(unit(5, HUMAN, 0, 1.0));
    let mut game = game(state);
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("marsz z atakiem");
    let okno = game.field_battle().expect("okno bitwy");
    assert_eq!(okno.attacker_unit_id, UnitId::new(MOVER));
    assert_eq!(
        okno.atk_roster_ids.first(),
        Some(&MOVER),
        "kotwica pierwsza w skladzie"
    );
    assert!(
        okno.atk_roster_ids.contains(&5),
        "stos w skladzie: {:?}",
        okno.atk_roster_ids
    );
}

fn city_at(x: u16, owner: u64) -> PlayableCity {
    PlayableCity {
        id: civ_engine::CityId::new(7_777),
        owner_id: PlayerId::new(owner),
        name: "Miasto wroga".to_owned(),
        position: PositionDto::new(x, 0),
        is_capital: false,
        population: 1,
        culture: 0,
    }
}

// --- K3: automatyczne rozstrzygniecie -------------------------------------------------------------

#[test]
fn k3_auto_rozstrzygniecie_zamyka_okno_i_liczy_ziarno() {
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let outcome = game.resolve_field_battle_auto().expect("rozstrzygniecie");
    assert!(game.field_battle().is_none(), "sesja zamknieta");
    assert_eq!(
        game.state().field_battles_resolved,
        1,
        "licznik ziarna w stanie"
    );
    assert_ne!(
        outcome.winner,
        FieldBattleWinner::None,
        "obie strony maja sile"
    );
    // Przegrany zostal co najmniej naruszony albo usuniety; zwyciezca zostaje na mapie.
    let attacker_alive = unit_pos(&game, MOVER).is_some();
    let defender_alive = unit_pos(&game, TARGET).is_some();
    assert!(attacker_alive || defender_alive, "ktos przezyl");
}

#[test]
fn k3_powtarzalnosc_ta_sama_gra_ten_sam_wynik() {
    let run = || {
        let mut game = game(at_war(corridor(4, 1.0, 2)));
        game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
            .expect("rozkaz");
        let outcome = game.resolve_field_battle_auto().expect("rozstrzygniecie");
        (outcome, game.state().clone())
    };
    assert_eq!(run(), run());
}

#[test]
fn k3_geometria_po_rozstrzygnieciu_zalezy_od_zwyciezcy() {
    // Reczne wyprowadzenie z pinu (`post-battle-map.ts`): kotwica stoi na x=1 (koniec odcinka), obronca na x=2.
    // - atakujacy: obronca odchodzi na x=3 (`retreatDefendersAfterAtkWin`), kotwica wchodzi na x=2 (`moveAtkRosterOntoBattleHex`);
    // - obronca: kotwica wraca na heks startu x=1 (`retreatAtkRosterToStart`);
    // - remis: kotwica cofa sie na x=0 (`placeFanOutGroup` w strone atakujacych), obronca na x=3.
    let mut game = game(at_war(corridor(6, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    let outcome = game.resolve_field_battle_auto().expect("rozstrzygniecie");
    let (attacker, defender) = (unit_pos(&game, MOVER), unit_pos(&game, TARGET));
    match outcome.winner {
        FieldBattleWinner::Attacker => {
            assert_eq!(attacker, Some(pos(2)));
            assert_eq!(defender, Some(pos(3)));
        }
        FieldBattleWinner::Defender => {
            assert_eq!(attacker, Some(pos(1)));
            assert_eq!(defender, Some(pos(2)));
        }
        FieldBattleWinner::Tie => {
            assert_eq!(attacker, Some(pos(0)));
            assert_eq!(defender, Some(pos(3)));
        }
        FieldBattleWinner::None => panic!("obie strony maja sile"),
    }
    // Zwyciezca nie traci MP ponad koszt ataku (`spendAttackMpOnLive`): kotwica ma 0 po ruchu 1 i ataku.
    assert_eq!(
        game.state()
            .units
            .iter()
            .find(|u| u.id.get() == MOVER)
            .map(|u| f64::from(u.movement)),
        Some(0.0)
    );
}

#[test]
fn k3_klon_stanu_nie_zmienia_oryginalu() {
    // Zapis i odczyt: odtworzony stan po rozstrzygnieciu jest ten sam, licznik zostaje.
    let mut game = game(at_war(corridor(4, 1.0, 2)));
    game.move_unit_with_attack(MOVER, pos(2), Some(TARGET))
        .expect("rozkaz");
    game.resolve_field_battle_auto().expect("rozstrzygniecie");
    let text = game.save_json().expect("zapis");
    let (loaded, _) = PlayableGame::load_json(&text).expect("odczyt");
    assert_eq!(loaded.state().field_battles_resolved, 1);
    // `selected` nie jest czescia zapisu (zapis nie niesie zaznaczenia); pozycje, MP i zdrowie sa te same.
    let strip = |units: &[PlayableUnit]| -> Vec<(u64, PositionDto, f64)> {
        units
            .iter()
            .map(|u| (u.id.get(), u.position, f64::from(u.movement)))
            .collect()
    };
    assert_eq!(strip(&loaded.state().units), strip(&game.state().units));
}
