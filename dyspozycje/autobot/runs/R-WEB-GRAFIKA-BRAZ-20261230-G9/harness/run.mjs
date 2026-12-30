// Uzycie: node run.mjs <katalog z bundle.js/index.html> <katalog wynikow> [sheets,lineup,colors,stats,changed,battle,close]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const require = createRequire('/opt/node22/lib/node_modules/x.js');
const { chromium } = require('playwright');
const [dir, out] = process.argv.slice(2, 4).map((p) => resolve(p));
const what = (process.argv[4] ?? 'sheets,lineup,colors,stats,changed,battle').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('file://' + join(dir, 'index.html'));
await page.waitForFunction(() => window.H, null, { timeout: 60000 });
const save = (f, url) => writeFileSync(join(out, f), Buffer.from(url.split(',')[1], 'base64'));
const ev = (fn, arg) => page.evaluate(fn, arg);
const UNITS = await ev(() => window.H.UNITS);
const slug = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').toLowerCase().replace(/[^a-z0-9]+/g, '-');

if (what.includes('sheets')) for (const u of UNITS) { save(`${slug(u)}-przed-po.png`, await ev((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('lineup')) save('zestawienie-po.png', await ev(() => window.H.lineup()));
if (what.includes('colors')) {
  save('kolory-gracza.png', await ev(() => window.H.colors()));
  writeFileSync(join(out, 'kolor-gracza.json'), JSON.stringify(await ev(() => window.H.ownerShare()), null, 1));
}
if (what.includes('close')) {
  const shots = [['galera-bok', 'Galera', -90, 14, 2.6, 0.28], ['galera-34', 'Galera', 40, 30, 2.8, 0.25], ['galera-tyl', 'Galera', 215, 32, 2.8, 0.25],
    ['wieza-przod', 'Wieża oblężnicza', 28, 16, 3.0, 0.38], ['wieza-tyl', 'Wieża oblężnicza', 215, 22, 3.0, 0.38], ['wieza-bok', 'Wieża oblężnicza', -90, 8, 3.0, 0.38]];
  for (const [f, ...a] of shots) save(`${f}.png`, await ev((a) => window.H.close(...a), a));
  save('galera-poza-atak.png', await ev(() => window.H.close('Galera', 40, 30, 2.8, 0.25, true)));
}
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of UNITS) rows.push(await ev(([v, u]) => window.H.stats(v, u), [v, u]));
  console.table(rows);
  writeFileSync(join(out, 'stats.json'), JSON.stringify(rows, null, 1));
  const cr = [];
  for (const lod of [false, true]) for (const d of [9, 20]) for (const v of ['przed', 'po']) cr.push(await ev(([v, d, l]) => window.H.crowd(v, d, l), [v, d, lod]));
  console.table(cr);
  writeFileSync(join(out, 'crowd.json'), JSON.stringify(cr, null, 1));
}
if (what.includes('changed')) {
  const r = await ev(() => window.H.changed());
  console.log(JSON.stringify(r));
  writeFileSync(join(out, 'zmienione-modele.json'), JSON.stringify(r, null, 1));
}
if (what.includes('battle')) {
  const army = ['Galera', 'Wieża oblężnicza', 'Galera', 'Wieża oblężnicza'];
  const info = {};
  for (const ver of ['przed', 'po']) {
    await ev(([v, a]) => window.H.battle(v, a, a), [ver, army]);
    await page.waitForTimeout(2500);
    for (const [which, dist, top] of [['obie', 22, false], ['atk', 7, false], ['atk-z-gory', 7, true]]) {
      info[`${ver}-${which}`] = await ev(([w, d, t]) => window.H.frame(w.split('-')[0], d, t), [which, dist, top]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, `bitwa-${ver}-${which}.png`) });
      console.log('battle', ver, which);
    }
  }
  writeFileSync(join(out, 'bitwa-pozycje.json'), JSON.stringify(info, null, 1));
}
await browser.close();
