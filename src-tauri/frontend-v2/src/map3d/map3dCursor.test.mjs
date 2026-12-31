// The cursors of the 3D map window equal the web constants of ui/mapUnitCursor.ts
// (R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231): the page builds them in public/map3d/input.js,
// the web builds them in src/ui/mapUnitCursor.ts. Each web constant is
// 'url("data:image/svg+xml,' + encodeURIComponent(<svg literals>) + '<hot spot>, <fallback>'.
// Run: node --test src/map3d/map3dCursor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
// The page script, run without a window: it exports its api through `module.exports`.
const sandbox = { module: { exports: {} } };
vm.runInNewContext(readFileSync(here('../../public/map3d/input.js'), 'utf8'), sandbox);
const { MAP_CURSORS } = sandbox.module.exports;
const WEB = readFileSync(here('../ui/mapUnitCursor.ts'), 'utf8');

/** The web value of `export const <name> = ...;`, built from its string literals. */
function webCursor(name) {
  const start = WEB.indexOf(`export const ${name} =`);
  assert.notEqual(start, -1, `${name} is in mapUnitCursor.ts`);
  const end = WEB.indexOf(';', start);
  const body = WEB.slice(start, end);
  const literals = [...body.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  const [prefix, ...rest] = literals;
  const suffix = rest.pop();
  return prefix + encodeURIComponent(rest.join('')) + suffix;
}

const PAIRS = [
  ['sword', 'CURSOR_MAP_SWORD'],
  ['enterCity', 'CURSOR_MAP_ENTER_CITY'],
  ['merge', 'CURSOR_MAP_MERGE'],
  ['move', 'CURSOR_MAP_MOVE'],
];

for (const [name, constant] of PAIRS) {
  test(`cursor "${name}" equals ${constant} of the web`, () => {
    assert.equal(MAP_CURSORS[name], webCursor(constant));
  });
}

test('the default cursor is the plain CSS default, as CURSOR_MAP_DEFAULT', () => {
  assert.equal(MAP_CURSORS.default, 'default');
  assert.match(WEB, /export const CURSOR_MAP_DEFAULT = 'default';/);
});
