import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, bundle] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = [];
for (const n of ['Łucznik egipski', 'Łucznik sumeryjski', 'Rydwan (woły)']) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.setContent('<!doctype html><html><body style="margin:0"></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(bundle, 'utf8') });
  out.push((await page.evaluate((n) => window.frame(n, 40, 40), n)).ms);
  await page.close();
}
console.log(out.join(' '));
await browser.close();
