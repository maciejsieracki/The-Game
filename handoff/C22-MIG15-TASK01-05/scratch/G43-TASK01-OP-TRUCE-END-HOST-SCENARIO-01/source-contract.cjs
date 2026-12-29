'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const base = path.join(__dirname, 'inputs');
const read = n => fs.readFileSync(path.join(base, n), 'utf8');
const sha = n => crypto.createHash('sha256').update(fs.readFileSync(path.join(base, n))).digest('hex');
const main = read('candidate-main.ts');
const peace = read('candidate-diplomacy-peace-lock.ts');
const audience = read('candidate-diplomacyAudience.ts');
const panel = read('candidate-diplomacyPanel.ts');
const basket = read('candidate-diplomacyTradeBasket.ts');
const price = read('candidate-diplomacy-truce-end-price.ts');
const hud = read('candidate-diplomacyPendingHud.ts');
const receipt = JSON.parse(read('build-receipt.json'));
const adapter = fs.readFileSync(path.join(__dirname, 'truce-end-dry-run.cjs'), 'utf8');
const checks = {
  publicOpponentRowsCarryOwnerId: /data-owner="' \+ \(rel\.ownerId \?\? ''\)/.test(panel),
  publicOpponentRowsCarryAudienceButtonId: /data-oid="' \+ rel\.ownerId/.test(panel),
  warIsPublicRowClass: /cd-war/.test(panel),
  publicTruceUntilLabelUsesRealTurn: /truceUntilTurnLabelPl\(st\.truceUntilTurn, st\.currentTurn\)/.test(audience),
  publicTurnExposedOnAudienceBox: /data-current-turn="' \+ String\(st\.currentTurn\)/.test(audience),
  basketHasPublicTruceSelectorAndDurations: /class="cdb-chip cdb-chip-peacekind[\s\S]{0,220}data-kind="' \+ k/.test(basket) && /class="cdb-chip cdb-chip-truceturns[\s\S]{0,200}data-turns="' \+ t/.test(basket) && /TRUCE_DURATION_OPTIONS/.test(basket),
  acceptedTruceStoresTurnAndInitiator: /truceUntilTurn: until[\s\S]{0,400}truceInitiatorId: proposerId/.test(main),
  expiryIsExclusiveAndTicked: /currentTurn >= until/.test(peace) && /tickTruceExpiries\(\)/.test(main),
  expiryTickRequiresStatusPeace: /truceExpiryAction\(meta\.truceUntilTurn, turn\) !== 'revert_to_war'\) return;[\s\S]{0,500}ports\.getStatus\(a, b\) !== 'pokoj'/.test(peace),
  recipientIsOtherSideOfInitiator: /export function truceEndOfferTarget[\s\S]{0,400}if \(initiatorId === a\) return b[\s\S]{0,100}if \(initiatorId === b\) return a/.test(peace),
  aiOfferTargetsHumanSide: /if \(ports\.isHuman\(target\) \|\| ports\.isHuman\(initiator\)\)/.test(peace) && /const ai = ports\.isHuman\(target\) \? initiator : target/.test(peace) && /ports\.enqueueOffer\(ai, reason, human\)/.test(peace),
  missingInitiatorDoesNotMakeOffer: /if \(initiator == null \|\| target == null\)[\s\S]{0,150}truceEndToWarCore/.test(peace),
  invalidOrZeroQuoteDoesNotMakeOffer: /if \(rule != null && quote != null && !\(quote > 0\)\)[\s\S]{0,140}truceEndToWarCore/.test(peace),
  symbolicPriceRequiresValidFiniteInputs: /if \(!Number\.isFinite\(requiredPn\)\) return 0/.test(price) && /if \(initiatorId !== a && initiatorId !== b\) return null/.test(price),
  idCreatedByRealInboxProducer: /function enqueueTruceEndOffer[\s\S]{0,240}diplo-truce-end-/.test(main),
  inboxReaderFiltersActiveRecipient: /isPendingDiplomacyForActiveSeat\(p\)/.test(main) && /offer\.toOwnerId === ME\(\)/.test(main),
  modalCapturesPublicIdentity: /root\.dataset\.inboxId = identity\.inboxId/.test(hud) && /root\.dataset\.activeOwnerId = String\(identity\.activeOwnerId\)/.test(hud),
  adapterDoesNotCallPageMutations: !/\.click\s*\(|\.fill\s*\(|\.goto\s*\(|dispatchEvent\s*\(/.test(adapter),
  buildReceiptDoesNotQualifyRuntime: receipt.runtimeQualified === false && receipt.status === 'BUILD_PASS_ONLY',
};
const pinChecks = {
  candidateMain: fs.statSync(path.join(base, 'candidate-main.ts')).size === 3121715 && sha('candidate-main.ts') === '9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422',
  buildIndex: fs.statSync(path.join(base, 'built-index.html')).size === 21658620 && sha('built-index.html') === 'd3708357fc5dedfeab76eecb0edc215a2af129c3b27ea321eeaf10dde01329a8',
  patch9403: fs.statSync(path.join(base, 'patch-9403.patch')).size === 8660 && sha('patch-9403.patch') === '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c',
  patch9674: fs.statSync(path.join(base, 'patch-9674.patch')).size === 3427 && sha('patch-9674.patch') === '5809d1a2e6e3f8e4ab8285375399df7fed958ffa059a43c793a24b0df09c1a32',
  evalContext: sha('source-context-eval-result.md') === 'ecc5ee5267311fae54181bd3748343da202b90e691fae19b44993b55d87b0e77',
};
const result = {
  key: 'C22/MIG15/TASK01/G43/OP/TRUCE-END-HOST-SCENARIO/01',
  verdict: Object.values(checks).every(Boolean) && Object.values(pinChecks).every(Boolean) ? 'PASS_STATIC_SOURCE_TRACE' : 'BLOCK_SOURCE_CONTRACT_OR_PIN_MISMATCH',
  checks, pinChecks,
  buildReceipt: { status: receipt.status, runtimeQualified: receipt.runtimeQualified },
};
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
if (result.verdict !== 'PASS_STATIC_SOURCE_TRACE') process.exitCode = 2;
