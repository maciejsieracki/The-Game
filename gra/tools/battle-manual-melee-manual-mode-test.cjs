'use strict';
/**
 * R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1 (GOAL 2/3/4).
 * Chromium run of the production BattleScene in TRYB RECZNY (_manualMode=true).
 * The attacker melee probe receives a player order (playerOrder = attack on the
 * defender melee probe) and is activated through the real manual branch
 * (_activateUnit -> _performPlayerOrder -> _doAttack). The test asserts that the
 * HP loss on the defender comes from that player order (attack-start event with
 * the player unit as attacker, doctrine 'manual'), not from AUTO doctrine.
 *
 * Usage:
 *   node tools/battle-manual-melee-manual-mode-test.cjs            (expects PASS)
 *   MUTATE=miss  node tools/battle-manual-melee-manual-mode-test.cjs (every blow misses -> expects FAIL)
 *   MUTATE=noorder node tools/battle-manual-melee-manual-mode-test.cjs (no player order -> expects FAIL)
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');

const root = path.resolve(__dirname, '..');
const MUTATE = process.env.MUTATE || '';
const evidenceDir = path.resolve(root, '..', 'dyspozycje/autobot/runs/R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1/evidence-manual-mode');

async function main() {
  fs.mkdirSync(evidenceDir, { recursive: true });
  const server = await createServer({
    root,
    configFile: path.join(root, 'vite.config.ts'),
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false },
  });
  let browser;
  const errors = [];
  try {
    await server.listen();
    const address = server.httpServer.address();
    browser = await chromium.launch({
      headless: true, executablePath: (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium'),
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('requestfailed', r => errors.push(`requestfailed:${r.url()}:${r.failure()?.errorText}`));
    await page.goto(`http://127.0.0.1:${address.port}/tools/battle-manual-melee-browser-entry.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__meleeBrowserBattle?.ready === true, undefined, { timeout: 60000 });

    const result = await page.evaluate(async (mutate) => {
      const B = window.__meleeBrowserBattle;
      const s = B.scene;
      const events = [];
      const seed = B.COMBAT_RNG_SEED;
      const hitPcts = new Set();

      // Manual mode: player (atk) units act only on their orders; AI (def) keeps doctrine.
      s._manualMode = true;
      s._manualCommanderGate = false;
      s.started = true;
      s.finished = false;
      s._setSpeedIdx(7, { clamp: true });
      s.roundNo = 0;
      s.engaged = new Set();
      s._groupMeta.clear(); s._groups.clear();
      for (const [side, us] of [['atk', s.atk], ['def', s.def]]) {
        const gid = `manual-${side}`;
        s._groups.set(gid, new Set(us.map(u => u.bu.id)));
        // Player side has no doctrine in manual mode; the AI side keeps its steady doctrine.
        s._groupMeta.set(gid, { doctrine: side === 'atk' ? 'manual' : 'steady', autoPlay: true, formation: 'F1', attackDirection: 'front' });
        for (const u of us) { u.groupId = gid; u.playerOrder = { type: 'none' }; }
      }

      // Place the 28v28 roster exactly like the browser regression, then pick probes.
      const meleeAtk = s.atk.find(u => !u.rangedBase && !u.mounted && !u.phalanx);
      const meleeDef = s.def.find(u => !u.rangedBase && !u.mounted && !u.phalanx);
      if (!meleeAtk || !meleeDef) throw new Error('Required melee probes missing');
      const laneR = Array.from({ length: 72 }, (_, i) => i + 3)
        .find(r => [10, 11, 12, 13].every(q => s.terrainMap.passable(q, r)));
      if (laneR === undefined) throw new Error('No passable lane for manual-mode probe');
      s.occByKey.clear();
      for (const [side, us] of [['atk', s.atk], ['def', s.def]]) us.forEach((u, i) => {
        u.bu.hp = u.bu.maxHp ?? u.bu.hp;
        u.dead = false; u.fadingOut = false; u.removed = false; u.routed = false;
        u.q = side === 'atk' ? 10 : 13;
        u.r = (u === meleeAtk || u === meleeDef) ? laneR : 20 + i;
        u.acted = false;
        u.moveLeft = s._movementPointsFor(u.bu);
        u.group.position.set(u.q, 0, u.r); u.hpBarGroup.position.set(u.q, 2.5, u.r);
        s.occByKey.set(`${u.q},${u.r}`, u);
      });

      // Player order for the attacker probe (rozkaz ataku gracza na obronce).
      if (mutate !== 'noorder') meleeAtk.playerOrder = { type: 'attack', targetId: meleeDef.bu.id };

      // Attribution. In manual mode the player side runs no doctrine, so an attack by the
      // player probe with doctrine 'manual' is a player-order blow. Engagement counter-strikes
      // (_engagedLockStep, the locked unit hitting its binder) are excluded by a depth flag.
      const lock0 = s._engagedLockStep;
      let lockDepth = 0;
      s._engagedLockStep = function (u, done) {
        lockDepth++;
        try { return lock0.call(this, u, done); } finally { lockDepth--; }
      };
      const attack0 = s._doAttack;
      s._doAttack = function (a, d, done) {
        const event = { type: 'attack-start', lockCounter: lockDepth > 0, doctrine: this._effectiveMetaForUnit(a).doctrine,
          attackerId: a.bu.id, targetId: d.bu.id, hpBefore: d.bu.hp, distance: Math.abs(a.q - d.q) + Math.abs(a.r - d.r) };
        events.push(event);
        return attack0.call(this, a, d, () => { events.push({ ...event, type: 'attack-complete', hpAfter: d.bu.hp }); done(); });
      };
      const logStart = s.log.length;
      if (mutate === 'miss') s._combatRng = () => 0.999; // test-side mutation: every blow misses
      else s._combatRng = B.makeSeededCombatRng(seed);

      for (let turn = 1; turn <= 8; turn++) {
        s.roundNo = turn;
        // Only the player probe is activated: the AI defender is left passive so the
        // player's order is not interrupted by an engagement lock (a counter-strike).
        for (const u of [meleeAtk]) {
          // The player re-issues the attack order each turn (an order is consumed by its strike).
          if (mutate !== 'noorder') u.playerOrder = { type: 'attack', targetId: meleeDef.bu.id };
          u.moveLeft = s._movementPointsFor(u.bu);
          events.push({ type: 'activation-start', turn, unitId: u.bu.id, side: u.side, playerOrder: u.playerOrder.type,
            acted: u.acted, moveLeft: u.moveLeft, dead: u.dead, canStrike: s._canStrikeTargetFrom(u, u.q, u.r, meleeDef),
            engaged: (s._liveEngagers ? s._liveEngagers(u).length : -1), hpDef: meleeDef.bu.hp });
          await new Promise(resolve => s._activateUnit(u, resolve));
          events.push({ type: 'activation-end', turn, unitId: u.bu.id });
        }
      }
      for (const line of s.log.slice(logStart)) {
        const m = /\((\d+)>=(\d+)%\)/.exec(line);
        if (m && /chybia/.test(line)) hitPcts.add(Number(m[2]));
      }
      return { events, seed, laneR, hitPcts: [...hitPcts].sort((a, b) => a - b),
        probes: { atk: meleeAtk.bu.id, def: meleeDef.bu.id, atkHp: meleeAtk.bu.hp, defHp: meleeDef.bu.hp },
        playerDoctrineAtStart: meleeAtk.playerOrder.type };
    }, MUTATE);

    // Chain of causation: the first blow of the player's unit is the ordered strike (not a lock
    // counter-strike). Once that strike engages the pair, later blows by the same player unit are the
    // game's engagement lock (bound unit strikes its binder), so HP loss counts only when it follows the ordered first blow.
    const firstOrderBlow = result.events.find(e => e.type === 'attack-start' && e.attackerId === result.probes.atk && !e.lockCounter);
    const playerAttacks = result.events.filter(e => e.type === 'attack-start' && e.attackerId === result.probes.atk);
    const playerHpLoss = firstOrderBlow ? result.events.filter(e => e.type === 'attack-complete' && e.attackerId === result.probes.atk
      && e.hpAfter < e.hpBefore) : [];
    const report = { mutate: MUTATE || null, seed: result.seed, laneR: result.laneR, hitPctObserved: result.hitPcts,
      playerAttackStarts: playerAttacks.length, playerDoctrine: playerAttacks.map(e => e.doctrine),
      playerHpLossEvents: playerHpLoss.length, browserErrors: errors, events: result.events };
    fs.writeFileSync(path.join(evidenceDir, MUTATE ? `trace-${MUTATE}.json` : 'trace.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ mutate: report.mutate, playerAttackStarts: report.playerAttackStarts,
      playerDoctrine: report.playerDoctrine, playerHpLossEvents: report.playerHpLossEvents,
      hitPctObserved: report.hitPctObserved, errors }, null, 2));
    if (errors.length) throw new Error(`Chromium errors: ${JSON.stringify(errors)}`);
    if (!firstOrderBlow) throw new Error('Expected the player order to start a blow (no ordered first strike from player probe)');
    if (!playerAttacks.length) throw new Error('Expected player probe attacks');
    if (playerAttacks.some(e => e.doctrine !== 'manual')) throw new Error(`Player blow not under manual mode: ${JSON.stringify(report.playerDoctrine)}`);
    if (!playerHpLoss.length) throw new Error('Expected HP loss on defender caused by the player order (none observed)');
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
