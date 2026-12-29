'use strict';

const assert = require('node:assert/strict');
const { KEY, classifyVisibleTurn, forbiddenActionTarget, guideExistingPageToDiplomacy, readVisibleTurnLabel } = require('./existing-page.cjs');

class FakeLocator {
  constructor(page, items) { this.page = page; this.items = items; }
  async count() { return this.items.length; }
  nth(i) { return new FakeLocator(this.page, [this.items[i]]); }
  locator(selector) {
    const item = this.items[0];
    if (selector === '.cn' && item?.kind === 'card') return new FakeLocator(this.page, [{ kind: 'label', text: item.label }]);
    return new FakeLocator(this.page, []);
  }
  async isVisible() { return !!this.items[0]?.visible; }
  async isEnabled() { return this.items[0]?.enabled !== false; }
  async innerText() { return this.items[0]?.text ?? this.items[0]?.label ?? ''; }
  async evaluate(fn) {
    const item = this.items[0] || {};
    return fn({
      classList: { contains: cls => !!item.classes?.includes(cls) },
      tagName: item.tagName || 'DIV',
      getAttribute: name => name === 'role' ? item.role || null : null,
      closest: selector => selector === 'button' && item.insideButton ? {} : null,
      innerText: item.text || '',
      getBoundingClientRect: () => ({ width: item.visible === false ? 0 : 100, height: item.visible === false ? 0 : 20 }),
    });
  }
  async click(options = {}) {
    const item = this.items[0];
    if (options.trial) {
      this.page.state.trials.push(item?.name || item?.label || item?.text || 'control');
      if (item?.hitTestFails) throw new Error('not receiving pointer events');
      return;
    }
    this.page.state.clicks.push(item?.name || item?.label || item?.text || 'control');
    if (item?.onClick) item.onClick();
  }
}

