// R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230: the messages of a refused click on the 3D map, drawn by the real page
// of the window over it, next to `#civ-hint-toast` and `showHintMessage` of the web pin, cut out of main.ts. The cases
// (testdata/map-hint.json) are those the web says; `gpu3d/map_click.rs` checks that real clicks send them.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test, { mock } from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'map-hint-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const { cases, city, limit } = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/map-hint.json'), 'utf8'));

/** The text of `source` from `from` to the first `to` after it. */
function cut(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `not in the pin: ${from}`);
  return source.slice(start, end);
}

// The web code of the message, with the flags of the windows it looks at all off.
const main = execFileSync('git', ['show', '07d2fbd72:gra/src/main.ts'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
const toast = cut(main, "const hintToast = document.createElement('div');", 'document.documentElement.appendChild(hintToast);');
const show = cut(main, 'let hintOverrideTimer', '/** Awans epoki gracza'); // i18n-allow: comment of the pin marks the end
mkdirSync(join(out, 'pin'));
writeFileSync(join(out, 'pin/hint.ts'), `
export function mount(document: Document) {
  const endTurnInProgress = false;
  const deferredEotHints: unknown[] = [];
  const shouldDeferEotEvents = (x: boolean) => x;
  const isPreBattleOpen = () => false;
  const isMainMenuOpen = () => false;
  const isEmpireDetailPanelOpen = () => false;
  ${toast}
  document.documentElement.appendChild(hintToast);
  ${show}
  return { element: hintToast, show: showHintMessage };
}
`);

const html = readFileSync(join(root, 'battle-panels.html'), 'utf8').replace(/<script.*<\/script>/, '');
const W = new JSDOM(html, { url: 'http://localhost/' }).window;
Object.defineProperty(W.navigator, 'languages', { value: ['pl-PL'], configurable: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'CustomEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLElement.prototype.getBoundingClientRect = function box() {
  return { x: 10, y: 20, width: 300, height: 34 };
};

/** `panel_window.rs` as the page sees it. */
const rust = { calls: [], events: new Map() };
W.__TAURI__ = {
  core: { invoke: async (command, args) => { rust.calls.push([command, args]); return null; } },
  event: { listen: async (name, handler) => { rust.events.set(name, handler); return () => {}; } },
};
await bundle([join(root, 'src/battlePanels/page.ts'), join(root, 'src/i18n/index.ts')], join(out, 'port'), { language: null });
// Two entries: `bundle` puts them relative to their common directory.
writeFileSync(join(out, 'pin/empty.ts'), 'export {};\n');
await bundle([join(out, 'pin/hint.ts'), join(out, 'pin/empty.ts')], join(out, 'web'));
await import(pathToFileURL(join(out, 'port/battlePanels/page.js')));
await new Promise((r) => setTimeout(r));
const webDocument = new JSDOM('<!doctype html><body></body>').window.document;
const web = (await import(pathToFileURL(join(out, 'web/hint.js')))).mount(webDocument);

let seq = 0;
let number = 0;
/** A state as `hint.rs` builds it: without a battle its keys are null. */
function send(panels, language = 'pl') {
  seq += 1;
  rust.calls.length = 0;
  rust.events.get('battle-panels://state')({ payload: structuredClone({ seq, language, panels }) });
}
const NO_BATTLE = { siege: null, battle: null, tempo: null };
const hintOf = ({ key, args, ms }) => ({ id: (number += 1), key, args, ms });
const say = (entry, language) => {
  const hint = hintOf(entry);
  send({ ...NO_BATTLE, hint }, language);
  return hint;
};

const port = () => W.document.getElementById('civ-hint-toast');
const visible = (element) => element.style.display !== 'none';
/** The last layout the page sent. */
const rects = () => rust.calls.filter(([, a]) => a.input.kind === 'layout').at(-1)?.[1].input.rects;
const hintRect = { x: 10, y: 20, width: 300, height: 34, input: false };

test('the message is on <html>, with the styles of the web, and takes no mouse', () => {
  assert.equal(port().parentElement, W.document.documentElement);
  assert.equal(visible(port()), false, 'nothing to say yet');
  say(cases[0]);
  web.show(cases[0].web, cases[0].ms);
  assert.equal(port().getAttribute('style'), web.element.getAttribute('style'));
  assert.equal(port().style.pointerEvents, 'none');
  assert.deepEqual(rects(), [hintRect], 'the window gets one place without the mouse');
  assert.equal(port().tabIndex, -1, 'it takes no focus');
  assert.equal(port().querySelector('button, input, a, select, [tabindex]'), null);
});

test('each case of the web has the text of the web and its time', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  assert.ok(cases.length >= 20);
  for (const entry of cases) {
    say(entry);
    web.show(entry.web, entry.ms);
    assert.equal(port().textContent, entry.web, entry.name);
    assert.equal(port().innerHTML, web.element.innerHTML, entry.name);
    t.mock.timers.tick(entry.ms - 1);
    assert.deepEqual([visible(port()), visible(web.element)], [true, true], `${entry.name}: ${entry.ms} - 1 ms`);
    rust.calls.length = 0;
    t.mock.timers.tick(1);
    assert.deepEqual([visible(port()), visible(web.element)], [false, false], `${entry.name}: ${entry.ms} ms`);
    assert.deepEqual(rects(), [], `${entry.name}: the window goes away with it`);
  }
});

test('a second message takes the place and the time of the first one', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const [first, second] = [cases.find((c) => c.ms === 3500), cases[0]];
  const at = (ms) => [port().textContent, visible(port()), web.element.textContent, visible(web.element), ms];
  say(first);
  web.show(first.web, first.ms);
  t.mock.timers.tick(3000);
  say(second);
  web.show(second.web, second.ms);
  // The timer of the first one (500 ms later) is gone.
  t.mock.timers.tick(2400);
  assert.deepEqual(at(5400), [second.web, true, second.web, true, 5400]);
  t.mock.timers.tick(100);
  assert.deepEqual(at(5500).slice(1, 4), [false, second.web, false]);
});

test('a whole state sent again keeps the time; the same text with a new number starts it again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const hint = say(cases[0]);
  t.mock.timers.tick(2000);
  send({ ...NO_BATTLE, hint });
  t.mock.timers.tick(500);
  assert.equal(visible(port()), false, 'the time went on');
  send({ ...NO_BATTLE, hint });
  assert.equal(visible(port()), false, 'and it does not come back');
  say(cases[0]);
  t.mock.timers.tick(2499);
  assert.equal(visible(port()), true);
});

