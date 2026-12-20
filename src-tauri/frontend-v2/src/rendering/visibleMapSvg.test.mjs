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
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width: map.width, height: map.height, sessionGeneration });
  return { svg, projection };
}

test('draws one polygon per hex (width × height) and a polyline per visible river', () => {
  const { svg, projection } = render();
  assert.equal(svg.namespaceURI, SVG_NS);
  assert.equal(svg.querySelectorAll('polygon').length, map.width * map.height);
  assert.equal(svg.querySelectorAll('polyline').length, 1, 'a one-hex river path has no visible line');
  assert.equal(svg.querySelector('polyline').getAttribute('points'), projection.rivers[0].points);
  assert.equal(svg.getAttribute('viewBox'), projection.viewBox);
});

test('polygons carry projected geometry, terrain fill and data-terrain', () => {
  const { svg, projection } = render();
  const polygons = [...svg.querySelectorAll('polygon')];
  polygons.forEach((polygon, index) => {
    assert.equal(polygon.getAttribute('points'), projection.hexes[index].points);
    assert.equal(polygon.getAttribute('fill'), projection.hexes[index].fill);
    assert.equal(polygon.getAttribute('data-terrain'), projection.hexes[index].terrain);
    assert.equal(polygon.namespaceURI, SVG_NS);
  });
  assert.equal(polygons[0].getAttribute('fill'), '#78b96b');
  assert.equal(polygons[4].getAttribute('fill'), '#8b9694', 'unknown terrain falls back to the neutral colour');
});

test('aria-label states the map size and the sessionGeneration of the render', () => {
  assert.equal(render(41).svg.getAttribute('aria-label'), 'Mapa 3 × 2, sessionGeneration 41');
  assert.equal(render(42).svg.getAttribute('aria-label'), 'Mapa 3 × 2, sessionGeneration 42');
  assert.equal(render().svg.getAttribute('role'), 'img');
});

test('is built from DOM nodes only: no text nodes, no markup injection through DTO strings', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const hostile = projectVisibleMap({ ...map, hexes: [{ coord: { q: 0, r: 0 }, terenBazowy: '"><script>x</script>', rzekaKrawedzie: [] }], width: 1, height: 1, rivers: [], riverRenderPaths: [] });
  const svg = renderVisibleMapSvg(dom.window.document, hostile, { width: 1, height: 1, sessionGeneration: 1 });
  assert.equal(svg.querySelectorAll('script').length, 0);
  assert.equal(svg.querySelectorAll('polygon').length, 1);
  assert.equal(svg.querySelector('polygon').getAttribute('data-terrain'), '"><script>x</script>');
  assert.ok([...svg.childNodes].every((child) => child.nodeType === 1));
});

test('main.ts delegates drawing to renderVisibleMapSvg and keeps no inline SVG construction or innerHTML for the map', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../main.ts', import.meta.url), 'utf8');
  assert.match(source, /renderVisibleMapSvg\(document, projection,/);
  assert.doesNotMatch(source, /createElementNS\(/);
  assert.doesNotMatch(source, /innerHTML/);
});
