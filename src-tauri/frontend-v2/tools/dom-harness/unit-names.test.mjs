// unit-names.test.mjs — army list, hex info panel and city attack window show the unit type names of the UI language
// (R-CLAUDE-D5-I18N-LISTA-ARMII-20261224, criteria A2, A3, A6). The REAL modules are bundled with esbuild
// (`tools/dom-harness/build.mjs`, the same emulation of Vite as the other harnesses) and run in a child process with jsdom.
// Mutation (must turn this test red): in src/ui/engineTextKeys.ts `unitTypeDisplay` returns the typeId; or the
// `tryT` argument of cameraFocusPanels.ts `armyEntries` is replaced by `() => undefined`; or the aria-label of the
// ⓘ button in src/ui/armyListHud.ts uses `a.unitTypeId` instead of `a.unitTypeName ?? a.unitTypeId`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const V2 = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const ENTRY = join(V2, 'tools/dom-harness/unit-names-entry.ts');
const MARK = '@@RESULT@@';

if (process.argv[2] === '--child') {
  // Child process: jsdom globals for the bundled modules, then the scene; prints one JSON line.
  const entryJs = process.argv[3];
  const { JSDOM, VirtualConsole } = await import('jsdom');
  const vc = new VirtualConsole();
  const jsdomErrors = [];
  vc.on('jsdomError', (e) => jsdomErrors.push(String(e?.message ?? e).split('\n')[0]));
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc });
  const W = dom.window;
  for (const k of ['window', 'document', 'Node', 'NodeFilter', 'Element', 'HTMLElement', 'HTMLDivElement', 'HTMLButtonElement',
    'HTMLSpanElement', 'HTMLParagraphElement', 'HTMLInputElement', 'HTMLImageElement', 'SVGElement', 'Text', 'Comment',
    'DocumentFragment', 'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'getComputedStyle', 'requestAnimationFrame',
    'cancelAnimationFrame', 'localStorage', 'sessionStorage', 'location', 'MutationObserver']) {
    const v = k === 'window' ? W : W[k];
    if (v === undefined) continue;
    Object.defineProperty(globalThis, k, { value: typeof v === 'function' && k !== 'window' && /^[a-z]/.test(k) ? v.bind(W) : v, configurable: true, writable: true });
  }
  try {
    const mod = await import(pathToFileURL(entryJs).href);
    const result = mod.scene();
    process.stdout.write(`${MARK}${JSON.stringify({ result, jsdomErrors })}\n`);
  } catch (err) {
    process.stdout.write(`${MARK}${JSON.stringify({ error: String(err?.stack ?? err).split('\n').slice(0, 6).join(' | ') })}\n`);
  }
  process.exit(0);
}

/** Bundles the scene once and runs it in a child process; the result is shared by the tests. */
let scenePromise = null;
function runScene() {
  scenePromise ??= (async () => {
    const { bundle } = await import('./build.mjs');
    const outdir = mkdtempSync(join(tmpdir(), 'd5-unit-names-'));
    try {
      // The second entry fixes the common base directory of the output (as in i18n-dto-marker.mjs).
      await bundle([ENTRY, join(V2, 'tools/dom-harness/i18n-panels-catalog.ts')], outdir, { language: 'en' });
      const r = spawnSync(process.execPath, [SELF, '--child', join(outdir, 'unit-names-entry.js')], {
        cwd: V2, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 170_000,
      });
      const line = (r.stdout || '').split('\n').find((l) => l.startsWith(MARK));
      assert.ok(line, `child produced no result: ${(r.stderr || '').slice(0, 400)}`);
      const parsed = JSON.parse(line.slice(MARK.length));
      assert.equal(parsed.error, undefined, `scene failed: ${parsed.error}`);
      return parsed;
    } finally {
      rmSync(outdir, { recursive: true, force: true });
    }
  })();
  return scenePromise;
}

