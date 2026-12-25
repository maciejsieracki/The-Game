// Panel „Tempo + minimapa” w Chromium: panel web z pinu 07d2fbd72 (kod wycięty z battleScene.ts) obok zbudowanej strony
// battle-panels.html portu, te same stany prawdziwego szturmu (testdata/battle-minimap.json). Porównuje DOM, prostokąty,
// style, piksele całego okna i samej minimapy, a potem gesty prawdziwą myszą przeglądarki.
// Z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/chromium-minimapa.mjs KATALOG_DIST
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const top = resolve('.');
const front = join(top, 'src-tauri/frontend-v2');
const data = join(top, 'src-tauri/src/gpu3d/testdata');
const dist = resolve(process.argv[2]);
const require = createRequire(import.meta.url);
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const { webSource } = require(join(data, 'gen-battle-minimap.cjs'));
const { chromium } = require(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const pin = (path) => execFileSync('git', ['show', `07d2fbd72:gra/${path}`], { cwd: top, encoding: 'utf8', maxBuffer: 1 << 26 });
const webPage = pin('index.html').replace(/<script type="module"[^>]*><\/script>/, `<script>window.Scene = (function () {${webSource().replace(/<\/script>/g, '')}})();</script>`);
const http = createServer((q, r) => {
  const path = join(dist, q.url);
  const body = q.url === '/web.html' ? webPage : existsSync(path) ? readFileSync(path) : null;
  if (body === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;

const fixture = JSON.parse(readFileSync(join(data, 'battle-minimap.json'), 'utf8'));
const states = fixture.storms.flatMap((s) => s.moments.filter((m, i) => i % 7 === 0 || m.walls.length || m.gate).map((m, i) => ({
  terrain: [...s.terrain].map((t, k) => (m.web.opened.includes(k) ? '0' : t)).join(''),
  units: m.web.units, viewport: m.web.viewport,
  tempo: { paused: i % 3 === 1, speedIdx: i % 10, speedMax: 9, speedMul: 2 ** (i % 10) },
})));

const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
let bad = 0;
/** Element panelu, jego potomkowie: prostokąty i style; bez świadomych różnic (nagłówek rozstawiania, przycisk AUTO). */
const boxes = (p) => p.evaluate(() => {
  const wrap = document.querySelector('canvas[width="180"]').parentElement.parentElement;
  return [wrap, ...wrap.querySelectorAll('*')].filter((e) => e.getClientRects().length).map((e) => {
    const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
    const auto = e.closest('button') === [...wrap.querySelectorAll('button')].at(-1);
    return [e.tagName, b.x, b.y, b.width, b.height, s.color, s.font, s.opacity, s.zIndex, s.backgroundImage, s.border, s.boxShadow,
      s.pointerEvents, auto ? '' : s.cursor, auto ? '' : e.title, e.childElementCount ? '' : e.textContent].join('|');
  });
});
/** Z kopii: odczyt samego canvasa minimapy zmieniłby sposób, w jaki przeglądarka go rysuje i skaluje. */
const canvasPixels = (p) => p.evaluate(() => {
  const copy = Object.assign(document.createElement('canvas'), { width: 180, height: 120 });
  copy.getContext('2d').drawImage(document.querySelector('canvas[width="180"]'), 0, 0);
  return copy.toDataURL();
});
async function pages(width, height, scale) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'pl-PL' });
  const [web, port] = [await context.newPage(), await context.newPage()];
  for (const p of [web, port]) p.on('pageerror', (e) => errors.push(String(e)));
  await web.goto(url('/web.html'));
  await web.waitForFunction(() => window.Scene);
  await port.addInitScript(() => {
    window.calls = [];
    window.__TAURI__ = { core: { invoke: async (c, a) => { window.calls.push([c, a]); return null; } }, event: { listen: async (_n, f) => { window.show = f; return () => {}; } } };
  });
  await port.goto(url('/battle-panels.html'));
  await port.waitForFunction(() => window.calls.length === 1);
  for (const p of [web, port]) await p.addStyleTag({ content: 'html, body { background: #5a8a6a !important; }' });
  return { context, web, port };
}
/** Jedna scena na stronę, jak w grze: przeglądarka skaluje świeży canvas inaczej niż wielokrotnie odczytany. */
const showWeb = (page, state) => page.evaluate((st) => {
  const units = st.units.map(([q, r, mine]) => ({ q, r, side: mine ? 'atk' : 'def' }));
  if (!window.scene) {
    const overlay = document.body.appendChild(document.createElement('div'));
    Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '9999' }); // battleScene.ts:2819-2829, bez tła i sceny
    window.scene = new window.Scene({ overlay, canvas: { clientWidth: innerWidth, clientHeight: innerHeight }, tiles: [] });
    window.scene._buildMinimapOverlay();
  }
  const s = window.scene;
  s.terrainMap.tiles = Array.from(st.terrain, Number);
  if (st.viewport) s._computeMinimapViewport = () => st.viewport;
  s.atk = units;
  s._setSpeedIdx(st.tempo.speedIdx);
  if (st.tempo.paused !== s.paused) s._togglePause();
  s._drawMinimap();
}, state);
let seq = 0;
const showPort = (page, { terrain, ...state }) => page.evaluate(([n, st, text]) => window.show({ payload: { seq: n, language: 'pl', panels: {
  siege: null, battle: 1, field: { cols: 68, rows: 156, terrain: text }, ...st } } }), [seq += 1, state, terrain]);

