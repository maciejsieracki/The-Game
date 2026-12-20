#!/usr/bin/env node
/**
 * run-mapa-duza.mjs — `npm run harness:mapa-duza` (R-CLAUDE-MAPA-CHROMIUM-TEST-A-20261220).
 *
 * Render mapy 168×120 (20 160 kafli; wzorzec danych jak test w src/rendering/visibleMapSvg.test.mjs / MAPGEN-B)
 * przez `projectVisibleMap` + `renderVisibleMapSvg` w headless Chromium (Playwright). Asercje:
 *   - liczba `<path data-terrain>` == liczba typów terenu obecnych w danych (jedna ścieżka na teren),
 *   - suma `data-tiles` == szerokość × wysokość, brak `<polygon>`,
 *   - brak błędów konsoli i wyjątków strony.
 * Czas renderu (projekcja + budowa SVG + layout/malowanie) jest tylko ZAPISYWANY (próg informacyjny, nie bramka).
 * Opcje: `--mutate` (wstrzykuje drugą ścieżkę na teren — oczekiwane rc=1), `--chromium <ścieżka>`, `--playwright <katalog>`.
 * EXIT: 0 = OK; 1 = asercja nie przeszła; 2 = błąd harnessu (brak Chromium/Playwright/esbuild).
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectChromium } from './chromium-path.mjs';

const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const args = process.argv.slice(2);
const argOf = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const mutate = args.includes('--mutate');
const PW_DIR = argOf('--playwright') ?? process.env.PLAYWRIGHT_DIR ?? '/opt/node-tools/node_modules/playwright';
const INFO_THRESHOLD_MS = 2000; // informacyjny: przekroczenie tylko oznaczane w wyniku
const WIDTH = 168;
const HEIGHT = 120;
const TERRAINS = ['laka', 'rownina', 'wzgorza', 'gory', 'plytkie_morze', 'morze', 'pustynia', 'polarny'];

const require = createRequire(import.meta.url);
let esbuild;
let chromium;
try { esbuild = require('esbuild'); } catch (e) { console.error(`brak esbuild: ${e.message}`); process.exit(2); }
try { ({ chromium } = createRequire(join(PW_DIR, 'package.json'))(PW_DIR)); } catch (e) { console.error(`brak Playwright w ${PW_DIR}: ${e.message}`); process.exit(2); }
const chromiumPath = detectChromium(argOf('--chromium'));

const tmp = mkdtempSync(join(tmpdir(), 'civ-mapa-duza-'));
let rc = 0;
try {
  const entry = join(tmp, 'entry.ts');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(entry, `import { projectVisibleMap } from ${JSON.stringify(join(V2_ROOT, 'src/rendering/visibleMap.ts'))};\n`
    + `import { renderVisibleMapSvg } from ${JSON.stringify(join(V2_ROOT, 'src/rendering/visibleMapSvg.ts'))};\n`
    + `(globalThis as any).__mapa = { projectVisibleMap, renderVisibleMapSvg };\n`);
  const bundle = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', platform: 'browser', logLevel: 'silent' });
  const script = bundle.outputFiles[0].text;

  const hexes = [];
  for (let r = 0; r < HEIGHT; r += 1) for (let q = 0; q < WIDTH; q += 1) hexes.push({ coord: { q, r }, terenBazowy: TERRAINS[(q * 7 + r * 3) % TERRAINS.length], rzekaKrawedzie: [] });
  const riverHexes = [{ q: 10, r: 10 }, { q: 11, r: 10 }, { q: 12, r: 11 }];
  const map = { width: WIDTH, height: HEIGHT, seed: 1, hexes, rivers: [{ hexes: riverHexes, kind: 'main' }], riverRenderPaths: [riverHexes] };
  const expectedTerrains = new Set(hexes.map((h) => h.terenBazowy)).size;

  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const consoleErrors = [];
  try {
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ content: script });
    const res = await page.evaluate(async ({ map, mutate }) => {
      const { projectVisibleMap, renderVisibleMapSvg } = globalThis.__mapa;
      const t0 = performance.now();
      const projection = projectVisibleMap(map);
      const t1 = performance.now();
      const svg = renderVisibleMapSvg(document, projection, { width: map.width, height: map.height, sessionGeneration: 1 });
      document.body.append(svg);
      if (mutate) { const p = svg.querySelector('path[data-terrain]'); svg.append(p.cloneNode(true)); }
      svg.getBoundingClientRect(); // wymusza layout
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); // malowanie
      const t2 = performance.now();
      const paths = [...svg.querySelectorAll('path[data-terrain]')];
      return {
        projectMs: t1 - t0, renderMs: t2 - t1, totalMs: t2 - t0,
        pathCount: paths.length,
        distinctDataTerrains: new Set(paths.map((p) => p.getAttribute('data-terrain'))).size,
        tileSum: paths.reduce((s, p) => s + Number(p.getAttribute('data-tiles')), 0),
        polygons: svg.querySelectorAll('polygon').length,
        polylines: svg.querySelectorAll('polyline').length,
        tileCountAttr: svg.getAttribute('data-tile-count'),
      };
    }, { map, mutate });

    const checks = [
      [`liczba <path> (${res.pathCount}) == liczba typów terenu w danych (${expectedTerrains})`, res.pathCount === expectedTerrains],
      [`unikalne data-terrain (${res.distinctDataTerrains}) == liczba <path> (jedna ścieżka na teren)`, res.distinctDataTerrains === res.pathCount],
      [`suma data-tiles (${res.tileSum}) == ${WIDTH * HEIGHT}`, res.tileSum === WIDTH * HEIGHT],
      [`brak <polygon> (${res.polygons})`, res.polygons === 0],
      [`data-tile-count == ${WIDTH * HEIGHT}`, res.tileCountAttr === String(WIDTH * HEIGHT)],
      [`brak błędów konsoli/strony (${consoleErrors.length})`, consoleErrors.length === 0],
    ];
    for (const [name, ok] of checks) { console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`); if (!ok) rc = 1; }
    for (const e of consoleErrors) console.log(`  konsola: ${e}`);
    const over = res.totalMs > INFO_THRESHOLD_MS;
    console.log(`CZAS (informacyjnie, bez bramki): projekcja ${res.projectMs.toFixed(0)} ms, SVG+layout+paint ${res.renderMs.toFixed(0)} ms, razem ${res.totalMs.toFixed(0)} ms (próg informacyjny ${INFO_THRESHOLD_MS} ms: ${over ? 'PRZEKROCZONY' : 'w normie'})`);
    console.log(`WYNIK ${JSON.stringify({ map: `${WIDTH}x${HEIGHT}`, mutate, ...res, consoleErrors: consoleErrors.length, rc })}`);
  } finally {
    await browser.close();
  }
} catch (e) {
  console.error(`błąd harnessu: ${e.stack ?? e}`);
  rc = 2;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(rc);
