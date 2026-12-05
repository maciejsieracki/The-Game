'use strict';
// R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r5: ile ziaren daje uciekinierow z krokami w scenariuszu battle-flee-move-half-test
// ("konnica vs piechota"). Uzycie z gra/: SEEDS=1,2,3 node tools/battle-sideways-flee-seeds-measure.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const SEEDS = (process.env.SEEDS || '1,2,3,4,5,6,7,8').split(',').map(Number);
const ATK = process.env.ATK || 'Konnica:8';
const DEF = process.env.DEF || 'Wojownik:14';
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const seed of SEEDS) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-flee-move-half-browser-entry.html?mode=skip&seed=${seed}&atk=${ATK}&def=${DEF}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
      let to = false;
      try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: 280000, polling: 500 }); } catch { to = true; }
      const r = await page.evaluate(() => window.__e2e.result);
      await page.close();
      console.log(JSON.stringify({ seed, to, round: r && r.round, winner: r && r.winner, routedWithSteps: r ? r.routed.filter(u => u.totalSteps > 0).length : null, maxPerRoundOk: r ? r.routed.every(u => u.maxPerRound <= Math.max(1, Math.floor(u.normal * 0.5))) : null }));
    }
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
