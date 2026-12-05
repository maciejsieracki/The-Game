'use strict';
// battle-sideways-probe: runs N live AUTO battles in Chromium and prints the sideways-step metric.
// Usage: [SW_SEED=n] node tools/battle-sideways-probe.cjs [scenario] [reps]
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const root = path.resolve(__dirname, '..');
const scenario = process.argv[2] || 'bitwa_duza_pole';
const reps = Number(process.argv[3] || 1);
const MAX_MS = Number(process.env.SW_MAX_MS || 400000);
// SW_SEED: PRNG seed for Math.random inside the page (same seed for all reps = repeatability check).
const SEED = Number(process.env.SW_SEED || 1);

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(),
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = [];
  try {
    for (let i = 0; i < reps; i++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const url = `http://127.0.0.1:${server.httpServer.address().port}/tools/battle-sideways-entry.html?scenario=${scenario}&seed=${SEED}&manual=${process.env.SW_MANUAL || 0}`;
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__swReady === true, undefined, { timeout: 60000 });
      const t0 = Date.now();
      let timedOut = false;
      try { await page.waitForFunction(() => window.__swFinished === true, undefined, { timeout: MAX_MS, polling: 1000 }); }
      catch { timedOut = true; }
      const res = await page.evaluate(() => {
        const s = window.__sw;
        const units = s.units.filter(u => u.steps > 0).map(u => ({ idx: u.idx, role: u.role, steps: u.steps,
          toward: u.toward, flat: u.flat, away: u.away, osc: u.osc, retargets: u.retargets,
          nearestChanges: u.nearestChanges, contactSteps: u.contactSteps, contactRound: u.contactRound, firstDist: u.firstDist }));
        return { alive: s.alive, rounds: s.rounds, planCalls: s.planCalls, steps: s.steps, pre: s.pre, fwd: s.fwd, lat: s.lat, bwd: s.bwd, byRole: s.byRole, latSamples: s.latSamples, byCaller: s.byCaller, postStrike: s.postStrike, oscTrace: s.oscTrace, units };
      });
      await page.close();
      const rec = { rep: i + 1, scenario, seed: SEED, ms: Date.now() - t0, timedOut, errors: errors.slice(0, 3), ...res,
        latShare: res.pre ? res.lat / res.pre : null };
      out.push(rec);
      const { latSamples, byRole, byCaller, oscTrace, postStrike, units: _u, ...lite } = rec;
      console.log(JSON.stringify({ ...lite, units: _u.length }));
    }
  } finally { await browser.close(); await server.close(); }
  const dir = process.env.SW_OUT || '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/sw';
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${scenario}-seed${SEED}-reps${reps}.json`), JSON.stringify(out, null, 2));
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
