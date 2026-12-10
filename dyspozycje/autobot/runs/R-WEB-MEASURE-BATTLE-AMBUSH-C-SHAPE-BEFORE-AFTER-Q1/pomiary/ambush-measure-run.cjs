'use strict';
// Uruchamia sonde ambush-measure-entry w KOPII drzewa gra (poza repo) i zapisuje wyniki JSON.
// Uzycie: node ambush-measure-run.cjs <drzewo-gra-kopii> <zapytania.json> <wyjscie.json>
// Przed startem kopiuje sondę (entry .ts + .html) do <drzewo>/tools/. Chromium: /usr/bin/google-chrome, MAKS. 1 naraz.
const fs = require('node:fs');
const path = require('node:path');
const [, , treeGra, qsFile, outFile] = process.argv;
const here = __dirname;
const nm = (m) => require(path.join(treeGra, 'node_modules', m));
const { chromium } = nm('playwright');
const { createServer } = nm('vite');

const HTML = '<!doctype html><meta charset="utf-8"><title>ambush-measure</title><script type="module" src="./ambush-measure-entry.ts"></script>';

async function main() {
  fs.copyFileSync(path.join(here, 'ambush-measure-entry.ts'), path.join(treeGra, 'tools', 'ambush-measure-entry.ts'));
  fs.writeFileSync(path.join(treeGra, 'tools', 'ambush-measure-entry.html'), HTML);
  const queries = JSON.parse(fs.readFileSync(qsFile, 'utf8'));
  const server = await createServer({ root: treeGra, configFile: path.join(treeGra, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const results = {};
  try {
    for (const qs of queries) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      const t0 = Date.now();
      await page.goto(`${base}/tools/ambush-measure-entry.html?${qs}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__fx && window.__fx.done === true, undefined, { timeout: 480000, polling: 500 }).catch((e) => errors.push('timeout: ' + e.message));
      const r = await page.evaluate(() => JSON.parse(JSON.stringify(window.__fx || {}))).catch((e) => ({ error: String(e) }));
      results[qs] = { ...r, pageErrors: errors, wallMs: Date.now() - t0 };
      await page.close();
      fs.writeFileSync(outFile, JSON.stringify(results, null, 1)); // zapis po kazdym zapytaniu (odpornosc na przerwanie)
      console.log('OK', qs, JSON.stringify(r.result ? { rounds: r.result.rounds, alive: r.result.alive, finished: r.result.finished } : { error: r.error }).slice(0, 300));
    }
  } finally { await browser.close(); await server.close(); }
}
main().then(() => console.log('DONE')).catch((e) => { console.error('ERR', (e && e.stack) || e); process.exitCode = 1; });
