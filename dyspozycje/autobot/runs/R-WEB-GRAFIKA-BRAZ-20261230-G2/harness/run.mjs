// node run.mjs <katalog-bundla> <katalog-wyników> <co: sheets,po,close,colors,stats,map> [jednostki]
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = execFileSync('git', ['-C', HERE, 'rev-parse', '--show-toplevel']).toString().trim();
// Playwright globalny (jego przeglądarki są w PLAYWRIGHT_BROWSERS_PATH); PW_PATH nadpisuje.
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH ?? '/opt/node22/lib/node_modules/playwright');
const work = path.resolve(process.argv[2]);
const out = path.resolve(process.argv[3]);
const what = (process.argv[4] ?? 'sheets,stats').split(',');
const units = (process.argv[5] ?? 'Nubijczyk,Konnica,Taran').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync(path.join(work, 'index.html'), '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + path.join(work, 'index.html'));
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(path.join(out, f), Buffer.from(url.split(',')[1], 'base64'));
if (what.includes('sheets')) for (const u of units) { save(`${u.toLowerCase()}-przed-po.png`, await page.evaluate((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('przed')) for (const u of units) { save(`${u.toLowerCase()}-przed.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 540, ['przed']), u)); }
if (what.includes('po')) for (const u of units) { save(`${u.toLowerCase()}-po.png`, await page.evaluate((u) => window.H.sheet(u, window.H.VIEWS.slice(0, 6), 420, 540, ['po']), u)); }
if (what.includes('close')) for (const u of units.filter((u) => u !== 'Nubijczyk')) { save(`${u.toLowerCase()}-zblizenie.png`, await page.evaluate((u) => window.H.close(u), u)); console.log('close', u); }
if (what.includes('colors')) { save('kolory-gracza.png', await page.evaluate(() => window.H.colors())); console.log('colors'); }
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of units) rows.push(await page.evaluate(([v, u]) => window.H.stats(v, u), [v, u]));
  console.table(rows);
  writeFileSync(path.join(out, 'stats.json'), JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const lod of [false, true]) for (const v of ['przed', 'po']) cr.push(await page.evaluate(([v, d, l]) => window.H.crowd(v, d, l), [v, d, lod]));
  console.table(cr);
  writeFileSync(path.join(out, 'crowd.json'), JSON.stringify(cr, null, 1));
}
if (what.includes('map')) { const m = await page.evaluate(() => window.H.mapping()); console.table(m); writeFileSync(path.join(out, 'mapping.json'), JSON.stringify(m, null, 1)); }
await browser.close();
