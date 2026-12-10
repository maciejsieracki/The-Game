// Wariant v4 = v3 + ochrona takze w purgeDesertEnclaveWater (przebieg 3h-pre, gen 447),
// ktory zamienia WSZYSTKIE wody srodladowe na lad (nie tylko pustynne). Uzycie: node patch-v4-extra.cjs <gra/>
const fs = require('fs');
const S = process.argv[2];
const gh = S + '/src/map/gen-helpers.ts';
let t = fs.readFileSync(gh, 'utf8');
const a = "export function purgeDesertEnclaveWater(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n  let n = 0;\n  for (const key of findInlandWaterHexes(hexes, width, height)) {\n";
const n = t.split(a).length - 1;
if (n !== 1) throw new Error('anchor count ' + n);
t = t.replace(a, "export function purgeDesertEnclaveWater(\n  hexes: Record<string, Hex>,\n  width: number,\n  height: number,\n): number {\n  let n = 0;\n  if (qProtOn()) qProtectInlandLakes(hexes, width, height, Number(process.env.Q_PROT));\n  for (const key of findInlandWaterHexes(hexes, width, height).filter((k) => !qProtSet().has(k))) {\n");
fs.writeFileSync(gh, t);
console.log('v4 extra applied', S);
