'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ui = require('./city-list-step.cjs');

function fakePage({ turn = 1, visiblePanel = false, rows = 0, emptyCopy = null, failOpen = false } = {}) {
  const state = { turn, visiblePanel, rows, emptyCopy, openClicks: 0, closeClicks: 0, mapClicks: 0 };
  const bodyText = () => `TURA ${state.turn} · 4000 P.N.E.`;
  const loc = selector => ({
    count: async () => selector === 'body' ? 1 : selector === ui.OPEN_BUTTON ? 1 : selector === ui.PANEL ? (state.visiblePanel ? 1 : 0) : selector === ui.CLOSE_BUTTON ? (state.visiblePanel ? 1 : 0) : selector === `${ui.PANEL} .sl-empty-msg` ? (state.visiblePanel && state.emptyCopy ? 1 : 0) : selector === ui.ROWS ? state.rows : 0,
    isVisible: async () => selector === 'body' || selector === ui.OPEN_BUTTON || (selector === ui.PANEL && state.visiblePanel) || (selector === ui.CLOSE_BUTTON && state.visiblePanel) || (selector === `${ui.PANEL} .sl-empty-msg` && state.visiblePanel && Boolean(state.emptyCopy)),
    innerText: async () => selector === 'body' ? bodyText() : selector === `${ui.PANEL} .sl-empty-msg` ? state.emptyCopy : selector === ui.PANEL ? (state.rows ? `${state.rows} miasto` : state.emptyCopy || '') : '',
    click: async () => { if (selector === ui.OPEN_BUTTON) { state.openClicks++; if (failOpen) return; state.visiblePanel = true; } else if (selector === ui.CLOSE_BUTTON) { state.closeClicks++; state.visiblePanel = false; } else state.mapClicks++; },
  });
  return { state, locator: loc, keyboard: { press: async key => { if (key === 'Escape') state.visiblePanel = false; } } };
}

test('reads explicit empty state only from a visibly opened rendered panel and returns without advancing turn', async () => {
  const page = fakePage({ emptyCopy: ui.EMPTY_COPY });
  const result = await ui.runCityListStep(page);
  assert.equal(result.verdict, 'READ_RETURNED'); assert.deepEqual(result.reading, { ok: true, state: 'empty', count: 0, clue: ui.EMPTY_COPY });
  assert.equal(result.turnBefore, 1); assert.equal(result.turnAfter, 1); assert.equal(page.state.openClicks, 1); assert.equal(page.state.closeClicks, 1); assert.equal(page.state.mapClicks, 0);
});
test('reads positive numeric city count from rendered rows and returns to map', async () => {
  const page = fakePage({ rows: 2 });
  const result = await ui.runCityListStep(page);
  assert.equal(result.verdict, 'READ_RETURNED'); assert.equal(result.reading.count, 2); assert.equal(page.state.visiblePanel, false); assert.equal(page.state.turn, 1);
});
test('invisible or unrendered list never becomes zero', async () => {
  assert.equal(ui.classifyList({ panelVisible: false, emptyCopy: null, rowCount: 0 }).ok, false);
  assert.equal(ui.classifyList({ panelVisible: true, emptyCopy: null, rowCount: 0, panelText: '' }).ok, false);
  const page = fakePage(); page.locator = selector => { const original = fakePage; void original; return { count: async () => selector === 'body' ? 1 : selector === ui.OPEN_BUTTON ? 1 : 0, isVisible: async () => selector === 'body' || selector === ui.OPEN_BUTTON, click: async () => {}, innerText: async () => selector === 'body' ? 'TURA 1' : '' }; };
  const result = await ui.runCityListStep(page);
  assert.equal(result.verdict, 'BLOCK'); assert.notEqual(result.reading && result.reading.count, 0); assert.equal(result.mapClicked, false);
});
test('rejects summary that disagrees with visible row count', () => {
  const result = ui.classifyList({ panelVisible: true, emptyCopy: null, rowCount: 2, panelText: '1 miasto' });
  assert.equal(result.ok, false); assert.match(result.reason, /disagrees/);
});
test('missing or ambiguous turn label blocks before opening list', async () => {
  assert.equal(ui.turnFromText('no turn'), null);
  const page = fakePage(); page.locator = selector => ({ count: async () => selector === 'body' ? 1 : 1, isVisible: async () => true, innerText: async () => selector === 'body' ? 'TURA 1\nTURA 2' : '', click: async () => { page.state.openClicks++; } });
  const result = await ui.runCityListStep(page);
  assert.equal(result.verdict, 'BLOCK'); assert.equal(page.state.openClicks, 0);
});


