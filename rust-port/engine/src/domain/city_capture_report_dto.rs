//! R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74): dane raportu zdobycia miasta w odpowiedzi mostu.
//!
//! Pin web `07d2fbd72`:
//! * `gra/src/main.ts` ok. 12760 (`showCityCaptureNoticeDeferred`, heks miasta dla „Wejdź do miasta"),
//! * `gra/src/main.ts` ok. 1781-1924 (`buildCityCaptureReportRows`, `mirrorCaptureReportRowsForVictim`),
//! * `gra/src/ui/cityCaptureNotice.ts` ok. 59 (`CaptureReportRow`), ok. 233 (`showCityCaptureNotice`).
//!
//! Ten moduł TYLKO opakowuje dane: wiersze liczy `city_capture_apply::build_city_capture_report_rows` (albo
//! ścieżka stolicy/eliminacji z `capital_plunder`), a zapis karty robi `siege_capture_events`. Tu nie ma reguł zdobycia
//! ani ekonomii — jest projekcja do DTO mostu (camelCase) i wybór rodzaju raportu.
//!
//! Granice jawne (luki dla D6 / UI, nazwane w raporcie tematu):
//! * pole `collapsible` (web `CaptureReportRow.collapsible`, surowce w zwijanej sekcji) nie istnieje w `CaptureRow`;
//! * tekst wierszy jest po polsku z silnika (nie klucze i18n) — tabela K1 w raporcie tematu;
//! * wiersz `group` jest przenoszony, ale panel WYDARZENIA i modal rozstrzyga go po stronie dekodera TS.

use serde::{Deserialize, Serialize};

use crate::domain::city_capture_apply::CapitalCaptureKind;
use crate::domain::siege_capture_events::{mirror_capture_report_rows_for_victim, CaptureRow};

/// Web `CaptureReportRow` (bez `collapsible`, patrz nagłówek).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureReportRowDto {
    pub label: String,
    pub value: String,
    /// `'gain' | 'loss' | 'info'`; pole nieobecne = `None`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tone: Option<String>,
    /// `'przejete' | 'lup' | 'strata'`; pole nieobecne = `None`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
}

/// Heks miasta (współrzędne osiowe silnika), do ustawienia kamery.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct CityCaptureHexDto {
    pub q: i32,
    pub r: i32,
}

/// Raport zdobycia miasta: to, co web pokazuje w `showCityCaptureNotice` / `showCaptureReportNotice`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CityCaptureReportDto {
    /// Web `'zwykle' | 'stolica' | 'eliminacja'` (patrz [`capture_report_kind`]).
    pub kind: String,
    /// Web id miasta w karcie (`city<N>`).
    pub city_id: String,
    pub city_name: String,
    /// Heks miasta po zdobyciu (kamera po „Wejdź do miasta").
    pub hex: CityCaptureHexDto,
    /// Web `eliminatedCivLabel`; `None` poza eliminacją.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub eliminated_civ_label: Option<String>,
    /// Wiersze z perspektywy ZDOBYWCY (web `buildCityCaptureReportRows`).
    pub rows: Vec<CaptureReportRowDto>,
    /// Wiersze z perspektywy OFIARY (web `mirrorCaptureReportRowsForVictim`): ten sam bilans, zyski jako straty.
    pub victim_rows: Vec<CaptureReportRowDto>,
}

/// Rodzaj raportu wg web `CityCaptureReportKind`: eliminacja (ostatnie miasto cywilizacji) ma pierwszeństwo,
/// potem stolica, w pozostałych przypadkach zwykłe zdobycie.
#[must_use]
pub fn capture_report_kind(
    eliminated_owner: bool,
    capital_event: Option<CapitalCaptureKind>,
) -> &'static str {
    if eliminated_owner || capital_event == Some(CapitalCaptureKind::Eliminacja) {
        "eliminacja"
    } else if capital_event == Some(CapitalCaptureKind::PrzejecieStolicy) {
        "stolica"
    } else {
        "zwykle"
    }
}

/// Mapuje wiersz silnika na DTO (1:1, bez zmiany etykiet ani wartości).
#[must_use]
pub fn capture_report_row_dto(row: &CaptureRow) -> CaptureReportRowDto {
    CaptureReportRowDto {
        label: row.label.clone(),
        value: row.value.clone(),
        tone: row.tone.clone(),
        group: row.group.clone(),
    }
}

