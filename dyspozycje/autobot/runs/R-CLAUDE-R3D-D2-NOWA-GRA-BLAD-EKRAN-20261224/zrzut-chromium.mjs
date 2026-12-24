// Ekran „Nie udało się utworzyć gry” i kreator po powrocie w Chromium: prawdziwe main.ts i newGameFlow.ts, Rust podstawiony.
// Uruchomienie z katalogu głównego worktree: node dyspozycje/autobot/runs/<ID>/zrzut-chromium.mjs
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const front = resolve('src-tauri/frontend-v2');
const { bundle } = await import(join(front, 'tools/dom-harness/build.mjs'));
const { detectChromium } = await import(join(front, 'tools/dom-harness/chromium-path.mjs'));
const { wizardCatalog } = await import(join(front, 'src/newGameWizard.fixture.mjs'));
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright'));
const tmp = mkdtempSync(join(tmpdir(), 'new-game-error-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
await bundle([join(front, 'src/main.ts'), join(front, 'src/i18n/index.ts')], tmp, { language: null });
const page0 = readFileSync(join(front, 'index.html'), 'utf8').replace('/src/main.ts', '/main.js');
const http = createServer((q, r) => {
  const path = join(tmp, q.url);
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }).end(page0); return; }
  if (!existsSync(path)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }).end(readFileSync(path));
}).listen(0);

const browser = await chromium.launch({ executablePath: detectChromium() });
for (const language of ['pl', 'en']) for (const [width, height] of [[1280, 800], [400, 700]]) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const sent = [];
  await page.exposeFunction('rustInvoke', async (command, args) => {
    if (command === 'get_language_setting') return language;
    if (command === 'get_map_view') return { available: false, stored: null, view: '2d' };
    const { requestId, contractVersion, command: c } = args.request;
    if (c.kind === 'create_session') {
      sent.push(c.params);
      return { refused: { code: 'engine_rejected', message: 'invalid map size: 0 x 0' } };
    }
    return { contractVersion, requestId, result: { kind: 'state', state: {} }, newGameCatalog: wizardCatalog(c) };
  });
  await page.addInitScript(() => {
    window.__TAURI__ = {
      core: { invoke: async (c, a) => { const r = await window.rustInvoke(c, a); if (r?.refused) throw r.refused; return r; } },
      event: { listen: async () => () => {} },
    };
  });
  await page.goto(`http://127.0.0.1:${http.address().port}/`);
  await page.locator('#app > section > button').last().click();
  await page.locator('.cta-hero').click();
  for (let i = 0; i < 3; i += 1) await page.locator('.nav .nb.next').click();
  const create = page.locator('.civ-newgame .content > button.nb.next');
  await create.press('Enter');
  await page.waitForSelector('.civ-newgame-error');
  const shot = (name) => page.screenshot({ path: join(here, `${name}-${language}-${width}.png`) });
  await shot('blad');
  const measured = await page.evaluate(() => {
    const box = document.querySelector('.civ-newgame-error').getBoundingClientRect();
    return { box: [box.x, box.y, box.width, box.height].map(Math.round), focus: document.activeElement.textContent,
      overflowX: document.documentElement.scrollWidth > innerWidth, inert: document.querySelectorAll('[inert]').length };
  });
  await page.locator('.civ-newgame-error summary').click();
  if (language === 'pl') await shot('szczegoly');
  await page.locator('.civ-newgame-error button').focus();
  await page.keyboard.press('Enter');
  await create.waitFor();
  if (language === 'pl' && width === 400) await shot('powrot');
  await create.click();
  await page.waitForSelector('.civ-newgame-error');
  await page.keyboard.press('Escape');
  await create.waitFor();
  console.log(JSON.stringify({ language, width, ...measured, sent: sent.length, same: JSON.stringify(sent[0]) === JSON.stringify(sent[1]), errors }));
  await context.close();
}
await browser.close();
http.close();
