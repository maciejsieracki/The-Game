'use strict';

// Public-DOM adapter for a permitted host-side Playwright page.evaluate call.
// The callback is self-contained: all selectors are passed as data and there
// are no closed-over variables. It reads only rendered UI text/attributes.
function readPublicDOM(selectors) {
  const row = document.querySelector(selectors.row);
  const summary = document.querySelector(selectors.summary);
  if (!row) return { status: 'BLOCK', reason: 'visible unit row missing' };
  if (!summary) return { status: 'BLOCK', reason: 'visible quote summary missing' };
  const counter = row.querySelector(selectors.counter);
  const quantity = row.querySelector(selectors.quantity);
  return {
    status: 'OBSERVED',
    counterText: counter ? counter.textContent : null,
    quoteText: summary.innerText || summary.textContent || '',
    draftText: quantity ? quantity.value : null,
    rowVisible: row.getClientRects().length > 0,
    summaryVisible: summary.getClientRects().length > 0
  };
}

function block(message) { throw new Error(`BLOCK: ${message}`); }

function parseInteger(text, label) {
  if (text === null || text === undefined || !String(text).trim()) block(`${label} missing`);
  const raw = String(text).trim();
  if (!/^\d+$/.test(raw)) block(`${label} not an exact nonnegative integer: ${raw}`);
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) block(`${label} outside safe integer range`);
  return value;
}

function parseGoldQuote(text) {
  const line = String(text || '').split(/\r?\n/).find(x => x.includes('Koszyk:'));
  if (!line) block('visible gold quote line missing');
  const match = /^\s*Koszyk:\s*([\d\s.,-]+)\s*¤\s*\/\s*([\d\s.,-]+)\s*¤/.exec(line);
  if (!match) block(`visible gold quote is not parseable: ${line}`);
  const amount = value => {
    const digits = String(value).replace(/[^\d-]/g, '');
    return digits ? Number(digits) : NaN;
  };
  const needed = amount(match[1]);
  const available = amount(match[2]);
  if (!Number.isSafeInteger(needed) || needed < 0 || !Number.isSafeInteger(available) || available < 0) {
    block('visible gold quote contains invalid amounts');
  }
  return { needed, available, line };
}

function assessCase(expected, partial, final) {
  if (partial.status !== 'OBSERVED' || final.status !== 'OBSERVED') block('public DOM observation status missing');
  if (partial.rowVisible !== true || partial.summaryVisible !== true || final.rowVisible !== true || final.summaryVisible !== true) {
    block('required public UI is not visible');
  }
  const partialCounter = parseInteger(partial.counterText, 'partial visible counter');
  const finalCounter = parseInteger(final.counterText, 'final visible counter');
  const partialDraft = parseInteger(partial.draftText, 'partial visible draft quantity');
  const finalDraft = parseInteger(final.draftText, 'final visible draft quantity');
  const partialQuote = parseGoldQuote(partial.quoteText);
  const finalQuote = parseGoldQuote(final.quoteText);
  const liveUnitGold = partialQuote.needed;
  if (partialCounter !== expected.cityCount - 1 || finalCounter !== expected.cityCount) {
    block(`rendered counter mismatch for N=${expected.cityCount}: ${partialCounter}->${finalCounter}`);
  }
  if (partialDraft !== 1 || finalDraft !== 0) block(`rendered draft mismatch for N=${expected.cityCount}: ${partialDraft}->${finalDraft}`);
  if (liveUnitGold <= 0 || finalQuote.needed !== 0) {
    block(`visible quote mismatch for N=${expected.cityCount}: remaining=${partialQuote.needed}, final=${finalQuote.needed}`);
  }
  return {
    status: 'PASS_PUBLIC_READBACK', cityCount: expected.cityCount,
    counter: { partial: partialCounter, final: finalCounter },
    draft: { partial: partialDraft, final: finalDraft },
    liveUnitGold,
    retryQuote: partialQuote.needed,
    finalQuote: finalQuote.needed,
    visibleQuoteLines: [partialQuote.line, finalQuote.line]
  };
}

module.exports = { readPublicDOM, parseInteger, parseGoldQuote, assessCase };

if (require.main === module) {
  const assert = require('node:assert/strict');
  const vm = require('node:vm');
  const callbackSource = readPublicDOM.toString();
  assert.doesNotMatch(callbackSource, /\b(?:selectorsFromOuterScope|expectedOuterScope|outerPage)\b/);
  const fakeElements = {
    '#row': { querySelector: sel => sel === '[data-erp-queued]' ? { textContent: '11' } : { value: '1' }, getClientRects: () => [1] },
    '#summary': { innerText: 'Koszyk: 37 ¤ / 444 ¤', textContent: '', getClientRects: () => [1] }
  };
  const isolated = vm.runInNewContext(`(${callbackSource})`, {
    document: { querySelector: selector => fakeElements[selector] || null }
  });
  const sample = isolated({ row: '#row', summary: '#summary', counter: '[data-erp-queued]', quantity: '[data-erp="qty"]' });
  assert.equal(sample.counterText, '11');
  assert.equal(parseGoldQuote(sample.quoteText).needed, 37);
  assert.throws(() => assessCase({ cityCount: 12, unitGold: 37 }, { ...sample, counterText: null }, sample), /BLOCK: partial visible counter missing/);
  assert.throws(() => assessCase({ cityCount: 12, unitGold: 37 }, { ...sample, quoteText: '' }, sample), /BLOCK: visible gold quote line missing/);

  for (const cityCount of [12, 42]) {
    const partial = { status: 'OBSERVED', rowVisible: true, summaryVisible: true,
      counterText: String(cityCount - 1), draftText: '1', quoteText: 'Koszyk: 37 ¤ / 37 ¤' };
    const final = { status: 'OBSERVED', rowVisible: true, summaryVisible: true,
      counterText: String(cityCount), draftText: '0', quoteText: 'Koszyk: 0 ¤ / 0 ¤' };
    const result = assessCase({ cityCount }, partial, final);
    process.stdout.write(`OFFLINE_CONTRACT PASS N=${cityCount} rendered-counter=${result.counter.partial}->${result.counter.final} rendered-retry-quote=${result.retryQuote}\n`);
  }
  process.stdout.write('OFFLINE_NEGATIVE PASS missing-counter=BLOCK missing-price=BLOCK callback-serialization=closure-free\n');
  process.stdout.write('PRODUCT_RUNTIME BLOCK: no authorized host Chrome/CDP observation supplied; no navigation performed\n');
}
