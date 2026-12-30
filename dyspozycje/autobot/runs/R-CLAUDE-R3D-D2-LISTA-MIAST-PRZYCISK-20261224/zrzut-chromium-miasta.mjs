// City list in Chromium: web modules from the pin 07d2fbd72 (gra/src/ui/cityListHud.ts, mapToolbarHud.ts) next to the
// real port main.ts, on the same data (engine answers for two player cities and one foreign city). The web side gets
// only the fields the engine sends (production name, garrison, capital, population), as the port does; the gaps are
// listed in tabela-lista-miast.md. Run from the root of the topic worktree:
//   node dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/zrzut-chromium-miasta.mjs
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
const tmp = mkdtempSync(join(tmpdir(), 'clist-chromium-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `git archive 07d2fbd72 gra/src gra/data | tar -x -C ${tmp}`], { cwd: top });

// Same data on both sides. Cities of the viewer (owner 1): Rzym (capital, production Stolarnia, two units inside),
// Ostia (no production, no units). A city of owner 2 (Ateny) is left out by both lists.
const CITY_ROWS = [
  { id: 10, name: 'Rzym', population: 3, isCapital: true, productionName: 'Stolarnia', garrison: 2 },
  { id: 11, name: 'Ostia', population: 1, isCapital: false, productionName: undefined, garrison: 0 },
];
// The web entries, built the way buildPlayerCityListEntries builds them (main.ts:8190-8215), without the fields
// the engine does not send (productionProgress, productionMax, productionQueueEmpty, manualTryb).
const webEntries = CITY_ROWS.map((c) => ({
  id: String(c.id), name: c.name, population: c.population, productionName: c.productionName,
  metaLine: c.garrison > 0 ? `Garnizon: ${c.garrison}` : undefined, garrison: c.garrison, isCapital: c.isCapital,
}));
writeFileSync(join(tmp, 'gra/src/entry.ts'), `
import { createCityListHud } from './ui/cityListHud';
import { createMapToolbarHud } from './ui/mapToolbarHud';
const entries: any[] = ${JSON.stringify(webEntries)};
let list: any = null;
const toolbar: any = createMapToolbarHud({
  onOpenCities() { if (list.isOpen()) list.hide(); else list.show(); toolbar.update(); },
  isCityListActive: () => list?.isOpen() ?? false, // render() runs before the list exists
  getWarBadge: () => 0,
});
list = createCityListHud({ getCities: () => entries, onSelectCity() { list.hide(); }, onClose() { toolbar.update(); } });
`);
mkdirSync(join(tmp, 'web'));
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

// Frame of the port: the full fixture, with the two player cities and their units in the same shape the engine sends.
const frame = JSON.parse(readFileSync(join(front, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
const HOME = { q: 126, r: 63 };
const OSTIA = { q: 130, r: 66 };
const ATHENS = { q: 57, r: 54 };
const engineCities = [
  { id: 10, ownerId: 1, name: 'Rzym', population: 3, isCapital: true, position: HOME, prod: 'Stolarnia' },
  { id: 11, ownerId: 1, name: 'Ostia', population: 1, isCapital: false, position: OSTIA, prod: null },
  { id: 12, ownerId: 2, name: 'Ateny', population: 5, isCapital: true, position: ATHENS, prod: 'Mur' },
];
const engineUnits = [
  { id: 1, ownerId: 1, hex: HOME, inGarnizon: true },
  { id: 2, ownerId: 1, hex: HOME, inGarnizon: true },
  { id: 3, ownerId: 1, hex: { q: 120, r: 60 }, inGarnizon: false },
];
Object.assign(frame.frame, {
  viewer: { ownerId: 1, fogActive: true },
  owners: [{ ownerId: 1, color: 1 }, { ownerId: 2, color: 2 }],
  cities: engineCities.map((c) => ({ id: c.id, ownerId: c.ownerId, hex: c.position, name: c.name, population: c.population,
    badge: { prodItemName: c.prod, isCapital: c.isCapital } })),
  units: engineUnits.map((u) => ({ id: u.id, ownerId: u.ownerId, typeId: 'Wojownik', hex: u.hex, ruchMax: 2, ruchLeft: 2,
    hp: 10, hpMax: 10, inGarnizon: u.inGarnizon, isGeneral: false })),
});
const constants = { newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
  maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50] };
let language = 'pl';
async function invoke(command, args) {
  if (command === 'get_language_setting') return language;
  if (command === 'get_map_view' || command === 'focus_map3d') return { available: true, stored: '3d', view: '3d' };
  if (command === 'gpu3d_input') return null;
  if (command === 'render_session') return { ...frame, sessionGeneration: 1 };
  const { requestId, contractVersion, command: c } = args.request;
  const extra = {};
  if (c.kind === 'get_new_game_catalog') extra.newGameCatalog = { civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants };
  const state = { sessionId: 's', turn: 1, map: { width: 1, height: 1, tileCount: 1 }, params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
    selectedUnitId: null, units: [], cities: engineCities.map(({ prod, position, ...city }) => ({ ...city, position: { x: position.q, y: position.r } })), startPlan: { aiOwners: [] } };
  return { contractVersion, requestId, sessionGeneration: 1, result: { kind: 'state', state }, ...extra };
}
const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
// Boxes and texts of the list and of its medallion, in document order.
const measure = (p) => p.evaluate(() => [...document.querySelectorAll('.civ-city-list-hud, .civ-city-list-hud *, .civ-map-toolbar [data-act="cities"]')]
  .filter((e) => !(e instanceof SVGElement) || e.tagName === 'svg')
  .map((e) => { const b = e.getBoundingClientRect(); return [e.className?.baseVal ?? e.className, e.tagName, ...[b.x, b.y, b.width, b.height].map(Math.round), e.children.length ? '' : e.textContent].join(' '); }));
const shot = (p, name) => p.screenshot({ path: join(import.meta.dirname, name) });
const summary = [];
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
  const startPort = async () => {
    await port.goto(url('/port.html'));
    await port.getByRole('button', { name: /Nowa gra|New game/ }).click();
    await port.waitForFunction(() => window.flow);
    await port.evaluate(() => { void window.flow.onStart({ civId: 'grecja' }); });
    await port.locator('.civ-map-toolbar .badge').first().waitFor().catch(() => {});
    await port.locator('.civ-map-toolbar [data-act="cities"]').waitFor();
  };
  await web.locator('.civ-map-toolbar [data-act="cities"]').click();
  await web.locator('.civ-city-list-hud.open').waitFor();
  await web.waitForTimeout(300);
  await startPort();
  await port.locator('.civ-map-toolbar [data-act="cities"]').click();
  await port.locator('.civ-city-list-hud.open').waitFor();
  await port.waitForTimeout(300);
  const [a, b] = [await measure(web), await measure(port)];
  console.log(`${w}x${h} elements web ${a.length} port ${b.length}`);
  console.log(' only web:', a.filter((x) => !b.includes(x)));
  console.log(' only port:', b.filter((x) => !a.includes(x)));
  const rows = (p) => p.evaluate(() => [...document.querySelectorAll('.civ-city-list-hud.open .sl-item')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
  console.log(' rows web:', await rows(web));
  console.log(' rows port:', await rows(port));
  summary.push({ w, h, same: JSON.stringify(a) === JSON.stringify(b) });
  await shot(web, `lista-miast-web-${w}.png`);
  await shot(port, `lista-miast-port-${w}.png`);
  // Closing with the medallion on both sides: the same toggle.
  await web.locator('.civ-map-toolbar [data-act="cities"]').click();
  await port.locator('.civ-map-toolbar [data-act="cities"]').click();
  await port.waitForTimeout(200);
  console.log(' closed by a second press web:', (await web.locator('.civ-city-list-hud.open').count()) === 0,
    'port:', (await port.locator('.civ-city-list-hud.open').count()) === 0);
  await context.close();
}
await browser.close();
http.close();
console.log('same boxes and texts per size:', summary);
console.log('page errors:', errors);
