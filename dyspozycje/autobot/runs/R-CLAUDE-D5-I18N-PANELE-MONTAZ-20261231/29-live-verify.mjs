// R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231, runda 6: weryfikacja w żywym Chromium (Playwright) panelu miasta, EN vs PL.
// Serwer HTTP na dist/ (bundle zbudowany z src/main.ts + mock Tauri z main.cityPanel.test.mjs), bez natywnej aplikacji.
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
// Parametry środowiskowe (brak wartości domyślnych z lokalnej ścieżki):
//   PLAYWRIGHT_DIR — katalog pakietu playwright (np. <prefiks npm>/lib/node_modules/playwright)
//   WT_ROOT        — korzeń worktree tematu (…/src-tauri/frontend-v2/tools/dom-harness/chromium-path.mjs)
//   LIVE_DIST      — katalog dist zbudowany przez 29-live-build.mjs
//   OUT_DIR        — katalog zrzutów i logu (np. katalog runu)
const need = (name) => { if (!process.env[name]) throw new Error(`brak zmiennej środowiskowej ${name}`); return process.env[name]; };
const require = createRequire(join(need('PLAYWRIGHT_DIR'), 'index.js'));
const { chromium } = require('playwright');
const { detectChromium } = await import(join(need('WT_ROOT'), 'src-tauri/frontend-v2/tools/dom-harness/chromium-path.mjs'));
const D = need('LIVE_DIST');
const OUT = need('OUT_DIR');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
// 404 zapisywane po stronie serwera: favicon.ico i inne żądania spoza page.on('response') też tu trafiają.
const notFoundServer = [];
const srv = createServer((req, res) => {
  const p = join(D, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!existsSync(p)) { notFoundServer.push(`${req.method} ${req.url}`); res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const browser = await chromium.launch({ executablePath: detectChromium(), args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const errors = []; const notFound = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url()); });
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.getByRole('button', { name: 'Nowa gra' }).click({ timeout: 15000 });
await page.waitForFunction(() => globalThis.__flowConfig);
await page.evaluate(() => globalThis.__flowConfig.onStart({ civId: 'rzymianie' }));
await page.waitForSelector('.civ-minimap-hud', { timeout: 20000 });
await page.evaluate(() => {
  const r = window.__rust; r.game = JSON.parse(JSON.stringify(window.__ORIG.CITY_WITH_UNITS.game));
  for (const h of r.listeners.get('map3d://state-changed') ?? []) h({ payload: { sessionGeneration: r.generation } });
  for (const h of r.listeners.get('map3d://city-panel') ?? []) h({ payload: { kind: 'open', sessionGeneration: r.generation, cityId: 1 } });
});
await page.waitForSelector('.civ-ux-frame', { timeout: 20000 });
await page.waitForTimeout(300);
const frame = page.locator('.civ-ux-frame');
const tabCount = await page.evaluate(() => document.querySelectorAll('.civ-v-icon-btn').length);
const texts = () => page.evaluate(() => {
  const out = []; const walk = (n) => { if (n.nodeType === 3 && n.data.trim()) out.push(n.data.trim()); if (n.nodeType !== 1 || n.tagName === 'STYLE') return; n.childNodes.forEach(walk); };
  walk(document.querySelector('.civ-ux-frame')); return out;
});
const setLang = async (lang) => {
  await page.evaluate((l) => { const s = document.querySelector('[data-testid="language-select"]'); s.value = l; s.dispatchEvent(new Event('change')); }, lang);
  await page.waitForTimeout(250);
};
const showTab = async (i) => {
  await page.evaluate((k) => document.querySelectorAll('.civ-v-icon-btn')[k].click(), i);
  await page.waitForTimeout(200);
  const hasClose = await page.evaluate(() => !!document.querySelector('.civ-v-garrison-detail-close'));
  if (!hasClose) await page.evaluate(() => document.querySelector('.civ-v-garrison-label')?.click());
  await page.waitForTimeout(150);
};
// Checks the EN panel the way the test does: no Polish text of the frontend (Prod. and the like) in EN; Production present.
const PL_PROD = /\bProd\.|Produkcj/;
const enPolishLeft = (t) => t.filter((x) => /\bProd\./.test(x));
const log = [];
const report = { tabs: [], mutation: null };
let enProductionTabs = [];
for (let i = 0; i < tabCount; i += 1) {
  await setLang('pl'); await showTab(i);
  const pl = await texts();
  await setLang('en'); await showTab(i);
  const en = await texts();
  const enProd = en.filter((x) => x === 'Production' || x === 'Prod.');
  report.tabs.push({ tab: i, plProdHits: pl.filter((x) => x === 'Prod.' || x === 'Production' || x === 'Produkcja').length,
    enProdHits: enProd, enPolishProdLeft: enPolishLeft(en) });
  if (en.includes('Production')) enProductionTabs.push(i);
}
log.push(`tabs=${tabCount} EN-Production-tabs=${JSON.stringify(enProductionTabs)}`);
// Screenshots of EN and PL for each tab that shows Production (EN), and the mutant on the same tab.
const shot = async (name) => frame.screenshot({ path: join(OUT, name), animations: 'disabled', caret: 'hide' });
const check = (t) => enPolishLeft(t).length === 0 && t.includes('Production');
for (const i of enProductionTabs) {
  await setLang('en'); await showTab(i);
  const enA = await texts();
  await shot(`29-live-EN-tab${i}.png`);
  const enB = await texts();
  await shot(`29-live-EN-tab${i}-repeat.png`);
  const passEN = check(enA);
  // Mutation: the same DOM with Production put back to Prod. (the Polish text); screenshot and check must catch it.
  await page.evaluate(() => {
    const walk = (n) => { if (n.nodeType === 3 && n.data.trim() === 'Production') { n.data = n.data.replace('Production', 'Prod.'); } n.childNodes.forEach?.(walk); };
    walk(document.querySelector('.civ-ux-frame'));
  });
  await page.waitForTimeout(100);
  const mutT = await texts();
  await shot(`29-live-EN-tab${i}-MUTANT-Prod.png`);
  const passMut = check(mutT);
  await setLang('pl'); await showTab(i);
  await shot(`29-live-PL-tab${i}.png`);
  log.push(`tab ${i}: EN check=${passEN} (repeat-texts-equal=${JSON.stringify(enA) === JSON.stringify(enB)}) MUTANT check=${passMut} (expected false)`);
  report.mutation = report.mutation ?? { tab: i, mutantCheckPass: passMut };
}
log.push(`page errors: ${JSON.stringify(errors)}`);
log.push(`404 responses (strona): ${JSON.stringify(notFound)}`);
log.push(`404 (serwer, metoda i URL zasobu): ${JSON.stringify(notFoundServer)}`);
log.push(JSON.stringify(report.tabs.filter((t) => t.enProdHits.length || t.plProdHits), null, 0));
console.log(log.join('\n'));
writeFileSync(join(OUT, '29-live-verify-log.txt'), log.join('\n') + '\n');
await browser.close(); srv.close();
