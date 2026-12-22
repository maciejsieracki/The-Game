'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../node_modules/typescript');
const source = path.join(__dirname, '../src/game/alliance-conflict-war-ledger.ts');
const js = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const moduleWrapper = { exports: {} };
new Function('module', 'exports', js)(moduleWrapper, moduleWrapper.exports);
const ledger = moduleWrapper.exports;
let assertions = 0;
function ok(value, label) { assert.equal(value, true, label); assertions++; }

const pairKey = '1_2';
let pairMeta = new Map([[pairKey, { trustPnGainedThisTurn: 2 }]]);
let meta = ledger.recordNewWarEpisode(pairMeta.get(pairKey), 'game-scope-1', 4, 2, 1);
pairMeta.set(pairKey, meta);
let directions = ledger.currentWarDirectionsFromPairMeta(pairMeta);
ok(directions.length === 1 && directions[0].attackerId === 2 && directions[0].victimId === 1,
  'explicit new declaration preserves attacker/victim direction');
const episode1 = directions[0].episodeId;

// F1015 save shape: meta.diplomacyPairMeta is serialized as Array.from(map.entries()).
const savedMeta = JSON.parse(JSON.stringify({ diplomacyPairMeta: [...pairMeta.entries()], allianceConflictGameScope: 'game-scope-1' }));
pairMeta = new Map(savedMeta.diplomacyPairMeta);
ok(ledger.currentWarDirectionsFromPairMeta(pairMeta)[0].episodeId === episode1,
  'direction and episode round-trip through save metadata');

meta = ledger.suspendWarEpisode(pairMeta.get(pairKey));
pairMeta.set(pairKey, meta);
ok(ledger.currentWarDirectionsFromPairMeta(pairMeta).length === 0
  && meta.allianceConflictWarDirection.state === 'truce-suspended', 'truce suspends without discarding its direction');
const truceSave = JSON.parse(JSON.stringify({ diplomacyPairMeta: [...pairMeta.entries()] }));
pairMeta = new Map(truceSave.diplomacyPairMeta);
meta = ledger.resumeWarEpisode(pairMeta.get(pairKey));
pairMeta.set(pairKey, meta);
directions = ledger.currentWarDirectionsFromPairMeta(pairMeta);
ok(directions.length === 1 && directions[0].episodeId === episode1 && directions[0].attackerId === 2,
  'truce expiry resumes same direction and episode after save/load');

meta = ledger.endWarEpisode(pairMeta.get(pairKey));
pairMeta.set(pairKey, meta);
ok(ledger.currentWarDirectionsFromPairMeta(pairMeta).length === 0,
  'permanent peace ends the active direction');
meta = ledger.recordNewWarEpisode(pairMeta.get(pairKey), 'game-scope-1', 12, 1, 2);
pairMeta.set(pairKey, meta);
directions = ledger.currentWarDirectionsFromPairMeta(pairMeta);
ok(directions[0].attackerId === 1 && directions[0].victimId === 2 && directions[0].episodeId !== episode1,
  'new reverse declaration after peace gets a new episode');

pairMeta.clear(); // same state transition executed in doStartGame reset path.
ok(ledger.currentWarDirectionsFromPairMeta(pairMeta).length === 0,
  'new-game pair metadata reset removes every old direction');
assert.throws(() => ledger.recordNewWarEpisode({}, 'scope', 1, 4, 4), /distinct/);
assertions++;
assert.throws(() => ledger.recordNewWarEpisode({}, '', 1, 1, 2), /game scope/);
assertions++;
console.log(`PASS alliance conflict war ledger: ${assertions} assertions; explicit direction, truce, peace, re-war and JSON save shape`);
console.log(`episode1=${episode1}; reverseEpisode=${directions[0].episodeId}; resetEntries=${pairMeta.size}`);
