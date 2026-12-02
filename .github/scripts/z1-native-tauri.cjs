'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdir, writeFile } = require('node:fs/promises');
const { createServer } = require('node:net');
const { join } = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright-core');

const [exe, fixture, output, profile] = process.argv.slice(2);
const trace = [];

async function waitFor(read, description, timeout = 25_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await read();
    if (value) return value;
    await delay(50);
  }
  throw new Error(`Timed out: ${description}`);
}

async function unusedPort() {
  const listener = createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject).listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

function recordIpc(page) {
  page.on('response', async (response) => {
    const request = response.request();
    const url = new URL(request.url());
    if (request.method() !== 'POST' || url.hostname !== 'ipc.localhost' ||
        url.pathname !== '/engine_command') return;
    const entry = { method: request.method(), url: url.href, status: response.status() };
    trace.push(entry);
    try {
      const { request: payload } = request.postDataJSON();
      const { requestId, command } = payload;
      entry.requestId = requestId;
      entry.kind = command.kind;
      entry.action = command.control?.action;
      entry.orders = command.control?.orders;
      const body = await response.json();
      const battle = body.siegeBattle;
      entry.result = {
        requestId: body.requestId,
        error: body.code,
        phase: battle?.phase,
        units: battle?.units,
        poses: battle?.frame?.units,
        manual: battle?.manual,
      };
    } catch (error) {
      entry.captureError = error.message;
    }
  });
}

function reply(kind, action, check = () => true) {
  return waitFor(() => trace.find((entry) => entry.kind === kind && entry.action === action &&
    entry.status === 200 && entry.requestId && entry.result?.requestId === entry.requestId &&
    !entry.result.error && check(entry.result)),
  `native engine_command reply: ${kind}${action ? `.${action}` : ''}`);
}

async function test(page) {
  assert.match(new URL(page.url()).hostname, /^tauri\.localhost$/);
  await page.waitForFunction(() => typeof window.__TAURI__?.core?.invoke === 'function');
  recordIpc(page);
  await page.locator('#load-game-file').setInputFiles(fixture);
  await reply('load_game');
  await page.waitForFunction(() => window.__civPlayableSlice.getState()?.cities.some((city) => city.id === 900));
  const coord = page.locator('#game-map .tile-coord').filter({ hasText: /^5,3$/ });
  await coord.click();
  await page.waitForFunction(() => window.__civPlayableSlice.getState()?.selectedUnitId === 7001);
  await page.locator('#siege-city').selectOption('900');
  await page.locator('#siege-start').click();
  const start = await reply('start_siege_storm');
  assert.equal(start.result.phase, 'running');
  assert.equal(start.result.manual?.commanderAvailable, true);
  assert.equal(start.result.manual?.awaitingOrders, true);
  const unit = start.result.units.find((row) => String(row.unitId) === '7004');
  const battleId = unit.battleId;
  const initialPose = start.result.poses.find(({ id }) => id === battleId);

  await page.locator('#battle-unit').selectOption(String(battleId));
  await page.locator('#battle-order-type').selectOption('attack_move');
  await page.locator('#battle-col').fill('40');
  await page.locator('#battle-row').fill('65');
  await page.locator('#battle-order button[data-deferred="true"]').click();
  await reply('control_siege_battle', 'submit', (result) =>
    result.manual?.queuedUnitIds?.includes(battleId));
  await page.locator('#battle-execute').click();
  await reply('control_siege_battle', 'execute_queued', (result) => result.manual?.queueActive);
  const done = await reply('step_siege_battle', undefined, (result) =>
    !result.manual?.queueActive && !result.manual?.busy && result.manual?.refreshCount > 0 &&
    result.manual?.units.some((row) => row.battleId === battleId && row.acted));
  const finalPose = done.result.poses.find(({ id }) => id === battleId);
  assert.ok(initialPose && finalPose, 'moving unit must appear in both native frames');
  assert.notDeepEqual([finalPose.col, finalPose.row], [initialPose.col, initialPose.row],
    'native unit must change tile after execution');
  await page.screenshot({ path: join(output, 'manual-order-completed.png') });

  await page.locator('#battle-skip').click();
  await reply('skip_siege_battle', undefined, (result) => result.phase === 'finished');
  await page.locator('#battle-finish').click();
  await reply('finish_siege_battle', undefined, (result) => result.phase === 'applied');
  await page.locator('#battle-panel').waitFor({ state: 'hidden' });
}

async function main() {
  assert.equal(process.platform, 'win32');
  await mkdir(output, { recursive: true });
  const port = await unusedPort();
  const app = spawn(exe, [], {
    windowsHide: false,
    env: { ...process.env, WEBVIEW2_USER_DATA_FOLDER: profile,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --remote-debugging-address=127.0.0.1` },
    stdio: 'ignore',
  });
  let spawnError;
  app.on('error', (error) => { spawnError = error; });
  let browser;
  let page;
  let outcome = 'FAIL';
  try {
    const endpoint = `http://127.0.0.1:${port}`;
    await waitFor(async () => {
      if (spawnError) throw spawnError;
      if (app.exitCode !== null) throw new Error(`Tauri exited before WebView2 was ready: ${app.exitCode}`);
      return fetch(`${endpoint}/json/version`, { signal: AbortSignal.timeout(1000) })
        .then((response) => response.ok).catch(() => false);
    }, 'native WebView2 DevTools endpoint', 40_000);
    browser = await chromium.connectOverCDP(endpoint);
    page = await waitFor(() => browser.contexts().flatMap((context) => context.pages())
      .find((candidate) => /^https?:\/\/tauri\.localhost(?:\/|$)/.test(candidate.url())),
    'production Tauri document');
    await test(page);
    outcome = 'PASS';
    console.log(`Z1 PASS: native Tauri process ${app.pid}; ${trace.length} engine_command responses`);
  } catch (error) {
    if (page) await page.screenshot({ path: join(output, 'failure.png'), timeout: 5000 }).catch(() => {});
    await writeFile(join(output, 'failure.txt'), error.stack);
    throw error;
  } finally {
    await writeFile(join(output, 'native-ipc.json'), JSON.stringify({ outcome, appPid: app.pid, trace }, null, 2));
    if (browser) await browser.close().catch(() => {});
    if (app.exitCode === null) app.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
