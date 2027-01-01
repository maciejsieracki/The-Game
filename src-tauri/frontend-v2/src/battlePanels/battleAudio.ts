/**
 * battlePanels/battleAudio.ts — procedural battle sound (no files) and the M key of the battle.
 * (topic D2-81, round 2.)
 *
 * Port of the audio block of the web battle (`gra/src/battle/battleScene.ts` @07d2fbd72): `_onKeyMute` (`:10936`),
 * the toggles (`:10951-10965`), the gains (`:10975-10989`), `_ensureAudio` (`:10997`), the synthesis of the sounds
 * (`_sfxMelee` `:11043`, `_sfxShot` `:11080`, `_sfxDeath` `:11116`, `_sfxRout` `:11134`, `_sfxVictory` `:11153`,
 * `_sfxRamImpact` `:7366`, `_sfxCatapultImpact` `:7608`), the ambient bed (`_startAmbient` `:11176`) and the teardown
 * (`_teardownAudio`, `:11268`).
 *
 * Every entry point is guarded: a missing AudioContext (no Web Audio, blocked autoplay) makes all calls silent
 * no-ops, as in the web. The context is injected, so tests can pass a fake that records the nodes.
 *
 * Not in this module: the battle events that call the sounds. They reach the page from the Rust side and are
 * consumed by `controller/battleAudio.ts`, attached in `main.ts`, which owns the context lifecycle and the M key
 * of the `main` window. The 3D window forwards its M key to `main` as a `mute` event.
 */

/** Minimal shape of the Web Audio objects used here (the subset of the DOM types the synthesis touches). */
export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  exponentialRampToValueAtTime(value: number, time: number): unknown;
}

export interface AudioNodeLike {
  connect(destination: AudioNodeLike): AudioNodeLike;
  disconnect(): void;
}

export interface GainNodeLike extends AudioNodeLike {
  gain: AudioParamLike;
}

export interface OscillatorLike extends AudioNodeLike {
  type: string;
  frequency: AudioParamLike;
  detune: AudioParamLike;
  start(when: number): void;
  stop(when: number): void;
}

export interface BiquadLike extends AudioNodeLike {
  type: string;
  frequency: AudioParamLike;
  Q: AudioParamLike;
}

export interface BufferSourceLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  start(when: number): void;
  stop(when: number): void;
}

export interface AudioBufferLike {
  sampleRate: number;
  getChannelData(channel: number): Float32Array;
}

export interface DelayLike extends AudioNodeLike {
  delayTime: AudioParamLike;
}

/** The context as the synthesis uses it. */
export interface AudioContextLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: string;
  readonly destination: AudioNodeLike;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorLike;
  createBiquadFilter(): BiquadLike;
  createBufferSource(): BufferSourceLike;
  createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike;
  createDelay(maxDelayTime: number): DelayLike;
  resume(): Promise<void> | void;
  close(): Promise<void> | void;
}

/** A key press as the battle sees it (`KeyboardEvent` reduced to what the filter reads). */
export interface KeyPressLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  /** `isEditableTarget(e.target)`: a text field or a select has the focus. */
  editableTarget: boolean;
}

/** `battleScene.ts:10937-10940`: the M key, without Ctrl, Meta or Alt, and not while a text field has the focus. */
export function isMuteKeyPress(press: KeyPressLike): boolean {
  if (press.key !== 'm' && press.key !== 'M') return false;
  if (press.editableTarget) return false;
  return !(press.ctrlKey || press.metaKey || press.altKey);
}

/** Gains of the buses (`_applyAudioGains`, `:10975`). */
export const MASTER_GAIN = 0.25;
export const AMBIENT_GAIN = 0.05;

/** Speed multiplier from which the thinning of the sounds starts (`this.speedMul >= 16`). */
export const THIN_FROM_SPEED = 16;

/** Random source and clock, injected for the tests. */
export interface BattleAudioOptions {
  /** Returns the context, or `null` when Web Audio is missing or blocked. */
  createContext: () => AudioContextLike | null;
  /** Wall clock in milliseconds (`performance.now()` in the browser). */
  now: () => number;
  /** Random number in [0, 1). */
  random: () => number;
  /** Terrain string of the battle, used only for the ambient flavour (`this.terrain`). */
  terrain?: string;
  /** Timers, injected so the tests can run the ambient without waiting. */
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (handle: unknown) => void;
}

/** Ambient flavour chosen by the terrain (`_startAmbient`, `:11185-11195`). */
interface AmbientFlavour {
  rootMidi: number;
  chordMs: number;
  melodyMs: number;
  pentaSteps: readonly number[];
  chordSteps: readonly number[];
}

