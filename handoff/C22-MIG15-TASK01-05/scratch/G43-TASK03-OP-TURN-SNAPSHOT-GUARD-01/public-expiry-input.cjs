'use strict';
// C22/MIG15/TASK03/G42/OP/PUBLIC-EXPIRY-INPUT/01
// Read the actual public labels rendered for diplomacy negotiation rows.
// This module does not launch a browser, click, or mutate the game.
const KEY = 'C22/MIG15/TASK03/G42/OP/PUBLIC-EXPIRY-INPUT/01';
const BASELINE = 'cfbe3ae0 tree cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const AUDIENCE = '.civ-diplo-aud';
const INCOMING = '.da-col-negot .da-negot.incoming[data-negot-id]';

function block(reason, detail) {
  return { status: 'BLOCK', reason, detail: detail ?? null };
}

function clean(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function visible(element) {
  return !!element && element.isConnected && element.getClientRects().length > 0;
}

function readPublicTurn(text) {
  const matches = Array.from(clean(text).matchAll(/\bTura\s+(\d+)\b/gi), match => Number(match[1]));
  const distinct = [...new Set(matches)];
  if (distinct.length !== 1 || !Number.isSafeInteger(distinct[0])) {
    return block('public turn is missing or contradictory', { observedTurns: distinct });
  }
  return { status: 'READY', turn: distinct[0] };
}

function readDeadlineLabel(text, currentTurn) {
  if (!Number.isSafeInteger(currentTurn) || currentTurn < 0) return block('public turn is unavailable');
  const label = clean(text);
  // The round prefix is emitted by negotiationRoundCounterText only for round > 1.
  const match = label.match(/^(?:runda\s+\d+\/\d+\s+·\s+)?(.+)$/i);
  if (!match) return block('public deadline label is missing');
  const expiry = match[1];

  if (expiry === 'wygasa w tej turze') {
    // The source clamps expiredInTurns at zero and the visible-row builder filters
    // only when turn > expiresTurn; a visible row here is therefore exactly due now.
    return { status: 'READY', label, remainingTurns: 0, expiresAtTurn: currentTurn };
  }

  const countdown = expiry.match(/^wygasa za (\d+) (turę|tur)$/);
  if (!countdown) return block('unsupported or contradictory public deadline label', { label });
  const remainingTurns = Number(countdown[1]);
  if (!Number.isSafeInteger(remainingTurns) || remainingTurns < 1) {
    return block('public countdown is not a positive safe integer', { label });
  }
  const expectedUnit = remainingTurns === 1 ? 'turę' : 'tur';
  if (countdown[2] !== expectedUnit) return block('public countdown unit conflicts with its count', { label });
  const expiresAtTurn = currentTurn + remainingTurns;
  if (!Number.isSafeInteger(expiresAtTurn)) return block('derived public deadline is outside the safe turn range');
  return { status: 'READY', label, remainingTurns, expiresAtTurn };
}

function readSnapshot(input) {
  if (!input || typeof input.turnText !== 'string' || !Array.isArray(input.offers)) {
    return block('public diplomacy snapshot is incomplete');
  }
  const turnRead = readPublicTurn(input.turnText);
  if (turnRead.status !== 'READY') return turnRead;
  const seen = new Set();
  const offers = [];
  for (const offer of input.offers) {
    if (!offer || typeof offer.id !== 'string' || !offer.id.trim()) return block('incoming offer has no public id');
    if (seen.has(offer.id)) return block('duplicate public incoming offer id', { id: offer.id });
    seen.add(offer.id);
    if (typeof offer.deadlineText !== 'string') return block('incoming offer has no public deadline text', { id: offer.id });
    const deadline = readDeadlineLabel(offer.deadlineText, turnRead.turn);
    if (deadline.status !== 'READY') return block('incoming offer deadline is unreadable', { id: offer.id, cause: deadline });
    offers.push({ id: offer.id, deadlineText: deadline.label, remainingTurns: deadline.remainingTurns, expiresAtTurn: deadline.expiresAtTurn });
  }
  return {
    status: 'READY',
    turn: turnRead.turn,
    offers,
    publicSnapshot: { turnText: `Tura ${turnRead.turn}`, offers }
  };
}

// Self-contained function for `existingPage.evaluate(readPublicExpiryInput)`.
function readPublicExpiryInput() {
  const cleanText = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const isVisible = element => !!element && element.isConnected && element.getClientRects().length > 0;
  const fail = (reason, detail) => ({ status: 'BLOCK', reason, detail: detail ?? null });
  const audience = document.querySelector('.civ-diplo-aud');
  if (!isVisible(audience)) return fail('public diplomacy audience is not visibly open');
  const turnText = cleanText(document.body?.innerText);
  const turns = [...new Set(Array.from(turnText.matchAll(/\bTura\s+(\d+)\b/gi), match => Number(match[1])))];
  if (turns.length !== 1 || !Number.isSafeInteger(turns[0])) return fail('public turn is missing or contradictory', { observedTurns: turns });
  const rows = Array.from(audience.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]')).filter(isVisible).map(row => {
    const expiryLabels = Array.from(row.querySelectorAll('.da-meta')).filter(isVisible)
      .map(node => cleanText(node.innerText))
      .filter(value => /(?:^|·\s*)wygasa\b/i.test(value));
    return { id: row.getAttribute('data-negot-id') || '', deadlineText: expiryLabels.length === 1 ? expiryLabels[0] : null, expiryLabelCount: expiryLabels.length };
  });
  for (const row of rows) {
    if (row.expiryLabelCount !== 1) return fail('incoming row must expose exactly one public expiry label', { id: row.id, count: row.expiryLabelCount });
  }
  const ids = new Set();
  const offers = [];
  for (const row of rows) {
    if (!row.id) return fail('incoming offer has no public id');
    if (ids.has(row.id)) return fail('duplicate public incoming offer id', { id: row.id });
    ids.add(row.id);
    const labelMatch = row.deadlineText.match(/^(?:runda\s+\d+\/\d+\s+·\s+)?(.+)$/i);
    const expiry = labelMatch?.[1];
    let remainingTurns;
    if (expiry === 'wygasa w tej turze') remainingTurns = 0;
    else {
      const countdown = expiry?.match(/^wygasa za (\d+) (turę|tur)$/);
      if (!countdown) return fail('unsupported or contradictory public deadline label', { id: row.id, label: row.deadlineText });
      remainingTurns = Number(countdown[1]);
      const expectedUnit = remainingTurns === 1 ? 'turę' : 'tur';
      if (!Number.isSafeInteger(remainingTurns) || remainingTurns < 1 || countdown[2] !== expectedUnit) {
        return fail('public countdown count and unit conflict', { id: row.id, label: row.deadlineText });
      }
    }
    const expiresAtTurn = turns[0] + remainingTurns;
    if (!Number.isSafeInteger(expiresAtTurn)) return fail('derived public deadline is outside the safe turn range');
    offers.push({ id: row.id, deadlineText: row.deadlineText, remainingTurns, expiresAtTurn });
  }
  return { status: 'READY', turn: turns[0], offers, publicSnapshot: { turnText: `Tura ${turns[0]}`, offers } };
}

