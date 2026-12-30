import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'out'; const what = (process.argv[3] ?? 'broda,lokiec,stats').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync('index.html', '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + process.cwd() + '/index.html');
await page.waitForFunction(() => window.H);
const save = (f, url) => writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const SC = await page.evaluate(() => window.H.SC);
const vw = (yaws, elev, dist, ty, fov) => yaws.map((yaw) => ({ yaw, elev, dist, ty: ty * SC, fov }));
const sheet = async (f, units, vers, lods, views, cw, ch) => save(`${out}/${f}`, await page.evaluate((a) => window.H.sheet(...a), [units, vers, lods, views, cw, ch]));
if (what.includes('broda')) {
  await sheet('broda-lucznik.png', ['Lucznik'], ['przed', 'po'], ['pelna', 'daleka'], vw([320, 350, 0, 40, 90, 115], 4, 0.8, 1.5), 330, 330);
  await sheet('broda-pelna.png', ['Wojownik', 'Zwiadowca'], ['przed', 'po'], ['pelna'], vw([320, 350, 90, 115], 4, 0.8, 1.5), 330, 330);
}
if (what.includes('lokiec')) await sheet('lokiec.png', ['Zwiadowca'], ['przed', 'po'], ['pelna', 'daleka'], vw([0, 50, 100, 180, -50, -100], 10, 1.0, 1.35), 330, 330);
if (what.includes('gra')) await sheet('widok-gry.png', ['Lucznik', 'Zwiadowca'], ['przed', 'po'], ['pelna'], [0, 40, 100, -40].map((yaw) => ({ yaw, elev: 40, dist: 1.5, ty: 0.34, fov: 24 })), 300, 330);
if (what.includes('stats')) { const r = []; for (const v of ['przed', 'po']) for (const u of ['Wojownik', 'Oszczepnik', 'Lucznik', 'Zwiadowca']) r.push(await page.evaluate((a) => window.H.stats(...a), [v, u])); console.table(r); writeFileSync(`${out}/stats.json`, JSON.stringify(r, null, 1)); }
await browser.close();
