// Locale for numbers, dates and name sorting, derived from the current UI language.
// Pure function, no DOM or Vite dependency, so it can be tested under Node.
// R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231: replaces the fixed 'pl-PL' / 'pl' in views.

/** Locale for EN (British, matching the EN text spelling). */
export const EN_LOCALE = 'en-GB';
/** Locale for PL. */
export const PL_LOCALE = 'pl-PL';

/** Maps the UI language code ('pl', 'en', ...) to a formatting and sorting locale. Unknown language -> EN. */
export function localeForLanguage(language: string): string {
  return language === 'pl' ? PL_LOCALE : EN_LOCALE;
}
