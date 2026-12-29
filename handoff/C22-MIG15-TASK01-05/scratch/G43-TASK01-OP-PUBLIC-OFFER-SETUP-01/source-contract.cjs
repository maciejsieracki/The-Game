'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const base = path.join(__dirname, 'inputs');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const main = fs.readFileSync(path.join(base, 'candidate-main.ts'), 'utf8');
const audience = fs.readFileSync(path.join(base, 'candidate-diplomacyAudience.ts'), 'utf8');
const basket = fs.readFileSync(path.join(base, 'candidate-diplomacyTradeBasket.ts'), 'utf8');
const locks = fs.readFileSync(path.join(base, 'candidate-diplomacy-locks.ts'), 'utf8');
const peaceLock = fs.readFileSync(path.join(base, 'candidate-diplomacy-peace-lock.ts'), 'utf8');
const proposals = fs.readFileSync(path.join(base, 'candidate-diplomacy-proposals.ts'), 'utf8');
const frozenHud = fs.readFileSync(path.join(base, 'frozen-diplomacyPendingHud.ts'), 'utf8');
const candidateHud = fs.readFileSync(path.join(base, 'candidate-diplomacyPendingHud.ts'), 'utf8');
const receipt = JSON.parse(fs.readFileSync(path.join(base, 'build-receipt.json'), 'utf8'));
const checks = {
  audienceContactGate: /if \(!contacted\.has\(ownerId\)\) return null/.test(main),
  audienceAction8RoutesThroughBasket: /actionUsesTradeBasket\(aid\)[\s\S]{0,800}showTradeBasketModal/.test(audience),
  action8HasOfferMode: /option value="offer"/.test(basket) && /tributeMode === 'offer'/.test(basket),
  action8MapsToTrybutOferta: /if \(actionId === '8' && tributeMode === 'offer'\) return 'trybut_oferta'/.test(basket),
  action8PeaceRequiresFullWarWindow: /case '8'[\s\S]{0,1000}peaceProposalBlocked\('trybut_oferta', true, ctx\.turnsAtWar\)/.test(locks),
  action8PeacetimeUsesRespectGate: /case '8'[\s\S]{0,1200}respektGate\(ctx\.progTrybutZadanieMinRespekt, ctx\.respekt\)/.test(locks),
  truceEndIdCreatedByProducer: /function enqueueTruceEndOffer[\s\S]{0,600}diplo-truce-end-/.test(main),
  truceEndIdCreatedAfterDistinctProducerPath: /enqueueTruceEndOffer\(/.test(main),
  pendingInboxFiltersActiveSeat: /isPendingDiplomacyForActiveSeat\(p\)/.test(main),
  inboxProjectsRealIdAndRecipient: /offer\?\.inboxId === p\.id[\s\S]{0,260}offer\.toOwnerId === ME\(\)/.test(main),
  truceEndIdProducedByTruceEndPeaceLock: /const inboxId = ports\.enqueueOffer\(ai, reason, human\)/.test(peaceLock),
  publicSendCreatesNegotiationTableEntry: /negotiationSeq \+= 1;[\s\S]{0,180}createNegotiation\(proposal, turn, 'player', negotiationSeq\)[\s\S]{0,100}negotiationTable\.push\(entry\)/.test(main),
  publicSendUsesSeparateNegotiationId: /id: makeNegotiationId\(proposal\.actionId, turn, proposal\.proposerOwnerId, proposal\.responderOwnerId, seq\)/.test(proposals),
  candidateHas9403IdentityGuard: /expectedOfferIdentity\.inboxId !== p\.id/.test(main),
  candidateHas9674ActiveOwnerGuard: /expectedOfferIdentity\.activeOwnerId !== ME\(\)/.test(main),
  frozenModalDoesNotExposeIdentity: !/dataset\.inboxId/.test(frozenHud),
  candidateModalExposesIdentity: /dataset\.inboxId = identity\.inboxId/.test(candidateHud),
  receiptDoesNotQualifyRuntime: receipt.runtimeQualified === false,
};
const mainPath = path.join(base, 'candidate-main.ts');
const indexPath = path.join(base, 'built-index.html');
const patch9403 = path.join(base, 'patch-9403.patch');
const patch9674 = path.join(base, 'patch-9674.patch');
const pinChecks = {
  candidateMainExact: sha(mainPath) === '9c9a4a0e97ee150cee0d35af3444fe4241477551a82c18034e6ab173a6bea422',
  builtIndexExact: sha(indexPath) === 'd3708357fc5dedfeab76eecb0edc215a2af129c3b27ea321eeaf10dde01329a8',
  patch9403Exact: fs.statSync(patch9403).size === 8660 && sha(patch9403) === '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c',
  patch9674Exact: fs.statSync(patch9674).size === 3427 && sha(patch9674) === '5809d1a2e6e3f8e4ab8285375399df7fed958ffa059a43c793a24b0df09c1a32',
};
const builtIndex = fs.readFileSync(indexPath, 'utf8');
process.stdout.write(JSON.stringify({
  verdict: Object.values(checks).every(Boolean) && Object.values(pinChecks).every(Boolean) ? 'PASS_STATIC_SOURCE_TRACE' : 'BLOCK_SOURCE_CONTRACT_MISMATCH',
  checks,
  pinChecks,
  builtIndexContainsIdentityMarkers: {
    inboxId: builtIndex.includes('data-inbox-id') || builtIndex.includes('dataset.inboxId'),
    activeOwnerId: builtIndex.includes('activeOwnerId'),
    offerTurn: builtIndex.includes('offerTurn'),
  },
  pins: {
    candidateMain: { bytes: fs.statSync(mainPath).size, sha256: sha(mainPath) },
    builtIndex: { bytes: fs.statSync(indexPath).size, sha256: sha(indexPath) },
    buildReceipt: { bytes: fs.statSync(path.join(base, 'build-receipt.json')).size, sha256: sha(path.join(base, 'build-receipt.json')) },
  },
  limitation: 'The index is the provided build artifact, but its receipt says BUILD_PASS_ONLY/runtimeQualified=false. No current public page or runtime behavior was observed.'
}, null, 2) + '\n');
if (!Object.values(checks).every(Boolean) || !Object.values(pinChecks).every(Boolean)) process.exitCode = 2;
