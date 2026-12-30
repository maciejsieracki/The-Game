/*
 * zestawienie.cjs — zrzut w prawdziwej przeglądarce: 18 jednostek G5/G6/G7 zbudowanych ze scalonego units.ts.
 * Użycie: node zestawienie.cjs <katalog gra/ scalony> <pomiary/routing.json> <wynik.png>
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const [graDir, routingFile, outPng] = process.argv.slice(2).map((p) => path.resolve(p));
const req = (m) => require(path.join(graDir, 'node_modules', m));
const esbuild = req('esbuild');
const { chromium } = req('playwright');

const list = JSON.parse(fs.readFileSync(routingFile, 'utf8')).results
  .filter((x) => x.lang === 'pl' && x.source !== 'base')
  .sort((a, b) => a.source.localeCompare(b.source))
  .map((x) => ({ pl: x.pl, cat: x.category, grupa: x.source.toUpperCase() }));

const entry = `
import * as THREE from 'three';
import { buildUnitModel } from './src/render/units';
const LIST = ${JSON.stringify(list)};
const W = 300, H = 380, COLS = 6;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
const sheet = document.createElement('canvas');
sheet.width = W * COLS; sheet.height = H * Math.ceil(LIST.length / COLS);
const ctx = sheet.getContext('2d');
LIST.forEach((u, i) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05), new THREE.AmbientLight(0xffffff, 0.3));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  scene.add(buildUnitModel(u.cat, 0xd23b2e, u.pl));
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 200);
  const e = 14 * Math.PI / 180, y = 30 * Math.PI / 180, d = 2.7;
  cam.position.set(Math.sin(y) * Math.cos(e) * d, 0.42 + Math.sin(e) * d, Math.cos(y) * Math.cos(e) * d);
  cam.lookAt(0, 0.42, 0);
  renderer.render(scene, cam);
  const x = (i % COLS) * W, yy = Math.floor(i / COLS) * H;
  ctx.drawImage(renderer.domElement, x, yy);
  ctx.fillStyle = '#000b'; ctx.fillRect(x, yy, W, 22);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(u.grupa + ' · ' + u.pl, x + 6, yy + 16);
});
window.__png = sheet.toDataURL('image/png');
`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'int1045-shot-'));
  esbuild.buildSync({
    stdin: { contents: entry, resolveDir: graDir, loader: 'ts', sourcefile: 'entry.ts' },
    bundle: true, format: 'iife', outfile: path.join(tmp, 'b.js'), absWorkingDir: graDir, logLevel: 'error',
    loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.mp3': 'dataurl' },
  });
  fs.writeFileSync(path.join(tmp, 'i.html'), '<!doctype html><meta charset="utf-8"><body><script src="b.js"></script>');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.join(tmp, 'i.html'));
  await page.waitForFunction(() => !!window.__png, undefined, { timeout: 180000 });
  const url = await page.evaluate(() => window.__png);
  fs.writeFileSync(outPng, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`modele: ${list.length}, błędy konsoli: ${errors.length}`, errors.slice(0, 5));
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
