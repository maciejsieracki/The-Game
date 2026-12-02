import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const repo = process.argv[2] ?? 'the-game';
const operator = '3325e83c4b95eef23d5923e224226ccfe4eb7df8';
const path = 'dyspozycje/autobot/runs/R-RUSTPORT-P6-W7-PEACE-QUOTE-SOURCES-ROZP-Q1/probe-w7-quotes.mjs';
const extractor = execFileSync('git', ['-C', repo, 'show', operator + ':' + path]);
assert.equal(createHash('sha256').update(extractor).digest('hex'),
  '0279076439a7d5243d0817c19842ec229eb9dd4b58c110b542a65be9781dc5f6');
const source = extractor.toString();
const marker = '\nconst cases = [';
assert.equal(source.split(marker).length, 2);
const checks = String.raw`
const encode = (_, value) => (typeof value === 'number' && !Number.isFinite(value))
  ? String(value) : value;
const projected = (r) => r.points.map(({covered, receiver, payer, allowed}) =>
  [covered, receiver, payer, allowed]);

// Fixture relation already registered. Keep extracted callbacks and verify both directions.
const fraction = quoteCase({ id:'split-components', trust:10, respect:0.15,
  difficulty:'hard', cover:[448,449,450,451] });
assert.equal(fraction.total,10.15);
assert.equal(fraction.modifier,-89.8);
assert.equal(fraction.modeledModifier,-89.9);
assert.equal(fraction.effective,51);
assert.equal(fraction.modeledEffective,50);
assert.deepEqual(projected(fraction),[[448,897,1,true],[449,898,0,true],[450,899,-1,false],[451,900,-2,false]]);
console.log(JSON.stringify({id:fraction.id,total:fraction.total,modifier:fraction.modifier,
  modeledModifier:fraction.modeledModifier,effective:fraction.effective,
  modeledEffective:fraction.modeledEffective,points:projected(fraction),
  modeledAt450:[500+450-50,500-(50+450),true]},encode));

const peace = quoteCase({id:'cap-peace',trust:1,respect:99,cover:[0,355,356]});
const truce = quoteCase({id:'cap-truce',trust:1,respect:99,truce:true,cover:[0,142,143]});
for (const result of [peace,truce]) {
  assert.equal(result.samePair,true);
  assert.equal(result.total,29);
  assert.equal(result.clamp.zaufanie,0);
  assert.equal(result.clamp.respekt,29);
  assert.equal(result.required,0);
  assert.equal(result.points[1].payer,0);
  assert.equal(result.points[2].payer,-1);
  assert.equal(result.points[2].allowed,false);
  console.log(JSON.stringify({id:result.id,total:result.total,pair:result.samePair,
    kind:result.kind,base:result.base,defaultTruce:result.truceTurns,truceBasesAt5And15:result.truceBasesAt5And15,
    effective:result.effective,points:projected(result)},encode));
}
assert.deepEqual([peace.base,truce.base],[500,200]);
assert.equal(truce.truceTurns,10);

const neutral = quoteCase({id:'neutral-diagnostic-plus-tie',status:'neutralny',trust:100,
  respect:0.25,difficulty:'hard',cover:[0,2]});
assert.equal(neutral.modifier,0.3);
assert.equal(neutral.effective,501);
assert.equal(neutral.required,1);
console.log(JSON.stringify({id:neutral.id,total:neutral.total,modifier:neutral.modifier,
  effective:neutral.effective,required:neutral.required,points:projected(neutral)},encode));

const invalid = quoteCase({id:'nan-payer',trust:9,respect:NaN,cover:[0]});
assert.equal(invalid.points[0].allowed,false);
assert.ok(Number.isNaN(invalid.points[0].receiver) && Number.isNaN(invalid.points[0].payer));
console.log(JSON.stringify({id:invalid.id,total:invalid.total,points:projected(invalid)},encode));

const ulp = quoteCase({id:'bilateral-ieee-order',trust:20,respect:9,cover:[12.2,111.1]});
assert.equal(ulp.points[0].receiverBits,'4076f33333333334');
assert.equal(ulp.points[0].linearReceiverBits,'4076f33333333333');
assert.equal(ulp.points[1].payerBits,'406e7ccccccccccc');
assert.equal(ulp.points[1].linearPayerBits,'406e7ccccccccccd');
console.log(JSON.stringify({id:ulp.id,receiverBits:ulp.points[0].receiverBits,linearReceiverBits:ulp.points[0].linearReceiverBits,
  payerBits:ulp.points[1].payerBits,linearPayerBits:ulp.points[1].linearPayerBits,
  points:projected(ulp)},encode));
`;
process.stdout.write(execFileSync(process.execPath, ['--input-type=module','-', repo], {
  input: source.split(marker)[0] + checks,
  maxBuffer: 8 * 1024 * 1024,
}));
