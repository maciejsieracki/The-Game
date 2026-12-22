'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const sourcePath = path.join(__dirname, '../src/game/alliance-conflict-core.ts');
const source = fs.readFileSync(sourcePath, 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const core = mod.exports;
let assertions = 0;
function ok(value, label) { assert.equal(value, true, label); assertions++; }
function owners(choices) { return choices.map(c => c.retainedOwnerIds.join(',')); }

const partners = [
  { ownerId: 10, kind: 'sojusz_pelny' },
  { ownerId: 20, kind: 'sojusz_defensywny' },
  { ownerId: 30, kind: 'sojusz_pelny' },
];
const wars = [
  { attackerId: 10, victimId: 20 },
  { attackerId: 20, victimId: 30 },
];
const forced = [...core.iterateForcedWarChoices(partners, wars)];
assert.deepEqual(owners(forced), ['10,30', '20']); assertions++;
for (const choice of forced) {
  ok(choice.forced, 'war choice is marked forced');
  ok(choice.breakConsequence === 'none' && !choice.warningRequired, 'forced drops carry no penalty or voluntary warning');
  ok(core.validateAllianceConflictChoice(choice, partners, wars).valid, 'generated war option is legal against its snapshot');
}

// Four attacker/defender × defensive/full cases from P1.
for (const kind of ['sojusz_defensywny', 'sojusz_pelny']) {
  const attacker = { ownerId: 1, kind };
  const defender = { ownerId: 2, kind };
  const war = [{ attackerId: 1, victimId: 2 }];
  const attackOb = core.iterateForcedWarChoices([attacker], war).next().value.obligations[0];
  ok(attackOb.role === 'attacker' && attackOb.required === (kind === 'sojusz_pelny'), `attacker obligation follows ${kind}`);
  const defenseOb = core.iterateForcedWarChoices([defender], war).next().value.obligations[0];
  ok(defenseOb.role === 'defender' && defenseOb.required, `defender obligation applies to ${kind}`);
}

// New offer can be declined while retaining old agreements, or accepted in a maximal compatible set.
const old = [
  { ownerId: 1, kind: 'sojusz_pelny' },
  { ownerId: 2, kind: 'sojusz_defensywny' },
];
const offer = { ownerId: 3, kind: 'sojusz_pelny' };
const offerWars = [{ attackerId: 3, victimId: 1 }];
const offerChoices = [...core.iterateOfferChoices(old, offerWars, offer)];
const decline = offerChoices.find(c => c.mode === 'decline-offer');
const accept = offerChoices.find(c => c.mode === 'accept-offer');
ok(!!decline && decline.retainedOwnerIds.join(',') === '1,2', 'decline keeps compatible old agreements');
ok(!!accept && accept.retainedOwnerIds.join(',') === '2,3', 'accept retains offer and all compatible old agreements');
ok(accept.droppedOwnerIds.join(',') === '1' && accept.warningRequired, 'voluntary replacement reports dropped ally and warning');
ok(accept.breakConsequence === 'standard' && !accept.forced, 'voluntary replacement delegates standard consequences');
ok(core.validateAllianceConflictChoice(accept, old, offerWars, offer).valid, 'offer choice validates against unchanged state');
const stale = core.validateAllianceConflictChoice(accept, old, [...offerWars, { attackerId: 2, victimId: 3 }], offer);
ok(!stale.valid && stale.reason === 'stale', 'new war invalidates saved choice before confirmation');
const unexpectedWithOffer = core.validateAllianceConflictChoice({ ...decline, mode: 'unexpected' }, old, offerWars, offer);
ok(!unexpectedWithOffer.valid && unexpectedWithOffer.reason === 'invalid-choice', 'unknown mode is rejected even when an offer is present');
const unexpectedWithoutOffer = core.validateAllianceConflictChoice({ ...forced[0], mode: 'unexpected' }, partners, wars);
ok(!unexpectedWithoutOffer.valid && unexpectedWithoutOffer.reason === 'invalid-choice', 'unknown mode is rejected without an offer');
const forcedWithOffer = core.validateAllianceConflictChoice(forced[0], partners, wars, { ownerId: 40, kind: 'sojusz_pelny' });
ok(!forcedWithOffer.valid && forcedWithOffer.reason === 'invalid-choice', 'forced-war mode cannot be combined with an offer');
const acceptWithoutOffer = core.validateAllianceConflictChoice(accept, old, offerWars);
ok(!acceptWithoutOffer.valid && acceptWithoutOffer.reason === 'invalid-choice', 'accept-offer mode requires an offer');
const declineWithoutOffer = core.validateAllianceConflictChoice(decline, old, offerWars);
ok(!declineWithoutOffer.valid && declineWithoutOffer.reason === 'invalid-choice', 'decline-offer mode requires an offer');
const forged = { ...decline, retainedOwnerIds: [1], droppedOwnerIds: [2] };
const invalid = core.validateAllianceConflictChoice(forged, old, offerWars, offer);
ok(!invalid.valid && invalid.reason === 'invalid-choice', 'non-maximal saved choice is rejected');
const branchingOfferChoices = [...core.iterateOfferChoices([
  { ownerId: 10, kind: 'sojusz_pelny' }, { ownerId: 11, kind: 'sojusz_defensywny' },
  { ownerId: 12, kind: 'sojusz_pelny' },
], [
  { attackerId: 10, victimId: 11 }, { attackerId: 12, victimId: 13 },
], { ownerId: 13, kind: 'sojusz_pelny' })];
assert.deepEqual(owners(branchingOfferChoices.filter(c => c.mode === 'accept-offer')), ['10,13', '11,13']);
assert.deepEqual(owners(branchingOfferChoices.filter(c => c.mode === 'decline-offer')), ['10,12', '11,12']);
assertions += 2;

// An explicit offer is required to add an owner again; no history is used for automatic renewal.
const emptyWarChoices = [...core.iterateForcedWarChoices([], [])];
ok(emptyWarChoices.length === 1 && emptyWarChoices[0].retainedOwnerIds.length === 0, 'peace with no active treaty yields empty state without renewal');
const explicitOffer = [...core.iterateOfferChoices([], [], { ownerId: 9, kind: 'sojusz_pelny' })];
ok(explicitOffer.some(c => c.mode === 'accept-offer' && c.retainedOwnerIds.includes(9)), 'only an explicit new offer adds a former partner');

// Disconnected conflict components are combined lazily rather than materializing 2^20 choices.
const many = [];
const manyWars = [];
for (let i = 0; i < 20; i++) {
  many.push({ ownerId: i * 2, kind: 'sojusz_pelny' }, { ownerId: i * 2 + 1, kind: 'sojusz_defensywny' });
  manyWars.push({ attackerId: i * 2, victimId: i * 2 + 1 });
}
const lazy = core.iterateForcedWarChoices(many, manyWars);
const firstThree = [lazy.next(), lazy.next(), lazy.next()];
ok(firstThree.every(item => !item.done), 'large disconnected graph yields options incrementally');
assert.deepEqual(firstThree.map(item => item.value.retainedOwnerIds.length), [20, 20, 20]); assertions++;

// Exhaustively compare the graph splitter + maximal-set generator to a small brute-force oracle.
for (let n = 0; n <= 5; n++) {
  const vertices = Array.from({ length: n }, (_, i) => i);
  const possibleEdges = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) possibleEdges.push([a, b]);
  for (let graphMask = 0; graphMask < (1 << possibleEdges.length); graphMask++) {
    const graphWars = possibleEdges.flatMap(([a, b], bit) => graphMask & (1 << bit)
      ? [{ attackerId: a, victimId: b }] : []);
    const graphPartners = vertices.map(ownerId => ({ ownerId, kind: 'sojusz_pelny' }));
    const expected = [];
    for (let setMask = 0; setMask < (1 << n); setMask++) {
      const selected = vertices.filter(ownerId => setMask & (1 << ownerId));
      const selectedSet = new Set(selected);
      const independent = graphWars.every(war => !(selectedSet.has(war.attackerId) && selectedSet.has(war.victimId)));
      const maximal = vertices.every(ownerId => selectedSet.has(ownerId)
        || graphWars.some(war => (war.attackerId === ownerId && selectedSet.has(war.victimId))
          || (war.victimId === ownerId && selectedSet.has(war.attackerId))));
      if (independent && maximal) expected.push(selected.join(','));
    }
    const actual = [...core.iterateForcedWarChoices(graphPartners, graphWars)]
      .map(choice => choice.retainedOwnerIds.join(',')).sort();
    assert.deepEqual(actual, expected.sort(), `maximal independent sets match brute force for n=${n}, graph=${graphMask}`);
    assertions++;
  }
}

// Inputs are not mutated by either generator.
assert.deepEqual(partners, [
  { ownerId: 10, kind: 'sojusz_pelny' },
  { ownerId: 20, kind: 'sojusz_defensywny' },
  { ownerId: 30, kind: 'sojusz_pelny' },
]); assertions++;
console.log(`PASS alliance-conflict-core: ${assertions} assertions; maximal compatible sets, offer/war obligations, stale guard, P11, lazy components`);