for (const [width, height, scale] of [[1280, 800, 1], [1920, 1080, 1], [900, 600, 1], [640, 480, 1], [400, 260, 1], [230, 150, 1], [1280, 800, 2], [900, 600, 2], [1280, 800, 1.5]]) {
  const { context, web, port } = await pages(width, height, scale);
  let same = 0;
  for (const [i, state] of states.entries()) {
    await showWeb(web, state);
    await showPort(port, state);
    const [a, b] = [await boxes(web), await boxes(port)];
    const [m, n] = [await canvasPixels(web), await canvasPixels(port)];
    // Cała strona od nowa: przy dorysowaniu fragmentu przeglądarka inaczej wygładza rogi ramki.
    for (const p of [web, port]) await p.evaluate(async () => {
      const frame = () => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
      document.body.style.display = 'none'; await frame(); document.body.style.display = ''; await frame();
    });
    const [x, y] = [await web.screenshot(), await port.screenshot()];
    const told = await port.evaluate(() => window.calls.at(-1)[1].input);
    const box = b[0].split('|').slice(1, 5).map(Number);
    const layout = told.seq === seq && JSON.stringify(told.rects) === JSON.stringify([{ x: box[0], y: box[1], width: box[2], height: box[3], input: true }]);
    if (JSON.stringify(a) === JSON.stringify(b) && m === n && x.equals(y) && layout) same += 1;
    else { bad += 1; console.log('ROZNICA', width, height, scale, i, a.filter((l, k) => l !== b[k]).slice(0, 2), b.filter((l, k) => l !== a[k]).slice(0, 2), m === n, x.equals(y), layout); }
    if (width === 900 && scale === 2 && i === 4) { writeFileSync(join(tmpdir(), 'mm-web.png'), x); writeFileSync(join(tmpdir(), 'mm-port.png'), y); }
    if (i === 0) var first = b[0].split('|').slice(1, 5).join(' ');
  }
  console.log(`${width}x${height} DPI ${scale}: ${same}/${states.length} stanow zgodnych (DOM, prostokaty, style, piksele okna i minimapy, zgloszony uklad); panel x y w h = ${first}`);
  await context.close();
}

