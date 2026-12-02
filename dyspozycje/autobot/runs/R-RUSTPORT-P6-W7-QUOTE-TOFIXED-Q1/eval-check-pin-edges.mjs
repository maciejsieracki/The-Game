import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

const repo = process.argv[2];
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const blob = execFileSync('git', ['-C', repo, 'show', `${pin}:gra/src/game/diplomacy-pn-engine.ts`]);
const hash = createHash('sha256').update(blob).digest('hex');
assert.equal(hash, 'ee1b1aabffd4fdf906ce260084f80ad5da055c64912b6eda86306ba261d89257');
const lines = blob.toString().split('\n');
const pinned = new Function(`${stripTypeScriptTypes(lines.slice(150,160).join('\n').replace(/^export /gm, ''))}\nreturn { relationSignedFromTotal, relationPnModPct };`)();
const repr = (value) => Object.is(value, -0) ? '-0' : String(value);
const buffer = new DataView(new ArrayBuffer(8));
function nextFromPositive(value, change) {
  buffer.setFloat64(0, value);
  buffer.setBigUint64(0, buffer.getBigUint64(0) + BigInt(change));
  return buffer.getFloat64(0);
}
const cases = [
  ['nan', NaN, NaN], ['negative-infinity', -Infinity, -90], ['positive-infinity', Infinity, 90],
  ['negative-zero-total', -0, -90], ['lower-clamp-border',10,-90], ['upper-clamp-border',190,90],
  ['negative-half-prev',nextFromPositive(99.95,-1),-0.1], ['negative-half',99.95,-0],
  ['negative-half-next',nextFromPositive(99.95,1),-0], ['zero',100,0],
  ['positive-half-prev',nextFromPositive(100.05,-1),0], ['positive-half',100.05,0],
  ['positive-half-next',nextFromPositive(100.05,1),0.1], ['pin-precision-regression',10.15,-89.8],
];
for(const [id,total,expected] of cases){
  const signed=pinned.relationSignedFromTotal(total);
  const modifier=pinned.relationPnModPct(signed);
  assert(Object.is(expected,modifier), `${id}: ${repr(modifier)} vs ${repr(expected)}`);
  console.log(JSON.stringify({id,total:repr(total),signed:repr(signed),modifier:repr(modifier)}));
}
