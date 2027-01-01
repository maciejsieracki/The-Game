/**
 * controller/marchAudio.ts — the march of the units in `main` (topic D2-96).
 *
 * The 3D window says when a march starts, ends, and when a unit of another owner has marched
 * (`EVENT_MARCH_AUDIO`, `march_audio.rs`); this module decides what is heard, like `gra/src/main.ts` @07d2fbd72:
 * - `start` plays the loop only while the unit sounds are on (`:31422`);
 * - `stop` ends it (`:43665`, `:44114`, `:9699`);
 * - `accent` plays one throttled march while the unit sounds are on (`:42545`, `:43354`, `:43372`);
 * - a battle mutes the channel (`setMood` -> `sfxApplyBattleMute`), the M key of a battle does not touch it;
 * - the switch and the volume of the unit sounds (`:26336-26351`): switching off stops the march at once, the
 *   volume is stored, the switch is on again in every new game (`:14114`). The port has no menu that calls them yet.
 */
import { EVENT_BATTLE } from './cameraKeys.ts';
import { MarchSfx, type MarchContextLike } from './marchSfx.ts';
import { loadSfxVolume, saveSfxVolume, type PrefsStorage } from './sfxPrefs.ts';
import type { Transport } from './transport.ts';

/** `MARCH_AUDIO_EVENT` in `march_audio.rs`. */
export const EVENT_MARCH_AUDIO = 'map3d://march-audio';

/** `MarchAudioEvent` of `march_audio.rs`; `kind` is its tag. */
export type MarchAudioPayload =
  | { kind: 'start'; voices: number }
  | { kind: 'stop' }
  | { kind: 'accent'; voices: number };

/** The settings of the unit sounds, as the pause menu of the web reads and writes them. */
export interface MarchAudioControls {
  getSfxEnabled(): boolean;
  setSfxEnabled(enabled: boolean): void;
  getSfxVolume(): number;
  setSfxVolume(volume: number): void;
  /** A new or a loaded game: the switch is on again, the march of the old game is over. */
  newGame(): void;
}

/** What the module needs from the page; the browser's by default. */
export interface MarchAudioEnv {
  /** Returns the context, or `null` when Web Audio is missing or blocked. */
  createContext?: () => MarchContextLike | null;
  /** Random number in [0, 1). */
  random?: () => number;
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (handle: unknown) => void;
  /** Where the volume is stored; `localStorage` by default. */
  storage?: PrefsStorage | null;
}

/** `new AudioContext()` of the page; `null` when there is none. */
function pageAudioContext(): MarchContextLike | null {
  const g = globalThis as unknown as {
    AudioContext?: new () => MarchContextLike;
    webkitAudioContext?: new () => MarchContextLike;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  return Ctor ? new Ctor() : null;
}

function pageStorage(): PrefsStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Call once per window. */
export function attachMarchAudio(transport: Pick<Transport, 'listen'>, env: MarchAudioEnv = {}): MarchAudioControls {
  const storage = env.storage === undefined ? pageStorage() : env.storage;
  const sfx = new MarchSfx({
    createContext: env.createContext ?? pageAudioContext,
    random: env.random ?? Math.random,
    setInterval: env.setInterval ?? ((fn, ms) => globalThis.setInterval(fn, ms)),
    clearInterval: env.clearInterval ?? ((handle) => globalThis.clearInterval(handle as number)),
  });
  let enabled = true;
  let volume = loadSfxVolume(storage);
  sfx.setVolume(volume);

  transport.listen<MarchAudioPayload>(EVENT_MARCH_AUDIO, (payload) => {
    if (payload.kind === 'stop') sfx.stop();
    else if (!enabled) return;
    else if (payload.kind === 'start') sfx.start(payload.voices);
    else sfx.accent(payload.voices);
  }).catch(() => {});

  transport.listen<boolean>(EVENT_BATTLE, (open) => sfx.setBattleMute(open)).catch(() => {});

  return {
    getSfxEnabled: () => enabled,
    setSfxEnabled(on) {
      enabled = on;
      saveSfxVolume(storage, volume);
      if (!on) sfx.stop();
    },
    getSfxVolume: () => volume,
    setSfxVolume(v) {
      volume = v;
      saveSfxVolume(storage, volume);
      sfx.setVolume(v);
    },
    newGame() {
      enabled = true;
      sfx.stop();
    },
  };
}
