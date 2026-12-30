import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, outPng] = process.argv;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mk = async (b) => { const p = await browser.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.setContent('<!doctype html><html><body></body></html>'); await p.addScriptTag({ content: fs.readFileSync(b, 'utf8') }); return p; };
const p = await mk('b-r2.js');
const N = 'Rydwan (woły)';
const arm = [-0.55, 1.35, -0.15], q = [0.55, 0.95, 0.05];
const views = [
  // prawe ramię i oszczep
  [-90, 5, ...arm, 1.5], [-40, 10, ...arm, 1.5], [-140, 10, ...arm, 1.5], [0, 10, ...arm, 1.5],
  // kołczan
  [90, 8, ...q, 1.6], [40, 20, ...q, 1.6], [140, 25, ...q, 1.6], [30, 65, ...q, 1.6],
];
const urls = [];
for (const v of views) urls.push(await p.evaluate(([n, v]) => window.zoom(n, ...v), [N, v]));
const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
save(outPng, await p.evaluate(([u]) => window.sheet(u, 4, 460), [urls]));
await browser.close();
