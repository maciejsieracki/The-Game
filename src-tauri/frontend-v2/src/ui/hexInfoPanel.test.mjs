import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { renderHexInfoPanel } from './hexInfoPanel.ts';
import { renderFoundFirstCityPanel, setFoundCityTarget } from './foundFirstCityPanel.ts';
import { createFoundFirstCityAction } from '../controller/foundFirstCity.ts';
import { attachHexSelection } from '../controller/hexSelection.ts';
import { attachHexInfoSlot } from '../controller/hexInfoSlot.ts';
import { localeSources, translator } from '../i18n/testTranslator.mjs';
import { createI18n } from '../i18n/core.ts';

const t = translator('pl');
/** Current-language lookup for the unit type names (`data-unit-*`), as `i18n.tryT` of the app. */
const tryTFor = (lang) => { const i18n = createI18n(localeSources(), lang); return (key) => i18n.tryT(key); };
const tryT = tryTFor('pl');

const GEN = 3;
const fixture = JSON.parse(readFileSync(new URL('../rendering/fixtures/render-session-full.json', import.meta.url), 'utf8'));
const W = fixture.map.width;
const idx = (q, r) => r * W + q;

/** Atrapa DTO: heks (2,1) = wzgórza z rzeką, złożem, terytorium gracza 1, miastem 7 i dwiema jednostkami; (0,0) nieodkryty. */
function rendered() {
  const r = structuredClone(fixture);
  r.sessionGeneration = GEN;
  r.map.hexes[idx(2, 1)] = { coord: { q: 2, r: 1 }, terenBazowy: 'wzgorza', rzekaKrawedzie: [1, 4] };
  r.frame.fog.state = r.frame.fog.state.map(() => 2);
  r.frame.fog.state[idx(0, 0)] = 0;
  r.frame.fog.state[idx(3, 1)] = 1;
  r.frame.hexState[idx(2, 1)] = { ...r.frame.hexState[idx(2, 1)], zloze: 'zloze_rudy', ulepszenie: 'kopalnia', villagePresent: true };
  r.frame.owners = [{ ownerId: 1, displayName: 'Rzym' }];
  r.frame.territory = { byOwner: [{ ownerId: 1, hexes: [{ q: 2, r: 1 }] }] };
  r.frame.cities = [{ id: 7, ownerId: 1, hex: { q: 2, r: 1 }, population: 3 }];
  r.frame.units = [
    { id: 1, ownerId: 1, typeId: 'wojownik', hex: { q: 2, r: 1 }, hp: 8, hpMax: 10 },
    { id: 2, ownerId: 1, typeId: 'lucznik', hex: { q: 1, r: 1 }, hp: 5 },
  ];
  return r;
}
const state = { cities: [{ id: 7, ownerId: 1, name: 'Ateny', position: { x: 2, y: 1 } }] };
const { document } = new JSDOM('<!doctype html><body></body>').window;
const text = (root, role) => root.querySelector(`[data-role="${role}"]`)?.textContent ?? null;

test('panel kafla: teren, rzeka, widoczność, złoże, terytorium, miasto i jednostki z atrapy DTO', () => {
  const panel = renderHexInfoPanel(document, { t, tryT, hex: { q: 2, r: 1 }, rendered: rendered(), state });
  assert.match(panel.querySelector('h3').textContent, /q=2, r=1/);
  assert.equal(text(panel, 'hex-terrain'), 'Wzgórza');
  assert.equal(text(panel, 'hex-river'), 'tak (krawędzie: 1, 4)');
  assert.equal(text(panel, 'hex-visibility'), 'Widoczny');
  assert.equal(text(panel, 'hex-deposit'), 'zloze_rudy');
  assert.equal(text(panel, 'hex-improvement'), 'kopalnia');
  assert.equal(text(panel, 'hex-village'), 'tak');
  assert.equal(text(panel, 'hex-territory'), 'Rzym (id 1)');
  assert.equal(text(panel, 'hex-city'), 'Ateny — Rzym (id 1), ludność 3');
  assert.equal(text(panel, 'hex-units'), 'wojownik (Rzym (id 1)) HP 8/10');
});

