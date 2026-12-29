'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const DIR = __dirname;
const pins = {
  'index.pinned.html': [21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  'main.pinned.ts': [3088749, '46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e'],
  'empireRecruitPanel.pinned.ts': [24158, 'ceb7b3d7e45241a0403929377fddede060a376a7babdac9a69c0f69dd2a313f2'],
  'empire-recruit-plan.pinned.ts': [11044, '96ea62fc9ae9fea75eba9ca5f05d724383d45279e722c32bf50b9155697e66d3'],
};
function readPinned(name) {
  const b = fs.readFileSync(path.join(DIR, name));
  const sha = crypto.createHash('sha256').update(b).digest('hex');
  assert.equal(b.length, pins[name][0], `${name} byte pin`);
  assert.equal(sha, pins[name][1], `${name} SHA-256 pin`);
  return b.toString('utf8');
}
function requiredMatch(source, regex, label) {
  const m = regex.exec(source);
  assert.ok(m, `pinned source extraction failed: ${label}`);
  return m;
}
const panel = readPinned('empireRecruitPanel.pinned.ts');
const plan = readPinned('empire-recruit-plan.pinned.ts');
readPinned('index.pinned.html');
readPinned('main.pinned.ts');

// Transpile only the original handler and exact pure planner functions by removing their TS signatures.
// Their function bodies are copied verbatim from the frozen source files above.
const handlerBody = requiredMatch(panel,
  /function orderAll\(root: HTMLElement\): void \{([\s\S]*?)\n\}/,
  'actual public go-all orderAll handler')[1];
const getDraftBody = requiredMatch(panel,
  /export function getEmpireRecruitDraft\(unitId: string\): number \{([\s\S]*?)\n\}/,
  'actual draft getter')[1];
const clampBody = requiredMatch(panel,
  /function clampQty\(n: number\): number \{([\s\S]*?)\n\}/,
  'actual quantity clamp')[1];
const toCountBody = requiredMatch(plan,
  /function toCount\(n: number\): number \{([\s\S]*?)\n\}/,
  'actual planner count helper')[1];
const plannerBody = requiredMatch(plan,
  /export function planEmpireRecruitment\([\s\S]*?\): RecruitPlan \{([\s\S]*?)\n\}/,
  'actual city assignment planner')[1];
const affordBody = requiredMatch(plan,
  /export function maxAffordableEmpireRecruits\([\s\S]*?\): RecruitAffordResult \{([\s\S]*?)\n\}/,
  'actual affordability calculation')[1];
const executeStart = plan.indexOf('export function executeEmpireRecruitment(');
assert.ok(executeStart >= 0, 'actual execution function');
const executeTail = plan.slice(executeStart);
const executeBody = requiredMatch(executeTail,
  /\): EmpireRecruitOutcome \{([\s\S]*?)\n\}\s*$/,
  'actual execution body')[1];
const jsPlannerBody = plannerBody
  .replace('const rejected: { cityId: string; reason: string }[]', 'const rejected')
  .replace('const pool: { c: RecruitCityInput; added: number; cap: number }[]', 'const pool')
  .replace('let best: (typeof pool)[number] | null', 'let best')
  .replace('const assignments = pool', 'const assignments = pool');
const jsExecuteBody = executeBody.replace('let candidates: RecruitCityInput[]', 'let candidates');
const jsAffordBody = affordBody
  .replace('let limiter: string | null', 'let limiter')
  .replace('const take = (n: number, why: string): void =>', 'const take = (n, why) =>');
const jsExecuteBodyClean = jsExecuteBody
  .replace('const none = (message: string): EmpireRecruitOutcome =>', 'const none = message =>')
  .replace('new Map<string, number>()', 'new Map()')
  .replace('new Set<string>()', 'new Set()')
  .replace('const perCity: RecruitAssignment[]', 'const perCity');

const plannerContext = {};
vm.runInNewContext([
  `function toCount(n) {${toCountBody}\n}`,
  `function planEmpireRecruitment(_typ, ilosc, miasta) {${jsPlannerBody}\n}`,
  `function maxAffordableEmpireRecruits(a) {${jsAffordBody}\n}`,
  `function executeEmpireRecruitment(args) {${jsExecuteBodyClean}\n}`,
  'globalThis.api = {planEmpireRecruitment, maxAffordableEmpireRecruits, executeEmpireRecruitment};',
].join('\n'), plannerContext, { filename: 'frozen-planner-functions.cjs' });
const api = plannerContext.api;

