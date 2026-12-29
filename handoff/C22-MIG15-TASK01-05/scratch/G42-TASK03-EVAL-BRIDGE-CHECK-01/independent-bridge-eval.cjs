'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const dir = path.resolve(__dirname, '../G42-TASK03-DEFENSE-RELATIVE-EXPIRY-BRIDGE-01');
const bridge = require(path.join(dir, 'relative-expiry-bridge.cjs'));
const adapted = require(path.join(dir, 'adapted-refusal-cause-fix.cjs'));
const frozen = require(path.join(dir, 'frozen-classifier-input.cjs'));
const input = require(path.join(dir, 'public-expiry-input.cjs'));

const checks = [];
function test(name, fn) {
  try { checks.push({ name, pass: true, evidence: fn() }); }
  catch (error) { checks.push({ name, pass: false, error: String(error && error.stack || error) }); }
}
function makeState(turn, label, expiry, opts = {}) {
  const offer = { id: 'offer-7', deadlineText: label, expiresAtTurn: expiry };
  const publicOffer = { ...offer };
  return {
    status: 'READY', counterparty: 'Civ A', turn,
    warText: opts.warText || 'Pokój',
    offers: opts.offers || (opts.present === false ? [] : [offer]),
    publicSnapshot: {
      turnText: opts.turnText || `Tura ${turn}`,
      offers: opts.snapshotOffers || (opts.present === false ? [] : [publicOffer]),
      visibleDeadlineText: opts.present === false ? '' : label,
      counterpartyText: opts.warText || 'Pokój'
    }
  };
}
const expected = { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 8 };

test('EVAL 8886 red is reproducible and bridge green resolves the same exact labels', () => {
  const labels = ['wygasa w tej turze', 'wygasa za 1 turę', 'runda 2/5 · wygasa za 3 tur'];
  const red = labels.map(label => frozen.parseDeadlineTurn(label));
  assert.deepEqual(red, [null, null, null]);
  const green = [
    adapted.parseDeadlineTurn(labels[0], 8),
    adapted.parseDeadlineTurn(labels[1], 7),
    adapted.parseDeadlineTurn(labels[2], 7)
  ];
  assert.deepEqual(green, [8, 8, 10]);
  return { labels, historicalRed: red, adaptedGreen: green };
});

test('all three emitted labels and round prefix survive bridge unchanged', () => {
  const labels = [
    ['wygasa w tej turze', 8, 8],
    ['wygasa za 1 turę', 7, 8],
    ['runda 2/5 · wygasa za 3 tur', 7, 10]
  ];
  const mapped = labels.map(([label, turn, expiry]) => {
    const result = bridge.bridgeState(makeState(turn, label, expiry));
    assert.equal(result.status, 'READY');
    assert.equal(result.value.offers[0].deadlineText, label);
    assert.equal(result.value.publicSnapshot.visibleDeadlineText, label);
    return { label: result.value.offers[0].deadlineText, expiresAtTurn: result.value.offers[0].expiresAtTurn };
  });
  return mapped;
});

test('same deadline is computed on T-1 countdown and T due-now label', () => {
  const prior = bridge.bridgeState(makeState(7, 'wygasa za 1 turę', 8));
  const due = bridge.bridgeState(makeState(8, 'wygasa w tej turze', 8));
  assert.equal(prior.value.offers[0].expiresAtTurn, due.value.offers[0].expiresAtTurn);
  return { tMinus1: prior.value.offers[0], t: due.value.offers[0] };
});

test('removal after deadline turn classifies expiration and preserves public text', () => {
  const before = makeState(8, 'wygasa w tej turze', 8);
  const after = makeState(9, 'wygasa w tej turze', 8, { present: false });
  const result = bridge.compareExpiry(before, after, expected);
  assert.equal(result.status, 'EXPIRATION');
  assert.equal(result.before.offers[0].deadlineText, 'wygasa w tej turze');
  return result;
});

test('removal at T, before expiry T+1 boundary, blocks', () => {
  const before = makeState(7, 'wygasa za 1 turę', 8, { turnText: 'Tura 7' });
  const after = makeState(8, 'wygasa za 1 turę', 8, { present: false });
  const result = bridge.compareExpiry(before, after, { ...expected, turn: 7 });
  assert.equal(result.status, 'BLOCK');
  return result;
});

test('skipped turn boundary blocks rather than guessing cause', () => {
  const result = bridge.compareExpiry(
    makeState(8, 'wygasa w tej turze', 8),
    makeState(10, 'wygasa w tej turze', 8, { present: false }), expected
  );
  assert.equal(result.status, 'BLOCK');
  return result;
});

