import assert from 'node:assert/strict';
import test from 'node:test';
import { cityIdFromEngine, cityIdToEngine, engineIdHook, toEngineCityId } from './cityIdAdapter.ts';

test('city IDs round-trip the inclusive safe integer boundaries canonically', () => {
  for (const id of [0, Number.MAX_SAFE_INTEGER]) {
    const engineId = cityIdToEngine(id);
    assert.equal(engineId, String(id));
    assert.equal(cityIdFromEngine(engineId), id);
    assert.equal(toEngineCityId(id), engineId);
    assert.equal(toEngineCityId(engineId), engineId);
  }
});

test('city IDs reject out-of-range, noncanonical, and decorated strings without coercion', () => {
  for (const id of [
    '9007199254740992',
    '000',
    '01',
    '+1',
    '-1',
    ' 1',
    '1 ',
    '1.0',
    '1e3',
    '1x',
    '',
  ]) {
    assert.throws(() => cityIdFromEngine(id), RangeError, `fromEngine should reject ${JSON.stringify(id)}`);
    assert.throws(() => toEngineCityId(id), RangeError, `toEngine should reject ${JSON.stringify(id)}`);
  }
  assert.throws(() => cityIdToEngine(Number.MAX_SAFE_INTEGER + 1), RangeError);
});

test('engineIdHook passes the canonical ID and all remaining arguments through unchanged', () => {
  const rest = { token: Symbol('same object') };
  let received;
  const hook = engineIdHook((cityId, value, marker) => {
    received = [cityId, value, marker];
    return marker;
  });

  assert.equal(hook(0, rest, 'sentinel'), 'sentinel');
  assert.deepEqual(received, ['0', rest, 'sentinel']);
  assert.equal(received[1], rest, 'non-ID argument identity is preserved');
  assert.equal(engineIdHook(undefined), undefined);
});
