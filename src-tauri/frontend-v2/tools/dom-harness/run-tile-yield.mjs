#!/usr/bin/env node
/**
 * run-tile-yield.mjs (R-CLAUDE-TILE-YIELD-B-20261222): tile yield panel in headless Chromium.
 *
 * Vite bundle of the real modules (SVG map, hex selection, `presentHexInfo`, `locales/pl`, brand icons); a click on
 * the map sends `get_tile_yield` to a stand-in engine (answer shape = `HexYieldDto` as serialised by `bridge.rs`).
 * Checks: the query, the web texts of breakdown / total / terrain resources, visible 16 px icons, no page errors.
 * Run: `node tools/dom-harness/run-tile-yield.mjs [--mutate] [--chromium <path>] [--playwright <dir>]`
 * (`--mutate`: the engine answers for another hex, expected rc=1). EXIT: 0 = OK; 1 = assertion failed; 2 = harness error.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectChromium } from './chromium-path.mjs';

const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const args = process.argv.slice(2);
const argOf = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const mutate = args.includes('--mutate');
const PW_DIR = argOf('--playwright') ?? process.env.PLAYWRIGHT_DIR ?? '/opt/node-tools/node_modules/playwright';

let vite;
let chromium;
try { vite = await import('vite'); } catch (e) { console.error(`brak vite: ${e.message}`); process.exit(2); }
try { ({ chromium } = createRequire(join(PW_DIR, 'package.json'))(PW_DIR)); } catch (e) { console.error(`brak Playwright w ${PW_DIR}: ${e.message}`); process.exit(2); }
const chromiumPath = detectChromium(argOf('--chromium'));

const src = (p) => JSON.stringify(join(V2_ROOT, 'src', p));
const ENTRY = `
import { projectVisibleMap, center } from ${src('rendering/visibleMap.ts')};
import { renderVisibleMapSvg } from ${src('rendering/visibleMapSvg.ts')};
import { attachHexSelection } from ${src('controller/hexSelection.ts')};
import { presentHexInfo } from ${src('controller/hexInfoPresenter.ts')};
import { tileIcon } from ${src('ui/hexTileYieldIcons.ts')};
import { t, tryT } from ${src('i18n/index.ts')};

const hexes = [];
for (let r = 0; r < 4; r += 1) for (let q = 0; q < 6; q += 1) hexes.push({ coord: { q, r }, terenBazowy: 'wzgorza', rzekaKrawedzie: [] });
const map = { width: 6, height: 4, seed: 1, hexes, rivers: [], riverRenderPaths: [] };
const hex = { q: 2, r: 1 };
const hexState = [];
hexState[hex.r * 6 + hex.q] = { nakladka: 'las', ulepszenie: 'tartak', ulepszenia: ['tartak'] };
const frame = { turn: 1, units: [], hexState, fog: { state: new Array(24).fill(2) }, cities: [{ id: 1, ownerId: 1, hex, population: 1 }] };
const rendered = { sessionGeneration: 1, map, frame };
const commands = [];
const send = async (command) => {
  commands.push(command);
  return { tileYield: {
    hex: { q: command.q + ((window as any).__mutate ? 1 : 0), r: command.r }, era: 1,
    total: { food: 1, labor: 6, tax: 3, wood: 20, stone: 2, clay: 0, ore: 0, ironOre: 0 },
    parts: [
      { kind: 'terrain', key: null, delta: { food: 2, labor: 2, tax: 1 } },
      { kind: 'forest', key: null, delta: { food: -1, labor: 3, tax: 2 } },
      { kind: 'improvement', key: 'tartak', delta: { food: 0, labor: 1, tax: 0 } },
    ],
    production: [{ improvementKey: 'tartak', resourceKey: 'drewno', amount: 113 }],
  } };
};
const svg = renderVisibleMapSvg(document, projectVisibleMap(map), { width: 6, height: 4, sessionGeneration: 1 });
const info = document.createElement('div');
info.id = 'info';
document.body.append(svg, info);
let picked = null;
attachHexSelection(svg, { width: 6, height: 4, onHexSelected: (h) => {
  picked = h;
  void presentHexInfo({ doc: document, container: info, hex: h, rendered, state: null, t, tryT, icon: tileIcon, send, isCurrent: () => picked === h });
} });
const [cx, cy] = center(hex);
const box = svg.viewBox.baseVal;
const rect = svg.getBoundingClientRect();
const scale = Math.min(rect.width / box.width, rect.height / box.height);
(window as any).__click = {
  x: rect.left + (rect.width - box.width * scale) / 2 + (cx - box.x) * scale,
  y: rect.top + (rect.height - box.height * scale) / 2 + (cy - box.y) * scale,
};
(window as any).__commands = commands;
`;

const EXPECTED = {
  'hex-built-improvement': ['Tartak (postawione) +113 Drewno/t→ plony miasta:  1'],
  'hex-terrain-resource': [' +20 Drewno/t · przy 👤', ' +2 Kamień/t · przy 👤'],
  'hex-yield-food': [' Żywność 1 ( Żywność: 2 -1 las · przy 👤)'],
  'hex-yield-labor': [' Praca 6 ( Praca: 2 +3 las +1 Tartak (postawione) · przy 👤)'],
  'hex-yield-tax': [' Podatek 3 ( Podatek: 1 +2 las · przy 👤)'],
  'hex-yield-total': ['Razem (miasto):  1 ·  6 ·  3'],
};

const tmp = mkdtempSync(join(tmpdir(), 'civ-tile-yield-'));
let rc = 0;
try {
  writeFileSync(join(tmp, 'index.html'), '<!doctype html><html lang="pl"><meta charset="utf-8"><body style="background:#1a1a2e;color:#eee;font-family:monospace"><script type="module" src="./entry.ts"></script></body></html>');
  writeFileSync(join(tmp, 'entry.ts'), ENTRY);
  const out = join(tmp, 'out');
  await vite.build({ root: tmp, base: './', configFile: false, logLevel: 'silent', build: { outDir: out, emptyOutDir: true } });

  const server = createServer((req, res) => {
    const file = join(out, normalize(req.url === '/' ? '/index.html' : req.url));
    try {
      const body = readFileSync(file);
      res.setHeader('content-type', extname(file) === '.js' ? 'text/javascript' : 'text/html; charset=utf-8');
      res.end(body);
    } catch {
      res.statusCode = file.endsWith('favicon.ico') ? 204 : 404;
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({ executablePath: chromiumPath });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 }, locale: 'pl-PL' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    if (mutate) await page.addInitScript(() => { window.__mutate = true; });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction('window.__click', null, { timeout: 15000 });
    const click = await page.evaluate(() => window.__click);
    await page.mouse.click(click.x, click.y);
    await page.waitForSelector('[data-role="hex-yields"], [data-role="hex-yield-error"]', { timeout: 15000 });
    const result = await page.evaluate((roles) => ({
      commands: window.__commands,
      rows: Object.fromEntries(roles.map((r) => [r, [...document.querySelectorAll(`[data-role="${r}"]`)].map((n) => n.textContent)])),
      icons: [...document.querySelectorAll('.cp-yield-ic svg')].map((n) => Math.round(n.getBoundingClientRect().width)),
    }), Object.keys(EXPECTED));
    const failures = [];
    const check = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${name}: ${JSON.stringify(got)} != ${JSON.stringify(want)}`); };
    check('commands', result.commands, [{ kind: 'get_tile_yield', q: 2, r: 1 }]);
    for (const [role, want] of Object.entries(EXPECTED)) check(role, result.rows[role], want);
    if (result.icons.length === 0 || result.icons.some((w) => w !== 16)) failures.push(`icons: ${JSON.stringify(result.icons)}`);
    if (errors.length) failures.push(`page errors: ${JSON.stringify(errors)}`);
    if (failures.length) { rc = 1; console.error(failures.join('\n')); }
    else console.log(`OK: panel rows ${Object.keys(EXPECTED).length}, icons ${result.icons.length} x 16px, errors 0`);
  } finally {
    await browser.close();
    server.close();
  }
} catch (e) {
  console.error(`harness error: ${e.stack ?? e}`);
  rc = 2;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(rc);
