'use strict';

// Future host-only integration: live producer capture -> adapter gate ->
// existing public handoff path, all within one existing Chrome/CDP session.
// This module never launches Chrome. Offline checks do not attach to it.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const producerPath = path.resolve(__dirname, '../G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01/producer.cjs');
const adapterPath = path.resolve(__dirname, '../G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01/adapter.cjs');
const producer = require(producerPath);
const adapter = require(adapterPath);

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-ADAPTER-BRIDGE/01';
const EXPECTED_OBJECTIVE = 'LIVE_LOADED_BYTES_THEN_EXISTING_7884_HANDOFF_TO_PUBLIC_INBOX';
const INPUT_PINS = [
  { file: producerPath, sha256: '5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503' },
  { file: adapterPath, sha256: '8c7317372f3f5307524bc47851f428c3e90b29a1ca2c4ac6f7a53c9a3c719ba2' },
];

function digest(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function verifyInputSources() {
  return INPUT_PINS.map(pin => {
    const bytes = fs.readFileSync(pin.file);
    const actual = { path: pin.file, bytes: bytes.length, sha256: digest(bytes) };
    if (actual.sha256 !== pin.sha256) throw new Error(`BLOCK: source input SHA mismatch: ${pin.file}`);
    return actual;
  });
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held' };
  if (env.C22_BRIDGE_OBJECTIVE !== EXPECTED_OBJECTIVE) return { ok: false, reason: 'bridge objective changed or was not explicitly pinned' };
  if (!env.C22_CDP_ENDPOINT || !env.C22_EXPECTED_TARGET_ID) return { ok: false, reason: 'CDP endpoint and one exact expected page target id are required' };
  if (!env.C22_PRODUCER_COPY_ID || !env.C22_ADAPTER_COPY_ID || env.C22_PRODUCER_COPY_ID !== env.C22_ADAPTER_COPY_ID) {
    return { ok: false, reason: 'producer and adapter disposable-copy IDs must match' };
  }
  if (!env.C22_GAME_URL || !['127.0.0.1', 'localhost'].includes(new URL(env.C22_GAME_URL).hostname)) {
    return { ok: false, reason: 'game URL must be a loopback URL' };
  }
  if (!env.C22_EXPECTED_PREVIOUS_LABEL || !env.C22_EXPECTED_RECIPIENT_LABEL ||
      adapter.same(env.C22_EXPECTED_PREVIOUS_LABEL, env.C22_EXPECTED_RECIPIENT_LABEL)) {
    return { ok: false, reason: 'distinct expected previous and recipient labels are required' };
  }
  return { ok: true };
}

function gateLoadedEvidence({ objective, evidence, expectedTargetId, actualTargetId,
  producerCopyId, adapterCopyId, expectedUrl, actualUrl }) {
  if (objective !== EXPECTED_OBJECTIVE) return { ok: false, reason: 'objective substitution rejected' };
  if (!expectedTargetId || actualTargetId !== expectedTargetId || evidence?.targetId !== expectedTargetId) {
    return { ok: false, reason: 'producer and adapter target identity mismatch' };
  }
  if (!producerCopyId || producerCopyId !== adapterCopyId) return { ok: false, reason: 'producer and adapter disposable-copy identity mismatch' };
  if (!expectedUrl || actualUrl !== expectedUrl) return { ok: false, reason: 'page URL changed between producer and adapter' };
  if (!evidence || evidence.ok !== true || evidence.status !== 'PASS') return { ok: false, reason: 'live producer evidence is not PASS' };
  const producerCheck = producer.validateEvidence(evidence.files || []);
  if (!producerCheck.ok) return { ok: false, reason: `producer four-file verification failed: ${producerCheck.reason}` };
  const adapterCheck = adapter.compareServedBuild(producerCheck.files);
  if (!adapterCheck.ok || adapterCheck.files.length !== 4) return { ok: false, reason: 'adapter rejected missing or mismatching one of four SHA pins' };
  return { ok: true, files: adapterCheck.files, targetId: expectedTargetId, url: expectedUrl, disposableCopyId: producerCopyId };
}

async function uniqueEnabledVisible(locator, label) {
  const found = await adapter.uniqueVisibleLocator(locator, label);
  if (!found.ok) return found;
  if (!(await locator.isEnabled())) return { ok: false, reason: `${label} is disabled` };
  if ((await locator.getAttribute('aria-disabled')) === 'true') return { ok: false, reason: `${label} is aria-disabled` };
  return found;
}

async function recheckTarget(client, page, targetId, expectedUrl) {
  const { targetInfos } = await client.send('Target.getTargets');
  const matches = targetInfos.filter(target => target.type === 'page' && target.targetId === targetId);
  return matches.length === 1 && matches[0].url === expectedUrl && page.url() === expectedUrl;
}

async function runOneHostSession(env = process.env) {
  const gate = preflight(env);
  if (!gate.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: gate.reason, chromeLaunched: false, turnHandoffAttempted: false };
  const sources = verifyInputSources();
  let browser;
  let client;
  let cdp;
  let handoffAttempted = false;
  const bridgeSessionId = crypto.randomUUID();
  try {
    const moduleRef = env.C22_PLAYWRIGHT_MODULE || 'playwright-core';
    const pw = require(require.resolve(moduleRef));
    const pkgPath = path.join(path.dirname(require.resolve(moduleRef)), 'package.json');
    const pwVersion = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
    if (pwVersion !== '1.56.1') throw new Error(`BLOCK: Playwright version ${pwVersion}; expected 1.56.1`);
    browser = await pw.chromium.connectOverCDP(env.C22_CDP_ENDPOINT, { timeout: 15000 });
    client = await browser.newBrowserCDPSession();
    const firstTargets = await client.send('Target.getTargets');
    const pages = browser.contexts().flatMap(context => context.pages()).map(page => ({ url: page.url(), page }));
    const binding = producer.checkTargetBinding(firstTargets.targetInfos, pages, env.C22_EXPECTED_TARGET_ID);
    if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
    const page = binding.page.page;
    const initialUrl = page.url();
    if (initialUrl !== 'about:blank') throw new Error('BLOCK: producer requires the exact fresh blank page target');
    cdp = await page.context().newCDPSession(page);

    // This is a new live producer operation. No prior 7956 output is read or replayed.
    const producerEvidence = await producer.captureBeforeNavigation({
      cdp, page, gameUrl: env.C22_GAME_URL, targetId: env.C22_EXPECTED_TARGET_ID,
    });
    const currentTarget = await client.send('Target.getTargets');
    const gateResult = gateLoadedEvidence({
      objective: env.C22_BRIDGE_OBJECTIVE,
      evidence: producerEvidence,
      expectedTargetId: env.C22_EXPECTED_TARGET_ID,
      actualTargetId: currentTarget.targetInfos.find(target => target.targetId === env.C22_EXPECTED_TARGET_ID)?.targetId,
      producerCopyId: env.C22_PRODUCER_COPY_ID,
      adapterCopyId: env.C22_ADAPTER_COPY_ID,
      expectedUrl: env.C22_GAME_URL,
      actualUrl: page.url(),
    });
    if (!gateResult.ok) throw new Error(`BLOCK before turn handoff: ${gateResult.reason}`);
    if (!(await recheckTarget(client, page, gateResult.targetId, gateResult.url))) {
      throw new Error('BLOCK before turn handoff: target or URL changed after four-SHA gate');
    }
    if (await page.locator('.hot-seat-handoff-overlay').count() || await page.locator('.civ-ihd-overlay').count()) {
      throw new Error('BLOCK before turn handoff: page already contains a handoff or inbox; no replay/continuation');
    }

    // Revalidate the objective and same target immediately before the existing adapter action.
    if (env.C22_BRIDGE_OBJECTIVE !== EXPECTED_OBJECTIVE || !(await recheckTarget(client, page, gateResult.targetId, gateResult.url))) {
      throw new Error('BLOCK before turn handoff: objective or target changed');
    }
    const endTurnResult = await uniqueEnabledVisible(page.locator('button.end-turn[data-end]'), 'normal public end-turn control');
    if (!endTurnResult.ok) throw new Error(`BLOCK before turn handoff: ${endTurnResult.reason}`);
    handoffAttempted = true;
    await endTurnResult.locator.click();

    const overlayLocator = page.locator('.hot-seat-handoff-overlay');
    await overlayLocator.waitFor({ state: 'visible', timeout: Number(env.C22_HANDOFF_TIMEOUT_MS || 90000) });
    const overlay = await adapter.uniqueVisibleLocator(overlayLocator, 'public hotseat handoff overlay');
    if (!overlay.ok) throw new Error(`BLOCK: ${overlay.reason}`);
    const from = await adapter.uniqueVisibleLocator(overlay.locator.locator('.hsh-from'), 'public previous-seat heading');
    const to = await adapter.uniqueVisibleLocator(overlay.locator.locator('.hsh-to'), 'public recipient heading');
    if (!from.ok || !to.ok) throw new Error(`BLOCK: ${(!from.ok ? from : to).reason}`);
    const fromText = (await from.locator.textContent() || '').trim();
    const toText = (await to.locator.textContent() || '').trim();
    const io = {
      readHandoff: async () => ({ fromText, toText }),
      continueHandoff: async () => {
        const button = await uniqueEnabledVisible(overlay.locator.locator('button.hsh-btn'), 'public handoff Continue button');
        if (!button.ok) throw new Error(`BLOCK: ${button.reason}`);
        await button.locator.click();
      },
      handoffOverlayHidden: async () => (await page.locator('.hot-seat-handoff-overlay').count()) === 0,
      inboxButtonVisible: async () => (await uniqueEnabledVisible(page.locator('button.tb.inter-human[data-act="interhuman"]'), 'public inbox button')).ok,
      openInbox: async () => {
        const button = await uniqueEnabledVisible(page.locator('button.tb.inter-human[data-act="interhuman"]'), 'public inbox button at click');
        if (!button.ok) throw new Error(`BLOCK: ${button.reason}`);
        await button.locator.click();
        await page.locator('.civ-ihd-overlay').waitFor({ state: 'visible', timeout: 10000 });
      },
    };
    const handoff = await adapter.runHandoffToInbox(io, {
      previousSeat: env.C22_EXPECTED_PREVIOUS_LABEL,
      recipientSeat: env.C22_EXPECTED_RECIPIENT_LABEL,
    });
    return {
      taskKey: TASK_KEY, result: handoff.openedInbox ? 'PASS' : handoff.status,
      bridgeSessionId, oneCdpConnection: true, chromeLaunched: false,
      producerEvidenceWasLiveAndInMemory: true, consumedPriorProducerRuns: false,
      sourceInputs: sources, loadedFiles: gateResult.files,
      targetId: gateResult.targetId, url: gateResult.url,
      disposableCopyId: gateResult.disposableCopyId,
      turnHandoffAttempted: handoffAttempted, handoff,
    };
  } catch (error) {
    return {
      taskKey: TASK_KEY, result: 'BLOCK', bridgeSessionId, oneCdpConnection: Boolean(browser),
      chromeLaunched: false, turnHandoffAttempted: handoffAttempted,
      reason: error.message, sourceInputs: sources,
    };
  } finally {
    if (cdp) await cdp.detach().catch(() => {});
    if (client) await client.detach().catch(() => {});
    // Do not call browser.close(): this is an attached shared Chrome process.
  }
}

if (require.main === module) {
  if (process.argv.includes('--contract-check')) {
    const inputs = verifyInputSources();
    process.stdout.write(`${JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false,
      objective: EXPECTED_OBJECTIVE, sourceInputs: inputs, fourBuildPins: producer.PINS }, null, 2)}\n`);
  } else if (process.argv.includes('--host-run')) {
    runOneHostSession().then(result => {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      if (result.result !== 'PASS') process.exitCode = 2;
    }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  } else {
    process.stderr.write('usage: node bridge.cjs --contract-check | --host-run\n');
    process.exitCode = 2;
  }
}

module.exports = { EXPECTED_OBJECTIVE, gateLoadedEvidence, preflight, runOneHostSession, verifyInputSources };
