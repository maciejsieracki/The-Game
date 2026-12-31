// Locale for numbers, dates and name sorting, derived from the current UI language.
// Pure module, no DOM or Vite dependency, so it can be bundled into the Node harnesses.
// R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231: replaces the fixed 'pl-PL' / 'pl' in views.

/** Locale for EN (British, matching the EN text spelling). */
export const EN_LOCALE = 'en-GB';
/** Locale for PL. */
export const PL_LOCALE = 'pl-PL';

/** Maps the UI language code ('pl', 'en', ...) to a formatting and sorting locale. Unknown language -> EN. */
export function localeForLanguage(language: string): string {
  return language === 'pl' ? PL_LOCALE : EN_LOCALE;
}

/**
 * Where the current UI language comes from. `i18n/index.ts` wires it to the i18n instance at load. Until then (Node tests
 * that bundle this module alone) the language is Polish, the language the web pins were written in.
 */
let languageSource: () => string = () => 'pl';

/** Wired once by `i18n/index.ts`; the source is read on every call, so a language change applies at the next render. */
export function setLocaleLanguageSource(source: () => string): void {
  languageSource = source;
}

/** Locale of the current UI language (number, date and sort formatting). */
export function currentLocale(): string {
  return localeForLanguage(languageSource());
}
