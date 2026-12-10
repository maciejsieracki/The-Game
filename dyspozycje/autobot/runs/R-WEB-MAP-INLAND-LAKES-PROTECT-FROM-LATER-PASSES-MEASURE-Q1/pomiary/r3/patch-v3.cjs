// Prototyp v3 (Q1, ochrona jezior wg stanu SPRZED kazdego przejscia).
// Uzycie: node patch-v3.cjs <katalog gra/>   (po hooks.patch; zmienna Q_PROT=N steruje progiem)
const fs = require('fs');
const S = process.argv[2];
const gh = S + '/src/map/gen-helpers.ts';
let t = fs.readFileSync(gh, 'utf8');
function rep(a, b) {
  const n = t.split(a).length - 1;
  if (n !== 1) throw new Error('anchor count ' + n + ': ' + a.slice(0, 80));
  t = t.replace(a, b);
}
const CALL = 'if (qProtOn()) qProtectInlandLakes(hexes, width, height, Number(process.env.Q_PROT));\n';

// 1) fill: pomin chronione
rep("    for (const [key, hex] of Object.entries(hexes)) {\n      if (!isWaterTerrainLocal(hex.terenBazowy)) {\n        continue;\n      }",
    "    for (const [key, hex] of Object.entries(hexes)) {\n      if (!isWaterTerrainLocal(hex.terenBazowy)) {\n        continue;\n      }\n      if (qProtSet().has(key)) continue;");
// 2) removeInlandWaterPools: pomin chronione
rep("  const inland = findInlandWaterHexes(hexes, width, height);\n  for (const key of inland) {\n    const hex = hexes[key]!;\n    hex.terenBazowy = TerenBazowy.Laka;",
    "  if (qProtOn()) qProtectInlandLakes(hexes, width, height, Number(process.env.Q_PROT));\n  const inland = findInlandWaterHexes(hexes, width, height).filter((k) => !qProtSet().has(k));\n  for (const key of inland) {\n    const hex = hexes[key]!;\n    hex.terenBazowy = TerenBazowy.Laka;");
// 3) purge 3c: ochrona przeliczana na poczatku przejscia (fill5 / rm / trim / fill4 dziedzicza zbior)
rep("  let n = fillEnclosedWaterByLandNeighbors(hexes, 5);\n  (globalThis as any).__TR?.(\"P1fill5\", hexes);",
    "  " + CALL + "  let n = fillEnclosedWaterByLandNeighbors(hexes, 5);\n  (globalThis as any).__TR?.(\"P1fill5\", hexes);");
// 4) trimEnclosedOceanOnly: przeliczenie + pomin chronione
rep("export function trimEnclosedOceanOnly(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n  const depth = morseDepthFromMapBorder(hexes, width, height);",
    "export function trimEnclosedOceanOnly(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n  " + CALL + "  const depth = morseDepthFromMapBorder(hexes, width, height);");
rep("    if (depth.has(key)) continue;\n    hex.terenBazowy = TerenBazowy.Laka;",
    "    if (depth.has(key)) continue;\n    if (qProtSet().has(key)) continue;\n    hex.terenBazowy = TerenBazowy.Laka;");
// 5) rebalance: przeliczenie na wejsciu; rozszerzanie lądu nie zabiera chronionych jezior
rep("  protectPolarBand = false,\n): void {\n  applyLandFractionByScore(",
    "  protectPolarBand = false,\n): void {\n  " + CALL + "  applyLandFractionByScore(");
rep("        if (hexes[k]!.terenBazowy !== TerenBazowy.Morze || !borderOk(k)) return false;",
    "        if (hexes[k]!.terenBazowy !== TerenBazowy.Morze || !borderOk(k)) return false;\n        if (qProtSet().has(k)) return false;");
rep("          if (hexes[k]!.terenBazowy !== TerenBazowy.Morze || !interiorOk(k)) return false;",
    "          if (hexes[k]!.terenBazowy !== TerenBazowy.Morze || !interiorOk(k)) return false;\n          if (qProtSet().has(k)) return false;");
// 6) jagged: przeliczenie + nie zalewaj chronionych
rep("  const noiseScale = 0.28;\n  let changed = 0;",
    "  " + CALL + "  const noiseScale = 0.28;\n  let changed = 0;");
rep("hex.terenBazowy === TerenBazowy.Morze && isCoastalMorseHex(hexes, q, r)) {",
    "hex.terenBazowy === TerenBazowy.Morze && !qProtSet().has(key) && isCoastalMorseHex(hexes, q, r)) {");
// 7) removeSmall: przeliczenie; chronione komponenty wypadaja z listy
rep("  const inlandSet = new Set(findInlandWaterHexes(hexes, width, height));\n  const visited = new Set<string>();\n  let converted = 0;",
    "  " + CALL + "  const inlandSet = new Set(findInlandWaterHexes(hexes, width, height).filter((k) => !qProtSet().has(k)));\n  const visited = new Set<string>();\n  let converted = 0;");

t += `
// ── Q1 v3: prototyp ochrony jezior ──────────────────────────────────────────
export function qProtOn(): boolean { return Number(process.env.Q_PROT ?? 0) > 0; }
export function qProtSet(): Set<string> { return ((globalThis as any).__QPROT as Set<string> | undefined) ?? new Set<string>(); }
/** Oznacza wewnetrzne zbiorniki wody (nie oceaniczne) o rozmiarze >= minSize. Stan wg chwili wywolania. */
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
      const { q, r } = parseHexKey(key);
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
console.log('patched v3', S);
