#!/usr/bin/env node
/**
 * run-mapa-duza.mjs — `npm run harness:mapa-duza` (R-CLAUDE-MAPA-CHROMIUM-TEST-A-20261220).
 *
 * Render mapy 168×120 (20 160 kafli; wzorzec danych jak test w src/rendering/visibleMapSvg.test.mjs / MAPGEN-B)
 * przez `projectVisibleMap` + `renderVisibleMapSvg` w headless Chromium (Playwright). Asercje:
 *   - liczba `<path data-terrain>` == liczba typów terenu obecnych w danych (jedna ścieżka na teren),
 *   - suma `data-tiles` == szerokość × wysokość, brak `<polygon>`,
 *   - brak błędów konsoli i wyjątków strony.
 * In addition (R-CLAUDE-RENDER-PAYLOAD-B-20261220): the same map as the full `render_session` DTO and as the compact answer in the `format: 4` layout
 * (the JS encoder is only in the harness, per the schema in src-tauri/src/render_payload.rs, `WIRE_FORMAT`): JSON SIZE of both answers (compact <= 500 kB)
 * and the time and correctness of `decodeRenderSession` (deep equality with the full DTO) in the same browser.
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
    + `import { decodeRenderSession } from ${JSON.stringify(join(V2_ROOT, 'src/rendering/renderPayload.ts'))};\n`
    + `import { attachHexSelection } from ${JSON.stringify(join(V2_ROOT, 'src/controller/hexSelection.ts'))};\n`
    + `import { center } from ${JSON.stringify(join(V2_ROOT, 'src/rendering/visibleMap.ts'))};\n`
    + `(globalThis as any).__mapa = { projectVisibleMap, renderVisibleMapSvg, decodeRenderSession, attachHexSelection, center };\n`);
  const bundle = await esbuild.build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', platform: 'browser', logLevel: 'silent' });
  const script = bundle.outputFiles[0].text;

  const hexes = [];
  for (let r = 0; r < HEIGHT; r += 1) for (let q = 0; q < WIDTH; q += 1) hexes.push({ coord: { q, r }, terenBazowy: TERRAINS[(q * 7 + r * 3) % TERRAINS.length], rzekaKrawedzie: [] });
  const riverHexes = [{ q: 10, r: 10 }, { q: 11, r: 10 }, { q: 12, r: 11 }];
  const map = { width: WIDTH, height: HEIGHT, seed: 1, hexes, rivers: [{ hexes: riverHexes, kind: 'main' }], riverRenderPaths: [riverHexes] };
  // Pełna i kompaktowa odpowiedź `render_session` dla tej mapy (hexState domyślny, mgła: lewa połowa widoczna, reszta nieodkryta).
  const defaultHex = { nakladka: 'brak', ulepszenie: 'brak', ulepszenia: null, improvementKey: null, zloze: null, zlozeUkryte: null, villagePresent: false, terraces: false, coveringImprovement: false, forestClearing: false, roadMask: 0 };
  const fogState = hexes.map((h) => (h.coord.q < WIDTH / 2 ? 2 : 0));
  const frameRest = { contractVersion: 2, viewer: { ownerId: 0, fogActive: true }, turn: 1, owners: [], cities: [], units: [], stacks: { visibleIds: [], badgeByRepId: [], starvingRepIds: [], goldDeficitRepIds: [], vitalsByRepId: [] }, sieges: [], wonders: [], territory: { byOwner: [] }, overlays: { cultureRange: null, religionRange: null, tradeRoutes: [], okolica: null, workerFields: [], reachable: [], buildHighlight: { kind: 'foundCity', hexes: [] }, selection: null, pathRoute: null }, battle: null };
  const fullResponse = { sessionGeneration: 1, map, frame: { ...frameRest, hexState: hexes.map(() => ({ ...defaultHex })), fog: { state: fogState } } };
  const rle = (values) => { const out = []; for (const v of values) { if (out.length && out[out.length - 2] === v) out[out.length - 1] += 1; else out.push(v, 1); } return out; };
  const dict = [...new Set(hexes.map((h) => h.terenBazowy))];
  const hexIndex = ({ q, r }) => r * WIDTH + q;
  const compactResponse = {
    format: 4, sessionGeneration: 1,
    map: { width: WIDTH, height: HEIGHT, seed: 1, terrain: { dict, runs: rle(hexes.map((h) => dict.indexOf(h.terenBazowy))) }, riverEdges: { dict: [], hexes: [] }, rivers: map.rivers.map((river) => ({ ...river, hexes: river.hexes.map(hexIndex) })), riverRenderPaths: map.riverRenderPaths.map((path) => path.map(hexIndex)) },
    frame: { ...frameRest, hexState: { dict: [], hexes: [] }, fog: rle(fogState) },
  };
  const fullBytes = Buffer.byteLength(JSON.stringify(fullResponse));
  const compactBytes = Buffer.byteLength(JSON.stringify(compactResponse));
  const expectedTerrains = new Set(hexes.map((h) => h.terenBazowy)).size;

  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const consoleErrors = [];
  try {
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ content: script });
    const res = await page.evaluate(async ({ map, mutate, fullResponse, compactResponse }) => {
      const { projectVisibleMap, renderVisibleMapSvg, decodeRenderSession, attachHexSelection, center } = globalThis.__mapa;
      const d0 = performance.now();
      const decoded = decodeRenderSession(JSON.parse(JSON.stringify(compactResponse)));
      const decodeMs = performance.now() - d0;
      const same = (a, b) => (a === b) || (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)
        && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => k in b && same(a[k], b[k])));
      const decodeEqualsFull = same(decoded, fullResponse);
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
      // R-CLAUDE-MAPA-KLIK-A-20261221: klik w środek próbki kafli (brzegi + nieparzyste wiersze) -> hexSelected == ten sam heks; poza mapą -> brak zdarzenia.
      const picked = [];
      attachHexSelection(svg, { width: map.width, height: map.height, onHexSelected: (h) => picked.push(h) });
      const vbp = svg.getAttribute('viewBox').split(' ').map(Number);
      const rect = svg.getBoundingClientRect();
      const scale = Math.min(rect.width / vbp[2], rect.height / vbp[3]);
      const offX = (rect.width - vbp[2] * scale) / 2;
      const offY = (rect.height - vbp[3] * scale) / 2;
      const sample = [];
      for (let r = 0; r < map.height; r += 1) for (let q = 0; q < map.width; q += 1) {
        if (q === 0 || r === 0 || q === map.width - 1 || r === map.height - 1 || ((q * 31 + r * 17) % 40 === 0)) sample.push({ q, r });
      }
      const clickAt = (cx, cy) => {
        const x = rect.left + offX + (cx - vbp[0]) * scale;
        const y = rect.top + offY + (cy - vbp[1]) * scale;
        const target = document.elementFromPoint(x, y) ?? svg;
        target.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }));
      };
      let clickMismatches = 0;
      const c0 = performance.now();
      for (const t of sample) {
        picked.length = 0;
        const [cx, cy] = center(t);
        clickAt(cx, cy);
        if (picked.length !== 1 || picked[0].q !== t.q || picked[0].r !== t.r) clickMismatches += 1;
      }
      const clickTotalMs = performance.now() - c0;
      picked.length = 0;
      const [ox, oy] = center({ q: map.width + 3, r: map.height + 3 });
      clickAt(ox, oy);
      const outsideEvents = picked.length;
      const outlineCount = svg.querySelectorAll('path[data-selected-hex]').length;
      const pathsAfter = svg.querySelectorAll('path[data-terrain]').length;
      return {
        clickSampleCount: sample.length, clickMismatches, clickTotalMs, clickAvgMs: clickTotalMs / sample.length, outsideEvents, outlineCount, pathsAfter,
        decodeMs, decodeEqualsFull,
        projectMs: t1 - t0, renderMs: t2 - t1, totalMs: t2 - t0,
        pathCount: paths.length,
        distinctDataTerrains: new Set(paths.map((p) => p.getAttribute('data-terrain'))).size,
        tileSum: paths.reduce((s, p) => s + Number(p.getAttribute('data-tiles')), 0),
        polygons: svg.querySelectorAll('polygon').length,
        polylines: svg.querySelectorAll('polyline').length,
        tileCountAttr: svg.getAttribute('data-tile-count'),
      };
    }, { map, mutate, fullResponse, compactResponse });

    const checks = [
      [`liczba <path> (${res.pathCount}) == liczba typów terenu w danych (${expectedTerrains})`, res.pathCount === expectedTerrains],
      [`unikalne data-terrain (${res.distinctDataTerrains}) == liczba <path> (jedna ścieżka na teren)`, res.distinctDataTerrains === res.pathCount],
      [`suma data-tiles (${res.tileSum}) == ${WIDTH * HEIGHT}`, res.tileSum === WIDTH * HEIGHT],
      [`brak <polygon> (${res.polygons})`, res.polygons === 0],
      [`data-tile-count == ${WIDTH * HEIGHT}`, res.tileCountAttr === String(WIDTH * HEIGHT)],
      [`compact answer format 4 (${compactBytes} B) <= 500 kB (full: ${fullBytes} B)`, compactBytes <= 500_000],
      ['decodeRenderSession(format 4) == full DTO (deep equality)', res.decodeEqualsFull === true],
      [`klik w środek ${res.clickSampleCount} kafli (brzegi + próbka) -> hexSelected = ten sam heks (niezgodności: ${res.clickMismatches})`, res.clickMismatches === 0 && res.clickSampleCount >= 500],
      ['klik poza mapą nie emituje hexSelected', res.outsideEvents === 0],
      [`jeden obrys zaznaczenia (${res.outlineCount}), liczba <path data-terrain> bez zmian (${res.pathsAfter})`, res.outlineCount === 1 && res.pathsAfter === expectedTerrains],
      [`brak błędów konsoli/strony (${consoleErrors.length})`, consoleErrors.length === 0],
    ];
    for (const [name, ok] of checks) { console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`); if (!ok) rc = 1; }
    for (const e of consoleErrors) console.log(`  konsola: ${e}`);
    console.log(`ROZMIAR (render_session, mapa ${WIDTH}x${HEIGHT}, wzorzec harnessu = najgorszy przypadek RLE): pełna ${fullBytes} B, kompaktowa ${compactBytes} B (${(fullBytes / compactBytes).toFixed(1)}x mniej); dekodowanie w przeglądarce ${res.decodeMs.toFixed(0)} ms`);
    console.log(`CZAS KLIKNIĘCIA (mapa ${WIDTH}x${HEIGHT}, ${res.clickSampleCount} kliknięć): łącznie ${res.clickTotalMs.toFixed(1)} ms, średnio ${res.clickAvgMs.toFixed(3)} ms/klik (informacyjnie)`);
    const over = res.totalMs > INFO_THRESHOLD_MS;
    console.log(`CZAS (informacyjnie, bez bramki): projekcja ${res.projectMs.toFixed(0)} ms, SVG+layout+paint ${res.renderMs.toFixed(0)} ms, razem ${res.totalMs.toFixed(0)} ms (próg informacyjny ${INFO_THRESHOLD_MS} ms: ${over ? 'PRZEKROCZONY' : 'w normie'})`);
    console.log(`WYNIK ${JSON.stringify({ map: `${WIDTH}x${HEIGHT}`, mutate, fullBytes, compactBytes, ...res, consoleErrors: consoleErrors.length, rc })}`);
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
