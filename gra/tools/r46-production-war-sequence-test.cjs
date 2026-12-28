// R46 isolated harness: executes the exact production function declarations from main.ts.
// Side effects are deterministic mocks; no game, browser, or product files are changed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('/workspace/scratch/civ-web-chargebonus-candidate/gra/node_modules/typescript');
const src = fs.readFileSync('/workspace/scratch/r46-war-qa/gra/src/main.ts', 'utf8');
const ast = ts.createSourceFile('main.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
function extract(name) {
  let found;
  function walk(n) {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name) found = n;
    ts.forEachChild(n, walk);
  }
  walk(ast);
  assert.ok(found, `production function ${name} found`);
  const raw = src.slice(found.getFullStart(), found.end);
  const js = ts.transpileModule(raw, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return new Function('scope', `with (scope) { return (${js}); }`);
}
const pair = (a,b) => [Math.min(a,b), Math.max(a,b)].join(':');
const rels = new Map();
const metas = new Map();
const invite = [];
const effects = [];
let peaceLocked = false;
let playerWarAllowed = true;
let aiWarAllowed = true;
const rel = (a,b) => rels.get(pair(a,b)) || { status: 'pokoj', zaufanie: 50 };
const setRel = (a,b,r) => rels.set(pair(a,b), r);
const scope = {
  ME: () => 0,
  turn: 8,
  isMe: id => id === 0,
  ownerDiploLabel: id => `civ${id}`,
  isPeaceLockedBetween: () => peaceLocked,
  diplomacyLayerForOwner: () => 'foreign',
  playerDiplomacyActionAllowed: (_layer, action) => action === 'war' && playerWarAllowed,
  warLimitAllowsDeclaration: (attackerId) => attackerId === 0 || aiWarAllowed,
  chargeWarDeclarationCredibility: (a,b) => { effects.push(['credibility',a,b]); return false; },
  breakTreatiesOnWar: (a,b) => { effects.push(['breakTreaties',a,b]); },
  applyAllianceObligationsOnWar: (a,b) => {
    effects.push(['allianceObligations',a,b]);
    // Exact documented human-obligation effect: AI ally declaration queues a durable call.
    if (a === 1 && b === 3) invite.push({ id: 'alliance-war-8-1-3-call-3', target: 3, outcome: null });
  },
  setDiploRelation: setRel,
  getDiploRelation: rel,
  applyDiploEventTracked: (_a,_b,r,event) => event === 'wojna_wypowiedziana' ? { ...r, status: 'wojna' } : r,
  getDiploPairMeta: (a,b) => metas.get(pair(a,b)) || {},
  setDiploPairMeta: (a,b,m) => metas.set(pair(a,b), m),
  withWarTyp: (m,t) => ({...m, typWojny:t}),
  zarejestrujWypowiedzenie: (...x) => effects.push(['flag',...x]),
  przyczynaWypowiedzenia: () => 'bez_powodu',
  maCasusBelliAktywne: () => false,
  pruneTributeNegotiationsBetween: () => {},
  recordWarDeclarationEvent: (a,b) => effects.push(['war-event',a,b]),
  pruneInvalidNegotiations: () => {},
  showHintMessage: () => {}, updateDiplomacyAudience: () => {}, updateDiplomacyPanel: () => {},
  updateHud: () => {}, wireUnitRendererRingStance: () => {}, maybeShowSharedEnemyHint: () => {},
  diplomacyLayerForOwner: () => 'foreign',
  simplifiedDiplomacyOwners: new Set(), foreignTypeOwners: new Set(), getDiplomaticContacts: () => new Set([3]),
};
const ownerDeclareWarOn = extract('ownerDeclareWarOn')(scope);
const playerDeclareWarOnOwner = extract('playerDeclareWarOnOwner')(scope);

// Model the real new-shared-war execution order: preflight, AI declaration, then player's ordinary function.
const preflightLegal = !scope.isPeaceLockedBetween(0,3)
  && scope.playerDiplomacyActionAllowed(scope.diplomacyLayerForOwner(3), 'war')
  && scope.warLimitAllowsDeclaration(1,3,'naturalna')
  && scope.warLimitAllowsDeclaration(0,3,'naturalna');
assert.equal(preflightLegal, true);
ownerDeclareWarOn(1,3);
assert.equal(rel(1,3).status, 'wojna', 'AI declaration used actual production ownerDeclareWarOn');
assert.equal(invite.length, 1, 'AI alliance obligation leaves durable player call in inbox');
assert.equal(playerDeclareWarOnOwner(3), true, 'unchanged ordinary player gates allow second production declaration');
assert.equal(rel(0,3).status, 'wojna', 'player declaration used actual production playerDeclareWarOnOwner');
assert.equal(invite.length, 1, 'second declaration does not consume pending alliance call');
// Production inbox resolver checks already-at-war after removing the row and records it as joined.
const inboxSource = src.slice(src.indexOf('    function resolveAllianceWarCall('));
assert.match(inboxSource, /pendingDiplomacyInbox\.splice\(idx, 1\);[\s\S]*if \(getDiploRelation\(recipientOwnerId, call\.targetId\)\.status === 'wojna'\)[\s\S]*recordAllianceWarCallOutcome\(id, call, 'joined'\)/);
assert.equal(effects.filter(x => x[0] === 'allianceObligations').length, 2, 'both real declaration functions run their ordinary alliance side effects');

// The real player gates legally refuse before any declaration/effect; no refusal is fabricated after AI commits.
const beforeRefusalEffects = effects.length;
peaceLocked = true;
assert.equal(playerDeclareWarOnOwner(5), false, 'production player peace-lock gate refuses before mutation');
peaceLocked = false;
playerWarAllowed = false;
assert.equal(playerDeclareWarOnOwner(5), false, 'production player diplomacy-layer gate refuses before mutation');
playerWarAllowed = true;
assert.equal(rels.has(pair(0,5)), false, 'both lawful player refusals leave pair at peace');
assert.equal(effects.length, beforeRefusalEffects, 'both gates refuse before credibility/treaty/alliance effects');

// AI-side legal refusals also occur before any war side effects.
aiWarAllowed = false;
const beforeAiRefusalEffects = effects.length;
ownerDeclareWarOn(2,5);
assert.equal(rels.has(pair(2,5)), false, 'production AI war-limit gate refuses before relation mutation');
assert.equal(effects.length, beforeAiRefusalEffects, 'AI war-limit refusal has no declaration side effects');
aiWarAllowed = true;

console.log('PASS production declaration sequence: both normal declarations succeed under unchanged legal gates; pre-commit peace-lock/layer/war-limit gates refuse without mutation. Alliance side effects leave one stale human call after the player joins; production resolver later consumes it as already-joined.');
console.log(JSON.stringify({ preflightLegal, aiWar: rel(1,3).status, playerWar: rel(0,3).status, pendingCallCount: invite.length, lawfulRefusals: ['player peace-lock', 'player diplomacy layer', 'AI war limit'], effectKinds: effects.map(x=>x[0]) }, null, 2));
