// i18n-era-forma.test.mjs — D5-100 (R-CLAUDE-D5-I18N-ERA-FORMA-20261230, criteria E1-E3).
// Goal: a number-only epoch (above the named range, EPOCH_LABEL 1-3) has one form in every place: "Era 4" in EN and "Epoka 4" in PL
// (the form of locales/pl and of k07a-fundament.ts:254). A named epoch keeps its label form: "Era: Stone" / "Epoka Kamień".
// Pure node: the real locales/ through the pure i18n core, and the sources of the modules read as text. Each composed result is
// built the way the source builds it (the lines named in the assertions); the double label "Era: Era 4" must never appear.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';

const sources = localeSources();
const translatorFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const en = translatorFor('en');
const pl = translatorFor('pl');
const source = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const NUM = 4; // first epoch without a name (EPOCH_LABEL has 1-3)
const NAMED = 'val-stone'; // EPOCH_LABEL[1] = 'Kamień' -> valueLabel -> "Stone" / "Kamień"

// Composed results, one per site, per language. Each mirrors the expression of the source line named in the comment.
const composed = (tr) => ({
  // k07a-fundament.ts:254 (reference form): t('k07a-fundament-epoka') + epoch
  k07a: `${tr('k07a-fundament-epoka')} ${NUM}`,
  // k01a-fundament.ts:725 epochLabelNum (number branch) and its users buildingAdapter.ts:260, k05b-karty.ts:415
  k01aNum: `${tr('k01a-fundament-epoka')} ${NUM}`,
  // buildingAdapter.ts epochChipLabel (header pill), number branch: no prefix in front of epochLabelNum
  chipNum: `${tr('k01a-fundament-epoka')} ${NUM}`,
  // buildingAdapter.ts epochChipLabel (header pill), named branch
  chipNamed: `${tr('bar-epoka')} ${tr(NAMED)}`,
  // k04b-stock.ts:97 named branch (strip tag)
  k04bNamed: `${tr('k04b-stock-epoka')} ${tr(NAMED)}`,
  // k04b-stock.ts number branch (strip tag)
  k04bNum: `${tr('k01a-fundament-epoka')} ${NUM}`,
  // k05b-karty.ts card line, named branch (lower-cased, CSS uppercases it). Its number branch is NOT changed here:
  // the card block is a byte copy of the web source (verify-k05b-copies.mjs), see the report of D5-100.
  k05bNamed: `${tr('k05b-karty-epoka')} ${tr(NAMED).toLowerCase()}`,
});

const EN = composed(en);
const PL = composed(pl);

test('E3: number-only epoch reads "Era 4" in EN and "Epoka 4" in PL on every site (k07a, k01a, buildingAdapter, k04b, k05b)', () => {
  for (const r of [EN, PL]) {
    assert.equal(r.k01aNum, r.k07a, 'k01a epochLabelNum uses the k07a form');
    assert.equal(r.chipNum, r.k07a, 'header pill, number branch');
    assert.equal(r.k04bNum, r.k07a, 'k04b strip tag, number branch');
  }
  assert.equal(EN.k07a, 'Era 4');
  assert.equal(PL.k07a, 'Epoka 4'); // i18n-allow: PL locale value under test (form of locales/pl, k07a)
});

test('E3: named epoch keeps its label form: "Era: Stone" / "Epoka Kamień" (poz. 92 forms unchanged)', () => {
  assert.equal(EN.chipNamed, 'Era: Stone');
  assert.equal(PL.chipNamed, 'Epoka Kamień'); // i18n-allow: PL locale value under test (named chip)
  assert.equal(EN.k04bNamed, 'Era: Stone');
  assert.equal(PL.k04bNamed, 'Epoka Kamień'); // i18n-allow: PL locale value under test (named strip tag)
  assert.equal(EN.k05bNamed, 'Era: stone');
  assert.equal(PL.k05bNamed, 'Epoka kamień'); // i18n-allow: PL locale value under test (named card line)
});

test('E3: no double label in any composed result (EN and PL)', () => {
  const doubled = /\b(Era|Epoka|era|epoka)\b:? (Era|Epoka|era|epoka)\b/;
  for (const r of [EN, PL]) for (const [site, text] of Object.entries(r)) assert.doesNotMatch(text, doubled, `${site}: "${text}"`);
});

test('E3: the sources compose the forms above (pins the lines of the composed results)', () => {
  const ba = source('src/ui/entityCards/buildingAdapter.ts');
  assert.match(ba, /return valueLabel\(EPOCH_LABEL\[n\]\) \?\? `\$\{tx\('k01a-fundament-epoka'\)\} \$\{n\}`;/, 'buildingAdapter epochLabelNum number branch');
  assert.match(ba, /return EPOCH_LABEL\[n\] \? `\$\{tx\('bar-epoka'\)\} \$\{epochLabelNum\(n\)\}` : epochLabelNum\(n\);/, 'buildingAdapter epochChipLabel');
  assert.match(ba, /epochChipLabel\(building\.epokaWejscia\),/, 'header pill uses epochChipLabel');
  assert.doesNotMatch(ba, /`\$\{tx\('bar-epoka'\)\} \$\{epochLabelNum\(building\.epokaWejscia\)\}`/, 'old header pill (double label) is gone');
  const k04b = source('src/ui/cityPanel/k04b-stock.ts');
  assert.match(k04b, /eraName\s*\?\s*`\$\{t\('k04b-stock-epoka'\)\} \$\{valueLabel\(eraName\)\}`/, 'k04b named branch');
  assert.match(k04b, /: `\$\{t\('k01a-fundament-epoka'\)\} \$\{input\.epoch\}`/, 'k04b number branch');
  assert.match(source('src/ui/cityPanel/k07a-fundament.ts'), /\$\{t\('k07a-fundament-epoka'\)\} \$\{epoch\}/, 'k07a reference line');
});

test('E3: the colon keys stay for the named form only (no number-only composition with a colon label)', () => {
  for (const file of ['src/ui/entityCards/buildingAdapter.ts', 'src/ui/cityPanel/k04b-stock.ts']) {
    assert.doesNotMatch(source(file), /tx\('bar-epoka'\)\} \$\{n\}|t\('k04b-stock-epoka'\)\} \$\{input\.epoch\}/, file);
  }
  assert.equal(en('bar-epoka'), 'Era:', 'named-form label keeps its colon');
  assert.equal(en('k04b-stock-epoka'), 'Era:');
});
