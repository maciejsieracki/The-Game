/**
 * controller/battleAudio.ts — battle sounds and the M key in `main`
 * (topic D2-81, round 3).
 *
 * The synthesis is `battlePanels/battleAudio.ts` (the audio block of the web battle, `battleScene.ts` @07d2fbd72).
 * The map window sends the sound calls of the battle, its M key and the presses of the map window and of the battle
 * panels as `EVENT_BATTLE_AUDIO` (`battle_audio.rs`);
 * this module owns the AudioContext of the battle in `main`:
 * - a battle opens (`EVENT_BATTLE` true): a new `BattleAudio`, its context is created on the first gesture;
 * - a `gesture` event (a press in the map window or on the panels) is a gesture like one of `main`: the player
 *   fights there, so `main` may get none of its own;
 * - a gesture of `main` (pointer or key, capture) creates the context and starts the bed (`_onAudioGesture`);
 * - the M key of `main` toggles the sounds and the music (`_onKeyMute`); the M key of the map window arrives as
 *   an event with the same effect;
 * - the map is back (`EVENT_BATTLE` false): the battle audio is torn down and the sounds stop.
 */
import {
  BattleAudio,
  isMuteKeyPress,
  type AudioContextLike,
  type KeyPressLike,
} from '../battlePanels/battleAudio.ts';
import { EVENT_BATTLE } from './cameraKeys.ts';
import type { Transport } from './transport.ts';

/** `BATTLE_AUDIO_EVENT` in `battle_audio.rs`. */
export const EVENT_BATTLE_AUDIO = 'map3d://battle-audio';

/** The sounds of `battle_audio.rs` (`Sound`, camelCase). */
export type BattleSoundName = 'melee' | 'shot' | 'death' | 'rout' | 'victory' | 'ramImpact' | 'catapultImpact';

/** `BattleAudioEvent` of `battle_audio.rs`; `kind` is its tag. */
export type BattleAudioPayload =
  | { kind: 'sound'; sound: BattleSoundName; speedMul: number }
  | { kind: 'mute' }
  | { kind: 'gesture' };

/** Fields that need the letters and arrows themselves (`cameraKeys.ts`, `cityUxKeyboardBlockedTarget`). */
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';

/** The key press as the battle reads it, for a `KeyboardEvent` of this window. */
export function pressOf(event: KeyboardEvent): KeyPressLike {
  const target = event.target as { closest?: (selector: string) => unknown } | null;
  const editableTarget = typeof target?.closest === 'function' && target.closest(EDITABLE) !== null;
  return {
    key: String(event.key),
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    editableTarget,
  };
}

/** Plays one sound of the battle (`battleScene.ts` calls of `_sfx*`, by the name of `battle_audio.rs`). */
export function playBattleSound(audio: BattleAudio, sound: BattleSoundName, speedMul: number): void {
  switch (sound) {
    case 'melee':
      audio.sfxMelee(speedMul);
      break;
    case 'shot':
      audio.sfxShot(speedMul);
      break;
    case 'death':
      audio.sfxDeath(speedMul);
      break;
    case 'rout':
      audio.sfxRout(speedMul);
      break;
    case 'victory':
      audio.sfxVictory();
      break;
    case 'ramImpact':
      audio.sfxRamImpact();
      break;
    case 'catapultImpact':
      audio.sfxCatapultImpact();
      break;
  }
}

/** What the module needs from the page; the browser's by default. */
export interface BattleAudioEnv {
  /** Where the gestures and the M key are listened for: `window` by default. */
  target?: Pick<EventTarget, 'addEventListener'>;
  /** Returns the context, or `null` when Web Audio is missing or blocked. */
  createContext?: () => AudioContextLike | null;
  /** Wall clock in milliseconds. */
  now?: () => number;
  /** Random number in [0, 1). */
  random?: () => number;
  /** Timers of the ambient bed; the page's by default. */
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (handle: unknown) => void;
}

/** `new AudioContext()` of the page; `null` when there is none (the battle stays silent, as in the web). */
function pageAudioContext(): AudioContextLike | null {
  const g = globalThis as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  return Ctor ? new Ctor() : null;
}

/**
 * Call once per window. A battle creates its own `BattleAudio` and tears it down at its end; the events of a
 * battle that is not open are ignored.
 */
export function attachBattleAudio(transport: Pick<Transport, 'listen'>, env: BattleAudioEnv = {}): void {
  const target = env.target ?? window;
  const options = {
    createContext: env.createContext ?? pageAudioContext,
    now: env.now ?? (() => performance.now()),
    random: env.random ?? Math.random,
    setInterval: env.setInterval,
    clearInterval: env.clearInterval,
  };
  let audio: BattleAudio | null = null;

  const endBattleAudio = (): void => {
    audio?.teardown();
    audio = null;
  };

  transport.listen<boolean>(EVENT_BATTLE, (open) => {
    // A new battle never shares the context of the last one.
    endBattleAudio();
    if (open) audio = new BattleAudio(options);
  }).catch(() => {});

  transport.listen<BattleAudioPayload>(EVENT_BATTLE_AUDIO, (payload) => {
    if (!audio) return;
    if (payload.kind === 'gesture') {
      audio.onGesture();
    } else if (payload.kind === 'mute') {
      audio.handleKey({ key: 'm', ctrlKey: false, metaKey: false, altKey: false, editableTarget: false });
    } else {
      playBattleSound(audio, payload.sound, payload.speedMul);
    }
  }).catch(() => {});

  // `_onAudioGesture` (`battleScene.ts:10991`): the first click or key creates the context and starts the bed.
  const gesture = (): void => {
    audio?.onGesture();
  };
  target.addEventListener('pointerdown', gesture, true);
  target.addEventListener('keydown', gesture, true);

  // `_onKeyMute` (`battleScene.ts:10936`): one press toggles the sounds and the music; a held key does not repeat.
  target.addEventListener('keydown', (raw) => {
    const event = raw as KeyboardEvent;
    if (!audio || event.repeat) return;
    const press = pressOf(event);
    if (!isMuteKeyPress(press)) return;
    event.preventDefault();
    audio.handleKey(press);
  });
}
