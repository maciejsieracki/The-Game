'use strict';

// Host-only evidence producer. Arm CDP Network listeners on one existing blank
// page before its first navigation; read bodies from CDP, never refetch URLs.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-PRODUCER/01';
const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

function digest(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }

function validateEvidence(records, pins = PINS) {
  const out = [];
  for (const pin of pins) {
    const matches = records.filter(record => record.name === pin.name);
    if (matches.length !== 1) return { ok: false, status: 'BLOCK', reason: matches.length ? `duplicate response for ${pin.name}` : `missing response for ${pin.name}`, files: out };
    const record = matches[0];
    if (!record.bytes || !record.sha256) return { ok: false, status: 'BLOCK', reason: `missing captured bytes for ${pin.name}`, files: out };
    if (record.bytes !== pin.bytes || record.sha256 !== pin.sha256) return { ok: false, status: 'BLOCK', reason: `captured bytes mismatch for ${pin.name}`, files: out };
    if (record.status !== 200 || record.fromServiceWorker) return { ok: false, status: 'BLOCK', reason: `response provenance/status rejected for ${pin.name}`, files: out };
    out.push({ name: pin.name, bytes: record.bytes, sha256: record.sha256, status: record.status, url: record.url, requestId: record.requestId });
  }
  return { ok: true, status: 'PASS', files: out };
}

function checkTargetBinding(targets, pages, expectedTargetId) {
  const targetMatches = targets.filter(t => t.type === 'page' && t.targetId === expectedTargetId && t.url === 'about:blank');
  const blankPages = pages.filter(p => p.url === 'about:blank');
  if (!expectedTargetId || targetMatches.length !== 1 || blankPages.length !== 1) {
    return { ok: false, reason: 'expected exactly one matching blank CDP page target and one Playwright page mapping' };
  }
  return { ok: true, targetId: expectedTargetId, page: blankPages[0] };
}

function nameFor(url, origin) {
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.origin !== origin) return null;
  return PINS.find(pin => parsed.pathname === `/${pin.name}`)?.name || null;
}

async function captureBeforeNavigation({ cdp, page, gameUrl, targetId, timeoutMs = 45000 }) {
  const origin = new URL(gameUrl).origin;
  const requests = new Map();
  const finished = new Map();
  let failure = null;
  let settle;
  const completion = new Promise(resolve => { settle = resolve; });
  const notify = () => {
    const allOne = PINS.every(pin => (finished.get(pin.name) || []).length >= 1);
    if (allOne || failure) settle();
  };
  const onResponse = event => {
    const name = nameFor(event.response.url, origin);
    if (!name) return;
    requests.set(event.requestId, {
      name, url: event.response.url, status: event.response.status,
      fromServiceWorker: Boolean(event.response.fromServiceWorker), requestId: event.requestId,
    });
  };
  const onFinished = async event => {
    const meta = requests.get(event.requestId);
    if (!meta) return;
    try {
      const body = await cdp.send('Network.getResponseBody', { requestId: event.requestId });
      const bytes = body.base64Encoded ? Buffer.from(body.body, 'base64') : Buffer.from(body.body, 'utf8');
      const record = { ...meta, bytes: bytes.length, sha256: digest(bytes) };
      finished.set(meta.name, [...(finished.get(meta.name) || []), record]);
      notify();
    } catch (error) {
      failure = `CDP body capture failed for ${meta.name}: ${error.message}`;
      notify();
    }
  };
  const onFailed = event => {
    if (requests.has(event.requestId)) {
      failure = `original response failed for ${requests.get(event.requestId).name}`;
      notify();
    }
  };
  cdp.on('Network.responseReceived', onResponse);
  cdp.on('Network.loadingFinished', onFinished);
  cdp.on('Network.loadingFailed', onFailed);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const timeout = setTimeout(() => { failure = 'timed out waiting for original responses'; notify(); }, timeoutMs);
  try {
    // The listener and Network domain are armed before the sole first navigation.
    await page.goto(gameUrl, { waitUntil: 'load', timeout: timeoutMs });
    await Promise.race([completion, new Promise(resolve => setTimeout(resolve, timeoutMs))]);
    // Let already-started duplicate requests finish so identical paths are rejected.
    await new Promise(resolve => setTimeout(resolve, 750));
    if (failure) return { ok: false, status: 'BLOCK', reason: failure, targetId };
    const records = [...finished.values()].flat();
    const result = validateEvidence(records);
    return { ...result, targetId };
  } finally {
    clearTimeout(timeout);
    cdp.off('Network.responseReceived', onResponse);
    cdp.off('Network.loadingFinished', onFinished);
    cdp.off('Network.loadingFailed', onFailed);
  }
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must be held' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (!env.C22_CDP_ENDPOINT || !env.C22_EXPECTED_TARGET_ID) return { ok: false, reason: 'CDP endpoint and expected target id are required' };
  if (!env.C22_GAME_URL) return { ok: false, reason: 'game URL is required' };
  const url = new URL(env.C22_GAME_URL);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return { ok: false, reason: 'game URL must be loopback' };
  return { ok: true };
}

async function hostRun(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', reason: guard.reason, chromeLaunched: false };
  let browser;
  let client;
  try {
    const pw = require(env.C22_PLAYWRIGHT_MODULE || 'playwright-core');
    browser = await pw.chromium.connectOverCDP(env.C22_CDP_ENDPOINT);
    client = await browser.newBrowserCDPSession();
    const { targetInfos } = await client.send('Target.getTargets');
    const pages = browser.contexts().flatMap(context => context.pages()).map(page => ({ url: page.url(), page }));
    const binding = checkTargetBinding(targetInfos, pages, env.C22_EXPECTED_TARGET_ID);
    if (!binding.ok) return { taskKey: TASK_KEY, result: 'BLOCK', reason: binding.reason, chromeLaunched: false };
    const cdp = await binding.page.context().newCDPSession(binding.page);
    try {
      const evidence = await captureBeforeNavigation({ cdp, page: binding.page, gameUrl: env.C22_GAME_URL, targetId: binding.targetId });
      const runDir = path.resolve(__dirname, 'runs', `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(4).toString('hex')}`);
      fs.mkdirSync(runDir, { recursive: false });
      const report = { taskKey: TASK_KEY, createdUtc: new Date().toISOString(), disposableCopyId: env.C22_DISPOSABLE_COPY_ID, result: evidence.ok ? 'PASS' : 'BLOCK', chromeLaunched: false, refetched: false, evidence };
      fs.writeFileSync(path.join(runDir, 'observation.json'), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
      return report;
    } finally {
      await cdp.detach();
    }
  } catch (error) {
    return { taskKey: TASK_KEY, result: 'BLOCK', reason: error.message, chromeLaunched: false };
  } finally {
    if (client) await client.detach().catch(() => {});
    // Never close the attached shared Chrome browser.
  }
}

if (require.main === module) {
  (async () => {
    if (process.argv.includes('--contract-check')) {
      const result = validateEvidence([], PINS);
      process.stdout.write(`${JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', expectedFiles: PINS, negativeMissingResponse: result.reason, chromeLaunched: false }, null, 2)}\n`);
      process.exitCode = 0;
      return;
    }
    if (!process.argv.includes('--host-run')) throw new Error('use --contract-check or --host-run');
    const report = await hostRun();
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    process.exitCode = report.result === 'PASS' ? 0 : 2;
  })().catch(error => { process.stderr.write(`${error.message}\n`, () => process.exit(2)); });
}

module.exports = { PINS, captureBeforeNavigation, checkTargetBinding, hostRun, nameFor, preflight, validateEvidence };
