import assert from 'node:assert/strict';
import test from 'node:test';
import { projectVisibleMap } from './visibleMap.ts';

const map = {
  width: 2,
  height: 2,
  seed: 123456.5,
  hexes: [
    { coord: { q: 0, r: 0 }, terenBazowy: 'laka', rzekaKrawedzie: [0, 5] },
    { coord: { q: 1, r: 0 }, terenBazowy: 'plytkie_morze', rzekaKrawedzie: [] },
    { coord: { q: 0, r: 1 }, terenBazowy: 'gory', rzekaKrawedzie: [3] },
    { coord: { q: 1, r: 1 }, terenBazowy: 'polarny', rzekaKrawedzie: [] },
  ],
  rivers: [
    { hexes: [{ q: 0, r: 0 }, { q: 0, r: 1 }], kind: 'main' },
    { hexes: [{ q: 1, r: 1 }], kind: null },
  ],
  riverRenderPaths: [[{ q: 0, r: 0 }, { q: 0, r: 1 }], []],
};

test('projects the returned map DTO into terrain hexes and river line geometry', () => {
  const view = projectVisibleMap(map);
  assert.equal(view.hexes.length, 4);
  assert.equal(view.groups.length, 4);
  assert.equal(view.groups.reduce((sum, group) => sum + group.count, 0), 4);
  assert.match(view.groups[0].d, /^M[\d. -]+l[\d. -]+v18l.*z$/);
  assert.equal(view.hexes[0].fill, '#78b96b');
  assert.equal(view.hexes[1].fill, '#5daabd');
  assert.notEqual(view.hexes[0].points, view.hexes[1].points);
  assert.equal(view.rivers.length, 1, 'a one-hex source path has no visible line');
  assert.match(view.rivers[0].points, / /);
  assert.match(view.viewBox, /^-?\d+(?:\.\d+)? -?\d+(?:\.\d+)? \d+(?:\.\d+)? \d+(?:\.\d+)?$/);
  const sourceFallback = projectVisibleMap({
    ...map,
    rivers: [map.rivers[0], { hexes: [{ q: 1, r: 0 }, { q: 1, r: 1 }], kind: null }],
  });
  assert.equal(sourceFallback.rivers.length, 2,
    'an empty aligned render path falls back to that river’s source hex path');
  assert.equal(sourceFallback.rivers[1].points, '31.18,0 46.77,27');
});

test('rejects incomplete or duplicate maps instead of drawing stale or ambiguous geometry', () => {
  assert.throws(() => projectVisibleMap({ ...map, hexes: map.hexes.slice(0, 3) }), /invalid map size, hex list, or river path lists/);
  assert.throws(() => projectVisibleMap({ ...map, hexes: [map.hexes[0], map.hexes[0], ...map.hexes.slice(2)] }), /duplicate hex/);
  assert.throws(() => projectVisibleMap({ ...map, riverRenderPaths: [[]] }), /invalid map size, hex list, or river path lists/);
});

test('unknown or prototype-named terrain falls back to the neutral colour', () => {
  const odd = { ...map, hexes: map.hexes.map((hex, i) => (i === 0 ? { ...hex, terenBazowy: '__proto__' } : i === 1 ? { ...hex, terenBazowy: 'constructor' } : hex)) };
  const view = projectVisibleMap(odd);
  assert.equal(view.hexes[0].fill, '#8b9694');
  assert.equal(view.hexes[1].fill, '#8b9694');
});