test('panel kafla: pusty kafel bez rzeki i miasta; odkryty-poza-zasięgiem; nieodkryty bez szczegółów', () => {
  const r = rendered();
  const empty = renderHexInfoPanel(document, { t, tryT, hex: { q: 3, r: 0 }, rendered: r, state });
  assert.equal(text(empty, 'hex-river'), 'brak');
  assert.equal(text(empty, 'hex-territory'), 'niczyje');
  assert.equal(text(empty, 'hex-city'), null);
  assert.equal(text(empty, 'hex-units'), null);
  assert.equal(text(renderHexInfoPanel(document, { t, tryT, hex: { q: 3, r: 1 }, rendered: r, state }), 'hex-visibility'), 'Odkryty (poza zasięgiem wzroku)');
  const hidden = renderHexInfoPanel(document, { t, tryT, hex: { q: 0, r: 0 }, rendered: r, state });
  assert.equal(text(hidden, 'hex-visibility'), 'Nieodkryty');
  assert.equal(text(hidden, 'hex-terrain'), null);
  assert.match(renderHexInfoPanel(document, { t, tryT, hex: { q: 99, r: 0 }, rendered: r, state }).textContent, /poza mapą/);
});

test('panel kafla: miasto bez nazwy w stanie dostaje „miasto #id”, brak displayName właściciela = id', () => {
  const r = rendered();
  r.frame.owners = [];
  const panel = renderHexInfoPanel(document, { t, tryT, hex: { q: 2, r: 1 }, rendered: r, state: null });
  assert.equal(text(panel, 'hex-city'), 'miasto #7 — gracz o id 1, ludność 3');
});