test('existing numeric expiry disagreement blocks', () => {
  const result = bridge.bridgeState(makeState(7, 'wygasa za 1 turę', 9));
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /numeric expiry conflicts/);
  return result;
});

test('source turn field disagreement with public turn marker blocks', () => {
  const result = bridge.bridgeState(makeState(8, 'wygasa w tej turze', 8, { turnText: 'Tura 7' }));
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /public turn field conflicts/);
  return result;
});

test('contradictory turn markers in public snapshot text block', () => {
  const result = input.readSnapshot({ turnText: 'Tura 7 · Tura 8', offers: [] });
  assert.equal(result.status, 'BLOCK');
  return result;
});

test('host page reader drops a conflicting second public turn marker before the bridge can check it', () => {
  const visible = text => ({
    isConnected: true,
    innerText: text,
    getClientRects: () => [{}],
    querySelector: () => null,
    getAttribute: () => null
  });
  const name = visible('Civ A');
  const card = visible('Civ A · Pokój');
  card.querySelector = selector => selector === '.da-civname' ? name : null;
  const label = visible('wygasa w tej turze');
  const row = visible('offer row');
  row.getAttribute = selector => selector === 'data-negot-id' ? 'offer-7' : null;
  row.querySelector = selector => selector === '.da-nm' ? visible('offer') : selector === '.da-deal-detail' ? visible('detail') : selector === '.da-meta' ? label : null;
  const audience = visible('audience');
  audience.querySelectorAll = selector => selector === '.da-card.them' ? [card] : selector === '.da-col-negot .da-negot.incoming[data-negot-id]' ? [row] : [];
  const savedDocument = global.document;
  global.document = { body: { innerText: 'Tura 7 · Tura 8' }, querySelector: selector => selector === '.civ-diplo-aud' ? audience : null };
  try {
    const raw = adapted.readPublicState();
    const bridged = bridge.bridgeState(raw);
    const after = makeState(8, 'wygasa w tej turze', 7, { present: false, warText: 'Civ A · Pokój' });
    const classified = adapted.compareExpiry(raw, after, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 });
    assert.equal(raw.status, 'READY');
    assert.equal(raw.turn, 7);
    assert.equal(raw.publicSnapshot.turnText, 'Tura 7');
    assert.equal(bridged.status, 'READY');
    assert.equal(classified.status, 'EXPIRATION', JSON.stringify(classified));
    return { fullBodyTurnText: 'Tura 7 · Tura 8', pageReaderTurn: raw.turn, emittedSnapshotTurnText: raw.publicSnapshot.turnText, bridgeStatus: bridged.status, hostClassifierStatus: classified.status, finding: 'second contradictory marker is discarded by parseTurnText; host classifier then accepts the transition as expiration' };
  } finally {
    if (savedDocument === undefined) delete global.document;
    else global.document = savedDocument;
  }
});

test('wrong singular/plural unit blocks', () => {
  const result = bridge.bridgeState(makeState(7, 'wygasa za 1 tur', 8));
  assert.equal(result.status, 'BLOCK');
  return result;
});

test('duplicate public IDs block', () => {
  const base = makeState(7, 'wygasa za 1 turę', 8);
  base.offers.push({ id: 'offer-7', deadlineText: 'wygasa za 2 tur', expiresAtTurn: 9 });
  const result = bridge.bridgeState(base);
  assert.equal(result.status, 'BLOCK');
  return result;
});

test('simultaneous confirmed rejection and war return stays BLOCK', () => {
  const before = makeState(7, 'wygasa za 2 tur', 9);
  const after = makeState(7, 'wygasa za 2 tur', 9, { present: false, warText: 'Wojna powróciła' });
  const result = bridge.compareRefusal(before, after, { ...expected, turn: 7 }, { action: 'reject-click-confirmed', event: 'war-return' });
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /signals conflict/);
  return result;
});

const result = {
  taskKey: 'C22/MIG15/TASK03/G42/EVAL/BRIDGE-CHECK/01',
  checks,
  verdict: checks.every(x => x.pass) ? 'OFFLINE_BRIDGE_BLOCK_CONTRADICTORY_TURN' : 'OFFLINE_BRIDGE_TEST_FAIL',
  blocker: 'The pinned host page reader captures only the first Tura marker. A second conflicting public marker is lost before bridgeState can run its uniqueness check; live observations with contradictory visible turn markers are not fail-closed.',
  hostOrProductQualified: false
};
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
if (checks.some(x => !x.pass)) process.exitCode = 1;