export function ambientFlavour(terrain: string): AmbientFlavour {
  const ter = terrain.toLowerCase();
  if (/(las|forest|bagno|swamp)/.test(ter)) {
    return { rootMidi: 43, chordMs: 7000, melodyMs: 2800, pentaSteps: [0, 2, 5, 7, 9, 12, 14], chordSteps: [0, 4, 7] };
  }
  if (/(gor|hill|wzg|mount)/.test(ter)) {
    return { rootMidi: 48, chordMs: 5500, melodyMs: 2200, pentaSteps: [0, 2, 4, 7, 9, 12, 16], chordSteps: [0, 4, 7] };
  }
  if (/(pust|desert|step|plain|rownin)/.test(ter)) {
    return { rootMidi: 46, chordMs: 6500, melodyMs: 2600, pentaSteps: [0, 2, 4, 7, 11, 12, 14], chordSteps: [0, 7, 12] };
  }
  return { rootMidi: 45, chordMs: 6200, melodyMs: 2500, pentaSteps: [0, 2, 4, 7, 9, 12, 14], chordSteps: [0, 3, 7] };
}

function midiToHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/** Owns one AudioContext and its buses for a battle; created on the first gesture, torn down at the end. */
export class BattleAudio {
  private readonly options: BattleAudioOptions;
  private ac: AudioContextLike | null = null;
  private acTried = false;
  private masterGain: GainNodeLike | null = null;
  private ambGain: GainNodeLike | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private audioStarted = false;
  private noise: AudioBufferLike | null = null;
  private lastHitAt = -Infinity;
  private lastShotAt = -Infinity;
  private ambTimers: unknown[] = [];
  private ambNodes: Array<() => void> = [];

  constructor(options: BattleAudioOptions) {
    this.options = options;
  }

  /** `_audioMuted`: both buses are off (the HUD text reads "off"). */
  get audioMuted(): boolean {
    return this.sfxMuted && this.musicMuted;
  }

  get sfxIsMuted(): boolean {
    return this.sfxMuted;
  }

  get musicIsMuted(): boolean {
    return this.musicMuted;
  }

  /** `_onKeyMute` (`:10936`): one press toggles SFX and music together. Returns true when the key was taken. */
  handleKey(press: KeyPressLike): boolean {
    if (!isMuteKeyPress(press)) return false;
    this.ensureAudio();
    const next = !(this.sfxMuted && this.musicMuted);
    this.sfxMuted = next;
    this.musicMuted = next;
    if (!this.musicMuted) this.startAmbient();
    this.applyGains();
    return true;
  }

  /** `_toggleSfx` (`:10951`): the Efekty switch of the settings popup. */
  toggleSfx(): void {
    this.ensureAudio();
    this.sfxMuted = !this.sfxMuted;
    this.applyGains();
  }

  /** `_toggleMusic` (`:10957`): the Muzyka switch of the settings popup. */
  toggleMusic(): void {
    this.ensureAudio();
    this.musicMuted = !this.musicMuted;
    if (!this.musicMuted) this.startAmbient();
    this.applyGains();
  }

  /** `_onAudioGesture` (`:10991`): the first click or key of the battle creates the context and starts the bed. */
  onGesture(): void {
    this.ensureAudio();
    this.startAmbient();
  }

  /** `_applyAudioGains` (`:10975`) without the HUD text. */
  private applyGains(): void {
    try {
      if (this.masterGain) this.masterGain.gain.value = this.sfxMuted ? 0 : MASTER_GAIN;
      if (this.ambGain) this.ambGain.gain.value = this.musicMuted ? 0 : AMBIENT_GAIN;
    } catch {
      /* no-op, as in the web */
    }
  }

  /** `_ensureAudio` (`:10997`): one context for the battle; a blocked one stays silent. */
  private ensureAudio(): void {
    if (this.ac || this.acTried) {
      try {
        if (this.ac && this.ac.state === 'suspended') void this.ac.resume();
      } catch {
        /* no-op */
      }
      return;
    }
    this.acTried = true;
    try {
      const ac = this.options.createContext();
      if (!ac) return;
      const master = ac.createGain();
      master.gain.value = this.sfxMuted ? 0 : MASTER_GAIN;
      master.connect(ac.destination);
      const amb = ac.createGain();
      amb.gain.value = this.musicMuted ? 0 : AMBIENT_GAIN;
      amb.connect(ac.destination);
      this.ac = ac;
      this.masterGain = master;
      this.ambGain = amb;
      try {
        if (ac.state === 'suspended') void ac.resume();
      } catch {
        /* no-op */
      }
    } catch {
      this.ac = null;
    }
  }

  /** True when the sounds are skipped now (muted, or no context). */
  private sfxOff(): boolean {
    return this.sfxMuted || !this.ac || !this.masterGain;
  }

