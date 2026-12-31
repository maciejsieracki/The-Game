// R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (round 2): the battle sound module is run through a fake AudioContext that
// records every node, parameter event and start/stop time. The module is bundled from its TypeScript source with esbuild.
// Numbers checked here are the ones of the web battle (gra/src/battle/battleScene.ts @07d2fbd72), see the comments.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'battle-audio-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

await build({
  entryPoints: [join(here, 'battleAudio.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: join(out, 'battleAudio.mjs'),
  logLevel: 'silent',
});
const mod = await import(pathToFileURL(join(out, 'battleAudio.mjs')).href);
const { BattleAudio, isMuteKeyPress, ambientFlavour, MASTER_GAIN, AMBIENT_GAIN } = mod;

class Param {
  constructor(value = 0) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(value, time) {
    this.events.push({ kind: 'set', value, time });
    return this;
  }
  exponentialRampToValueAtTime(value, time) {
    this.events.push({ kind: 'ramp', value, time });
    return this;
  }
}

class Node {
  constructor(ctx) {
    this.ctx = ctx;
    this.connections = [];
    this.disconnected = false;
  }
  connect(dest) {
    this.connections.push(dest);
    return dest;
  }
  disconnect() {
    this.connections = [];
    this.disconnected = true;
  }
}

class Gain extends Node {
  constructor(ctx) {
    super(ctx);
    this.gain = new Param(1);
  }
}

class Oscillator extends Node {
  constructor(ctx) {
    super(ctx);
    this.type = 'sine';
    this.frequency = new Param(0);
    this.detune = new Param(0);
    this.starts = [];
    this.stops = [];
  }
  start(when) {
    this.starts.push(when);
  }
  stop(when = 0) {
    this.stops.push(when);
  }
}

class Biquad extends Node {
  constructor(ctx) {
    super(ctx);
    this.type = 'allpass';
    this.frequency = new Param(0);
    this.Q = new Param(1);
  }
}

class BufferSource extends Node {
  constructor(ctx) {
    super(ctx);
    this.buffer = null;
    this.starts = [];
    this.stops = [];
  }
  start(when) {
    this.starts.push(when);
  }
  stop(when) {
    this.stops.push(when);
  }
}

class FakeContext {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.state = 'running';
    this.destination = new Node(this);
    this.gains = [];
    this.oscillators = [];
    this.filters = [];
    this.sources = [];
    this.buffers = [];
    this.delays = [];
    this.closed = false;
    this.resumed = 0;
  }
  createGain() {
    const g = new Gain(this);
    this.gains.push(g);
    return g;
  }
  createOscillator() {
    const o = new Oscillator(this);
    this.oscillators.push(o);
    return o;
  }
  createBiquadFilter() {
    const f = new Biquad(this);
    this.filters.push(f);
    return f;
  }
  createBufferSource() {
    const s = new BufferSource(this);
    this.sources.push(s);
    return s;
  }
  createBuffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    const buf = { sampleRate, length, getChannelData: () => data };
    this.buffers.push(buf);
    return buf;
  }
  createDelay() {
    const d = new Node(this);
    d.delayTime = new Param(0);
    this.delays.push(d);
    return d;
  }
  resume() {
    this.resumed += 1;
  }
  close() {
    this.closed = true;
  }
}

/** Builds a module whose random source returns `r` and whose clock is `clock.now` (ms). */
function make({ ctx = new FakeContext(), r = 0.5, clock = { now: 0 }, terrain, intervals = [] } = {}) {
  const audio = new BattleAudio({
    createContext: () => ctx,
    now: () => clock.now,
    random: () => r,
    terrain,
    setInterval: (fn, ms) => {
      const handle = { fn, ms, cleared: false };
      intervals.push(handle);
      return handle;
    },
    clearInterval: (handle) => {
      handle.cleared = true;
    },
  });
  return { audio, ctx, clock, intervals };
}

const press = (over = {}) => ({ key: 'm', ctrlKey: false, metaKey: false, altKey: false, editableTarget: false, ...over });

test('the M key is taken only without Ctrl, Meta, Alt and outside text fields', () => {
  assert.equal(isMuteKeyPress(press({ key: 'm' })), true);
  assert.equal(isMuteKeyPress(press({ key: 'M' })), true);
  assert.equal(isMuteKeyPress(press({ key: 'n' })), false);
  assert.equal(isMuteKeyPress(press({ ctrlKey: true })), false);
  assert.equal(isMuteKeyPress(press({ metaKey: true })), false);
  assert.equal(isMuteKeyPress(press({ altKey: true })), false);
  assert.equal(isMuteKeyPress(press({ editableTarget: true })), false);
});

