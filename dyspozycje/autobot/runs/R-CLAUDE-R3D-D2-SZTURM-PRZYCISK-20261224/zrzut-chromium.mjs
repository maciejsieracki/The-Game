// Okno „oblegaj czy szturm” w Chromium: pin web 07d2fbd72 obok prawdziwego main.ts portu (Rust podstawiony, zdarzenie i
// odmowa z testdata/city-attack.json). Uruchomienie z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/zrzut-chromium.mjs
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const top = resolve('.');
const front = join(top, 'src-tauri/frontend-v2');
const { bundle } = await import(join(front, 'tools/dom-harness/build.mjs'));
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const tmp = mkdtempSync(join(tmpdir(), 'cac-chromium-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `git archive 07d2fbd72 gra/src gra/data | tar -x -C ${tmp}`], { cwd: top });
writeFileSync(join(tmp, 'gra/src/entry.ts'), `
import { showCityAttackChoice } from './ui/cityAttackChoice';
showCityAttackChoice({ tryb: 'oblezenie', oblegajacyOwnerId: 0,
  city: { id: '900', name: 'Twierdza', ownerId: 101, population: 3, maMur: true },
  atakujacy: { id: '7001', typeId: 'Wojownik', ownerId: 0 }, garnizonUnit: { id: '8001', typeId: 'Wojownik', ownerId: 101 },
} as any, { onSiege() {}, onStorm() {}, onCancel() {} });
`);
mkdirSync(join(tmp, 'web'));
await bundle([join(tmp, 'gra/src/entry.ts'), join(tmp, 'gra/src/ui/escapeOverlayStack.ts')], join(tmp, 'web'));
const stub = join(tmp, 'flow.ts');
writeFileSync(stub, 'export function showNewGameFlow(c: unknown) { (window as any).flow = c; }\nexport function hideNewGameFlow() {}\n');
await bundle([join(front, 'src/main.ts'), join(front, 'src/i18n/index.ts')], join(tmp, 'port'), {
  language: 'pl', alias: [{ from: join(front, 'src/ui/newGameFlow'), to: stub }],
});
const page = (src, body = '') => `<!doctype html><meta charset="utf-8"><body style="background:#20303c;margin:0">${body}<script type="module" src="${src}"></script>`;
const FILES = { '/web.html': page('/web/entry.js'), '/port.html': page('/port/main.js', '<div id="app"></div>') };
const http = createServer((q, r) => {
  const path = join(tmp, q.url);
  const text = FILES[q.url] ?? (existsSync(path) ? readFileSync(path) : null);
  if (text === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(text);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;

const fixture = JSON.parse(readFileSync(join(top, 'src-tauri/src/gpu3d/testdata/city-attack.json'), 'utf8'));
const frame = JSON.parse(readFileSync(join(front, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
Object.assign(frame.frame, { viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 1 }], cities: [], units: [] });
const constants = { newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
  maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50] };
const sent = [];
async function invoke(command, args) {
  if (command === 'get_language_setting') return 'pl';
  if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: '3d', view: '3d' };
  if (command === 'gpu3d_input') return null;
  if (command === 'render_session') return { ...frame, sessionGeneration: 1 };
  const { requestId, contractVersion, command: c } = args.request;
  if (c.kind === 'start_siege_storm') { sent.push(c); return { refused: fixture.refusals[0].error }; }
  const extra = c.kind === 'get_new_game_catalog' ? { newGameCatalog: { civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants } } : {};
  const state = { sessionId: 's', turn: 1, map: { width: 1, height: 1, tileCount: 1 }, params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
    selectedUnitId: 7001, units: [], cities: [{ id: 1, ownerId: 1, name: 'Rzym', position: { x: 1, y: 1 } }], startPlan: { aiOwners: [] } };
  return { contractVersion, requestId, sessionGeneration: 1, result: { kind: 'state', state }, ...extra };
}
const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
const boxes = {};
const measure = (p) => p.evaluate(() => [...document.querySelectorAll('.civ-cac, .civ-cac *')].filter((e) => !(e instanceof SVGElement) || e.tagName === 'svg')
  .map((e) => { const b = e.getBoundingClientRect(); return [e.className?.baseVal ?? e.className, e.tagName, ...[b.x, b.y, b.width, b.height].map(Math.round)].join(' '); }));
for (const [w, h] of [[1280, 800], [400, 700]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const web = await context.newPage();
  await web.goto(url('/web.html'));
  await web.waitForSelector('.civ-cac');
  const port = await context.newPage();
  for (const p of [web, port]) p.on('pageerror', (e) => errors.push(String(e)));
  await port.exposeFunction('rustInvoke', invoke);
  await port.addInitScript(() => {
    window.handlers = {};
    window.__TAURI__ = {
      core: { invoke: async (c, a) => { const r = await window.rustInvoke(c, a); if (r?.refused) throw r.refused; return r; } },
      event: { listen: async (n, f) => { (window.handlers[n] ??= []).push(f); return () => {}; } },
    };
  });
  await port.goto(url('/port.html'));
  await port.getByRole('button', { name: 'Nowa gra' }).click();
  await port.waitForFunction(() => window.flow);
  await port.evaluate(() => { void window.flow.onStart({ civId: 'grecja' }); });
  await port.waitForSelector('.civ-minimap-hud');
  await port.evaluate((e) => window.handlers['map3d://city-attack'].forEach((f) => f({ payload: e })), { ...fixture.event, sessionGeneration: 1 });
  await port.waitForSelector('.civ-cac');
  await port.waitForTimeout(300);
  boxes[`${w}x${h}`] = { web: await measure(web), port: await measure(port) };
  if (w === 1280) await web.screenshot({ path: join(import.meta.dirname, `okno-web-${w}.png`) });
  await port.screenshot({ path: join(import.meta.dirname, `okno-port-${w}.png`) });
  if (w === 1280) {
    await port.locator('.civ-cac [data-act="storm"]').dblclick();
    await port.waitForSelector('#civ-hint-toast');
    await port.screenshot({ path: join(import.meta.dirname, 'odmowa-port.png') });
  }
  await context.close();
}
await browser.close();
http.close();
for (const [size, { web, port }] of Object.entries(boxes)) {
  console.log(size, 'elementów web', web.length, 'port', port.length);
  console.log(' tylko web:', web.filter((x) => !port.includes(x)));
  console.log(' tylko port:', port.filter((x) => !web.includes(x)));
}
console.log('komendy po podwójnym kliknięciu:', JSON.stringify(sent), 'błędy strony:', errors);
