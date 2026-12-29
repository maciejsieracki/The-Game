'use strict';

/* Host-run public DOM probe. Never reads app globals, storage, network responses, or saves. */
const OBSERVE = async function observeOffers() {
  const turnLabel = document.querySelector('.et-turn-lbl')?.textContent?.trim() ?? null;
  const turnMatch = turnLabel?.match(/\bTura\s+(\d+)/i);
  const byId = new Map();
  for (const card of document.querySelectorAll('.da-negot[data-negot-id]')) {
    if (!card.getClientRects().length) continue;
    const id = card.getAttribute('data-negot-id');
    if (!id) continue;
    const metas = [...card.querySelectorAll('.da-meta')].map((node) => node.textContent?.trim() ?? '').filter(Boolean);
    const name = card.querySelector('.da-nm')?.textContent?.trim() ?? null;
    const previous = byId.get(id);
    byId.set(id, {
      id,
      name: previous?.name ?? name,
      expiryLabels: [...new Set([...(previous?.expiryLabels ?? []), ...metas.filter((text) => /wygasa/i.test(text))])],
    });
  }
  return { turnLabel, turn: turnMatch ? Number(turnMatch[1]) : null, offers: [...byId.values()] };
};

const WAIT_FOR_TURN = async function waitForTurn({ expectedTurn, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const label = document.querySelector('.et-turn-lbl')?.textContent?.trim() ?? '';
    const turn = Number(label.match(/\bTura\s+(\d+)/i)?.[1] ?? NaN);
    if (turn === expectedTurn) return { turnLabel: label, turn };
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Turn label did not reach ${expectedTurn} within ${timeoutMs}ms`);
};

function reviveCallback(callback, name) {
  const source = callback.toString();
  const revived = Function(`return (${source})`)();
  if (revived.toString() !== source) throw new Error(`${name}: callback serialization round-trip changed source`);
  return { name, bytes: Buffer.byteLength(source), roundTrip: true };
}

function expiryTurnFromLabel(label, currentTurn) {
  if (/wygasa w tej turze/i.test(label)) return currentTurn;
  const match = label.match(/wygasa za\s+(\d+)\s+tur/i);
  if (!match) return null;
  return currentTurn + Number(match[1]);
}

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  const targetId = process.env.C22_OFFER_ID;
  const replacementId = process.env.C22_REPLACEMENT_OFFER_ID;
  if (!endpoint) throw new Error('BLOCK: set C22_CDP_ENDPOINT to the host-owned Chrome CDP endpoint');
  if (!targetId || !replacementId || targetId === replacementId) {
    throw new Error('BLOCK: set distinct C22_OFFER_ID and C22_REPLACEMENT_OFFER_ID from visible real offer cards');
  }
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const urlPrefix = process.env.C22_GAME_URL;
    const page = urlPrefix ? pages.find((candidate) => candidate.url().startsWith(urlPrefix)) : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open product tab matched C22_GAME_URL or /gra/');
    const callbackTests = [reviveCallback(OBSERVE, 'observeOffers'), reviveCallback(WAIT_FOR_TURN, 'waitForTurn')];
    const initial = await page.evaluate(OBSERVE);
    if (!Number.isInteger(initial.turn)) throw new Error('BLOCK: visible public turn label is missing/unparseable');
    const target = initial.offers.find((offer) => offer.id === targetId);
    const replacement = initial.offers.find((offer) => offer.id === replacementId);
    if (!target) throw new Error(`BLOCK: exact target ID ${targetId} is not visible in an offer card`);
    if (!replacement) throw new Error(`BLOCK: exact replacement/control ID ${replacementId} is not visible in an offer card`);
    if (target.expiryLabels.length !== 1) throw new Error('BLOCK: target has no single unambiguous visible expiry label');
    const expiresTurn = expiryTurnFromLabel(target.expiryLabels[0], initial.turn);
    if (!Number.isInteger(expiresTurn)) throw new Error('BLOCK: visible expiry label cannot be mapped to an exact turn');
    if (initial.turn > expiresTurn - 1) throw new Error('BLOCK: exact T-1 boundary has already passed; use a fresh host fixture');

    let beforeBoundary = initial;
    while (beforeBoundary.turn < expiresTurn - 1) {
      await page.locator('[data-end]').click();
      await page.evaluate(WAIT_FOR_TURN, { expectedTurn: beforeBoundary.turn + 1, timeoutMs: 120000 });
      beforeBoundary = await page.evaluate(OBSERVE);
    }
    const atTminus1 = beforeBoundary;
    if (!atTminus1.offers.some((offer) => offer.id === targetId)) throw new Error('FAIL: target ID disappeared before its stated expiry boundary');
    if (!atTminus1.offers.some((offer) => offer.id === replacementId)) throw new Error('FAIL: replacement/control ID was lost before the boundary');

    await page.locator('[data-end]').click();
    const atT = await page.evaluate(WAIT_FOR_TURN, { expectedTurn: expiresTurn, timeoutMs: 120000 });
    const snapshotT = await page.evaluate(OBSERVE);
    if (!snapshotT.offers.some((offer) => offer.id === targetId)) throw new Error('FAIL: target disappeared at T although visible countdown identifies T as expiry turn');
    if (!snapshotT.offers.some((offer) => offer.id === replacementId)) throw new Error('FAIL: replacement/control ID was conflated with target at T');

    await page.locator('[data-end]').click();
    const atTplus1 = await page.evaluate(WAIT_FOR_TURN, { expectedTurn: expiresTurn + 1, timeoutMs: 120000 });
    await page.waitForFunction((id) => ![...document.querySelectorAll('.da-negot[data-negot-id]')]
      .some((card) => card.getClientRects().length && card.getAttribute('data-negot-id') === id), targetId, { timeout: 10000 });
    const snapshotTplus1 = await page.evaluate(OBSERVE);
    if (snapshotTplus1.offers.some((offer) => offer.id === targetId)) throw new Error('FAIL: exact target ID remains visible after T+1');
    if (!snapshotTplus1.offers.some((offer) => offer.id === replacementId)) throw new Error('FAIL: replacement/control ID was lost or mistaken for expired target at T+1');

    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-OFFER-EXPIRY-PROBE/01', verdict: 'PASS',
      source: 'visible public DOM only', targetId, replacementId, expiresTurn,
      snapshots: { initial, atTminus1, atT: { label: atT.turnLabel, state: snapshotT }, atTplus1: { label: atTplus1.turnLabel, state: snapshotTplus1 } },
      callbackSerialization: callbackTests,
      limitations: ['requires two real visible offer IDs, with target positioned at or before T-1', 'uses ordinary end-turn control', 'does not test accept/reject, save/load, or hidden model fields'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-OFFER-EXPIRY-PROBE/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { OBSERVE, WAIT_FOR_TURN, expiryTurnFromLabel, reviveCallback };
