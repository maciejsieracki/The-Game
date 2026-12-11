/**
 * embarkation.ts — TEMAT #15: embarkacja jednostek lądowych (gracz + AI + Ludy Morza).
 * Pure functions only — no DOM, no THREE, no main.ts. Deterministyczne.
 *
 * Reguły (backlog właściciela, „agresja AI + pływanie + embarkacja"):
 *   - jednostka LĄDOWA może wejść na heks wody (Morze/Wybrzeże) po zbadaniu
 *     technologii Żegluga → staje się „zaokrętowana" (RuntimeUnit.embarked),
 *   - ruch po wodzie: stały koszt EMBARKED_WATER_MOVE_COST za heks (setup.ts),
 *   - BRAK ataku z wody (bramka w main.ts: openPlayerMapUnitAttack / AI / barbarzyńcy),
 *   - obrona na wodzie ×EMBARK_DEFENSE_MULT (−50%, effectiveDefenderM w main.ts),
 *   - automatyczne zejście na ląd przy wejściu na heks lądowy (applyEmbarkStateAfterMove),
 *   - zapis stanu: pole `embarked` na RuntimeUnit jedzie w save razem z units[]
 *     (stare save'y bez pola = jednostka niezaokrętowana — wstecznie kompatybilne).
 */

import type { GameMap } from '../types/map';
import type { Hex } from '../types/hex';
import type { RuntimeUnit } from '../units/setup';
import { keyOf, isWaterTerrain, embarkMoveCost, terrainMoveCost } from '../units/setup';
import { TerenBazowy } from '../types/hex';
import type { CivBonusEntry } from './civ-bonuses';
import { civEmbarkationMovementMultiplier } from './civ-bonuses';
import { getLakeHexSet, isOpenSeaHex } from '../map/freshwater';

/** Slug technologii wymaganej do embarkacji (tech.json „Technologia"). */
export const EMBARK_TECH = 'Żegluga';

/** Mnożnik obrony jednostki zaokrętowanej (−50%). */
export const EMBARK_DEFENSE_MULT = 0.5;

/**
 * Czy jednostka może się zaokrętować (wejść na wodę), gdy jej właściciel
 * zna Żeglugę. Jednostki morskie (kategoria 'galera') nie embarkują —
 * są łodziami same w sobie. Jednostka już zaokrętowana zawsze może pływać
 * (wraca na ląd niezależnie od techa — nie może utknąć na wodzie).
 */
export function canUnitEmbark(
  unit: Pick<RuntimeUnit, 'category' | 'embarked'>,
  ownerHasSeafaring: boolean,
): boolean {
  if (unit.embarked === true) return true;
  if (unit.category === 'galera') return false;
  return ownerHasSeafaring;
}

/** Czy heks należy do jeziora (zbiór kluczy „q,r” z getLakeHexSet). Brak współrzędnych = false. */
function isLakeKey(lake: ReadonlySet<string>, hex: Hex): boolean {
  const c = hex.coords;
  return c !== undefined && lake.has(`${c.q},${c.r}`);
}

/**
 * Koszt ruchu po wodzie TYLKO po morzu otwartym (R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1, Q131=C):
 * jezioro jest nieprzejezdne (Infinity) — ani zaokrętowanie, ani ruch po nim. Ląd jak zwykle.
 */
export function openSeaEmbarkMoveCost(map: Pick<GameMap, 'hexes'>): (hex: Hex) => number {
  const lake = getLakeHexSet(map);
  return (hex: Hex) => (lake.size > 0 && isLakeKey(lake, hex) ? Infinity : embarkMoveCost(hex));
}

/**
 * Funkcja kosztu ruchu dla danej jednostki: woda przejezdna (embarkMoveCost)
 * gdy jednostka może się zaokrętować, w przeciwnym razie undefined
 * (wywołujący używa domyślnego terrainMoveCost — woda nieprzejezdna).
 * `lake` (opcjonalnie, getLakeHexSet mapy): heksy jeziora są nieprzejezdne (Infinity).
 */
