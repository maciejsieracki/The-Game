'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { READ_VISIBLE_PAIR_STATE } = require('./probe.cjs');

function node(text, visible = true, parentElement = null) {
  return {
    textContent: text,
    parentElement,
    hidden: !visible,
    getAttribute(name) { return name === 'aria-hidden' && !visible ? 'true' : null; },
    getClientRects() { return visible ? [{}] : []; },
    querySelectorAll(selector) { return (this.children ?? []).filter((child) => child.selector === selector); },
  };
}

function fixture({ player = 'Rzymianie', other = 'Grecy', status = 'Stan: POKÓJ', statusVisible = true, boxes = 1 } = {}) {
  const audiences = [];
  for (let i = 0; i < boxes; i += 1) {
    const audience = node('');
    audience.selector = '.civ-diplo-aud-box';
    audience.children = [
      Object.assign(node(player), { selector: '.da-card.you .da-civname' }),
      Object.assign(node(other), { selector: '.da-card.them .da-civname' }),
      Object.assign(node(status, statusVisible), { selector: '.da-banner .da-b-lbl' }),
    ];
    audiences.push(audience);
  }
  const document = { querySelectorAll(selector) { return selector === '.civ-diplo-aud-box' ? audiences : []; } };
  const getComputedStyle = (element) => ({
    display: element.hidden ? 'none' : 'block',
    visibility: element.hidden ? 'hidden' : 'visible',
    opacity: element.hidden ? '0' : '1',
  });
  const read = vm.runInNewContext(`(${READ_VISIBLE_PAIR_STATE.toString()})`, { document, getComputedStyle });
  return read;
}

test('reads WOJNA for exactly the requested visibly rendered pair', () => {
  const read = fixture({ status: 'Stan: WOJNA' });
  assert.deepEqual(JSON.parse(JSON.stringify(read({ expectedPlayerName: 'Rzymianie', expectedOtherName: 'Grecy' }))).status, 'WOJNA');
});

test('reads POKÓJ for exactly the requested visibly rendered pair', () => {
  const read = fixture({ status: 'Stan: POKÓJ' });
  assert.deepEqual(JSON.parse(JSON.stringify(read({ expectedPlayerName: 'Rzymianie', expectedOtherName: 'Grecy' }))).status, 'POKÓJ');
});

test('blocks when the visible counterpart is a different pair', () => {
  const read = fixture({ other: 'Zulusi' });
  assert.throws(() => read({ expectedPlayerName: 'Rzymianie', expectedOtherName: 'Grecy' }), /visible pair mismatch/);
});

test('blocks hidden status text instead of treating it as visible evidence', () => {
  const read = fixture({ status: 'Stan: WOJNA', statusVisible: false });
  assert.throws(() => read({ expectedPlayerName: 'Rzymianie', expectedOtherName: 'Grecy' }), /one visible formal status, found 0/);
});

test('blocks multiple visible audiences because the pair is ambiguous', () => {
  const read = fixture({ boxes: 2 });
  assert.throws(() => read({ expectedPlayerName: 'Rzymianie', expectedOtherName: 'Grecy' }), /expected one visible diplomacy audience, found 2/);
});

test('callback remains self-contained for page.evaluate serialization', () => {
  const revived = vm.runInNewContext(`(${READ_VISIBLE_PAIR_STATE.toString()})`);
  assert.equal(revived.toString(), READ_VISIBLE_PAIR_STATE.toString());
});
