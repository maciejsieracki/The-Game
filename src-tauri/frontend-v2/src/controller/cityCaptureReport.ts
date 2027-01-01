/**
 * R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74): decoder of the capture report from the bridge reply.
 *
 * Source: `CityCaptureResultDto.report` (Rust `domain/city_capture_report_dto.rs`), field `capture` in
 * `noBattleCapture`. Web pin `07d2fbd72`: `gra/src/main.ts` lines 1781-1924 (`buildCityCaptureReportRows`),
 * `gra/src/ui/cityCaptureNotice.ts` line 59 (`CaptureReportRow`).
 *
 * The decoder computes nothing: it copies engine rows into the modal row type and returns null on any shape
 * mismatch instead of guessing. Labels and values are engine text, not i18n keys (see the topic report).
 */
import type { CaptureReportRow } from '../ui/cityCaptureNotice';
import type { CityCaptureReportDto } from './bridgeTypes.ts';

export interface CityCaptureReportView {
  kind: CityCaptureReportDto['kind'];
  cityId: string;
  cityName: string;
  /** Hex for the camera; the "Enter city" UI consumer is outside this topic. */
  hex: { q: number; r: number };
  eliminatedCivLabel?: string;
  /** Rows from the captor's perspective. */
  rows: CaptureReportRow[];
  /** Rows from the victim's perspective (gains shown as losses). */
  victimRows: CaptureReportRow[];
}

const KINDS: readonly string[] = ['zwykle', 'stolica', 'eliminacja'];
const TONES: readonly string[] = ['gain', 'loss', 'info'];
const GROUPS: readonly string[] = ['przejete', 'lup', 'strata'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeRow(value: unknown): CaptureReportRow | null {
  if (!isRecord(value) || typeof value.label !== 'string' || typeof value.value !== 'string') return null;
  const row: CaptureReportRow = { label: value.label, value: value.value };
  if (value.tone !== undefined) {
    if (typeof value.tone !== 'string' || !TONES.includes(value.tone)) return null;
    row.tone = value.tone as CaptureReportRow['tone'];
  }
  if (value.group !== undefined) {
    if (typeof value.group !== 'string' || !GROUPS.includes(value.group)) return null;
    row.group = value.group as CaptureReportRow['group'];
  }
  if (value.collapsible !== undefined) {
    if (typeof value.collapsible !== 'boolean') return null;
    row.collapsible = value.collapsible;
  }
  return row;
}

function decodeRows(value: unknown): CaptureReportRow[] | null {
  if (!Array.isArray(value)) return null;
  const rows: CaptureReportRow[] = [];
  for (const item of value) {
    const row = decodeRow(item);
    if (!row) return null;
    rows.push(row);
  }
  return rows;
}

/**
 * Decodes the `capture` field (`CityCaptureResultDto`). Returns null when there is no report or the shape does not match.
 */
export function decodeCityCaptureReport(capture: unknown): CityCaptureReportView | null {
  if (!isRecord(capture) || !isRecord(capture.report)) return null;
  const report = capture.report;
  if (typeof report.kind !== 'string' || !KINDS.includes(report.kind)) return null;
  if (typeof report.cityId !== 'string' || typeof report.cityName !== 'string') return null;
  const hex = report.hex;
  if (!isRecord(hex) || typeof hex.q !== 'number' || typeof hex.r !== 'number'
    || !Number.isInteger(hex.q) || !Number.isInteger(hex.r)) return null;
  if (report.eliminatedCivLabel !== undefined && typeof report.eliminatedCivLabel !== 'string') return null;
  const rows = decodeRows(report.rows);
  const victimRows = decodeRows(report.victimRows);
  if (!rows || !victimRows || rows.length !== victimRows.length) return null;
  const view: CityCaptureReportView = {
    kind: report.kind as CityCaptureReportDto['kind'],
    cityId: report.cityId,
    cityName: report.cityName,
    hex: { q: hex.q, r: hex.r },
    rows,
    victimRows,
  };
  if (typeof report.eliminatedCivLabel === 'string') view.eliminatedCivLabel = report.eliminatedCivLabel;
  return view;
}
