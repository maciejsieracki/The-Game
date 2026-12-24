// i18n-tile-resource-keys.test.mjs — round 5 of R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (objection 2, P5).
// The resource keys of territory production (HexResourceProductionDto.resourceKey) come from
// terytorium.ulepszenia[].surowiec in rust-port/engine/data/derived/ulepszenia-reguly.json
// (territory_resource_yield_for_improvement). Every such key needs an EN name, and the set is pinned:
// a new value in the data fails here until its tile-resource-<key> is added to locales/en/common.ftl.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const RULES = new URL('../../../rust-port/engine/data/derived/ulepszenia-reguly.json', import.meta.url);
const EN_COMMON = new URL('../../../locales/en/common.ftl', import.meta.url);
const PINNED = ['drewno', 'glina', 'kamien', 'kon', 'ruda', 'ruda_cyny', 'ruda_zelaza', 'sol', 'zloto'];

const territoryResources = () => [...new Set(
  JSON.parse(readFileSync(RULES, 'utf8')).terytorium.ulepszenia.map((row) => row.surowiec),
)].sort();
const enKeys = new Set([...readFileSync(EN_COMMON, 'utf8').matchAll(/^([a-zA-Z][a-zA-Z0-9_-]*) =/gm)].map((m) => m[1]));

test('the territory resource set is pinned (9 values)', () => {
  assert.deepEqual(territoryResources(), PINNED);
});

test('every territory resource has a tile-resource-* key in locales/en/common.ftl', () => {
  const missing = territoryResources().filter((r) => !enKeys.has(`tile-resource-${r}`));
  assert.deepEqual(missing, []);
});
