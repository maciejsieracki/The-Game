'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'manual-road-drag-'));
const entry = path.join(temp, 'entry.ts');
const bundle = path.join(temp, 'bundle.cjs');
fs.writeFileSync(entry, `export { planManualRoadRoute } from ${JSON.stringify(path.join(root, 'src/game/road-network-plan'))};`);
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  outfile: bundle, logLevel: 'silent', resolveExtensions: ['.ts', '.js', '.json'],
  nodePaths: [path.resolve(root, 'node_modules')],
});
const { planManualRoadRoute } = require(bundle);
fs.rmSync(temp, { recursive: true, force: true });

const key = (q, r) => `${q},${r}`;
const mapOf = (width, height, overrides = {}) => {
  const hexes = {};
  for (let q = 0; q < width; q++) for (let r = 0; r < height; r++) {
    hexes[key(q, r)] = { coords: { q, r }, terenBazowy: overrides[key(q, r)] || 'laka', nakladka: 'brak', ulepszenia: [] };
  }
  return { hexes, riverPaths: [] };
};
const adjacent = (a, b) => {
  const dq = a.q - b.q, dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2 === 1;
};

const from = { id: 'west', q: 0, r: 2 };
const to = { id: 'east', q: 5, r: 2 };
const route = planManualRoadRoute(from, to, mapOf(6, 5), { isTraversable: (_q, r) => r === 2 });
assert.ok(route, 'connected owned land returns a road path');
assert.deepEqual(route[0], { q: 0, r: 2 }, 'path starts at the dragged city');
assert.deepEqual(route.at(-1), { q: 5, r: 2 }, 'path ends at the destination city');
assert.equal(route.length, 6, 'a five-hex city distance produces a direct route');
for (let i = 1; i < route.length; i++) assert.ok(adjacent(route[i - 1], route[i]), `route segment ${i} is adjacent`);
assert.equal(planManualRoadRoute(from, { id: 'near', q: 1, r: 2 }, mapOf(6, 5))?.length, 2,
  'adjacent cities produce endpoints only, with no road tile to build');

const blocked = mapOf(6, 5, { '2,2': 'morze' });
assert.equal(planManualRoadRoute(from, to, blocked, { isTraversable: (_q, r) => r === 2 }), null,
  'a water break inside the only owned corridor blocks the route');
assert.equal(planManualRoadRoute(from, to, mapOf(6, 5), { isTraversable: (q, r) => r === 2 && q !== 2 }), null,
  'a territory gap inside the only corridor blocks the route');
assert.equal(planManualRoadRoute(from, { ...from, id: 'same' }, mapOf(6, 5)), null,
  'a city cannot route to itself');

const main = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
assert.match(main, /roadDragStartCity\s*=\s*\{\s*id:\s*city\.id/,
  'only a dragged owned city arms manual road routing');
assert.match(main, /updateManualRoadDragPreview\(hit\.q, hit\.r\)/,
  'the road route is previewed during build-mode hover');
assert.match(main, /updateManualRoadDragPreview\(hit\.q, hit\.r\);[\s\S]*?if \(roadDragStartCity && activeImprovementKey === 'droga'\) \{[\s\S]*?ghostChipHex = null;[\s\S]*?ghostChip\.style\.display = 'none';[\s\S]*?return;[\s\S]*?if \(foundCityMode\)/,
  'the ordinary single-hex warning is hidden while a city-to-city road drag is active');
assert.match(main, /buildApi\?\.createBuildRequest\('droga', segment\.q, segment\.r\)[\s\S]*?applyBuildRequest\(request\)/,
  'release submits each path segment through the ordinary build request path');
assert.match(main, /moveDist >= DRAG_THRESHOLD && !placementClick && !manualRoadDrag/,
  'unit and camera drags keep the existing non-placement guard');

console.log('manual-road-city-drag: PASS (route geometry, territory/water blocks, owned endpoints, ordinary build wiring)');
