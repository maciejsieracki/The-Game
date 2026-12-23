// Uruchomienie: node --test tools/native-harness/gpu3d-proba-lib.test.mjs (bez aplikacji natywnej)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  READ_INPUT_STATS, readInputStats, parseLoopStatsTrace, deltaStats, p2Verdict, p1Verdict,
  pickWindowManager, WM_CANDIDATES, p4Verdict, P4_MAIN_EVENT,
} from './gpu3d-proba-lib.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const INPUT_JS = path.join(HERE, '../../public/map3d/input.js');

/** Okno jak w webview map3d: zamrożony core (tauri 2.11.5) + prawdziwy input.js z listenerami DOM. */
function frozenWindow(invokeImpl) {
  const listeners = {};
  const core = Object.freeze({ invoke: invokeImpl });
  const add = (t, f) => { (listeners[t] = listeners[t] || []).push(f); };
  const win = { __TAURI__: Object.freeze({ core }), devicePixelRatio: 1, addEventListener: add,
    document: { addEventListener: add, documentElement: { addEventListener: add }, body: null } };
  // input.js wykonany jak w webview: `window` = win, bez `module` (gałąź przeglądarkowa)
  new Function('window', 'module', fs.readFileSync(INPUT_JS, 'utf8'))(win, undefined);
  const fire = (t, e) => (listeners[t] || []).forEach(f => f({ preventDefault() {}, ...e }));
  return { win, core, fire };
}

test('podmiana invoke na zamrożonym core jest ignorowana - stary licznik próby #3 daje 0', async () => {
  let calls = 0;
  const { win, core, fire } = frozenWindow(() => { calls += 1; return Promise.resolve(null); });
  // stary harness (run-gpu3d-proba.mjs:68 przed zmianą)
  const gi = { ok: 0 };
  const o = core.invoke.bind(core);
  try { core.invoke = function (cmd, a) { const p = o(cmd, a); if (cmd === 'gpu3d_input') p.then(() => gi.ok++); return p; }; } catch { /* strict */ }
  fire('pointerdown', { button: 0, clientX: 10, clientY: 10 });
  fire('pointermove', { clientX: 20, clientY: 15 });
  fire('pointerup', {});
  await new Promise(r => setImmediate(r));
  assert.ok(calls >= 3, 'input.js wywołał oryginalny invoke');
  assert.equal(gi.ok, 0, 'opakowanie nie zadziałało (core zamrożony)');
  // nowy licznik: civMap3dInput.stats()
  const st = readInputStats(win);
  assert.equal(st.sent, calls);
  assert.equal(st.ok, calls);
  assert.equal(st.err, 0);
});

test('READ_INPUT_STATS jako skrypt WebDriver zwraca stats() albo null', () => {
  const { win } = frozenWindow(() => Promise.resolve(null));
  const run = new Function('window', READ_INPUT_STATS);
  assert.deepEqual(run(win), { sent: 0, ok: 0, err: 0, lastError: null });
  assert.equal(run({}), null);
});

test('błędy invoke liczone jako err', async () => {
  const { win, fire } = frozenWindow(() => Promise.reject(new Error('gpu3d: 3D loop is not running')));
  fire('wheel', { clientX: 1, clientY: 1, deltaY: -100 });
  await new Promise(r => setImmediate(r));
  const st = readInputStats(win);
  assert.equal(st.sent, 1); assert.equal(st.err, 1);
});

test('parseLoopStatsTrace: LoopStats z próbkowanego śladu stderr', () => {
  const log = [
    'gpu3d: trace: surface of map3d created (Ready)',
    'gpu3d: trace: input #1 from "map3d" accepted: MouseDown { .. }',
    'gpu3d: trace: input #2 from "map3d" accepted: MouseMove { .. }',
    'gpu3d: trace: input #100 from "map3d" accepted: MouseMove { .. }',
    'gpu3d: trace: input #1 from "main" rejected: gpu3d: input from window "main" rejected',
  ].join('\n');
  const s = parseLoopStatsTrace(log);
  assert.equal(s.inputs_accepted, 100);
  assert.equal(s.inputs_rejected, 1);
  assert.equal(s.lines, 4);
  assert.deepEqual(s.senders, { map3d: 3, main: 1 });
  assert.deepEqual(parseLoopStatsTrace(''), { inputs_accepted: 0, inputs_rejected: 0, lines: 0, senders: {} });
});

test('deltaStats i p2Verdict', () => {
  const d = deltaStats({ sent: 2, ok: 2, err: 0 }, { sent: 30, ok: 30, err: 0, lastError: null });
  assert.deepEqual(d, { sent: 28, ok: 28, err: 0 });
  const ok = p2Verdict({ jsDelta: d, rustDelta: { inputs_accepted: 20 }, dDrag: 5, dWheel: 7 });
  assert.equal(ok.pass, true);
  // scenariusz próby #3: obraz się zmienia, ale wejście nie doszło
  const bad = p2Verdict({ jsDelta: { sent: 0, ok: 0, err: 0 }, rustDelta: { inputs_accepted: 0 }, dDrag: 47380, dWheel: 66578 });
  assert.equal(bad.pass, false);
  assert.equal(bad.reasons.length, 2);
  assert.equal(p2Verdict({ jsDelta: null, rustDelta: null, dDrag: 1, dWheel: 1 }).reasons.length, 2);
});

