import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mk = async (b) => { const p = await browser.newPage(); await p.setContent('<!doctype html><html><body></body></html>'); await p.addScriptTag({ content: fs.readFileSync(b, 'utf8') }); return p; };
const a = await mk('b-r1.js'), b = await mk('b-r2.js');
const res = {};
const sumer = [];
for (const [k, n] of [['egipt', 'Łucznik egipski'], ['sumer', 'Łucznik sumeryjski']]) {
  res[k] = [];
  for (const [yaw, el] of [[28, 15], [160, 20], [-70, 15], [180, 60]]) {
    const args = [n, [yaw, el, 0, 1.15, 0, 3.0]];
    const u1 = await a.evaluate(([n, v]) => window.zoom(n, ...v), args), u2 = await b.evaluate(([n, v]) => window.zoom(n, ...v), args);
    res[k].push(await b.evaluate(([x, y]) => window.diff(x, y), [u1, u2]));
    if (k === 'sumer') sumer.push([u1, u2]);
  }
}
console.log('rozne piksele r1 (surowe) vs r2 (scalone), z 211600:', JSON.stringify(res));
const url = await b.evaluate(([u]) => window.sheet(u, 4, 460), [[...sumer.map((x) => x[0]), ...sumer.map((x) => x[1])]]);
fs.writeFileSync('sumer-glowa-r1-r2.png', Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