/// Składa raport DTO z wierszy zapisanych w karcie zdobycia (te same wiersze, które dostaje `recordCityCaptureEvent`).
#[must_use]
pub fn build_city_capture_report_dto(
    kind: &str,
    city_id: &str,
    city_name: &str,
    hex: (i32, i32),
    eliminated_civ_label: Option<&str>,
    rows: &[CaptureRow],
) -> CityCaptureReportDto {
    CityCaptureReportDto {
        kind: kind.to_owned(),
        city_id: city_id.to_owned(),
        city_name: city_name.to_owned(),
        hex: CityCaptureHexDto { q: hex.0, r: hex.1 },
        eliminated_civ_label: eliminated_civ_label.map(str::to_owned),
        rows: rows.iter().map(capture_report_row_dto).collect(),
        victim_rows: mirror_capture_report_rows_for_victim(rows)
            .iter()
            .map(capture_report_row_dto)
            .collect(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row(label: &str, value: &str, tone: &str, group: &str) -> CaptureRow {
        CaptureRow {
            label: label.to_owned(),
            value: value.to_owned(),
            tone: Some(tone.to_owned()),
            group: Some(group.to_owned()),
        }
    }

    #[test]
    fn kind_zwykle_without_capital_or_elimination() {
        assert_eq!(capture_report_kind(false, None), "zwykle");
    }

    #[test]
    fn kind_stolica_for_capital_capture() {
        assert_eq!(
            capture_report_kind(false, Some(CapitalCaptureKind::PrzejecieStolicy)),
            "stolica"
        );
    }

    #[test]
    fn kind_eliminacja_last_city_wins_over_capital() {
        assert_eq!(
            capture_report_kind(true, Some(CapitalCaptureKind::PrzejecieStolicy)),
            "eliminacja"
        );
        assert_eq!(
            capture_report_kind(false, Some(CapitalCaptureKind::Eliminacja)),
            "eliminacja"
        );
    }

    #[test]
    fn dto_keeps_captor_rows_and_mirrors_victim_rows() {
        let rows = vec![
            row("Ludność", "+5", "gain", "przejete"),
            row("Złoto ze skarbca", "+120", "gain", "lup"),
            row(
                "Pula pracy",
                "przepadła — nie przechodzi na zdobywcę",
                "loss",
                "strata",
            ),
        ];
        let dto = build_city_capture_report_dto("zwykle", "city7", "Gniezno", (3, -2), None, &rows);
        assert_eq!(dto.rows.len(), 3);
        assert_eq!(dto.rows[1].value, "+120");
        assert_eq!(dto.victim_rows[1].value, "\u{2212}120");
        assert_eq!(dto.victim_rows[1].tone.as_deref(), Some("loss"));
        assert_eq!(dto.victim_rows[0].value, "\u{2212}5");
        assert_eq!(dto.hex, CityCaptureHexDto { q: 3, r: -2 });
        assert_eq!(dto.eliminated_civ_label, None);
    }

    #[test]
    fn dto_json_is_camel_case_and_omits_absent_optionals() {
        let dto = build_city_capture_report_dto(
            "eliminacja",
            "city1",
            "Kraków",
            (0, 0),
            Some("Bizancjum"),
            &[CaptureRow {
                label: "Łup".to_owned(),
                value: "brak".to_owned(),
                tone: None,
                group: None,
            }],
        );
        let v = serde_json::to_value(&dto).expect("serialize");
        assert_eq!(v["kind"], "eliminacja");
        assert_eq!(v["cityId"], "city1");
        assert_eq!(v["cityName"], "Kraków");
        assert_eq!(v["hex"]["q"], 0);
        assert_eq!(v["eliminatedCivLabel"], "Bizancjum");
        assert!(v["rows"][0].get("tone").is_none());
        assert!(v["rows"][0].get("group").is_none());
        assert!(v["victimRows"].is_array());
    }

    /// Scenariusze przez prawdziwą ścieżkę zdobycia bez bitwy (`apply_capture_without_battle`), ten sam konsument
    /// co `recordCityCaptureEvent` (web `main.ts:36222-36258`), więc raport DTO powstaje z żywych wierszy silnika.
    mod scenarios {
        use super::*;
        use crate::domain::city_capture_apply::{
            apply_capture_without_battle, CityCaptureResultDto,
        };
        use crate::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
        use crate::domain::playable::{
            PlayableCity, PlayableGame, PlayablePlayer, PlayableState, StartGameParams,
        };
        use crate::domain::siege_battle_apply::CaptureWithoutBattlePlan;
        use crate::{CityId, PlayerId, PositionDto};

        const HUMAN: u64 = 1;
        const ENEMY: u64 = 101;
        const CITY: u64 = 900;
        const CAPTOR_CITY: u64 = 902;
        const VICTIM_SECOND_CITY: u64 = 901;

        /// Stan z miastem `CITY` (hex 4,5, pop 6) należącym do `city_owner`; opcjonalnie drugie miasto ofiary.
        fn base(
            status: RelationStatus,
            city_owner: u64,
            victim_has_second_city: bool,
            city_is_capital: bool,
        ) -> PlayableState {
            let mut st = PlayableGame::new(StartGameParams::default())
                .expect("start")
                .state()
                .clone();
            st.cities.clear();
            st.players.retain(|p| p.id.get() != ENEMY);
            st.players.push(PlayablePlayer {
                id: PlayerId::new(ENEMY),
                name: "wrog".into(),
                civilization: "rzymianie".into(),
                is_human: false,
            });
            st.war.diplomacy.set_relation(
                CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(ENEMY)),
                Relation::new(50.0, 50.0, status),
            );
            let city =
                |id: u64, owner: u64, q: u16, r: u16, pop: u32, is_capital: bool| PlayableCity {
                    id: CityId::new(id),
                    owner_id: PlayerId::new(owner),
                    name: format!("M{id}"),
                    position: PositionDto::new(q, r),
                    is_capital,
                    population: pop,
                    culture: 0,
                };
            st.cities
                .push(city(CITY, city_owner, 4, 5, 6, city_is_capital));
            st.cities.push(city(
                CAPTOR_CITY,
                if city_owner == HUMAN { ENEMY } else { HUMAN },
                9,
                9,
                2,
                false,
            ));
            if victim_has_second_city {
                st.cities.push(city(
                    VICTIM_SECOND_CITY,
                    city_owner,
                    0,
                    0,
                    2,
                    !city_is_capital,
                ));
            }
            st
        }

        fn plan(captor: u64) -> CaptureWithoutBattlePlan {
            CaptureWithoutBattlePlan {
                city_id: CITY,
                anchor_unit_id: 0,
                attacker_owner_id: captor,
                atk_roster: Vec::new(),
            }
        }

        fn capture(st: &mut PlayableState, captor: u64) -> Result<CityCaptureResultDto, String> {
            apply_capture_without_battle(st, &plan(captor))
                .map(|d| d.capture)
                .map_err(|e| format!("{e:?}"))
        }

        #[test]
        fn zwykle_zdobycie_daje_raport_z_hexem_i_wierszami() {
            let mut st = base(RelationStatus::War, ENEMY, true, false);
            let cap = capture(&mut st, HUMAN).expect("zdobycie zwykle");
            let rep = cap.report.expect("raport po zdobyciu");
            assert_eq!(rep.kind, "zwykle");
            assert_eq!(rep.city_id, "city900");
            assert_eq!(rep.city_name, "M900");
            assert_eq!(rep.hex, CityCaptureHexDto { q: 4, r: 5 });
            assert_eq!(rep.eliminated_civ_label, None);
            assert!(rep
                .rows
                .iter()
                .any(|r| r.label == "Ludność" && r.value.starts_with('+')));
            assert_eq!(rep.victim_rows.len(), rep.rows.len());
        }

        #[test]
        fn ostatnie_miasto_ofiary_to_eliminacja() {
            let mut st = base(RelationStatus::War, ENEMY, false, true);
            let cap = capture(&mut st, HUMAN).expect("zdobycie ostatniego miasta");
            assert_eq!(cap.eliminated_owner_id, Some(ENEMY));
            let rep = cap.report.expect("raport po zdobyciu");
            assert_eq!(rep.kind, "eliminacja");
            assert!(rep.eliminated_civ_label.is_some());
            assert_eq!(rep.hex, CityCaptureHexDto { q: 4, r: 5 });
        }

        #[test]
        fn zdobycie_miasta_gracza_przez_ai_ma_lustrzane_wiersze_dla_ofiary() {
            let mut st = base(RelationStatus::War, HUMAN, true, false);
            let cap = capture(&mut st, ENEMY).expect("zdobycie przez AI");
            let rep = cap.report.expect("raport po zdobyciu");
            assert_eq!(rep.kind, "zwykle");
            let gains: Vec<usize> = rep
                .rows
                .iter()
                .enumerate()
                .filter(|(_, r)| r.tone.as_deref() == Some("gain"))
                .map(|(i, _)| i)
                .collect();
            assert!(!gains.is_empty());
            for i in gains {
                assert!(rep.victim_rows[i].value.starts_with('\u{2212}'));
                assert_eq!(rep.victim_rows[i].tone.as_deref(), Some("loss"));
            }
        }

        #[test]
        fn brak_zdobycia_nie_daje_raportu_i_nie_rusza_miasta() {
            let mut st = base(RelationStatus::Peace, ENEMY, true, false);
            assert!(capture(&mut st, HUMAN).is_err());
            let city = st
                .cities
                .iter()
                .find(|c| c.id.get() == CITY)
                .expect("miasto");
            assert_eq!(city.owner_id.get(), ENEMY);
        }
    }
}
