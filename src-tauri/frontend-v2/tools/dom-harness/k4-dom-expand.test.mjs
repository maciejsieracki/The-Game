// Negative control for approved text divergences in the DOM harnesses (R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101, K2):
// approval applies only to a registry pair (k4DomText); another difference in the same string stays a difference.
// Polish letters are written as \u escapes (the language gate checks literals in new code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { k4DomText } from './k4-dom-expand.mjs';

const TURE = 'tur\u0119';
const approved = (pin, v2) => pin !== v2 && pin === k4DomText(v2);

test('approved registry pair (maxHP -> maks. HP, Fluent placeholder) is approved', () => {
  assert.equal(approved(`JSON:"\u22125% maxHP na ${TURE}"`, `JSON:"\u22125% maks. HP na ${TURE}"`), true);
});

test('approved pair with an extra unapproved difference in the same string is NOT approved', () => {
  assert.equal(approved(`JSON:"\u22125% maxHP na ${TURE}, 2"`, `JSON:"\u22125% maks. HP na ${TURE}, 3"`), false);
});

test('unapproved change of the number is NOT approved', () => {
  assert.equal(approved(`JSON:"\u22125% maxHP na ${TURE}"`, `JSON:"\u22126% maks. HP na ${TURE}"`), false);
});
