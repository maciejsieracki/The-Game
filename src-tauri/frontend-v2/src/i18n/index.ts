// Frontend i18n entry: same locales/<lang>/*.ftl files as the Rust side (ECHO E2), loaded via Vite ?raw.
import { createI18n, LANGUAGE_CHANGED_EVENT, sourcesFromGlob } from './core.ts';
import type { MessageArgs } from './core.ts';

export { DEFAULT_LANGUAGE, LANGUAGE_CHANGED_EVENT } from './core.ts';
export type { I18n, MessageArgs } from './core.ts';

const glob = import.meta.glob('../../../../locales/*/*.ftl', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

// Texts of the port that are not in the shared `locales/` yet (R-CLAUDE-R3D-D2-BITWA-PANELE-20261224).
const portGlob = import.meta.glob('./locales/*/*.ftl', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function systemLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
}

const i18n = createI18n(sourcesFromGlob({ ...glob, ...portGlob }), systemLanguages());

export const t = (key: string, args?: MessageArgs): string => i18n.t(key, args);
export const tryT = (key: string, args?: MessageArgs): string | undefined => i18n.tryT(key, args);
export const getLanguage = (): string => i18n.language;
export const availableLanguages = (): string[] => i18n.available();
export const onLanguageChange = i18n.onLanguageChange;

/** Switches language (negotiated, EN fallback) and notifies views via `civ:language-changed` on `window`. */
export function setLanguage(requested: string | readonly string[]): string {
  const before = i18n.language;
  const next = i18n.setLanguage(requested);
  if (next !== before && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LANGUAGE_CHANGED_EVENT, { detail: { language: next } }));
  }
  return next;
}
