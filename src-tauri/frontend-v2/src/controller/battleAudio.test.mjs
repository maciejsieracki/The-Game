// topic D2-81 (round 3): the battle audio controller of `main` is run through its real code
// (bundled from TypeScript with esbuild), with a fake transport that delivers the events of Rust and a fake AudioContext
// that records every node. The gains (0.25 master, 0.05 bed) are the ones of the web battle (battleScene.ts @07d2fbd72,
// `_applyAudioGains`, :10975).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'battle-audio-controller-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

await build({
  entryPoints: [join(here, 'battleAudio.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: join(out, 'battleAudio.mjs'),
  logLevel: 'silent',
});
const { attachBattleAudio, EVENT_BATTLE_AUDIO, playBattleSound } = await import(
  pathToFileURL(join(out, 'battleAudio.mjs')).href
);
/** `EVENT_BATTLE` of `cameraKeys.ts`; the battle is open between its true and false events. */
const EVENT_BATTLE = 'map3d://battle';

/** `_applyAudioGains` (`battleScene.ts:10975`): master bus and bed. */
const MASTER = 0.25;
const BED = 0.05;

/** Delivers the events of Rust to the handlers, like `transport.listen`. */
function fakeTransport() {
  const handlers = new Map();
  return {
    handlers,
    listen(event, handler) {
      handlers.set(event, handler);
      return Promise.resolve(() => {});
    },
    emit(event, payload) {
      const handler = handlers.get(event);
      assert.ok(handler, `no listener for ${event}`);
      handler(payload);
    },
  };
}

/** The window of `main`: records the listeners and calls them on a dispatch. */
function fakeTarget() {
  const listeners = [];
  return {
    addEventListener(type, fn, capture) {
      listeners.push({ type, fn, capture: capture === true });
    },
    dispatch(type, event) {
      for (const l of listeners.filter((x) => x.type === type)) l.fn(event);
    },
  };
}

class Param {
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime() {
    return this;
  }
  exponentialRampToValueAtTime() {
    return this;
  }
}

/** A fake AudioContext: `created` counts the nodes made, `closed` tells the context was closed. */
function fakeContext() {
  const ctx = {
    currentTime: 0,
    sampleRate: 1000,
    state: 'running',
    created: 0,
    closed: false,
    /** The gain nodes in the order they were made: the master bus, then the bed. */
    gains: [],
    destination: { connect() {} },
    make(extra = {}) {
      ctx.created += 1;
      return {
        connect(d) {
          return d;
        },
        disconnect() {},
        start() {},
        stop() {},
        ...extra,
      };
    },
    createGain() {
      const node = ctx.make({ gain: new Param(1) });
      ctx.gains.push(node);
      return node;
    },
    createOscillator() {
      return ctx.make({ type: 'sine', frequency: new Param(), detune: new Param() });
    },
    createBiquadFilter() {
      return ctx.make({ type: 'lowpass', frequency: new Param(), Q: new Param() });
    },
    createBufferSource() {
      return ctx.make({ buffer: null });
    },
    createBuffer(channels, length, sampleRate) {
      return { sampleRate, getChannelData: () => new Float32Array(length) };
    },
    createDelay() {
      return ctx.make({ delayTime: new Param() });
    },
    resume() {},
    close() {
      ctx.closed = true;
    },
  };
  return ctx;
}

/** Timers of the bed are not run: the test does not wait for them. */
const timers = {
  setInterval: () => 1,
  clearInterval: () => {},
};

function setup({ random = () => 0.5 } = {}) {
  const transport = fakeTransport();
  const target = fakeTarget();
  const contexts = [];
  const env = {
    target,
    createContext: () => {
      const ctx = fakeContext();
      contexts.push(ctx);
      return ctx;
    },
    now: () => 0,
    random,
    ...timers,
  };
  attachBattleAudio(transport, env);
  const key = (k, extra = {}) => ({
    key: k,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    repeat: false,
    target: null,
    preventDefault() {
      this.prevented = true;
    },
    ...extra,
  });
  return { transport, target, contexts, key };
}

const sound = (sound, speedMul = 1) => ({ kind: 'sound', sound, speedMul });

test('a sound of the battle plays on the context made at the first gesture', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  assert.equal(contexts.length, 0, 'no context before a gesture');
  target.dispatch('pointerdown', {});
  assert.equal(contexts.length, 1);
  const ctx = contexts[0];
  const before = ctx.created;
  transport.emit(EVENT_BATTLE_AUDIO, sound('melee'));
  assert.ok(ctx.created > before, 'the melee clash makes nodes');
});

test('a press in the map window or on the panels starts the audio without any gesture of this window', () => {
  const { transport, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  transport.emit(EVENT_BATTLE_AUDIO, sound('melee'));
  assert.equal(contexts.length, 0, 'no context before a gesture');
  transport.emit(EVENT_BATTLE_AUDIO, { kind: 'gesture' });
  assert.equal(contexts.length, 1);
  const ctx = contexts[0];
  const before = ctx.created;
  assert.ok(before > 2, 'the bed starts with the context: more than the two buses');
  transport.emit(EVENT_BATTLE_AUDIO, sound('melee'));
  assert.ok(ctx.created > before, 'the melee clash makes nodes');
  transport.emit(EVENT_BATTLE_AUDIO, { kind: 'gesture' });
  assert.equal(contexts.length, 1, 'one context for the battle');
});

test('the sounds of a battle that is not open are ignored', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE_AUDIO, sound('shot'));
  target.dispatch('pointerdown', {});
  assert.equal(contexts.length, 0);
});

