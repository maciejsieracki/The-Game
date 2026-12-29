'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { observeSequentialStack, readSnapshotInPage } = require('./runner.cjs');

const elem = (props = {}) => ({ isConnected: true, innerText: '', textContent: '', getClientRects: () => [{}],
  getBoundingClientRect: () => ({ width: 100, height: 20 }), querySelectorAll: () => [], getAttribute: () => null, ...props });
function realShapedDom({ turn = 'Tura 12 · Rok 400 p.n.e.', hex = 'B4', swap = false, missingCommander = false, duplicateRoot = false, count = 2 } = {}) {
  const general = elem({ innerText: 'Generał', textContent: 'Generał' });
  const generalType = elem({ innerText: 'Aleksander', textContent: 'Aleksander' });
  const infantry = elem({ innerText: 'Wojownik', textContent: 'Wojownik' });
  const commander = elem({
    getAttribute: name => ({ 'data-unit': 'general-1', 'data-commander': 'true', 'aria-label': 'Generał — Aleksander', title: 'Generał — Aleksander' })[name] ?? null,
    querySelectorAll: selector => selector === '.ash-card-role' ? [general] : selector === '.ash-card-commander-type' ? [generalType] : [],
  });
  const foot = elem({
    getAttribute: name => ({ 'data-unit': 'unit-2', 'data-commander': null })[name] ?? null,
    querySelectorAll: selector => selector === '.ash-card-name' ? [infantry] : [],
  });
  const cards = swap ? [foot, commander] : [commander, foot];
  if (missingCommander) commander.getAttribute = name => ({ 'data-unit': 'general-1', 'data-commander': 'true' })[name] ?? null;
  const title = elem({ innerText: `Armia · ${hex}` });
  const meta = elem({ innerText: `${count} jednostki na heksie` });
  const root = elem({ querySelectorAll: selector => ({
    '.ash-title': [title], '.ash-cards > .ash-card[data-unit]': cards, '.ash-meta': [meta],
  })[selector] || [] });
  const roots = duplicateRoot ? [root, elem()] : [root];
  const turnLabel = elem({ innerText: turn });
  return { querySelectorAll: selector => selector === '.civ-army-stack' ? roots : selector === '.et-turn-lbl' ? [turnLabel] : [] };
}
function pageWith(sequence) {
  let index = 0;
  return { evaluate: async fn => {
    const item = sequence[Math.min(index, sequence.length - 1)];
    index++;
    if (item instanceof Error) throw item;
    return vm.runInNewContext(`(${fn.toString()})()`, { document: item, window: { getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }) }, Error });
  } };
}
const dom = opts => realShapedDom(opts);

test('accepts a source-shaped singleton stack with ordered visible membership and commander', async () => {
  const result = await observeSequentialStack(pageWith([dom(), dom(), dom(), dom()]));
  assert.equal(result.status, 'OBSERVED_STABLE');
  assert.equal(result.reads.length, 4);
  assert.equal(result.reads[0].snapshot.cards[0].commanderTitle, 'Generał');
  assert.deepEqual(Array.from(result.reads[2].snapshot.cards, c => c.id), ['general-1', 'unit-2']);
  assert.equal(result.verified.membershipCountMatchesCards, true);
});

test('blocks a duplicate stack HUD root', async () => {
  await assert.rejects(pageWith([dom({ duplicateRoot: true })]).evaluate(readSnapshotInPage), /BLOCK: expected exactly one stack HUD root/);
});

test('blocks count mismatch and therefore incomplete membership proof', async () => {
  await assert.rejects(pageWith([dom({ count: 3 })]).evaluate(readSnapshotInPage), /BLOCK: visible stack count does not prove complete card membership/);
});

test('blocks missing commander identity evidence', async () => {
  await assert.rejects(pageWith([dom({ missingCommander: true })]).evaluate(readSnapshotInPage), /BLOCK: commander identity\/role evidence is incomplete/);
});

test('blocks a substitution or reorder between sequential reads', async () => {
  await assert.rejects(observeSequentialStack(pageWith([dom(), dom(), dom({ swap: true }), dom()])), /BLOCK: stack or turn changed/);
});

test('blocks turn substitution between reads', async () => {
  await assert.rejects(observeSequentialStack(pageWith([dom(), dom(), dom({ turn: 'Tura 13 · Rok 400 p.n.e.' }), dom()])), /BLOCK: stack or turn changed/);
});

test('blocks missing passed Page input', async () => {
  await assert.rejects(observeSequentialStack(null), /BLOCK: a caller-supplied live Page is required/);
});
