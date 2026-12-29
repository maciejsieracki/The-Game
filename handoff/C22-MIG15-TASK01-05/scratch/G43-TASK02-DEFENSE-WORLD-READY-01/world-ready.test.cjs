'use strict';

const assert = require('node:assert/strict');
const { KEY, validateOptions, waitForWorldReady } = require('./world-ready.cjs');

function fakePage(observations) {
  const state = { cursor: 0, closed: 0, clicks: 0, waits: 0 };
  return {
    state,
    async evaluate() {
      const item = observations[Math.min(state.cursor, observations.length - 1)];
      return structuredClone(item);
    },
    async waitForTimeout(ms) {
      state.waits += ms;
      state.cursor++;
      await new Promise(resolve => setTimeout(resolve, Math.min(ms, 15)));
    },
    async close() { state.closed++; },
    async click() { state.clicks++; },
  };
}

const generating = { phase: 'WORLD_GENERATION', generationOverlayVisible: true, overlayTitle: 'Tworzenie świata', phaseText: '3/10 · Ląd i ocean', elapsedText: 'Upłynęło: 0:00', progressText: '18%' };
const ready = { phase: 'MAP_EVIDENCE', generationOverlayVisible: false, foreignOverlay: false, fullMapCanvasCount: 1, mapUncovered: true, turnText: 'Tura 1 • 4000 p.n.e.', turnValid: true };

(async () => {
  assert.equal(KEY, 'C22/MIG15/TASK02/G43/DEFENSE/WORLD-READY/01');
  assert.deepEqual(validateOptions({ timeoutMs: 2000, pollMs: 50, stableForMs: 100 }), { timeoutMs: 2000, pollMs: 50, stableForMs: 100 });
  assert.throws(() => validateOptions({ timeoutMs: Infinity }), /timeoutMs/);
  assert.throws(() => validateOptions({ timeoutMs: 300001 }), /timeoutMs/);

  const page = fakePage([generating, generating, ready]);
  const success = await waitForWorldReady(page, { timeoutMs: 1600, pollMs: 10, stableForMs: 100 });
  assert.equal(success.page, page, 'same caller page is returned');
  assert.equal(success.report.status, 'WORLD_READY');
  assert.equal(success.report.lastObservedPhase.phase, 'MAP_EVIDENCE');
  assert.equal(success.report.worldReady.turnText, 'Tura 1 • 4000 p.n.e.');
  assert.ok(success.report.observations >= 5, 'map must remain stable over repeated snapshots');
  assert.equal(page.state.clicks, 0, 'readiness wait performs no clicks');
  assert.equal(page.state.closed, 0, 'caller page is not closed');

  const timeoutPage = fakePage([generating]);
  const timeout = await waitForWorldReady(timeoutPage, { timeoutMs: 60, pollMs: 10, stableForMs: 100 });
  assert.equal(timeout.report.status, 'BLOCK');
  assert.equal(timeout.report.reason, 'WORLD_GENERATION_TIMEOUT');
  assert.equal(timeout.report.lastObservedPhase.phase, 'WORLD_GENERATION_WAIT');
  assert.match(timeout.report.lastObservedPhase.phaseText, /3\/10/);
  assert.match(timeout.report.lastObservedPhase.elapsedText, /0:00/);
  assert.equal(timeoutPage.state.clicks, 0);
  assert.equal(timeoutPage.state.closed, 0);

  const foreignPage = fakePage([{ phase: 'FOREIGN_OVERLAY', foreignOverlay: true, overlays: [{ selectorHint: '.civ-other-modal', text: 'Modal obcej operacji' }] }]);
  const foreign = await waitForWorldReady(foreignPage, { timeoutMs: 100, pollMs: 10, stableForMs: 100 });
  assert.equal(foreign.report.reason, 'FOREIGN_OVERLAY_VISIBLE');
  assert.equal(foreign.report.observations, 1, 'foreign overlay blocks immediately');

  const handoffPage = fakePage([{ phase: 'HOTSEAT_HANDOFF', hotseatOverlayVisible: true, overlayText: 'Zmiana fotela' }]);
  const handoff = await waitForWorldReady(handoffPage, { timeoutMs: 100, pollMs: 10, stableForMs: 100 });
  assert.equal(handoff.report.reason, 'HOTSEAT_HANDOFF_OVERLAY_VISIBLE');
  assert.equal(handoff.report.observations, 1, 'hotseat overlay blocks immediately');

  const coveredPage = fakePage([{ ...ready, mapUncovered: false }]);
  const covered = await waitForWorldReady(coveredPage, { timeoutMs: 50, pollMs: 10, stableForMs: 100 });
  assert.equal(covered.report.reason, 'WORLD_READY_TIMEOUT');
  assert.equal(covered.report.lastObservedPhase.phase, 'MAP_NOT_STABLE_OR_INCOMPLETE');
  assert.equal(covered.report.lastObservedPhase.mapUncovered, false);

  const emptyTurnPage = fakePage([{ ...ready, turnText: '', turnValid: false }]);
  const emptyTurn = await waitForWorldReady(emptyTurnPage, { timeoutMs: 50, pollMs: 10, stableForMs: 100 });
  assert.equal(emptyTurn.report.reason, 'WORLD_READY_TIMEOUT');
  assert.equal(emptyTurn.report.lastObservedPhase.turnText, '');

  const unstablePage = fakePage([ready, { ...ready, turnText: 'Tura 2', turnValid: true }, ready]);
  const unstable = await waitForWorldReady(unstablePage, { timeoutMs: 55, pollMs: 10, stableForMs: 100 });
  assert.equal(unstable.report.reason, 'WORLD_READY_TIMEOUT', 'changing turn evidence never qualifies as stable');

  const stuckPage = {
    state: { closed: 0, clicks: 0 },
    evaluate() { return new Promise(() => {}); },
    async waitForTimeout() {},
    async close() { this.state.closed++; },
    async click() { this.state.clicks++; },
  };
  const stuck = await waitForWorldReady(stuckPage, { timeoutMs: 35, pollMs: 10, stableForMs: 100 });
  assert.equal(stuck.report.reason, 'WORLD_READY_TIMEOUT', 'page observation is bounded too');
  assert.equal(stuck.report.observationTimedOut, true);
  assert.equal(stuck.report.lastObservedPhase.phase, 'NO_OBSERVATION_BEFORE_TIMEOUT');
  assert.equal(stuckPage.state.clicks, 0);
  assert.equal(stuckPage.state.closed, 0);

  process.stdout.write(`${JSON.stringify({ taskKey: KEY, result: 'PASS_OFFLINE_WORLD_READY_GUARDS', hostUsed: false, browserLaunched: false, cases: [
    'generation-overlay-waits-then-stable-map', 'bounded-generation-timeout-returns-last-phase',
    'foreign-overlay-immediate-block', 'hotseat-overlay-immediate-block', 'covered-map-timeout',
    'empty-turn-timeout', 'unstable-turn-timeout', 'observation-timeout', 'no-click-or-close', 'bounded-options',
  ] }, null, 2)}\n`);
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
