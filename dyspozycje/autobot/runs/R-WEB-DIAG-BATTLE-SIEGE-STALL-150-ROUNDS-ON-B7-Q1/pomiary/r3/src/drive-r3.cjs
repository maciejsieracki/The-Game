'use strict';
// usage: node drive-r3.cjs <gra-dir> <label> <entry html> <extra query> <outdir> <seed...>
const path = require('node:path'); const fs = require('node:fs');
const [graDir, label, entryHtml, extra, outDir, ...seeds] = process.argv.slice(2);
const { chromium } = require(path.join(graDir, 'node_modules', 'playwright'));
const { createServer } = require(path.join(graDir, 'node_modules', 'vite'));
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const server = await createServer({ root: graDir, configFile: path.join(graDir, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const seed of seeds) {
      const t0 = Date.now();
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      const url = `http://127.0.0.1:${server.httpServer.address().port}/tools/${entryHtml}?seed=${seed}&${extra}`;
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
      let timedOut = false;
      try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: Number(process.env.DRV_TO || 500000), polling: 500 }); } catch { timedOut = true; }
      const r = await page.evaluate(() => window.__e2e.result);
      const extraData = await page.evaluate(() => ({ samples: window.__e2e.samples ?? null, trace: window.__e2e.trace ?? window.__trace ?? null, extra: window.__e2e.extra ?? null, attacks: window.__attacks ?? null }));
      await page.close();
      const rec = { label, extra, seed: Number(seed), timedOut, errors, sec: Math.round((Date.now() - t0) / 1000), r, ...extraData };
      fs.writeFileSync(path.join(outDir, `${label}-seed${seed}.json`), JSON.stringify(rec));
      console.log(JSON.stringify({ label, seed, timedOut, errors, sec: rec.sec, r }));
    }
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error('DRIVER ERROR', e.stack || e); process.exit(1); });
