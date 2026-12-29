'use strict';

const assert = require('node:assert/strict');
const { KEY, establishTwoHumanDiplomacySession, forbiddenSelector, norm, validateMapEvidence, validateSeatEvidence } = require('./adapter.cjs');

function pageWithStartButton(text = 'Rozpocznij grę') {
  const state = { clicks: 0, closed: 0 };
  const button = {
    async innerText() { return text; },
    async isDisabled() { return false; },
    async click() { state.clicks++; },
  };
  const buttons = {
    async count() { return 1; },
    nth(index) { assert.equal(index, 0); return button; },
  };
  const page = {
    state,
    locator(selector) { assert.equal(selector, 'button:visible'); return buttons; },
    async evaluate() { return []; },
    async waitForTimeout() {},
    async close() { state.closed++; },
  };
  return page;
}

(async () => {
  assert.equal(norm('Rozpocznij grę'), 'rozpocznijgre');
  assert.equal(KEY, 'C22/MIG15/TASK02/G43/OP/HOTSEAT-PAGE-SESSION/01');

  const readyPage = pageWithStartButton();
  const ready = await establishTwoHumanDiplomacySession(readyPage, { startOnly: true });
  assert.equal(ready.page, readyPage, 'adapter returns the same caller-owned page');
  assert.equal(ready.report.status, 'START_CONTROL_READY');
  assert.equal(readyPage.state.clicks, 0, 'separate start readiness test does not click');
  assert.equal(readyPage.state.closed, 0, 'adapter never closes the caller page');

  const wrongStartPage = pageWithStartButton('Inne menu');
  const blockedStart = await establishTwoHumanDiplomacySession(wrongStartPage, { startOnly: true });
  assert.equal(blockedStart.report.status, 'BLOCK', 'wrong visible start control blocks');
  assert.equal(wrongStartPage.state.clicks, 0, 'blocked start check makes no click');
  assert.equal(wrongStartPage.state.closed, 0);

  const seatsOk = { selected: ['Rzymianie'], disabled: ['Grecy'], distance: ['Blisko'], aiGridCards: 0 };
  assert.equal(validateSeatEvidence(seatsOk), true, 'explicit second human and disabled first seat pass');
  assert.equal(validateSeatEvidence({ ...seatsOk, selected: ['Grecy'] }), false, 'wrong seat 2 civilization blocks');
  assert.equal(validateSeatEvidence({ ...seatsOk, selected: ['AI Rzymianie'], aiGridCards: 1 }), false, 'AI grid seat 2 blocks');
  assert.equal(validateSeatEvidence({ ...seatsOk, disabled: [] }), false, 'seat 1 exclusion not visible blocks');

  const mapOk = { wizardHidden: true, fullMapCanvasCount: 1, mapUncovered: true, turnText: 'Tura 1', hotseatOverlayVisible: false };
  assert.equal(validateMapEvidence(mapOk), null);
  assert.equal(validateMapEvidence({ ...mapOk, mapUncovered: false }), 'MAP_COVERED_OR_AMBIGUOUS', 'covered map blocks');
  assert.equal(validateMapEvidence({ ...mapOk, fullMapCanvasCount: 0 }), 'MAP_COVERED_OR_AMBIGUOUS', 'missing map blocks');
  assert.equal(validateMapEvidence({ ...mapOk, turnText: '' }), 'TURN_EVIDENCE_EMPTY_OR_INVALID', 'empty turn blocks');
  assert.equal(validateMapEvidence({ ...mapOk, turnText: 'Tura' }), 'TURN_EVIDENCE_EMPTY_OR_INVALID', 'turn without number blocks');
  assert.equal(validateMapEvidence({ ...mapOk, hotseatOverlayVisible: true }), 'HOTSEAT_HANDOFF_OVERLAY_VISIBLE', 'hotseat overlay blocks');

  for (const selector of [
    'canvas', 'button.end[data-act="end"]', '[data-act="send"]', '[data-act="commit"]',
    '.ihd-new-submit', '.ihd-accept', '.ihd-reject', '.ihd-counter-submit',
  ]) assert.equal(forbiddenSelector(selector), true, `${selector} is an explicitly forbidden action target`);
  for (const selector of ['.civ-newgame .cta-hero', '.civ-newgame .nb.next', 'button[data-act="interhuman"]']) {
    assert.equal(forbiddenSelector(selector), false, `${selector} is a permitted navigation control`);
  }

  process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_NEGATIVE_TESTS', hostUsed: false, browserLaunched: false, cases: [
    'start-readiness-no-click', 'caller-page-preserved', 'wrong-start-block', 'ai-seat-2-block', 'wrong-civ-block',
    'seat-1-not-excluded-block', 'covered-map-block', 'missing-map-block', 'empty-turn-block', 'invalid-turn-block',
    'hotseat-overlay-block', 'map-end-turn-send-commit-and-offer-action-guards',
  ] }, null, 2)}\n`);
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
