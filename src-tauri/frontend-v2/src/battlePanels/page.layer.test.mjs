// R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225: the signs of the pause, the numbers of damage and the card of a unit on the
// real page of the panels in jsdom, next to the web pin. testdata/battle-layer.json holds moments of real storms: what
// Rust sends (checked by `gpu3d/siege_tests.rs`) and what the scene of the pin shows for them (`gen-battle-layer.mjs`).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'battle-layer-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
const fixture = JSON.parse(readFileSync(join(root, '../src/gpu3d/testdata/battle-layer.json'), 'utf8'));
const moments = fixture.storms.flatMap((s) => s.moments);

const html = readFileSync(join(root, 'battle-panels.html'), 'utf8').replace(/<script.*<\/script>/, '');
const W = new JSDOM(html, { url: 'http://localhost/' }).window;
Object.defineProperty(W.navigator, 'languages', { value: ['pl-PL'], configurable: true });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'CustomEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
[W.innerWidth, W.innerHeight] = [fixture.window.width, fixture.window.height];
W.HTMLCanvasElement.prototype.getContext = () => null;
/** The clock and the frames of the browser. */
const time = { now: 5000, frames: [] };
Object.defineProperty(globalThis, 'performance', { value: { now: () => time.now }, configurable: true });
globalThis.requestAnimationFrame = (f) => time.frames.push(f);
const frame = (ms) => {
  time.now += ms;
  for (const f of time.frames.splice(0)) f(time.now);
};

const rust = { calls: [], events: new Map() };
W.__TAURI__ = {
  core: { invoke: async (command, args) => { rust.calls.push([command, args]); return null; } },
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
  assert.deepEqual(rust.calls.map(([c, { input }]) => [c, input.kind, input.seq]), [['battle_panels', 'layout', seq]]);
  return rust.calls[0][1].input.rects;
};
const TEMPO = { paused: false, speedIdx: 0, speedMax: 9, speedMul: 1 };
const NONE = { now: 0, list: [] };
let battle = 0;
const begin = (news = {}) => send({
  siege: null, battle: battle += 1, tempo: TEMPO, turn: 1, labels: NONE, camera: null, card: null, cursor: null, ...news,
});
const overlay = W.document.body.firstElementChild;
const labels = () => [...overlay.children].filter((el) => el.style.transform === 'translate(-50%, -50%)');
const tip = () => W.document.body.lastElementChild;
const byText = (text) => [...W.document.querySelectorAll('div, span')].filter((el) => !el.childElementCount && el.textContent === text);

