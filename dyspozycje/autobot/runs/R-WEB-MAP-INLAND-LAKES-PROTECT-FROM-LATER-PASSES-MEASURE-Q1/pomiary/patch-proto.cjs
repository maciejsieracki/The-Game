// Prototyp ochrony malych jezior (Q1): kopia z instrumentacja __TR; wlaczane zmienna Q_PROT=N (0 = bez ochrony).
const fs = require('fs');
const S = process.argv[2];
const gh = S + '/src/map/gen-helpers.ts';
let t = fs.readFileSync(gh, 'utf8');
const need = (a) => { if (!t.includes(a)) throw new Error('anchor: ' + a.slice(0, 60)); };
// 1) findInlandWaterHexes: pominiete chronione jeziora
const a1 = "      return isWaterTerrainLocal(tb) && !ocean.has(k);";
need(a1);
t = t.replace(a1, "      return isWaterTerrainLocal(tb) && !ocean.has(k) && !((globalThis as any).__QPROT as Set<string> | undefined)?.has(k);");
// 2) fillEnclosedWaterByLandNeighbors: pominiete chronione
const a2 = "      if (!isWaterTerrainLocal(hex.terenBazowy)) {\n        continue;\n      }";
need(a2);
t = t.replace(a2, "      if (((globalThis as any).__QPROT as Set<string> | undefined)?.has(key)) continue;\n" + a2);
// 3) wyznaczanie chronionych jezior
t += `
/** Q1 prototyp: oznacza wewnetrzne zbiorniki wody (nie oceaniczne) o rozmiarze >= minSize jako chronione. */
export function qProtectInlandLakes(hexes: Record<string, Hex>, width: number, height: number, minSize: number): number {
  const inland = new Set(findInlandWaterHexes(hexes, width, height));
  const prot = new Set<string>();
  const visited = new Set<string>();
  let comps = 0;
  for (const start of inland) {
    if (visited.has(start)) continue;
    const comp: string[] = [];
    const stack = [start];
    visited.add(start);
    while (stack.length > 0) {
      const key = stack.pop()!;
      comp.push(key);
      const parts = key.split(',');
      const q = Number(parts[0]);
      const r = Number(parts[1]);
      for (const [dq, dr] of HEX_DIRECTIONS) {
        const nk = hexKey(q + dq, r + dr);
        if (!inland.has(nk) || visited.has(nk)) continue;
        visited.add(nk);
        stack.push(nk);
      }
    }
    if (comp.length >= minSize) {
      comps++;
      for (const k of comp) prot.add(k);
    }
  }
  (globalThis as any).__QPROT = prot;
  return comps;
}
`;
fs.writeFileSync(gh, t);
// generator: wywolanie PRZED przebiegiem 1a (jeziora jeszcze nie zjedzone)
const gg = S + '/src/map/generator.ts';
let g = fs.readFileSync(gg, 'utf8');
const a3 = '  // ── Przebieg 1a: usuń zamknięte morze + głębokie zatoki ─────────────────────';
if (!g.includes(a3)) throw new Error('anchor gen 1a');
g = g.replace(a3, "  { const qn = Number(process.env.Q_PROT ?? 0); (globalThis as any).__QPROT = new Set<string>(); if (qn > 0 && typ === 'kontynenty') { (globalThis as any).__QPROTN = qProtectInlandLakes(hexes, width, height, qn); } }\n" + a3);
g = "import { qProtectInlandLakes } from './gen-helpers';\n" + g;
fs.writeFileSync(gg, g);
console.log('patched proto', S);