function runScenario(cityCount) {
  const unitId = 'Warrior';
  const goldPer = 10;
  const manpowerPer = 2;
  const cities = Array.from({ length: cityCount }, (_, i) => ({
    cityId: `c${String(i + 1).padStart(2, '0')}`,
    canRecruit: true,
    queuedOfType: 0,
    queueLength: 0,
  }));
  let gold = 3 * goldPer;
  let manpower = 3 * manpowerPer;
  const purchaseLog = [];
  const callLog = [];
  let renderCount = 0;
  const row = { id: unitId, label: unitId, capableCities: cityCount };
  const panelContext = {
    drafts: new Map(),
    panelCfg: null,
    lastMessage: '',
    getEmpireRecruitDraft(unit) { return this.drafts.get(unit) ?? 0; },
    clampQty(n) { return Number.isFinite(n) ? Math.min(999, Math.max(0, Math.round(n))) : 0; },
    liveHost(root) { return root; },
    render(root) { assert.equal(root, host); renderCount++; },
  };
const handlerBodyForContext = `function orderAll(root) {${handlerBody.replace('const failed: string[]', 'const failed')}\n}`;
  vm.createContext(panelContext);
  vm.runInContext([
    `function getEmpireRecruitDraft(unitId) { return drafts.get(unitId) ?? 0; }`,
    `function clampQty(n) { return Number.isFinite(n) ? Math.min(999, Math.max(0, Math.round(n))) : 0; }`,
    handlerBodyForContext,
  ].join('\n'), panelContext, { filename: 'frozen-panel-orderAll.cjs' });
  const host = { isConnected: true };
  panelContext.host = host;

  panelContext.panelCfg = {
    getRows: () => [row],
    onOrder(id, requested) {
      assert.equal(id, unitId);
      const affordable = api.maxAffordableEmpireRecruits({
        gold, unitGold: goldPer, manpower, unitManpower: manpowerPer,
      });
      const remainingCityInputs = cities.map(c => ({ ...c }));
      const before = {
        requested,
        gold,
        manpower,
        basketGold: requested * goldPer,
        basketManpower: requested * manpowerPer,
        queuedTotal: cities.reduce((sum, c) => sum + c.queuedOfType, 0),
        affordable: affordable.max,
      };
      const result = api.executeEmpireRecruitment({
        typLabel: unitId,
        ilosc: requested,
        miasta: remainingCityInputs,
        afford: affordable,
        purchase(cityId, count) {
          const city = cities.find(c => c.cityId === cityId);
          if (!city || gold < count * goldPer || manpower < count * manpowerPer) return false;
          gold -= count * goldPer;
          manpower -= count * manpowerPer;
          city.queuedOfType += count;
          city.queueLength += count;
          purchaseLog.push({ cityId, count, goldAfter: gold, manpowerAfter: manpower });
          return true;
        },
      });
      callLog.push({ before, accepted: result.accepted, perCity: result.perCity });
      return { message: result.message, changed: result.changed, accepted: result.accepted };
    },
  };

  panelContext.drafts.set(unitId, cityCount);
  vm.runInContext('orderAll(host);', panelContext, { filename: 'frozen-panel-orderAll-first.cjs' });
  assert.equal(panelContext.drafts.get(unitId), cityCount - 3, 'handler leaves only unaccepted draft');
  assert.equal(callLog[0].before.requested, cityCount);
  assert.equal(callLog[0].before.affordable, 3);
  assert.equal(callLog[0].accepted, 3);
  assert.equal(callLog[0].before.basketGold, cityCount * goldPer);
  assert.equal(callLog[0].before.basketManpower, cityCount * manpowerPer);
  assert.equal(gold, 0);
  assert.equal(manpower, 0);
  assert.equal(purchaseLog.length, 3);
  const firstCities = purchaseLog.map(x => x.cityId);
  assert.deepEqual(firstCities, ['c01', 'c02', 'c03']);

  // Simulate fresh live balances for the retained quantity; the handler's next invocation must submit
  // exactly that draft. The purchase callback sees updated queues and therefore selects untouched cities.
  gold = (cityCount - 3) * goldPer;
  manpower = (cityCount - 3) * manpowerPer;
  vm.runInContext('orderAll(host);', panelContext, { filename: 'frozen-panel-orderAll-retry.cjs' });
  assert.equal(callLog.length, 2);
  assert.equal(callLog[1].before.requested, cityCount - 3, 'retry is only remaining draft');
  assert.equal(callLog[1].before.queuedTotal, 3, 'retry sees refreshed queue snapshot');
  assert.equal(callLog[1].before.affordable, cityCount - 3, 'retry affordability is refreshed');
  assert.equal(callLog[1].before.basketGold, (cityCount - 3) * goldPer, 'retry basket gold refreshes');
  assert.equal(callLog[1].before.basketManpower, (cityCount - 3) * manpowerPer, 'retry basket manpower refreshes');
  assert.equal(callLog[1].accepted, cityCount - 3);
  assert.equal(panelContext.drafts.get(unitId), 0);
  assert.equal(purchaseLog.length, cityCount);
  assert.deepEqual(purchaseLog.slice(3).map(x => x.cityId), cities.slice(3).map(c => c.cityId));
  assert.equal(purchaseLog.slice(3).some(x => firstCities.includes(x.cityId)), false, 'initial 3 cities are not bought again');
  assert.equal(cities.reduce((sum, c) => sum + c.queuedOfType, 0), cityCount);
  assert.equal(renderCount, 2);
  return { cityCount, firstAccepted: 3, retryRequested: cityCount - 3,
    retryAccepted: callLog[1].accepted, firstCityIds: firstCities,
    retryCityIds: purchaseLog.slice(3).map(x => x.cityId), refreshed: callLog[1].before };
}

const results = [runScenario(12), runScenario(42)];
console.log(JSON.stringify({ ok: true, handler: 'actual orderAll() body extracted from pinned panel source',
  planner: 'actual planEmpireRecruitment/maxAffordableEmpireRecruits/executeEmpireRecruitment bodies extracted from pinned planner source',
  purchaseBoundary: 'deterministic offline simulator for purchaseRecruitmentUnit callback',
  scenarios: results, clicks: 0, browser: false, productMutation: false, workflow: 'STOP', p8: 'HOLD' }, null, 2));
