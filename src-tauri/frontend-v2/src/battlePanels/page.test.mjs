// R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224: the real page of the panels over the 3D battle in jsdom, next to the panels
// of the web pin. The states are those of real storms (testdata/battle-panels.json, checked by `gpu3d/siege_tests.rs`).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'battle-panels-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const { scenes } = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/battle-panels.json'), 'utf8'));

mkdirSync(join(out, 'pin'));
for (const file of ['siegeHud1E.ts', 'battleHudTheme.ts']) {
  const text = execFileSync('git', ['show', `07d2fbd72:gra/src/battle/${file}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  writeFileSync(join(out, 'pin', file), text);
}

const html = readFileSync(join(root, 'battle-panels.html'), 'utf8').replace(/<script.*<\/script>/, '');
const W = new JSDOM(html, { url: 'http://localhost/' }).window;
Object.defineProperty(W.navigator, 'languages', { value: ['pl-PL'], configurable: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'CustomEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLElement.prototype.getBoundingClientRect = function box() {
  const width = parseFloat(this.style.width);
  const x = this.style.left ? parseFloat(this.style.left) : W.innerWidth - parseFloat(this.style.right) - width;
  return { x, y: parseFloat(this.style.top), width, height: 170.5 };
};

/** `panel_window.rs` as the page sees it. */
const rust = { calls: [], events: new Map() };
W.__TAURI__ = {
  core: { invoke: async (command, args) => { rust.calls.push([command, args]); return null; } },
  event: { listen: async (name, handler) => { rust.events.set(name, handler); return () => {}; } },
};
await bundle([join(root, 'src/battlePanels/page.ts'), join(root, 'src/i18n/index.ts')], join(out, 'port'), { language: null });
await bundle([join(out, 'pin/siegeHud1E.ts'), join(out, 'pin/battleHudTheme.ts')], join(out, 'web'));
await import(pathToFileURL(join(out, 'port/battlePanels/page.js')));
await new Promise((r) => setTimeout(r));
const web = await import(pathToFileURL(join(out, 'web/siegeHud1E.js')));

let seq = 0;
const send = (siege, language = 'pl') => {
  seq += 1;
  rust.calls.length = 0;
  rust.events.get('battle-panels://state')({ payload: structuredClone({ seq, language, panels: { siege } }) });
};
const port = () => W.document.querySelector('body > div > div');
const BREACH = { gateBreached: 'Wyłom w bramie głównej', segmentDamaged: 'Uszkodzenie segmentu muru', whole: 'Mur miejski' };
const overlay = W.document.implementation.createHTMLDocument().body;
/** The web panels as `_updateSiegeHud` and `_syncSiegeHudLayout` leave them. */
function webPanels({ wallState, ...state }) {
  const box = web.mountSiegeHud1E(overlay, {});
  web.setSiegeHudVisible(true);
  web.updateSiegeHud1E({ ...state, breachLabel: BREACH[wallState] });
  web.layoutSiegeHud1E({ rosterLeftPx: 16, railRightPx: 88, topPanelPx: 114, bottomReservePx: 0 });
  return box;
}

const state = { ...scenes[1].web.at(-1), gateOpen: false, wallState: 'segmentDamaged' };

test('the page says it listens and then waits for a state', () => {
  assert.deepEqual(rust.calls, [['battle_panels', { input: { kind: 'ready' } }]]);
  W.dispatchEvent(new W.Event('resize'));
  assert.equal(rust.calls.length, 1, 'a layout without a state');
});

test('panels of real storms are the panels of the web', () => {
  const seen = new Set();
  for (const scene of scenes) {
    for (const siege of scene.web) {
      send(siege);
      assert.equal(port().outerHTML, webPanels(siege).outerHTML);
      seen.add(port().textContent);
    }
  }
  assert.ok(seen.size > 3, `${seen.size} different panels`);
});

test('siege and storm change at the thresholds of the web', () => {
  const title = () => port().querySelector('[data-siege-panel="left"] > div').textContent;
  for (const [change, want] of [
    [{ wallIntegrityPct: 46 }, 'Integralność murów'], [{ wallIntegrityPct: 45 }, 'Punkty szturmu'],
    [{ wallIntegrityPct: 100, gateOpen: true, wallState: 'gateBreached' }, 'Punkty szturmu'],
    [{ wallIntegrityPct: 100 }, 'Integralność murów'],
  ]) {
    for (const garrison of [0, 1, 2, 5, 12, 22]) {
      const siege = { ...state, ...change, garrison };
      send(siege);
      assert.equal(title(), want);
      assert.equal(port().outerHTML, webPanels(siege).outerHTML);
    }
  }
});

test('the page tells where the panels are and that the mouse goes through them', () => {
  send(state);
  const rects = [
    { x: 16, y: 114, width: 236, height: 170.5, input: false },
    { x: 1024 - 88 - 236, y: 114, width: 236, height: 170.5, input: false },
  ];
  const layout = ['battle_panels', { input: { kind: 'layout', seq, rects } }];
  assert.deepEqual(rust.calls, [layout]);
  W.innerWidth = 1400;
  W.dispatchEvent(new W.Event('resize'));
  rects[1].x = 1400 - 88 - 236;
  assert.deepEqual(rust.calls[1], layout);
  // A panel with buttons (the next topics) would keep the mouse.
  port().querySelector('[data-siege-panel="right"]').style.pointerEvents = 'auto';
  W.dispatchEvent(new W.Event('resize'));
  assert.deepEqual(rust.calls[2][1].input.rects.map((r) => r.input), [false, true]);
  assert.deepEqual([...new Set(rust.calls.map(([command]) => command))], ['battle_panels']);
});

test('a button inside a panel that does not take the mouse takes it, and the other parts do not', () => {
  send(state);
  const panel = port().querySelector('[data-siege-panel="right"]');
  const button = W.document.createElement('button');
  Object.assign(button.style, { position: 'absolute', left: '20px', top: '30px', width: '40px', pointerEvents: 'auto' });
  panel.appendChild(button);
  const plain = W.document.createElement('span');
  Object.assign(plain.style, { position: 'absolute', left: '70px', top: '30px', width: '40px' });
  panel.appendChild(plain);
  W.dispatchEvent(new W.Event('resize'));
  const rects = rust.calls.at(-1)[1].input.rects;
  assert.deepEqual(rects.map((r) => [r.x, r.input]), [[16, false], [W.innerWidth - 88 - 236, false], [20, true]]);
  assert.deepEqual(rects[2], { x: 20, y: 30, width: 40, height: 170.5, input: true });
});

test('the language of the player, at once', () => {
  const left = () => port().querySelector('[data-siege-panel="left"]').textContent;
  send({ ...state, catapults: 0 }, 'en');
  assert.equal(W.document.documentElement.lang, 'en', 'page language follows the choice');
  assert.match(left(), /Wall integrity.*Wall segment damaged.*catapults are needed/s);
  assert.doesNotMatch(port().textContent, /[ąćęłńóśźż]|\[bpan/i);
  send({ ...state, gateOpen: true }, 'en');
  assert.match(port().textContent, /Storm points.*Gate breach open.*Defenders on the walls2 units/s);
  assert.doesNotMatch(port().textContent, /[ąćęłńóśźż]|\[bpan/i);
  send({ ...state, catapults: 0 }, 'pl');
  assert.equal(W.document.documentElement.lang, 'pl', 'page language follows the choice');
  assert.match(left(), /Integralność murów.*potrzebne katapulty/s);
  send(state, 'en');
  assert.equal(W.document.documentElement.lang, 'en');
  send(state, null);
  assert.equal(W.document.documentElement.lang, 'pl', 'no choice: language of the system');
  assert.match(left(), /Integralność murów/, 'no choice: language of the system');
});

test('a value the engine does not have is not made up', () => {
  send({ ...state, cityName: null, catapults: null, rams: null, infantry: null });
  const text = port().textContent;
  assert.match(text, /Katapulty · brak danych.*Tarany · brak danych.*Piechota · brak danych/s);
  assert.doesNotMatch(text, /potrzebne katapulty|null|×/);
});
