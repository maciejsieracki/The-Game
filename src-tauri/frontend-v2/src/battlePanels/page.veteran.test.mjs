// R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231: the tooltip of the veteran stars over the 3D map, drawn by the real page of the
// window over it, next to `veteranBadgeTip` and `veteranStarsTooltipText` of the web pin. The values of the states are
// those of `VeteranTip` in `gpu3d/hint.rs` (the same cases as its Rust test).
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
const out = mkdtempSync(join(tmpdir(), 'veteran-tip-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const show = (path) => execFileSync('git', ['show', `07d2fbd72:${path}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });

/** The text of `source` from `from` to the first `to` after it. */
function cut(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `not in the pin: ${from}`);
  return source.slice(start, end);
}

// The web tooltip element with its show and hide functions, and the web text.
const main = show('gra/src/main.ts');
const badge = cut(main, "const veteranBadgeTip = document.createElement('div');", 'let d1bHudActive');
mkdirSync(join(out, 'pin'));
writeFileSync(join(out, 'pin/veteran.ts'), show('gra/src/game/veteran.ts'));
writeFileSync(join(out, 'pin/tip.ts'), `
export { veteranStarsTooltipText } from './veteran';
export function mount(document: Document) {
  ${badge}
  return { element: veteranBadgeTip, show: showVeteranBadgeTip, hide: hideVeteranBadgeTip };
}
`);

const html = readFileSync(join(root, 'battle-panels.html'), 'utf8').replace(/<script.*<\/script>/, '');
const W = new JSDOM(html, { url: 'http://localhost/' }).window;
Object.defineProperty(W.navigator, 'languages', { value: ['pl-PL'], configurable: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'CustomEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLElement.prototype.getBoundingClientRect = function box() {
  return { x: 10, y: 20, width: 280, height: 40 };
};

const rust = { calls: [], events: new Map() };
W.__TAURI__ = {
  core: { invoke: async (command, args) => { rust.calls.push([command, args]); return null; } },
  event: { listen: async (name, handler) => { rust.events.set(name, handler); return () => {}; } },
};
await bundle([join(root, 'src/battlePanels/page.ts'), join(root, 'src/i18n/index.ts')], join(out, 'port'), { language: null });
writeFileSync(join(out, 'pin/empty.ts'), 'export {};\n');
await bundle([join(out, 'pin/tip.ts'), join(out, 'pin/empty.ts')], join(out, 'web'));
await import(pathToFileURL(join(out, 'port/battlePanels/page.js')));
await new Promise((r) => setTimeout(r));
const web = await import(pathToFileURL(join(out, 'web/tip.js')));
const webDocument = new JSDOM('<!doctype html><body></body>').window.document;
const webTip = web.mount(webDocument);

let seq = 0;
/** A state as `hint.rs` builds it without a battle. */
function send(veteranTip, language = 'pl') {
  seq += 1;
  rust.calls.length = 0;
  const panels = { siege: null, battle: null, tempo: null, veteranTip };
  rust.events.get('battle-panels://state')({ payload: structuredClone({ seq, language, panels }) });
}
const port = () => W.document.getElementById('civ-veteran-badge-tip');
const rects = () => rust.calls.filter(([, a]) => a.input.kind === 'layout').at(-1)?.[1].input.rects;

// (battles won, key of the level, percent) — `VeteranTip::new`.
const CASES = [
  [1, 'veteran-level-doswiadczony', 10],
  [2, 'veteran-level-doswiadczony', 15],
  [3, 'veteran-level-weteran', 20],
];

test('the tooltip shows the web text at the cursor with the web style and takes no mouse', () => {
  for (const [wins, level, pct] of CASES) {
    send({ level, pct, x: 300, y: 200 });
    webTip.show(300, 200, web.veteranStarsTooltipText({ battlesSurvived: wins }));
    assert.equal(port().textContent, webTip.element.textContent, `${wins} wins`);
    assert.equal(port().getAttribute('style'), webTip.element.getAttribute('style'), `${wins} wins`);
    assert.equal(port().style.left, '314px');
    assert.equal(port().style.top, '214px');
    assert.deepEqual(rects(), [{ x: 10, y: 20, width: 280, height: 40, input: false }]);
  }
  assert.equal(port().style.pointerEvents, 'none');
  assert.equal(port().parentElement, W.document.documentElement);
});

test('null hides the tooltip and gives the window no place', () => {
  send({ level: 'veteran-level-weteran', pct: 20, x: 1, y: 2 });
  send(null);
  webTip.hide();
  assert.equal(port().style.display, 'none');
  assert.equal(webTip.element.style.display, 'none');
  assert.deepEqual(rects(), []);
});

test('the tooltip follows the language of the player', () => {
  send({ level: 'veteran-level-weteran', pct: 20, x: 1, y: 2 }, 'en');
  assert.match(port().textContent, /^Combat experience: Veteran \(\+20%/);
  send({ level: 'veteran-level-weteran', pct: 20, x: 1, y: 2 }, 'pl');
  assert.equal(port().textContent, web.veteranStarsTooltipText({ battlesSurvived: 3 }));
});
