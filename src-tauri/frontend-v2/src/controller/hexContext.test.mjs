// hexContext.test.mjs — the hex context panel of the 3D map in `main` (R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231).
// Web (pin 07d2fbd72): a double click on a hex opens the card of the clicked hex (main.ts:32721-32732, :13688),
// without a delay; hideHexContextPanel (:13700) closes it; it is built again from the current state.
// Runs the REAL modules (src/i18n + src/controller/hexContext.ts) bundled by esbuild, in jsdom, with a fake transport.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'hex-context-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'controller/hexContext'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, H] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));

const delta = (over = {}) => ({
  zywnosc: 0, praca: 0, handel: 0, drewno: 0, kamien: 0, glina: 0, ruda: 0, ruda_zelaza: 0, ...over,
});

/** `HexContextView` as `get_hex_context` answers. */
const answer = (q, r, over = {}) => ({
  q,
  r,
  view: {
    terrainBase: 'rownina',
    resourceLabels: ['Drewno', 'Rzeka'],
    built: [],
    implicit: [],
    yieldParts: [
      { kind: 'terrain', delta: delta({ zywnosc: 2, praca: 2 }) },
      { kind: 'river', delta: delta({ zywnosc: 3 }) },
      { kind: 'improvement', key: 'farma', delta: delta({ zywnosc: 1 }) },
    ],
    yieldFull: delta({ zywnosc: 6, praca: 2 }),
    possible: [{ key: 'farma', name: 'Farma', bonus: {}, magazyn: null, unlockLabels: [] }],
  },
  cityName: null,
  cityDisplayLabel: null,
  cityOwnerLabel: null,
  cityPopulation: null,
  hexWorkedForMagazyn: false,
  ...over,
});

const flush = () => new Promise((done) => setTimeout(done, 0));

/** A panel with a fake transport; `calls` are the invokes which wait for an answer. */
async function setup() {
  document.body.innerHTML = '';
  I.setLanguage('pl');
  const world = { generation: 7, canShow: true, calls: [], emit: null };
  const panel = H.createHexContextPanel({
    transport: {
      invoke: (command, args) => new Promise((ok, fail) => world.calls.push({ command, args, ok, fail })),
      listen: async (event, handler) => {
        assert.equal(event, 'map3d://hex-context');
        world.emit = handler;
        return () => {};
      },
    },
    sessionGeneration: () => world.generation,
    canShow: () => world.canShow,
  });
  await flush();
  world.show = (q, r, sessionGeneration = world.generation) => world.emit({ kind: 'show', sessionGeneration, q, r });
  world.hide = (sessionGeneration = world.generation) => world.emit({ kind: 'hide', sessionGeneration });
  return { world, panel };
}

const card = () => document.querySelector('[data-hex-context]');

test('a double click on a hex reads it from Rust and opens the card at once', async () => {
  const { world, panel } = await setup();
  world.show(4, 2);
  assert.equal(world.calls.length, 1);
  assert.equal(world.calls[0].command, 'get_hex_context');
  assert.deepEqual(world.calls[0].args, { sessionGeneration: 7, q: 4, r: 2 });
  assert.equal(card(), null, 'nothing before the answer');
  world.calls[0].ok(answer(4, 2));
  await flush();
  const text = card().textContent;
  assert.equal(card().querySelector('.sp-ctx-head').textContent, 'Pole mapy — kliknięty heks'); // i18n-allow: expected Polish UI text
  for (const part of ['Równina', 'heks (4, 2)', 'Drewno', 'Rzeka', '+3 rzeka', '+1 Farma (postawione)']) { // i18n-allow: expected Polish UI text
    assert.ok(text.includes(part), `${part}: ${text}`);
  }
  assert.equal(panel.active, true);
});

test('hide closes the card; an answer which comes late opens nothing', async () => {
  const { world, panel } = await setup();
  world.show(1, 1);
  world.calls[0].ok(answer(1, 1));
  await flush();
  assert.ok(card());
  world.hide();
  assert.equal(card(), null);
  assert.equal(panel.active, false);

  world.show(2, 2);
  world.hide();
  world.calls[1].ok(answer(2, 2));
  await flush();
  assert.equal(card(), null);
});

test('only the newest request is shown', async () => {
  const { world } = await setup();
  world.show(1, 1);
  world.show(3, 3);
  world.calls[1].ok(answer(3, 3));
  await flush();
  world.calls[0].ok(answer(1, 1));
  await flush();
  assert.ok(card().textContent.includes('heks (3, 3)'));
  assert.equal(document.querySelectorAll('[data-hex-context]').length, 1);
});

test('another session and a covered map open nothing', async () => {
  const { world } = await setup();
  world.show(1, 1, 6);
  world.canShow = false;
  world.show(1, 1);
  assert.equal(world.calls.length, 0);
  world.canShow = true;
  world.show(1, 1);
  world.calls[0].ok(answer(1, 1));
  await flush();
  world.hide(6);
  assert.ok(card(), 'a hide of another session changes nothing');
});

test('a new state reads the hex again; a new session closes the card', async () => {
  const { world, panel } = await setup();
  panel.refresh();
  assert.equal(world.calls.length, 0, 'nothing open, nothing read');
  world.show(1, 1);
  world.calls[0].ok(answer(1, 1));
  await flush();
  panel.refresh();
  assert.deepEqual(world.calls[1].args, { sessionGeneration: 7, q: 1, r: 1 });
  world.calls[1].ok(answer(1, 1, { view: { ...answer(1, 1).view, terrainBase: 'wzgorza' } }));
  await flush();
  assert.ok(card().textContent.includes('Wzgórza')); // i18n-allow: expected Polish UI text
  world.generation = 8;
  panel.refresh();
  assert.equal(card(), null);
  assert.equal(world.calls.length, 2);
});