export function moveCostFnFor(
  unit: Pick<RuntimeUnit, 'category' | 'embarked' | 'typeId'>,
  ownerHasSeafaring: boolean,
  civBonusy: readonly CivBonusEntry[] = [],
  lake?: ReadonlySet<string>,
): ((hex: Hex) => number) | undefined {
  if (!canUnitEmbark(unit, ownerHasSeafaring)) return undefined;
  return (hex: Hex) => {
    if (lake !== undefined && lake.size > 0 && isLakeKey(lake, hex)) return Infinity;
    const base = embarkMoveCost(hex);
    if (hex.terenBazowy !== TerenBazowy.PlytkieMorze) return base;
    const unitShape = { typNazwa: String(unit.typeId ?? unit.category), rola: String(unit.category) };
    const mult = civEmbarkationMovementMultiplier(civBonusy, unitShape);
    return base / Math.max(1, mult);
  };
}

/** Czy heks (q,r) na mapie jest wodą (Morze/Wybrzeże). Brak heksa = false. */
export function isWaterHexAt(map: GameMap, q: number, r: number): boolean {
  const hex = map.hexes[keyOf(q, r)];
  return hex !== undefined && isWaterTerrain(hex.terenBazowy);
}

/**
 * Po ruchu: ustawia stan embarkacji jednostek wg terenu, na którym stoją
 * (woda → embarked=true, ląd → pole usuwane — automatyczne zejście na ląd).
 * Mutuje jednostki. Zwraca true, gdy cokolwiek się zmieniło (sygnał dla
 * renderu, żeby przebudować tokeny — łódka pod modelem).
 */
export function applyEmbarkStateAfterMove(
  units: RuntimeUnit[],
  map: GameMap,
): boolean {
  let changed = false;
  for (const u of units) {
    // Jezioro nie jest wodą żeglowną: jednostka na jeziorze nie jest zaokrętowana (R-…-NO-SHIPS-Q1).
    const onWater = isWaterHexAt(map, u.q, u.r) && isOpenSeaHex(map, u.q, u.r);
    if (onWater && u.embarked !== true) {
      u.embarked = true;
      changed = true;
    } else if (!onWater && u.embarked === true) {
      delete u.embarked;
      changed = true;
    }
  }
  return changed;
}

/**
 * Najbliższy przejezdny heks WODY sąsiadujący (promień 1–2) z (q,r), wolny od
 * jednostek — do powrotu rajderów w morze i spawnu z obozów nadmorskich.
 * Deterministyczne (stała kolejność sąsiadów). null gdy brak.
 */
export function nearestFreeWaterHex(
  map: GameMap,
  q: number,
  r: number,
  occupied: ReadonlySet<string>,
): { q: number; r: number } | null {
  const NEI: ReadonlyArray<readonly [number, number]> = [
    [+1, 0], [-1, 0], [0, +1], [0, -1], [+1, -1], [-1, +1],
  ];
  const isFreeWater = (nq: number, nr: number): boolean => {
    const k = keyOf(nq, nr);
    const hex = map.hexes[k];
    if (hex === undefined || occupied.has(k)) return false;
    // Powrót rajdów tylko na morze otwarte — jezioro nie jest celem (R-…-NO-SHIPS-Q1).
    return isWaterTerrain(hex.terenBazowy) && isOpenSeaHex(map, nq, nr);
  };
  for (const [dq, dr] of NEI) {
    if (isFreeWater(q + dq, r + dr)) return { q: q + dq, r: r + dr };
  }
  const seen = new Set<string>([keyOf(q, r)]);
  for (const [dq, dr] of NEI) {
    for (const [dq2, dr2] of NEI) {
      const nq = q + dq + dq2;
      const nr = r + dr + dr2;
      const k = keyOf(nq, nr);
      if (seen.has(k)) continue;
      seen.add(k);
      if (isFreeWater(nq, nr)) return { q: nq, r: nr };
    }
  }
  return null;
}

/** Re-eksport dla testów (jedno miejsce importu w harnessie). */
export { isWaterTerrain, embarkMoveCost, terrainMoveCost };
