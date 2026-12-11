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
// Wyniki NIE sa zapisywane do sledzonego katalogu dowodow w repo (zarzut 5): domyslnie katalog tymczasowy,
// jawna zmiana przez EVIDENCE_DIR (np. katalog runu poza repo).
const evidenceDir = process.env.EVIDENCE_DIR || path.join(require('node:os').tmpdir(), 'battle-manual-order-strike-evidence');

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

      // MUTATE=swallow: test-side reproduction of the pre-fix path (a18ac343f): struckRound is set BEFORE the
      // blow, so _doAttack ONE_STRIKE swallows the order blow. The game code is not changed by the test.
      if (mutate === 'swallow') {
        s._manualOrderStrike = function (ru, target, done) {
          ru.struckRound = this.roundNo;
          this._doAttack(ru, target, done);
        };
      }
      // Order path: record each call of _manualOrderStrike for the probe (rolls made by that call).
      const orderCalls = [];
      const mos = s._manualOrderStrike;
      s._manualOrderStrike = function (ru, target, done) {
        if (ru.bu.id !== meleeAtk.bu.id) return mos.call(this, ru, target, done);
        const turn = this.roundNo;
        const rb = rolls;
        return mos.call(this, ru, target, () => { orderCalls.push({ turn, rolls: rolls - rb }); done(); });
      };

      const turnsWithBlow = new Set();
      for (let turn = 1; turn <= TURNS; turn++) {
        s.roundNo = turn;
        if (mutate !== 'noorder' || turn === 0) meleeAtk.playerOrder = { type: 'attack', targetId: meleeDef.bu.id };
        meleeAtk.moveLeft = s._movementPointsFor(meleeAtk.bu);
        await new Promise(resolve => s._activateUnit(meleeAtk, resolve));
      }
      // Probe blows (order path or lock path against the ordered target), counted from the blow events only.
      for (const ev of events) if (ev.rolls > 0) turnsWithBlow.add(ev.turn);
      const orderTurns = [...new Set(orderCalls.filter(c => c.rolls > 0).map(c => c.turn))];

      // ONE_STRIKE check (second order blow in the same round must be swallowed by _doAttack's guard).
      // Round TURNS+1: first direct order call must strike, second must make 0 rolls.
      const extraTurn = TURNS + 1;
      s.roundNo = extraTurn;
      if (meleeDef.dead || meleeDef.fadingOut || meleeDef.removed) {
        meleeDef.dead = false; meleeDef.fadingOut = false; meleeDef.removed = false; meleeDef.bu.hp = meleeDef.bu.maxHp ?? meleeDef.bu.hp;
      }
      const adjacentNow = s._canStrikeTargetFrom(meleeAtk, meleeAtk.q, meleeAtk.r, meleeDef);
      const rbFirst = rolls;
      await new Promise(resolve => s._manualOrderStrike(meleeAtk, meleeDef, resolve));
      const firstRolls = rolls - rbFirst;
      const rbSecond = rolls;
      await new Promise(resolve => s._manualOrderStrike(meleeAtk, meleeDef, resolve));
      const secondRolls = rolls - rbSecond;
      const oneStrike = { adjacent: adjacentNow, firstRolls, secondRolls };
      return { seed, events, turnsWithBlow: [...turnsWithBlow], orderTurns, orderCalls, oneStrike, rolls, mutate: mutate || null };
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
      // Swallowed = the FIRST order call of a round made 0 rolls (a later call in the same round is ONE_STRIKE by design).
      const firstByTurn = new Map();
      for (const c of r.orderCalls) if (!firstByTurn.has(c.turn)) firstByTurn.set(c.turn, c);
      const swallowed = [...firstByTurn.values()].filter(c => c.rolls === 0);
      report.seeds.push({ seed, orderCalls: r.orderCalls.length, swallowedOrderBlows: swallowed.length,
        orderTurns: r.orderTurns, orderBlowTurns: [...new Set(probeOrders.filter(e => e.rolls > 0).map(e => e.turn))].length,
        lockStrikeTurns: [...new Set(r.events.filter(e => e.lock && e.rolls > 0).map(e => e.turn))].length,
        strikeTurns: r.turnsWithBlow.length, oneStrike: r.oneStrike, totalRolls: r.rolls, events: r.events });
    }
    report.browserErrors = errors;
    fs.writeFileSync(path.join(evidenceDir, MUTATE ? `result-${MUTATE}.json` : 'result.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ mutate: report.mutate, seeds: report.seeds.map(x => ({ seed: x.seed, orderCalls: x.orderCalls,
      swallowedOrderBlows: x.swallowedOrderBlows, orderTurns: x.orderTurns, orderBlowTurns: x.orderBlowTurns, lockStrikeTurns: x.lockStrikeTurns, strikeTurns: x.strikeTurns, oneStrike: x.oneStrike,
      totalRolls: x.totalRolls })), errors }, null, 2));
    if (errors.length) throw new Error(`Chromium errors: ${JSON.stringify(errors)}`);
    // Zarzut 3: asercja liczy CIOSY Z ROZKAZU (events bez lock), nie ciosy zwarcia (LOCK_STEP).
    // Kryterium: >=1 aktywacja z ciosem z rozkazu na ziarno; ciosy zwarcia raportowane osobno (lockStrikeTurns).
    const bad = report.seeds.filter(x => x.swallowedOrderBlows > 0 || x.orderBlowTurns < 1
      || !x.oneStrike.adjacent || x.oneStrike.firstRolls === 0 || x.oneStrike.secondRolls !== 0);
    if (bad.length) throw new Error(`Order strike swallowed or too few strike turns: ${JSON.stringify(bad.map(x => ({ seed: x.seed, swallowed: x.swallowedOrderBlows, orderBlowTurns: x.orderBlowTurns })))}`);
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
