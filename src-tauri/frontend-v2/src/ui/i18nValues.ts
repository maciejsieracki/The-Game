// Fixed Polish values that the logic compares (titles, tiers, eras) and that are translated only when drawn.
// The overlay gate maps `valueLabel(x)` back to `x`; in PL the result equals the input.
import { t } from '../i18n';

const KEYS: Readonly<Record<string, string>> = {
  'Wódz': 'val-chief',
  'Generał': 'val-general',
  'Wojna': 'val-war',
  'Wrogi': 'val-hostile',
  'Neutralny': 'val-neutral',
  'Przyjazny': 'val-friendly',
  'Sojusz': 'val-alliance',
  'Kamień': 'val-stone',
  'Brąz': 'val-bronze',
  'Żelazo': 'val-iron',
};

/** Translated label of a known internal value; anything else is returned unchanged. */
export function valueLabel(value: string | undefined): string {
  const key = KEYS[value ?? ''];
  return key ? t(key) : (value as string);
}
