// Przyciski granic i szlaków w Chromium: ui/minimapHud.ts z pinu 07d2fbd72 obok prawdziwego main.ts portu.
// Uruchomienie z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/zrzut-chromium.mjs <pusty katalog roboczy>
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const top = resolve('.');
const tmp = resolve(process.argv[2]);
const front = join(top, 'src-tauri/frontend-v2');
const { bundle } = await import(join(front, 'tools/dom-harness/build.mjs'));
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
execFileSync('sh', ['-c', `git archive 07d2fbd72 gra/src gra/data | tar -x -C ${tmp}`], { cwd: top });
// Web: haki jak main.ts:26955-26968, odświeżanie jak toggleTradeRoutesOverlayOnMap i toggleTerritoryBorderOnMap.
writeFileSync(join(tmp, 'gra/src/entry.ts'), `
import { createMinimapHud } from './ui/minimapHud';
let borders = true, routes = true;
const minimap = createMinimapHud({ getMinimapData: () => null, layers: {
  onToggleTerritory() { borders = !borders; }, isTerritoryActive: () => borders,
  onToggleTradeRoutes() { routes = !routes; minimap.update(); }, isTradeRoutesActive: () => routes,
} });
document.body.append(minimap.el);
`);
mkdirSync(join(tmp, 'web'), { recursive: true });
await bundle([join(tmp, 'gra/src/entry.ts'), join(tmp, 'gra/src/ui/escapeOverlayStack.ts')], join(tmp, 'web'));
const stub = join(tmp, 'flow.ts');
writeFileSync(stub, 'export function showNewGameFlow(c: unknown) { (window as any).flow = c; }\nexport function hideNewGameFlow() {}\n');
await bundle([join(front, 'src/main.ts'), join(front, 'src/i18n/index.ts')], join(tmp, 'port'), {
  language: 'pl', alias: [{ from: join(front, 'src/ui/newGameFlow'), to: stub }],
});
const page = (src, body = '') => `<!doctype html><meta charset="utf-8"><body style="background:#20303c;margin:0">${body}<script type="module" src="${src}"></script>`;
const FILES = { '/web.html': page('/web/entry.js'), '/port.html': page('/port/main.js', '<div id="app" style="color:#ddd"></div>') };
const http = createServer((q, r) => {
  const path = join(tmp, q.url);
  const text = FILES[q.url] ?? (existsSync(path) ? readFileSync(path) : null);
  if (text === null) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(text);
}).listen(0);
const url = (path) => `http://127.0.0.1:${http.address().port}${path}`;

const frame = JSON.parse(readFileSync(join(front, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
Object.assign(frame.frame, { viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 1 }], cities: [], units: [] });
const constants = { newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
  maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50] };
const sent = [];
async function invoke(command, args) {
  if (command === 'get_language_setting') return 'pl';
  if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: '3d', view: '3d' };
  if (command === 'gpu3d_input') { sent.push(args.input); return null; }
  if (command === 'render_session') return { ...frame, sessionGeneration: 1 };
  const { requestId, contractVersion, command: c } = args.request;
  const extra = {};
  if (c.kind === 'get_new_game_catalog') extra.newGameCatalog = { civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants };
  if (c.kind === 'get_diplo_list') extra.diploList = { viewerOwnerId: 1, entries: [] };
  const state = { sessionId: 's', turn: 1, map: { width: 1, height: 1, tileCount: 1 }, params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
    selectedUnitId: null, units: [], cities: [], startPlan: { aiOwners: [] } };
  return { contractVersion, requestId, sessionGeneration: 1, result: { kind: 'state', state }, ...extra };
}
const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
const measure = (p) => p.evaluate(() => [...document.querySelectorAll('.civ-minimap-wrap, .civ-minimap-hud, .civ-minimap-tools, .mini-tool-btn, .mini-tool-btn svg')]
  .map((e) => {
    const b = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    return [e.className?.baseVal ?? e.className, e.tagName, ...[b.x, b.y, b.width, b.height].map(Math.round), c.borderColor, c.backgroundImage, c.color, e.title ?? ''].join(' | ');
  }));
for (const [w, h] of [[1280, 800], [1920, 1080]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const web = await context.newPage();
  const port = await context.newPage();
  for (const p of [web, port]) p.on('pageerror', (e) => errors.push(String(e)));
  await web.goto(url('/web.html'));
  await port.exposeFunction('rustInvoke', invoke);
  await port.addInitScript(() => {
    window.__TAURI__ = { core: { invoke: (c, a) => window.rustInvoke(c, a) }, event: { listen: async () => () => {} } };
  });
  await port.goto(url('/port.html'));
  await port.getByRole('button', { name: 'Nowa gra' }).click();
  await port.waitForFunction(() => window.flow);
  await port.evaluate(() => { void window.flow.onStart({ civId: 'grecja' }); });
  await port.locator('.mini-tool-btn').nth(1).waitFor();
  await port.waitForTimeout(300);
  for (const [name, click] of [['start', null], ['szlaki', 1], ['granice', 0]]) {
    if (click !== null) for (const p of [web, port]) await p.locator('.mini-tool-btn').nth(click).click();
    for (const p of [web, port]) await p.mouse.move(600, 100);
    await port.waitForTimeout(200);
    const [a, b] = [await measure(web), await measure(port)];
    console.log(`${w}x${h} ${name}: elementów web ${a.length}, port ${b.length}; tylko web:`, a.filter((x) => !b.includes(x)), 'tylko port:', b.filter((x) => !a.includes(x)));
  }
  if (w === 1280) {
    const clip = { x: 0, y: h - 260, width: 420, height: 260 };
    await web.screenshot({ path: join(import.meta.dirname, 'minimapa-web.png'), clip });
    await port.screenshot({ path: join(import.meta.dirname, 'minimapa-port.png'), clip });
  }
  await context.close();
}
await browser.close();
http.close();
console.log('wysłane stany:', sent.filter((i) => i.kind === 'mapUi').map((i) => [i.borders, i.tradeRoutes].join()));
console.log('błędy strony:', errors);
