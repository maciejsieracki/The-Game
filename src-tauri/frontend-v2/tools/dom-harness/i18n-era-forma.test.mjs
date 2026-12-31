// i18n-era-forma.test.mjs — D5-100 (R-CLAUDE-D5-I18N-ERA-FORMA-20261230, criteria E1-E3).
// Goal: a number-only epoch (above the named range, EPOCH_LABEL 1-3) has one form in every place: "Era 4" in EN and "Epoka 4" in PL
// (the form of locales/pl and of k07a-fundament.ts). A named epoch keeps its label form: "Era: Stone" (EN), "Epoka <name>" (PL).
// The composed results are computed from the source text itself: each declaration or expression is cut out of the module
// file, transpiled, and run against the real locales/ through the pure i18n core. Nothing is typed by hand for the composition.
// The double label "Era: Era 4" must never appear, except at the one documented exception (k05b-karty, see its test).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';

const sources = localeSources();
const translatorFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const EN_T = translatorFor('en');
const PL_T = translatorFor('pl');
const src = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const NUM = 4; // first epoch without a name (EPOCH_LABEL has 1-3)
const NAMED = 1; // EPOCH_LABEL[1] is the named form: valueLabel maps it through the locale

// One top-level declaration cut out of a module: `function NAME ... }` up to the column-0 closing brace,
// or `const NAME ...;` up to the first line that ends with a semicolon. The `export` keyword is dropped.
function declOf(rel, name) {
  const text = src(rel);
  const fn = new RegExp(`^(?:export )?function ${name}\\b[\\s\\S]*?^\\}`, 'm').exec(text);
  const cst = fn ? null : new RegExp(`^(?:export )?const ${name}\\b[\\s\\S]*?;$`, 'm').exec(text);
  const hit = fn ?? cst;
  assert.ok(hit, `${rel}: declaration ${name} not found`);
  return hit[0].replace(/^export /m, '');
}

// Statement(s) cut out of a module by a pattern; the first capture group, or the whole match when there is none.
function stmtOf(rel, pattern) {
  const hit = pattern.exec(src(rel));
  assert.ok(hit, `${rel}: statement not found for ${pattern}`);
  return hit[1] ?? hit[0];
}