  /** Cached noise buffer of 0.4 s, shared by the sounds (`_noiseBuf`, `:11025`). */
  private noiseBuf(ac: AudioContextLike): AudioBufferLike {
    if (this.noise && this.noise.sampleRate === ac.sampleRate) return this.noise;
    const len = Math.floor(ac.sampleRate * 0.4);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = this.options.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  /** Thinning of the sounds at high speed: passes with probability `keep` when `speedMul >= 16`. */
  private thinned(speedMul: number, keep: number): boolean {
    return speedMul >= THIN_FROM_SPEED && this.options.random() > keep;
  }

  /** Melee clash (`_sfxMelee`, `:11043`). Called for a blow that is not ranged (`:8812`). */
  sfxMelee(speedMul: number): void {
    if (this.sfxOff()) return;
    const now = this.options.now();
    if (now - this.lastHitAt < 40) return;
    if (this.thinned(speedMul, 0.18)) return;
    this.lastHitAt = now;
    const ac = this.ac!;
    const master = this.masterGain!;
    try {
      const t = ac.currentTime;
      const partials = [2100, 3100, 4500];
      partials.forEach((base, i) => {
        const f = base * (1 + (this.options.random() * 2 - 1) * 0.08);
        const osc = ac.createOscillator();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        const decay = 0.18 + this.options.random() * 0.12;
        const peak = (i === 0 ? 0.2 : 0.12) / (1 + i * 0.2);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + decay + 0.02);
      });
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf(ac);
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3000;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.18, t + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      src.connect(hp).connect(ng).connect(master);
      src.start(t);
      src.stop(t + 0.04);
    } catch {
      /* no-op */
    }
  }

  /** Ranged shot (`_sfxShot`, `:11080`): a whistle that sweeps down, with an airy noise layer. */
  sfxShot(speedMul: number): void {
    if (this.sfxOff()) return;
    const now = this.options.now();
    if (now - this.lastShotAt < 50) return;
    if (this.thinned(speedMul, 0.25)) return;
    this.lastShotAt = now;
    const ac = this.ac!;
    const master = this.masterGain!;
    try {
      const t = ac.currentTime;
      const dur = 0.18 + this.options.random() * 0.04;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      const f0 = 1900 * (1 + (this.options.random() * 2 - 1) * 0.07);
      const f1 = 650 * (1 + (this.options.random() * 2 - 1) * 0.07);
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const og = ac.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(og).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf(ac);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3;
      bp.frequency.setValueAtTime(2300, t);
      bp.frequency.exponentialRampToValueAtTime(1500, t + dur);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(ng).connect(master);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch {
      /* no-op */
    }
  }

  /** Death thud (`_sfxDeath`, `:11116`). */
  sfxDeath(speedMul: number): void {
    if (this.sfxOff()) return;
    if (this.thinned(speedMul, 0.3)) return;
    const ac = this.ac!;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 + this.options.random() * 30, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.8, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    } catch {
      /* no-op */
    }
  }

