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
const units = ['Miecznik', 'Wlocznik', 'Procarz'];
if (what.includes('sheets')) for (const u of units) { save(`${out}/${u.toLowerCase()}-przed-po.png`, await page.evaluate((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('przed')) for (const u of units) { save(`${out}/${u.toLowerCase()}-przed.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 4).concat(window.H.VIEWS.slice(6)), 330, 420, ['przed']), u)); }
if (what.includes('po')) for (const u of units) { save(`${out}/${u.toLowerCase()}-po.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 540, ['po']), u)); }
if (what.includes('kam')) { save(`${out}/kamien-ref.png`, await page.evaluate(() => window.H.lineup(25, 14, [['kamien','Wojownik'],['kamien','Oszczepnik'],['kamien','Lucznik']]))); }
if (what.includes('lineup')) { const L = [['kamien','Wojownik'],['po','Miecznik'],['po','Wlocznik'],['po','Procarz'],['kamien','Lucznik']]; save(`${out}/zestawienie-z-kamieniem.png`, await page.evaluate((L) => window.H.lineup(20, 14, L), L)); save(`${out}/zestawienie-z-kamieniem-kamera-gry.png`, await page.evaluate((L) => window.H.lineup(0, 52, L), L)); }
if (what.includes('colors')) save(`${out}/kolory-gracza.png`, await page.evaluate(() => window.H.colors()));
if (what.includes('stats')) {
  const vers = what.includes('beforeonly') ? ['przed'] : ['przed', 'po'];
  const rows = [];
  for (const v of vers) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.stats(v, u), [v, u]));
  console.table(rows);
  writeFileSync(`${out}/stats.json`, JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const v of vers) cr.push(await page.evaluate(([v, d]) => window.H.crowd(v, d), [v, d]));
  console.table(cr);
  writeFileSync(`${out}/crowd.json`, JSON.stringify(cr, null, 1));
}
if (what.includes('map')) { const m = await page.evaluate(() => window.H.mapping()); console.table(m); writeFileSync(`${out}/mapping.json`, JSON.stringify(m, null, 1)); }
if (what.includes('mem')) console.table(await page.evaluate(() => window.H.mem()));
await browser.close();
