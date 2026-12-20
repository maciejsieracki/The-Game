import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { bundle } from '../../tools/dom-harness/build.mjs';

// Pakujemy newGameFlow.ts (emulacja ?url / import.meta.glob jak w harnessie DOM) i importujemy czystą funkcję.
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'kolorhex-'));
await bundle([join(root, 'src/controller/staticCatalog.ts'), join(root, 'src/ui/newGameFlow.ts')], out, { urlAsHash: true });
// Moduł czyta stałe katalogu Rust przy imporcie — instalujemy atrapę (test dotyczy tylko czystej funkcji).
const sc = await import(pathToFileURL(join(out, 'controller/staticCatalog.js')).href);
const anyArr = () => new Proxy([], { get: (t, k) => (k in t ? t[k] : 1) });
const constants = new Proxy({}, { get: () => anyArr() });
const uiParams = new Proxy({ nowa_gra: { ustawienia: [] } }, { get: (t, k) => (k in t ? t[k] : new Proxy({}, { get: () => anyArr() })) });
sc.installStaticCatalog({ constants, uiParams, civs: { cywilizacje: [] }, cityNamesPools: {} });
const { civMedallionBorderDecl } = await import(pathToFileURL(join(out, 'ui/newGameFlow.js')).href);
test.after(() => rmSync(out, { recursive: true, force: true }));

test('poprawny kolor trafia do style', () => {
  assert.equal(civMedallionBorderDecl('#a1B2c3'), 'border-color:#a1B2c3;');
  assert.equal(civMedallionBorderDecl('#abc'), 'border-color:#abc;');
  assert.equal(civMedallionBorderDecl(' #112233 '), 'border-color:#112233;');
});

test('brak lub pusty kolor = brak deklaracji', () => {
  assert.equal(civMedallionBorderDecl(undefined), '');
  assert.equal(civMedallionBorderDecl(''), '');
});

test('wstrzyknięcie CSS nie trafia do style', () => {
  for (const bad of [
    'red;background:url(x)',
    '#fff;background:url(x)',
    '#ffffff;position:fixed',
    'red',
    '#12345',
    '#gggggg',
    '#fff"><img src=x onerror=1>',
    'url(javascript:1)',
    '#ffffffff',
  ]) {
    assert.equal(civMedallionBorderDecl(bad), '', bad);
  }
});
