/**
 * Jeziora śródlądowe dodawane NA KOŃCU generowania mapy.
 *
 * Jezioro to niewielka grupa heksów lądu w głębi kontynentu (poza pasem wybrzeża
 * i poza buforem wokół rzek oraz startów). Zamieniane jest na `TerenBazowy.Morze`,
 * bo w grze nie ma osobnego typu wody śródlądowej. Moduł działa jako ostatni krok
 * po rzekach i reliefie, więc nie zmienia już przebiegów rzek ani ich ujść.
 *
 * Deterministyczny: ten sam stan wejściowy i ziarno dają identyczny wynik.
 */

import type { Hex } from '../types/hex';
import { Nakladka, TerenBazowy, Ulepszenie } from '../types/hex';
import { HEX_DIRECTIONS, hexKey, mulberry32 } from './gen-helpers';

/** Najwyżej tyle jezior na mapę. */
export const LAKES_END_MAX_LAKES = 6;
/** Liczba jezior = min(MAX, ląd / LAND_PER_LAKE). Stała: brak ustawienia gęstości jezior w kreatorze. */
export const LAKES_END_LAND_PER_LAKE = 400;
/** Najmniejsza i największa wielkość jeziora (heksy). */
export const LAKES_END_MIN_SIZE = 3;
export const LAKES_END_MAX_SIZE = 5;
/** Jezioro leży co najmniej tyle heksów od morza (w głębi lądu). */
export const LAKES_END_MIN_SEA_DIST = 2;
/** Jezioro leży co najmniej tyle heksów od rzeki (bufor rzek). */
export const LAKES_END_MIN_RIVER_DIST = 2;
/** Odległość (heksy) między środkami dwóch jezior. */
export const LAKES_END_MIN_LAKE_SEP = 3;

export interface LakesEndReport {
  lakes: number;
  lakeHexes: number;
  landBefore: number;
  landAfter: number;
}

type Coord = { q: number; r: number };

function parseKey(k: string): Coord {
  const [q = 0, r = 0] = k.split(',').map(Number);
  return { q, r };
}

function axialDist(aq: number, ar: number, bq: number, br: number): number {
  const dq = aq - bq;
  const dr = ar - br;
  const ds = -(aq + ar) + (bq + br);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
}

function isWater(t: TerenBazowy): boolean {
  return t === TerenBazowy.Morze || t === TerenBazowy.PlytkieMorze;
}

/** Heksy w promieniu 2 (metryka heksagonalna) wokół podanych współrzędnych. */
function addRing2(target: Set<string>, q: number, r: number): void {
  for (let dq = -2; dq <= 2; dq++) {
    for (let dr = -2; dr <= 2; dr++) {
      if (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr) > 4) continue;
      target.add(hexKey(q + dq, r + dr));
    }
  }
}

/**
 * Dodaje jeziora śródlądowe do istniejącej mapy (modyfikuje `hexes` w miejscu).
 *
 * @param hexes       mapa heksów po wszystkich przebiegach generatora
 * @param seed        ziarno mapy (źródło deterministycznego PRNG jezior)
 * @param startKeys   klucze heksów startowych (bufor 2 heksy wokół nich)
 * @param riverKeys   heksy należące do ścieżek rzek głównych (bufor rzek)
 */
export function addInlandLakesAtEnd(
  hexes: Record<string, Hex>,
  seed: number,
  startKeys: readonly string[],
  riverKeys: ReadonlySet<string>,
): LakesEndReport {
  const rand = mulberry32((seed ^ 0x1a4e5b1d) >>> 0);
  const keys = Object.keys(hexes);
  let landBefore = 0;
  for (const k of keys) if (!isWater(hexes[k]!.terenBazowy)) landBefore++;

  // Odległość od wody (BFS wielu źródeł po wszystkich heksach).
  const seaDist = new Map<string, number>();
  const queue: string[] = [];
  for (const k of keys) {
    if (isWater(hexes[k]!.terenBazowy)) {
      seaDist.set(k, 0);
      queue.push(k);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i]!;
    const { q, r } = parseKey(k);
    const d = seaDist.get(k) ?? 0;
    for (const [dq, dr] of HEX_DIRECTIONS) {
      const nk = hexKey(q + dq, r + dr);
      if (!hexes[nk] || seaDist.has(nk)) continue;
      seaDist.set(nk, d + 1);
      queue.push(nk);
    }
  }

  const blocked = new Set<string>();
  for (const k of startKeys) {
    const { q, r } = parseKey(k);
    addRing2(blocked, q, r);
  }

  const nearRiver = new Set<string>();
  for (const rk of riverKeys) {
    const { q, r } = parseKey(rk);
    addRing2(nearRiver, q, r);
  }
  // Heksy z rzeką zaznaczoną w stanie hexa (poza listą ścieżek) też wyłączone.
  for (const k of keys) {
    if (hexes[k]!.rzeka?.obecna) {
      const { q, r } = parseKey(k);
      addRing2(nearRiver, q, r);
    }
  }

  const eligible = (k: string): boolean => {
    const h = hexes[k];
    if (!h || isWater(h.terenBazowy)) return false;
    if (h.terenBazowy === TerenBazowy.Polarny) return false;
    // Las i złoża zostają: jezioro nie kasuje zasobów.
    if (h.nakladka !== Nakladka.Brak) return false;
    if (h.wioska?.istnieje) return false;
    if (h.rzeka?.obecna || riverKeys.has(k)) return false;
    if (blocked.has(k) || nearRiver.has(k)) return false;
    if ((seaDist.get(k) ?? 0) < LAKES_END_MIN_SEA_DIST) return false;
    return true;
  };

  const nLakes = Math.min(LAKES_END_MAX_LAKES, Math.floor(landBefore / LAKES_END_LAND_PER_LAKE));
  const lakeCenters: Coord[] = [];
  let lakeHexes = 0;
  let lakesMade = 0;
  let attempts = 0;
  while (lakesMade < nLakes && attempts < 2000) {
    attempts++;
    const cand = keys[Math.floor(rand() * keys.length)]!;
    if (!eligible(cand)) continue;
    const c = parseKey(cand);
    if (lakeCenters.some((p) => axialDist(p.q, p.r, c.q, c.r) < LAKES_END_MIN_LAKE_SEP)) continue;
    const target = LAKES_END_MIN_SIZE
      + Math.floor(rand() * (LAKES_END_MAX_SIZE - LAKES_END_MIN_SIZE + 1));
    const blob: string[] = [cand];
    const inBlob = new Set<string>([cand]);
    let guard = 0;
    while (blob.length < target && guard < 200) {
      guard++;
      const from = blob[Math.floor(rand() * blob.length)]!;
      const fc = parseKey(from);
      const [dq, dr] = HEX_DIRECTIONS[Math.floor(rand() * HEX_DIRECTIONS.length)]!;
      const nk = hexKey(fc.q + dq, fc.r + dr);
      if (inBlob.has(nk) || !eligible(nk)) continue;
      inBlob.add(nk);
      blob.push(nk);
    }
    if (blob.length < LAKES_END_MIN_SIZE) continue;
    for (const k of blob) {
      const h = hexes[k]!;
      h.terenBazowy = TerenBazowy.Morze;
      h.nakladka = Nakladka.Brak;
      h.ulepszenie = Ulepszenie.Brak;
    }
    lakeHexes += blob.length;
    lakeCenters.push(c);
    lakesMade++;
  }

  let landAfter = 0;
  for (const k of keys) if (!isWater(hexes[k]!.terenBazowy)) landAfter++;
  return { lakes: lakesMade, lakeHexes, landBefore, landAfter };
}
