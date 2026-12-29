'use strict';
// C22/MIG15/TASK03/G43/OP/TURN-SNAPSHOT-GUARD/01
// Separate offline/public-reader copy. It never launches a browser or mutates game state.
const baseline = require('./baseline-adapted-reader.cjs');
const KEY = 'C22/MIG15/TASK03/G43/OP/TURN-SNAPSHOT-GUARD/01';

// Self-contained because Playwright serializes this function into the already-open page.
// Parse every visible marker before emitting the canonical one-marker snapshot field.
function readPublicState() {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const visible = element => !!element && element.isConnected && !!element.getClientRects().length;
  const block = (reason, detail) => ({ status: 'BLOCK', reason, detail: detail ?? null });
  const rawBodyText = String(document.body?.innerText || '');
  const turnMatches = Array.from(rawBodyText.matchAll(/\bTura\s+(\d+)\b/gi), match => Number(match[1]));
  const distinctTurns = [...new Set(turnMatches)];
  if (distinctTurns.length !== 1 || !Number.isSafeInteger(distinctTurns[0])) {
    return block('visible public turn is missing or ambiguous', { turnMarkers: turnMatches });
  }
  const turn = distinctTurns[0];

  // Keep the copied full-state reader closure-free for page.evaluate(). These exact forms
  // mirror the pinned source template and the separately pinned public expiry parser.
  const parseDeadlineTurn = value => {
    const text = clean(value);
    const due = text.match(/^(?:runda\s+\d+\/\d+\s*·\s*)?wygasa w tej turze$/i);
    if (due) return turn;
    const countdown = text.match(/^(?:runda\s+\d+\/\d+\s*·\s*)?wygasa za (\d+) (turę|tur)$/i);
    if (countdown) {
      const count = Number(countdown[1]);
      if (count === 1 && countdown[2] === 'turę') return turn + 1;
      if (count > 1 && countdown[2] === 'tur') return turn + count;
      return null;
    }
    const absolute = text.match(/\bwygasa\s+z\s+końcem\s+t(?:ury\s*)?(\d+)\b/i);
    return absolute ? Number(absolute[1]) : null;
  };

  const audience = document.querySelector('.civ-diplo-aud');
  if (!visible(audience)) return block('diplomacy audience is not visibly open');
  const cards = Array.from(audience.querySelectorAll('.da-card.them')).filter(visible);
  if (cards.length !== 1) return block('counterparty card count is not exactly one', { count: cards.length });
  const card = cards[0];
  const counterparty = clean(card.querySelector('.da-civname')?.innerText);
  if (!counterparty) return block('counterparty label missing');
  const warText = clean(card.innerText).match(/[^\n]*(?:wojna|pok[oó]j|rozejm)[^\n]*/i)?.[0] || '';
  const rows = Array.from(audience.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]')).filter(visible);
  const offers = rows.map(row => {
    const deadlineText = clean(row.querySelector('.da-meta')?.innerText);
    return {
      id: row.getAttribute('data-negot-id') || '',
      label: clean(row.querySelector('.da-nm')?.innerText),
      detail: clean(row.querySelector('.da-deal-detail')?.innerText),
      deadlineText,
      expiresAtTurn: parseDeadlineTurn(deadlineText)
    };
  });
  if (offers.some(offer => !offer.id || !offer.deadlineText || !Number.isSafeInteger(offer.expiresAtTurn))) {
    return block('visible incoming offer lacks a unique public id or supported expiry label', { offers });
  }
  if (new Set(offers.map(offer => offer.id)).size !== offers.length) return block('duplicate visible incoming offer ids');
  const rejectButtons = Array.from(audience.querySelectorAll('[data-negot-act="reject-package"]')).filter(visible);
  return {
    status: 'READY', counterparty, turn, warText, offers, rejectButtonCount: rejectButtons.length,
    publicSnapshot: {
      counterpartyText: clean(card.innerText), offers,
      turnText: `Tura ${turn}`,
      observedTurnMarkers: turnMatches
    }
  };
}

function compareExpiry(before, after, expected) { return baseline.compareExpiry(before, after, expected); }
function compareRefusal(before, after, expected, evidence = {}) { return baseline.compareRefusal(before, after, expected, evidence); }
function classifyOutcome(before, after, expected, evidence = {}) { return baseline.classifyOutcome(before, after, expected, evidence); }

module.exports = { KEY, readPublicState, compareExpiry, compareRefusal, classifyOutcome };
