const fs = require('fs');
const S = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland';
// wariant nodel2: bez usuwania wod srodladowych ORAZ bez wypelniania zatok lądem (≥4/≥5 sasiadow lądu)
const gh = S + '/var/nodel2/src/map/gen-helpers.ts';
let t = fs.readFileSync(S + '/var/nodel/src/map/gen-helpers.ts', 'utf8');
const re = /(export function fillEnclosedWaterByLandNeighbors\([\s\S]*?\): number \{)/;
if (!re.test(t)) throw new Error('anchor fill');
t = t.replace(re, '$1\n  return 0; // Q1 pomiar: wylaczenie wypelniania zatok (diagnoza)');
fs.writeFileSync(gh, t);
console.log('patched nodel2');
