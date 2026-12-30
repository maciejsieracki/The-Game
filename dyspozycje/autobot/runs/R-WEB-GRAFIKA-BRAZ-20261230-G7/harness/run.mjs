// Użycie: OUT=<katalog z bundle.js> node run.mjs <katalog wynikowy> przed|sheets|lineup|colors|stats|map|one ...
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const OUT = resolve(process.env.OUT ?? '.');
const out = resolve(process.argv[2] ?? 'out');
const what = (process.argv[3] ?? 'sheets,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
let errors = 0;
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { errors++; console.log('[page]', m.text()); } });
page.on('pageerror', (e) => { errors++; console.log('[pageerror]', e.message); });
writeFileSync(`${OUT}/index.html`, '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + OUT + '/index.html');
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const PL = await page.evaluate(() => window.H.PL);
const SHORT = await page.evaluate(() => window.H.SHORT);
if (what.includes('sheets')) for (let i = 0; i < PL.length; i++) { save(`${out}/${SHORT[i]}-przed-po.png`, await page.evaluate((n) => window.H.sheet(n), PL[i])); console.log('sheet', SHORT[i]); }
if (what.includes('przed')) for (let i = 0; i < PL.length; i++) save(`${out}/${SHORT[i]}-przed.png`, await page.evaluate((n) => window.H.sheet(n, window.H.VIEWS, 330, 430, ['przed']), PL[i]));
if (what.includes('po')) for (let i = 0; i < PL.length; i++) save(`${out}/${SHORT[i]}-po.png`, await page.evaluate((n) => window.H.sheet(n, window.H.VIEWS.slice(0, 6), 360, 470, ['po']), PL[i]));
if (what.includes('lineup')) {
  const L = [['kamien', 'Wojownik'], ...PL.map((n) => ['po', n])];
  save(`${out}/zestawienie-z-kamieniem.png`, await page.evaluate((L) => window.H.lineup(18, 14, 2.6, L), L));
  save(`${out}/zestawienie-z-kamieniem-kamera-gry.png`, await page.evaluate((L) => window.H.lineup(0, 52, 2.6, L), L));
}
if (what.includes('colors')) {
  save(`${out}/kolory-gracza.png`, await page.evaluate(() => window.H.colors()));
  const rows = [];
  for (const v of ['przed', 'po']) for (const n of PL) rows.push(await page.evaluate(([v, n]) => window.H.colorDelta(v, n), [v, n]));
  console.table(rows);
  writeFileSync(`${out}/kolor-gracza-piksele.json`, JSON.stringify(rows, null, 1));
}
if (what.includes('stats')) {
  const vers = what.includes('beforeonly') ? ['przed'] : ['przed', 'po'];
  const rows = [];
  for (const v of vers) for (const n of PL) rows.push(await page.evaluate(([v, n]) => window.H.stats(v, n), [v, n]));
  console.table(rows);
  writeFileSync(`${out}/stats.json`, JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const v of vers) cr.push(await page.evaluate(([v, d]) => window.H.crowd(v, d), [v, d]));
  console.table(cr);
  writeFileSync(`${out}/crowd.json`, JSON.stringify(cr, null, 1));
}
if (what.includes('map')) { const m = await page.evaluate(() => window.H.mapping()); console.log(JSON.stringify(m)); writeFileSync(`${out}/mapping.json`, JSON.stringify(m, null, 1)); }
if (what.includes('one')) {
  // one <ver> <name> <yaw> <elev> <dist> <ty> <plik> [w] [h]
  const [ver, name, yaw, elev, dist, ty, file, w, h] = process.argv.slice(4);
  save(`${out}/${file}`, await page.evaluate((a) => window.H.one(...a), [ver, name, +yaw, +elev, +dist, +ty, +(w ?? 700), +(h ?? 800)]));
}
if (errors) console.log('BŁĘDY/OSTRZEŻENIA strony:', errors);
await browser.close();