test('every sound name of the battle makes its nodes', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  const ctx = contexts[0];
  for (const name of ['melee', 'shot', 'death', 'rout', 'victory', 'ramImpact', 'catapultImpact']) {
    const before = ctx.created;
    transport.emit(EVENT_BATTLE_AUDIO, sound(name));
    assert.ok(ctx.created > before, `${name} makes nodes`);
  }
});

test('the speed of the battle thins the sounds as in the web (speed 16 and more)', () => {
  // random 0.99 > the keep share of the melee (0.18): thinned at speed 16, played at speed 1.
  const { transport, target, contexts } = setup({ random: () => 0.99 });
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  const ctx = contexts[0];
  let before = ctx.created;
  transport.emit(EVENT_BATTLE_AUDIO, sound('melee', 16));
  assert.equal(ctx.created, before, 'thinned at speed 16');
  transport.emit(EVENT_BATTLE_AUDIO, sound('melee', 1));
  assert.ok(ctx.created > before, 'played at speed 1');
});

test('M in the window toggles the sounds and the music once per press', () => {
  const { transport, target, contexts, key } = setup();
  transport.emit(EVENT_BATTLE, true);
  const e1 = key('m');
  target.dispatch('keydown', e1);
  assert.equal(e1.prevented, true);
  const [master, bed] = contexts[0].gains;
  // The first M mutes both buses (`_applyAudioGains`).
  assert.equal(master.gain.value, 0);
  assert.equal(bed.gain.value, 0);
  // The second M unmutes both: a new toggle, not a repeat of the first.
  const e2 = key('M');
  target.dispatch('keydown', e2);
  assert.equal(e2.prevented, true);
  assert.equal(master.gain.value, MASTER);
  assert.equal(bed.gain.value, BED);
  // A held M does not toggle again.
  const e3 = key('m', { repeat: true });
  target.dispatch('keydown', e3);
  assert.equal(e3.prevented, undefined, 'a held key is not a press');
  assert.equal(master.gain.value, MASTER);
});

test('M is not taken with Ctrl, Meta or Alt, nor in a text field', () => {
  const { transport, target, key } = setup();
  transport.emit(EVENT_BATTLE, true);
  for (const extra of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
    const e = key('m', extra);
    target.dispatch('keydown', e);
    assert.equal(e.prevented, undefined, JSON.stringify(extra));
  }
  const field = key('m', { target: { closest: () => ({}) } });
  target.dispatch('keydown', field);
  assert.equal(field.prevented, undefined, 'a text field keeps its letter');
});

test('M of the map window arrives as an event and mutes the same way', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  const ctx = contexts[0];
  const before = ctx.created;
  transport.emit(EVENT_BATTLE_AUDIO, { kind: 'mute' });
  // Muted: the next sound makes no nodes.
  transport.emit(EVENT_BATTLE_AUDIO, sound('shot'));
  assert.equal(ctx.created, before, 'muted sounds are silent');
  transport.emit(EVENT_BATTLE_AUDIO, { kind: 'mute' });
  transport.emit(EVENT_BATTLE_AUDIO, sound('shot'));
  assert.ok(ctx.created > before, 'unmuted sounds play');
});

test('the end of the battle tears the context down; the next battle starts a new one', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  const first = contexts[0];
  transport.emit(EVENT_BATTLE, false);
  assert.equal(first.closed, true, 'the context of the battle is closed');
  const before = first.created;
  transport.emit(EVENT_BATTLE_AUDIO, sound('death'));
  assert.equal(first.created, before, 'no sound after the end');
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  assert.equal(contexts.length, 2, 'a new battle makes its own context');
  assert.equal(contexts[1].closed, false);
});

test('the victory sound plays once per call; a closed battle hears nothing', () => {
  const { transport, target, contexts } = setup();
  transport.emit(EVENT_BATTLE, true);
  target.dispatch('pointerdown', {});
  const ctx = contexts[0];
  transport.emit(EVENT_BATTLE_AUDIO, sound('victory'));
  const after = ctx.created;
  assert.ok(after > 0);
  transport.emit(EVENT_BATTLE, false);
  transport.emit(EVENT_BATTLE_AUDIO, sound('victory'));
  assert.equal(ctx.created, after);
});

test('playBattleSound maps each name to its synthesis', () => {
  const calls = [];
  const audio = {
    sfxMelee: (s) => calls.push(['melee', s]),
    sfxShot: (s) => calls.push(['shot', s]),
    sfxDeath: (s) => calls.push(['death', s]),
    sfxRout: (s) => calls.push(['rout', s]),
    sfxVictory: () => calls.push(['victory']),
    sfxRamImpact: () => calls.push(['ramImpact']),
    sfxCatapultImpact: () => calls.push(['catapultImpact']),
  };
  for (const name of ['melee', 'shot', 'death', 'rout', 'victory', 'ramImpact', 'catapultImpact']) {
    playBattleSound(audio, name, 4);
  }
  assert.deepEqual(calls.map((c) => c[0]), ['melee', 'shot', 'death', 'rout', 'victory', 'ramImpact', 'catapultImpact']);
  assert.deepEqual(calls[0], ['melee', 4]);
  assert.deepEqual(calls[4], ['victory']);
});
