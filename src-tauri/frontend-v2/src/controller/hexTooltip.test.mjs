import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeHexTooltipResponse, HexTooltipDecodeError, KNOWN_HEX_TOOLTIP_GAPS } from './hexTooltip.ts';
import { getHexTooltip } from './bridgeTypes.ts';

const yieldDto = {
  hex: { q: 0, r: 0 },
  era: 1,
  total: { food: 2, labor: 2, tax: 1, wood: 5, stone: 2, clay: 0, ore: 0, ironOre: 0 },
  parts: [],
  production: [],
};

const sample = () => ({
  contractVersion: 1,
  requestId: 'ht-1',
  result: { kind: 'state', state: {} },
  hexTooltip: {
    hex: { q: 0, r: 0 },
    terrainLabelKey: 'hctp-rownina',
    forest: false,
    river: false,
    deposit: null,
    builtImprovementKeys: [],
    tileYield: yieldDto,
    city: null,
    gaps: ['improvementUnlocks', 'cityOwnerLabel'],
  },
});

test('get_hex_tooltip command carries integer coordinates only', () => {
  assert.deepEqual(getHexTooltip(3, -4), { kind: 'get_hex_tooltip', q: 3, r: -4 });
  assert.throws(() => getHexTooltip(1.5, 0), RangeError);
  assert.throws(() => getHexTooltip(0, Number.NaN), RangeError);
});

test('decodes a plain hex answer and keeps the gaps in contract order', () => {
  const dto = decodeHexTooltipResponse(sample());
  assert.equal(dto.terrainLabelKey, 'hctp-rownina');
  assert.equal(dto.deposit, null);
  assert.deepEqual(dto.gaps, ['improvementUnlocks', 'cityOwnerLabel']);
});

test('a deposit and a city are decoded as given (hidden deposit keeps its key)', () => {
  const response = sample();
  response.hexTooltip.deposit = { resourceKey: 'zloto', visible: false };
  response.hexTooltip.city = { cityId: 7, ownerId: 1, name: 'City', population: 3 };
  const dto = decodeHexTooltipResponse(response);
  assert.deepEqual(dto.deposit, { resourceKey: 'zloto', visible: false });
  assert.equal(dto.city?.cityId, 7);
});

test('rejects a missing field, an unknown key, a non-i18n terrain and a wrong gap order', () => {
  const missing = sample();
  delete missing.hexTooltip.river;
  assert.throws(() => decodeHexTooltipResponse(missing), HexTooltipDecodeError);

  const extra = sample();
  extra.hexTooltip.extra = 1;
  assert.throws(() => decodeHexTooltipResponse(extra), HexTooltipDecodeError);

  const polish = sample();
  polish.hexTooltip.terrainLabelKey = 'Równina'; // i18n-allow: deliberate Polish label; the decoder must reject display text that is not an i18n key
  assert.throws(() => decodeHexTooltipResponse(polish), HexTooltipDecodeError);

  const order = sample();
  order.hexTooltip.gaps = ['cityOwnerLabel', 'improvementUnlocks'];
  assert.throws(() => decodeHexTooltipResponse(order), HexTooltipDecodeError);

  const unknownGap = sample();
  unknownGap.hexTooltip.gaps = ['nieznana'];
  assert.throws(() => decodeHexTooltipResponse(unknownGap), HexTooltipDecodeError);
});

test('a response without hexTooltip is a decode error, not an empty tooltip', () => {
  assert.throws(() => decodeHexTooltipResponse({ requestId: 'x' }), HexTooltipDecodeError);
  assert.equal(KNOWN_HEX_TOOLTIP_GAPS.length, 9);
});
