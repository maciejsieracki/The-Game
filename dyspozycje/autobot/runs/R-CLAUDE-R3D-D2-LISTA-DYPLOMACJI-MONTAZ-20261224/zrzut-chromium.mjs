// Lista dyplomacji w Chromium: moduły web z pinu 07d2fbd72 obok prawdziwego main.ts portu, te same dane (odpowiedź
// silnika z src/diploList.fixture.mjs). Uruchomienie z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/zrzut-chromium.mjs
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
const { DIPLO_STEPS } = await import(join(front, 'src/diploList.fixture.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const step = DIPLO_STEPS[1];
const tmp = mkdtempSync(join(tmpdir(), 'dlist-chromium-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `git archive 07d2fbd72 gra/src gra/data | tar -x -C ${tmp}`], { cwd: top });
// Web: jak main.ts:8319-8396 i :26675, ale tylko z polami, które daje silnik; bez karty „Twoje państwo” (luka).
writeFileSync(join(tmp, 'gra/src/entry.ts'), `
import { createDiploListHud, diploListEntryFromRelation, isDiploListHudOpen, showDiploListHud } from './ui/diploListHud';
import { createMapToolbarHud } from './ui/mapToolbarHud';
import { treatyDisplayLabel } from './game/diplomacy-display';
const list = ${JSON.stringify(step.diploList)};
const name = (id: number) => id === list.viewerOwnerId ? 'Ty' : list.entries.find((e: any) => e.ownerId === id)!.name;
createDiploListHud({ getEntries: () => list.entries.map((e: any) => diploListEntryFromRelation({
  ...e, civ: e.name, activeTreaties: (e.treatyKinds ?? []).map(treatyDisplayLabel),
  warPartnerNames: e.warPartnerIds.map(name), alliancePartnerNames: e.alliancePartnerIds.map(name), dealPartnerNames: e.tradePartnerIds.map(name),
} as any)!), onSelectEntry() {}, onFocusCapital() {} });
const toolbar = createMapToolbarHud({ onOpenDiplomacy() { showDiploListHud(); toolbar.update(); },
  isDiploListActive: isDiploListHudOpen, getWarBadge: () => list.entries.filter((e: any) => e.tier === 0).length });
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

const frame = JSON.parse(readFileSync(join(front, 'src/rendering/fixtures/render-session-full.json'), 'utf8'));
Object.assign(frame.frame, { viewer: { ownerId: 1, fogActive: true }, owners: [{ ownerId: 1, color: 1 }], cities: [], units: [] });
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
  if (c.kind === 'get_diplo_list') extra.diploList = step.diploList;
  const state = { sessionId: 's', turn: 1, map: { width: 1, height: 1, tileCount: 1 }, params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] },
    selectedUnitId: null, units: [], cities: step.cities, startPlan: { aiOwners: [] } };
  return { contractVersion, requestId, sessionGeneration: 1, result: { kind: 'state', state }, ...extra };
}
const browser = await chromium.launch({ executablePath: detectChromium() });
const errors = [];
const measure = (p) => p.evaluate(() => [...document.querySelectorAll('.civ-diplo-list-hud, .civ-diplo-list-hud *, .civ-map-toolbar [data-act="diplo"]')]
  .filter((e) => !(e instanceof SVGElement) || e.tagName === 'svg')
  .map((e) => { const b = e.getBoundingClientRect(); return [e.className?.baseVal ?? e.className, e.tagName, ...[b.x, b.y, b.width, b.height].map(Math.round), e.children.length ? '' : e.textContent].join(' '); }));
const shot = (p, name) => p.screenshot({ path: join(import.meta.dirname, name) });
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
  const start = async () => {
    await port.goto(url('/port.html'));
    await port.getByRole('button', { name: /Nowa gra|New game/ }).click();
    await port.waitForFunction(() => window.flow);
    await port.evaluate(() => { void window.flow.onStart({ civId: 'grecja' }); });
    await port.locator('.civ-map-toolbar .badge').waitFor();
    await port.locator('.civ-map-toolbar [data-act="diplo"]').click();
    await port.locator('.civ-diplo-list-hud.open').waitFor();
    await port.waitForTimeout(300);
  };
  await web.locator('.civ-map-toolbar [data-act="diplo"]').click();
  await web.waitForTimeout(300);
  await start();
  const [a, b] = [await measure(web), await measure(port)];
  console.log(`${w}x${h}`, 'elementów web', a.length, 'port', b.length);
  console.log(' tylko web:', a.filter((x) => !b.includes(x)));
  console.log(' tylko port:', b.filter((x) => !a.includes(x)));
  await shot(web, `lista-web-${w}.png`);
  await shot(port, `lista-port-${w}.png`);
  if (w === 1280) {
    await port.locator('.dl-item').nth(1).click();
    await port.locator('#civ-hint-toast').waitFor();
    await shot(port, 'audiencja-port.png');
    language = 'en';
    await start();
    await shot(port, 'lista-port-en.png');
    language = 'pl';
  }
  await context.close();
}
await browser.close();
http.close();
console.log('błędy strony:', errors);
