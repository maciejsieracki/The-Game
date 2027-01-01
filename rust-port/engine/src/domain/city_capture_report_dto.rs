//! R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74): city capture report data in the bridge response.
//!
//! Web pin `07d2fbd72`:
//! * `gra/src/main.ts` ok. 12760 (`showCityCaptureNoticeDeferred`, city hex for "Enter city"),
//! * `gra/src/main.ts` ok. 1781-1924 (`buildCityCaptureReportRows`, `mirrorCaptureReportRowsForVictim`),
//! * `gra/src/ui/cityCaptureNotice.ts` ok. 59 (`CaptureReportRow`), ok. 233 (`showCityCaptureNotice`).
//!
//! This module ONLY wraps data: rows are computed by `city_capture_apply::build_city_capture_report_rows` (or by the
//! capital/elimination path of `capital_plunder`), and the card is written by `siege_capture_events`. There are no
//! capture rules or economy here: it is a projection to the bridge DTO (camelCase) and the choice of report kind.
//!
//! Explicit boundaries (gaps for D6 / UI, named in the topic report):
//! * row text is Polish engine text (not i18n keys) - table K1 in the topic report;
//! * the `group` field is carried, but the EVENT panel and the modal resolve it on the TS decoder side.
//!
//! The `collapsible` flag (web `CaptureReportRow.collapsible`, stock resources in the modal's collapsed section) is
//! carried by [`CaptureReportRow`] from `city_capture_apply` and reaches the DTO only when `true`.

use serde::{Deserialize, Serialize};

use crate::domain::city_capture_apply::{CapitalCaptureKind, CaptureReportRow};
use crate::domain::siege_capture_events::{mirror_capture_report_rows_for_victim, CaptureRow};

/// Web `CaptureReportRow` (`label`, `value`, `tone`, `group`, `collapsible`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureReportRowDto {
    pub label: String,
    pub value: String,
    /// `'gain' | 'loss' | 'info'`; absent field = `None`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tone: Option<String>,
    /// Web `collapsible: true` (stock resources in the collapsed section); `false` is left off the wire, as web
    /// leaves it `undefined`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub collapsible: bool,
    /// `'przejete' | 'lup' | 'strata'`; absent field = `None`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub group: Option<String>,
}

/// City hex (engine axial coordinates), used to position the camera.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct CityCaptureHexDto {
    pub q: i32,
    pub r: i32,
}

/// City capture report: what web shows in `showCityCaptureNotice` / `showCaptureReportNotice`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CityCaptureReportDto {
    /// Web `'zwykle' | 'stolica' | 'eliminacja'` (patrz [`capture_report_kind`]).
    pub kind: String,
    /// Web city id on the card (`city<N>`).
    pub city_id: String,
    pub city_name: String,
    /// City hex after the capture (camera for "Enter city").
    pub hex: CityCaptureHexDto,
    /// Web `eliminatedCivLabel`; `None` outside an elimination.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub eliminated_civ_label: Option<String>,
    /// Rows from the CAPTOR's perspective (web `buildCityCaptureReportRows`).
    pub rows: Vec<CaptureReportRowDto>,
    /// Rows from the VICTIM's perspective (web `mirrorCaptureReportRowsForVictim`): same balance, gains shown as losses.
    pub victim_rows: Vec<CaptureReportRowDto>,
}

/// Report kind per web `CityCaptureReportKind`: elimination (the civilization's last city) takes precedence,
/// then capital, otherwise a regular capture.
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

/// Maps an engine report row to the DTO (1:1: label, value, tone, group and the `collapsible` flag).
#[must_use]
pub fn capture_report_row_dto(row: &CaptureReportRow) -> CaptureReportRowDto {
    CaptureReportRowDto {
        label: row.row.label.clone(),
        value: row.row.value.clone(),
        tone: row.row.tone.clone(),
        group: row.row.group.clone(),
        collapsible: row.collapsible,
    }
}