test('EN: army list, hex panel and attack window show the English unit names', async () => {
  const { result: { en }, jsdomErrors } = await runScene();
  assert.deepEqual(jsdomErrors, [], 'no jsdom errors');
  assert.ok(en.armyNames.includes('Archer'), `army names: ${en.armyNames.join(' | ')}`);
  assert.ok(en.armyNames.includes('Archer ×2'), 'same-type stack keeps the count');
  assert.ok(en.armyNames.includes('Chinese horseman'));
  assert.ok(en.armyNames.includes('Tajemnicza jednostka'), 'unknown typeId shows the engine text (K4)');
  assert.ok(en.armyMeta.includes('Archer, Warrior'), `meta line of the mixed stack: ${en.armyMeta.join(' | ')}`);
  assert.ok(en.hexUnits[0].includes('Archer ('), en.hexUnits[0]);
  assert.ok(en.hexPower.some((x) => x.includes('Archer')), `field power row: ${en.hexPower.join(' | ')}`);
  assert.ok(en.attackWindow[0].includes('Archer'), en.attackWindow[0]);
  // A2: the aria-label of the ⓘ button names the unit in the UI language (EN: the English name, not the engine typeId).
  assert.ok(en.armyCardLabels.includes('Open unit card Archer'), `ⓘ labels: ${en.armyCardLabels.join(' | ')}`);
  assert.ok(en.armyCardLabels.includes('Open unit card Chinese horseman'), en.armyCardLabels.join(' | '));
  assert.ok(en.armyCardLabels.includes('Open unit card Tajemnicza jednostka'), 'unknown typeId: engine text in the label (K4)');
  // Visible texts only: `armyTypeIds` are engine values (PL by design) and are checked in the A3 test.
  const visible = JSON.stringify([en.armyNames, en.armyMeta, en.armyCardLabels, en.hexUnits, en.hexPower, en.attackWindow]);
  for (const pl of ['Łucznik', 'Wojownik', 'Jeździec chiński']) {
    assert.ok(!visible.includes(pl), `no PL name „${pl}” in the visible EN text`);
  }
});

test('A3: the typeId sent to the engine and used as the key stays the PL value in every language', async () => {
  const { result } = await runScene();
  // One entry per stack: a single unit, a mixed stack (led by an archer type), a single horseman, a same-type stack of two, an unknown id.
  const engineTypes = ['Jeździec chiński', 'Tajemnicza jednostka', 'Łucznik', 'Łucznik', 'Łucznik'].sort();
  for (const lang of ['en', 'pl', 'back']) {
    assert.deepEqual([...result[lang].armyTypeIds].sort(), engineTypes, `${lang}: unitTypeId = engine typeId`);
  }
  assert.deepEqual([...result.en.armyTypeIds].sort(), [...result.pl.armyTypeIds].sort(), 'engine keys do not change with the language');
});

test('PL: the same places show the PL names character for character', async () => {
  const { result: { pl } } = await runScene();
  assert.ok(pl.armyNames.includes('Łucznik ×2'), pl.armyNames.join(' | '));
  assert.ok(pl.armyNames.includes('Jeździec chiński'));
  assert.ok(pl.armyNames.includes('Tajemnicza jednostka'));
  assert.ok(pl.armyMeta.includes('Łucznik, Wojownik'), pl.armyMeta.join(' | '));
  assert.ok(pl.hexUnits[0].includes('Łucznik ('), pl.hexUnits[0]);
  assert.ok(pl.attackWindow[0].includes('Łucznik'), pl.attackWindow[0]);
  // A2/A3: the ⓘ label keeps the PL typeId character for character.
  assert.ok(pl.armyCardLabels.includes('Otwórz kartę jednostki Łucznik'), pl.armyCardLabels.join(' | '));
  assert.ok(pl.armyCardLabels.includes('Otwórz kartę jednostki Jeździec chiński'), pl.armyCardLabels.join(' | '));
});

test('language switch: EN → PL → EN draws the same EN texts again', async () => {
  const { result: { en, back, pl } } = await runScene();
  assert.notDeepEqual(en, pl);
  assert.deepEqual(back, en, 'switching back restores the EN texts (the panels are drawn again, no stale cache)');
});
