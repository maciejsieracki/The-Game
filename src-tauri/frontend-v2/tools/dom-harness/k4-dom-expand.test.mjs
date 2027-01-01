// Negative control for approved text divergences in the DOM harnesses (R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101, K2):
// approval applies only to a registry pair (k4DomText); another difference in the same string stays a difference.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { k4DomText } from './k4-dom-expand.mjs';

const approved = (pin, v2) => pin !== v2 && pin === k4DomText(v2);

test('zatwierdzona para z rejestru (maxHP → maks. HP, Fluent { $procMaxHp }) jest zatwierdzona', () => {
  assert.equal(approved('JSON:"−5% maxHP na turę"', 'JSON:"−5% maks. HP na turę"'), true);
});

test('zatwierdzona para z dodatkową niezatwierdzoną różnicą w tym samym ciągu NIE jest zatwierdzona', () => {
  assert.equal(approved('JSON:"−5% maxHP na turę, 2"', 'JSON:"−5% maks. HP na turę, 3"'), false);
});

test('niezatwierdzona zmiana tekstu NIE jest zatwierdzona', () => {
  assert.equal(approved('JSON:"−5% maxHP na turę"', 'JSON:"−6% maks. HP na turę"'), false);
});