function makePage(options = {}) {
  const state = { step: 'menu', seat1: null, seat2: null, hotseat: false, distance: null, aiSelected: !!options.aiSelected, civClicks: [], clicks: [], trials: [], mapSamples: 0, closed: 0 };
  const page = {
    state,
    locator(selector) {
      const clean = selector.replace(/:visible$/u, '');
      const item = (name, text, onClick, extra = {}) => ({ kind: 'control', name, text, visible: true, enabled: true, onClick, ...extra });
      if (clean === 'button') {
        const buttons = [];
        if (state.step === 'menu') buttons.push(item('menu-start', '▶ Rozpocznij grę', () => { state.step = 'wizard-intro'; }, { hitTestFails: !!options.menuHitTestFail }));
        if (state.step === 'seat-2') {
          buttons.push(item('distance-close', 'Blisko', () => { state.distance = 'Blisko'; }));
          buttons.push(item('start-game', 'Rozpocznij grę', () => { state.step = 'generating'; }));
        }
        return new FakeLocator(page, buttons);
      }
      if (clean === '.civ-bottom-bar > .et-turn-lbl') {
        const count = options.turnCount ?? 1;
        const text = options.turnText ?? (options.mapBlock === 'empty-turn' ? '' : 'Tura 7 · 1800 p.n.e.');
        return new FakeLocator(page, Array.from({ length: count }, (_, index) => ({
          kind: 'turn-label', name: `turn-label-${index + 1}`, text, visible: options.turnHidden !== true,
          tagName: options.turnTag || 'DIV', insideButton: !!options.turnInsideButton, role: options.turnRole || null,
        })));
      }
      if (clean === '.civ-newgame .cta-hero') return new FakeLocator(page, state.step === 'wizard-intro' ? [item('cta', 'Rozpocznij konfigurację', () => { state.step = 'era'; })] : []);
      if (clean === '.civ-newgame .nb.next') {
        let next = null;
        if (state.step === 'era') next = item('era-next', 'Dalej', () => { state.step = 'seat-1'; });
        else if (state.step === 'seat-1') next = item('civ-next', 'Dalej', () => { state.step = 'settings'; });
        else if (state.step === 'settings' && state.hotseat) next = item('settings-next', 'Dalej', () => { state.step = 'seat-2'; });
        return new FakeLocator(page, next ? [next] : []);
      }
      if (clean === '.civ-newgame .seat2-toggle-btn') return new FakeLocator(page, state.step === 'settings' ? [item('hotseat-toggle', 'Dodaj drugiego gracza (hot-seat)', () => { state.hotseat = !state.hotseat; })] : []);
      if (clean === '.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card') {
        if (state.step === 'seat-1') return new FakeLocator(page, ['Grecy', 'Rzymianie'].map(label => ({ kind: 'card', label, visible: true, enabled: true, classes: [], onClick() { state.seat1 = label; state.civClicks.push(label); } })));
        if (state.step === 'seat-2') return new FakeLocator(page, ['Grecy', 'Rzymianie'].map(label => ({ kind: 'card', label, visible: true, enabled: true, classes: label === 'Grecy' ? ['disabled'] : (state.seat2 === label ? ['sel'] : []), onClick() { state.seat2 = label; state.civClicks.push(label); } })));
        return new FakeLocator(page, []);
      }
      if (clean === '.civ-newgame .seat2-dist-opt') return new FakeLocator(page, state.step === 'seat-2' ? ['Blisko', 'Daleko'].map(label => ({ name: `distance-${label}`, text: label, visible: true, enabled: true, onClick() { state.distance = label; } })) : []);
      if (clean === '.civ-newgame .ai-civ-grid > .card.sel') return new FakeLocator(page, state.aiSelected ? [{ name: 'ai-card', visible: true }] : []);
      if (clean === 'button[data-act="interhuman"]') return new FakeLocator(page, state.step === 'map-ready' ? [item('interhuman', 'Dyplomacja między fotelami', () => { state.step = 'diplomacy'; })] : []);
      if (clean === '.civ-ihd-overlay .ihd-new-submit') return new FakeLocator(page, state.step === 'diplomacy' ? [item('proposal-submit', 'Wyślij propozycję', () => { state.offerSent = true; }, { enabled: !options.offerDisabled })] : []);
      if (clean === '.civ-newgame .seat2-dist-opt:visible') return new FakeLocator(page, state.step === 'seat-2' ? ['Blisko', 'Daleko'].map(label => ({ kind: 'distance', name: label, text: label, visible: true, onClick() { state.distance = label; } })) : []);
      return new FakeLocator(page, []);
    },
    async evaluate(fn) {
      const src = String(fn);
      if (src.includes("'.civ-newgame .sh h2,.civ-newgame .epoch-navhint'")) {
        const heads = { era: ['Epoka Startowa'], 'seat-1': ['Wybór Cywilizacji'], settings: ['Ustawienia Rozgrywki'], 'seat-2': ['Fotel 2 — Drugi Gracz'] };
        return heads[state.step] || [];
      }
      if (src.includes("'.civ-newgame .seat2-toggle-btn'")) return state.hotseat;
      if (src.includes("'.civ-newgame .civ-layout .civ-grid:not(.ai-civ-grid) > .card'")) {
        return { selected: state.seat2 ? [state.seat2] : [], disabled: ['Grecy'], selectedAiCards: state.aiSelected ? 1 : 0, distance: state.distance ? [state.distance] : [] };
      }
      if (src.includes("'#hot-seat-handoff,.hot-seat-handoff-overlay")) {
        state.mapSamples++;
        if (options.mapBlock === 'handoff') return { phase: 'HOTSEAT_HANDOFF', overlayText: 'Zmiana fotela' };
        if (options.mapBlock === 'foreign') return { phase: 'FOREIGN_OVERLAY', overlays: [{ selector: '.foreign-modal' }] };
        if (options.mapBlock === 'loading') return { phase: 'LOADING_OVERLAY', title: 'Tworzenie świata', phaseText: '3/10 · Ląd i ocean', elapsedText: 'Upłynęło: 0:00', overlayCount: 1 };
        if (options.mapBlock === 'covered') return { phase: 'MAP_EVIDENCE', fullMapCanvasCount: 1, mapUncovered: false };
        if (options.mapBlock === 'empty-turn') return { phase: 'MAP_EVIDENCE', fullMapCanvasCount: 1, mapUncovered: true };
        if (state.mapSamples < 3) return { phase: 'LOADING_OVERLAY', title: 'Tworzenie świata', phaseText: '3/10 · Ląd i ocean', elapsedText: 'Upłynęło: 0:00', overlayCount: 1 };
        state.step = 'map-ready';
        return { phase: 'MAP_EVIDENCE', fullMapCanvasCount: 1, mapUncovered: true };
      }
      if (src.includes("document.querySelector('.civ-ihd-overlay')")) {
        return options.diplomacyMissing ? { visible: false, heading: '', addresseeHeadings: [], offerControlVisible: false, offerControlEnabled: false }
          : { visible: state.step === 'diplomacy', heading: 'Dyplomacja między fotelami', addresseeHeadings: ['Skrzynka propozycji', 'Złóż nową propozycję do Rzymianie'], offerControlVisible: state.step === 'diplomacy', offerControlEnabled: !options.offerDisabled };
      }
      return null;
    },
    async waitForTimeout(ms) { await new Promise(resolve => setTimeout(resolve, Math.min(ms, 10))); },
    async close() { state.closed++; },
  };
  return page;
}

