// topic D2-96: the march synthesis of the port against the code of the web. The unit sounds part of
// gra/src/audio/muzyka-antyczna.ts is read from the pin and run next to marchSfx.ts: same fake AudioContext, same
// random draws, same clock. Every node, connection, parameter event, source start and buffer sample must match.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { build, transformSync } from 'esbuild';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'march-sfx-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

await build({
  entryPoints: [join(here, 'marchSfx.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: join(out, 'marchSfx.mjs'),
  logLevel: 'silent',
});
const port = await import(pathToFileURL(join(out, 'marchSfx.mjs')).href);

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const source = execFileSync('git', ['show', `${PIN}:gra/src/audio/muzyka-antyczna.ts`], {
  cwd: here,
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});

/** The text from `from` up to the end of the block that starts at `to` (its closing brace in column 0). */
function section(from, to) {
  const start = source.indexOf(from);
  const last = source.indexOf(to);
  assert.ok(start >= 0 && last >= start, `${from} .. ${to} not in the pin`);
  return source.slice(start, source.indexOf('\n}\n', last) + 3);
}
const line = (re) => {
  const found = source.match(re);
  assert.ok(found, `${re} not in the pin`);
  return found[0];
};

const WEB_CODE = transformSync([
  'type Rng = () => number; type Mood = string;',
  section('function mulberry32(', 'function mulberry32('),
  line(/^function rr\(.*$/m),
  line(/^function volCurve\(.*$/m),
  section('let sfxCtx: AudioContext | null = null;', 'function sfxApplyBattleMute('),
  'return { startMarch, stopMarch, setMarchVolume, playMarchAccent, sfxApplyBattleMute, renderKrok,',
  '  marchImpulsesForVoices, marchBeatGain };',
].join('\n').replace(/^export /gm, ''), { loader: 'ts' }).code;

/** A deterministic random stream. */
function stream(seed) {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

/** A fake AudioContext that writes down what is done to it. */
function fake(log) {
  let ids = 0;
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', buffers: [], sources: [] };
  const param = (node, name, value) => {
    let v = value;
    return {
      get value() { return v; },
      set value(next) { v = next; log.push(['set', node, name, next]); },
      setValueAtTime: (...a) => log.push(['setValueAtTime', node, name, ...a]),
      linearRampToValueAtTime: (...a) => log.push(['linearRamp', node, name, ...a]),
      setTargetAtTime: (...a) => log.push(['setTarget', node, name, ...a]),
      cancelScheduledValues: (...a) => log.push(['cancel', node, name, ...a]),
    };
  };
  const node = (type, extra) => {
    const id = `${type}#${(ids += 1)}`;
    log.push(['create', id]);
    return {
      id,
      connect: (to) => { log.push(['connect', id, to.id]); return to; },
      disconnect: () => log.push(['disconnect', id]),
      ...extra(id),
    };
  };
  ctx.destination = { id: 'destination' };
  ctx.createGain = () => node('gain', (id) => ({ gain: param(id, 'gain', 1) }));
  ctx.createStereoPanner = () => node('panner', (id) => ({ pan: param(id, 'pan', 0) }));
  ctx.createBufferSource = () => {
    const source = node('source', (id) => ({
      playbackRate: param(id, 'rate', 1),
      onended: null,
      start: (when) => log.push(['start', id, when]),
    }));
    let buffer = null;
    Object.defineProperty(source, 'buffer', {
      get: () => buffer,
      set: (b) => { buffer = b; log.push(['buffer', source.id, b.index]); },
    });
    ctx.sources.push(source);
    return source;
  };
  ctx.createBuffer = (channels, length, sampleRate) => {
    const data = new Float32Array(length);
    const buf = { index: ctx.buffers.length, channels, length, sampleRate, data, copyToChannel: (src) => data.set(src) };
    ctx.buffers.push(buf);
    return buf;
  };
  ctx.resume = () => { log.push(['resume']); return Promise.resolve(); };
  return ctx;
}

/** One player of the two, with its context and its timer. */
function player(kind, seed) {
  const log = [];
  const ctx = fake(log);
  const random = stream(seed);
  let tick = null;
  const setInterval = (fn, ms) => { log.push(['setInterval', ms]); tick = fn; return 7; };
  const clearInterval = (handle) => { log.push(['clearInterval', handle]); tick = null; };
  let api;
  if (kind === 'web') {
    const math = Object.create(Math);
    math.random = random;
    const window = { AudioContext: function AudioContext() { return ctx; }, setInterval, clearInterval };
    const web = new Function('window', 'Math', WEB_CODE)(window, math);
    api = {
      start: web.startMarch,
      stop: web.stopMarch,
      setVolume: web.setMarchVolume,
      accent: web.playMarchAccent,
      setBattleMute: (muted) => web.sfxApplyBattleMute(muted ? 'bitwa' : 'mapa'), // i18n-allow: mood values of the web
    };
  } else {
    const sfx = new port.MarchSfx({ createContext: () => ctx, random, setInterval, clearInterval });
    api = {
      start: (v) => sfx.start(v),
      stop: () => sfx.stop(),
      setVolume: (v) => sfx.setVolume(v),
      accent: (v) => sfx.accent(v),
      setBattleMute: (muted) => sfx.setBattleMute(muted),
    };
  }
  return { log, ctx, api, tick: () => tick?.() };
}

/** Runs `script` on both and compares the whole record. */
function compare(script, seed = 12345) {
  const web = player('web', seed);
  const mine = player('port', seed);
  script(web);
  script(mine);
  assert.deepEqual(mine.log, web.log);
  assert.deepEqual(mine.ctx.buffers, web.ctx.buffers.map((b) => ({ ...b, copyToChannel: mine.ctx.buffers[b.index].copyToChannel })));
  return mine;
}

/** The clock runs `seconds` with the march timer firing every 90 ms. */
function run(p, seconds) {
  for (let i = 0; i < Math.round(seconds / 0.09); i += 1) {
    p.ctx.currentTime += 0.09;
    p.tick();
  }
}

test('the six step buffers are the ones of the web, sample by sample', () => {
  const mine = compare((p) => p.api.accent(1));
  assert.equal(mine.ctx.buffers.length, 6);
  for (const b of mine.ctx.buffers) {
    assert.ok(b.length >= 400 && b.length <= 720, `${b.length} samples at 8 kHz = 50..90 ms`);
    assert.ok(b.data.some((x) => Math.abs(Math.abs(x) - 1) < 1e-6), 'normalised to the peak');
  }
});

test('impulses and gain per stack size are the ones of the web', () => {
  const web = new Function('window', 'Math', WEB_CODE)({}, Math);
  for (let n = 1; n <= 60; n += 1) {
    assert.equal(port.marchImpulsesForVoices(n), web.marchImpulsesForVoices(n), `voices ${n}`);
    assert.equal(port.marchBeatGain(port.marchImpulsesForVoices(n)), web.marchBeatGain(web.marchImpulsesForVoices(n)));
  }
  assert.deepEqual([1, 2, 4, 9, 30].map(port.marchImpulsesForVoices), [1, 2, 3, 4, 6]);
});

test('a loop of three units, a change of the voices, a volume change and the stop match the web', () => {
  for (const voices of [1, 3, 12]) {
    const mine = compare((p) => {
      p.api.setVolume(0.35);
      p.api.start(voices);
      run(p, 1.5);
      p.api.setVolume(0.8);
      p.api.start(voices + 5); // already playing: only the number of voices changes
      run(p, 1.5);
      p.api.stop();
      run(p, 0.5);
      p.api.stop();
      p.api.start(voices); // starts again
      run(p, 0.5);
      p.api.stop();
    });
    assert.ok(mine.log.filter((e) => e[0] === 'start').length >= 6, 'steps were scheduled');
  }
});

test('the accents are throttled and capped like in the web, and muted by a battle', () => {
  const mine = compare((p) => {
    p.api.accent(1);
    p.api.accent(1); // within 0.22 s: silent
    p.ctx.currentTime += 0.21;
    p.api.accent(1); // still silent
    p.ctx.currentTime += 0.02;
    p.api.accent(30); // heard, four impulses at most
    p.api.setBattleMute(true);
    p.ctx.currentTime += 1;
    p.api.accent(1); // silent
    p.api.setVolume(0.5); // remembered, not heard
    p.api.start(2); // the loop runs muted
    run(p, 0.6);
    p.api.setBattleMute(true);
    p.api.setBattleMute(false);
    p.api.stop();
    p.ctx.currentTime += 1;
    p.api.accent(1);
  });
  assert.ok(mine.log.some((e) => e[0] === 'linearRamp' && e[3] === 0.0001));
});

test('a battle that starts before the first sound leaves a muted channel', () => {
  compare((p) => {
    p.api.setBattleMute(true);
    p.api.start(2);
    run(p, 0.5);
    p.api.setBattleMute(false);
    p.api.stop();
  });
});

test('the channel: its gain is the perceptual curve, the step filter range and timing constants', () => {
  assert.equal(port.volCurve(port.DEFAULT_MARCH_VOLUME), Math.pow(0.35, 1.6));
  assert.equal(port.MARCH_BEAT_S, 0.46);
  assert.equal(port.MARCH_BEAT_JITTER, 0.18);
  assert.equal(port.MARCH_LOOKAHEAD, 0.3);
  assert.equal(port.MARCH_TICK_MS, 90);
  assert.equal(port.SFX_ACCENT_MIN_GAP, 0.22);
});
