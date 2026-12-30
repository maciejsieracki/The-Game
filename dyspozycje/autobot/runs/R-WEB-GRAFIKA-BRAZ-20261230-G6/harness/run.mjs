import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const work = resolve(process.argv[2] ?? '.');
const out = resolve(process.argv[3] ?? 'out');
const what = (process.argv[4] ?? 'sheets,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync(work + '/index.html', '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + work + '/index.html');
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const units = await page.evaluate(() => [...window.H.UNITS]);
const slug = { 'Włócznik sumeryjski': 'wlocznik-sumer', 'Gwardia Królewska Sumeru': 'gwardia-sumer', 'Łucznik akadyjski': 'lucznik-akad',
  'Łucznik asyryjski': 'lucznik-asyr', 'Gwardia Ishtar': 'gwardia-ishtar', 'Wojownik babiloński': 'wojownik-babilon' };
if (what.includes('sheets')) for (const u of units) { save(`${out}/${slug[u]}-przed-po.png`, await page.evaluate((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('po')) for (const u of units) { save(`${out}/${slug[u]}-po.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 540, ['po']), u)); }
const L = units.map((u) => ['po', u]);
if (what.includes('lineup')) {
  const K = [['kamien', 'Wojownik'], ...L, ['kamien', 'Łucznik']];
  save(`${out}/zestawienie-z-kamieniem.png`, await page.evaluate((K) => window.H.lineup(20, 14, K), K));
  save(`${out}/zestawienie-z-kamieniem-kamera-gry.png`, await page.evaluate((K) => window.H.lineup(0, 52, K), K));
}
if (what.includes('przedpo-gra')) {
  save(`${out}/kamera-gry-przed.png`, await page.evaluate((u) => window.H.lineup(0, 52, u.map((n) => ['przed', n])), units));
  save(`${out}/kamera-gry-po.png`, await page.evaluate((u) => window.H.lineup(0, 52, u.map((n) => ['po', n])), units));
}
if (what.includes('colors')) save(`${out}/kolory-gracza.png`, await page.evaluate(() => window.H.colors()));
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.stats(v, u), [v, u]));
  for (const u of ['Wojownik', 'Oszczepnik', 'Łucznik']) rows.push(await page.evaluate((u) => window.H.stats('kamien', u), u));
  console.table(rows);
  writeFileSync(`${out}/stats.json`, JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const v of ['przed', 'po', 'kamien']) cr.push(await page.evaluate(([v, d]) => window.H.crowd(v, d), [v, d]));
  console.table(cr);
  writeFileSync(`${out}/crowd.json`, JSON.stringify(cr, null, 1));
}
if (what.includes('map')) {
  const m = await page.evaluate(() => window.H.mapping());
  console.table(m.filter((r) => r.zmieniony));
  console.log('jednostek w units.json:', m.length, 'zmienionych:', m.filter((r) => r.zmieniony).length);
  writeFileSync(`${out}/mapping.json`, JSON.stringify({ razem: m.length, zmienione: m.filter((r) => r.zmieniony) }, null, 1));
}
if (what.includes('mem')) console.table(await page.evaluate(() => window.H.mem()));
if (what.includes('one')) {
  // zbliżenia kontrolne: node run.mjs <work> <out> one <json [[ver,name,yaw,elev,dist,ty,w,h,owner?], ...]>
  const list = JSON.parse(process.argv[5]);
  let i = 0;
  for (const a of list) save(`${out}/z${i++}.png`, await page.evaluate((a) => window.H.one(...a), a));
}
await browser.close();
