// Uruchomienie: node --test tools/native-harness/detect-devurl.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDevUrlFailure, DEVURL_MESSAGE } from './detect-devurl.mjs';

test('rozpoznaje stronę błędu WebKit dla 127.0.0.1', () => {
  assert.equal(isDevUrlFailure('Could not connect to 127.0.0.1: Connection refused'), true);
  assert.equal(isDevUrlFailure('', 'Could not connect to 127.0.0.1'), true);
  assert.equal(isDevUrlFailure('could not connect to localhost'), true);
  assert.equal(isDevUrlFailure("Couldn't connect to 127.0.0.1"), true);
});

test('nie myli zwykłej strony aplikacji ani pustych wartości', () => {
  assert.equal(isDevUrlFailure('Nowa gra\nKontynuuj'), false);
  assert.equal(isDevUrlFailure('Could not connect to example.org'), false);
  assert.equal(isDevUrlFailure(''), false);
  assert.equal(isDevUrlFailure(undefined, null, 42), false);
  assert.equal(isDevUrlFailure(), false);
});

test('komunikat wskazuje custom-protocol', () => {
  assert.match(DEVURL_MESSAGE, /devUrl/);
  assert.match(DEVURL_MESSAGE, /custom-protocol/);
});
