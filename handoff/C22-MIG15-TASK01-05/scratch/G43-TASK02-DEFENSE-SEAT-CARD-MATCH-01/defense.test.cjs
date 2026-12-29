'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  KEY, assertActiveWizardScreen, firstMapProofError, forbiddenActionSelector,
  inspectStartControl, namedCivCard, norm, safeClick, selectedCivLabel, verifyBuild,
} = require('./entry.cjs');

class Label {
  constructor(text) { this.text = text; }
  async count() { return this.text === undefined ? 0 : 1; }
  async innerText() { return this.text; }
  async isVisible() { return this.text !== undefined; }
}

class Card {
  constructor(label, { visible = true, disabled = false, selected = false } = {}) {
    this.label = label; this.visible = visible; this.disabled = disabled; this.selected = selected; this.clicks = 0;
  }
  async isVisible() { return this.visible; }
  locator(selector) { assert.equal(selector, '.cn'); return new Label(this.label); }
  async innerText() { return this.label; }
  async evaluate() { return this.disabled; }
  async click() { this.clicks++; }
}

function screenPage({ heading, cards = [], aiLabels = [], defaultSelection = null }) {
  const calls = [];
  return {
    calls,
    locator(selector) {
      calls.push(selector);
      if (selector === '.civ-newgame .content .sh h2:visible') return {
        async count() { return heading === null ? 0 : 1; },
        async isVisible() { return heading !== null; },
        async innerText() { return heading; },
      };
      if (selector === '.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card') return {
        async count() { return cards.length; },
        nth(index) { return cards[index]; },
      };
      if (selector === '.civ-newgame .content .civ-layout .civ-grid:not(.ai-civ-grid) > .card.sel .cn:visible') return new Label(defaultSelection);
      if (selector === '.civ-newgame .civ-grid:not(.ai-civ-grid) > .card') return {
        async count() { return 0; },
        nth() { throw new Error('there is no non-AI civ card on the settings screen'); },
      };
      if (selector === '.civ-newgame .ai-civ-grid > .card .cn:visible') return {
        async count() { return aiLabels.length; },
        nth(index) { return new Label(aiLabels[index]); },
      };
      throw new Error(`unexpected selector: ${selector}`);
    },
    async waitForTimeout() {},
  };
}

async function legacyNamedCivCard(page, stage, name, timeoutMs = 1) {
  const until = Date.now() + timeoutMs;
  let count = 0;
  while (Date.now() <= until) {
    const cards = page.locator('.civ-newgame .civ-grid:not(.ai-civ-grid) > .card');
    count = await cards.count();
    if (count) return { count };
    await page.waitForTimeout(100);
  }
  return { stage, selector: `.civ-newgame civilization card ${name}`, count, reason: 'bounded wait expired' };
}

function mapProof(overrides = {}) {
  return {
    wizardHidden: true,
    visibleCanvasCount: 1,
    visibleEndTurnControl: true,
    visibleTurnText: 'Tura 1',
    hotseatHandoffOverlay: false,
    forbiddenActionCount: 0,
    ...overrides,
  };
}

