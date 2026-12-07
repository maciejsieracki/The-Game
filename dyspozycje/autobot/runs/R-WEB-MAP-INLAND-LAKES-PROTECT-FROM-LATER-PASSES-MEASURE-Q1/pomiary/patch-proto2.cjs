// Prototyp v2 (Q1): ochrona PRZELICZANA przed kazdym przejsciem zjadajacym wode
// (purgeInlandWaterForMultiLandTyp, removeSmallInlandWaterPools, trimEnclosedOceanOnly).
// Chronione = wewnetrzne zbiorniki (nie oceaniczne) o rozmiarze >= Q_PROT, istniejace W CHWILI przejscia.
const fs = require('fs');
const S = process.argv[2];
const gh = S + '/src/map/gen-helpers.ts';
let t = fs.readFileSync(gh, 'utf8');
function rep(a, b) {
  const n = t.split(a).length - 1;
  if (n !== 1) throw new Error('anchor count ' + n + ': ' + a.slice(0, 70));
  t = t.replace(a, b);
}
// qProtectInlandLakes: wyzeruj stary zbior przed liczeniem (inaczej findInlandWaterHexes filtruje stare)
rep('  const inland = new Set(findInlandWaterHexes(hexes, width, height));\n  const prot = new Set<string>();',
    '  (globalThis as any).__QPROT = new Set<string>();\n  const inland = new Set(findInlandWaterHexes(hexes, width, height));\n  const prot = new Set<string>();');
const CALL = "  if (Number(process.env.Q_PROT ?? 0) > 0) qProtectInlandLakes(hexes, width, height, Number(process.env.Q_PROT));\n";
rep('export function purgeInlandWaterForMultiLandTyp(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n',
    'export function purgeInlandWaterForMultiLandTyp(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n' + CALL);
rep('  maxPoolSize: number,\n): number {\n  const inlandSet',
    '  maxPoolSize: number,\n): number {\n' + CALL + '  const inlandSet');
rep('export function trimEnclosedOceanOnly(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n',
    'export function trimEnclosedOceanOnly(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n' + CALL);
fs.writeFileSync(gh, t);
console.log('patched proto2', S);
