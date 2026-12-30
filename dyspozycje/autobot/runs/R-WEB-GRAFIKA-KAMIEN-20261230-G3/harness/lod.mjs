import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, bundle, outDir] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<!doctype html><html><body></body></html>');
await page.addScriptTag({ content: fs.readFileSync(bundle, 'utf8') });
const out = {};
for (const [k, n] of [['egipt', 'Łucznik egipski'], ['sumer', 'Łucznik sumeryjski'], ['rydwan', 'Rydwan (woły)']]) {
  for (const d of [4, 9, 16]) {
    const r = await page.evaluate(([n, d]) => window.lod(n, d, 900, 900), [n, d]);
    fs.writeFileSync(`${outDir}/lod-${k}-${d}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
    out[`${k}@${d}`] = { hidden: r.hidden, tris: r.tris };
  }
}
console.log(JSON.stringify(out));
await browser.close();
