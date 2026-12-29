'use strict';

const assert = require('node:assert/strict');
const {
  KEY, createPinnedServer, forbiddenActionSelector, inspectStartControl,
  locateExactlyOne, norm, safeClick, unavailable, verifyBuild,
} = require('./entry.cjs');

class Locator {
  constructor(state, items) { this.state = state; this.items = items; }
  async count() { this.state.countCalls++; return this.items.length; }
  nth(index) { return new Locator(this.state, [this.items[index]]); }
  locator() { return new Locator(this.state, []); }
  async isVisible() { return Boolean(this.items[0]?.visible); }
  async isDisabled() { return Boolean(this.items[0]?.disabled); }
  async innerText() { return this.items[0]?.text || ''; }
  async click() { this.state.clicks++; }
}

function fakePage(schedule) {
  const state = { countCalls: 0, clicks: 0 };
  return { state, locator(selector) { return new Locator(state, schedule(selector, state)); }, async waitForTimeout() {} };
}

(async () => {
  const pins = verifyBuild();
  assert.equal(pins.length, 4, 'four frozen build pins are checked');
  const server = createPinnedServer();
  assert.equal(server.pins.length, 4, 'only pinned assets are served');

  assert.equal(unavailable('x', 'button', 1, true, true), null, 'unique visible enabled control is available');
  assert.equal(unavailable('x', 'button', 0, false, false).reason, 'expected exactly one match', 'absent control blocks');
  assert.equal(unavailable('x', 'button', 2, true, false).reason, 'expected exactly one match', 'duplicate control blocks');
  assert.equal(unavailable('x', 'button', 1, false, false).reason, 'not visible', 'hidden control blocks');
  assert.equal(unavailable('x', 'button', 1, true, false).reason, 'disabled', 'disabled control blocks');

  const duplicate = fakePage(selector => selector === '.dup:visible' ? [{ visible: true }, { visible: true }] : []);
  await assert.rejects(() => locateExactlyOne(duplicate, 'duplicate-test', '.dup', { timeoutMs: 20 }), /expected exactly one match/);
  assert.equal(duplicate.state.clicks, 0, 'duplicate target gets no click');

  const hidden = fakePage(selector => selector === '.hidden:visible' ? [{ visible: false }] : []);
  await assert.rejects(() => locateExactlyOne(hidden, 'hidden-test', '.hidden', { timeoutMs: 20 }), /not visible/);
  assert.equal(hidden.state.clicks, 0, 'hidden target gets no click');

  const disabled = fakePage(selector => selector === '.disabled:visible' ? [{ visible: true, disabled: true }] : []);
  await assert.rejects(() => locateExactlyOne(disabled, 'disabled-test', '.disabled', { timeoutMs: 20 }), /disabled/);
  assert.equal(disabled.state.clicks, 0, 'disabled target gets no click');

  const startPage = fakePage(selector => selector === 'button' ? [{ text: 'ROZPOCZNIJ GRĂ„Â', visible: true, disabled: false }] : []);
  const start = await inspectStartControl(startPage);
  assert.equal(start.visible, true, 'separate startup probe recognizes mojibake label');
  assert.equal(startPage.state.clicks, 0, 'startup readiness probe does not click');

  const safePage = fakePage(selector => selector === '.wizard:visible' ? [{ visible: true }] : []);
  const report = { actions: [] };
  await safeClick(safePage, report, 'wizard-control', '.wizard');
  assert.equal(safePage.state.clicks, 1, 'wizard control can be clicked');
  for (const selector of ['canvas', 'canvas#map-canvas', 'button.end', 'button[data-act="end"]', '[data-act=end]']) {
    assert.equal(forbiddenActionSelector(selector), true, `${selector} is a forbidden map/turn action`);
    await assert.rejects(() => safeClick(safePage, report, 'negative-test', selector), /NEGATIVE_ACTION_GUARD/);
  }
  assert.equal(report.actions.some(action => forbiddenActionSelector(action.selector)), false, 'action log contains no map click or end-turn action');
  assert.equal(norm('Rozpocznij grę'), 'rozpocznijgre', 'accent normalization handles the exact Polish label');
  assert.equal(norm('ROZPOCZNIJ GRĂ„Â').startsWith('rozpocznijgr'), true, 'accent/mojibake fallback recognizes start label');
  assert.equal(KEY, 'C22/MIG15/TASK02/G43/OP/TWO-HUMAN-BOOT-HOST/01');

  process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_NEGATIVE_TESTS', chromeLaunched: false, hostTransportUsed: false, cases: ['build-pins', 'start-check-without-click', 'missing-control', 'duplicate-control', 'hidden-control', 'disabled-control', 'map-click-rejected', 'turn-change-rejected', 'action-log-clear'], buildPins: pins }, null, 2)}\n`);
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