(async () => {
  assert.equal(KEY, 'C22/MIG15/TASK02/G43/DEFENSE/SEAT-CARD-MATCH/01');
  const pins = verifyBuild();
  assert.equal(pins.length, 4, 'frozen build pins are checked offline');

  // Reproduce the 9144 failure: OP clicked one extra next control, so the active
  // screen was settings. GRECY was visible only in .ai-civ-grid and the civ grid
  // query excluding AI cards therefore returned count 0, as recorded on the host.
  const skippedScreen = screenPage({ heading: 'Ustawienia Rozgrywki', aiLabels: ['GRECY', 'CHIŃCZYCY'] });
  const preFix = await legacyNamedCivCard(skippedScreen, 'select-seat-1-greeks', 'Grecy');
  assert.deepEqual(preFix, { stage: 'select-seat-1-greeks', selector: '.civ-newgame civilization card Grecy', count: 0, reason: 'bounded wait expired' });
  assert.equal(await skippedScreen.locator('.civ-newgame .ai-civ-grid > .card .cn:visible').count(), 2);
  assert.ok(skippedScreen.calls.includes('.civ-newgame .ai-civ-grid > .card .cn:visible'), 'the visible GRECY label belongs to the AI grid on settings screen');
  await assert.rejects(() => assertActiveWizardScreen(skippedScreen, 'seat1-guard', 'Wybór Cywilizacji'), /ACTIVE_WIZARD_SCREEN_MISMATCH/);
  await assert.rejects(() => namedCivCard(skippedScreen, 'seat1-card', 'Grecy', { timeoutMs: 1 }), /ACTIVE_WIZARD_SCREEN_MISMATCH/);

  // Frozen Panel-E default is Roman; the flow then explicitly selects Greeks for seat 1.
  const seat1 = screenPage({ heading: 'Wybór Cywilizacji', cards: [new Card('GRECY'), new Card('RZYMianie', { selected: true })], defaultSelection: 'RZYMIANIE' });
  assert.equal(await selectedCivLabel(seat1), 'RZYMIANIE');
  assert.equal(norm(await selectedCivLabel(seat1)), 'rzymianie');
  assert.equal((await namedCivCard(seat1, 'seat1-greek', 'Grecy', { timeoutMs: 1 })).label, 'GRECY', 'case-insensitive visible label resolves a unique Greek card');
  assert.equal((await namedCivCard(seat1, 'seat1-roman', 'Rzymianie', { timeoutMs: 1 })).label, 'RZYMianie', 'visible Roman card can be resolved by label');

  const seat2 = screenPage({ heading: 'Fotel 2 — Drugi Gracz', cards: [new Card('GRECY', { disabled: true }), new Card('RZYMIANIE')] });
  assert.equal((await namedCivCard(seat2, 'seat2-roman', 'Rzymianie', { expectedHeading: 'Fotel 2 — Drugi Gracz', timeoutMs: 1 })).label, 'RZYMIANIE', 'Romans remain available for seat 2 when seat 1 is Greek');
  await assert.rejects(() => namedCivCard(seat2, 'seat2-greek', 'Grecy', { expectedHeading: 'Fotel 2 — Drugi Gracz', timeoutMs: 1 }), /civilization card is disabled/);
  await assert.rejects(() => namedCivCard(screenPage({ heading: 'Wybór Cywilizacji', cards: [new Card('GRECY'), new Card('GRECY')] }), 'duplicate', 'Grecy', { timeoutMs: 1 }), /duplicate civilization label/);
  await assert.rejects(() => namedCivCard(screenPage({ heading: 'Wybór Cywilizacji', cards: [new Card('RZYMIANIE')] }), 'missing', 'Grecy', { timeoutMs: 1 }), /bounded wait expired/);

  assert.equal(firstMapProofError(mapProof()), null, 'nonempty initial turn evidence and no overlay qualify the offline map proof contract');
  assert.equal(firstMapProofError(mapProof({ visibleTurnText: null })), 'FIRST_MAP_TURN_EVIDENCE_MISSING');
  assert.equal(firstMapProofError(mapProof({ visibleTurnText: '' })), 'FIRST_MAP_TURN_EVIDENCE_MISSING');
  assert.equal(firstMapProofError(mapProof({ visibleTurnText: 'unknown' })), 'FIRST_MAP_TURN_EVIDENCE_MISSING');
  assert.equal(firstMapProofError(mapProof({ hotseatHandoffOverlay: true })), 'FIRST_MAP_SCREEN_BLOCKED_BY_HOTSEAT_HANDOFF_OVERLAY');

  const forbidden = [
    'canvas', '#map-canvas', '.map-click', 'button.end', '[data-act="end"]',
    '[data-act="send"]', '.cdb-submit', 'button.commit', '[data-action="accept"]',
    'button:has-text("Wyślij")', 'button:has-text("Potwierdź")',
  ];
  for (const selector of forbidden) assert.equal(forbiddenActionSelector(selector), true, `${selector} is guarded`);
  for (const selector of forbidden) await assert.rejects(() => safeClick(seat1, { actions: [] }, 'negative', selector, { timeoutMs: 1 }), /NEGATIVE_ACTION_GUARD/);
  const runnerSource = fs.readFileSync(path.resolve(__dirname, 'entry.cjs'), 'utf8');
  assert.equal((runnerSource.match(/\.click\(\)/g) || []).length, 1, 'all UI clicks are centralized through safeClickMatched');

  process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_DEFENSE_CHECKS', uiOrProductQualified: false, hostTransportUsed: false, browserLaunched: false, checks: ['9144-active-settings-pre-fix-count-zero-reproduced', 'AI-GRECY-visible-label-is-not-seat-1-card', 'frozen-default-seat-1-Rzymianie', 'unique-visible-label-and-case-insensitive-match', 'seat-2-Rzymianie-available-after-seat-1-Grecy', 'duplicate-disabled-missing-card-blocks', 'hotseat-overlay-rejected', 'missing-empty-and-invalid-turn-evidence-rejected', 'map-end-turn-send-commit-accept-confirm-selectors-blocked'], buildPins: pins }, null, 2)}\n`);
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
