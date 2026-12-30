import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'out'; const what = (process.argv[3] ?? 'close,band,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync('index.html', '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + process.cwd() + '/index.html');
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const SC = await page.evaluate(() => window.H.SC);
const U = ['Wojownik', 'Oszczepnik', 'Lucznik', 'Zwiadowca'];
const sheet = async (f, u, v, l, views, cw, ch) => save(`${out}/${f}`, await page.evaluate((a) => window.H.sheet(...a), [u, v, l, views, cw, ch]));
const vw = (yaws, elev, dist = 1.15, ty = 1.62) => yaws.map((yaw) => ({ yaw, elev, dist, ty: ty * SC }));
if (what.includes('close')) for (const u of U) await sheet(`glowa-${u.toLowerCase()}.png`, [u], ['przed', 'po'], ['pelna', 'daleka'], vw([80, 100, 130, -80, -100, -130], 6), 300, 330);
if (what.includes('around')) for (const u of ['Wojownik', 'Oszczepnik']) await sheet(`opaska-${u.toLowerCase()}.png`, [u], ['przed', 'po'], ['pelna'], vw([0, 45, 90, 135, 180, 225, 270, 315], 22, 1.3, 1.65), 300, 330);
if (what.includes('body')) await sheet('cale-po.png', U, ['po'], ['pelna'], [0, 40, 100, 180, -100].map((yaw) => ({ yaw, elev: 12, dist: 2.3, ty: 0.34 * 1 })), 330, 420);
if (what.includes('band')) { const r = []; for (const v of ['przed', 'po']) for (const u of ['Wojownik', 'Oszczepnik']) for (const l of ['pelna', 'daleka']) for (const q of [0.045, 0.3]) r.push(await page.evaluate((a) => window.H.bandCheck(...a), [v, u, l, q])); for (const x of r) console.log(JSON.stringify(x)); writeFileSync(`${out}/opaska-test.json`, JSON.stringify(r, null, 1)); }
if (what.includes('stats')) { const r = []; for (const v of ['przed', 'po']) for (const u of U) r.push(await page.evaluate((a) => window.H.stats(...a), [v, u])); console.table(r); writeFileSync(`${out}/stats.json`, JSON.stringify(r, null, 1)); }
await browser.close();
