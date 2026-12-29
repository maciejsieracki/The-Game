import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { prepareRecruitOrderBatch } from './patch-repro/gra/src/game/recruit-order-sequence.ts';

const sourceRoot = new URL('./patch-repro2/gra/src/', import.meta.url);
const mainSource = fs.readFileSync(new URL('main.ts', sourceRoot), 'utf8');
const saveSource = fs.readFileSync(new URL('game/save.ts', sourceRoot), 'utf8');
const productionSource = fs.readFileSync(new URL('game/production.ts', sourceRoot), 'utf8');
const setupSource = fs.readFileSync(new URL('units/setup.ts', sourceRoot), 'utf8');
const rngSource = fs.readFileSync(new URL('game/game-rng.ts', sourceRoot), 'utf8');

function actualGameIdSuffix() {
  function exactFunction(name, signaturePattern, replacement) {
    const start = rngSource.indexOf(`export function ${name}`);
    assert.notEqual(start, -1, `frozen game-rng.ts exports ${name}`);
    const open = rngSource.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < rngSource.length; i++) {
      if (rngSource[i] === '{') depth++;
      if (rngSource[i] === '}') {
        depth--;
        if (depth === 0) return rngSource.slice(start, i + 1).replace(signaturePattern, replacement);
      }
    }
    throw new Error(`unterminated game-rng function ${name}`);
  }
  const fns = [
    exactFunction('hashStr', /export function hashStr\(s: string\): number/, 'function hashStr(s)'),
    exactFunction('mixSeed', /export function mixSeed\(\.\.\.parts: number\[\]\): number/, 'function mixSeed(...parts)'),
    exactFunction('gameIdSuffix', /export function gameIdSuffix\(gameSeed: number, turn: number, salt: string, seq: number\): string/, 'function gameIdSuffix(gameSeed, turn, salt, seq)'),
  ];
  return new Function(`${fns.join('\n')}\nreturn gameIdSuffix;`)();
}
const gameIdSuffix = actualGameIdSuffix();
const ctx = { seed: 87123, turn: 44, city: 'city-a', item: 'unit-a', commander: 'general-a' };
const callBatch = last => prepareRecruitOrderBatch(last, 1, ctx.seed, ctx.turn, ctx.city, ctx.item, ctx.commander, gameIdSuffix);
function blockBody(source, needle) {
  const start = source.indexOf(needle); assert.notEqual(start, -1, `source contains ${needle}`);
  const open = source.indexOf('{', start); let depth=0;
  for (let i=open;i<source.length;i++) { if(source[i]==='{')depth++; else if(source[i]==='}') { depth--; if(!depth)return source.slice(start,i+1); } }
  throw new Error(`unterminated block ${needle}`);
}
function actualSerializeGame() {
  const extract = (name, signature, jsSignature) => blockBody(saveSource, `function ${name}`).replace(signature, jsSignature);
  const replacer = extract('setAwareReplacer', /function setAwareReplacer\(_key: string, value: unknown\): unknown/, 'function setAwareReplacer(_key, value)');
  const serializer = blockBody(saveSource, 'export function serializeGame').replace(/export function serializeGame\(s: SaveGame\): string/, 'function serializeGame(s)');
  const version = Number(/export const SAVE_VERSION = (\d+);/.exec(saveSource)?.[1]);
  assert.ok(Number.isInteger(version));
  const js = stripTypeScriptTypes(`const SAVE_VERSION=${version};\n${replacer}\n${serializer}`, { mode: 'strip' });
  return new Function(`${js}\nreturn serializeGame;`)();
}
const serializeGame = actualSerializeGame();

