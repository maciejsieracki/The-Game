// K4 w DOM (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224): świadome odstępstwa tekstu od webu z `i18n-web-divergence.json`
// (rodzaje „nazwa-z-kodu” i pozostałe nie-plural, pl) są zamieniane w tekście portu na `webValue`, tak jak w
// run-repin-ui2e.mjs i w bramkach bajtowych (i18n-overlay.mjs). Odmiana liczebnika (plural) jest obsługiwana osobno
// przez plural-variants.mjs; ta funkcja działa po niej. Zamienia się tylko zadeklarowane pary.
import { readFileSync } from 'node:fs';
import { expandDivergence } from '../i18n-overlay.mjs';

/**
 * `{" "}` w zapisie Fluent (koniec wartości, np. stopka „Grupy …:{" "}”) to w renderowanym DOM zwykła spacja. Wpisy
 * odstępstw są zapisane w formie źródłowej Fluent, więc przed dopasowaniem do DOM zamieniamy ją na spację (B2, runda 2:
 * spacja na końcu wartości nie jest już wyjątkiem poza mechanizmem odstępstw).
 */
const asRendered = (s) => s.replaceAll('{" "}', ' ');
const ENTRIES = JSON.parse(readFileSync(new URL('../i18n-web-divergence.json', import.meta.url), 'utf8'))
  .entries.filter((e) => e.lang === 'pl' && e.kind !== 'plural')
  .map((e) => ({ ...e, value: asRendered(e.value), webValue: asRendered(e.webValue) }));

/** Tekst portu po zamianie zadeklarowanych odstępstw na `webValue` (zmienne Fluent dopasowują dowolny tekst). */
export const k4DomText = (text) => expandDivergence(text, ENTRIES).out;
