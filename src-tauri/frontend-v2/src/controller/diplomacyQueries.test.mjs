import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle } from '../../tools/dom-harness/build.mjs';

// Modules are bundled as in the game (no browser: basket queries do not touch the DOM).
const SRC = fileURLToPath(new URL('..', import.meta.url));
const OUT = mkdtempSync(join(tmpdir(), 'diplo-queries-'));
after(() => rmSync(OUT, { recursive: true, force: true }));
const MODULES = ['controller/diplomacyQueries.ts', 'controller/bridgeTypes.ts'];
await bundle(MODULES.map(m => join(SRC, m)), OUT);
const load = m => import(pathToFileURL(join(OUT, m.split('/').pop().replace(/\.ts$/, '.js'))).href);
const [DQ, BT] = await Promise.all(MODULES.map(load));

const ITEM = { typ: 'zloto', id: 'gold', ilosc: 5 };

test('validateTradeBasketSides builder: wire shape of ValidateTradeBasketSides', () => {
  const cmd = BT.validateTradeBasketSides('gift', [ITEM], []);
  assert.deepEqual(cmd, { kind: 'validate_trade_basket_sides', mode: 'gift', give_items: [ITEM], receive_items: [] });
  assert.notEqual(cmd.give_items, cmd.receive_items);
});

test('mock provider never answers validateTradeBasketSides with a default valid:true', () => {
  const q = DQ.createMockDiplomacyQueries();
  for (const input of [[], [ITEM]]) {
    assert.throws(() => q.validateTradeBasketSides('trade', input, []), /LUKA-D3-41-03/);
    assert.throws(() => q.validateTradeBasketSides('gift', [], input), /LUKA-D3-41-03/);
  }
});

test('mock provider never answers basketSummary with a constant validation', () => {
  const q = DQ.createMockDiplomacyQueries();
  assert.throws(() => q.basketSummary({}), /LUKA-D3-41-01/);
});
