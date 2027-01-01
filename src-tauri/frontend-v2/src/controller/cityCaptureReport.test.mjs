// R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74): decoder of the capture report from the bridge reply.
// The TS module is bundled with esbuild (already a dependency through vite) and run under node:test.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { buildSync } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'ccn-report-'));
const out = join(dir, 'decoder.mjs');
try {
  const result = buildSync({
    entryPoints: [resolve(here, 'cityCaptureReport.ts')],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
  });
  writeFileSync(out, result.outputFiles[0].text);
  const { decodeCityCaptureReport } = await import(pathToFileURL(out).href);

  const captorRows = [
    { label: 'Population', value: '+5', tone: 'gain', group: 'przejete' },
    { label: 'Treasury gold', value: '+120', tone: 'gain', group: 'lup' },
  ];
  const victimRows = [
    { label: 'Population', value: '\u22125', tone: 'loss', group: 'przejete' },
    { label: 'Treasury gold', value: '\u2212120', tone: 'loss', group: 'lup' },
  ];
  const valid = {
    capture: {
      captured: true,
      report: { kind: 'zwykle', cityId: 'city7', cityName: 'Gniezno', hex: { q: 3, r: -2 }, rows: captorRows, victimRows },
    },
  };

  test('decodes a regular capture with rows, hex and victim rows', () => {
    const view = decodeCityCaptureReport(valid.capture);
    assert.ok(view);
    assert.equal(view.kind, 'zwykle');
    assert.equal(view.cityId, 'city7');
    assert.deepEqual(view.hex, { q: 3, r: -2 });
    assert.deepEqual(view.rows, captorRows);
    assert.deepEqual(view.victimRows, victimRows);
    assert.equal('eliminatedCivLabel' in view, false);
  });

  test('keeps the eliminated civilization label for the last city', () => {
    const view = decodeCityCaptureReport({
      report: { kind: 'eliminacja', cityId: 'city1', cityName: 'Krakow', hex: { q: 0, r: 0 }, eliminatedCivLabel: 'Bizancjum', rows: [], victimRows: [] },
    });
    assert.equal(view.kind, 'eliminacja');
    assert.equal(view.eliminatedCivLabel, 'Bizancjum');
    assert.deepEqual(view.rows, []);
  });

  test('carries the collapsible flag only on the rows where web sets it', () => {
    const rows = [
      { label: 'Population', value: '+5', tone: 'gain', group: 'przejete' },
      { label: 'Drewno', value: '+30', tone: 'gain', group: 'przejete', collapsible: true },
    ];
    const victim = [
      { label: 'Population', value: '\u22125', tone: 'loss', group: 'przejete' },
      { label: 'Drewno', value: '\u221230', tone: 'loss', group: 'przejete', collapsible: true },
    ];
    const view = decodeCityCaptureReport({ report: { ...valid.capture.report, rows, victimRows: victim } });
    assert.ok(view);
    assert.deepEqual(view.rows, rows);
    assert.equal('collapsible' in view.rows[0], false);
    assert.equal(view.victimRows[1].collapsible, true);
    const wrongType = { label: 'Drewno', value: '+30', collapsible: 'tak' };
    assert.equal(decodeCityCaptureReport({ report: { ...valid.capture.report, rows: [wrongType], victimRows: [wrongType] } }), null);
  });

  test('returns null when there is no report (no capture)', () => {
    assert.equal(decodeCityCaptureReport({ captured: false }), null);
    assert.equal(decodeCityCaptureReport(undefined), null);
    assert.equal(decodeCityCaptureReport(null), null);
  });

  test('returns null on a shape mismatch instead of guessing', () => {
    const bad = (patch) => decodeCityCaptureReport({ report: { ...valid.capture.report, ...patch } });
    assert.equal(bad({ kind: 'pokonany' }), null);
    assert.equal(bad({ hex: { q: 1.5, r: 0 } }), null);
    assert.equal(bad({ rows: [{ label: 'Loot', value: 1 }] }), null);
    assert.equal(bad({ rows: [{ label: 'Loot', value: 'brak', tone: 'sukces' }] }), null);
    assert.equal(bad({ victimRows: [] }), null);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