// Transpiles the cut-out TypeScript and runs it in one function scope with the given bindings; returns the expression `ret`.
function run(parts, scope, ret) {
  const js = ts.transpileModule(parts.join('\n'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  return new Function(...Object.keys(scope), `${js}\nreturn ${ret};`)(...Object.values(scope));
}

// The real valueLabel of src/ui/i18nValues.ts (KEYS table plus the function), bound to one language.
const valueLabelFor = (tr) => run([declOf('src/ui/i18nValues.ts', 'KEYS'), declOf('src/ui/i18nValues.ts', 'valueLabel')], { t: tr }, 'valueLabel');

// Everything the composition needs, per language. Each site is evaluated from its own source line.
function sitesFor(tr) {
  const tx = (key, args) => tr(key, args);
  const valueLabel = valueLabelFor(tr);
  const EPOCH_LABEL = run([declOf('src/ui/cityPanel/k01a-fundament.ts', 'EPOCH_LABEL')], {}, 'EPOCH_LABEL');
  const k01a = run(
    [declOf('src/ui/cityPanel/k01a-fundament.ts', 'EPOCH_LABEL'), declOf('src/ui/cityPanel/k01a-fundament.ts', 'epochLabelNum')],
    { tx, valueLabel },
    'epochLabelNum',
  );
  const ba = run(
    [declOf('src/ui/entityCards/buildingAdapter.ts', 'EPOCH_LABEL'),
      declOf('src/ui/entityCards/buildingAdapter.ts', 'epochLabelNum'),
      declOf('src/ui/entityCards/buildingAdapter.ts', 'epochChipLabel')],
    { tx, valueLabel },
    '{ epochLabelNum, epochChipLabel }',
  );
  // k04b-stock.ts era tag block: from the eraName line to the textContent statement, run with a stub el().
  const k04bBlock = stmtOf('src/ui/cityPanel/k04b-stock.ts', /^( *const eraName = EPOCH_LABEL[\s\S]*?eraTag\.textContent = [\s\S]*?;)$/m);
  const el = (tag, cls) => ({ tagName: tag, className: cls, textContent: '' });
  const k04b = (epoch) => run([k04bBlock], { EPOCH_LABEL, t: tr, valueLabel, input: { epoch }, el }, 'eraTag.textContent');
  // k07a-fundament.ts reference line (number form); the template is evaluated as written in the source.
  const k07aTpl = stmtOf('src/ui/cityPanel/k07a-fundament.ts', /class="era-b">(.*?)<\/div>/);
  const k07a = new Function('t', 'epoch', `return \`${k07aTpl}\`;`)(tr, NUM);
  // k05b-karty.ts card line (lower-cased, CSS uppercases it); evaluated from the source template.
  const k05bTpl = stmtOf('src/ui/cityPanel/k05b-karty.ts', /class="bld-infocard-era-dot"><\/span>(.*?)`;/);
  const k05b = (epoch) => new Function('tx', 'epochLabelNum', 'def', `return \`${k05bTpl}\`;`)(tx, k01a, { epokaWejscia: epoch });
  return {
    k07a: k07a,
    k01aNum: k01a(NUM),
    chipNum: ba.epochChipLabel(NUM),
    chipNamed: ba.epochChipLabel(NAMED),
    baNum: ba.epochLabelNum(NUM),
    k04bNamed: k04b(NAMED),
    k04bNum: k04b(NUM),
    k05bNamed: k05b(NAMED),
    k05bNum: k05b(NUM),
  };
}

const EN = sitesFor(EN_T);
const PL = sitesFor(PL_T);

test('E3: number-only epoch reads "Era 4" in EN and "Epoka 4" in PL on every site (k07a, k01a, buildingAdapter, k04b)', () => {
  for (const r of [EN, PL]) {
    assert.equal(r.k01aNum, r.k07a, 'k01a epochLabelNum uses the k07a form');
    assert.equal(r.baNum, r.k07a, 'buildingAdapter epochLabelNum uses the k07a form');
    assert.equal(r.chipNum, r.k07a, 'header pill, number branch');
    assert.equal(r.k04bNum, r.k07a, 'k04b strip tag, number branch');
  }
  assert.equal(EN.k07a, 'Era 4');
  assert.equal(PL.k07a, 'Epoka 4'); // i18n-allow: PL locale value under test (form of locales/pl, k07a)
});

test('E3: named epoch keeps its label form (EN "Era: Stone", PL "Epoka <name>"; D5 item 92 forms unchanged)', () => {
  assert.equal(EN.chipNamed, 'Era: Stone');
  assert.equal(PL.chipNamed, 'Epoka Kamień'); // i18n-allow: PL locale value under test (named chip)
  assert.equal(EN.k04bNamed, 'Era: Stone');
  assert.equal(PL.k04bNamed, 'Epoka Kamień'); // i18n-allow: PL locale value under test (named strip tag)
  assert.equal(EN.k05bNamed, 'Era: stone');
  assert.equal(PL.k05bNamed, 'Epoka kamień'); // i18n-allow: PL locale value under test (named card line)
});

test('E3: k05b-karty number branch is the documented exception (byte copy of the web block, web decides)', () => {
  // Known and accepted: the card block is a byte copy of the web source; the exception is listed in the dispatch addendum.
  assert.equal(EN.k05bNum, 'Era: era 4');
  assert.equal(PL.k05bNum, 'Epoka epoka 4'); // i18n-allow: PL locale value under test (documented exception)
});

test('E3: no double label in any composed result (EN and PL)', () => {
  const doubled = /\b(Era|Epoka|era|epoka)\b:? (Era|Epoka|era|epoka)\b/;
  const exception = new Set(['k05bNum']); // documented exception above
  for (const r of [EN, PL]) {
    for (const [site, text] of Object.entries(r)) {
      if (exception.has(site)) continue;
      assert.doesNotMatch(text, doubled, `${site}: "${text}"`);
    }
  }
});

test('E3: the colon keys stay for the named form only (no number-only composition with a colon label)', () => {
  assert.doesNotMatch(src('src/ui/entityCards/buildingAdapter.ts'), /tx\('bar-epoka'\)\} \$\{n\}/);
  assert.doesNotMatch(src('src/ui/cityPanel/k04b-stock.ts'), /t\('k04b-stock-epoka'\)\} \$\{input\.epoch\}/);
  assert.equal(EN_T('bar-epoka'), 'Era:', 'named-form label keeps its colon');
  assert.equal(EN_T('k04b-stock-epoka'), 'Era:');
});
