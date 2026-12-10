import { generujSwiat } from '../src/map/generator';
import { TerenBazowy } from '../src/types/hex';
import { hasFreshwaterAccess } from '../src/map/freshwater';

// Pomiar Q1: jeziora = wodа nieoceaniczna (nie dotyka oceanu), liczone po kazdym przejsciu (log) i w koncu.
const seed = Number(process.env.Q_SEED);
const typ = (process.env.Q_TYP ?? 'kontynenty') as any;
const isW = (t: any) => t === TerenBazowy.Morze || t === TerenBazowy.PlytkieMorze;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];

function lakeSizes(hexes: any): number[] {
  const water = new Set<string>();
  for (const k in hexes) if (isW(hexes[k]?.terenBazowy)) water.add(k);
  const seen = new Set<string>();
  const st: string[] = [];
  for (const k of water) {
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const [dq, dr] of DIRS) {
      if (hexes[`${q + dq},${r + dr}`] === undefined) { seen.add(k); st.push(k); break; }
    }
  }
  while (st.length) {
    const k = st.pop()!;
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const [dq, dr] of DIRS) {
      const nk = `${q + dq},${r + dr}`;
      if (water.has(nk) && !seen.has(nk)) { seen.add(nk); st.push(nk); }
    }
  }
  const sizes: number[] = [];
  const vis = new Set<string>();
  for (const k of water) {
    if (seen.has(k) || vis.has(k)) continue;
    let n = 0;
    const s2 = [k];
    vis.add(k);
    while (s2.length) {
      const c = s2.pop()!;
      n++;
      const [q, r] = c.split(',').map(Number) as [number, number];
      for (const [dq, dr] of DIRS) {
        const nk = `${q + dq},${r + dr}`;
        if (water.has(nk) && !seen.has(nk) && !vis.has(nk)) { vis.add(nk); s2.push(nk); }
      }
    }
    sizes.push(n);
  }
  return sizes.sort((a, b) => b - a);
}

const log: any[] = [];
(globalThis as any).__TR = (label: string, hexes: any) => {
  const s = lakeSizes(hexes);
  log.push({ label, lakes: s.length, lakeHexes: s.reduce((a, b) => a + b, 0) });
};
const t0 = Date.now();
const map: any = generujSwiat(seed, 'standardowy', typ, { worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' } } as any);
const sizes = lakeSizes(map.hexes);
let land = 0;
let landFw = 0;
for (const k in map.hexes) {
  const h = map.hexes[k];
  if (isW(h?.terenBazowy)) continue;
  land++;
  const [q, r] = k.split(',').map(Number) as [number, number];
  if (hasFreshwaterAccess({ q, r }, map)) landFw++;
}
const riverPaths = Array.isArray(map.riverPaths) ? map.riverPaths.length : -1;
console.log(JSON.stringify({
  seed, typ, variant: process.env.Q_VARIANT ?? 'x', prot: process.env.Q_PROT ?? '0',
  protComps: (globalThis as any).__QPROTN ?? null, protHexes: ((globalThis as any).__QPROT as Set<string> | undefined)?.size ?? 0,
  ms: Date.now() - t0, lakes: sizes.length, lakeSizes: sizes, lakeHexes: sizes.reduce((a, b) => a + b, 0),
  landHexes: land, landWithFw: landFw, riverPaths, log,
}));