/** An element of the web from the source of the pin: the styles between `const <name>` and the text. */
const source = execFileSync('git', ['show', '07d2fbd72:gra/src/battle/battleScene.ts'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const theme = execFileSync('git', ['show', '07d2fbd72:gra/src/battle/battleHudTheme.ts'], { cwd: root, encoding: 'utf8' });
const token = (name) => new Function(`return ${theme.match(new RegExp(`export const ${name} = (.*?);`))[1]}`)();
function webElement(tag, name) {
  const from = source.indexOf(`const ${name} = document.createElement(`);
  const part = source.slice(from, source.indexOf(`this.${name === 'pauseHud' ? 'pauseHud' : '_topPauseBadge'} = ${name};`, from));
  const el = W.document.createElement(tag);
  const run = part.replace(/^.*\n/, '').replace(/^\s*(this\.overlay|topLeft)\.appendChild.*$/m, '');
  new Function(name, 'BATTLE_HEADER_H', 'HUD_GOLD', 'HUD_GOLD_DIM', 'HUD_FONT', run)(
    el, 68 + 38, token('BATTLE_GOLD'), token('BATTLE_GOLD_DIM'), token('BATTLE_FONT'));
  return el;
}

test('both signs of the pause are those of the web and follow the pause at once', () => {
  begin();
  const [hud, badge] = [webElement('div', 'pauseHud'), webElement('span', 'pauseBadge')];
  const port = () => [byText(hud.textContent)[0], byText(badge.textContent)[0]];
  assert.ok(hud.textContent.length > 5 && badge.textContent.length > 5);
  for (const paused of [false, true, false, true]) {
    const rects = send({ tempo: { ...TEMPO, paused, speedMul: 4 }, turn: 12 });
    hud.style.display = paused ? 'block' : 'none';
    badge.style.display = paused ? 'inline' : 'none';
    assert.deepEqual(port().map((el) => el.outerHTML), [hud.outerHTML, badge.outerHTML]);
    assert.deepEqual(rects.map((r) => r.input), paused ? [true, false, false] : [true], 'they do not take the mouse');
  }
  // The place of the second sign: after the turn and the speed, as in the web, which are not drawn yet.
  const [turn, speed, sign] = port()[1].parentElement.children;
  assert.equal(sign, port()[1]);
  assert.deepEqual([turn.textContent, speed.textContent], ['Tura 12', 'x4']);
  assert.deepEqual([turn, speed].map((el) => el.style.visibility), ['hidden', 'hidden']);
  send({ tempo: TEMPO });
});

/** Numbers of the style as numbers; the port multiplies the matrices once, the web twice. */
const near = (a, b) => Math.abs(parseFloat(a) - parseFloat(b)) < 1e-6;
function sameLabel(el, web) {
  const like = Object.assign(W.document.createElement('div'), { textContent: web.text });
  Object.assign(like.style, web.style);
  for (const key of ['left', 'top', 'opacity']) {
    assert.ok(near(el.style[key], web.style[key]), `${key}: ${el.style[key]} ${web.style[key]}`);
    like.style[key] = el.style[key];
  }
  const parts = (node) => [node.textContent, node.getAttribute('style').split(/;\s*/).filter(Boolean).sort()];
  assert.deepEqual(parts(el), parts(like));
}

test('the numbers of real storms are the ones of the web: text, colour, place, age', () => {
  const kinds = new Set();
  for (const m of moments) {
    begin({ labels: { ...m.labels, now: m.wallNow }, camera: m.view });
    assert.equal(labels().length, m.web.labels.length);
    labels().forEach((el, i) => sameLabel(el, m.web.labels[i]));
    for (const { kind } of m.labels.list) kinds.add(kind);
  }
  assert.ok(kinds.has('own') && kinds.has('enemy') && kinds.has('wall'), [...kinds].join());
});

test('a fallen tile of the wall says so like in the web', () => {
  const m = moments.find(({ labels: l }) => l.list.some((x) => x.kind === 'wall'));
  const at = m.labels.list.findIndex((l) => l.kind === 'wall');
  begin({ labels: { now: m.wallNow, list: [{ ...m.labels.list[at], kind: 'wallFallen', loss: null }] }, camera: m.view });
  const call = source.match(/_spawnWallLabel\(wallCol, wallRow, '(.*?)', '(#\w+)'\);/);
  const { style } = m.web.labels[at];
  sameLabel(labels()[0], { text: call[1], style: { ...style, color: call[2] } });
});

test('a number rises, fades and goes away by itself after two seconds', () => {
  const m = moments.find(({ labels: l }) => l.list.length > 2);
  const list = m.labels.list.map((l) => ({ ...l, start: m.wallNow }));
  begin({ labels: { now: m.wallNow, list }, camera: m.view });
  const messages = rust.calls.length;
  const [el] = labels();
  const at = (age) => {
    const [x, y0, z] = list[0].at;
    const y = y0 + age * 0.00012;
    const [cx, cy, , cw] = [0, 1, 2, 3].map((i) => m.view[i] * x + m.view[i + 4] * y + m.view[i + 8] * z + m.view[i + 12]);
    return [((cx / cw + 1) / 2) * W.innerWidth, ((-cy / cw + 1) / 2) * W.innerHeight, 1 - (age / 2000) ** 2];
  };
  for (let age = 0; age < 2000; age += 125) {
    [el.style.left, el.style.top, el.style.opacity].forEach((v, i) => assert.ok(near(v, at(age)[i]), `${age} ms: ${v}`));
    frame(125);
  }
  assert.equal(labels().length, 0);
  assert.equal(rust.calls.length, messages, 'no message for the motion');
  assert.equal(time.frames.length, 0, 'no frames without numbers');
  // Rust still names it for a moment: not drawn again.
  send({ camera: null });
  assert.equal(labels().length, 0);
});

test('the numbers follow the camera in the message that brings it', () => {
  const a = moments.find(({ labels: l }) => l.list.length > 1);
  const b = moments.findLast(({ view }) => view && String(view) !== String(a.view));
  begin({ labels: { ...a.labels, now: a.wallNow }, camera: a.view });
  const places = () => labels().map((el) => [el.style.left, el.style.top]);
  const before = places();
  send({ camera: b.view });
  assert.notDeepEqual(places(), before);
  send({ camera: a.view });
  assert.deepEqual(places(), before);
});

test('a label comes once and its element stays; a new battle takes the old ones away', () => {
  const m = moments.find(({ labels: l }) => l.list.length > 2);
  const [first, ...rest] = m.labels.list;
  begin({ labels: { now: m.wallNow, list: [first] }, camera: m.view });
  const [el] = labels();
  frame(16);
  send({ labels: { now: m.wallNow + 16, list: m.labels.list } });
  assert.equal(labels()[0], el);
  assert.equal(labels().length, 1 + rest.length);
  send({ labels: { now: m.wallNow + 32, list: rest } });
  assert.ok(!labels().includes(el));
  begin();
  assert.equal(labels().length, 0);
});

test('a long battle leaves nothing on the page', () => {
  const m = moments[0];
  begin();
  frame(16);
  const nodes = W.document.querySelectorAll('*').length;
  let most = 0;
  for (let i = 0; i < 1500; i += 1) {
    const now = 1000 + i * 100;
    const list = Array.from({ length: Math.min(i + 1, 20) }, (_, k) => i - k).reverse()
      .map((id) => ({ id, kind: 'enemy', loss: '-7', at: [id % 60, 1, 70], start: 1000 + id * 100 }));
    send({ labels: { now, list }, camera: m.view ?? Array(16).fill(1) });
    frame(100);
    most = Math.max(most, labels().length);
  }
  assert.ok(most > 15 && most <= 20, `${most}`);
  frame(2000);
  assert.equal(W.document.querySelectorAll('*').length, nodes);
});

test('the cards of real storms are the cards of the web', () => {
  const seen = new Set();
  for (const { card: { port }, web } of moments) {
    begin({ card: port, cursor: [100, 50] });
    const like = Object.assign(W.document.createElement('div'), { innerHTML: web.card });
    assert.equal(tip().innerHTML, like.innerHTML);
    seen.add(tip().innerHTML);
  }
  assert.ok(seen.size > 8, `${seen.size}`);
  const text = [...seen].join();
  for (const wanted of ['Ucieczka (rozbici)', 'Amunicja', 'Mounted', 'Dystans', 'Frontalne']) assert.ok(text.includes(wanted), wanted);
});

test('the row of the terrain is the one of the web for each unit on each tile', () => {
  let rows = 0;
  for (const { port, web } of fixture.storms.flatMap((s) => s.sweep)) {
    send({ card: port });
    const row = [...tip().querySelectorAll('span')].find((el) => el.textContent === 'Teren')?.nextSibling;
    const like = web && Object.assign(W.document.createElement('span'), { innerHTML: web.text });
    like?.setAttribute('style', `color:${web.color};flex:1;`);
    assert.equal(row?.outerHTML, like?.outerHTML, `${port.name}: ${JSON.stringify(port.terrain)}`);
    rows += Number(!!web);
  }
  assert.ok(rows > 30, `${rows}`);
});

test('the box of the card and its place are those of the web', () => {
  const show = source.slice(source.indexOf('tip.innerHTML = this._unitTooltipHtml(ru);'));
  const styles = show.slice(show.indexOf('Object.assign'), show.indexOf("tip.style.left"));
  const made = source.slice(source.indexOf('const hoverTip = document.createElement'), source.indexOf('document.body.appendChild(hoverTip)'));
  const like = new Function('document', 'BATTLE_FONT', 'BATTLE_TEXT', `${made}\nconst tip = hoverTip;\n${styles}\nreturn tip;`)(
    W.document, token('BATTLE_FONT'), token('BATTLE_TEXT'));
  const { port } = moments[0].card;
  for (const [x, y] of [[100, 50], [470.5, 290]]) {
    const rects = begin({ card: port, cursor: [x, y] });
    Object.assign(like.style, { left: `${x + 14}px`, top: `${y + 14}px` });
    const style = (el) => el.getAttribute('style').split(/;\s*/).filter(Boolean).sort();
    assert.deepEqual(style(tip()), style(like));
    assert.deepEqual(rects.map((r) => r.input), [true, false]);
  }
  const html = tip().innerHTML;
  send({ cursor: [7, 8] });
  assert.deepEqual([tip().style.left, tip().style.top, tip().innerHTML], ['21px', '22px', html], 'it follows');
  assert.deepEqual(send({ card: null, cursor: null }).map((r) => r.input), [true]);
  assert.equal(tip().style.display, 'none');
});

test('a unit the engine cannot classify, and a name that looks like HTML', () => {
  const card = { ...moments[0].card.port, name: '<img src=x>', role: null, category: '', terrain: [] };
  begin({ card, cursor: [1, 1] });
  assert.equal(tip().querySelector('img'), null);
  assert.ok(tip().textContent.startsWith('<img src=x>'));
  assert.ok(tip().textContent.includes('brak danych'));
});

test('English texts, also on what is already there', () => {
  const m = moments.find(({ labels: l }) => l.list.some((x) => x.kind === 'wall'));
  const wall = m.labels.list.find((l) => l.kind === 'wall');
  const list = [wall, { ...wall, id: 999, kind: 'wallFallen', loss: null }];
  const card = { ...moments[0].card.port, stance: 'out', ammoPct: 50, terrain: [{ kind: 'ford' }, { kind: 'cost', cost: 4, mult: 2 }] };
  begin({ labels: { now: wall.start, list }, camera: m.view, card, cursor: [1, 1], tempo: { ...TEMPO, paused: true } });
  assert.deepEqual(labels().map((el) => el.textContent), [`${wall.loss} (mur)`, 'MUR WYBURZONY!']); // i18n-allow: texts of the web pin
  send({}, 'en');
  assert.deepEqual(labels().map((el) => el.textContent), [`${wall.loss} (wall)`, 'WALL BREACHED!']);
  assert.equal(byText('|| PAUSED (P)').length + byText('|| PAUSED').length, 2);
  const text = tip().textContent;
  for (const wanted of ['Warrior', 'swordsman \u00B7 Front line', 'Out of the fight', 'In a ford', '4 pts (\u00D72)', 'Ammunition']) {
    assert.ok(text.includes(wanted), `${wanted}: ${text}`);
  }
  assert.ok(!/[\u0104-\u017C]/.test(text), text);
});
