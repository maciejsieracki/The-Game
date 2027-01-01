// topic D2-96: the march controller of `main` run through its real code with a fake transport, which delivers the
// events of Rust, and a fake AudioContext. The rules are the ones of gra/src/main.ts @07d2fbd72.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'march-audio-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

await build({
  entryPoints: [join(here, 'marchAudio.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: join(out, 'marchAudio.mjs'),
  logLevel: 'silent',
});
const { attachMarchAudio, EVENT_MARCH_AUDIO } = await import(pathToFileURL(join(out, 'marchAudio.mjs')).href);

const EVENT_BATTLE = 'map3d://battle';
const KEY = 'civ-sfx-prefs-v1';
/** `volCurve` of the web: v^1.6. */
const curve = (v) => Math.pow(v, 1.6);

function fakeTransport() {
  const handlers = new Map();
  return {
    listen(event, handler) {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
      return Promise.resolve(() => {});
    },
    emit(event, payload) {
      assert.ok(handlers.get(event)?.length, `no listener for ${event}`);
      for (const handler of handlers.get(event)) handler(payload);
    },
  };
}

function setup({ stored = null } = {}) {
  const transport = fakeTransport();
  const contexts = [];
  const timers = new Map();
  let nextTimer = 1;
  const store = new Map(stored === null ? [] : [[KEY, stored]]);
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const createContext = () => {
    const ctx = { currentTime: 0, sampleRate: 1000, state: 'running', destination: {}, sources: [], gains: [] };
    const param = (value) => {
      const p = { value, ramps: [] };
      p.setValueAtTime = () => {};
      p.cancelScheduledValues = () => {};
      p.linearRampToValueAtTime = (v) => p.ramps.push(v);
      p.setTargetAtTime = (v) => { p.value = v; };
      return p;
    };
    const node = (extra) => ({ connect: (to) => to, disconnect() {}, ...extra });
    ctx.createGain = () => {
      const g = node({ gain: param(1) });
      ctx.gains.push(g);
      return g;
    };
    ctx.createStereoPanner = () => node({ pan: param(0) });
    ctx.createBufferSource = () => {
      const s = node({ playbackRate: param(1), onended: null, start() {}, buffer: null });
      ctx.sources.push(s);
      return s;
    };
    ctx.createBuffer = () => ({ copyToChannel() {} });
    ctx.resume = () => Promise.resolve();
    contexts.push(ctx);
    return ctx;
  };
  const controls = attachMarchAudio(transport, {
    createContext,
    random: () => 0.5,
    storage,
    setInterval: (fn) => { const id = nextTimer++; timers.set(id, fn); return id; },
    clearInterval: (id) => timers.delete(id),
  });
  const march = (payload) => transport.emit(EVENT_MARCH_AUDIO, payload);
  const steps = () => contexts[0]?.sources.length ?? 0;
  /** `sfxOut` is the first gain of the context. */
  const outGain = () => contexts[0].gains[0].gain;
  const tickAll = () => { for (const fn of [...timers.values()]) fn(); };
  return { transport, controls, contexts, timers, march, steps, outGain, tickAll, store };
}

test('no march and no context before the window says so', () => {
  const t = setup();
  assert.equal(t.contexts.length, 0);
  t.march({ kind: 'stop' });
  assert.equal(t.contexts.length, 0);
});

test('start plays the loop for the stack, stop ends it', () => {
  const t = setup();
  t.march({ kind: 'start', voices: 3 });
  assert.equal(t.contexts.length, 1);
  assert.equal(t.timers.size, 1, 'the loop runs');
  const first = t.steps();
  assert.equal(first, 2, 'three units = two impulses on the first beat');
  t.contexts[0].currentTime = 2;
  t.tickAll();
  assert.ok(t.steps() > first, 'the loop goes on');
  assert.equal(t.outGain().value, curve(0.35), 'the default volume');
  t.march({ kind: 'stop' });
  assert.equal(t.timers.size, 0, 'the loop is gone');
  const after = t.steps();
  t.contexts[0].currentTime = 4;
  t.tickAll();
  assert.equal(t.steps(), after);
});

test('the unit sounds switched off are silent, and switching off stops a march at once', () => {
  const t = setup();
  t.march({ kind: 'start', voices: 1 });
  assert.equal(t.timers.size, 1);
  t.controls.setSfxEnabled(false);
  assert.equal(t.controls.getSfxEnabled(), false);
  assert.equal(t.timers.size, 0, 'the running march stops');
  const steps = t.steps();
  t.march({ kind: 'start', voices: 2 });
  t.march({ kind: 'accent', voices: 1 });
  assert.equal(t.steps(), steps, 'nothing is played');
  assert.equal(t.timers.size, 0);
  t.controls.setSfxEnabled(true);
  assert.equal(t.timers.size, 0, 'a switch does not restart a march');
  t.contexts[0].currentTime = 5;
  t.march({ kind: 'accent', voices: 1 });
  assert.ok(t.steps() > steps);
});

test('a new game switches the unit sounds on again and keeps the volume', () => {
  const t = setup();
  t.march({ kind: 'start', voices: 1 });
  t.controls.setSfxVolume(0.5);
  t.controls.setSfxEnabled(false);
  t.controls.newGame();
  assert.equal(t.controls.getSfxEnabled(), true);
  assert.equal(t.controls.getSfxVolume(), 0.5);
  assert.equal(t.timers.size, 0);
});

test('a battle mutes the channel for its time; the accents are dropped', () => {
  const t = setup();
  t.march({ kind: 'start', voices: 1 });
  t.transport.emit(EVENT_BATTLE, true);
  assert.deepEqual(t.outGain().ramps, [0.0001]);
  const steps = t.steps();
  t.march({ kind: 'accent', voices: 1 });
  assert.equal(t.steps(), steps);
  t.transport.emit(EVENT_BATTLE, false);
  assert.deepEqual(t.outGain().ramps, [0.0001, curve(0.35)]);
});

test('the volume is stored under the key of the web and read back', () => {
  const t = setup();
  t.controls.setSfxVolume(0.8);
  assert.equal(t.store.get(KEY), '{"volume":0.8}');
  const back = setup({ stored: t.store.get(KEY) });
  assert.equal(back.controls.getSfxVolume(), 0.8);
  back.march({ kind: 'accent', voices: 1 });
  assert.equal(back.outGain().value, curve(0.8));
  assert.equal(setup({ stored: '{"volume":7}' }).controls.getSfxVolume(), 1);
  assert.equal(setup({ stored: 'junk' }).controls.getSfxVolume(), 0.35);
});
