'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { captureDom, runRecruitRowReadonlyProbe } = require('./host-adapter.cjs');

function node({ attrs = {}, text = '', disabled = false, value = '', className = '', classes = [] } = {}) {
  return {
    innerText: text, textContent: text, disabled, value, className,
    getAttribute: name => attrs[name] ?? null,
    classList: { contains: name => classes.includes(name) },
    querySelector: () => null,
    querySelectorAll: selector => selector === '[data-erp="qty"]' ? [input]
      : selector === '[data-erp="go"]' ? [go] : [],
  };
}
let input;
let go;

test('captureDom requires exact Łucznik id and accessible labels and records blockers', async () => {
  input = node({ attrs: { 'aria-label': 'Liczba Łucznik', max: '999' }, disabled: true, value: '0' });
  go = node({ attrs: { 'aria-label': 'Rekrutuj Łucznik' }, disabled: true });
  const row = node({ attrs: { 'data-unit': 'Łucznik' }, text: 'Łucznik\n3 ¤ · miasta: 0/1\nw kolejkach: 0', className: 'erp-row is-blocked', classes: ['is-blocked'] });
  row.querySelector = selector => selector === '[data-erp-row-shortfall]' ? node({ text: 'brakuje 13 Drewno' }) : null;
  row.querySelectorAll = selector => selector === '[data-erp="qty"]' ? [input] : selector === '[data-erp="go"]' ? [go] : [];
  const summary = node({ text: 'Koszyk: 0 ¤ / 10 ¤ · 0 rekrutów / 100 dostępnych' });
  const root = { querySelectorAll: selector => selector === '[data-unit]' ? [row] : [],
    querySelector: selector => selector === '[data-erp-summary]' ? summary : null };
  global.location = { href: 'https://host.invalid/?playtest=mapa&civTest=1' };
  global.document = { querySelector: selector => selector === '[data-erp-root]' ? root : null };
  const page = { evaluate: async (fn, arg) => fn(arg) };
  const got = await captureDom(page);
  assert.equal(got.exactUnitRows, 1);
  assert.equal(got.inputLabelMatches, true);
  assert.equal(got.inputDisabled, true);
  assert.equal(got.rowBlocked, true);
  assert.match(got.rowShortfall, /13 Drewno/);
  assert.equal(got.goDisabled, true);
  assert.match(got.summaryText, /100 dostępnych/);
  delete global.location;
  delete global.document;
});

test('probe refuses missing attached host page', async () => {
  const got = await runRecruitRowReadonlyProbe({ existingPage: null });
  assert.equal(got.status, 'BLOCK_EXISTING_PAGE_REQUIRED');
  assert.equal(got.workflow, 'STOP');
  assert.equal(got.p8, 'HOLD');
  assert.equal(got.hostRuntimePass, false);
  assert.equal(got.purchaseDispatches, 0);
});
