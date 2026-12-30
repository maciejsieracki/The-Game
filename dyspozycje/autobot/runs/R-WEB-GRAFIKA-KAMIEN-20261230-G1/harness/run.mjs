import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'out';
const what = (process.argv[3] ?? 'sheets,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync('index.html', '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + process.cwd() + '/index.html');
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const units = ['Wojownik', 'Oszczepnik', 'Lucznik', 'Zwiadowca'];
if (what.includes('sheets')) for (const u of units) { save(`${out}/${u.toLowerCase()}-przed-po.png`, await page.evaluate((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('po')) for (const u of units) { save(`${out}/${u.toLowerCase()}-po.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 540, ['po']), u)); }
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.stats(v, u), [v, u]));
  console.table(rows);
  writeFileSync(`${out}/stats.json`, JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const v of ['przed', 'po']) for (const m of [true, false]) cr.push(await page.evaluate(([v, m, d]) => window.H.crowd(v, m, d), [v, m, d]));
  console.table(cr);
  writeFileSync(`${out}/crowd.json`, JSON.stringify(cr, null, 1));
}
if (what.includes('map')) { const m = await page.evaluate(() => window.H.mapping()); console.table(m); writeFileSync(`${out}/mapping.json`, JSON.stringify(m, null, 1)); }
await browser.close();
