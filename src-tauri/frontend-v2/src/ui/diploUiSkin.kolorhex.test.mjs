import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'kolorhex-dip-'));
await bundle([join(root, 'src/controller/staticCatalog.ts'), join(root, 'src/ui/diploUiSkin.ts'), join(root, 'src/ui/kolorHex.ts')], out, { urlAsHash: true });
const sc = await import(pathToFileURL(join(out, 'controller/staticCatalog.js')).href);
const anyArr = () => new Proxy([], { get: (t, k) => (k in t ? t[k] : 1) });
const constants = new Proxy({}, { get: () => anyArr() });
const uiParams = new Proxy({ nowa_gra: { ustawienia: [] } }, { get: (t, k) => (k in t ? t[k] : new Proxy({}, { get: () => anyArr() })) });
sc.installStaticCatalog({ constants, uiParams, civs: { cywilizacje: [] }, cityNamesPools: {} });
const { civPennantHtmlById, civLeaderMedallionHtmlById } = await import(pathToFileURL(join(out, 'ui/diploUiSkin.js')).href);
const { safeKolorHex, safeKolorHex6 } = await import(pathToFileURL(join(out, 'ui/kolorHex.js')).href);
test.after(() => rmSync(out, { recursive: true, force: true }));

const FALLBACK_BORDER = 'border-color:var(--tg-gold-primary,#e8d88a)';
const BAD = [
  'red;background:url(x)', '#fff;background:url(x)', '#ffffff;position:fixed', 'red', '#12345',
  '#gggggg', '#fff"><img src=x onerror=1>', 'url(javascript:1)', '#ffffffff',
];

test('helper: poprawny, rozwinięty #rgb, niepoprawny', () => {
  assert.equal(safeKolorHex(' #a1B2c3 '), '#a1B2c3');
  assert.equal(safeKolorHex6('#abc'), '#aabbcc');
  assert.equal(safeKolorHex6('#a1B2c3'), '#a1B2c3');
  assert.equal(safeKolorHex6(undefined), undefined);
  for (const b of BAD) assert.equal(safeKolorHex6(b), undefined, b);
});

test('civPennantHtmlById: poprawny kolor w style', () => {
  const h = civPennantHtmlById('x', '#a1b2c3', 2);
  assert.ok(h.includes('style="border-color:#a1b2c3;box-shadow:0 0 8px #a1b2c355"'), h);
  const s = civPennantHtmlById('x', '#abc', 2);
  assert.ok(s.includes('border-color:#aabbcc;box-shadow:0 0 8px #aabbcc55'), s);
});

test('civPennantHtmlById: wstrzyknięcie i undefined = brak style', () => {
  assert.ok(!civPennantHtmlById('x', undefined, 2).includes('style='));
  for (const b of BAD) {
    const h = civPennantHtmlById('x', b, 2);
    assert.ok(!h.includes('style='), b);
    assert.ok(!h.includes('background:url'), b);
  }
});

test('civLeaderMedallionHtmlById: poprawny kolor', () => {
  const h = civLeaderMedallionHtmlById('x', '#a1b2c3');
  assert.ok(h.includes('border-color:#a1b2c3;box-shadow:inset 0 3px 8px #a1b2c333,0 0 40px #a1b2c333'), h);
});

test('civLeaderMedallionHtmlById: wstrzyknięcie = fallback jak undefined', () => {
  const ref = civLeaderMedallionHtmlById('x', undefined);
  assert.ok(ref.includes(FALLBACK_BORDER));
  for (const b of BAD) assert.equal(civLeaderMedallionHtmlById('x', b), ref, b);
});
