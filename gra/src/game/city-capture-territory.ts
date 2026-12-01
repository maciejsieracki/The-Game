import { cityClaimedHexKeys, cityTerritoryRadius, type TerritoryNode } from '../map/territory';

export interface CapturableCityTerritoryRef {
  id: string;
  q: number;
  r: number;
  population: number;
  captureTerritoryRadius?: number;
}

export interface CityCaptureTerritorySnapshot {
  radius: number;
  claimedHexKeys: Set<string>;
}

/** Snapshot only hexes this city actually wins under the current city/fort rules. */
export function snapshotCityCaptureTerritory(
  city: CapturableCityTerritoryRef,
  candidateHexKeys: readonly string[],
  territoryNodes: readonly TerritoryNode[],
): CityCaptureTerritorySnapshot {
  const radius = cityTerritoryRadius({
    q: city.q,
    r: city.r,
    pop: city.population,
    level: 1,
    captureTerritoryRadius: city.captureTerritoryRadius,
  });
  return {
    radius,
    claimedHexKeys: cityClaimedHexKeys(city.id, candidateHexKeys, territoryNodes),
  };
}

/** Preserve the pre-loss radius and transfer only improvements owned by the defeated city owner. */
export function applyCityCaptureTerritory<T>(
  city: CapturableCityTerritoryRef,
  oldOwner: number,
  newOwner: number,
  snapshot: CityCaptureTerritorySnapshot,
  placedImprovements: ReadonlyMap<string, readonly T[]>,
  improvementOwnerByHex: Map<string, number>,
): void {
  if (oldOwner === newOwner) return;
  city.captureTerritoryRadius = Math.max(city.captureTerritoryRadius ?? 0, snapshot.radius);
  for (const hexKey of snapshot.claimedHexKeys) {
    if ((placedImprovements.get(hexKey)?.length ?? 0) === 0) continue;
    if (improvementOwnerByHex.get(hexKey) === oldOwner) {
      improvementOwnerByHex.set(hexKey, newOwner);
    }
  }
}
