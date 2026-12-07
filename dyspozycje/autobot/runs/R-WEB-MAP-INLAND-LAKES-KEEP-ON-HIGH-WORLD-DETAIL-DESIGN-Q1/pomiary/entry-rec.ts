import { generujSwiat } from '../src/map/generator';
import { hasFreshwaterAccess, getLakeHexSet } from '../src/map/freshwater';
import { TerenBazowy } from '../src/types/hex';
import * as os from 'node:os';
const seed = Number(process.env.Q_SEED);
const typ = (process.env.Q_TYP ?? 'kontynenty') as any;
const variant = process.env.Q_VARIANT ?? 'rec';
const comps: { n: number; riv: boolean; stage: number }[] = [];
let stage = 0;
(globalThis as any).__INL_REC = (inland: string[], hexes: any, _w: number, _h: number, dirs: any) => {
  stage++;
  const set = new Set<string>(inland);
  const seen = new Set<string>();
  for (const k of inland) {
    if (seen.has(k)) continue;
    const comp: string[] = [k];
    seen.add(k);
    for (let i = 0; i < comp.length; i++) {
      const [q, r] = comp[i].split(',').map(Number);
      for (const [dq, dr] of dirs) {
        const nk = `${q + dq},${r + dr}`;
        if (set.has(nk) && !seen.has(nk)) { seen.add(nk); comp.push(nk); }
      }
    }
    let riv = false;
    for (const ck of comp) {
      const [q, r] = ck.split(',').map(Number);
      if (hexes[ck]?.rzeka?.obecna) riv = true;
      for (const [dq, dr] of dirs) {
        if (hexes[`${q + dq},${r + dr}`]?.rzeka?.obecna) riv = true;
      }
    }
    comps.push({ n: comp.length, riv, stage });
  }
};
const t0 = Date.now();
const map: any = generujSwiat(seed, 'standardowy', typ, { worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' } } as any);
const ms = Date.now() - t0;
const hexes = Object.values(map.hexes) as any[];
const counts: Record<string, number> = {};
for (const h of hexes) counts[h.terenBazowy] = (counts[h.terenBazowy] ?? 0) + 1;
const WATER = new Set<any>([TerenBazowy.Morze, TerenBazowy.PlytkieMorze, (TerenBazowy as any).Wybrzeze].filter((x) => x !== undefined));
let landHexes = 0;
let landWithFw = 0;
for (const key of Object.keys(map.hexes)) {
  const h = map.hexes[key];
  if (WATER.has(h.terenBazowy)) continue;
  landHexes++;
  const [q, r] = key.split(',').map(Number);
  if (hasFreshwaterAccess({ q, r }, map)) landWithFw++;
}
const lakeCount = getLakeHexSet(map).size;
console.log(JSON.stringify({ variant, typ, seed, totalMs: ms, load1: +os.loadavg()[0].toFixed(2), hexes: hexes.length, riverPaths: (map.riverPaths ?? []).length, counts, landHexes, landWithFw, lakeCount, comps }));
import * as fsNode from 'node:fs';
if (process.env.Q_DUMP) {
  const dump: Record<string, string> = {};
  for (const key of Object.keys(map.hexes)) {
    const h = map.hexes[key];
    dump[key] = `${h.terenBazowy}|${h.rzeka?.obecna ? 1 : 0}|${h.nakladka ?? ''}`;
  }
  fsNode.writeFileSync(process.env.Q_DUMP, JSON.stringify({ lakes: [...getLakeHexSet(map)], dump }));
}
