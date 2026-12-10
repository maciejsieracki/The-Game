'use strict';
// usage: node drive.cjs <gra-dir> <label> <mode> <siege 0|1> <seed...>
// Kopia drive.cjs z R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 (outDir zmieniony na katalog poza repo).
const path = require('node:path');
const fs = require('node:fs');
const [graDir, label, mode, siegeArg, ...seeds] = process.argv.slice(2);
const { chromium } = require(path.join(graDir, 'node_modules', 'playwright'));
const { createServer } = require(path.join(graDir, 'node_modules', 'vite'));
const outDir = '/home/user/vb-siege-runs/out';
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const server = await createServer({ root: graDir, configFile: path.join(graDir, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const seed of seeds) {
      const t0 = Date.now();
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const siege = siegeArg === '1';
      const url = `http://127.0.0.1:${server.httpServer.address().port}/tools/battle-defeat-survivor-retreat-browser-entry.html?mode=${mode}&seed=${seed}${siege ? '&siege=1&atkhp=1&defhp=0.04' : ''}`;
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
      let timedOut = false;
      try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: 480000, polling: 500 }); } catch { timedOut = true; }
      const r = await page.evaluate(() => window.__e2e.result);
      await page.close();
      const rec = { label, mode, siege, seed: Number(seed), timedOut, errors, sec: Math.round((Date.now() - t0) / 1000), r };
      fs.writeFileSync(path.join(outDir, `${label}-${mode}-s${siege ? 1 : 0}-seed${seed}.json`), JSON.stringify(rec, null, 1));
      console.log(JSON.stringify(rec));
    }
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error('DRIVER ERROR', e.stack || e); process.exit(1); });
