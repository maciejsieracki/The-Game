// node run.mjs <katalog-bundle> <katalog-run> [sheets,po,stats,colors]
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(HERE, '../../../../../gra');
const req = createRequire(path.join(GRA, 'package.json'));
const { chromium } = req('playwright');
const { resolveChromePath } = req(path.join(GRA, 'tools/_chrome-path.cjs'));
const bundle = path.resolve(process.argv[2]);
const run = path.resolve(process.argv[3]);
const what = (process.argv[4] ?? 'sheets,stats,colors').split(',');
const keys = (process.argv[5] ?? 'konny,kapadokijski,woly').split(',');
const shots = path.join(run, 'zrzuty'), meas = path.join(run, 'pomiary');
mkdirSync(shots, { recursive: true }); mkdirSync(meas, { recursive: true });
const browser = await chromium.launch({ executablePath: resolveChromePath(), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
let errors = 0;
page.on('console', (m) => { if (m.type() === 'error') { errors++; console.log('[page]', m.text()); } });
page.on('pageerror', (e) => { errors++; console.log('[pageerror]', e.message); });
await page.goto('file://' + path.join(bundle, 'index.html'));
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
for (const k of keys) {
  if (what.includes('sheets')) save(`${shots}/${k}-przed-po.png`, await page.evaluate((k) => window.H.sheet(k, ['przed', 'po'], 400, 340), k));
  if (what.includes('przed')) save(`${shots}/${k}-przed.png`, await page.evaluate((k) => window.H.sheet(k, ['przed'], 400, 340), k));
  if (what.includes('po')) save(`${shots}/${k}-po.png`, await page.evaluate((k) => window.H.sheet(k, ['po'], 640, 540, window.H.VIEWS.slice(0, 5)), k));
}
if (what.includes('colors')) save(`${shots}/kolory-gracza.png`, await page.evaluate(() => window.H.colors('po')));
if (what.includes('stats')) {
  const rows = [], own = [];
  for (const k of keys) for (const v of ['przed', 'po']) {
    rows.push(await page.evaluate(([v, k]) => window.H.stats(v, k), [v, k]));
    own.push(await page.evaluate(([v, k]) => window.H.ownerCheck(v, k), [v, k]));
  }
  console.table(rows); console.table(own);
  writeFileSync(`${meas}/stats.json`, JSON.stringify(rows, null, 1));
  writeFileSync(`${meas}/kolor-gracza.json`, JSON.stringify(own, null, 1));
}
console.log('bledy strony:', errors);
await browser.close();
