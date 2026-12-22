'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('/workspace/audit-civ6/work/growth-F1015/gra/node_modules/typescript');
const f1015 = '/workspace/audit-civ6/work/growth-F1015/gra/src/game';
const candidate = path.join(__dirname, '../src/game');
const modules = new Map();
function loadTs(file) {
  const resolved = path.resolve(file);
  if (modules.has(resolved)) return modules.get(resolved).exports;
  const text = fs.readFileSync(resolved, 'utf8');
  const js = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  modules.set(resolved, module);
  const localRequire = spec => {
    if (!spec.startsWith('.')) return require(spec);
    const base = path.resolve(path.dirname(resolved), spec);
    for (const suffix of ['.ts', '.js', '/index.ts']) {
      if (fs.existsSync(base + suffix)) return loadTs(base + suffix);
    }
    throw new Error(`cannot resolve ${spec} from ${resolved}`);
  };
  new Function('module', 'exports', 'require', js)(module, module.exports, localRequire);
  return module.exports;
}
const treaties = loadTs(path.join(f1015, 'diplomacy-treaties.ts'));
const adapter = loadTs(path.join(candidate, 'alliance-conflict-adapter.ts'));
const checks = [];
function ok(value, label) { assert.equal(value, true, label); checks.push(label); }
function deal(id, kind, a, b) { return { id, rodzaj: kind, strony: [Math.min(a, b), Math.max(a, b)], wygasaTura: null }; }
function relation(a, b, status) { return [`${Math.min(a, b)}_${Math.max(a, b)}`, { status }]; }

const activeDeals = [
  deal('def-01', 'sojusz_defensywny', 0, 1),
  deal('legacy-02', 'sojusz_wojskowy', 0, 2),
  deal('trade-03', 'umowa_szlakow', 0, 4),
];
let relations = new Map([relation(1, 2, 'wojna'), relation(0, 1, 'pokoj'), relation(0, 2, 'pokoj')]);
let directions = [{ attackerId: 1, victimId: 2, episodeId: 'w1' }];
let snapshot = adapter.readAllianceConflictSnapshot(0, activeDeals, relations, directions);
ok(JSON.stringify(snapshot.activePartners) === JSON.stringify([
  { ownerId: 1, kind: 'sojusz_defensywny' }, { ownerId: 2, kind: 'sojusz_pelny' },
]), 'projects real ActiveDeal formal kinds and ignores non-alliance treaty');
ok(snapshot.activePartners.every(partner => {
  const actual = treaties.allianceFormalKindBetween(activeDeals, 0, partner.ownerId);
  return partner.kind === (actual === 'wojskowy' ? 'sojusz_pelny' : 'sojusz_defensywny');
}), 'projection matches F1015 allianceFormalKindBetween precedence');
ok(snapshot.wars.length === 1 && snapshot.wars[0].attackerId === 1 && snapshot.wars[0].victimId === 2,
  'keeps recorded attacker/victim direction rather than sorted pair order');
const forcedChoices = [...adapter.iterateSnapshotChoices(snapshot)];
ok(forcedChoices.length === 2 && forcedChoices.every(choice => choice.mode === 'forced-war'),
  'outbreak produces forced-war choices only');
ok(forcedChoices.some(choice => choice.obligations.some(ob => ob.role === 'attacker' && ob.alliedOwnerId === 1 && !ob.required)),
  'defensive-alliance partner on attacker side has no required offensive support');
ok(forcedChoices.some(choice => choice.obligations.some(ob => ob.role === 'defender' && ob.alliedOwnerId === 2 && ob.required)),
  'full-alliance partner on victim side has required defensive support');

const offerSnapshot = adapter.readAllianceConflictSnapshot(0, activeDeals, relations, directions,
  { ownerId: 3, kind: 'sojusz_pelny', offerId: 'offer-3-a' });
const offerChoices = [...adapter.iterateSnapshotChoices(offerSnapshot)];
ok(offerChoices.some(choice => choice.mode === 'decline-offer'), 'new offer presents explicit decline side');
ok(offerChoices.some(choice => choice.mode === 'accept-offer' && choice.retainedOwnerIds.includes(3)),
  'new offer presents acceptance side retaining offered owner');
ok(offerChoices.every(choice => choice.mode !== 'accept-offer' || choice.retainedOwnerIds.includes(3)),
  'all accepted alternatives retain the offered owner');
