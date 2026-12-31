/*
 * zestawienie.cjs — zrzuty w prawdziwej przeglądarce (Chromium, SwiftShader) ze scalonego units.ts.
 *   zestawienie-scalone.png — jednostki G4, G8 i G9 w widoku mapy (kamera skosem);
 *   bitwa-orientacja.png    — jednostki, których widok bitwy zmienia G4: `widok='bitwa'`, obrót korzenia 0,
 *                             widok z góry; przód (+Z) jest u DOŁU kadru (żółta kreska).
 * Listy jednostek biorą się z pomiary/routing.json.
 * Użycie: node zestawienie.cjs <katalog gra/ scalony> <pomiary/routing.json> <katalog zrzutów>
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const [graDir, routingFile, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
const req = (m) => require(path.join(graDir, 'node_modules', m));
const esbuild = req('esbuild');
const { chromium } = req('playwright');

const rows = JSON.parse(fs.readFileSync(routingFile, 'utf8')).results.filter((x) => x.lang === 'pl' && x.source !== 'base');
const pick = (view) => rows.filter((x) => x.view === view).sort((a, b) => a.source.localeCompare(b.source))
  .map((x) => ({ pl: x.pl, cat: x.category, grupa: x.source.toUpperCase() }));
const SHEETS = [
  { file: 'zestawienie-scalone.png', view: 'mapa', list: pick('mapa'), cols: 4 },
  // Konie, których w widoku mapy G4 nie zmienia (różnica jest tylko w obrocie) — stąd osobna lista.
  { file: 'bitwa-orientacja.png', view: 'bitwa', list: pick('bitwa').filter((u) => u.grupa === 'G4'), cols: 5 },
];

const entry = `
import * as THREE from 'three';
import { buildUnitModel } from './src/render/units';
const SHEETS = ${JSON.stringify(SHEETS)};
const W = 300, H = 380;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
window.__png = SHEETS.map((s) => {
  const sheet = document.createElement('canvas');
  sheet.width = W * s.cols; sheet.height = H * Math.ceil(s.list.length / s.cols);
  const ctx = sheet.getContext('2d');
  s.list.forEach((u, i) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05), new THREE.AmbientLight(0xffffff, 0.3));
    const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
    const g = buildUnitModel(u.cat, 0xd23b2e, u.pl, s.view);
    if (s.view === 'bitwa') g.rotation.set(0, 0, 0);
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    let cam;
    if (s.view === 'bitwa') {
      const half = Math.max(size.x / 2, size.z / 2 * W / H, 0.3) * 1.2;
      cam = new THREE.OrthographicCamera(-half, half, half * H / W, -half * H / W, 0.01, 100);
      cam.position.set(c.x, 5, c.z); cam.up.set(0, 0, -1); cam.lookAt(c.x, 0, c.z);
    } else {
      cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 200);
      const e = 14 * Math.PI / 180, y = 30 * Math.PI / 180;
      const d = Math.max(size.y, size.x, size.z) * 3.0 + 0.3;
      cam.position.set(c.x + Math.sin(y) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(y) * Math.cos(e) * d);
      cam.lookAt(c);
    }
    renderer.render(scene, cam);
    const x = (i % s.cols) * W, yy = Math.floor(i / s.cols) * H;
    ctx.drawImage(renderer.domElement, x, yy);
    ctx.fillStyle = '#000b'; ctx.fillRect(x, yy, W, 22);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(u.grupa + ' · ' + u.pl, x + 6, yy + 16);
    if (s.view === 'bitwa') { ctx.fillStyle = '#ffd400'; ctx.fillRect(x + W / 2 - 30, yy + H - 8, 60, 6); }
  });
  return sheet.toDataURL('image/png');
});
`;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'int1046-shot-'));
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
  await page.waitForFunction(() => !!window.__png, undefined, { timeout: 240000 });
  const urls = await page.evaluate(() => window.__png);
  fs.mkdirSync(outDir, { recursive: true });
  urls.forEach((u, i) => fs.writeFileSync(path.join(outDir, SHEETS[i].file), Buffer.from(u.split(',')[1], 'base64')));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`modele: ${SHEETS.map((s) => s.list.length).join(' + ')}, błędy konsoli: ${errors.length}`, errors.slice(0, 5));
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