  /**
   * Rout horn (`_sfxRout`, `:11134`). The web plays it in `_startRout` only outside clone planning
   * (`if (!this._autoBatchPlanning)`, `:9801`). The port has no clone planning: every `Rout` action
   * pushes `RoutSfx` (`rust-port/renderer/src/battle/playback.rs:990`), so every rout plays this horn.
   */
  sfxRout(speedMul: number): void {
    if (this.sfxOff()) return;
    if (this.thinned(speedMul, 0.4)) return;
    const ac = this.ac!;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280 + this.options.random() * 30, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.45);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.45, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(lp).connect(g).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.52);
    } catch {
      /* no-op */
    }
  }

  /** Ram impact on the gate (`_sfxRamImpact`, `:7366`): a heavy boom, a metallic transient and wood crack. */
  sfxRamImpact(): void {
    if (this.sfxOff()) return;
    const ac = this.ac!;
    const master = this.masterGain!;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(60, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.45);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.85, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.52);
      const osc2 = ac.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 820;
      const g2 = ac.createGain();
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(0.28, t + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      const lp2 = ac.createBiquadFilter();
      lp2.type = 'lowpass';
      lp2.frequency.value = 2200;
      osc2.connect(lp2).connect(g2).connect(master);
      osc2.start(t);
      osc2.stop(t + 0.08);
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf(ac);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(ng).connect(master);
      src.start(t);
      src.stop(t + 0.2);
    } catch {
      /* no-op */
    }
  }

  /** Catapult stone on the wall (`_sfxCatapultImpact`, `:7608`): a low boom and a filtered rubble noise. */
  sfxCatapultImpact(): void {
    if (this.sfxOff()) return;
    const ac = this.ac!;
    const master = this.masterGain!;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.35);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.75, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.42);
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf(ac);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.5, t + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      src.connect(lp).connect(ng).connect(master);
      src.start(t);
      src.stop(t + 0.3);
    } catch {
      /* no-op */
    }
  }

  /** Victory fanfare (`_sfxVictory`, `:11153`): G4, C5, E5 with 0.13 s between the notes. */
  sfxVictory(): void {
    if (this.sfxOff()) return;
    const ac = this.ac!;
    try {
      const t0 = ac.currentTime;
      [392, 523, 659].forEach((f, i) => {
        const t = t0 + i * 0.13;
        const osc = ac.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(g).connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } catch {
      /* no-op */
    }
  }

  /**
   * Ambient bed (`_startAmbient`, `:11176`): soft chord swells, a sparse pentatonic melody through a feedback delay.
   * Starts once per battle, after the first gesture, and not while the music is muted.
   */
  startAmbient(): void {
    if (this.audioStarted) return;
    if (!this.ac || !this.ambGain) return;
    this.audioStarted = true;
    const ac = this.ac;
    const amb = this.ambGain;
    const flavour = ambientFlavour(this.options.terrain ?? '');
    const setI = this.options.setInterval ?? ((fn, ms) => setInterval(fn, ms));
    try {
      const delay = ac.createDelay(1.0);
      delay.delayTime.value = 0.38;
      const fb = ac.createGain();
      fb.gain.value = 0.25;
      const wet = ac.createGain();
      wet.gain.value = 0.18;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(amb);
      this.ambNodes.push(() => {
        try {
          delay.disconnect();
          fb.disconnect();
          wet.disconnect();
        } catch {
          /* no-op */
        }
      });

      const playChord = (): void => {
        if (this.musicMuted || !this.ac || !this.ambGain) return;
        try {
          const t = ac.currentTime;
          const atk = 1.5;
          const rel = 3.5;
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 820;
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.1, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + atk + rel);
          lp.connect(g).connect(amb);
          const oscs: OscillatorLike[] = [];
          flavour.chordSteps.forEach((semis, i) => {
            const o = ac.createOscillator();
            o.type = 'sine';
            o.frequency.value = midiToHz(flavour.rootMidi - 12 + semis);
            o.detune.value = (i - 1) * 4;
            o.connect(lp);
            o.start(t);
            o.stop(t + atk + rel + 0.1);
            oscs.push(o);
          });
          this.ambNodes.push(() => {
            try {
              oscs.forEach((o) => o.stop(0));
            } catch {
              /* no-op */
            }
          });
        } catch {
          /* no-op */
        }
      };

      let mStep = 0;
      const playNote = (): void => {
        if (this.musicMuted || !this.ac || !this.ambGain) return;
        try {
          const t = ac.currentTime;
          mStep += (this.options.random() < 0.5 ? 1 : -1) + flavour.pentaSteps.length;
          const semis = flavour.pentaSteps[mStep % flavour.pentaSteps.length] ?? 0;
          const hz = midiToHz(flavour.rootMidi + 12 + semis);
          const osc = ac.createOscillator();
          osc.type = this.options.random() < 0.5 ? 'sine' : 'triangle';
          osc.frequency.value = hz;
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1100;
          const g = ac.createGain();
          const atk = 0.08;
          const rel = 1.4;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.06, t + atk);
          g.gain.exponentialRampToValueAtTime(0.0001, t + atk + rel);
          osc.connect(lp);
          lp.connect(g);
          g.connect(amb);
          g.connect(delay);
          osc.start(t);
          osc.stop(t + atk + rel + 0.05);
        } catch {
          /* no-op */
        }
      };

      playChord();
      this.ambTimers.push(setI(playChord, flavour.chordMs), setI(playNote, flavour.melodyMs));
    } catch {
      /* no-op */
    }
  }

  /**
   * Stops the bed, disconnects the buses and closes the context (`_teardownAudio`, `:11268`). The instance is one
   * battle: a second battle makes a new instance, so it never shares the context of the first one.
   */
  teardown(): void {
    try {
      const clearI = this.options.clearInterval ?? ((h) => clearInterval(h as ReturnType<typeof setInterval>));
      for (const handle of this.ambTimers) {
        try {
          clearI(handle);
        } catch {
          /* no-op */
        }
      }
      this.ambTimers = [];
      for (const stop of this.ambNodes) {
        try {
          stop();
        } catch {
          /* no-op */
        }
      }
      this.ambNodes = [];
      try {
        this.ambGain?.disconnect();
      } catch {
        /* no-op */
      }
      try {
        this.masterGain?.disconnect();
      } catch {
        /* no-op */
      }
      const ac = this.ac;
      this.ac = null;
      this.masterGain = null;
      this.ambGain = null;
      this.audioStarted = false;
      if (ac) {
        try {
          void ac.close();
        } catch {
          /* no-op */
        }
      }
    } catch {
      /* no-op */
    }
  }
}
