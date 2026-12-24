// Pomiar w prawdziwym Chromium: czy klawisze kamery przewijają okno main, bez bitwy i w bitwie.
// Uruchomienie z src-tauri/frontend-v2: CHROMIUM=/usr/bin/google-chrome node <ten plik> [plik cameraKeys.ts sprzed zmiany]
// Prawdziwy main.ts; sztuczne są kreator (od razu startuje grę) i strona Rust (odpowiedzi jak w main.cameraKeys.test.mjs).
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve('.');
const { bundle } = await import(pathToFileURL(join(root, 'tools/dom-harness/build.mjs')));
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = mkdtempSync(join(tmpdir(), 'przewijanie-'));
const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, 'export function showNewGameFlow(c: any): void { void c.onStart({ civId: "grecja" }); }\nexport function hideNewGameFlow(): void {}\n');
const alias = [{ from: join(root, 'src/ui/newGameFlow'), to: stub }];
let cameraKeys = null;
if (process.argv[2]) {
  cameraKeys = readFileSync(resolve(process.argv[2]), 'utf8').replace(/'\.\/(\w+)\.ts'/g, (_, m) => `'${join(root, 'src/controller', m)}.ts'`);
  mkdirSync(join(out, 'przed'));
  writeFileSync(join(out, 'przed/cameraKeys.ts'), cameraKeys);
  alias.push({ from: join(root, 'src/controller/cameraKeys'), to: join(out, 'przed/cameraKeys.ts') });
}
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], join(out, 'js'), { language: null, alias });

const frame = JSON.parse(readFileSync('src/rendering/fixtures/render-session-full.json', 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 420 } });
const html = readFileSync('index.html', 'utf8').replace(/<script[^>]*src="[^"]*main\.ts"[^>]*><\/script>/, '<script type="module" src="/main.js"></script>');
await page.route('http://gra.test/**', (route) => {
  const name = new URL(route.request().url()).pathname.slice(1);
  if (name === '') return route.fulfill({ contentType: 'text/html', body: html });
  if (readdirSync(join(out, 'js')).includes(name)) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(out, 'js', name)) });
  return route.fulfill({ status: 404, body: '' });
});
await page.addInitScript((frame) => {
  const state = {
    sessionId: 's-1', turn: 1, map: { width: frame.map.width, height: frame.map.height, tileCount: 1 },
    params: { civId: 'grecja', civName: 'Grecy', unsupportedFeatures: [] }, units: [], cities: [],
    startPlan: { playerStartHex: { x: 1, y: 1 }, playerStartCityName: 'Ateny', aiOwners: [] },
  };
  const constants = {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  };
  const listeners = {};
  window.emit = (name, payload) => (listeners[name] ?? []).forEach((f) => f({ payload }));
  window.sent = [];
  window.__TAURI__ = {
    event: { async listen(name, f) { (listeners[name] ??= []).push(f); return () => {}; } },
    core: {
      async invoke(command, args) {
        if (command === 'get_language_setting') return 'pl';
        if (command === 'get_map_view') return { available: true, stored: '3d', view: '3d' };
        if (command === 'gpu3d_input') { window.sent.push(args.input); return null; }
        if (command === 'render_session') return { ...structuredClone(frame), sessionGeneration: 1 };
        const { requestId, contractVersion, command: engine } = args.request;
        const response = { contractVersion, requestId, sessionGeneration: 1, result: { kind: 'state', state } };
        if (engine.kind !== 'get_new_game_catalog') return response;
        return { ...response, newGameCatalog: { civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants } };
      },
    },
  };
}, frame);
await page.goto('http://gra.test/');
await page.getByRole('button', { name: 'Nowa gra' }).click();
await page.locator('[data-role="settings"]').waitFor({ state: 'attached' });
// Panel, który się przewija w pionie i w poziomie, z fokusem w środku; do tego pole tekstowe.
await page.evaluate(() => {
  const panel = document.createElement('div');
  panel.id = 'panel';
  panel.tabIndex = 0;
  panel.style.cssText = 'position:fixed;top:0;left:0;width:200px;height:200px;overflow:auto;z-index:99999;background:#fff';
  panel.innerHTML = '<div style="width:3000px;height:3000px"><input id="pole" value="abc"></div>';
  document.body.append(panel);
});
const look = () => page.evaluate(() => {
  const p = document.getElementById('panel');
  const n = window.sent.length;
  window.sent = [];
  return [p.scrollLeft, p.scrollTop, n];
});
for (const phase of ['bez bitwy', 'bitwa', 'po bitwie']) {
  if (phase !== 'bez bitwy') await page.evaluate((on) => window.emit('map3d://battle', on), phase === 'bitwa');
  const row = [];
  for (const key of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'KeyS', 'Equal', 'PageDown']) {
    await page.evaluate(() => { const p = document.getElementById('panel'); p.scrollTo(500, 500); p.focus({ preventScroll: true }); });
    await look();
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
    const [x, y, sent] = await look();
    row.push(`${key} ${x - 500},${y - 500} (wysłane ${sent})`);
  }
  await page.locator('#pole').fill('abc');
  await page.locator('#pole').focus();
  await page.keyboard.type('wsad+-');
  row.push(`pole: ${await page.locator('#pole').inputValue()}`);
  console.log(`${phase}: ${row.join('; ')}`);
}
await browser.close();
