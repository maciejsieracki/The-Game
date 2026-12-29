'use strict';
// C22/MIG15/TASK03/G41/OP/REFUSAL-CAUSE-FIX/01
// Public-UI-only adapter for an already-open host Playwright Page. No browser launch.
const KEY = 'C22/MIG15/TASK03/G41/OP/REFUSAL-CAUSE-FIX/01';
const BASELINE = 'cfbe3ae0 / scratch/host-task14-cfbe3ae0-02';
const AUD = '.civ-diplo-aud';
const OFFER = '.da-col-negot .da-negot.incoming[data-negot-id]';
const REJECT = '[data-negot-act="reject-package"]';
function block(reason, detail) { return { status: 'BLOCK', reason, detail: detail ?? null }; }
function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function visible(el) { return !!el && el.isConnected && !!el.getClientRects().length; }
function parseTurnText(text) {
  const m = clean(text).match(/\bTura\s+(\d+)\b/i);
  return m ? Number(m[1]) : null;
}
function parseDeadlineTurn(text) {
  // Accept only an explicit public turn boundary. Relative countdown phrases are ambiguous.
  const m = clean(text).match(/\bwygasa\s+z\s+końcem\s+t(?:ury\s*)?(\d+)\b/i);
  return m ? Number(m[1]) : null;
}
function validateBinding(state, expected) {
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim()) return block('missing expected offerId');
  if (typeof expected.counterpartyLabel !== 'string' || !expected.counterpartyLabel.trim()) return block('missing exact expected counterparty label');
  if (!state || state.status !== 'READY') return block('missing public UI state');
  if (state.counterparty !== expected.counterpartyLabel) return block('wrong recipient', { expected: expected.counterpartyLabel, actual: state.counterparty });
  if (state.turn == null) return block('public turn number not visible; stale-turn guard unavailable');
  if (expected.turn != null && state.turn !== expected.turn) return block('wrong turn', { expected: expected.turn, actual: state.turn });
  if (state.offers.length !== 1) return block('requires exactly one visible incoming offer; package rejection is collective', { ids: state.offers.map(x => x.id) });
  if (state.offers[0].id !== expected.offerId) return block('wrong or stale offer id', { expected: expected.offerId, actual: state.offers[0].id });
  if (!state.offers[0].deadlineText) return block('offer deadline text missing');
  if (!state.warText) return block('public war status missing');
  return { status: 'READY', state };
}
// Self-contained function: passed to Playwright page.evaluate.
function readPublicState() {
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  const cards = Array.from(aud.querySelectorAll('.da-card.them')).filter(visible);
  if (cards.length !== 1) return { status: 'BLOCK', reason: 'counterparty card count is not exactly one', count: cards.length };
  const card = cards[0];
  const counterparty = clean(card.querySelector('.da-civname')?.innerText);
  if (!counterparty) return { status: 'BLOCK', reason: 'counterparty label missing' };
  const bodyText = clean(document.body?.innerText);
  const turn = parseTurnText(bodyText);
  // Public card text is captured verbatim; war classification is deliberately not inferred from hidden state.
  const warText = clean(card.innerText).match(/[^\n]*(?:wojna|pok[oó]j|rozejm)[^\n]*/i)?.[0] || '';
  const offers = Array.from(aud.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]')).filter(visible).map(row => ({
    id: row.getAttribute('data-negot-id') || '',
    label: clean(row.querySelector('.da-nm')?.innerText),
    detail: clean(row.querySelector('.da-deal-detail')?.innerText),
    deadlineText: clean(row.querySelector('.da-meta')?.innerText),
    expiresAtTurn: parseDeadlineTurn(row.querySelector('.da-meta')?.innerText)
  }));
  const rejectButtons = Array.from(aud.querySelectorAll(REJECT)).filter(visible);
  return { status: 'READY', counterparty, turn, warText, offers, rejectButtonCount: rejectButtons.length,
    publicSnapshot: { counterpartyText: clean(card.innerText), offers, turnText: (bodyText.match(/\bTura\s+\d+\b/i) || [])[0] || '' } };
}
function classifyOutcome(before, after, expected, evidence = {}) {
  const b = validateBinding(before, expected); if (b.status !== 'READY') return b;
  if (!after || after.status !== 'READY') return block('post-transition public state unavailable', after);
  if (after.counterparty !== before.counterparty) return block('recipient changed during observation');
  if (after.offers.some(x => x.id === expected.offerId)) return block('target offer remains visibly pending');
  const wasWar = /\bwojna\b/i.test(before.warText);
  const isWar = /\bwojna\b/i.test(after.warText);
  const explicitWarReturn = evidence.event === 'war-return' || /powr[oó]t\s+wojny|wojna\s+powr[oó]ciła/i.test(after.warText);
  if (explicitWarReturn && evidence.action === 'reject-click-confirmed') return block('ambiguous cause: confirmed rejection and war-return signals conflict');
  if (explicitWarReturn && !wasWar && isWar) return { status:'WAR_RETURN', cause:'public war-return marker', targetOfferId:expected.offerId, before:before.publicSnapshot || before, after:after.publicSnapshot || after, note:'Public observation only; no backend or product claim.' };
  if (after.warText !== before.warText) return block('ambiguous cause: war display changed without a distinct public war-return marker', { before:before.warText, after:after.warText });
  const deadline = before.offers[0].expiresAtTurn ?? null;
  if (!Number.isInteger(deadline)) return block('ambiguous cause: exact public expiry turn unavailable');
  const deadlineFromText = parseDeadlineTurn(before.offers[0].deadlineText);
  if (!Number.isInteger(deadlineFromText)) return block('ambiguous cause: exact expiry turn cannot be parsed from visible deadline text');
  if (deadlineFromText !== deadline) return block('ambiguous cause: visible deadline text conflicts with parsed expiry turn', { textTurn:deadlineFromText, expiresAtTurn:deadline });
  if (after.turn === before.turn) {
    if (evidence.action !== 'reject-click-confirmed') return block('ambiguous cause: same-turn disappearance lacks confirmed public rejection action');
    if (deadline <= before.turn) return block('ambiguous cause: rejection overlaps an already-due or overdue deadline', { turn:before.turn, expiresAtTurn:deadline });
    return { status:'REFUSAL', cause:'confirmed public reject click with unchanged turn and war display', targetOfferId:expected.offerId, before:before.publicSnapshot || before, after:after.publicSnapshot || after, note:'Public observation only; no backend or product claim.' };
  }
  if (after.turn !== before.turn + 1) return block('ambiguous cause: expected exactly one turn boundary', { before:before.turn, after:after.turn });
  if (deadline !== after.turn) return block('ambiguous cause: disappearance is not on the exact public expiry turn', { expiresAtTurn:deadline, afterTurn:after.turn });
  return { status:'EXPIRATION', cause:'offer disappeared on its exact public expiry turn', targetOfferId:expected.offerId, before:before.publicSnapshot || before, after:after.publicSnapshot || after, note:'Public observation only; no backend or product claim.' };
}
function compareRefusal(before, after, expected, evidence = {}) {
  return classifyOutcome(before, after, expected, evidence);
}
function compareExpiry(before, after, expected) {
  return classifyOutcome(before, after, expected);
}
async function observeRefusal(page, expected, options = {}) {
  if (!page || typeof page.evaluate !== 'function' || typeof page.locator !== 'function') return block('expected an already-open Playwright Page');
  const before = await page.evaluate(readPublicState);
  const binding = validateBinding(before, expected); if (binding.status !== 'READY') return binding;
  const selector = `${REJECT}`;
  const button = page.locator(`${AUD} ${selector}`);
  if (await button.count() !== 1) return block('public reject button count is not exactly one');
  await button.click();
  try { await page.waitForFunction((id) => { const a=document.querySelector('.civ-diplo-aud'); return !!a && !!a.getClientRects().length && !Array.from(a.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]')).some(x => x.getAttribute('data-negot-id')===id && x.getClientRects().length); }, expected.offerId, { timeout: options.timeoutMs ?? 10000 }); }
  catch (e) { return block('offer did not leave visible pending list after rejection', String(e && e.message || e)); }
  const after = await page.evaluate(readPublicState);
  return compareRefusal(before, after, expected, { action:'reject-click-confirmed' });
}
function offlineTest() {
  const base = { status:'READY', counterparty:'Civ A', turn:7, warText:'Pokój', offers:[{id:'o-1',deadlineText:'wygasa z końcem T9',expiresAtTurn:9}] };
  const expected = { offerId:'o-1',counterpartyLabel:'Civ A',turn:7 };
  const after = { ...base, offers:[] };
  const good = compareRefusal(base, after, expected, {action:'reject-click-confirmed'});
  const wrongTurn = validateBinding(base,{...expected,turn:6});
  const wrongRecipient = validateBinding(base,{...expected,counterpartyLabel:'Civ B'});
  const multi = validateBinding({...base,offers:[...base.offers,{id:'o-2',deadlineText:'wygasa z końcem T8',expiresAtTurn:8}]},expected);
  const warChanged = classifyOutcome(base,{...after,warText:'Wojna'},expected,{action:'reject-click-confirmed'});
  const turnChanged = compareRefusal(base,{...after,turn:8},expected,{action:'reject-click-confirmed'});
  const stillPending = compareRefusal(base,base,expected);
  const expiryBefore = {...base, offers:[{id:'o-1',deadlineText:'wygasa z końcem T8',expiresAtTurn:8}]};
  const expiredAfter = {...expiryBefore, turn:8, offers:[]};
  const expiryGood = compareExpiry(expiryBefore,expiredAfter,expected);
  const expiryWrongTurn = compareExpiry(base,{...expiredAfter,turn:9},expected);
  const expiryWar = compareExpiry(expiryBefore,{...expiredAfter,warText:'Wojna'},expected);
  const checks = [good.status==='REFUSAL', wrongTurn.reason==='wrong turn', wrongRecipient.reason==='wrong recipient', multi.reason.includes('collective'), warChanged.reason.includes('ambiguous cause'), turnChanged.reason.includes('ambiguous cause'), stillPending.reason.includes('remains visibly pending'), expiryGood.status==='EXPIRATION', expiryWrongTurn.reason.includes('ambiguous cause'), expiryWar.reason.includes('distinct public war-return marker')];
  if (checks.some(x=>!x)) throw new Error('offline negative test failed: '+JSON.stringify({good,wrongTurn,wrongRecipient,multi,warChanged,turnChanged,stillPending}));
  return { taskKey:KEY, baseline:BASELINE, verdict:'OFFLINE_PASS', checks:['confirmed rejection classified REFUSAL','wrong turn blocked','wrong recipient blocked','multi-offer collective rejection blocked','unattributed war change blocked','unattributed turn boundary blocked','still-pending offer blocked','exact-boundary expiry classified EXPIRATION','non-boundary expiry blocked','ambiguous war transition blocked'], browserUsed:false };
}
if (require.main === module) {
  const mode=process.argv[2];
  if(mode==='--offline-test') { process.stdout.write(JSON.stringify(offlineTest(),null,2)+'\n'); process.exit(0); }
  process.stderr.write('Usage: node refusal-cause-fix.cjs --offline-test\nHost integration: require this module and call observeRefusal(existingPage, expected) after opening the diplomacy audience.\n'); process.exitCode=2;
}
module.exports={KEY,BASELINE,readPublicState,validateBinding,parseDeadlineTurn,classifyOutcome,compareRefusal,compareExpiry,observeRefusal,offlineTest};

