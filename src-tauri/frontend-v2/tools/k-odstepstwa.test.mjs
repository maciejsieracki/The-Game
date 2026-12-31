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

// R5: kontrakt szablonów Fluent (pin = webValue z polami { $x } wolnymi i równymi po obu stronach; port = value).
import { wzorzecWebValue, renderFluent, kategoriaPl } from './dom-harness/k-odstepstwa.mjs';

const tylkoOsob = { h: [{ key: 'k08e-karty-a-osobrazem-osob' }] };
const tylkoGrozi = { h: [{ key: 'k07b-p1-grozi-bunt-revoltgraceremai-tu' }] };

test('R5: odmiana liczebnika pl wg rejestru (few → „osoby”, one → „osoba”, many → „osób”)', () => {
  assert.equal(applyOdstepstwa('h', '≈ 24 osób', tylkoOsob).text, '≈ 24 osoby');
  assert.equal(applyOdstepstwa('h', '≈ 1 osób', tylkoOsob).text, '≈ 1 osoba');
  assert.equal(applyOdstepstwa('h', '≈ 5 osób', tylkoOsob).text, '≈ 5 osób');
  assert.equal(kategoriaPl(12), 'many');
  assert.equal(kategoriaPl(22), 'few');
});

test('R5: zmienna z pinu trafia do portu bez zmiany (liczba równa po obu stronach)', () => {
  const r = applyOdstepstwa('h', 'Grozi bunt · 3 tur', tylkoGrozi);
  assert.equal(r.text, 'Grozi bunt · 3 tury');
  assert.deepEqual(r.uzyte, ['k07b-p1-grozi-bunt-revoltgraceremai-tu']);
});

test('R5: mutacja liczby w porcie nie zgadza się z wyjściem pinu po podstawieniu', () => {
  const pinPo = applyOdstepstwa('h', '≈ 24 osób', tylkoOsob).text;
  assert.notEqual(pinPo, '≈ 25 osoby');
  assert.equal(pinPo, '≈ 24 osoby');
});

test('R5: tekst spoza rejestru nie jest podstawiany (nawet z tą samą liczbą)', () => {
  const r = applyOdstepstwa('h', 'Inny tekst: 24 osób', tylkoOsob);
  assert.equal(r.text, 'Inny tekst: 24 osób');
  assert.deepEqual(r.uzyte, []);
});

test('R5: dopasowanie nie trafia w środek wyrazu (pierścieni → pierścienia nie jest podwójnie zmieniane)', () => {
  const r = applyOdstepstwa('h', '+undefined pierścieni wokół miasta', {
    h: [{ key: 'k08e-karty-b-borderradius-pierscieni-wokol' }, { key: 'k04c-kultura-borderradius-pierscieni' }],
  });
  assert.equal(r.text, '+undefined pierścienia wokół miasta');
});

test('R5: webValue kończący się zmienną jest odrzucany (dopasowanie nieokreślone)', () => {
  assert.throws(() => wzorzecWebValue('Wartość { $x }'), /kończy się zmienną/);
});

test('R5: renderFluent wybiera gałąź selektora i rozwija zagnieżdżone zmienne', () => {
  const tpl = '{ $r -> [one] { $r } trasa [few] { $r } trasy *[other] { $r } tras }';
  assert.equal(renderFluent(tpl, { r: '1', rNum: '1' }), '1 trasa');
  assert.equal(renderFluent(tpl, { r: '3', rNum: '3' }), '3 trasy');
  assert.equal(renderFluent(tpl, { r: '7', rNum: '7' }), '7 tras');
});
