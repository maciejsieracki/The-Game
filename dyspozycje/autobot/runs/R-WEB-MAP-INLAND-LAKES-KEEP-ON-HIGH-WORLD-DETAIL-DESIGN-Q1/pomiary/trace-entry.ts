import { generujSwiat } from '../src/map/generator';
import { TerenBazowy } from '../src/types/hex';
const seed = Number(process.env.Q_SEED);
const typ = (process.env.Q_TYP ?? 'kontynenty') as any;
const isW = (t: any) => t === TerenBazowy.Morze || t === TerenBazowy.PlytkieMorze;
function stats(hexes: any) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const water = new Set<string>();
  for (const k in hexes) if (isW(hexes[k]?.terenBazowy)) water.add(k);
  const seen = new Set<string>();
  const st: string[] = [];
  for (const k of water) {
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const [dq, dr] of dirs) {
      if (hexes[`${q + dq},${r + dr}`] === undefined) { seen.add(k); st.push(k); break; }
    }
  }
  while (st.length) {
    const k = st.pop()!;
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const [dq, dr] of dirs) {
      const nk = `${q + dq},${r + dr}`;
      if (water.has(nk) && !seen.has(nk)) { seen.add(nk); st.push(nk); }
    }
  }
  let lakes = 0;
  for (const k of water) if (!seen.has(k)) lakes++;
  return { water: water.size, lakes };
}
const log: any[] = [];
(globalThis as any).__TR = (label: string, hexes: any) => {
  log.push({ label, ...stats(hexes) });
};
const t0 = Date.now();
const map: any = generujSwiat(seed, 'standardowy', typ, { worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' } } as any);
const finalStats = stats(map.hexes);
console.log(JSON.stringify({ seed, typ, variant: process.env.Q_VARIANT ?? 'trace', ms: Date.now() - t0, finalStats, log }));
