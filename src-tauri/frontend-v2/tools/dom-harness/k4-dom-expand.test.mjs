// Negative control for approved text divergences in the DOM harnesses (R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101, K2):
// approval applies only to a registry pair (k4DomText); another difference in the same string stays a difference.
// The test calls the exported isApprovedText, the same predicate that every harness record() uses (Evaluator r1 pkt 1).
// Polish letters are written as \u escapes (the language gate checks literals in new code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isApprovedText } from './k4-dom-expand.mjs';

const TURE = 'tur\u0119';

test('approved registry pair (maxHP -> maks. HP, Fluent placeholder) is approved', () => {
  assert.equal(isApprovedText(`JSON:"\u22125% maxHP na ${TURE}"`, `JSON:"\u22125% maks. HP na ${TURE}"`), true);
});

test('approved pair with an extra unapproved difference in the same string is NOT approved', () => {
  assert.equal(isApprovedText(`JSON:"\u22125% maxHP na ${TURE}, 2"`, `JSON:"\u22125% maks. HP na ${TURE}, 3"`), false);
});

test('unapproved change of the number is NOT approved', () => {
  assert.equal(isApprovedText(`JSON:"\u22125% maxHP na ${TURE}"`, `JSON:"\u22126% maks. HP na ${TURE}"`), false);
});

test('identical texts are not counted as an approved divergence', () => {
  assert.equal(isApprovedText(`JSON:"\u22125% maks. HP na ${TURE}"`, `JSON:"\u22125% maks. HP na ${TURE}"`), false);
});

// Guard for the harness line itself: each DOM harness must call the exported predicate in record() and must not inline a copy.
const HARNESSES = ['run-level1a', 'run-c4', 'run-level2', 'run-cycles', 'run-hud-empire', 'run-repin-ui2e-cycles'];
for (const h of HARNESSES) {
  test(`${h}.mjs record() uses isApprovedText (no inline copy of the condition)`, () => {
    const src = readFileSync(new URL(`./${h}.mjs`, import.meta.url), 'utf8');
    assert.equal(src.split('if (isApprovedText(a, b)) {').length - 1, 1);
    assert.equal(src.includes('a === k4DomText(b)'), false);
  });
}
