/**
 * ui/dataText.ts — translation of Polish DATA strings (catalog `uiParams`) for display
 * (R-CLAUDE-I18N-TEKSTY-UI-A-20261222).
 *
 * The data string is the Polish text and stays the internal value (saved preferences, engine queries,
 * comparisons). Other languages look up `locales/<lang>/data.ftl` in the ACTIVE language only (no EN
 * fallback, otherwise PL would show English); without an entry the data string is shown.
 */

/** Current-language lookup without fallback (`i18n.tryT`). */
export type TryTranslate = (key: string) => string | undefined;

/** Stable Fluent id fragment from a Polish data value: diacritics removed, lower case, `_` separators. */
export function dataSlug(value: string): string {
  return value
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function settingLabelId(setting: string): string {
  return `data-setting-${setting}-label`;
}

export function settingOptionId(setting: string, option: string): string {
  return `data-setting-${setting}-opt-${dataSlug(option)}`;
}

export function settingDescId(setting: string, option: string): string {
  return `data-setting-${setting}-desc-${dataSlug(option)}`;
}

export function dataText(tryT: TryTranslate, id: string, source: string): string {
  return tryT(id) ?? source;
}
