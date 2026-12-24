// Panele „mur” i „siły” w Chromium: moduł web z pinu 07d2fbd72 obok zbudowanej strony battle-panels.html portu, te same
// stany (testdata/battle-panels.json i stany graniczne). Porównuje DOM, prostokąty wszystkich elementów i piksele.
// Z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/chromium-panele.mjs KATALOG_DIST
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const top = resolve('.');
const front = join(top, 'src-tauri/frontend-v2');
const dist = resolve(process.argv[2]);
const { bundle } = await import(join(front, 'tools/dom-harness/build.mjs'));
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const tmp = mkdtempSync(join(tmpdir(), 'panele-chromium-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const pin = (path) => execFileSync('git', ['show', `07d2fbd72:gra/${path}`], { cwd: top, encoding: 'utf8', maxBuffer: 1 << 26 });
mkdirSync(join(tmp, 'pin'));
for (const f of ['siegeHud1E.ts', 'battleHudTheme.ts']) writeFileSync(join(tmp, 'pin', f), pin(`src/battle/${f}`));
writeFileSync(join(tmp, 'pin/entry.ts'), "import * as hud from './siegeHud1E';\n(window as any).hud = hud;\n");
await bundle([join(tmp, 'pin/entry.ts'), join(tmp, 'pin/battleHudTheme.ts')], join(tmp, 'web'));
// Prawdziwy index.html pinu (style bazowe), z panelami zamiast gry.
const webPage = pin('index.html').replace('/src/main.ts', '/web/entry.js');
const http = createServer((q, r) => {
  const path = q.url.startsWith('/web/') ? join(tmp, q.url) : join(dist, q.url);
  const body = q.url === '/web.html' ? webPage : existsSync(path) ? readFileSync(path) : null;
  if (body === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;

const { scenes } = JSON.parse(readFileSync(join(top, 'src-tauri/src/gpu3d/testdata/battle-panels.json'), 'utf8'));
const last = scenes[1].web.at(-1);
const damaged = { ...last, gateOpen: false, wallState: 'segmentDamaged' };
const states = [scenes[1].web[0], ...scenes[1].web.filter((_, i) => i % 8 === 1), last,
  { ...damaged, wallIntegrityPct: 73 }, { ...damaged, wallIntegrityPct: 46 }, { ...damaged, wallIntegrityPct: 45 }];
const BREACH = { gateBreached: 'Wyłom w bramie głównej', segmentDamaged: 'Uszkodzenie segmentu muru', whole: 'Mur miejski' };

const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
let bad = 0;
const boxes = (p) => p.evaluate(() => [...document.querySelectorAll('[data-siege-panel], [data-siege-panel] *')].map((e) => {
  const b = e.getBoundingClientRect(); const s = getComputedStyle(e);
  return [e.tagName, b.x, b.y, b.width, b.height, s.color, s.fontFamily, s.fontSize, s.pointerEvents].join(' '); }));
for (const [width, height] of [[1280, 800], [1920, 1080], [900, 600], [640, 480], [400, 260]]) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'pl-PL' });
  const [web, port] = [await context.newPage(), await context.newPage()];
  for (const p of [web, port]) p.on('pageerror', (e) => errors.push(String(e)));
  await web.goto(url('/web.html'));
  await web.waitForFunction(() => window.hud);
  await port.addInitScript(() => {
    window.calls = [];
    window.__TAURI__ = { core: { invoke: async (c, a) => { window.calls.push([c, a]); return null; } }, event: { listen: async (_n, f) => { window.show = f; return () => {}; } } };
  });
  await port.goto(url('/battle-panels.html'));
  await port.waitForFunction(() => window.calls.length === 1);
  for (const p of [web, port]) await p.addStyleTag({ content: 'html, body { background: #5a8a6a !important; }' });
  let same = 0;
  for (const [i, state] of states.entries()) {
    await web.evaluate(([{ wallState: _w, ...s }, breachLabel]) => {
      document.querySelectorAll('[data-battle]').forEach((e) => e.remove());
      const overlay = document.body.appendChild(document.createElement('div'));
      overlay.dataset.battle = '';
      Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '9999' }); // battleScene.ts:2819-2829, bez tła i sceny
      window.hud.mountSiegeHud1E(overlay, {});
      window.hud.setSiegeHudVisible(true);
      window.hud.updateSiegeHud1E({ ...s, breachLabel });
      window.hud.layoutSiegeHud1E({ rosterLeftPx: 16, railRightPx: 88, topPanelPx: 114, bottomReservePx: 0 }); // :13851-13870
    }, [state, BREACH[state.wallState]]);
    await port.evaluate(([seq, siege]) => window.show({ payload: { seq, language: 'pl', panels: { siege } } }), [i + 1, state]);
    const [a, b] = [await boxes(web), await boxes(port)];
    const dom = await Promise.all([web, port].map((p) => p.evaluate(() => document.querySelector('[data-siege-panel]').parentElement.innerHTML)));
    const [x, y] = [await web.screenshot(), await port.screenshot()];
    const told = await port.evaluate(() => window.calls.at(-1)[1].input);
    const drawn = await port.evaluate(() => [...document.querySelectorAll('[data-siege-panel]')].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, false].join(); }));
    const ok = JSON.stringify(a) === JSON.stringify(b) && dom[0] === dom[1] && x.equals(y)
      && told.seq === i + 1 && JSON.stringify(told.rects.map((r) => [r.x, r.y, r.width, r.height, r.input].join())) === JSON.stringify(drawn);
    if (ok) same += 1; else { bad += 1; console.log('ROZNICA', width, height, i, a.filter((l, k) => l !== b[k]).slice(0, 3), x.equals(y)); }
    if (width === 1280 && [0, states.length - 3, states.length - 1].includes(i)) {
      writeFileSync(join(tmp, `web-${i}.png`), x); writeFileSync(join(tmp, `port-${i}.png`), y);
    }
  }
  console.log(`${width}x${height}: ${same}/${states.length} stanow zgodnych (DOM, prostokaty, style, piksele, zgloszony uklad)`);
  await context.close();
}
await browser.close();
http.close();
const row = (i) => ['(', join(tmp, `web-${i}.png`), join(tmp, `port-${i}.png`), '-crop', '1280x340+0+90', '+repage', '+append', ')'];
execFileSync('convert', [...row(0), ...row(states.length - 3), ...row(states.length - 1), '-append', '-resize', '1600x', '-strip', '-colors', '128', join(import.meta.dirname, 'zrzuty/web-lewo-port-prawo.png')]);
console.log(`bledy stron: ${errors.length}; roznice: ${bad}`);
process.exitCode = errors.length || bad ? 1 : 0;
