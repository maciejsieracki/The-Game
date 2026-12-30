import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, bundle, mode = 'measure'] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.setContent('<!doctype html><html><body style="margin:0"></body></html>');
await page.addScriptTag({ content: fs.readFileSync(bundle, 'utf8') });
const out = { info: await page.evaluate(() => window.info()), units: {} };
for (const n of ['Łucznik egipski', 'Łucznik sumeryjski', 'Rydwan (woły)']) {
  out.units[n] = {
    battle: await page.evaluate((n) => window.battle(n, 40, 15), n),
    map: await page.evaluate((n) => window.frame(n, 40, 15), n),
    tokenBuildMs: (await page.evaluate((n) => window.measure(n), n)).buildMs,
  };
}
console.log(JSON.stringify(out));
await browser.close();
