'use strict';
/** Production-function smoke for the real Stone forced-war scheduler at T39/T40. */
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const root = path.resolve(__dirname, '..', 'src');
const entry = path.join(__dirname, '.r46-production-entry.ts');
const bundle = path.join(__dirname, '.r46-production-bundle.cjs');
const j = p => JSON.stringify(path.join(root, p));
fs.writeFileSync(entry, `
export { isEligibleForStoneForcedWar } from ${j('game/forced-war-stone')};
export { assignForcedWarPairings } from ${j('game/forced-war-common')};
export { canDeclareWarAtR46, hasOpeningEraWarStarted } from ${j('game/r46-war-order.mjs')};
`);
try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent' });
  const M = require(bundle);
  const eligible = turn => M.isEligibleForStoneForcedWar({ isMainAiCiv: true, isStoneEra: true, currentTurn: turn, isAlreadyAtWarAnyRole: false });
  const subjects = [
    { ownerId: 1, era: 'stone', q: 0, r: 0 },
    { ownerId: 2, era: 'stone', q: 1, r: 0 },
  ];
  const opts = {
    isPairBlocked: () => false,
    totalActiveForcedWarsByOwner: () => 0,
    hexDistanceFn: (aq, ar, bq, br) => Math.abs(aq - bq) + Math.abs(ar - br),
  };
  const preT40 = M.assignForcedWarPairings(eligible(39) ? subjects : [], [], opts);
  if (preT40.assignments.length !== 0) throw new Error('production scheduler assigned before T40');
  if (eligible(39)) throw new Error('Stone forced-war production eligibility opened before T40');
  if (!eligible(40)) throw new Error('Stone forced-war production eligibility closed at T40');
  const t40 = M.assignForcedWarPairings(eligible(40) ? subjects : [], [], opts);
  if (t40.assignments.length !== 2) throw new Error(`expected two directed commands for one pair, got ${t40.assignments.length}`);
  const [{ ownerId, targetId, era }] = t40.assignments;
  if (t40.assignments.some(a => a.era !== 'stone' || a.ownerId === a.targetId || ![1, 2].includes(a.ownerId) || ![1, 2].includes(a.targetId) || Math.min(a.ownerId, a.targetId) !== 1 || Math.max(a.ownerId, a.targetId) !== 2)) throw new Error('scheduler returned anything other than the legal 1↔2 Stone pair');
  const openingAllowed = M.canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: era, openingEraTag: 'stone', openingEraWarStarted: false });
  const ordinaryBlocked = M.canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: null, openingEraTag: 'stone', openingEraWarStarted: false });
  if (!openingAllowed || ordinaryBlocked) throw new Error('R46 command gate did not allow opening Stone war only');
  const declared = new Map([['stone', 1]]); // marker is incremented only in the actual successful declaration branch
  if (!M.hasOpeningEraWarStarted('stone', declared)) throw new Error('successful opening marker did not release subsequent war/alliance gates');
  console.log(`r46 production flow PASS: T39=0; T40 scheduler formed one legal Stone pair (${ownerId}<->${targetId}, two directed queue commands); opening command allowed, ordinary command held; successful-declaration marker unlocks later actions`);
} finally {
  for (const f of [entry, bundle]) { try { fs.unlinkSync(f); } catch {} }
}
