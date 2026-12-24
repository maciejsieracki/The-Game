#!/usr/bin/env node
/**
 * i18n-dto-marker.mjs — measures DTO text fields with a MARKER (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, round 2, criterion L2).
 *
 * For each field (`Owner.field`) that is read by a module reachable from src/main.ts (class e from
 * `tools/i18n-dto-text-fields.mjs`), the scene `i18n-dto-marker-entry.ts` runs in a fresh process with one changed
 * value: `⟦Owner.field⟧value`. Result per field:
 *   visible   — the marker reaches visible text (text node, title, aria-label, placeholder) in the wizard steps;
 *   hidden    — the marker is not in any step (the scene does not draw it, or it never reaches text);
 *   error     — the scene threw, or the wizard showed an error after the substitution (effect on keys/identifiers);
 *   no-scene  — no scene draws the field; it is read only through the Rust catalog reader (out of this scene).
 * A run without a marker dumps the EN texts (real values), used to check which Polish strings reach EN untranslated.
 *
 * Usage (from `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/i18n-dto-marker.mjs [--keys <file with Owner.field lines>] [--tsv <out>] [--lang en]
 *   `--baseline-only` (without `--keys`) runs only the unmarked runs for the wizard and hex scenes.
 *   `--dump-baseline <file>` writes the texts of the unmarked runs (real values).
 * EXIT 0 = measurement done (results in the TSV); 2 = harness error. Dependencies: jsdom, esbuild (as in build.mjs).
 */
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const argOf = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const V2 = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const ENTRY = join(V2, 'tools/dom-harness/i18n-dto-marker-entry.ts');
const LANG = argOf('--lang', 'en');

if (args[0] === '--child') {
  // Child process: one scene run. argv: --child <entry.js> <marker|-> <lang> [scene]
  const [, entryJs, markRaw, lang, sceneName = 'runWizard'] = args;
  const { JSDOM, VirtualConsole } = await import('jsdom');
  const vc = new VirtualConsole();
  const jsdomErrors = [];
  vc.on('jsdomError', (e) => jsdomErrors.push(String(e?.message ?? e).split('\n')[0]));
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc });
  const W = dom.window;
  for (const k of ['window', 'document', 'Node', 'NodeFilter', 'Element', 'HTMLElement', 'HTMLDivElement', 'HTMLButtonElement',
    'HTMLSpanElement', 'HTMLParagraphElement', 'HTMLSelectElement', 'HTMLOptionElement', 'HTMLDetailsElement', 'HTMLInputElement',
    'HTMLCanvasElement', 'HTMLImageElement', 'SVGElement', 'Text', 'Comment', 'DocumentFragment', 'Event', 'CustomEvent',
    'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame',
    'localStorage', 'sessionStorage', 'location', 'DOMParser', 'MutationObserver']) {
    const v = k === 'window' ? W : W[k];
    if (v === undefined) continue;
    Object.defineProperty(globalThis, k, { value: typeof v === 'function' && k !== 'window' && /^[a-z]/.test(k) ? v.bind(W) : v, configurable: true, writable: true });
  }
  globalThis.__D5_MARK__ = markRaw === '-' ? '' : markRaw;
  globalThis.__D5_LANG__ = lang;
  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...a) => {
    const line = a.map(String).join(' ');
    if (line.includes('[i18n]')) warnings.push(line);
    else realWarn(...a);
  };
  const result = { mark: markRaw, snapshots: [], errors: [], warnings, jsdomErrors };
  try {
    const mod = await import(pathToFileURL(entryJs).href);
    const r = mod[sceneName]();
    result.snapshots = r.snapshots;
    result.errors = r.errors;
  } catch (err) {
    result.errors.push(`exception: ${String(err?.message ?? err).split('\n')[0]}`);
  }
  process.stdout.write(`@@RESULT@@${JSON.stringify(result)}\n`);
  process.exit(0);
}

// ─── parent: build the bundle and loop over the fields ───────────────────────
const { bundle } = await import('./build.mjs');
const outdir = mkdtempSync(join(tmpdir(), 'd5-dto-marker-'));
try {
  // commonBase() of one entry is the file itself (empty output name), so a second entry from the same directory fixes the base.
  await bundle([ENTRY, join(V2, 'tools/dom-harness/i18n-panels-catalog.ts')], outdir, { language: LANG });
} catch (err) {
  process.stderr.write(`bundle failed: ${err.message}\n`);
  process.exit(2);
}
const entryJs = join(outdir, 'i18n-dto-marker-entry.js');