test('p1Verdict: fokus tylko z WM, bez WM NIE_ZMIERZONO nie obniża werdyktu', () => {
  const a2d = { t: { view: '2d' }, x: { mapped: false, focused: false } };
  const a3d = { t: { view: '3d' }, x: { mapped: true, focused: false } };
  const afterClose = { map3d: { mapped: false }, toggle: { view: '2d' }, events: ['2d'] };
  assert.deepEqual(p1Verdict({ a2d, a3d, afterClose, wm: '' }), { pass: true, base: true, focus: 'NIE_ZMIERZONO' });
  assert.equal(p1Verdict({ a2d, a3d, afterClose, wm: 'openbox' }).pass, false);
  const a3dF = { ...a3d, x: { ...a3d.x, focused: true } };
  assert.equal(p1Verdict({ a2d, a3d: a3dF, afterClose, wm: 'openbox' }).pass, true);
  assert.equal(p1Verdict({ a2d, a3d: a3dF, afterClose: { ...afterClose, events: [] }, wm: 'openbox' }).pass, false);
});

test('pickWindowManager: kolejność, wymuszenie, brak WM z komunikatem', () => {
  assert.equal(pickWindowManager(['twm', 'openbox'], '').wm, 'openbox');
  assert.equal(pickWindowManager(['twm'], '').wm, 'twm');
  assert.equal(pickWindowManager(['twm', 'openbox'], 'twm').wm, 'twm');
  const none = pickWindowManager([], '');
  assert.equal(none.wm, null); assert.match(none.message, /NIE_ZMIERZONO/);
  assert.match(pickWindowManager(['openbox'], 'fluxbox').message, /niedostępny/);
  assert.equal(pickWindowManager(['openbox'], 'none').wm, null);
  assert.equal(WM_CANDIDATES[0], 'openbox');
});

/** Odpowiedzi harnessu jak `inv()` w run-gpu3d-proba.mjs: `{ok}` albo `{err}`. */
const P4_OK = { direct: { ok: null }, directUp: { ok: null }, evPerm: { err: 'not allowed' } };
const P4_REJECT = { err: 'gpu3d: input from window "main" rejected' };

test('p4Verdict: zdarzenie z main odrzucone -> zielony, przyjęte -> czerwony', () => {
  // Rust odrzuca mouseUp z main (mod.rs: main_window_input_is_a_closed_list) -> zielony
  const green = p4Verdict({ ...P4_OK, fromMain: P4_REJECT });
  assert.deepEqual(green, { pass: true, reasons: [] });
  // main przyjęło to zdarzenie -> izolacja wejścia naruszona -> czerwony z powodem
  const red = p4Verdict({ ...P4_OK, fromMain: { ok: null } });
  assert.equal(red.pass, false);
  assert.deepEqual(red.reasons, ['zdarzenie z main przyjęte (izolacja wejścia naruszona)']);
  // odrzucenie bez słowa "rejected" nie jest dowodem izolacji
  assert.equal(p4Verdict({ ...P4_OK, fromMain: { err: 'no loop' } }).pass, false);
});

test('p4Verdict: brak przyjęcia z map3d albo capability event.listen przyjęty -> czerwony', () => {
  const fromMain = P4_REJECT;
  assert.equal(p4Verdict({ ...P4_OK, direct: { err: 'loop not running' }, fromMain }).pass, false);
  assert.equal(p4Verdict({ ...P4_OK, directUp: null, fromMain }).pass, false);
  assert.equal(p4Verdict({ ...P4_OK, evPerm: { ok: null }, fromMain }).pass, false);
  assert.equal(p4Verdict({ ...P4_OK, fromMain: null }).pass, false);
});

test('P4_MAIN_EVENT: zdarzenie spoza listy pan keys (main ich nie przyjmuje)', () => {
  // Z main przyjmowane są tylko klawisze PAN_KEYS (camera.rs), więc zdarzenie do odrzucenia nie może być keyDown/keyUp
  assert.equal(P4_MAIN_EVENT.kind, 'mouseUp');
  assert.equal('key' in P4_MAIN_EVENT, false);
  assert.ok(!['keyDown', 'keyUp'].includes(P4_MAIN_EVENT.kind));
  assert.throws(() => { P4_MAIN_EVENT.kind = 'x'; }, TypeError);
});

test('suche uruchomienie: node run-gpu3d-proba.mjs --dry-run i run-gpu3d-proba.sh --dry-run', () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(HERE, 'run-gpu3d-proba.mjs'), '--dry-run'],
    { encoding: 'utf8', env: { ...process.env, CIV_HARNESS_WM: '' } }));
  assert.equal(out.dryRun, true); assert.equal(out.licznikJs, READ_INPUT_STATS); assert.match(out.focus, /NIE_ZMIERZONO/);
  const sh = execFileSync('bash', [path.join(HERE, 'run-gpu3d-proba.sh'), '--dry-run'],
    { encoding: 'utf8', env: { ...process.env, CIV_HARNESS_WM: 'none' } });
  assert.match(sh, /^WM: brak/m); assert.match(sh, /"dryRun": true/);
});
