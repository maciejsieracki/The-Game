/**
 * i18n-plural-call.test.mjs: K2 of R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (guard of the calls).
 *
 * A key whose locale text selects its form by `<nazwa>Num` must receive that argument as a number. A string (`String(n)`, a
 * template, a literal) makes Fluent pick the `other` form for every number. The scan reads every .ts file of src/ with the
 * TypeScript parser: a string literal naming such a key, followed by an object literal, is a call of that key (`t(key, {…})`,
 * `new FieldPowerError(msg, key, {…})`). Every selector of the key must be present in that object and must not be a string.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { loadMessages } from './i18n-overlay.mjs';

const SRC = new URL('../src/', import.meta.url);

/** key -> its `<nazwa>Num` selectors, from the Fluent AST of locales/pl (every key with such a select). */
export function numSelectorsOf(messages) {
  const map = new Map();
  const walk = (node, acc) => {
    if (Array.isArray(node)) {
      for (const n of node) walk(n, acc);
    } else if (node !== null && typeof node === 'object') {
      if (node.type === 'select') {
        if (node.selector?.type === 'var' && /Num$/.test(node.selector.name)) acc.add(node.selector.name);
        for (const v of node.variants) walk(v.value, acc);
      } else {
        for (const k of Object.keys(node)) if (k !== 'type') walk(node[k], acc);
      }
    }
    return acc;
  };
  for (const [key, pattern] of messages) {
    const acc = walk(pattern, new Set());
    if (acc.size) map.set(key, [...acc]);
  }
  return map;
}

/** A value that is text: a string or template literal, or a call of `String(...)`. */
const isText = (n) => ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)
  || (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'String');

/** Violations in one source text; `checked` counts the calls found, `seen` the keys found. */
export function numArgViolations(text, file, selectors) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const seen = new Set();
  let checked = 0;
  const visit = (node) => {
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && node.arguments) {
      const args = [...node.arguments];
      args.forEach((a, i) => {
        if (!ts.isStringLiteralLike(a) || !selectors.has(a.text) || !args[i + 1]) return;
        const key = a.text;
        const obj = args[i + 1];
        const where = `${file}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`;
        if (!ts.isObjectLiteralExpression(obj)) {
          out.push(`${where}: ${key}: argumenty za kluczem nie są literałem obiektu`);
          return;
        }
        checked += 1;
        seen.add(key);
        for (const sel of selectors.get(key)) {
          const prop = obj.properties.find((p) => p.name && p.name.getText(sf) === sel);
          if (!prop) out.push(`${where}: ${key}: brak argumentu ${sel}`);
          else if (ts.isPropertyAssignment(prop) && isText(prop.initializer)) {
            out.push(`${where}: ${key}: ${sel} podany jako napis (${prop.initializer.getText(sf)})`);
          }
        }
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { out, checked, seen };
}

/** Every .ts file (not a test, not a declaration) below `dir`. */
function tsFiles(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = new URL(n, dir);
    if (statSync(p).isDirectory()) return tsFiles(new URL(`${n}/`, dir));
    return /\.ts$/.test(n) && !/\.test\.ts$/.test(n) && !/\.d\.ts$/.test(n) ? [p] : [];
  });
}

const SELECTORS = numSelectorsOf(loadMessages('pl'));

test('K2: 55 kluczy z selektorem liczby w locales/pl (lista wyprowadzona z pliku, nie wpisana ręcznie)', () => {
  assert.equal(SELECTORS.size, 55);
});

test('K2: każde wywołanie klucza z selektorem liczby w src/ podaje <nazwa>Num jako liczbę, nie napis', () => {
  const out = [];
  const seen = new Set();
  let checked = 0;
  for (const f of tsFiles(SRC)) {
    const r = numArgViolations(readFileSync(f, 'utf8'), f.pathname, SELECTORS);
    out.push(...r.out);
    r.seen.forEach((k) => seen.add(k));
    checked += r.checked;
  }
  assert.deepEqual(out, [], out.join('\n'));
  assert.ok(checked >= 55, `sprawdzono wywołań: ${checked}`);
  const missing = [...SELECTORS.keys()].filter((k) => !seen.has(k));
  assert.deepEqual(missing, [], `klucze bez żadnego wywołania w src/: ${missing.join(', ')}`);
});

const TRADE = new URL('./ui/diplomacyTradeBasket.ts', SRC);

test('K2 mutacja: przywrócenie String(n) w jednym wywołaniu czerwieni', () => {
  const text = readFileSync(TRADE, 'utf8');
  assert.ok(text.includes('maxTurnsNum: maxTurns'), 'wywołanie dtbt-wybierz-czas-umowy-od w diplomacyTradeBasket.ts');
  const mutated = text.replace('maxTurnsNum: maxTurns', 'maxTurnsNum: String(maxTurns)');
  const r = numArgViolations(mutated, TRADE.pathname, SELECTORS);
  assert.ok(r.out.some((x) => x.includes('dtbt-wybierz-czas-umowy-od') && x.includes('maxTurnsNum podany jako napis')), r.out.join('\n'));
});

test('K2 mutacja: szablon zamiast liczby w selektorze czerwieni', () => {
  const text = readFileSync(TRADE, 'utf8');
  const mutated = text.replace('maxTurnsNum: maxTurns', 'maxTurnsNum: `${maxTurns}`');
  const r = numArgViolations(mutated, TRADE.pathname, SELECTORS);
  assert.ok(r.out.some((x) => x.includes('maxTurnsNum podany jako napis')), r.out.join('\n'));
});

test('K2 mutacja: brak argumentu <nazwa>Num w wywołaniu czerwieni', () => {
  const text = readFileSync(TRADE, 'utf8');
  const mutated = text.replace(', maxTurnsNum: maxTurns', '');
  const r = numArgViolations(mutated, TRADE.pathname, SELECTORS);
  assert.ok(r.out.some((x) => x.includes('dtbt-wybierz-czas-umowy-od') && x.includes('brak argumentu maxTurnsNum')), r.out.join('\n'));
});

test('K2: wywołanie z liczbą (nie napisem) w nowym pliku nie jest błędem (kontrola, że reguła nie krzyczy na poprawny kod)', () => {
  const ok = "const x = t('dtbt-wybierz-czas-umowy-od', { maxTurns: String(n), maxTurnsNum: n });";
  assert.deepEqual(numArgViolations(ok, 'ok.ts', SELECTORS).out, []);
});
