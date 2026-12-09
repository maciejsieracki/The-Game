import { growthCivMapForSameTypeRivals } from './population-growth-v85';

/**
 * R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 (zadanie #406, Q52=A).
 *
 * Klucz cywilizacji UŻYTY do wzrostu ludności miasta `ownerId` w panelu miasta -- ten sam wynik co
 * `growthCivMap.get(ownerId) ?? null` w silniku (main.ts, ścieżka tury). Rywal tej samej cywilizacji
 * co któryś z ludzkich właścicieli dostaje `null` (składnik „Cywilizacja” = 0, neutralna macierz),
 * a pozostali właściciele zachowują surowy klucz. Logika jest jedna: `growthCivMapForSameTypeRivals`.
 *
 * Uwaga: klucz do premii trudności (`difficultyCivKey`) NIE jest neutralizowany -- silnik liczy ją z
 * nieneutralizowanej mapy (`difficultyCivByOwnerId: ownerCivMap`), więc panel przekazuje surowy klucz.
 */
export function growthCivKeyForOwner(
  ownerId: number,
  getCivKey: (oid: number) => string | undefined,
  humanOwnerIds: readonly number[],
): string | null {
  const ownerCivByOwnerId = new Map<number, string>();
  for (const oid of new Set<number>([ownerId, ...humanOwnerIds])) {
    const civ = getCivKey(oid);
    if (civ) ownerCivByOwnerId.set(oid, civ);
  }
  return growthCivMapForSameTypeRivals(ownerCivByOwnerId, humanOwnerIds).get(ownerId) ?? null;
}