// Gesty prawdziwą myszą: web rusza swoją kamerą sam, dla portu kamerę liczy kod pinu z wiadomości strony (droga w Rust:
// siege_tests.rs, te same wiadomości). Rozmiary jak wyżej.
for (const [width, height, scale] of [[1280, 800, 1], [900, 600, 2], [400, 260, 1]]) {
  const { context, web, port } = await pages(width, height, scale);
  const state = { ...states[0], viewport: null };
  await showWeb(web, state);
  await showPort(port, states[0]);
  const box = await port.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const at = (fx, fy) => [box.x + box.w * fx, box.y + box.h * fy];
  const results = [];
  const run = async (name, does) => {
    await port.evaluate(() => { window.calls.length = 0; });
    for (const p of [web, port]) await does(p.mouse);
    const want = await web.evaluate(() => [window.scene.camTarget.x, window.scene.camTarget.z]);
    const sent = await port.evaluate(() => window.calls.map((c) => c[1].input.input));
    const got = await web.evaluate((inputs) => {
      window.mine ??= { x: 33, z: 77 };
      for (const i of inputs) {
        if (i.do === 'grab') window.grab = { ...window.mine };
        if (i.do === 'drag') window.mine = { x: window.grab.x - i.dx * 68, z: window.grab.z - i.dy * 156 };
        if (i.do === 'go') window.mine = { x: i.col, z: i.row };
      }
      return [window.mine.x, window.mine.z];
    }, sent);
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) bad += 1;
    results.push(`${name}=${ok ? 'zgodne' : `ROZNICA ${got} / ${want}`}[${want.map((v) => v.toFixed(1))}]`);
  };
  await run('klik', async (m) => { await m.move(...at(0.3, 0.6)); await m.down(); await m.up(); });
  await run('klik 5 px obok', async (m) => { await m.move(...at(0.5, 0.5)); await m.down(); await m.move(at(0.5, 0.5)[0] + 5, at(0.5, 0.5)[1]); await m.up(); });
  await run('przeciagniecie', async (m) => { await m.move(...at(0.5, 0.5)); await m.down(); await m.move(...at(0.62, 0.41), { steps: 5 }); await m.up(); });
  await run('przeciagniecie poza panel', async (m) => { await m.move(...at(0.5, 0.5)); await m.down(); await m.move(5, 5, { steps: 6 }); await m.up(); });
  // Dwa przyciski naraz: numery przycisków w zdarzeniach mają być takie, jak w gestach fixture.
  await port.evaluate(() => {
    window.dom = [];
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(type, (e) => window.dom.push([type, e.button, e.buttons].join(' ')), true);
  });
  await run('przeciaganie, drugi przycisk w trakcie', async (m) => {
    await m.move(...at(0.5, 0.5)); await m.down(); await m.move(...at(0.55, 0.55)); await m.down({ button: 'right' });
    await m.move(...at(0.6, 0.52)); await m.up(); await m.move(...at(0.65, 0.4)); await m.up({ button: 'right' });
  });
  const dom = await port.evaluate(() => window.dom.splice(0));
  const wanted = ['pointermove -1 0', 'pointerdown 0 1', 'pointermove -1 1', 'pointermove 2 3', 'pointermove -1 3', 'pointermove 0 2', 'pointermove -1 2', 'pointerup 2 0'];
  if (JSON.stringify(dom) !== JSON.stringify(wanted)) { bad += 1; console.log('ROZNICA zdarzen', dom); }
  await run('klik prawym', async (m) => { await m.move(...at(0.4, 0.3)); await m.down({ button: 'right' }); await m.up({ button: 'right' }); });
  await run('ruch po puszczeniu', async (m) => { await m.move(...at(0.2, 0.2)); });
  await run('klik w przycisk nie rusza kamery', async (m) => { await m.click(box.x + 70, box.y - 20); });
  console.log(`gesty ${width}x${height} DPI ${scale}: ${results.join('; ')}`);
  await context.close();
}
await browser.close();
http.close();
execFileSync('convert', [join(tmpdir(), 'mm-web.png'), join(tmpdir(), 'mm-port.png'), '-crop', '560x400+1240+800', '+repage', '+append', '-strip', '-colors', '128', join(import.meta.dirname, 'zrzuty/web-lewo-port-prawo.png')]);
console.log(`bledy stron: ${errors.length}; roznice: ${bad}`);
for (const e of errors.slice(0, 3)) console.log(e);
process.exitCode = errors.length || bad ? 1 : 0;
