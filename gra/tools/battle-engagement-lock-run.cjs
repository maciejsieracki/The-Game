'use strict';
/**
 * Wspolny runner sondy battle-engagement-lock-entry (uzywany przez battle-engagement-lock-*-test.cjs).
 * runProbe(query, { plugins }) -> window.__fx.result ; plugins = pluginy vite (mutacje na KOPII w pamieci, plik nietkniety).
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const root = path.resolve(__dirname, '..');

function mutPlugin(pairs) {
  return { name: 'bel-mut', enforce: 'pre', transform(code, id) {
    if (!id.includes('battleScene.ts')) return null;
    let out = code;
    for (const [from, to] of pairs) {
      assert.ok(out.includes(from), 'marker mutacji nie znaleziony: ' + from);
      out = out.replace(from, to);
    }
    return { code: out, map: null };
  } };
}

/** Podmiana zrodla battleScene.ts na wskazany plik (np. wersja bazowa f3239c6ea) -- do dowodu "czerwony na bazie". */
function srcPlugin(file) {
  const fs = require('node:fs');
  return { name: 'bel-src', enforce: 'pre', load(id) { return id.includes('battleScene.ts') && !id.includes('?') ? fs.readFileSync(file, 'utf8') : null; } };
}

/** Uruchamia liste zapytan (jedno okno przegladarki, jedna strona na zapytanie) na serwerze z ew. mutacja. */
async function runProbes(queries, { mut, maxMs = 240000 } = {}) {
  const plugins = [];
  if (process.env.BEL_BASE_SRC) plugins.push(srcPlugin(process.env.BEL_BASE_SRC));
  if (mut) plugins.push(mutPlugin(mut));
  const server = await createServer({ root, plugins, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = {};
  try {
    for (const qs of queries) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-engagement-lock-entry.html?${qs}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__fxReady === true, undefined, { timeout: 60000 });
      await page.waitForFunction(() => window.__fx && window.__fx.done === true, undefined, { timeout: maxMs, polling: 500 });
      const r = await page.evaluate(() => JSON.parse(JSON.stringify(window.__fx)));
      await page.close();
      results[qs] = { ...r, pageErrors: errors };
    }
  } finally { await browser.close(); await server.close(); }
  return results;
}

module.exports = { runProbes, mutPlugin };

if (require.main === module) {
  const qs = process.argv.slice(2);
  runProbes(qs).then(r => { console.log(JSON.stringify(r, null, 1)); }).catch(e => { console.error(e.stack || e); process.exitCode = 1; });
}