test('actual frozen generator reproduces old queue-length collision; persisted sequence prevents shortened-queue same-turn repurchase collision',()=>{
  const salt=`recruit-order:${ctx.city}:${ctx.item}:${ctx.commander}`;
  const oldFirst=`rr_${gameIdSuffix(ctx.seed,ctx.turn,salt,1)}`;
  const oldAfterShorten=`rr_${gameIdSuffix(ctx.seed,ctx.turn,salt,1)}`;
  assert.equal(oldFirst,oldAfterShorten);
  const first=callBatch(undefined); assert.equal(first.ok,true); assert.equal(first.nextSequence,1);
  const afterCancellationAndRead=callBatch(first.nextSequence);
  assert.equal(afterCancellationAndRead.ok,true); assert.equal(afterCancellationAndRead.nextSequence,2);
  assert.notEqual(first.receiptIds[0],afterCancellationAndRead.receiptIds[0]);
});
test('invalid sequence or quantity refuses without mutating persisted state',()=>{
  const state={ [ctx.city]:7 }; const before=JSON.stringify(state);
  assert.equal(prepareRecruitOrderBatch(state[ctx.city],0,ctx.seed,ctx.turn,ctx.city,ctx.item,ctx.commander,gameIdSuffix).ok,false);
  assert.equal(prepareRecruitOrderBatch(-1,1,ctx.seed,ctx.turn,ctx.city,ctx.item,ctx.commander,gameIdSuffix).ok,false);
  assert.equal(prepareRecruitOrderBatch(Number.MAX_SAFE_INTEGER,1,ctx.seed,ctx.turn,ctx.city,ctx.item,ctx.commander,gameIdSuffix).ok,false);
  assert.equal(JSON.stringify(state),before);
  const prepare=mainSource.indexOf('const preparedOrderBatch =');
  const firstPayment=mainSource.indexOf('city.manpower = d.manpower;',prepare);
  const queueCommit=mainSource.indexOf('cityProd.set(cityId, nextProd);',prepare);
  const seqCommit=mainSource.indexOf('recruitOrderLastSequenceByCity.set(cityId, preparedOrderBatch.nextSequence);',prepare);
  assert.ok(prepare>=0 && firstPayment>prepare && queueCommit>firstPayment && seqCommit>queueCommit);
});
test('counter survives save-shaped JSON roundtrip; missing legacy field starts at zero',()=>{
  const first=callBatch(undefined); const roundtrip=JSON.parse(JSON.stringify({ cityRecruitOrderLastSequenceByCity:{[ctx.city]:first.nextSequence} }));
  const next=callBatch(roundtrip.cityRecruitOrderLastSequenceByCity[ctx.city]); assert.equal(next.nextSequence,2); assert.notEqual(first.receiptIds[0],next.receiptIds[0]);
  const legacy=JSON.parse('{}'); const legacyFirst=callBatch(legacy.cityRecruitOrderLastSequenceByCity?.[ctx.city]);
  assert.equal(legacyFirst.nextSequence,1); assert.match(legacyFirst.receiptIds[0],/^rr2_/);
  assert.match(mainSource,/cityRecruitOrderLastSequenceByCity: Object\.fromEntries\(recruitOrderLastSequenceByCity\)/);
  assert.match(saveSource,/cityRecruitOrderLastSequenceByCity: obj2\.cityRecruitOrderLastSequenceByCity/);
  assert.match(saveSource,/return JSON\.stringify\(stamped, setAwareReplacer\)/);
  assert.match(mainSource,/saved\.cityRecruitOrderLastSequenceByCity/);
});
test('actual frozen serializer preserves the counter object through JSON serialization',()=>{
  const receipt='rr2_city-a_9_suffix';
  const value=serializeGame({wersja:3,cityRecruitOrderLastSequenceByCity:{[ctx.city]:9},
    units:[{id:'spawned-unit',typeId:ctx.item,queueReceiptId:receipt,rallyGeneralId:ctx.commander}],explored:new Set(['1,2'])});
  const parsed=JSON.parse(value);
  assert.equal(parsed.wersja,3);
  assert.deepEqual(parsed.cityRecruitOrderLastSequenceByCity,{[ctx.city]:9});
  assert.deepEqual(parsed.units,[{id:'spawned-unit',typeId:ctx.item,queueReceiptId:receipt,rallyGeneralId:ctx.commander}]);
  assert.deepEqual(parsed.explored,['1,2']);
});
test('type contract GAP: SaveGame interface omits the counter property despite snapshot and load use',()=>{
  const saveInterface=blockBody(saveSource,'export interface SaveGame');
  assert.doesNotMatch(saveInterface,/cityRecruitOrderLastSequenceByCity/);
  assert.match(mainSource,/function buildSaveGameSnapshot\(label\?: string\): SaveGame/);
  assert.match(mainSource,/cityRecruitOrderLastSequenceByCity: Object\.fromEntries\(recruitOrderLastSequenceByCity\)/);
  assert.match(mainSource,/saved\.cityRecruitOrderLastSequenceByCity/);
});
test('counter is not reset when a queue is shortened; only an accepted batch commits sequence',()=>{
  assert.equal((mainSource.match(/recruitOrderLastSequenceByCity\.set\(/g)||[]).length,3);
  assert.equal((mainSource.match(/recruitOrderLastSequenceByCity\.delete\(/g)||[]).length,0);
  assert.ok((mainSource.match(/recruitOrderLastSequenceByCity\.clear\(\)/g)||[]).length>=5);
  const batch=mainSource.indexOf('const preparedOrderBatch =');
  assert.ok(mainSource.indexOf('cityProd.set(cityId, nextProd);',batch)<mainSource.indexOf('recruitOrderLastSequenceByCity.set(cityId, preparedOrderBatch.nextSequence);',batch));
});
test('readback and production remain bound to the originally stored commander after current selection changes',()=>{
  assert.match(mainSource,/queueReceiptId: rec\.queueReceiptId/);
  assert.match(mainSource,/rallyGeneralId: rec\.rallyGeneralId/);
  assert.match(mainSource,/receiptUnit\.rallyGeneralId === rec\.rallyGeneralId/);
  assert.match(mainSource,/queueReceiptId: rec\.queueReceiptId/);
  const probeSource=fs.readFileSync(new URL('../G43-TASK05-OP-QUEUE-OBSERVABLE-IDS-01/probe-copy/queue-observable-ids-probe.cjs',import.meta.url),'utf8');
  assert.match(probeSource,/afterSelectionEntries/);
  assert.match(probeSource,/item\.rallyGeneralId === firstLeader && item\.queueReceiptId === entry\.queueReceiptId/);
  assert.match(probeSource,/unit\.rally === firstLeader/);
});
test('exact frozen input tree can be read locally (no worktree dependency)',()=>{
  const root=execFileSync('git',['-C','../../The-Game','rev-parse','cfbe3ae0d762634ad423cfb641ab46e4d3675f81:gra/src/units/setup.ts'],{encoding:'utf8'}).trim();
  assert.equal(root,'b82e28a4a7c8540384d412c04b1243bdfcace644');
  assert.match(setupSource,/export interface RuntimeUnit/);
  assert.match(productionSource,/export type ProductionItem/);
});
