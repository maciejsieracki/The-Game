//! R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74): city capture report, wire types only.
//!
//! Web pin `07d2fbd72`: `gra/src/main.ts` (`buildCityCaptureReportRows`, `mirrorCaptureReportRowsForVictim`) and
//! `gra/src/ui/cityCaptureNotice.ts` (`CaptureReportRow`). The producer (`civ-engine`,
//! `domain::city_capture_report_dto`) builds these values; this module holds only the DTO shape (camelCase JSON).

use serde::{Deserialize, Serialize};

/// Web `CaptureReportRow` (`label`, `value`, `tone`, `group`, `collapsible`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureReportRowDto {
    /// Row label (engine text, see the topic report: not an i18n key yet).
    pub label: String,
    /// Row value (engine text).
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
    /// Axial column.
    pub q: i32,
    /// Axial row.
    pub r: i32,
}

/// City capture report: what web shows in `showCityCaptureNotice` / `showCaptureReportNotice`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CityCaptureReportDto {
    /// Web `'zwykle' | 'stolica' | 'eliminacja'`.
    pub kind: String,
    /// Web city id on the card (`city<N>`).
    pub city_id: String,
    /// City name shown on the card.
    pub city_name: String,
    /// City hex after the capture (camera for "Enter city").
    pub hex: CityCaptureHexDto,
    /// Web `eliminatedCivLabel`; `None` outside an elimination.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub eliminated_civ_label: Option<String>,
    /// Rows from the CAPTOR's perspective (web `buildCityCaptureReportRows`).
    pub rows: Vec<CaptureReportRowDto>,
    /// Rows from the VICTIM's perspective (web `mirrorCaptureReportRowsForVictim`): same balance, gains shown as
    /// losses.
    pub victim_rows: Vec<CaptureReportRowDto>,
}

fn is_false(value: &bool) -> bool {
    !*value
}
