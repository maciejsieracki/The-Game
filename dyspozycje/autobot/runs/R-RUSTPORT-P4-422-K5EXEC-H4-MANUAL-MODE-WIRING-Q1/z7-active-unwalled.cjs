const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createInterface } = require('node:readline');
const { JSDOM } = require(process.env.CIV_JSDOM_MODULE ?? 'jsdom');

const [exe, frontend, scenario, js = join(frontend, 'main.js')] = process.argv.slice(2);
const child = spawn(exe, [scenario], { stdio: ['pipe', 'pipe', 'inherit'] });
const pending = [];
const seen = [];
const lines = createInterface({ input: child.stdout });
lines.on('line', (line) => {
  const { resolve, reject, request } = pending.shift();
  const message = JSON.parse(line);
  seen.push({ request, ...message });
  if (message.error) reject(message.error);
  else resolve(message.response);
});
child.on('close', (code) => {
  for (const { reject } of pending.splice(0)) reject(new Error(`bridge exit=${code}`));
});
let requestId = 0;
const bridge = (request) => new Promise((resolve, reject) => {
  pending.push({ resolve, reject, request });
  child.stdin.write(`${JSON.stringify(request)}\n`);
});
const command = (command) => bridge({ requestId: String(++requestId), contractVersion: 1, command });
const dom = new JSDOM(readFileSync(join(frontend, 'index.html'), 'utf8'), {
  runScripts: 'outside-only', url: 'http://localhost/',
});
const { window } = dom;
const find = (selector) => window.document.querySelector(selector);
const getState = () => window.__civPlayableSlice.getState();
window.HTMLCanvasElement.prototype.getContext = () => null;
window.__TAURI__ = {
  core: { invoke(name, payload) { assert.equal(name, 'engine_command'); return bridge(payload.request); } },
};
window.eval(readFileSync(js, 'utf8'));

async function waitFor(check) {
  for (let attempt = 0; attempt < 400; attempt++) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('timeout while waiting for the configured frontend');
}

async function select(x, y, id) {
  const cells = [...window.document.querySelectorAll('#game-map [role="gridcell"]')];
  cells.find((cell) => cell.querySelector('.tile-coord')?.textContent === `${x},${y}`).click();
  await waitFor(() => getState()?.selectedUnitId === id);
}

async function run() {
  const saved = await command({ kind: 'save_game' });
  const file = find('#load-game-file');
  const stale = JSON.parse(saved.saveGame);
  delete stale.playable.state.stores.buildingsByCity['900'];
  Object.defineProperty(file, 'files', { value: [{ text: async () => JSON.stringify(stale) }] });
  file.dispatchEvent(new window.Event('change', { bubbles: true }));
  await waitFor(() => getState()?.cities.some((city) => city.id === 900));

  const entry = find('#siege-entry');
  const start = find('#siege-start');
  await select(5, 3, 7002);
  assert.ok(getState().oblegane?.includes(900));
  assert.equal(getState().war?.rustDiplomacyState?.relations?.['1_101']?.status, 'wojna');
  assert.deepEqual(getState().stores?.buildingsByCity?.['900'] ?? [], []);
  assert.equal(getState().units.find((unit) => unit.id === 7002).movement, 0);
  const visible = !entry.hidden && !start.disabled;
  if (visible) {
    start.click();
    await waitFor(() => seen.some(({ request }) => request.command.kind === 'start_siege_storm'));
  } else {
    start.click();
    assert.ok(!seen.some(({ request }) => request.command.kind === 'start_siege_storm'));
    await assert.rejects(() => command({ kind: 'start_siege_storm', city_id: 900, unit_id: 7002 }),
      (error) => error.siegeBattle?.code === 'adapter' && /CityWithoutWall/.test(error.siegeBattle.detail));
  }
  const attempted = seen.find(({ request }) => request.command.kind === 'start_siege_storm');
  assert.equal(attempted.error?.siegeBattle?.code, 'adapter');
  assert.match(attempted.error.siegeBattle.detail, /CityWithoutWall/);
  assert.ok(find('#battle-panel').hidden);
  console.log(JSON.stringify({ case: 'active siege restored without a wall', offered: visible, anchor: 7002, error: attempted.error.siegeBattle, battleOpened: false }));
  assert.ok(entry.hidden && start.disabled, 'offered unwalled active siege');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  window.close();
  child.stdin.end();
});