/// Builds the report DTO from the capture report rows (the same rows `recordCityCaptureEvent` receives, with the
/// `collapsible` flag). Web `mirrorCaptureReportRowsForVictim` keeps positions 1:1 and its `...r` copies
/// `collapsible`, so victim rows take the flag from the same index.
#[must_use]
pub fn build_city_capture_report_dto(
    kind: &str,
    city_id: &str,
    city_name: &str,
    hex: (i32, i32),
    eliminated_civ_label: Option<&str>,
    rows: &[CaptureReportRow],
) -> CityCaptureReportDto {
    let plain: Vec<CaptureRow> = rows.iter().map(|r| r.row.clone()).collect();
    let victim_rows = mirror_capture_report_rows_for_victim(&plain)
        .into_iter()
        .zip(rows)
        .map(|(row, source)| {
            capture_report_row_dto(&CaptureReportRow {
                row,
                collapsible: source.collapsible,
            })
        })
        .collect();
    CityCaptureReportDto {
        kind: kind.to_owned(),
        city_id: city_id.to_owned(),
        city_name: city_name.to_owned(),
        hex: CityCaptureHexDto { q: hex.0, r: hex.1 },
        eliminated_civ_label: eliminated_civ_label.map(str::to_owned),
        rows: rows.iter().map(capture_report_row_dto).collect(),
        victim_rows,
    }
}

fn is_false(value: &bool) -> bool {
    !*value
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row(label: &str, value: &str, tone: &str, group: &str) -> CaptureReportRow {
        CaptureReportRow {
            row: CaptureRow {
                label: label.to_owned(),
                value: value.to_owned(),
                tone: Some(tone.to_owned()),
                group: Some(group.to_owned()),
            },
            collapsible: false,
        }
    }

    /// Web `collapsible: true`: a stock resource row (`EMPIRE_STOCK_RESOURCE_KEYS`).
    fn stock_row(label: &str, value: &str) -> CaptureReportRow {
        CaptureReportRow {
            collapsible: true,
            ..row(label, value, "gain", "przejete")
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
            row("Population", "+5", "gain", "przejete"),
            row("Treasury gold", "+120", "gain", "lup"),
            row(
                "Labour pool",
                "lost, not transferred to the captor",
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
    fn collapsible_flag_reaches_captor_and_victim_rows_by_position() {
        let rows = vec![
            row("Population", "+5", "gain", "przejete"),
            stock_row("Drewno", "+30"),
            stock_row("Stone", "+12"),
            row("Treasury gold", "+120", "gain", "lup"),
        ];
        let dto = build_city_capture_report_dto("zwykle", "city7", "Gniezno", (3, -2), None, &rows);
        let captor: Vec<bool> = dto.rows.iter().map(|r| r.collapsible).collect();
        let victim: Vec<bool> = dto.victim_rows.iter().map(|r| r.collapsible).collect();
        assert_eq!(captor, [false, true, true, false]);
        assert_eq!(
            victim, captor,
            "mirror keeps positions, web spreads collapsible"
        );
        assert_eq!(dto.victim_rows[1].value, "\u{2212}30");
        assert_eq!(dto.victim_rows[1].label, "Drewno");
    }

    #[test]
    fn collapsible_is_omitted_on_the_wire_when_false_and_present_when_true() {
        let rows = vec![
            row("Population", "+5", "gain", "przejete"),
            stock_row("Drewno", "+30"),
        ];
        let dto = build_city_capture_report_dto("zwykle", "city7", "Gniezno", (3, -2), None, &rows);
        let v = serde_json::to_value(&dto).expect("serialize");
        assert!(v["rows"][0].get("collapsible").is_none());
        assert_eq!(v["rows"][1]["collapsible"], true);
        assert_eq!(v["victimRows"][1]["collapsible"], true);
    }

    #[test]
    fn dto_json_is_camel_case_and_omits_absent_optionals() {
        let dto = build_city_capture_report_dto(
            "eliminacja",
            "city1",
            "Krakow",
            (0, 0),
            Some("Bizancjum"),
            &[CaptureReportRow {
                row: CaptureRow {
                    label: "Loot".to_owned(),
                    value: "brak".to_owned(),
                    tone: None,
                    group: None,
                },
                collapsible: false,
            }],
        );
        let v = serde_json::to_value(&dto).expect("serialize");
        assert_eq!(v["kind"], "eliminacja");
        assert_eq!(v["cityId"], "city1");
        assert_eq!(v["cityName"], "Krakow");
        assert_eq!(v["hex"]["q"], 0);
        assert_eq!(v["eliminatedCivLabel"], "Bizancjum");
        assert!(v["rows"][0].get("tone").is_none());
        assert!(v["rows"][0].get("group").is_none());
        assert!(v["victimRows"].is_array());
    }

    /// Scenarios through the real capture-without-battle path (`apply_capture_without_battle`), the same consumer as
    /// `recordCityCaptureEvent` (web `main.ts:36222-36258`), so the report DTO is built from live engine rows.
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

        /// State with city `CITY` (hex 4,5, pop 6) owned by `city_owner`; optionally a second victim city.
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
                .any(|r| r.label == "Ludność" && r.value.starts_with('+'))); // i18n-allow: asserts the engine row label (Polish engine text)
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
