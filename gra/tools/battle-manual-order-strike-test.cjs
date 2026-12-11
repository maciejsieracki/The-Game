'use strict';
/**
 * R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1 (krok 4).
 * Chromium run of the production BattleScene in TRYB RECZNY (_manualMode=true), based on the
 * manual-mode melee probe (battle-manual-melee-manual-mode-test.cjs). The player attacker gets an
 * attack order on the defender and is activated through the real manual branch. Every blow is
 * measured by the number of combat rolls it makes (_combatRng calls between _doAttack entry and its
 * completion). An ORDER blow that makes 0 rolls was swallowed: _manualOrderStrike marks the unit as
 * struck before _doAttack, and the ONE_STRIKE guard then returns without a blow.
 *
 * Assertions (GOAL): no swallowed order blow; the player probe strikes in >= 3 activations per seed.
 *
 * Usage:
 *   node tools/battle-manual-order-strike-test.cjs            (expects PASS on the fixed tree)
 *   MUTATE=swallow node tools/battle-manual-order-strike-test.cjs (test-side mutation: order blows
 *       forced to be swallowed by marking struckRound before the blow -> expects FAIL)
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');

const root = path.resolve(__dirname, '..');
const MUTATE = process.env.MUTATE || '';
const SEEDS = (process.env.SEEDS || '1,2').split(',').map(Number);
const TURNS = 8;
// LATCH=1 (domyslnie): zatrzask wzwarcia wrecz juz ustawiony (stan po pierwszym zderzeniu w bitwie), atakujacy stoi przy wrogu.
const LATCH = (process.env.LATCH || '1') === '1';
const evidenceDir = path.resolve(root, '..', 'dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1/evidence');

async function runSeed(browser, port, seed, mutate, errors, LATCH) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await page.goto(`http://127.0.0.1:${port}/tools/battle-manual-melee-browser-entry.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__meleeBrowserBattle?.ready === true, undefined, { timeout: 60000 });
    return await page.evaluate(async ({ seed, mutate, TURNS, LATCH }) => {
      const B = window.__meleeBrowserBattle;
      const s = B.scene;
      const events = [];
      s._manualMode = true;
      s._manualCommanderGate = false;
      s.started = true;
      s.finished = false;
      s._setSpeedIdx(9, { clamp: true });
      s.roundNo = 0;
      s.engaged = new Set();
      s._groupMeta.clear(); s._groups.clear();
      // Strona gracza bez grupy (jak w bitwie reczncej): _isUnitDoctrineAuto zwraca true dla jednostki bez grupy.
      for (const u of s.atk) { u.groupId = undefined; u.playerOrder = { type: 'none' }; }
      for (const [side, us] of [['def', s.def]]) {
        const gid = `manual-${side}`;
        s._groups.set(gid, new Set(us.map(u => u.bu.id)));
        s._groupMeta.set(gid, { doctrine: 'steady', autoPlay: true, formation: 'F1', attackDirection: 'front' });
        for (const u of us) { u.groupId = gid; u.playerOrder = { type: 'none' }; }
      }
      const meleeAtk = s.atk.find(u => !u.rangedBase && !u.mounted && !u.phalanx);
      const meleeDef = s.def.find(u => !u.rangedBase && !u.mounted && !u.phalanx);
      if (!meleeAtk || !meleeDef) throw new Error('Required melee probes missing');
      const laneR = Array.from({ length: 72 }, (_, i) => i + 3)
        .find(r => [10, 11, 12, 13].every(q => s.terrainMap.passable(q, r)));
      if (laneR === undefined) throw new Error('No passable lane for manual-mode probe');
      s.occByKey.clear();
      s._meleeLatched = LATCH;
      for (const [side, us] of [['atk', s.atk], ['def', s.def]]) us.forEach((u, i) => {
        u.bu.hp = u.bu.maxHp ?? u.bu.hp;
        u.dead = false; u.fadingOut = false; u.removed = false; u.routed = false;
        u.q = side === 'atk' ? (LATCH ? 12 : 10) : 13;
        u.r = (u === meleeAtk || u === meleeDef) ? laneR : 20 + i;
        u.acted = false;
        u.moveLeft = s._movementPointsFor(u.bu);
        u.group.position.set(u.q, 0, u.r); u.hpBarGroup.position.set(u.q, 2.5, u.r);
        s.occByKey.set(`${u.q},${u.r}`, u);
      });

      let rolls = 0;
      const rng0 = B.makeSeededCombatRng(seed);
      s._combatRng = mutate === 'miss' ? () => { rolls++; return 0.999; } : () => { rolls++; return rng0(); };

      const attack0 = s._doAttack;
      s._doAttack = function (a, d, done) {
        const isProbe = a.bu.id === meleeAtk.bu.id;
        const lockDepth = this._engagedLockDepth || 0;
        const rollsBefore = rolls;
        const entryStruck = a.struckRound === this.roundNo;
        const ev = { attackerId: a.bu.id, turn: this.roundNo, isProbe, entryStruck, lock: lockDepth > 0 };
        return attack0.call(this, a, d, () => {
          ev.rolls = rolls - rollsBefore;
          if (isProbe) events.push(ev);
          done();
        });
      };
      const lock0 = s._engagedLockStep;
      s._engagedLockStep = function (u, done) {
        this._engagedLockDepth = (this._engagedLockDepth || 0) + 1;
        try { return lock0.call(this, u, done); } finally { this._engagedLockDepth--; }
      };

      const turnsWithBlow = new Set();
      for (let turn = 1; turn <= TURNS; turn++) {
        s.roundNo = turn;
        if (mutate !== 'noorder' || turn === 0) meleeAtk.playerOrder = { type: 'attack', targetId: meleeDef.bu.id };
        meleeAtk.moveLeft = s._movementPointsFor(meleeAtk.bu);
        const before = rolls;
        await new Promise(resolve => s._activateUnit(meleeAtk, resolve));
        if (rolls > before) turnsWithBlow.add(turn);
      }
      return { seed, events, turnsWithBlow: [...turnsWithBlow], rolls, mutate: mutate || null };
    }, { seed, mutate, TURNS, LATCH });
  } finally {
    await page.close();
  }
}

async function main() {
  fs.mkdirSync(evidenceDir, { recursive: true });
  const server = await createServer({
    root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false },
  });
  let browser;
  const errors = [];
  const report = { mutate: MUTATE || null, latch: LATCH, seeds: [] };
  try {
    await server.listen();
    const port = server.httpServer.address().port;
    browser = await chromium.launch({
      headless: true, executablePath: (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium'),
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    for (const seed of SEEDS) {
      const r = await runSeed(browser, port, seed, MUTATE, errors, LATCH);
      const probeOrders = r.events.filter(e => !e.lock);
      const swallowed = probeOrders.filter(e => e.rolls === 0);
      report.seeds.push({ seed, orderBlows: probeOrders.length, swallowedOrderBlows: swallowed.length,
        strikeTurns: r.turnsWithBlow.length, totalRolls: r.rolls, events: r.events });
    }
    report.browserErrors = errors;
    fs.writeFileSync(path.join(evidenceDir, MUTATE ? `result-${MUTATE}.json` : 'result.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ mutate: report.mutate, seeds: report.seeds.map(x => ({ seed: x.seed, orderBlows: x.orderBlows,
      swallowedOrderBlows: x.swallowedOrderBlows, strikeTurns: x.strikeTurns, totalRolls: x.totalRolls })), errors }, null, 2));
    if (errors.length) throw new Error(`Chromium errors: ${JSON.stringify(errors)}`);
    const bad = report.seeds.filter(x => x.swallowedOrderBlows > 0 || x.strikeTurns < 3);
    if (bad.length) throw new Error(`Order strike swallowed or too few strike turns: ${JSON.stringify(bad.map(x => ({ seed: x.seed, swallowed: x.swallowedOrderBlows, strikeTurns: x.strikeTurns })))}`);
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
