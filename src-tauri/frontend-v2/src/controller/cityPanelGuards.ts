/**
 * controller/cityPanelGuards.ts — strażnicy kształtu na szwach panelu miasta (R-CLAUDE-CIVMATRIX-GUARD-B).
 *
 * Zastępują dawne podwójne rzutowania przez `unknown` w `cityPanelWiring.ts` / `k08cWiring.ts`: wartość przechodzi
 * przez sprawdzenie runtime pól faktycznie czytanych po drugiej stronie szwu; zły kształt = kontrolowany błąd
 * kontraktu (wzorzec `newGameCatalog.ts`). Dla poprawnych danych wartość jest zwracana BEZ kopiowania.
 *
 * Uwaga (dług K08D-Z10): lokalne typy K06A/K07A deklarują `id: string`, a port v2 niesie `id: number`
 * (`City`, `CityRefDto`). Strażnicy K06/K07 dopuszczają więc oba prymitywy id — to jawne odzwierciedlenie
 * stanu portu, nie ukryte rzutowanie.
 */
import type { City, GameData } from '../ui/cityPanel/k05b-host';
import type { CityK06 } from '../ui/cityPanel/k06a-fundament';
import type { CityK07 } from '../ui/cityPanel/k07a-fundament';

type Rec = Record<string, unknown>;

function isRec(v: unknown): v is Rec {
  return typeof v === 'object' && v !== null;
}

function fail(what: string, label: string): never {
  throw new Error(`CityPanelWiring: nieprawidłowy kształt ${what} (${label})`);
}

function isIdPrimitive(v: unknown): v is string | number {
  return typeof v === 'string' || typeof v === 'number';
}

/** `City` (K05B): id/ownerId/population/q/r liczbowe; `name` opcjonalne string. */
export function isPanelCity(v: unknown): v is City {
  return (
    isRec(v) &&
    typeof v.id === 'number' &&
    typeof v.ownerId === 'number' &&
    typeof v.population === 'number' &&
    typeof v.q === 'number' &&
    typeof v.r === 'number' &&
    (v.name === undefined || typeof v.name === 'string')
  );
}

export function asPanelCity(v: unknown, label: string): City {
  if (!isPanelCity(v)) fail('City', label);
  return v;
}

/** `CityK06` (K06A): jak `City`, z `name: string` i id prymitywnym (dług K08D-Z10). */
export function isCityK06(v: unknown): v is CityK06 {
  return (
    isRec(v) &&
    isIdPrimitive(v.id) &&
    typeof v.ownerId === 'number' &&
    typeof v.q === 'number' &&
    typeof v.r === 'number' &&
    typeof v.name === 'string' &&
    typeof v.population === 'number'
  );
}

export function asCityK06(v: unknown, label: string): CityK06 {
  if (!isCityK06(v)) fail('CityK06', label);
  return v;
}

/** `CityK07` (K07A): id prymitywne, ownerId/population liczbowe, `name` string, `oblegane` opcjonalne boolean. */
export function isCityK07(v: unknown): v is CityK07 {
  return (
    isRec(v) &&
    isIdPrimitive(v.id) &&
    typeof v.ownerId === 'number' &&
    typeof v.name === 'string' &&
    typeof v.population === 'number' &&
    (v.oblegane === undefined || typeof v.oblegane === 'boolean')
  );
}

export function asCityK07List(v: unknown, label: string): CityK07[] {
  if (!Array.isArray(v) || !v.every(isCityK07)) fail('CityK07[]', label);
  return v;
}

/** `GameData` K05B: tablice `buildings` i `units`; `null` przechodzi (część wejść dopuszcza brak danych). */
export function isGameDataK05b(v: unknown): v is GameData {
  return isRec(v) && Array.isArray(v.buildings) && Array.isArray(v.units);
}

export function asGameDataK05b(v: unknown, label: string): GameData {
  if (!isGameDataK05b(v)) fail('GameData', label);
  return v;
}

export function asGameDataK05bOrNull(v: unknown, label: string): GameData | null {
  return v === null || v === undefined ? null : asGameDataK05b(v, label);
}

/** Zapisany podział pracy miasta (`podzialPracy` / `podziałPracy`): `{ procentBudynki: number }` albo brak. */
export function readStoredPodzialPracy(city: object): { procentBudynki: number } | null {
  for (const key of ['podzialPracy', 'podziałPracy']) {
    const value: unknown = Reflect.get(city, key);
    if (value === undefined || value === null) continue;
    if (isRec(value) && typeof value.procentBudynki === 'number') return { procentBudynki: value.procentBudynki };
    fail('podzialPracy', key);
  }
  return null;
}
