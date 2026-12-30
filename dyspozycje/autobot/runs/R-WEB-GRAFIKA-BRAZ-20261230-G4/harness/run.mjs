// Uzycie: node run.mjs <katalog z bundle.js/index.html> <katalog wynikow> [sheets,po,lineup,colors,stats,orient,battle,konne,konnica]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const require = createRequire('/opt/node22/lib/node_modules/x.js');
const { chromium } = require('playwright');
const [dir, out] = process.argv.slice(2, 4).map((p) => resolve(p));
const what = (process.argv[4] ?? 'sheets,lineup,colors,stats,orient,battle').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('[page]', m.text()); } });
page.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message); });
await page.goto('file://' + join(dir, 'index.html'));
await page.waitForFunction(() => window.H, null, { timeout: 60000 });
const save = (f, url) => writeFileSync(join(out, f), Buffer.from(url.split(',')[1], 'base64'));
const ev = (fn, arg) => page.evaluate(fn, arg);
const UNITS = await ev(() => window.H.UNITS);
const slug = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

if (what.includes('sheets')) for (const u of UNITS) { save(`${slug(u)}-przed-po.png`, await ev((u) => window.H.sheet(u), u)); console.log('sheet', u); }
if (what.includes('po')) for (const u of UNITS) { save(`${slug(u)}-po.png`, await ev((u) => window.H.sheet(u, ['po']), u)); console.log('po', u); }
if (what.includes('lineup')) save('zestawienie-po.png', await ev(() => window.H.lineup()));
if (what.includes('colors')) save('kolory-gracza.png', await ev(() => window.H.colors()));
if (what.includes('stats')) {
  const rows = [];
  for (const v of ['przed', 'po']) for (const u of UNITS) rows.push(await ev(([v, u]) => window.H.stats(v, u), [v, u]));
  console.table(rows);
  writeFileSync(join(out, 'stats.json'), JSON.stringify(rows, null, 1));
  const cr = [];
  for (const d of [9, 20]) for (const v of ['przed', 'po']) cr.push(await ev(([v, d]) => window.H.crowd(v, d), [v, d]));
  console.table(cr);
  writeFileSync(join(out, 'crowd.json'), JSON.stringify(cr, null, 1));
}
if (what.includes('orient')) {
  const rows = await ev(() => window.H.orientation());
  writeFileSync(join(out, 'orientacja.json'), JSON.stringify(rows, null, 1));
  const odwrocone = rows.filter((r) => r.yawPrzed !== 0);
  console.log('jednostek:', rows.length, 'z obrotem korzenia PRZED:', odwrocone.length, 'PO:', rows.filter((r) => r.yawPo !== 0).length);
  console.table(odwrocone);
  const konne = rows.filter((r) => r.cat === 'rydwan' || r.cat === 'konnica' || /mount/i.test(String(r.typ)) || r.yawPrzed !== 0).map((r) => r.name);
  console.log('konne/rydwany:', konne.length, konne.join(', '));
  save('konne-orientacja-harness.png', await ev((n) => window.H.mountedSheet(n), konne));
}
if (what.includes('battle')) {
  const army = ['Rydwan mykeński', 'Rydwan egipski', 'Rydwan sumeryjski', 'Rydwan Shang', 'Konnica', 'Rydwan konny'];
  const info = {};
  for (const ver of ['przed', 'po']) {
    await ev(([v, a]) => window.H.battle(v, a, a), [ver, army]);
    await page.waitForTimeout(2500);
    for (const [which, dist] of [['obie', 34], ['atk', 8], ['def', 8]]) {
      info[`${ver}-${which}`] = await ev(([w, d]) => window.H.frame(w, d), [which, dist]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, `bitwa-${ver}-${which}.png`) });
      console.log('battle', ver, which);
    }
  }
  writeFileSync(join(out, 'bitwa-pozycje.json'), JSON.stringify(info, null, 1));
}
if (what.includes('konne')) {
  // Obrona r1: cztery jednostki z pivotem 3/4 (+ rydwan i Jezdziec chinski jako wzorzec), widok z gry i pionowo z gory.
  const army = ['Konnica', 'Konnica lancowa asyryjska', 'Konnica łucznicza asyryjska', 'Jeździec z oszczepami', 'Rydwan mykeński', 'Jeździec chiński'];
  const info = {};
  for (const ver of ['przed', 'po']) for (const top of [false, true]) {
    await ev(([v, a]) => window.H.battle(v, a, a), [ver, army]);
    await page.waitForTimeout(2500);
    for (const which of ['atk', 'def']) {
      const name = `bitwa-konne-${ver}-${which}${top ? '-z-gory' : ''}`;
      info[name] = await ev(([w, t]) => window.H.frame(w, 9, t), [which, top]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, name + '.png') });
      console.log('konne', name);
    }
  }
  writeFileSync(join(out, 'bitwa-konne-pozycje.json'), JSON.stringify(info, null, 1));
}
if (what.includes('konnica')) {
  // Runda 2: Konnica z G2 (bryla scalona) po scaleniu z main, obie strony; Jezdziec chinski jako wzorzec „na wprost".
  // PRZED = origin/main (bez widoku 'bitwa'), PO = drzewo po scaleniu.
  const army = ['Konnica', 'Jeździec chiński', 'Konnica', 'Konnica', 'Jeździec chiński', 'Konnica'];
  const info = {};
  for (const ver of ['przed', 'po']) for (const top of [false, true]) {
    await ev(([v, a]) => window.H.battle(v, a, a), [ver, army]);
    await page.waitForTimeout(2500);
    for (const which of ['atk', 'def']) {
      const name = `bitwa-konnica-g2-${ver}-${which}${top ? '-z-gory' : ''}`;
      info[name] = await ev(([w, t]) => window.H.frame(w, 7, t), [which, top]);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, name + '.png') });
      console.log('konnica', name);
    }
  }
  writeFileSync(join(out, 'bitwa-konnica-g2-pozycje.json'), JSON.stringify(info, null, 1));
}
writeFileSync(join(out, 'bledy-strony.txt'), errors.join('\n'));
await browser.close();
