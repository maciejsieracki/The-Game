import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { projectVisibleMap } from './visibleMap.ts';
import { renderVisibleMapSvg } from './visibleMapSvg.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const map = {
  width: 3,
  height: 2,
  seed: 7,
  hexes: [
    { coord: { q: 0, r: 0 }, terenBazowy: 'laka', rzekaKrawedzie: [] },
    { coord: { q: 1, r: 0 }, terenBazowy: 'morze', rzekaKrawedzie: [] },
    { coord: { q: 2, r: 0 }, terenBazowy: 'gory', rzekaKrawedzie: [] },
    { coord: { q: 0, r: 1 }, terenBazowy: 'pustynia', rzekaKrawedzie: [] },
    { coord: { q: 1, r: 1 }, terenBazowy: 'nieznany_teren', rzekaKrawedzie: [] },
    { coord: { q: 2, r: 1 }, terenBazowy: 'polarny', rzekaKrawedzie: [] },
  ],
  rivers: [{ hexes: [{ q: 0, r: 0 }, { q: 0, r: 1 }], kind: 'main' }, { hexes: [{ q: 2, r: 1 }], kind: null }],
  riverRenderPaths: [[{ q: 0, r: 0 }, { q: 0, r: 1 }], [{ q: 2, r: 1 }]],
};

function render(sessionGeneration = 41) {
  const dom = new JSDOM('<!doctype html><body></body>');
  const projection = projectVisibleMap(map);
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width: map.width, height: map.height, sessionGeneration, ariaLabel: `Map ${map.width} × ${map.height}, session generation ${sessionGeneration}` });
  return { svg, projection };
}

test('draws one path per terrain covering width × height tiles, and a polyline per visible river', () => {
  const { svg, projection } = render();
  assert.equal(svg.namespaceURI, SVG_NS);
  assert.equal(svg.querySelectorAll('polygon').length, 0, 'no per-hex polygon nodes');
  const paths = [...svg.querySelectorAll('path[data-terrain]')];
  assert.equal(paths.length, 6, 'six distinct terrains in the fixture');
  assert.equal(paths.reduce((sum, path) => sum + Number(path.getAttribute('data-tiles')), 0), map.width * map.height);
  assert.equal(paths.reduce((sum, path) => sum + (path.getAttribute('d').match(/M/g) ?? []).length, 0), map.width * map.height);
  assert.equal(svg.getAttribute('data-tile-count'), String(map.width * map.height));
  assert.equal(svg.querySelectorAll('polyline').length, 1, 'a one-hex river path has no visible line');
  assert.equal(svg.querySelector('polyline').getAttribute('points'), projection.rivers[0].points);
  assert.equal(svg.getAttribute('viewBox'), projection.viewBox);
});

test('paths carry terrain fill and data-terrain; unknown terrain uses the neutral colour', () => {
  const { svg, projection } = render();
  const byTerrain = Object.fromEntries([...svg.querySelectorAll('path[data-terrain]')].map(p => [p.getAttribute('data-terrain'), p]));
  projection.groups.forEach((group) => {
    const path = byTerrain[group.terrain];
    assert.equal(path.getAttribute('d'), group.d);
    assert.equal(path.getAttribute('fill'), group.fill);
    assert.equal(path.namespaceURI, SVG_NS);
  });
  assert.equal(byTerrain.laka.getAttribute('fill'), '#78b96b');
  assert.equal(byTerrain.nieznany_teren.getAttribute('fill'), '#8b9694', 'unknown terrain falls back to the neutral colour');
});

test('tile count scales without adding DOM nodes (large map: 168 × 120 = 20 160 tiles in a handful of paths)', () => {
  const width = 168;
  const height = 120;
  const terrains = ['laka', 'rownina', 'wzgorza', 'gory', 'plytkie_morze', 'morze', 'pustynia', 'polarny'];
  const hexes = [];
  for (let r = 0; r < height; r += 1) for (let q = 0; q < width; q += 1) hexes.push({ coord: { q, r }, terenBazowy: terrains[(q * 7 + r * 3) % terrains.length], rzekaKrawedzie: [] });
  const dom = new JSDOM('<!doctype html><body></body>');
  const projection = projectVisibleMap({ width, height, seed: 1, hexes, rivers: [], riverRenderPaths: [] });
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width, height, sessionGeneration: 3, ariaLabel: `Map ${width} × ${height}, session generation 3` });
  assert.equal(svg.getAttribute('aria-label'), 'Map 168 × 120, session generation 3');
  assert.equal(svg.getAttribute('data-tile-count'), String(width * height));
  assert.equal(svg.querySelectorAll('*').length, terrains.length);
  assert.equal([...svg.querySelectorAll('path')].reduce((sum, path) => sum + (path.getAttribute('d').match(/M/g) ?? []).length, 0), width * height);
});

test('aria-label states the map size and the sessionGeneration of the render', () => {
  assert.equal(render(41).svg.getAttribute('aria-label'), 'Map 3 × 2, session generation 41');
  assert.equal(render(42).svg.getAttribute('aria-label'), 'Map 3 × 2, session generation 42');
  assert.equal(render().svg.getAttribute('role'), 'img');
});

test('is built from DOM nodes only: no text nodes, no markup injection through DTO strings', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const hostile = projectVisibleMap({ ...map, hexes: [{ coord: { q: 0, r: 0 }, terenBazowy: '"><script>x</script>', rzekaKrawedzie: [] }], width: 1, height: 1, rivers: [], riverRenderPaths: [] });
  const svg = renderVisibleMapSvg(dom.window.document, hostile, { width: 1, height: 1, sessionGeneration: 1 });
  assert.equal(svg.querySelectorAll('script').length, 0);
  assert.equal(svg.querySelectorAll('path').length, 1);
  assert.equal(svg.querySelector('path').getAttribute('data-terrain'), '"><script>x</script>');
  assert.ok([...svg.childNodes].every((child) => child.nodeType === 1));
});

test('main.ts delegates drawing to renderVisibleMapSvg and keeps no inline SVG construction or innerHTML for the map', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /renderVisibleMapSvg\(document, projection,/);
  assert.doesNotMatch(source, /createElementNS\(/);
  assert.doesNotMatch(source, /innerHTML/);
});
