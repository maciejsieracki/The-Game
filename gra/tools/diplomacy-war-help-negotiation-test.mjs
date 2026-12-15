import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: [new URL('../src/game/diplomacy-proposals.ts', import.meta.url).pathname],
  bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const { applyCounterOffer, createNegotiation, evaluateProposal, resolveNegotiationAsResponder, resolvePlayerAcceptsAiPending } = api;

const help = {
  targetOwnerId: 7, helperOwnerId: 1, beneficiaryOwnerId: 2, payerOwnerId: 2,
  warActive: true, allied: true, helperAlreadyAtWarWithTarget: false,
  warDeclarationAllowed: true, peaceLocked: false, minimumBenefitPn: 1,
};
const opts = { carrierCtx: { warHelp: help } };
const payload = (extra = {}) => ({
  warHelpTargetOwnerId: 7, warHelpPayerOwnerId: 2,
  giveItems: [{ typ: 'zloto', ilosc: 1 }], receiveItems: [], ...extra,
});
const pending = (p) => ({ actionId: 'pomoc_wojnie', fromOwnerId: 2, toOwnerId: 1, payload: p });

const accepted = resolvePlayerAcceptsAiPending(pending(payload()), 1, 'normal', opts);
assert.equal(accepted.accepted, true);
assert.equal(accepted.oneShotTrade, true);
assert.equal(accepted.pwBalance, 0);
const noBasket = resolvePlayerAcceptsAiPending(pending(payload({ giveItems: [] })), 1, 'normal', opts);
assert.equal(noBasket.accepted, false);
const wrongWar = resolvePlayerAcceptsAiPending(pending(payload({ warHelpTargetOwnerId: 8 })), 1, 'normal', opts);
assert.equal(wrongWar.accepted, false);
const gated = resolvePlayerAcceptsAiPending(pending(payload()), 1, 'normal', { carrierCtx: { warHelp: { ...help, warDeclarationAllowed: false } } });
assert.equal(gated.accepted, false);

// Actual player-authored proposal: AI evaluator uses live aid eligibility and the received basket.
const proposal = { actionId: 'pomoc_wojnie', proposerOwnerId: 2, responderOwnerId: 1, payload: payload() };
const ctx = {
  relation: { status: 'pokoj', zaufanie: 50, respekt: 50, relacja: 50 }, stanWojny: false,
  turn: 1, difficulty: 'normal', warHelp: help, proposerRespekt: 50, responderRespekt: 50,
  activeDeals: [], fairTradeValue: 20,
};
const aiEvaluation = evaluateProposal(proposal, ctx);
assert.equal(aiEvaluation.accepted, true);
const playerOffer = createNegotiation(proposal, 1, 'player', 2);
assert.equal(resolveNegotiationAsResponder(playerOffer, ctx, 1).kind, 'accepted');
const rejectedEvaluation = evaluateProposal({ ...proposal, payload: payload({ giveItems: [] }) }, ctx);
assert.equal(rejectedEvaluation.accepted, false);
assert.equal(resolveNegotiationAsResponder(createNegotiation({ ...proposal, payload: payload({ giveItems: [] }) }, 1, 'player', 3), ctx, 1).kind, 'rejected');

const entry = createNegotiation({ actionId: 'pomoc_wojnie', proposerOwnerId: 2, responderOwnerId: 1, payload: payload() }, 1, 'player', 1);
const counterPayload = payload({ warHelpTargetOwnerId: entry.payload.warHelpTargetOwnerId, warHelpPayerOwnerId: entry.payload.warHelpPayerOwnerId });
const counter = applyCounterOffer(entry, counterPayload, 1, 1);
assert.equal(counter.round, 2);
assert.equal(counter.awaitingOwnerId, 2);
assert.equal(counter.payload.warHelpTargetOwnerId, 7);
assert.equal(counter.payload.warHelpPayerOwnerId, 2);
const reaccepted = resolvePlayerAcceptsAiPending(pending(counter.payload), 1, 'normal', opts);
assert.equal(reaccepted.accepted, true);
console.log('PASS production diplomacy negotiation (18 assertions: live evaluator, player-authored AI accept/reject, basket, and counter re-evaluation)');
