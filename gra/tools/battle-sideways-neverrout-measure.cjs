'use strict';
// R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r5: pomiar ucieczki/zgonow zwyklych przegranych (neverRout-hold) na N ziarnach.
// Uruchamiac z gra/ danego drzewa: SEEDS=1,2,3 node tools/battle-sideways-neverrout-measure.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const CH = 'Wojownik z maczugą (Chaska)';
const SEEDS = (process.env.SEEDS || '1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
const CASES = [
  { n: 'chaska-atk', atk: `${CH}:4,Wojownik:6`, def: 'Hastati:16', loser: 'atk' },
  { n: 'chaska-def', atk: 'Hastati:16', def: `${CH}:4,Wojownik:6`, loser: 'def' },
];
const only = process.env.CASE_ONLY;
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const c of CASES) {
      if (only && c.n !== only) continue;
      for (const seed of SEEDS) {
        const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-rout-pursuit-browser-entry.html?mode=watch&seed=${seed}&atk=${encodeURIComponent(c.atk)}&def=${encodeURIComponent(c.def)}`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
        let to = false;
        try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: 280000, polling: 500 }); } catch { to = true; }
        const r = await page.evaluate(() => window.__e2e.result);
        await page.close();
        const t = r && r[c.loser];
        console.log(JSON.stringify({ case: c.n, seed, to, winner: r && r.winner, round: r && r.round, total: t && t.total, killed: t && t.killed, fled: t && t.fled, routEv: r && r.events && r.events.rout.length, killedWhileRouted: r && r.killedWhileRouted }));
      }
    }
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
