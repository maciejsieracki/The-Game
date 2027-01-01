// Map timing report (ui/perfReport.ts) in PL and EN: report text and file name go through t() (R-CLAUDE-D5-I18N-RAPORT-CZASOW).
// The module is bundled with esbuild; i18n, catalog and diagnostics are replaced by stubs (Vite modules in the game).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

const here = new URL('.', import.meta.url).pathname;
const work = mkdtempSync(join(tmpdir(), 'civ-perf-report-'));
const q = (p) => JSON.stringify(p);
const corePath = join(here, 'core.ts');
const localesDir = join(here, '../../../../locales');
const perfPath = join(here, '../ui/perfReport.ts');

const shim = join(work, 'i18n-shim.mjs');
writeFileSync(shim, `
import { createI18n, sourcesFromGlob } from ${q(corePath)};
import { setLocaleLanguageSource } from ${q(join(here, 'locale.ts'))};
import { readdirSync, readFileSync } from 'node:fs';
const dir = ${q(localesDir)};
const glob = {};
for (const lang of readdirSync(dir)) {
  for (const f of readdirSync(dir + '/' + lang)) {
    if (f.endsWith('.ftl')) glob['locales/' + lang + '/' + f] = readFileSync(dir + '/' + lang + '/' + f, 'utf8');
  }
}
const i18n = createI18n(sourcesFromGlob(glob), 'pl');
export const t = (key, args) => i18n.t(key, args);
let language = 'pl';
setLocaleLanguageSource(() => language);
export const setTestLanguage = (l) => { language = l; i18n.setLanguage(l); };
`);
const catalogStub = join(work, 'catalog-stub.mjs');
writeFileSync(catalogStub, 'export const staticCatalog = () => ({ constants: { mapGenPhaseLabels: {} } });\n');
const diagStub = join(work, 'diag-stub.mjs');
writeFileSync(diagStub, "export const perfDiagnostics = () => ({ buildStamp: 'TEST-STAMP', riverGenEnabled: true, riverGenPhase: 'main' });\n");

const entry = join(work, 'entry.mjs');
writeFileSync(entry, `
export { buildPerfReportText, buildPerfReportFilename } from ${q(perfPath)};
export { setTestLanguage, t } from ${q(shim)};
`);
const bundle = join(work, 'bundle.mjs');
await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundle,
  logLevel: 'silent',
  plugins: [{
    name: 'perf-report-stubs',
    setup(b) {
      b.onResolve({ filter: /^\.\.\/i18n$/ }, () => ({ path: shim }));
      b.onResolve({ filter: /^\.\.\/controller\/staticCatalog$/ }, () => ({ path: catalogStub }));
      b.onResolve({ filter: /^\.\.\/controller\/diagnostics$/ }, () => ({ path: diagStub }));
    },
  }],
});
const mod = await import(bundle);
rmSync(work, { recursive: true, force: true });

const SCENE = { hexes: 1, coast: 2, overlays: 3, rivers: 4, tail: 5, total: 15, hexCount: 10, overlayTotal: 3, riverStage: 0 };
const opts = { scene: SCENE, rozmiarLabel: 'Ma\u0142a', ksztaltLabel: '\u015awiat' };

test('PL: header, pl-PL date and build stamp', () => {
  mod.setTestLanguage('pl');
  const text = mod.buildPerfReportText(opts);
  assert.match(text, /^=== Civ \u2014 raport czas\u00f3w \u0142adowania mapy ===/);
  // The exact pl-PL date of today: pl-PL writes the day without a leading zero on days 1-9.
  assert.ok(text.includes(`Data: ${new Date().toLocaleDateString('pl-PL')}`));
  assert.ok(text.includes(new Date().toLocaleDateString('pl-PL')));
  assert.ok(text.includes('Stempel builda: TEST-STAMP'));
  assert.ok(text.includes('Ma\u0142a'));
});

test('EN: header, en-GB date and English build stamp', () => {
  mod.setTestLanguage('en');
  const text = mod.buildPerfReportText(opts);
  assert.match(text, /^=== Civ \u2014 map loading time report ===/);
  assert.ok(text.includes(new Date().toLocaleDateString('en-GB')));
  assert.ok(!text.includes('raport'), 'EN report must not contain Polish "raport"');
  assert.ok(text.includes('Build stamp: TEST-STAMP'));
  assert.ok(!text.includes('Stempel builda'));
});

test('file name: PL and EN differ only by Fluent text, format kept', () => {
  mod.setTestLanguage('pl');
  const plName = mod.buildPerfReportFilename(opts);
  assert.match(plName, /^civ-perf-mala-swiat-\d{8}-\d{6}\.txt$/);
  mod.setTestLanguage('en');
  const enName = mod.buildPerfReportFilename({});
  assert.match(enName, /^civ-perf-map-world-\d{8}-\d{6}\.txt$/);
});

test('file name fallback keys: PL keeps civ-perf-raport-, EN civ-perf-report-', () => {
  mod.setTestLanguage('pl');
  assert.equal(mod.t('prr-file-prefix'), 'civ-perf-raport-');
  mod.setTestLanguage('en');
  assert.equal(mod.t('prr-file-prefix'), 'civ-perf-report-');
});
