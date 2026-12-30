// node run.mjs <katalog-roboczy> <wyjscie> <co>   co: sheets,po,przed,lineup,colors,stats,crowd,map,mem
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ?? '/opt/node22/lib/node_modules/playwright/index.mjs');
const work = resolve(process.argv[2]);
const out = resolve(process.argv[3] ?? 'out');
const what = (process.argv[4] ?? 'sheets,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('file://' + work + '/index.html');
await page.waitForFunction(() => window.H, null, { timeout: 120000 });
const save = (f, url) => writeFileSync(resolve(out, f), Buffer.from(url.split(',')[1], 'base64'));
const units = await page.evaluate(() => window.H.UNITS);
const json = (f, v) => { console.table(v); writeFileSync(resolve(out, f), JSON.stringify(v, null, 1)); };
if (what.includes('sheets')) for (const u of units) save(`${u}-przed-po.png`, await page.evaluate((u) => window.H.sheet(u), u));
if (what.includes('przed')) save('przed-rzad.png', await page.evaluate(() => window.H.lineup(25, 14, ['przed'])));
if (what.includes('po')) for (const u of units) save(`${u}-po.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 520, ['po']), u));
if (what.includes('lineup')) {
  save('zestawienie.png', await page.evaluate(() => window.H.lineup(25, 14)));
  save('zestawienie-kamera-gry.png', await page.evaluate(() => window.H.gameRow(6.5)));
}
if (what.includes('colors')) {
  save('kolory-gracza.png', await page.evaluate(() => window.H.colors()));
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.colorShare(v, u), [v, u]));
  json('kolor-udzial.json', rows);
}
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.stats(v, u), [v, u]));
  rows.push(await page.evaluate(() => window.H.stats('kamien', 'mykenski')));
  json('stats.json', rows);
}
if (what.includes('crowd')) {
  const cr = [];
  for (const d of [9, 20]) for (const v of ['przed', 'po']) cr.push(await page.evaluate(([v, d]) => window.H.crowd(v, d), [v, d]));
  json('crowd.json', cr);
}
if (what.includes('map')) json('mapping.json', await page.evaluate(() => window.H.mapping()));
if (what.includes('mem')) console.table(await page.evaluate(() => window.H.mem()));
await browser.close();
