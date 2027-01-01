/**
 * controller/marchSfx.ts — procedural march of the units on the map (topic D2-96).
 *
 * Port of the unit sounds part of `gra/src/audio/muzyka-antyczna.ts` @07d2fbd72 (with `mulberry32`, `rr`
 * and `volCurve` of the same file): the step buffers, the march loop (`startMarch` / `stopMarch`), the single
 * accent (`playMarchAccent`), the volume (`setMarchVolume`) and the mute of a battle (`sfxApplyBattleMute`).
 * The numbers and the order of the random draws are the ones of the web; `marchSfx.test.mjs` plays both against
 * one fake AudioContext. The module state of the web is the state of an object here, so the context is injected.
 *
 * Every entry point is silent when there is no Web Audio, as in the web.
 */

export interface MarchParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  setTargetAtTime(value: number, time: number, timeConstant: number): unknown;
  cancelScheduledValues(time: number): unknown;
}

export interface MarchNodeLike {
  connect(destination: MarchNodeLike): unknown;
  disconnect(): void;
}

export interface MarchGainLike extends MarchNodeLike {
  gain: MarchParamLike;
}

export interface MarchPannerLike extends MarchNodeLike {
  pan: MarchParamLike;
}

export interface MarchBufferLike {
  copyToChannel(source: Float32Array<ArrayBuffer>, channel: number): void;
}

export interface MarchSourceLike extends MarchNodeLike {
  buffer: MarchBufferLike | null;
  playbackRate: MarchParamLike;
  onended: (() => void) | null;
  start(when: number): void;
}

/** The context as the march uses it. */
export interface MarchContextLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: string;
  readonly destination: MarchNodeLike;
  createGain(): MarchGainLike;
  createStereoPanner(): MarchPannerLike;
  createBufferSource(): MarchSourceLike;
  createBuffer(channels: number, length: number, sampleRate: number): MarchBufferLike;
  resume(): Promise<void> | void;
}

export interface MarchSfxOptions {
  /** Returns the context, or `null` when Web Audio is missing or blocked. */
  createContext: () => MarchContextLike | null;
  /** Random number in [0, 1). */
  random: () => number;
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
}

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return function (): number {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rr(r: Rng, a: number, b: number): number { return a + r() * (b - a); }

/** Perceptual volume curve of all the channels of the web. */
export function volCurve(v: number): number { return Math.pow(Math.max(0, Math.min(1, v)), 1.6); }

/** Step buffers rendered once (`SFX_STEP_POOL`). */
export const SFX_STEP_POOL = 6;
export const MARCH_BEAT_S = 0.46;
export const MARCH_BEAT_JITTER = 0.18;
export const MARCH_LOOKAHEAD = 0.3;
export const MARCH_TICK_MS = 90;
/** Throttle shared by all single accents. */
export const SFX_ACCENT_MIN_GAP = 0.22;
/** Default volume of the channel (`marchVolume`). */
export const DEFAULT_MARCH_VOLUME = 0.35;

/** Overlapping step impulses per beat for a stack of `n` units. */
export function marchImpulsesForVoices(n: number): number {
  const v = Math.max(1, Math.floor(n));
  return Math.min(6, Math.max(1, Math.round(Math.sqrt(v) * 1.6 - 0.6)));
}

/** Gain of one impulse in a beat of `impulses` steps. */
export function marchBeatGain(impulses: number): number {
  return 0.85 / Math.pow(Math.max(1, impulses), 0.4);
}

/** One step: a short noise impulse through two one-pole low-pass filters (`renderKrok`). */
export function renderStep(fs: number, seed: number): Float32Array {
  const rng = mulberry32(seed);
  const dur = rr(rng, 0.05, 0.09);
  const len = Math.max(1, Math.floor(fs * dur));
  const out = new Float32Array(len);
  const fc = rr(rng, 150, 380);
  const k = 1 - Math.exp((-2 * Math.PI * fc) / fs);
  const decay = rr(rng, 13, 20);
  const attack = 0.003;
  let lp = 0, lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / fs;
    const env = Math.exp(-t * decay) * Math.min(1, t / attack);
    const w = rng() * 2 - 1;
    lp += k * (w - lp);
    lp2 += k * (lp - lp2);
    out[i] = lp2 * env;
  }
  let peak = 0.0001;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i] as number));
  const norm = 1 / peak;
  for (let i = 0; i < len; i++) out[i] = (out[i] as number) * norm;
  return out;
}

export class MarchSfx {
  private readonly options: MarchSfxOptions;
  private ctx: MarchContextLike | null = null;
  private out: MarchGainLike | null = null;
  private loopGain: MarchGainLike | null = null;
  private readonly stepBuffers: MarchBufferLike[] = [];
  private readonly activeSources: MarchSourceLike[] = [];
  private playing = false;
  private voices = 1;
  private volume = DEFAULT_MARCH_VOLUME;
  private timer: unknown = null;
  private nextBeatAt = 0;
  private battleMuted = false;
  private accentLastAt = -Infinity;

  constructor(options: MarchSfxOptions) {
    this.options = options;
  }

  /** `isMarchPlaying`. */
  get isPlaying(): boolean {
    return this.playing;
  }