(async () => {
  assert.equal(KEY, 'C22/MIG15/TASK02/G43/DEFENSE/VISIBLE-TURN/01');
  assert.deepEqual(classifyVisibleTurn(1, { tagName: 'DIV', text: 'Tura 17 · 800 p.n.e.' }), {
    ok: true, reason: null, count: 1, tagName: 'DIV', interactive: false, text: 'Tura 17 · 800 p.n.e.', turnNumber: 17,
  });
  assert.equal(classifyVisibleTurn(0).reason, 'TURN_LABEL_NOT_VISIBLE');
  assert.equal(classifyVisibleTurn(2, { tagName: 'DIV', text: 'Tura 17' }).reason, 'TURN_LABEL_AMBIGUOUS');
  assert.equal(classifyVisibleTurn(1, { tagName: 'BUTTON', text: 'Tura 17' }).reason, 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE');
  assert.equal(classifyVisibleTurn(1, { tagName: 'DIV', insideButton: true, text: 'Tura 17' }).reason, 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE');

  const visibleTurnPage = {
    requestedSelector: null,
    locator(selector) {
      this.requestedSelector = selector;
      const item = { text: 'Tura 17 · 800 p.n.e.', tagName: 'DIV', visible: true };
      return new FakeLocator(this, selector === '.civ-bottom-bar > .et-turn-lbl:visible' ? [item] : []);
    },
  };
  assert.equal(await visibleTurnPage.locator('.turn:visible').count(), 0, 'old .turn selector reproduces the red case');
  const visibleTurn = await readVisibleTurnLabel(visibleTurnPage);
  assert.equal(visibleTurn.turnNumber, 17);
  assert.equal(visibleTurn.interactive, false);
  assert.equal(visibleTurnPage.requestedSelector, '.civ-bottom-bar > .et-turn-lbl:visible', 'reads the host-confirmed direct noninteractive turn node');
  for (const selector of ['canvas', 'button[data-act="end"]', '[data-act="send"]', '[data-act="commit"]', '.ihd-new-submit']) {
    assert.equal(forbiddenActionTarget(selector), true, `${selector} is forbidden`);
  }
  assert.equal(forbiddenActionTarget('button[data-act="interhuman"]'), false, 'opening diplomacy is permitted');

  const goodPage = makePage();
  const good = await guideExistingPageToDiplomacy(goodPage, { worldTimeoutMs: 1800, stableForMs: 100, pollMs: 10 });
  assert.equal(good.page, goodPage, 'caller page identity is preserved');
  assert.equal(good.report.status, 'TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER', JSON.stringify(good.report));
  assert.equal(good.report.worldReady.turnNumber, 7, 'visible turn number is read dynamically');
  assert.equal(good.report.worldReady.turnLabelInteractive, false);
  assert.equal(goodPage.state.civClicks.join(','), 'Grecy,Rzymianie', 'visible labels choose both distinct human seats');
  assert.ok(goodPage.state.trials.length >= goodPage.state.clicks.length + 1, 'every click plus offer inspection is trial-hit-tested');
  assert.equal(goodPage.state.offerSent, undefined, 'offer control received no actual click');
  assert.equal(good.report.offerClicked, false);
  assert.equal(good.report.mapClicked, false);
  assert.equal(good.report.pageClosed, false);
  assert.equal(goodPage.state.closed, 0);

  const hitFailurePage = makePage({ menuHitTestFail: true });
  const hitFailure = await guideExistingPageToDiplomacy(hitFailurePage);
  assert.equal(hitFailure.report.reason, 'CONTROL_HIT_TEST_FAILED');
  assert.equal(hitFailurePage.state.clicks.length, 0, 'failed hit test prevents actual click');

  const aiPage = makePage({ aiSelected: true });
  const ai = await guideExistingPageToDiplomacy(aiPage, { worldTimeoutMs: 100, stableForMs: 100, pollMs: 10 });
  assert.equal(ai.report.reason, 'TWO_HUMAN_SEAT_EVIDENCE_FAILED');
  assert.equal(aiPage.state.step, 'seat-2', 'AI seat evidence blocks before game start');

  for (const [options, expectedReason] of [
    [{ turnCount: 0, turnText: '' }, 'TURN_LABEL_NOT_VISIBLE'],
    [{ turnCount: 2, turnText: 'Tura 17' }, 'TURN_LABEL_AMBIGUOUS'],
    [{ turnTag: 'BUTTON', turnText: 'Tura 17' }, 'TURN_LABEL_INTERACTIVE_OR_WRONG_NODE'],
  ]) {
    const page = makePage(options);
    const blocked = await guideExistingPageToDiplomacy(page, { worldTimeoutMs: 100, stableForMs: 100, pollMs: 10 });
    assert.equal(blocked.report.reason, 'WORLD_READINESS_TIMEOUT');
    assert.equal(blocked.report.lastObservedPhase.turnError, expectedReason);
    assert.equal(blocked.report.lastObservedPhase.mapUncovered, true, 'map coverage gate remains active and proven');
    assert.notEqual(page.state.step, 'diplomacy', 'invalid turn label never opens diplomacy');
  }

  for (const [mode, reason] of [['covered', 'WORLD_READINESS_TIMEOUT'], ['empty-turn', 'WORLD_READINESS_TIMEOUT'], ['handoff', 'HOTSEAT_HANDOFF_OVERLAY_VISIBLE'], ['foreign', 'FOREIGN_OVERLAY_VISIBLE'], ['loading', 'WORLD_GENERATION_TIMEOUT']]) {
    const page = makePage({ mapBlock: mode });
    const blocked = await guideExistingPageToDiplomacy(page, { worldTimeoutMs: 100, stableForMs: 100, pollMs: 10 });
    assert.equal(blocked.report.reason, reason, `${mode} blocks with expected reason`);
    assert.equal(page.state.step, 'generating', `${mode} never advances to diplomacy`);
    assert.equal(page.state.offerSent, undefined);
    assert.equal(page.state.closed, 0);
  }

  const offerDisabledPage = makePage({ offerDisabled: true });
  const offerDisabled = await guideExistingPageToDiplomacy(offerDisabledPage, { worldTimeoutMs: 1800, stableForMs: 100, pollMs: 10 });
  assert.equal(offerDisabled.report.reason, 'OFFER_CONTROL_NOT_VISIBLE_OR_DISABLED');
  assert.equal(offerDisabledPage.state.offerSent, undefined);

  process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_EXISTING_PAGE_WRAPPER_TESTS', browserLaunched: false, hostUsed: false, cases: [
    'full-wizard-hit-tested-human-seats-and-diplomacy', 'no-map-click', 'offer-button-trial-hit-test-only',
    'ai-seat-2-block', 'generation-timeout-block', 'covered-map-block', 'empty-turn-block',
    'foreign-overlay-block', 'hotseat-handoff-block', 'disabled-offer-control-block', 'failed-hit-test-prevents-click', 'caller-page-preserved',
    'legacy-turn-selector-red', 'direct-et-turn-lbl-green', 'hidden-and-ambiguous-turn-block', 'interactive-button-turn-rejected', 'loader-block-preserved',
  ] }, null, 2)}\n`);
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