const keysFile = argOf('--keys');
const keys = keysFile
  ? readFileSync(keysFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)
  : [];

/** Scene for a field: which UI place draws it. `null` = read only by the catalog reader (not covered by a scene). */
const sceneOf = (key) => {
  const owner = key.split('.')[0];
  if (/^(HexYieldLineDto|HexResourceProductionDto)$/.test(owner)) return 'runHex';
  if (/^(UnitDefDto|BuildingDefDto)$/.test(owner) || key.startsWith('StaticCatalogDto.unitCategory')) return 'runUnits';
  if (/^(CivAvailabilityQueryDto|CivTypesMenuQueriesDto|GetNewGameCatalogRequest|NewGameCatalogQueriesDto|StartPreviewInputDto|WorldDensityLabelsInput|WorldQueriesDto)$/.test(owner)) return null;
  return 'runWizard';
};

const runOnce = (mark, scene = 'runWizard') => {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--child', entryJs, mark, LANG, scene], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, cwd: V2,
  });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@RESULT@@'));
  if (!line) return { mark, snapshots: [], errors: [`child failed: ${(r.stderr || '').split('\n').slice(0, 3).join(' | ')}`], warnings: [], jsdomErrors: [] };
  return JSON.parse(line.slice('@@RESULT@@'.length));
};

// Run without a marker for every scene used by the field list (real values; text dump is optional).
const scenesUsed = args.includes('--baseline-only') && keys.length === 0
  ? ['runWizard', 'runHex']
  : [...new Set(keys.map(sceneOf).filter(Boolean))];
const baselines = {};
for (const scene of scenesUsed) baselines[scene] = runOnce('-', scene);
const dumpBase = argOf('--dump-baseline');
if (dumpBase) writeFileSync(dumpBase, JSON.stringify(Object.fromEntries(scenesUsed.map((sc) => [sc, baselines[sc].snapshots])), null, 2));
const out = {
  baseline: Object.fromEntries(scenesUsed.map((sc) => [sc, { errors: baselines[sc].errors, warnings: baselines[sc].warnings.length, warningTexts: baselines[sc].warnings.slice(0, 5) }])),
  rows: [],
};
const tsvLines = ['pole\tstatus\tkroki_z_tekstem\tfragment_widoczny\tbłędy'];
for (const key of keys) {
  const scene = sceneOf(key);
  if (scene === null) {
    out.rows.push({ key, status: 'no-scene', steps: '-', sample: '', errors: ['pole czytane przez czytnik katalogu Rust (createNewGameCatalogReader); scena kreatora nie uruchamia tej ścieżki'] });
    tsvLines.push([key, 'no-scene', '-', '-', 'pole czytane przez czytnik katalogu Rust (createNewGameCatalogReader); scena kreatora nie uruchamia tej ścieżki'].join('\t'));
    continue;
  }
  const r = runOnce(key, scene);
  const marker = `⟦${key}⟧`;
  const hits = r.snapshots.flatMap((s) => s.texts.filter((t) => t.includes(marker)).map((t) => ({ step: s.step, t })));
  const errs = r.errors.concat(r.warnings.length ? [`i18n-warn:${r.warnings.length}`] : []);
  let status = hits.length ? 'visible' : 'hidden';
  if (errs.some((e) => !e.startsWith('i18n-warn'))) status = hits.length ? 'visible+error' : 'error';
  const steps = [...new Set(hits.map((h) => h.step))].join(',');
  const sample = hits[0] ? hits[0].t.slice(0, 160) : '';
  out.rows.push({ key, status, steps, sample, errors: errs });
  tsvLines.push([key, status, steps || '-', sample.replace(/\t/g, ' ') || '-', errs.join(' | ') || '-'].join('\t'));
}
const tsvOut = argOf('--tsv');
if (tsvOut) writeFileSync(tsvOut, `${tsvLines.join('\n')}\n`);
process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
rmSync(outdir, { recursive: true, force: true });