const startPlan = { playerStartHex: { x: 4, y: 3 }, playerStartCityName: 'Ateny' };
const noCityState = { sessionId: 's', cities: [], startPlan };
function backendOf({ reject = null } = {}) {
  const log = [];
  return {
    log,
    send: async (command) => {
      log.push({ call: 'send', command });
      if (reject) throw new Error(reject);
      return { result: { state: { cities: [{ ownerId: 1 }] } }, sessionGeneration: GEN };
    },
    renderSession: async (g) => { log.push({ call: 'render_session', g }); return rendered(); },
  };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('„Załóż miasto” z zaznaczonym heksem: jedno found_first_city z position = heks (x=q, y=r)', async () => {
  const backend = backendOf();
  let picked = { q: 5, r: 2 };
  const panel = renderFoundFirstCityPanel(document, {
    t, state: noCityState, sessionGeneration: GEN, action: createFoundFirstCityAction(backend),
    isCurrent: () => true, onFounded: () => {}, getSelectedHex: () => picked,
  });
  document.body.replaceChildren(panel);
  assert.match(text(panel, 'found-first-city-target'), /zaznaczony heks \(5, 2\)/);
  picked = { q: 6, r: 3 };
  setFoundCityTarget(panel, picked, { x: 4, y: 3 }, t);
  assert.match(text(panel, 'found-first-city-target'), /zaznaczony heks \(6, 3\)/);
  const button = panel.querySelector('button');
  button.click(); button.click();
  await tick(); await tick();
  const sends = backend.log.filter((e) => e.call === 'send');
  assert.equal(sends.length, 1);
  assert.deepEqual(sends[0].command, { kind: 'found_first_city', position: { x: 6, y: 3 } });
  assert.deepEqual(backend.log.map((e) => e.call), ['send', 'render_session']);
});

test('„Załóż miasto” bez zaznaczenia: komenda bez position (pole startowe z planu)', async () => {
  const backend = backendOf();
  const panel = renderFoundFirstCityPanel(document, {
    t, state: noCityState, sessionGeneration: GEN, action: createFoundFirstCityAction(backend),
    isCurrent: () => true, onFounded: () => {}, getSelectedHex: () => null,
  });
  document.body.replaceChildren(panel);
  assert.match(text(panel, 'found-first-city-target'), /pole startowe \(4, 3\)/);
  panel.querySelector('button').click();
  await tick(); await tick();
  assert.deepEqual(backend.log[0].command, { kind: 'found_first_city' });
});

test('błąd silnika przy zaznaczonym heksie: komunikat użytkownikowi, bez render_session, przycisk odblokowany', async () => {
  const backend = backendOf({ reject: 'pole poza kręgiem startu' });
  const panel = renderFoundFirstCityPanel(document, {
    t, state: noCityState, sessionGeneration: GEN, action: createFoundFirstCityAction(backend),
    isCurrent: () => true, onFounded: () => assert.fail('bez onFounded'), getSelectedHex: () => ({ q: 0, r: 0 }),
  });
  document.body.replaceChildren(panel);
  const button = panel.querySelector('button');
  button.click();
  await tick();
  assert.deepEqual(backend.log, [{ call: 'send', command: { kind: 'found_first_city', position: { x: 0, y: 0 } } }]);
  assert.equal(button.disabled, false);
  assert.match(text(panel, 'found-first-city-status'), /pole poza kręgiem startu/);
});

test('zdarzenie zaznaczenia na SVG zasila panel kafla i cel założenia (integracja attachHexSelection)', () => {
  const dom = new JSDOM('<!doctype html><body><svg viewBox="0 0 100 100"></svg></body>');
  const doc = dom.window.document;
  const svg = doc.querySelector('svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  const r = rendered();
  let picked = null;
  const info = doc.createElement('div');
  const handle = attachHexSelection(svg, {
    width: r.map.width, height: r.map.height,
    onHexSelected: (hex) => { picked = hex; info.replaceChildren(renderHexInfoPanel(doc, { t, tryT, hex, rendered: r, state })); },
  });
  const [cx, cy] = [Math.sqrt(3) * 18 * (2 + 0.5), 1.5 * 18];
  svg.dispatchEvent(new dom.window.MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
  assert.deepEqual(picked, { q: 2, r: 1 });
  assert.equal(text(info, 'hex-terrain'), 'Wzgórza');
  handle.dispose();
});

test('main.ts: the hex panel is the slot; the city target and the right click are wired to it', () => {
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /getSelectedHex: \(\) => hexSlot\?\.picked\(\) \?\? null/);
  assert.match(source, /hexSlot = attachHexInfoSlot\(svg, \{/);
  assert.match(source, /presentHexInfo\(\{/);
  assert.match(source, /setFoundCityTarget\(cityPanel, hex, foundAvailability\.position, t\)/);
  assert.match(source, /isBlocked: \(\) => isPostBattleSummaryOpen\(\)/);
  assert.match(source, /onDismissSelection: \(\) => \{ if \(is3dGame\(\)\) focusPanels\.dismissSelection\(\); \}/);
});

test('hexInfoSlot: right click puts the hint back and a late answer for the dropped hex does not fill the panel', async () => {
  const dom = new JSDOM('<!doctype html><body><svg viewBox="0 0 100 100"></svg></body>');
  const doc = dom.window.document;
  const svg = doc.querySelector('svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  const hint = doc.createElement('p');
  hint.textContent = 'session-click-hex';
  const container = doc.createElement('div');
  container.append(hint);
  // Each fill draws "loading" at once (as `presentHexInfo` does) and writes the answer only if still current.
  const answers = [];
  const fill = (hex, target, isCurrent) => {
    target.replaceChildren(doc.createTextNode('loading'));
    return new Promise((resolve) => {
      answers.push(() => {
        if (isCurrent()) target.replaceChildren(doc.createTextNode(`filled ${hex.q},${hex.r}`));
        resolve();
      });
    });
  };
  const slot = attachHexInfoSlot(svg, { width: W, height: fixture.map.height, container, hint, fill });
  const [cx, cy] = [Math.sqrt(3) * 18 * (2 + 0.5), 1.5 * 18];
  svg.dispatchEvent(new dom.window.MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
  assert.deepEqual(slot.picked(), { q: 2, r: 1 });
  assert.equal(container.textContent, 'loading');
  svg.dispatchEvent(new dom.window.MouseEvent('contextmenu', { clientX: cx, clientY: cy, bubbles: true, cancelable: true, button: 2 }));
  assert.equal(slot.picked(), null);
  assert.equal(container.childNodes.length, 1);
  assert.equal(container.firstChild, hint, 'the hint is back in the panel');
  answers.shift()();
  assert.equal(container.textContent, 'session-click-hex', 'the late answer of the dropped hex does not fill the panel');
  // A new pick is still answered.
  svg.dispatchEvent(new dom.window.MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
  answers.shift()();
  assert.equal(container.textContent, 'filled 2,1');
});

test('hexInfoSlot: pick fills the panel for the hex but does not call onPicked (the found-city target stays); a click does', async () => {
  const dom = new JSDOM('<!doctype html><body><svg viewBox="0 0 100 100"></svg></body>');
  const doc = dom.window.document;
  const svg = doc.querySelector('svg');
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  const hint = doc.createElement('p');
  hint.textContent = 'session-click-hex';
  const container = doc.createElement('div');
  container.append(hint);
  const fill = (hex, target) => {
    target.replaceChildren(doc.createTextNode(`filled ${hex.q},${hex.r}`));
    return Promise.resolve();
  };
  const picks = [];
  const slot = attachHexInfoSlot(svg, {
    width: W, height: fixture.map.height, container, hint, fill, onPicked: (hex) => picks.push(hex),
  });
  slot.pick({ q: 3, r: 1 });
  assert.deepEqual(slot.picked(), { q: 3, r: 1 });
  assert.equal(container.textContent, 'filled 3,1');
  assert.deepEqual(picks, [], 'pick does not call onPicked');
  const [cx, cy] = [Math.sqrt(3) * 18 * (2 + 0.5), 1.5 * 18];
  svg.dispatchEvent(new dom.window.MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
  assert.deepEqual(picks, [{ q: 2, r: 1 }], 'a map click calls onPicked');
});

import { loadHexFieldPower, unitIdsOnHex } from '../controller/hexFieldPower.ts';

const powerEngine = (known, log) => ({
  send: async (command) => {
    log.push(command);
    const units = command.unit_ids.map((id) => {
      if (!known.has(id)) throw new Error(`engine_rejected: unit ${id} does not exist`);
      return { unitId: id, power: known.get(id) };
    });
    return { contractVersion: 1, requestId: 'r', result: { kind: 'state', state: {} }, fieldPower: { units } };
  },
});

test('Moc pola: heks z 2 jednostkami → 1 wywołanie get_field_power z obu id, wynik w DOM panelu', async () => {
  const r = rendered();
  r.frame.units.push({ id: 5, ownerId: 1, typeId: 'lucznik', hex: { q: 2, r: 1 }, hp: 4 });
  const hex = { q: 2, r: 1 };
  const ids = unitIdsOnHex(r.frame, hex);
  assert.deepEqual(ids, [1, 5]);
  const log = [];
  const fieldPower = await loadHexFieldPower(powerEngine(new Map([[1, { attack: 3, defense: 4, total: 7 }], [5, { attack: 6, defense: 1, total: 7.5 }]]), log), ids);
  assert.deepEqual(log, [{ kind: 'get_field_power', unit_ids: [1, 5] }]);
  const panel = renderHexInfoPanel(document, { t, tryT, hex, rendered: r, state, fieldPower });
  const rows = [...panel.querySelectorAll('[data-role="hex-field-power"]')].map((n) => n.textContent);
  assert.deepEqual(rows, ['Atak 3 · Obrona 4 · Razem 7', 'Atak 6 · Obrona 1 · Razem 7.5']);
});

test('Moc pola: pusty heks → brak wywołania; panel bez fieldPower nie zgaduje wartości', async () => {
  const r = rendered();
  const log = [];
  assert.deepEqual(unitIdsOnHex(r.frame, { q: 3, r: 0 }), []);
  assert.equal(await loadHexFieldPower(powerEngine(new Map(), log), []), null);
  assert.equal(log.length, 0);
  assert.equal(text(renderHexInfoPanel(document, { t, tryT, hex: { q: 2, r: 1 }, rendered: r, state }), 'hex-field-power'), null);
});

test('Moc pola: błąd silnika → komunikat w panelu, bez wyjątku i bez zera', async () => {
  const r = rendered();
  const fieldPower = await loadHexFieldPower(powerEngine(new Map(), []), [1]);
  assert.equal(fieldPower.status, 'error');
  const panel = renderHexInfoPanel(document, { t, tryT, hex: { q: 2, r: 1 }, rendered: r, state, fieldPower });
  assert.match(text(panel, 'hex-field-power-error'), /nie udało się pobrać: .*unit 1 does not exist/);
  assert.equal(text(panel, 'hex-field-power'), null);
});

test('main.ts: hex selection goes through presentHexInfo with the current pick and the engine', () => {
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /presentHexInfo\(\{\s*doc: document, container: hexInfo, hex, rendered, state, t, tryT, icon: tileIcon,/);
  assert.match(source, /send: \(command\) => controller\.send\(command\),\s*isCurrent,/);
  assert.match(source, /fill: fillHexInfo,/);
});
