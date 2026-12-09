'use strict';
// TEMPORARY driver (R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1). Not committed; copied to runs/<ID>/pomiary/.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const OUT = process.env.OUT;
const CONFIGS = JSON.parse(process.env.CONFIGS); // [{label, cfg}]
const PAR = Number(process.env.PAR || 3);
(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pages = [];
  for (let i = 0; i < PAR; i++) {
    const p = await browser.newPage({ viewport: { width: 640, height: 480 } });
    p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/_trace-entry.html`, { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(() => window.__probe?.ready === true, undefined, { timeout: 90000 });
    await p.evaluate((t) => { window.__probeTimeoutMs = t; }, 60000);
    pages.push(p);
  }
  const results = new Array(CONFIGS.length);
  let next = 0;
  await Promise.all(pages.map(async (p) => {
    for (;;) {
      const i = next++;
      if (i >= CONFIGS.length) return;
      const r = await p.evaluate((c) => window.__probe.run(c), CONFIGS[i].cfg);
      results[i] = { label: CONFIGS[i].label, ...r };
      console.log(CONFIGS[i].label, 'winner=', r.winner, 'rounds=', r.rounds, 'first1=', r.firstBlowRound1, 'ctl=', JSON.stringify(r.ctl), 'd0=', r.dist0, 'blows1=', JSON.stringify(r.blowEvents.slice(0,4).map(b=>b.att+':'+b.dmg)));
    }
  }));
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
  await browser.close();
  await server.close();
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
