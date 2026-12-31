// Testy jawnej tabeli odstępstw harnessów K-series (tools/dom-harness/k-odstepstwa.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ODSTEPSTWA, sprawdzTabele, applyOdstepstwa, martweWpisy } from './dom-harness/k-odstepstwa.mjs';

test('każdy wpis tabeli zgadza się z rejestrem odstępstw (pin = webValue, port = value)', () => {
  assert.deepEqual(sprawdzTabele(), []);
});

test('applyOdstepstwa podstawia tekst portu w wyjściu pinu i raportuje użyte klucze', () => {
  const r = applyOdstepstwa('run-k09a-pin', '{"out":"Podział pracy niedostępny (brak hooka silnika)."}');
  assert.equal(r.text, '{"out":"Podział pracy niedostępny (silnik jeszcze tego nie obsługuje)."}');
  assert.deepEqual(r.uzyte, ['k09a-tabs-podzial-pracy-niedostepny-brak']);
});

test('tekst spoza tabeli nie jest podstawiany', () => {
  const r = applyOdstepstwa('run-k09a-pin', 'Inny tekst');
  assert.equal(r.text, 'Inny tekst');
  assert.deepEqual(r.uzyte, []);
});

test('rozjazd tabeli z rejestrem rzuca błąd', () => {
  const zla = { 'run-x': [{ key: 'k09a-tabs-podzial-pracy-niedostepny-brak', pin: 'A', port: 'B' }] };
  assert.throws(() => applyOdstepstwa('run-x', 'A', zla), /rozjechana/);
});

test('martwy wpis (nieużyty w przebiegu) jest raportowany', () => {
  const martwe = martweWpisy('run-k09a-pin', new Set());
  assert.deepEqual(martwe, ODSTEPSTWA['run-k09a-pin'].map((w) => w.key));
});