test('a battle takes the message away', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  say(cases[0]);
  send({ siege: null, battle: 1, tempo: null, hint: null });
  assert.equal(visible(port()), false);
  assert.deepEqual(rects(), []);
});

/** The texts a player sees in the window. */
function shownTexts() {
  const walker = W.document.createTreeWalker(W.document.documentElement, W.NodeFilter.SHOW_TEXT);
  const texts = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const chain = [];
    for (let el = node.parentElement; el; el = el.parentElement) chain.push(el);
    if (chain.some((el) => ['HEAD', 'STYLE', 'SCRIPT'].includes(el.tagName))) continue;
    if (chain.some((el) => getComputedStyle(el).display === 'none')) continue;
    // `visibility` is inherited, the nearest element which sets it wins.
    if (chain.find((el) => el.style.visibility)?.style.visibility === 'hidden') continue;
    const text = node.textContent.trim();
    if (text) texts.push(text);
  }
  return texts;
}

test('a battle in pause ends without a state, then a message: only the message is seen', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const paused = { paused: true, speedIdx: 0, speedMax: 9, speedMul: 1 };
  const battle = { turn: 1, labels: { now: 0, list: [] }, camera: null, card: null, cursor: null };
  send({ siege: null, battle: 7, tempo: paused, ...battle, hint: null });
  assert.ok(shownTexts().includes('|| PAUZA (P)'), 'the big sign of the pause');
  assert.ok(shownTexts().includes('|| PAUZA'), 'the small sign of the pause');
  // The battle is closed and the page is not told (`session_changed`); the next state is that of a message, with the
  // keys the panels have had set to null (`hint.rs`).
  const gone = Object.fromEntries(Object.keys(battle).map((key) => [key, null]));
  const hint = hintOf(cases[0]);
  send({ ...NO_BATTLE, ...gone, hint });
  assert.deepEqual(shownTexts(), [cases[0].web]);
  assert.deepEqual(rects(), [hintRect]);
  // No timer is left for the next test, and nothing comes back with the message gone.
  t.mock.timers.tick(cases[0].ms);
  assert.deepEqual(shownTexts(), []);
});

test('the message follows the language of the player', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const entry = cases.find((c) => c.key === 'mh-city-no-route');
  say(entry, 'en');
  assert.equal(port().textContent, `${city} — no route to the city.`);
  const hint = say(entry, 'pl');
  assert.equal(port().textContent, entry.web);
  send({ ...NO_BATTLE, hint }, 'en');
  assert.equal(port().textContent, `${city} — no route to the city.`);
  t.mock.timers.tick(entry.ms);
  assert.equal(visible(port()), false, 'a new language does not start its time again');
});

test('every key of the cases has a text in both languages, with its values', async () => {
  const i18n = await import(pathToFileURL(join(out, 'port/i18n/index.js')));
  for (const language of ['pl', 'en']) {
    i18n.setLanguage(language);
    for (const { key, args, web: text } of cases) {
      const translated = i18n.tryT(key, args);
      assert.ok(translated, `${language}: ${key}`);
      assert.ok(!translated.includes('{'), `${language}: ${key}: ${translated}`);
      if (language === 'pl') assert.equal(translated, text, key);
      if (args.limit) assert.ok(translated.includes(String(limit)), `${language}: ${key}`);
    }
  }
});