test('the card is drawn again in English', async () => {
  const { world, panel } = await setup();
  world.show(4, 2);
  world.calls[0].ok(answer(4, 2));
  await flush();
  I.setLanguage('en');
  panel.redraw();
  const text = card().textContent;
  assert.equal(card().querySelector('.sp-ctx-head').textContent, 'Clicked map hex');
  for (const part of ['Plains', 'hex (4, 2)', 'Wood', 'River', '+3 river', '+1 Farm (built)']) {
    assert.ok(text.includes(part), `${part}: ${text}`);
  }
  for (const part of ['Równina', 'Drewno', 'Rzeka', 'Farma']) { // i18n-allow: expected Polish UI text
    assert.ok(!text.includes(part), `${part} stays Polish: ${text}`);
  }
});

test('sheep, llama and the city-state suffix are English in English and engine text in Polish', async () => {
  const { world, panel } = await setup();
  world.show(1, 2);
  world.calls[0].ok(answer(1, 2, {
    cityName: 'Kartagina',
    cityDisplayLabel: 'Kartagina · miasto-państwo', // i18n-allow: label sent by the engine
    cityOwnerLabel: 'Kartagina · miasto-państwo', // i18n-allow: label sent by the engine
    cityPopulation: 2,
    view: { ...answer(1, 2).view, resourceLabels: ['Owce', 'Lama', 'Drewno'] },
  }));
  await flush();
  const text = () => document.querySelector('[data-hex-context]').textContent;
  for (const word of ['Owce', 'Lama', 'Kartagina · miasto-państwo']) assert.ok(text().includes(word), `pl: ${word}`); // i18n-allow: label sent by the engine
  I.setLanguage('en');
  panel.redraw();
  for (const word of ['Sheep', 'Llama', 'Wood', 'Kartagina · city-state']) assert.ok(text().includes(word), `en: ${word}`);
  for (const word of ['Owce', 'Lama', 'Drewno', 'miasto-państwo']) assert.ok(!text().includes(word), `en: no ${word}`); // i18n-allow: label sent by the engine
  assert.ok(!text().includes('['), 'no missing key');
});

test('deposit, forest, herd and hidden-deposit labels are English in English and engine text in Polish', async () => {
  // Every label as `resource_labels` of `domain/hex_context_view.rs` sends it; the hints are web `resource-access.ts:115`.
  const { world, panel } = await setup();
  const labels = [
    'Ruda miedzi', // i18n-allow: data name sent by the engine
    'Las (drewno)', // i18n-allow: data name sent by the engine
    'Trzoda (krowa/świnia)', // i18n-allow: data name sent by the engine
    'Konie', // i18n-allow: data name sent by the engine
    'Bydlo', // i18n-allow: data name sent by the engine
    'Ruda cyny — ukryte (widoczne od epoki Brąz)', // i18n-allow: label sent by the engine
    'Ruda żelaza — ukryte (widoczne od epoki Żelazo)', // i18n-allow: label sent by the engine
    'Węgiel — ukryte (widoczne od epoki epoki 8)', // i18n-allow: label sent by the engine
  ];
  world.show(1, 2);
  world.calls[0].ok(answer(1, 2, { view: { ...answer(1, 2).view, resourceLabels: labels } }));
  await flush();
  const icons = () => Array.from(card().querySelectorAll('.cp-res-ic'), (icon) => icon.nextSibling.nodeValue);
  const shown = (names) => names.map((name, i) => (i < names.length - 1 ? `${name} · ` : name));
  assert.deepEqual(icons(), shown(labels), 'pl: the engine text');
  I.setLanguage('en');
  panel.redraw();
  assert.deepEqual(icons(), shown([
    'Copper ore',
    'Forest (wood)',
    'Livestock (cow/pig)',
    'Horses',
    'Cattle',
    'Tin ore — hidden (visible from the Bronze Age)',
    'Iron ore — hidden (visible from the Iron Age)',
    'Coal — hidden (visible from era 8)',
  ]));
  const text = card().textContent;
  assert.ok(!/[ąćęłńóśźż]/i.test(text), `en: no Polish letters: ${text}`); // i18n-allow: Polish letters which must be absent
  for (const word of ['Ruda', 'Las', 'Trzoda', 'Konie', 'Bydlo', 'ukryte', 'widoczne', 'epoki']) { // i18n-allow: Polish words which must be absent
    assert.ok(!new RegExp(`\\b${word}\\b`).test(text), `en: no ${word}: ${text}`);
  }
  assert.ok(!text.includes('['), 'no missing key');
  I.setLanguage('pl');
  panel.redraw();
  assert.deepEqual(icons(), shown(labels), 'pl again: unchanged');
});

test('the panel closes with every map view but 3D', async () => {
  const { world, panel } = await setup();
  const open = async () => {
    world.show(1, 2);
    world.calls.at(-1).ok(answer(1, 2));
    await flush();
    assert.ok(document.querySelector('[data-hex-context]'));
  };
  await open();
  panel.mapViewChanged('3d');
  assert.ok(document.querySelector('[data-hex-context]'), '3D: stays');
  panel.mapViewChanged('2d');
  assert.equal(document.querySelector('[data-hex-context]'), null);
});

test('an error of the command closes the card', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { world, panel } = await setup();
  world.show(1, 1);
  world.calls[0].ok(answer(1, 1));
  await flush();
  world.show(9, 9);
  world.calls[1].fail(new Error('unknown hex'));
  await flush();
  assert.equal(card(), null);
  assert.equal(panel.active, false);
});