function offlineTest() {
  const checks = [];
  const record = (name, actual, expected) => {
    const pass = JSON.stringify(actual) === JSON.stringify(expected);
    checks.push({ name, pass, actual });
  };
  const before = readSnapshot({ turnText: 'Tura 7', offers: [{ id: 'offer-7', deadlineText: 'wygasa za 1 turę' }] });
  const due = readSnapshot({ turnText: 'Tura 8', offers: [{ id: 'offer-7', deadlineText: 'wygasa w tej turze' }] });
  const after = readSnapshot({ turnText: 'Tura 9', offers: [] });
  record('one turn before expiry resolves to the same turn-8 deadline', before.offers?.[0]?.expiresAtTurn, 8);
  record('on expiry turn public current-turn label resolves to turn 8', due.offers?.[0]?.expiresAtTurn, 8);
  record('after expiry the frozen source contract has no row', after.offers?.length, 0);
  record('plural countdown resolves without an invented absolute label', readDeadlineLabel('runda 2/5 · wygasa za 3 tur', 20).expiresAtTurn, 23);
  record('contradictory unit blocks', readDeadlineLabel('wygasa za 1 tur', 7).status, 'BLOCK');
  record('two expiry statements block', readDeadlineLabel('wygasa za 1 turę · wygasa za 2 tur', 7).status, 'BLOCK');
  record('unknown wording blocks', readDeadlineLabel('wygasa z końcem T8', 7).status, 'BLOCK');
  record('conflicting public turn markers block', readPublicTurn('Tura 7; Tura 8').status, 'BLOCK');
  record('duplicate public offer identity blocks', readSnapshot({ turnText: 'Tura 7', offers: [
    { id: 'offer-7', deadlineText: 'wygasa za 1 turę' }, { id: 'offer-7', deadlineText: 'wygasa za 2 tur' }
  ] }).status, 'BLOCK');
  if (checks.some(check => !check.pass)) throw new Error('public expiry input test failed: ' + JSON.stringify(checks));
  return { taskKey: KEY, baseline: BASELINE, verdict: 'OFFLINE_PASS', checks, browserUsed: false };
}

if (require.main === module) {
  if (process.argv[2] === '--offline-test') {
    process.stdout.write(JSON.stringify(offlineTest(), null, 2) + '\n');
  } else {
    process.stderr.write('Usage: node public-expiry-input.cjs --offline-test\nHost read: existingPage.evaluate(readPublicExpiryInput)\n');
    process.exitCode = 2;
  }
}

module.exports = { KEY, BASELINE, readPublicTurn, readDeadlineLabel, readSnapshot, readPublicExpiryInput, offlineTest };
