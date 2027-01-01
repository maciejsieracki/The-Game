/**
 * controller/sfxPrefs.ts — stored volume of the unit sounds (topic D2-96).
 *
 * Port of `gra/src/audio/sfxPrefs.ts` @07d2fbd72: the same key, the same check of the value. Only the volume is
 * stored; the on/off switch lives for one game.
 */
import { DEFAULT_MARCH_VOLUME } from './marchSfx.ts';

export const SFX_PREFS_KEY = 'civ-sfx-prefs-v1';

/** The part of `localStorage` used here. */
export type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** The stored volume 0..1, or the default. */
export function loadSfxVolume(storage: PrefsStorage | null): number {
  try {
    const raw = storage?.getItem(SFX_PREFS_KEY);
    if (!raw) return DEFAULT_MARCH_VOLUME;
    const parsed = JSON.parse(raw) as { volume?: unknown } | null;
    const volume = parsed?.volume;
    return typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : DEFAULT_MARCH_VOLUME;
  } catch {
    return DEFAULT_MARCH_VOLUME;
  }
}

/** Stores the volume; a missing storage is ignored. */
export function saveSfxVolume(storage: PrefsStorage | null, volume: number): void {
  try {
    storage?.setItem(SFX_PREFS_KEY, JSON.stringify({ volume }));
  } catch {
    /* private mode, no storage */
  }
}