test('one M press mutes SFX and music together and the next press turns both back on', () => {
  const { audio, ctx } = make();
  audio.onGesture();
  assert.equal(audio.handleKey(press()), true);
  assert.equal(audio.audioMuted, true);
  assert.equal(ctx.gains[0].gain.value, 0, 'master bus is silent');
  assert.equal(ctx.gains[1].gain.value, 0, 'ambient bus is silent');
  assert.equal(audio.handleKey(press({ key: 'M' })), true);
  assert.equal(audio.audioMuted, false);
  assert.equal(ctx.gains[0].gain.value, MASTER_GAIN);
  assert.equal(ctx.gains[1].gain.value, AMBIENT_GAIN);
  assert.equal(MASTER_GAIN, 0.25);
  assert.equal(AMBIENT_GAIN, 0.05);
});

test('a key the battle does not take is ignored and changes nothing', () => {
  const { audio, ctx } = make();
  audio.onGesture();
  assert.equal(audio.handleKey(press({ ctrlKey: true })), false);
  assert.equal(audio.audioMuted, false);
  assert.equal(ctx.gains[0].gain.value, MASTER_GAIN);
});

test('no AudioContext means no sound and no exception', () => {
  const audio = new BattleAudio({ createContext: () => null, now: () => 0, random: () => 0.5, setInterval: () => ({}), clearInterval: () => {} });
  audio.onGesture();
  assert.equal(audio.handleKey(press()), true);
  audio.sfxMelee(1);
  audio.sfxShot(1);
  audio.sfxDeath(1);
  audio.sfxRout(1);
  audio.sfxVictory();
  audio.sfxRamImpact();
  audio.sfxCatapultImpact();
  audio.teardown();
});

test('the context is created once, on the first gesture, and resumed when suspended', () => {
  let made = 0;
  const ctx = new FakeContext();
  ctx.state = 'suspended';
  const audio = new BattleAudio({
    createContext: () => {
      made += 1;
      return ctx;
    },
    now: () => 0,
    random: () => 0.5,
    setInterval: () => ({}),
    clearInterval: () => {},
  });
  assert.equal(made, 0, 'no context before the first gesture');
  audio.onGesture();
  audio.handleKey(press());
  audio.toggleSfx();
  assert.equal(made, 1);
  assert.ok(ctx.resumed >= 1);
});

test('the ambient bed starts once per battle, with two timers for the chord and the melody', () => {
  const intervals = [];
  const { audio, ctx } = make({ intervals, terrain: 'gory' });
  audio.onGesture();
  audio.onGesture();
  audio.startAmbient();
  assert.equal(intervals.length, 2, 'one chord timer and one melody timer');
  assert.deepEqual(intervals.map((i) => i.ms), [5500, 2200], 'hills: 5.5 s chords, 2.2 s melody');
  assert.ok(ctx.oscillators.length >= 3, 'chord oscillators were started');
});

test('the terrain picks the ambient flavour as in the web', () => {
  assert.deepEqual(
    { rootMidi: 43, chordMs: 7000, melodyMs: 2800 },
    (({ rootMidi, chordMs, melodyMs }) => ({ rootMidi, chordMs, melodyMs }))(ambientFlavour('Las')),
  );
  assert.equal(ambientFlavour('pustynia').rootMidi, 46);
  assert.equal(ambientFlavour('').rootMidi, 45);
});

test('melee clash: three partials at 2100, 3100 and 4500 Hz plus a high-pass noise transient', () => {
  const { audio, ctx } = make({ r: 0.5 });
  audio.toggleMusic();
  audio.sfxMelee(1);
  const partials = ctx.oscillators.slice(0, 3);
  assert.deepEqual(partials.map((o) => o.frequency.value), [2100, 3100, 4500]);
  assert.deepEqual(partials.map((o) => o.type), ['triangle', 'sine', 'sine']);
  assert.equal(ctx.filters[0].type, 'highpass');
  assert.equal(ctx.filters[0].frequency.value, 3000);
  assert.equal(ctx.sources.length, 1);
});

test('melee is throttled to one per 40 ms', () => {
  const { audio, ctx, clock } = make();
  audio.toggleMusic();
  audio.sfxMelee(1);
  clock.now = 39;
  audio.sfxMelee(1);
  assert.equal(ctx.oscillators.length, 3, 'second clash inside 40 ms is dropped');
  clock.now = 40;
  audio.sfxMelee(1);
  assert.equal(ctx.oscillators.length, 6);
});

test('at speed 16 and more the clashes are thinned to 18 per cent (the draw decides)', () => {
  const { audio, ctx } = make({ r: 0.5 });
  audio.toggleMusic();
  audio.sfxMelee(16);
  assert.equal(ctx.oscillators.length, 0, 'draw 0.5 > 0.18 is dropped');
  const low = make({ r: 0.1 });
  low.audio.toggleMusic();
  low.audio.sfxMelee(16);
  assert.equal(low.ctx.oscillators.length, 3, 'draw 0.1 <= 0.18 passes');
});

