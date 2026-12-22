// Test helper (not a test): the real `locales/<lang>/*.ftl` through the pure i18n core, for node tests of views.
import { readdirSync, readFileSync } from 'node:fs';
import { createI18n, sourcesFromGlob } from './core.ts';

export const localesDir = new URL('../../../../locales/', import.meta.url);

export function localeSources() {
  const glob = {};
  for (const lang of readdirSync(localesDir)) {
    for (const f of readdirSync(new URL(`${lang}/`, localesDir)).filter((n) => n.endsWith('.ftl'))) {
      glob[`locales/${lang}/${f}`] = readFileSync(new URL(`${lang}/${f}`, localesDir), 'utf8');
    }
  }
  return sourcesFromGlob(glob);
}

export function translator(language = 'pl') {
  const i18n = createI18n(localeSources(), language);
  return (key, args) => i18n.t(key, args);
}
