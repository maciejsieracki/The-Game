import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeGameEnd,
  hasGameEndGap,
  GameEndDecodeError,
  GAP_GAME_END_CYWILIZACJA,
  GAP_GAME_END_EPOKA,
  GAP_GAME_END_TURA,
  GAP_GAME_END_UDZIAL_MOCY,
  KNOWN_GAME_END_GAPS,
} from './gameEnd.ts';
import { getGameEnd } from './bridgeTypes.ts';

const ERA_LABEL = 'Żelazo'; // i18n-allow: game era label from the web table (test data)

const full = (rodzaj, extra = {}) => ({
  rodzaj,
  tura: 12,
  epoka: ERA_LABEL,
  cywilizacja: 'Rzym',
  gaps: [],
  ...extra,
});

test('a missing gameEnd field means the game still runs', () => {
  assert.equal(decodeGameEnd(undefined), null);
});

test('complete dominacja with the share of Power', () => {
  const dto = decodeGameEnd(full('dominacja', { udzialMocy: 0.61 }));
  assert.deepEqual(dto, { rodzaj: 'dominacja', tura: 12, udzialMocy: 0.61, epoka: ERA_LABEL, cywilizacja: 'Rzym', gaps: [] });
});

test('przegrana without a share: a missing udzialMocy is not a gap', () => {
  const dto = decodeGameEnd(full('przegrana'));
  assert.equal(dto.udzialMocy, undefined);
  assert.deepEqual(dto.gaps, []);
});

test('gaps must be exactly the absent fields in table order', () => {
  const dto = decodeGameEnd({ rodzaj: 'przegrana', gaps: [GAP_GAME_END_EPOKA, GAP_GAME_END_CYWILIZACJA], tura: 3 });
  assert.equal(hasGameEndGap(dto, GAP_GAME_END_EPOKA), true);
  assert.equal(hasGameEndGap(dto, GAP_GAME_END_TURA), false);
  assert.throws(
    () => decodeGameEnd({ rodzaj: 'przegrana', gaps: [GAP_GAME_END_CYWILIZACJA, GAP_GAME_END_EPOKA], tura: 3 }),
    GameEndDecodeError,
  );
  assert.throws(() => decodeGameEnd({ rodzaj: 'przegrana', gaps: [], tura: 3 }), GameEndDecodeError);
});

test('dominacja without a share must name udzialMocy in the gaps', () => {
  assert.throws(() => decodeGameEnd(full('dominacja')), GameEndDecodeError);
  const dto = decodeGameEnd({ rodzaj: 'dominacja', tura: 12, epoka: ERA_LABEL, cywilizacja: 'Rzym', gaps: [GAP_GAME_END_UDZIAL_MOCY] });
  assert.equal(dto.udzialMocy, undefined);
});

test('a share outside the range or outside dominacja is an error', () => {
  assert.throws(() => decodeGameEnd(full('dominacja', { udzialMocy: 1.2 })), GameEndDecodeError);
  assert.throws(() => decodeGameEnd(full('przegrana', { udzialMocy: 0.4 })), GameEndDecodeError);
  assert.throws(() => decodeGameEnd(full('dominacja', { udzialMocy: Number.NaN })), GameEndDecodeError);
});

test('an unknown kind, an unknown field and empty strings are errors', () => {
  assert.throws(() => decodeGameEnd(full('remis')), GameEndDecodeError);
  assert.throws(() => decodeGameEnd(full('przegrana', { zero: 0 })), GameEndDecodeError);
  assert.throws(() => decodeGameEnd(full('przegrana', { epoka: '  ' })), GameEndDecodeError);
  assert.throws(() => decodeGameEnd(full('przegrana', { tura: -1 })), GameEndDecodeError);
});

test('the known gap list is in the field order of the report', () => {
  assert.deepEqual(KNOWN_GAME_END_GAPS, ['tura', 'udzialMocy', 'epoka', 'cywilizacja']);
});

test('the GetGameEnd command has kind get_game_end', () => {
  assert.deepEqual(getGameEnd(), { kind: 'get_game_end' });
});