test('shot: whistle from 1900 Hz sweeping to 650 Hz, with a 2300 to 1500 Hz bandpass noise layer', () => {
  const { audio, ctx } = make({ r: 0.5 });
  audio.toggleMusic();
  audio.sfxShot(1);
  const osc = ctx.oscillators[0];
  assert.equal(osc.type, 'sine');
  assert.equal(osc.frequency.events[0].value, 1900);
  const sweep = osc.frequency.events.find((e) => e.kind === 'ramp');
  assert.equal(sweep.value, 650);
  const bp = ctx.filters[0];
  assert.equal(bp.type, 'bandpass');
  assert.equal(bp.Q.value, 3);
  assert.equal(bp.frequency.events[0].value, 2300);
});

test('death: sine dropping to 55 Hz over 0.18 s with a peak of 0.8', () => {
  const { audio, ctx } = make({ r: 0.5 });
  audio.toggleMusic();
  audio.sfxDeath(1);
  const osc = ctx.oscillators[0];
  assert.equal(osc.frequency.events[0].value, 165);
  const drop = osc.frequency.events.find((e) => e.kind === 'ramp' && e.value === 55);
  assert.ok(drop, 'frequency ramps to 55 Hz');
  assert.equal(drop.time, 0.18);
  const body = ctx.gains.find((g) => g.gain.events.some((e) => e.kind === 'ramp' && e.value === 0.8));
  assert.ok(body, 'gain peaks at 0.8');
  assert.ok(body.connections.includes(ctx.gains[0]), 'the thud goes to the master bus');
});

test('rout: sawtooth from about 280 Hz falling to 90 Hz in 0.45 s through a 900 Hz low-pass', () => {
  const { audio, ctx } = make({ r: 0.5 });
  audio.toggleMusic();
  audio.sfxRout(1);
  const osc = ctx.oscillators[0];
  assert.equal(osc.type, 'sawtooth');
  assert.equal(osc.frequency.events[0].value, 295);
  assert.ok(osc.frequency.events.some((e) => e.kind === 'ramp' && e.value === 90 && e.time === 0.45));
  assert.equal(ctx.filters[0].type, 'lowpass');
  assert.equal(ctx.filters[0].frequency.value, 900);
});

test('victory: triangle notes G4, C5, E5 spaced 0.13 s', () => {
  const { audio, ctx } = make();
  audio.toggleMusic();
  audio.sfxVictory();
  const notes = ctx.oscillators.slice(0, 3);
  assert.deepEqual(notes.map((o) => o.frequency.value), [392, 523, 659]);
  assert.deepEqual(notes.map((o) => o.starts[0]), [0, 0.13, 0.26]);
  assert.ok(notes.every((o) => o.type === 'triangle'));
});

test('ram and catapult impacts use the web frequencies: 60 Hz to 28 Hz, 90 Hz to 40 Hz', () => {
  const { audio, ctx } = make();
  audio.toggleMusic();
  audio.sfxRamImpact();
  assert.equal(ctx.oscillators[0].frequency.events[0].value, 60);
  assert.ok(ctx.oscillators[0].frequency.events.some((e) => e.value === 28 && e.time === 0.45));
  assert.equal(ctx.oscillators[1].frequency.value, 820);
  audio.sfxCatapultImpact();
  assert.equal(ctx.oscillators[2].frequency.events[0].value, 90);
  assert.ok(ctx.oscillators[2].frequency.events.some((e) => e.value === 40 && e.time === 0.35));
  assert.equal(ctx.filters.at(-1).frequency.value, 1800);
});

test('muted SFX create no nodes, and the noise buffer is made once', () => {
  const { audio, ctx } = make();
  audio.onGesture();
  audio.toggleSfx();
  const before = ctx.oscillators.length;
  audio.sfxMelee(1);
  audio.sfxShot(1);
  audio.sfxDeath(1);
  audio.sfxRout(1);
  audio.sfxVictory();
  assert.equal(ctx.oscillators.length, before);
  audio.toggleSfx();
  audio.sfxShot(1);
  audio.sfxMelee(1);
  assert.equal(ctx.buffers.length, 1, 'one shared noise buffer');
});

test('teardown stops the bed, clears the timers, closes the context and a new battle gets a new one', () => {
  const intervals = [];
  const first = make({ intervals });
  first.audio.onGesture();
  first.audio.teardown();
  assert.ok(intervals.every((i) => i.cleared), 'timers cleared');
  assert.equal(first.ctx.closed, true, 'context closed');
  assert.equal(first.ctx.gains[0].disconnected, true, 'master bus disconnected');
  const gainsBefore = first.ctx.gains.length;
  first.audio.handleKey(press());
  first.audio.sfxMelee(1);
  assert.equal(first.ctx.gains.length, gainsBefore, 'the old instance makes no nodes after teardown');

  let made = 0;
  const second = new BattleAudio({
    createContext: () => {
      made += 1;
      return new FakeContext();
    },
    now: () => 0,
    random: () => 0.5,
    setInterval: () => ({}),
    clearInterval: () => {},
  });
  second.onGesture();
  assert.equal(made, 1, 'the second battle creates its own context');
});
