// R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224: the panel "Tempo + minimap" of the real page in jsdom, next to the
// panel of the web pin. The states and the answers of the web are in testdata/battle-minimap.json: `siege_tests.rs`
// checks that Rust sends the same states and that the messages of this page move the camera like the web.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const data = join(root, '../src/gpu3d/testdata');
const out = mkdtempSync(join(tmpdir(), 'battle-minimap-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const fixture = JSON.parse(readFileSync(join(data, 'battle-minimap.json'), 'utf8'));
const { webSource } = createRequire(import.meta.url)(join(data, 'gen-battle-minimap.cjs'));

const html = readFileSync(join(root, 'battle-panels.html'), 'utf8').replace(/<script.*<\/script>/, '');
const W = new JSDOM(html, { url: 'http://localhost/' }).window;
Object.defineProperty(W.navigator, 'languages', { value: ['pl-PL'], configurable: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'CustomEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
const captured = [];
Object.assign(W.HTMLElement.prototype, {
  setPointerCapture(id) { captured.push(['set', id]); },
  releasePointerCapture(id) { captured.push(['release', id]); },
});
const canvasProto = W.HTMLCanvasElement.prototype;
Object.defineProperty(canvasProto, 'clientWidth', { get: () => fixture.map.width });
Object.defineProperty(canvasProto, 'clientHeight', { get: () => fixture.map.height });
canvasProto.getBoundingClientRect = () => fixture.map;
/** Everything drawn on a canvas, in order. */
const pictures = new WeakMap();
canvasProto.getContext = function context() {
  if (!pictures.has(this)) pictures.set(this, []);
  const log = pictures.get(this);
  return new Proxy({}, {
    get: (_, name) => (...args) => { log.push([name, ...args]); },
    set: (_, name, value) => { log.push([name, value]); return true; },
  });
};
const drawn = (canvas) => (pictures.get(canvas) ?? []).splice(0);

/** `panel_window.rs` as the page sees it. */
const rust = { calls: [], events: new Map(), refuses: null };
W.__TAURI__ = {
  core: { invoke: async (command, args) => { rust.calls.push([command, args]); if (rust.refuses) throw rust.refuses; return null; } },
  event: { listen: async (name, handler) => { rust.events.set(name, handler); return () => {}; } },
};
await bundle([join(root, 'src/battlePanels/page.ts'), join(root, 'src/i18n/index.ts')], join(out, 'port'), { language: null });
await import(pathToFileURL(join(out, 'port/battlePanels/page.js')));
await new Promise((r) => setTimeout(r));

let seq = 0;
const send = (panels, language = 'pl') => {
  seq += 1;
  rust.calls.length = 0;
  rust.events.get('battle-panels://state')({ payload: structuredClone({ seq, language, panels }) });
};
const [storm] = fixture.storms;
const TEMPO = { paused: false, speedIdx: 0, speedMax: 9, speedMul: 1 };
const field = { cols: 68, rows: 156, terrain: storm.terrain };
const terrain = (moment) => [...storm.terrain].map((t, i) => (moment.web.opened.includes(i) ? '0' : t)).join('');
const whole = (moment = storm.moments[0], battle = 1) => ({
  siege: null, battle, tempo: TEMPO, field: { ...field, terrain: terrain(moment) },
  units: moment.web.units, viewport: moment.web.viewport,
});
const port = () => W.document.querySelector('canvas').parentElement.parentElement;
const [minus, plus] = [1, 2];
const button = (i) => port().querySelectorAll('button')[i];

const Web = new Function('document', 'window', webSource())(W.document, W);
const webOverlay = W.document.implementation.createHTMLDocument().body;
/** The panel of the pin. */
function web(moment, tempo = TEMPO) {
  webOverlay.replaceChildren();
  const s = new Web({ overlay: webOverlay, canvas: {}, tiles: Array.from(terrain(moment), Number) });
  s._computeMinimapViewport = () => moment.web.viewport;
  const unit = ([q, r, mine]) => ({ q, r, side: mine ? 'atk' : 'def' });
  s.atk = moment.web.units.map(unit);
  s._buildMinimapOverlay();
  s._setSpeedIdx(tempo.speedIdx);
  if (tempo.paused) s._togglePause();
  drawn(s._minimapCanvas);
  s._drawMinimap();
  return s;
}
/** The differences of the port, written down: no header of the deployment, the AUTO button is only a sign. */
function likeThePort(wrap) {
  const copy = wrap.cloneNode(true);
  assert.equal(copy.firstChild.style.display, 'none');
  copy.firstChild.remove();
  const auto = copy.querySelectorAll('button')[3];
  auto.disabled = true;
  auto.title = 'AUTO-rozegranie bitwy (ręczne dowodzenie niedostępne)'; // i18n-allow: expected Polish text of the panel
  auto.style.cursor = 'default';
  return copy;
}
/** `style` in the order of names: the port sets the same properties in another order. */
const shape = (node) => (node.nodeType === 3 ? node.data : [
  node.tagName,
  [...node.attributes].map((a) => [a.name, a.name === 'style' ? a.value.split(/;\s*/).filter(Boolean).sort() : a.value]).sort(),
  [...node.childNodes].map(shape),
]);

test('no minimap before the first battle', () => {
  assert.equal(port().style.display, 'none');
});

test('the panel of real storms is the panel of the web', () => {
  const seen = new Set();
  for (const moment of storm.moments) {
    send(whole(moment));
    const canvas = port().querySelector('canvas');
    const mine = drawn(canvas);
    const s = web(moment);
    assert.deepEqual(shape(port()), shape(likeThePort(s._minimapWrap)));
    assert.deepEqual([canvas.width, canvas.height], [s._minimapCanvas.width, s._minimapCanvas.height]);
    const theirs = drawn(s._minimapCanvas);
    assert.ok(mine.length > 68 * 156 * 2 + moment.web.units.length);
    assert.deepEqual(mine, theirs);
    seen.add(JSON.stringify(mine));
  }
  assert.ok(seen.size > 10, `${seen.size} different pictures`);
});

test('the buttons look like in the web at each speed and in a pause', () => {
  for (let speedIdx = 0; speedIdx <= 9; speedIdx += 1) {
    for (const paused of [false, true]) {
      const tempo = { ...TEMPO, speedIdx, speedMul: 2 ** speedIdx, paused };
      send({ tempo });
      assert.deepEqual(shape(port()), shape(likeThePort(web(storm.moments[0], tempo)._minimapWrap)), JSON.stringify(tempo));
      assert.equal(button(minus).style.opacity, speedIdx === 0 ? '0.42' : '1');
      assert.equal(button(plus).style.opacity, speedIdx === 9 ? '0.42' : '1');
    }
  }
});

test('clicks and drags send what the web would do', () => {
  send(whole());
  const box = port().querySelector('canvas').parentElement;
  const names = { pause: 0, slower: minus, faster: plus };
  let messages = 0;
  for (const step of fixture.gestures) {
    for (const event of step.events) {
      rust.calls.length = 0;
      if (event.on === 'button') button(names[event.button]).click();
      else if (event.on.startsWith('pointer')) {
        const { x: clientX, y: clientY, button: pressed, buttons } = event;
        const init = { clientX, clientY, button: pressed, buttons, bubbles: true, cancelable: true };
        const dom = Object.assign(new W.MouseEvent(event.on, init), { pointerId: 1 });
        box.dispatchEvent(dom);
        assert.equal(dom.defaultPrevented, event.on === 'pointerdown', 'the press keeps the focus where it is');
      }
      // Every press on the panels is also the gesture of the battle audio, before what the panel does with it.
      const sent = event.on === 'pointerdown' ? [{ do: 'gesture' }, ...event.sent] : event.sent;
      const want = sent.map((input) => ['battle_panels', { input: { kind: 'input', battle: 1, input } }]);
      assert.deepEqual(rust.calls, want, step.name);
      messages += want.length;
    }
  }
  assert.ok(messages > 40, `${messages}`);
  assert.ok(fixture.gestures.some(({ events }) => events.some((e) => e.on === 'pointermove' && e.buttons === 3)), 'two buttons');
  assert.deepEqual([...new Set(captured.map(String))], ['set,1', 'release,1'], 'the drag goes on outside the panel');
});

test('the button of the manual command does nothing', () => {
  rust.calls.length = 0;
  const auto = button(3);
  auto.click();
  assert.equal(auto.disabled, true);
  assert.deepEqual(rust.calls, []);
});

test('only the changed parts are drawn, and every state is answered', () => {
  send(whole());
  const canvas = port().querySelector('canvas');
  drawn(canvas);
  send({ tempo: { ...TEMPO, paused: true } });
  assert.deepEqual(drawn(canvas), [], 'the minimap drawn for a button');
  assert.equal(rust.calls.length, 1);
  send({ viewport: { colMin: 1, rowMin: 2, colMax: 30, rowMax: 40 } });
  const frame = drawn(canvas).filter(([name]) => name === 'strokeRect')[0];
  assert.deepEqual(frame.slice(1, 3), [(1 * 180) / 68 + 0.5, (2 * 120) / 156 + 0.5]);
  assert.equal(rust.calls[0][1].input.seq, seq);
  send({ siege: null, tempo: null });
  assert.equal(rust.calls[0][1].input.seq, seq);
});

test('the minimap takes the mouse, the side panels do not; without a wall there are none', () => {
  send(whole());
  assert.deepEqual(rust.calls[0][1].input.rects.map((r) => r.input), [true]);
  assert.equal(W.document.querySelector('[data-siege-panel]').parentElement.style.display, 'none');
  const { scenes } = JSON.parse(readFileSync(join(data, 'battle-panels.json'), 'utf8'));
  send({ siege: scenes[0].web[0] });
  assert.deepEqual(rust.calls[0][1].input.rects.map((r) => r.input), [false, false, true]);
});

test('a drag ends with its battle', () => {
  send(whole());
  const box = port().querySelector('canvas').parentElement;
  const event = (on, x, y) => box.dispatchEvent(Object.assign(new W.MouseEvent(on, { clientX: x, clientY: y }), { pointerId: 1 }));
  event('pointerdown', 300, 200);
  send(whole(storm.moments[1], 2));
  rust.calls.length = 0;
  event('pointermove', 320, 200);
  event('pointerup', 320, 200);
  assert.deepEqual(rust.calls, []);
  button(0).click();
  assert.equal(rust.calls[0][1].input.battle, 2);
});

test('another game takes the panel away in the middle of a drag', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  send(whole(storm.moments[0], 5));
  const box = port().querySelector('canvas').parentElement;
  const event = (on, x, y) => box.dispatchEvent(Object.assign(new W.MouseEvent(on, { clientX: x, clientY: y }), { pointerId: 1 }));
  event('pointerdown', 300, 200);
  // Rust hides the window and tells the page nothing; it refuses what still comes from the old battle.
  rust.refuses = 'battle 5 is over';
  rust.calls.length = 0;
  event('pointermove', 320, 200);
  await new Promise((r) => setTimeout(r));
  rust.refuses = null;
  assert.deepEqual(rust.calls.map(([, { input }]) => [input.battle, input.input.do]), [[5, 'drag']]);
  assert.equal(errors.mock.callCount(), 1, 'the refusal is handled');
  // The first storm of the new game, with the button still held.
  send(whole(storm.moments[0], 6));
  rust.calls.length = 0;
  event('pointermove', 340, 200);
  event('pointerup', 340, 200);
  assert.deepEqual(rust.calls, []);
  event('pointerdown', 300, 200);
  event('pointermove', 310, 200);
  const done = rust.calls.map(([, { input }]) => [input.battle, input.input.do]);
  assert.deepEqual(done, [[6, 'gesture'], [6, 'grab'], [6, 'drag']]);
  event('pointerup', 310, 200);
});

test('English texts', () => {
  send({}, 'en');
  const titles = [...port().querySelectorAll('button')].map((b) => b.title);
  assert.deepEqual(titles, ['Pause / Resume (P)', 'Slow down (now \u00D71)', 'Speed up (now \u00D71)',
    'The battle runs by itself (manual command is not available)']);
});
