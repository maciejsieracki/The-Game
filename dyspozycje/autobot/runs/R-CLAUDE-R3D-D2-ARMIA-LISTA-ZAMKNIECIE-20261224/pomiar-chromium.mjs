// Pomiar D2-47: kiedy web zamyka listę armii. Prawdziwy armyListHud.ts / hudPanelDismiss.ts z pinu 07d2fbd72 w Chromium,
// prawdziwe gesty myszy na canvasie; obok ta sama mysz na prawdziwym public/map3d/input.js portu (czy wysyła `mouseDown`).
// Uruchomienie z korzenia worktree (node_modules frontendu zainstalowane, playwright w $PW_DIR/node_modules):
//   PW_DIR=/opt/node-tools node dyspozycje/autobot/runs/<ID>/pomiar-chromium.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const front = join(repo, 'src-tauri/frontend-v2');
const { chromium } = createRequire(join(process.env.PW_DIR ?? '/opt/node-tools', 'x.js'))('playwright');
const { detectChromium } = await import(pathToFileURL(join(front, 'tools/dom-harness/chromium-path.mjs')).href);
const { bundle } = await import(pathToFileURL(join(front, 'tools/dom-harness/build.mjs')).href);
const tmp = mkdtempSync(join(tmpdir(), 'd2-47-'));
let failed = 0;
try {
  execFileSync('sh', ['-c', `git -C "${repo}" archive 07d2fbd72 gra/src gra/data | tar -x -C "${tmp}"`]);
  const entry = join(tmp, 'gra/src/ui/pomiar.ts');
  writeFileSync(entry, "export * from './armyListHud';\nexport { top } from './escapeOverlayStack';\n");
  await bundle([entry, join(tmp, 'gra/src/ui/hudPanelDismiss.ts')], join(tmp, 'out'), {});
  const files = execFileSync('find', [join(tmp, 'out'), '-name', '*.js'], { encoding: 'utf8' }).trim().split('\n');
  const browser = await chromium.launch({ executablePath: detectChromium() });
  const context = await browser.newContext({ viewport: { width: 800, height: 500 } });
  await context.route('http://pomiar/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/web') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"><canvas id="c" width="800" height="500" style="position:fixed;inset:0"></canvas>' });
    if (path === '/map3d/input.js') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(front, 'public/map3d/input.js'), 'utf8') });
    if (path === '/map3d/') return route.fulfill({ contentType: 'text/html', body: readFileSync(join(front, 'public/map3d/index.html'), 'utf8') });
    const file = files.find((f) => f.endsWith(path));
    return file ? route.fulfill({ contentType: 'text/javascript', body: readFileSync(file, 'utf8') }) : route.fulfill({ status: 404, body: '' });
  });
  const web = await context.newPage();
  await web.goto('http://pomiar/web');
  await web.evaluate(async () => {
    window.hud = await import('/pomiar.js');
    window.log = [];
    hud.createArmyListHud({
      getArmies: () => [{ id: '1', name: 'Wojownik', unitCount: 1, hexLabel: '(1, 1)' }], onSelectArmy: () => {}, onClose: () => log.push('close'),
    });
    const c = document.getElementById('c');
    for (const type of ['mousedown', 'mouseup', 'contextmenu']) c.addEventListener(type, (e) => { e.preventDefault(); log.push(type + (hud.isArmyListHudOpen() ? ':open' : ':closed')); });
  });
  const map = await context.newPage();
  await map.addInitScript(() => { window.sent = []; window.__TAURI__ = { core: { invoke: async (_c, { input }) => { sent.push(input.kind); } } }; });
  await map.goto('http://pomiar/map3d/');
  const at = { x: 600, y: 250 };
  const button = (b) => async (m) => { await m.down({ button: b }); await m.up({ button: b }); };
  // [nazwa, przygotowanie przed otwarciem listy, gest, czy ma zamknąć]
  const cases = [
    ['lewy klik', null, button('left'), true],
    ['sam lewy nacisk (przed mouseup)', null, (m) => m.down(), true],
    ['przeciąganie', null, async (m) => { await m.down(); await m.move(at.x + 90, at.y); await m.up(); }, true],
    ['prawy przycisk', null, button('right'), true],
    ['środkowy przycisk', null, button('middle'), true],
    ['kółko', null, (m) => m.wheel(0, 100), false],
    ['ruch myszy', null, (m) => m.move(at.x - 50, at.y + 20), false],
    ['samo puszczenie przycisku', (m) => m.down(), (m) => m.up(), false],
    ['drugi przycisk, gdy pierwszy jest wciśnięty', (m) => m.down(), (m) => m.down({ button: 'right' }), false],
  ];
  for (const [name, before, gesture, want] of cases) {
    const got = [];
    for (const page of [web, map]) {
      const isWeb = page === web;
      await page.bringToFront();
      await page.mouse.move(at.x, at.y);
      if (before) await before(page.mouse);
      await page.evaluate((w) => { if (w) { hud.showArmyListHud(); log.length = 0; } else sent.length = 0; }, isWeb);
      await gesture(page.mouse);
      await page.waitForTimeout(60);
      got.push(await page.evaluate((w) => (w ? { closed: !hud.isArmyListHudOpen(), esc: hud.top()?.id ?? null, log: [...log] } : sent.includes('mouseDown')), isWeb));
      for (const b of ['left', 'right', 'middle']) await page.mouse.up({ button: b });
    }
    const ok = got[0].closed === want && got[1] === want;
    if (!ok) failed += 1;
    console.log(`${ok ? 'OK  ' : 'ZLE '} ${name}: web zamyka=${got[0].closed}, port wysyla mouseDown=${got[1]}; web: ${got[0].log.join(', ') || '-'}; stos Escape: ${got[0].esc ?? 'pusty'}`);
  }
  console.log(`Chromium ${browser.version()}`);
  await browser.close();
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
