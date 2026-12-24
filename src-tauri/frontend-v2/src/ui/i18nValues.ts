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
  // Text constants shared between modules (the pinned export stays Polish; translated when drawn).
  // Polish plural forms of count words (turn / city / resource).
  'tura': 'val-turn-one',
  'tury': 'val-turn-few',
  'tur': 'val-turn-many',
  'miasto': 'val-city-one',
  'miasta': 'val-city-few',
  'miast': 'val-city-many',
  'budynek': 'val-building-one',
  'budynki': 'val-building-few',
  'budynków': 'val-building-many',
  'surowiec': 'val-resource-one',
  'surowce': 'val-resource-few',
  'surowców': 'val-resource-many',
  'Podatek': 'val-tax',
  'podatek': 'val-tax-acc',
  'podatku': 'val-tax-gen',
  'Buduj': 'val-build',
  'Ulepsz': 'val-upgrade',
  'Zamożność': 'val-wealth',
  'utrzymanie zero': 'val-upkeep-zero',
  'Ulepszenia (pula)': 'val-improvements-pool',
  'Ulepszenia (pula imperium)': 'val-improvements-pool-full',
  'Pula Pracy imperium — budżet ulepszeń terenu; z tej samej puli finansowane są też cuda na mapie, zakładanie miast, wycinka lasu i utrzymanie ulepszeń surowcowych.': 'val-improvements-pool-tip',
  'Włącz automatyzację budowy w Ustawieniach': 'val-auto-build-off',
  'Miasto jest oblężone — rekrutacja zablokowana': 'val-siege-recruit-block',
};

/** Translated label of a known internal value; anything else is returned unchanged. */
export function valueLabel(value: string | undefined): string {
  const key = KEYS[value ?? ''];
  return key ? t(key) : (value as string);
}
