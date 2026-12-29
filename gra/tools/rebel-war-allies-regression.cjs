'use strict';
// Execute exact main.ts function bodies with explicit dependency stubs; no app/DOM startup.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require(path.join(process.env.REBEL_NODE_MODULES || path.resolve(__dirname, '../node_modules'), 'typescript'));
const esbuild = require(path.join(process.env.REBEL_NODE_MODULES || path.resolve(__dirname, '../node_modules'), 'esbuild'));
const root = process.env.REBEL_GRA || path.resolve(__dirname, '..');
const mainPath = path.join(root, 'src/main.ts');
const text = fs.readFileSync(mainPath, 'utf8');
const ast = ts.createSourceFile(mainPath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const nodes = new Map();
(function visit(n) {
  if (ts.isFunctionDeclaration(n) && n.name) nodes.set(n.name.text, n);
  ts.forEachChild(n, visit);
})(ast);
function body(name) { const n = nodes.get(name); assert.ok(n, `function missing: ${name}`); return n.getText(ast); }
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rebel-war-closures-'));
const entry = path.join(tmp, 'entry.ts');
const out = path.join(tmp, 'entry.cjs');
fs.writeFileSync(entry, `
export { allianceObligationsForWarDeclaration, treatiesBrokenByRefusal, allianceFormalKindBetween, isDefensiveAllianceWarObligation } from '${root}/src/game/diplomacy-treaties';
export { recordNewWarEpisode, suspendWarEpisode, resumeWarEpisode, endWarEpisode } from '${root}/src/game/alliance-conflict-war-ledger';
export { runAllianceWarJoinLoop } from '${root}/src/game/alliance-war-join-loop';
export { aiHonorsAllianceWarObligation } from '${root}/src/game/ai';
`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent' });
const real = require(out);
const no = () => {};
function makeHarness(declarer, ally, accept = true) {
  let activeSeat = declarer;
  let activeDeals = [{ id: `alliance-${declarer}-${ally}`, rodzaj: 'sojusz_pelny', strony: [Math.min(declarer, ally), Math.max(declarer, ally)], wygasaTura: null, zawartaTura: 0 }];
  const pendingDiplomacyInbox = [];
  const allianceWarCallHistory = [];
  const diplomacyRelations = new Map();
  const diplomacyPairMeta = new Map();
  const key = (a,b) => `${Math.min(a,b)}_${Math.max(a,b)}`;
  const relation = (a,b) => diplomacyRelations.get(key(a,b)) || { status: 'neutralni', zaufanie: 50, respekt: 50 };
  const deps = {
    activeDeals, pendingDiplomacyInbox, allianceWarCallHistory, diplomacyRelations, diplomacyPairMeta,
    turn: 12, humanSeats: { humanOwnerIds: [0,1] }, REBEL_FACTION_OWNER_ID: -99,
    allianceConflictGameScope: 'C22-closures', diploWarReasonCtx: null,
    ME: () => activeSeat, isMe: id => id === activeSeat, isHuman: id => id === 0 || id === 1,
    ownerDiploLabel: id => `owner-${id}`, refreshD1bHud: no, showHintMessage: no,
    updateDiplomacyAudience: no, updateDiplomacyPanel: no, updateHud: no, wireUnitRendererRingStance: no,
    refreshCityMapOutlines: no, refreshTerritoryBorderOverlay: no, validateActiveSieges: no,
    pruneStaleAllianceConflictPending: no, recordAiAiWarPeaceNews: no, resetWarBattlePoints: m => m,
    diploPairKey: key, getDiploRelation: relation,
    getDiploPairMeta: (a,b) => diplomacyPairMeta.get(key(a,b)) || {},
    setDiploPairMeta: (a,b,m) => diplomacyPairMeta.set(key(a,b), m),
    recordNewWarEpisode: real.recordNewWarEpisode, suspendWarEpisode: real.suspendWarEpisode,
    resumeWarEpisode: real.resumeWarEpisode, endWarEpisode: real.endWarEpisode,
    allianceObligationsForWarDeclaration: real.allianceObligationsForWarDeclaration,
    allianceFormalKindBetween: real.allianceFormalKindBetween,
    treatiesBrokenByRefusal: real.treatiesBrokenByRefusal,
    isDefensiveAllianceWarObligation: real.isDefensiveAllianceWarObligation,
    isAutoAllianceJoinEnabled: () => true,
    runAllianceWarJoinLoop: real.runAllianceWarJoinLoop,
    filterAllianceObligationsRespectingPeaceLock: (obs, _lock) => obs,
    allAiOwnerIdsOnMap: () => ally > 1 ? [ally] : [], runAiAllianceConflictCascade: no,
    removeTreatiesById: (deals, ids) => deals.filter(d => !ids.includes(d.id)),
    reconcileAllianceStatusAfterDeals: no,
    syncRelationFromDeals: no, appendWiarygodnoscEvent: no,
    _diplomacyParams: () => ({ wiarygodnoscP5PomocSojusznikowi: 0, wiarygodnoscN4OdmowaObowiazkuSojuszu: 0 }),
    chargeWarDeclarationCredibility: () => false, breakTreatiesOnWar: no,
    applyDiploEventTracked: (_a,_b,rel) => ({ ...rel, status: 'wojna' }),
    zarejestrujWypowiedzenie: no, recordWarDeclarationEvent: no,
    getWarTypFromMeta: () => 'naturalna', withWarTyp: m => m,
    isPeaceLockedBetween: () => false, interCivWarBlockedForAi: () => false,
    warLimitAllowsDeclaration: () => true, aiHonorsAllianceWarObligation: real.aiHonorsAllianceWarObligation,
    buildAllianceWarObligationCtx: () => ({ militaryRatio: 1, activeWarCount: 0, peacefulArchetype: false, minRatioHonor: 0.55, maxWarsBeforeRefuse: 1, trustToRequestingAlly: 80, minTrustHonor: 20, sojuszPelny: true, pelnyAutomatyczny: true }), effectiveGameDifficultyForOwner: () => 'normal',
    chooseAiForcedWarChoice: no, iterateForcedWarChoices: no, allianceConflictSnapshotForPendingWar: no,
    commitAiForcedWarChoice: no, joinAllyToWar: no,
  };
  const source = [
    body('setDiploRelation'), body('enqueueAllianceWarCall'), body('recordAllianceWarCallOutcome'),
    body('resolveAllianceWarCall'), body('joinAllyToWar'), body('finalizeAllianceObligationRefusals'),
    body('applyAllianceObligationsOnWar'),
  ].join('\n');
  const js = ts.transpile(`return function(deps) { with(deps) { ${source}; return { setDiploRelation, enqueueAllianceWarCall, resolveAllianceWarCall, applyAllianceObligationsOnWar, getDeals: () => activeDeals }; } }`, { target: ts.ScriptTarget.ES2022 });
  const factory = new Function('deps', js)(deps);
  const api = factory(deps);
  // Principal war declaration is committed exactly where production calls apply... before relation update.
  api.applyAllianceObligationsOnWar(declarer, -99);
  if (ally > 1) {
    assert.equal(pendingDiplomacyInbox.length, 0, 'AI ally has no human decision row');
    assert.equal(relation(ally,-99).status, 'wojna', 'actual AI obligation helper honors automated full alliance');
    assert.equal(diplomacyPairMeta.get(key(ally,-99)).allianceConflictWarDirection, undefined, 'AI rebel war skips owner-only direction ledger');
    assert.equal(diplomacyPairMeta.get(key(ally,-99)).wojnaStartTura, 12, 'AI rebel relation retains war start turn');
    return { aiJoin: true, relation: relation(ally,-99), allianceCount: activeDeals.length };
  }
  assert.equal(pendingDiplomacyInbox.length, 1, 'real applyAllianceObligationsOnWar must enqueue a human ally decision');
  const item = pendingDiplomacyInbox[0];
  assert.equal(item.cmdType, 'alliance_war_call');
  assert.equal(item.allianceWar.targetId, -99);
  assert.equal(item.allianceWar.recipientOwnerId, ally);
  api.setDiploRelation(declarer, -99, { ...relation(declarer,-99), status: 'wojna' }, { warDirection: { attackerId: declarer, victimId: -99 } });
  activeSeat = ally;
  api.resolveAllianceWarCall(item.id, accept);
  assert.equal(pendingDiplomacyInbox.length, 0, 'decision row is consumed after response');
  assert.equal(allianceWarCallHistory.length, 1, 'response recorded once');
  assert.equal(allianceWarCallHistory[0].outcome, accept ? 'joined' : 'refused');
  assert.equal(allianceWarCallHistory[0].targetId, -99);
  if (accept) {
    assert.equal(relation(ally,-99).status, 'wojna', 'accept joins actual main.ts joinAllyToWar path without error');
    assert.equal(diplomacyPairMeta.get(key(ally,-99)).allianceConflictWarDirection, undefined, 'rebel sentinel is excluded from direction ledger');
    assert.ok(diplomacyPairMeta.get(key(ally,-99)).wojnaStartTura === 12, 'war start turn remains stamped');
    assert.equal(api.getDeals().length, 1, 'accept keeps formal alliance');
  } else {
    assert.equal(relation(ally,-99).status, 'neutralni', 'refusal does not declare a war');
    assert.equal(api.getDeals().length, 0, 'refusal breaks the calling alliance');
  }
  return { pending: item, history: allianceWarCallHistory[0], relation: relation(ally,-99), allianceCount: api.getDeals().length };
}
const results = [];
for (const declarer of [0,1]) {
  const ally = 1 - declarer;
  results.push({ declarer, ally, accept: true, ...makeHarness(declarer, ally, true) });
  results.push({ declarer, ally, accept: false, ...makeHarness(declarer, ally, false) });
}
results.push({ declarer: 0, ally: 2, aiAutomaticFullAlliance: true, ...makeHarness(0, 2) });
console.log(JSON.stringify({ result: 'PASS', cases: results.length, results,
  actualMainFunctions: ['applyAllianceObligationsOnWar','enqueueAllianceWarCall','resolveAllianceWarCall','joinAllyToWar','setDiploRelation'],
  stubs: 'UI refresh/toasts, credibility and event log side effects, AI conflict-cascade enumeration; AI honor helper, treaty obligation/loop and named main.ts function bodies execute as shipped.'
}, null, 2));