assert.throws(() => adapter.readAllianceConflictSnapshot(0, activeDeals,
  new Map([relation(0, 3, 'wojna'), relation(1, 2, 'wojna')]),
  [{ attackerId: 0, victimId: 3, episodeId: 'direct-war' }, { attackerId: 1, victimId: 2, episodeId: 'w1' }],
  { ownerId: 3, kind: 'sojusz_pelny', offerId: 'offer-3-a' }), /parties are at war/,
  'an offer between directly warring parties is rejected'); checks.push('direct war offer rejected');
assert.throws(() => adapter.readAllianceConflictSnapshot(0, activeDeals,
  new Map([relation(0, 1, 'wojna'), relation(1, 2, 'wojna')]),
  [{ attackerId: 0, victimId: 1, episodeId: 'stale-alliance-war' }, { attackerId: 1, victimId: 2, episodeId: 'w1' }]),
  /active alliance .* conflicts with a direct war/,
  'an active deal with the focal owner cannot be projected as a live alliance during direct war'); checks.push('active direct-war alliance rejected');
const selected = offerChoices.find(choice => choice.mode === 'accept-offer');
ok(adapter.validateSnapshotChoice(selected, offerSnapshot, offerSnapshot, 0).valid,
  'fresh snapshot and correct active seat validate selection');
ok(!adapter.validateSnapshotChoice(selected, offerSnapshot, offerSnapshot, 5).valid,
  'wrong active hot-seat owner makes selection stale');
const replacedOffer = adapter.readAllianceConflictSnapshot(0, activeDeals, relations, directions,
  { ownerId: 3, kind: 'sojusz_pelny', offerId: 'offer-3-b' });
ok(!adapter.validateSnapshotChoice(selected, offerSnapshot, replacedOffer, 0).valid,
  'same owner/kind but replaced offer id makes selection stale');

const renewed = adapter.readAllianceConflictSnapshot(0, activeDeals, relations,
  [{ attackerId: 1, victimId: 2, episodeId: 'w2-after-peace' }],
  { ownerId: 3, kind: 'sojusz_pelny', offerId: 'offer-3-a' });
ok(!adapter.validateSnapshotChoice(selected, offerSnapshot, renewed, 0).valid,
  'same directed war after peace/redeclaration invalidates old snapshot by episode revision');
assert.throws(() => adapter.readAllianceConflictSnapshot(0, activeDeals, relations, []),
  adapter.MissingCurrentWarDirectionError, 'unknown active war direction is rejected'); checks.push('missing direction rejected');
assert.throws(() => adapter.readAllianceConflictSnapshot(0, activeDeals,
  new Map([relation(1, 2, 'pokoj')]),
  [{ attackerId: 2, victimId: 1, episodeId: 'stale' }]), /stale against current relation status/,
  'direction fact for non-war pair rejected'); checks.push('stale direction rejected');
assert.throws(() => adapter.readAllianceConflictSnapshot(0, activeDeals, relations,
  [{ attackerId: 1, victimId: 2, episodeId: 'a' }, { attackerId: 2, victimId: 1, episodeId: 'b' }]), /duplicate current war direction/,
  'conflicting directions rejected'); checks.push('duplicate directions rejected');

relations = new Map([relation(1, 2, 'wojna')]);
directions = [{ attackerId: 2, victimId: 1, episodeId: 'reversed' }];
const reversed = adapter.readAllianceConflictSnapshot(0, activeDeals, relations, directions);
ok(reversed.wars[0].attackerId === 2 && reversed.wars[0].victimId === 1,
  'reverse declaration direction is preserved from authoritative fact');
const reversedChoices = [...adapter.iterateSnapshotChoices(reversed)];
ok(reversedChoices.some(choice => choice.obligations.some(ob => ob.role === 'defender' && ob.alliedOwnerId === 1 && ob.required)),
  'reversed war direction makes defensive-alliance owner the required defender');

console.log(`PASS alliance conflict adapter: ${checks.length} assertions; F1015 ActiveDeal projection + CORE DEF1 choices/revalidation`);
console.log(`activePartners=${snapshot.activePartners.length}; wars=${snapshot.wars.length}; offerChoices=${offerChoices.length}; revisions=${snapshot.warRevision}/${renewed.warRevision}`);
