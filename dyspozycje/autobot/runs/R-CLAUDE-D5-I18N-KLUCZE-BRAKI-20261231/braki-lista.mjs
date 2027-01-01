// Generuje pełną listę kluczy obecnych w locales/en, a brakujących w locales/pl (K1, obie strony: też pl-tylko).
// Uruchomienie z korzenia repo: node dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/braki-lista.mjs
// Parser i reguły są te same, co w src-tauri/frontend-v2/tools/i18n-parity.test.mjs (import poniżej).
// Import modułu testowego uruchamia jego testy (node:test) na stdout; wynik zapisywany jest do pliku.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readLocales, parseLocale } from '../../../../src-tauri/frontend-v2/tools/i18n-parity.test.mjs';

const root = fileURLToPath(new URL('../../../../locales/', import.meta.url));
const files = readLocales(root);
const pl = parseLocale(files.pl);
const en = parseLocale(files.en);

const onlyEn = [...en.entries.keys()].filter((k) => !pl.entries.has(k));
const onlyPl = [...pl.entries.keys()].filter((k) => !en.entries.has(k));
const fmt = (lang, parsed, k) => {
  const e = parsed.entries.get(k);
  return `locales/${lang}/${e.file}:${e.line} ${k}`;
};

const out = [
  `# klucze tylko w en (locales/en -> brak w locales/pl): ${onlyEn.length}`,
  ...onlyEn.map((k) => fmt('en', en, k)),
  `# klucze tylko w pl (locales/pl -> brak w locales/en): ${onlyPl.length}`,
  ...onlyPl.map((k) => fmt('pl', pl, k)),
  '',
];
const target = fileURLToPath(new URL('./braki-lista.txt', import.meta.url));
writeFileSync(target, out.join('\n'));
