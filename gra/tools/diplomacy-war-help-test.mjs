import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateWarHelpTerms, trustAfterWarHelp, warHelpBlockReason, warHelpValuePn } from '../src/game/diplomacy-war-help.ts';

assert.equal(warHelpValuePn(40), 300);
assert.equal(warHelpValuePn(20), 150);
assert.equal(warHelpValuePn(1), 8);
assert.equal(warHelpValuePn(0), 0);
assert.equal(warHelpValuePn(-4), 0);
assert.equal(warHelpValuePn(60), 300);
assert.equal(warHelpValuePn(Number.NaN), 0);
assert.equal(trustAfterWarHelp(), 100);

const valid = {
  hasAlliance: true,
  warIsActive: true,
  targetOwnerId: 7,
  helperOwnerId: 1,
  beneficiaryOwnerId: 2,
  helperAlreadyAtWarWithTarget: false,
  warDeclarationAllowed: true,
  peaceLocked: false,
};
assert.equal(warHelpBlockReason(valid), null);
assert.equal(warHelpBlockReason({ ...valid, hasAlliance: false }), 'nie_sojusznik');
assert.equal(warHelpBlockReason({ ...valid, warIsActive: false }), 'wojna_nieaktywna');
assert.equal(warHelpBlockReason({ ...valid, helperAlreadyAtWarWithTarget: true }), 'pomagajacy_juz_walczy_z_celem');
assert.equal(warHelpBlockReason({ ...valid, warDeclarationAllowed: false }), 'blokada_wypowiedzenia');
assert.equal(warHelpBlockReason({ ...valid, peaceLocked: true }), 'blokada_pokoju');
assert.equal(warHelpBlockReason({ ...valid, targetOwnerId: 1 }), 'brak_celu');

const termsBase = {
  eligibility: valid,
  targetOwnerId: 7,
  payerOwnerId: 2,
  givePn: 300,
  receivePn: 150,
  minimumBenefitPn: 150,
  payerOffersItems: true,
};
// Requesting aid: beneficiary is proposer and pays from its give-side basket.
assert.deepEqual(evaluateWarHelpTerms({ ...termsBase, proposerOwnerId: 2 }), {
  accepted: true, pwBalance: 150, reason: 'Warunki pomocy w wojnie spełnione',
});
// Offering aid to an ally: beneficiary is responder and pays from receive-side basket.
assert.deepEqual(evaluateWarHelpTerms({ ...termsBase, proposerOwnerId: 1 }), {
  accepted: true, pwBalance: 0, reason: 'Warunki pomocy w wojnie spełnione',
});
assert.equal(evaluateWarHelpTerms({ ...termsBase, proposerOwnerId: 2, givePn: 149 }).accepted, false);
assert.equal(evaluateWarHelpTerms({ ...termsBase, proposerOwnerId: 2, payerOffersItems: false }).accepted, false);
assert.equal(evaluateWarHelpTerms({ ...termsBase, proposerOwnerId: 2, payerOwnerId: 1 }).accepted, false);

const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../src/ui/diplomacyAudience.ts', import.meta.url), 'utf8');
const proposals = readFileSync(new URL('../src/game/diplomacy-proposals.ts', import.meta.url), 'utf8');
assert.match(main, /warWearinessTurnsToLevel\(state\.level, WAR_WEARINESS_PARAMS\.zmeczenie\.progWymuszonyPokoj\)/);
assert.match(main, /warHelp: warHelpPayload \? warHelpEvalFor\(proposerId, responderId, warHelpPayload\)/);
assert.match(main, /function newSharedWarTargetsFor\(a: number\)/);
assert.match(main, /getDiploRelation\(a, x\)\.status === 'wojna' \|\| getDiploRelation\(ME\(\), x\)\.status === 'wojna'/);
assert.match(main, /warLimitAllowsDeclaration\(a, x, 'naturalna'\)/);
assert.match(main, /warLimitAllowsDeclaration\(ME\(\), x, 'naturalna'\)/);
assert.match(main, /function handlePlayerNewSharedWarRequest\(a: number, x: number\)/);
assert.match(main, /getDiploRelation\(a, x\)\.status !== 'wojna'/);
assert.match(main, /getDiploRelation\(ME\(\), x\)\.status !== 'wojna'/);
assert.match(main, /onNewSharedWarRequest: \(oid: number, x: number\) => handlePlayerNewSharedWarRequest\(oid, x\)/);
assert.match(main, /actionId: 'wspolna_wojna_nowa'/);
assert.match(main, /resolveNegotiationEntryAt\(idx\); \/\/ AI acceptance\/rejection happens through the ordinary evaluator/);
assert.match(main, /newSharedWar: typeof warHelpPayload\?\.sharedWarNewTargetOwnerId/);
assert.match(proposals, /case 'wspolna_wojna_nowa'/);
assert.match(main, /newSharedWarLegalForBoth\(responderId, x\)/);
assert.match(main, /playerDeclareWarOnOwner\(live\.targetOwnerId\)/);
assert.match(main, /ownerDeclareWarOn\(live\.helperOwnerId, live\.targetOwnerId\)/);
assert.match(main, /warHelpTargetOwnerId: target, warHelpPayerOwnerId: payer/);
assert.match(main, /case 'pomoc_wojnie'/);
assert.match(main, /setDiploRelation\(live\.beneficiaryOwnerId, live\.helperOwnerId, \{ \.\.\.rel, zaufanie: trustAfterWarHelp\(\) \}\)/);
assert.match(ui, /function warHelpHtml\(st: DiplomacyAudienceState\)/);
assert.match(ui, /sharedWarRequestHtml\(st\)/);
assert.match(ui, /newSharedWarRequestHtml\(st\)/);
assert.match(ui, /data-nsw-x/);
assert.match(proposals, /case 'pomoc_wojnie'/);
assert.equal((proposals.match(/case 'pomoc_wojnie'/g) ?? []).length, 2, 'AI response and player acceptance both evaluate aid');
assert.match(proposals, /evaluateWarHelpTerms\(/);
assert.match(proposals, /warDeclarationAllowed/);
assert.match(proposals, /evaluateWarHelpTerms\(/);
assert.match(readFileSync(new URL('../src/game/diplomacy-war-help.ts', import.meta.url), 'utf8'), /Pomoc wymaga rzeczywistej korzyści w koszyku negocjacji/);
assert.match(main, /Wybierz rzeczywistą korzyść z koszyka/);
console.log('PASS diplomacy-war-help (34 assertions: pricing, both payer directions, eligibility, and wiring contract)');
