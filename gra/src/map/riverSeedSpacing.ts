/**
 * R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (R3f/R3g/R3h): odstęp ziaren rozgałęzień rzek.
 *
 * - N = co ile heksów wzdłuż DUŻEJ rzeki wypływa ŚREDNIA.
 * - M = co ile heksów wzdłuż ŚREDNIEJ rzeki wypływa MAŁA.
 *
 * Klucz: (typ lądu) × (rozmiar mapy) × (poziom gęstości rzek z kreatora: Mało / Normalnie / Dużo).
 * Wartości bazowe per rozmiar i poziom: decyzja ECHO R-WEB-MAP-RIVER-SEED-SPACING-BY-MAP-SIZE-Q1 = C
 * (kolumna „Normalnie” = tabela bazowa; Mało = +1 heks, Dużo = −1 heks).
 * Wartości per TYP lądu są na razie IDENTYCZNE z tabelą bazową: struktura gotowa
 * (TYP_OVERRIDE_N / TYP_OVERRIDE_M), komórki do wpisania po decyzji właściciela — nie zgadywać.
 *
 * Wartości są parametrami rozgrywki: zmiana wyłącznie w tym pliku.
 */
import type { DensityTier } from './newGameMapDefaults';

export type SeedSpacingTyp = 'kontynenty' | 'pangea' | 'wyspy' | 'ziemia';
export type SeedSpacingSize = 'malenki' | 'maly' | 'standardowy' | 'duzy' | 'ogromny' | 'superogromny';

export interface SeedSpacing {
  /** Średnia z dużej: co N heksów wzdłuż dużej. */
  n: number;
  /** Mała ze średniej: co M heksów wzdłuż średniej. */
  m: number;
}

/** Wiersz: [Mało, Normalnie, Dużo]. */
type SpacingRow = readonly [number, number, number];

const BASE_N: Record<SeedSpacingSize, SpacingRow> = {
  malenki: [4, 3, 2],
  maly: [4, 3, 2],
  standardowy: [5, 4, 3],
  duzy: [6, 5, 4],
  ogromny: [6, 5, 4],
  superogromny: [7, 6, 5],
};

const BASE_M: Record<SeedSpacingSize, SpacingRow> = {
  malenki: [3, 2, 1],
  maly: [3, 2, 1],
  standardowy: [4, 3, 2],
  duzy: [4, 3, 2],
  ogromny: [5, 4, 3],
  superogromny: [5, 4, 3],
};

/** Nadpisania per typ lądu (puste na starcie = jak tabela bazowa). */
const TYP_OVERRIDE_N: Partial<Record<SeedSpacingTyp, Partial<Record<SeedSpacingSize, SpacingRow>>>> = {};
const TYP_OVERRIDE_M: Partial<Record<SeedSpacingTyp, Partial<Record<SeedSpacingSize, SpacingRow>>>> = {};

const SIZE_BY_WIDTH: ReadonlyArray<readonly [number, SeedSpacingSize]> = [
  [76, 'malenki'], [108, 'maly'], [168, 'standardowy'], [240, 'duzy'], [336, 'ogromny'], [672, 'superogromny'],
];

/** Rozmiar mapy z szerokości (kanoniczne wymiary ROZMIAR_DIMS); między progami — najbliższy. */
export function seedSpacingSizeFor(width: number): SeedSpacingSize {
  let best = SIZE_BY_WIDTH[0]!;
  for (const entry of SIZE_BY_WIDTH) {
    if (Math.abs(entry[0] - width) < Math.abs(best[0] - width)) best = entry;
  }
  return best[1];
}

function levelIndex(tier: DensityTier): 0 | 1 | 2 {
  if (tier === 'low') return 0;
  if (tier === 'high') return 2;
  return 1;
}

/** Odstępy ziaren (N, M) dla typu lądu, szerokości mapy i poziomu „Rzeki”. */
export function riverSeedSpacing(
  typ: SeedSpacingTyp | undefined,
  width: number,
  tier: DensityTier,
): SeedSpacing {
  const size = seedSpacingSizeFor(width);
  const lvl = levelIndex(tier);
  const rowN = (typ !== undefined ? TYP_OVERRIDE_N[typ]?.[size] : undefined) ?? BASE_N[size];
  const rowM = (typ !== undefined ? TYP_OVERRIDE_M[typ]?.[size] : undefined) ?? BASE_M[size];
  return { n: rowN[lvl], m: rowM[lvl] };
}