  /** `ensureSfxGraph`: one context, the graph and the pool of step buffers. */
  private ensureGraph(): { ac: MarchContextLike; out: MarchGainLike; loop: MarchGainLike } | null {
    try {
      if (this.ctx === null) {
        const ctx = this.options.createContext();
        if (!ctx) return null;
        const out = ctx.createGain();
        out.gain.value = this.battleMuted ? 0.0001 : volCurve(this.volume);
        out.connect(ctx.destination);
        const loop = ctx.createGain();
        loop.gain.value = 0.0001;
        loop.connect(out);
        this.ctx = ctx;
        this.out = out;
        this.loopGain = loop;
      }
      if (this.stepBuffers.length === 0) {
        const fs = this.ctx.sampleRate;
        for (let i = 0; i < SFX_STEP_POOL; i++) {
          const mono = renderStep(fs, 90210 + i * 4517);
          const buf = this.ctx.createBuffer(1, mono.length, fs);
          buf.copyToChannel(mono as Float32Array<ArrayBuffer>, 0);
          this.stepBuffers.push(buf);
        }
      }
    } catch {
      return null;
    }
    return this.ctx && this.out && this.loopGain ? { ac: this.ctx, out: this.out, loop: this.loopGain } : null;
  }

  private resume(ac: MarchContextLike, refused: () => void): void {
    if (ac.state !== 'suspended') return;
    const done = ac.resume();
    if (done) done.catch(refused);
  }

  /** `sfxScheduleStep`: one step source into `dest`. */
  private scheduleStep(dest: MarchGainLike, when: number, gain: number, pan: number): void {
    const ac = this.ctx;
    if (!ac || this.stepBuffers.length === 0) return;
    const buf = this.stepBuffers[Math.floor(this.options.random() * this.stepBuffers.length)]!;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.86 + this.options.random() * 0.34;
    const g = ac.createGain();
    g.gain.value = Math.max(0, gain);
    const pn = ac.createStereoPanner();
    pn.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(g);
    g.connect(pn);
    pn.connect(dest);
    this.activeSources.push(src);
    src.onended = () => {
      const i = this.activeSources.indexOf(src);
      if (i >= 0) this.activeSources.splice(i, 1);
      src.disconnect();
      g.disconnect();
      pn.disconnect();
    };
    src.start(Math.max(ac.currentTime + 0.004, when));
  }

  /** `marchScheduleBeat`: `impulses` overlapping steps with a spread in time and in the stereo field. */
  private scheduleBeat(dest: MarchGainLike, when: number, impulses: number): void {
    const baseGain = marchBeatGain(impulses);
    const spread = impulses <= 1 ? 0 : Math.min(0.12, 0.025 + impulses * 0.015);
    for (let i = 0; i < impulses; i++) {
      const t = when + (spread > 0 ? this.options.random() * spread : 0);
      const g = baseGain * (0.75 + this.options.random() * 0.4);
      const pan = (this.options.random() - 0.5) * (impulses <= 1 ? 0.15 : 0.6);
      this.scheduleStep(dest, t, g, pan);
    }
  }

  private tick(): void {
    if (!this.ctx || !this.loopGain || !this.playing) return;
    const horizon = this.ctx.currentTime + MARCH_LOOKAHEAD;
    while (this.nextBeatAt < horizon) {
      this.scheduleBeat(this.loopGain, this.nextBeatAt, marchImpulsesForVoices(this.voices));
      const jitter = 1 + (this.options.random() * 2 - 1) * MARCH_BEAT_JITTER;
      this.nextBeatAt += MARCH_BEAT_S * jitter;
    }
  }

  /** `startMarch`: starts the loop, or only changes the number of voices of a running one. */
  start(voices: number): void {
    const g = this.ensureGraph();
    if (!g) return;
    const { ac, loop } = g;
    this.voices = Math.max(1, Math.floor(voices));
    this.resume(ac, () => { this.playing = false; });
    if (this.playing) return;
    this.playing = true;
    const now = ac.currentTime;
    loop.gain.cancelScheduledValues(now);
    loop.gain.setValueAtTime(0.0001, now);
    loop.gain.linearRampToValueAtTime(1.0, now + 0.06);
    this.nextBeatAt = now + 0.04;
    this.tick();
    this.timer = this.options.setInterval(() => this.tick(), MARCH_TICK_MS);
  }

  /** `stopMarch`: a short fade-out; the steps already scheduled end by themselves. */
  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer !== null) {
      this.options.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.loopGain) {
      const now = this.ctx.currentTime;
      this.loopGain.gain.cancelScheduledValues(now);
      this.loopGain.gain.setValueAtTime(this.loopGain.gain.value, now);
      this.loopGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
    }
  }

  /** `setMarchVolume` (0..1); remembered and not heard while a battle mutes the channel. */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.out && !this.battleMuted) {
      this.out.gain.setTargetAtTime(volCurve(this.volume), this.ctx.currentTime, 0.05);
    }
  }

  /** `playMarchAccent`: one throttled march of a unit that has no animation. */
  accent(voices: number): void {
    if (this.battleMuted) return;
    const g = this.ensureGraph();
    if (!g) return;
    const { ac, out } = g;
    this.resume(ac, () => {});
    const now = ac.currentTime;
    if (now - this.accentLastAt < SFX_ACCENT_MIN_GAP) return;
    this.accentLastAt = now;
    this.scheduleBeat(out, now, Math.min(4, marchImpulsesForVoices(voices)));
  }

  /** `sfxApplyBattleMute`: the whole channel is silent while a battle covers the map. */
  setBattleMute(muted: boolean): void {
    if (muted === this.battleMuted) return;
    this.battleMuted = muted;
    if (!this.ctx || !this.out) return;
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setValueAtTime(this.out.gain.value, now);
    this.out.gain.linearRampToValueAtTime(muted ? 0.0001 : volCurve(this.volume), now + 0.5);
  }
}
