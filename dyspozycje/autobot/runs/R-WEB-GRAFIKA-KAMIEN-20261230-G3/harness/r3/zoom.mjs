import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, outDir] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const save = (f, d) => fs.writeFileSync(`${outDir}/${f}`, Buffer.from(d.split(',')[1], 'base64'));
const sets = {
  // lejce: przód, przód-góra, góra, bok, skos
  lejce: ['Rydwan (woły)', [[0, 10], [0, 40], [0, 80], [90, 15], [35, 30], [-35, 30], [60, 55], [-90, 15]].map((v) => [...v, 0, 0.9, 1.35, 1.5])],
  kolczan: ['Łucznik egipski', [[180, 10], [215, 15], [145, 15], [-90, 10], [90, 10], [180, 55], [250, 35], [180, -5]].map((v) => [...v, -0.05, 1.45, -0.2, 1.3])],
};
for (const [tag, src] of [['przed', 'b-base.js'], ['po', 'b-po.js']]) {
  const p = await browser.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.setContent('<!doctype html><html><body></body></html>');
  await p.addScriptTag({ content: fs.readFileSync(new URL(src, import.meta.url), 'utf8') });
  for (const [k, [n, views]] of Object.entries(sets)) {
    const urls = [];
    for (const v of views) urls.push(await p.evaluate(([n, v]) => window.zoom(n, ...v), [n, v]));
    save(`zoom-${k}-${tag}.png`, await p.evaluate(([u]) => window.sheet(u, 4, 460), [urls]));
  }
  await p.close();
}
await browser.close();
