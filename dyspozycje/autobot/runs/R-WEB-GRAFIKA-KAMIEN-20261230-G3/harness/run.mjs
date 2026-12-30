import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, bundle, outDir, mode = 'all'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.setContent('<!doctype html><html><body style="margin:0"></body></html>');
await page.addScriptTag({ content: fs.readFileSync(bundle, 'utf8') });
const units = [['egipt', 'Łucznik egipski'], ['sumer', 'Łucznik sumeryjski'], ['rydwan', 'Rydwan (woły)']];
const save = (f, d) => fs.writeFileSync(`${outDir}/${f}`, Buffer.from(d.split(',')[1], 'base64'));
const COL = 0x1e88e5;
if (mode === 'all' || mode === 'shots') {
  for (const [k, n] of units) {
    const th = k === 'rydwan' ? 0.36 : 0.40, span = k === 'rydwan' ? 1.15 : 0.90;
    for (const v of ['front', 'back', 'side', 'left', 'game']) {
      save(`${k}-${v}.png`, await page.evaluate(([n, v, c, th, span]) => window.shot(n, v, c, 640, th, span), [n, v, COL, th, v.startsWith('game') ? span * 1.5 : span]));
    }
  }
  save('plansza-gra.png', await page.evaluate((c) => window.board(['Łucznik egipski', 'Łucznik sumeryjski', 'Rydwan (woły)'], [c, 0xe53935, 0xffd54a], 1280, 520, 2.9, 25), COL));
  save('plansza-daleko.png', await page.evaluate((c) => window.board(['Łucznik egipski', 'Łucznik sumeryjski', 'Rydwan (woły)'], [c, 0xe53935, 0xffd54a], 640, 260, 7.5, 25), COL));
}
if (mode === 'all' || mode === 'measure') {
  const res = { confirm: await page.evaluate(() => window.confirm()), units: {} };
  for (const [k, n] of units) {
    const m = await page.evaluate((n) => window.measure(n), n);
    m.frame = await page.evaluate((n) => window.frame(n, 40, 40), n);
    res.units[n] = m;
  }
  fs.writeFileSync(`${outDir}/pomiar.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
}
await browser.close();
