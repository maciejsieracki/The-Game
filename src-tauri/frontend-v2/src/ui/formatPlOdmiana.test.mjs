// Polish count labels (fpl-units, fpl-cities, fpl-queues and the army labels that embed them) must use the CLDR
// plural categories of `pl` (one / few / many). The expected forms come from a hand-written CLDR rule, not from the
// .ftl files, and the rule is cross-checked against Intl.PluralRules('pl'). The values come from the real formatter
// in ui/formatPlI18n.ts, which reaches Fluent through t(). R-CLAUDE-D5-I18N-ODMIANA-PL-20261223, criteria K1 and K2.
import assert from 'node:assert/strict';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'odmiana-pl-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const names = ['i18n/index', 'ui/formatPlI18n'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, port] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));

/** CLDR cardinal category for `pl`, integers only. Written out by hand so the oracle does not depend on the .ftl files. */
const cldrPl = (n) => {
  if (n === 1) return 'one';
  const last = n % 10;
  const lastTwo = n % 100;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'few';
  return 'many';
};

const FORMS = {
  formatJednostkiCount: { one: 'jednostka', few: 'jednostki', many: 'jednostek' },
  formatMiastaCount: { one: 'miasto', few: 'miasta', many: 'miast' },
  formatKolejkiCount: { one: 'kolejka', few: 'kolejki', many: 'kolejek' },
};
const expectedCount = (fn, n) => `${n} ${FORMS[fn][cldrPl(n)]}`;
const ALL = Array.from({ length: 1001 }, (_, n) => n);

// Base snapshot: the three count messages exactly as they stood in locales/pl/ui-values.ftl at commit 1d80974c8,
// before R-CLAUDE-D5-I18N-ODMIANA-PL-20261223. Formatted with the same Fluent version and options as the app
// (useIsolating: false, see i18n/core.ts), so "dotąd" means what the app printed before this change.
const BASE_FTL = `
fpl-units = { $n ->
    [1] { $shown } jednostka
    [2] { $shown } jednostki
    [3] { $shown } jednostki
    [4] { $shown } jednostki
   *[other] { $shown } jednostek
  }
fpl-cities = { $n ->
    [1] { $shown } miasto
    [2] { $shown } miasta
    [3] { $shown } miasta
    [4] { $shown } miasta
   *[other] { $shown } miast
  }
fpl-queues = { $n ->
    [1] { $shown } kolejka
    [2] { $shown } kolejki
    [3] { $shown } kolejki
    [4] { $shown } kolejki
   *[other] { $shown } kolejek
  }
`;
const baseBundle = new FluentBundle('pl', { useIsolating: false });
assert.deepEqual(baseBundle.addResource(new FluentResource(BASE_FTL)), []);
const baseCount = (key, n) => baseBundle.formatPattern(baseBundle.getMessage(key).value, { n, shown: String(n) });
const BASE_KEY = { formatJednostkiCount: 'fpl-units', formatMiastaCount: 'fpl-cities', formatKolejkiCount: 'fpl-queues' };
const EXPECTED_CHANGED = 267; // integers 0..1000 that the base got wrong for each key (CLDR few, n > 4)

test('oracle: the hand-written CLDR rule agrees with Intl.PluralRules("pl") for 0..1000', () => {
  const intl = new Intl.PluralRules('pl');
  for (const n of ALL) assert.equal(cldrPl(n), intl.select(n), `n=${n}`);
});

test('K1: the numbers from the dispatch get the right Polish unit form from the real formatter', () => {
  I.setLanguage('pl');
  const expected = {
    0: '0 jednostek', 1: '1 jednostka', 2: '2 jednostki', 4: '4 jednostki', 5: '5 jednostek', 11: '11 jednostek',
    12: '12 jednostek', 14: '14 jednostek', 21: '21 jednostek', 22: '22 jednostki', 25: '25 jednostek',
    101: '101 jednostek', 102: '102 jednostki', 112: '112 jednostek', 122: '122 jednostki',
  };
  for (const [n, text] of Object.entries(expected)) {
    assert.equal(port.formatJednostkiCount(Number(n)), text, `formatJednostkiCount(${n})`);
  }
});

test('K1/K2: every integer 0..1000 gets the CLDR pl form for units, cities and queues', () => {
  I.setLanguage('pl');
  for (const fn of Object.keys(FORMS)) {
    const wrong = ALL.filter((n) => port[fn](n) !== expectedCount(fn, n));
    assert.deepEqual(wrong, [], `${fn} wrong for n=${wrong.slice(0, 12).join(', ')}`);
  }
});

test('K2: against the base (1d80974c8) the changed integers are exactly the ones the base got wrong', () => {
  I.setLanguage('pl');
  assert.equal(baseCount('fpl-units', 1), '1 jednostka');
  assert.equal(baseCount('fpl-units', 4), '4 jednostki');
  assert.equal(baseCount('fpl-units', 22), '22 jednostek');
  assert.equal(baseCount('fpl-units', 122), '122 jednostek');
  const labels = [
    ['formatJednostkiCount', (n) => baseCount('fpl-units', n), (n) => expectedCount('formatJednostkiCount', n)],
    ['formatMiastaCount', (n) => baseCount('fpl-cities', n), (n) => expectedCount('formatMiastaCount', n)],
    ['formatKolejkiCount', (n) => baseCount('fpl-queues', n), (n) => expectedCount('formatKolejkiCount', n)],
    ['formatArmiaLabel', (n) => `Armia — ${baseCount('fpl-units', n)}`, (n) => `Armia — ${expectedCount('formatJednostkiCount', n)}`],
    ['formatZaznaczArmieLabel', (n) => `Zaznacz armię — ${baseCount('fpl-units', n)}`, (n) => `Zaznacz armię — ${expectedCount('formatJednostkiCount', n)}`],
  ];
  for (const [fn, base, cldr] of labels) {
    const changed = ALL.filter((n) => port[fn](n) !== base(n));
    const baseWrong = ALL.filter((n) => base(n) !== cldr(n));
    assert.deepEqual(changed, baseWrong, `${fn}: changed integers differ from the base-wrong ones`);
    assert.equal(changed.length, EXPECTED_CHANGED, `${fn}: number of changed integers 0..1000`);
  }
});

test('army labels embed the same units form for every integer 0..1000', () => {
  I.setLanguage('pl');
  for (const n of ALL) {
    assert.equal(port.formatArmiaLabel(n), `Armia — ${expectedCount('formatJednostkiCount', n)}`, `formatArmiaLabel(${n})`);
    assert.equal(port.formatZaznaczArmieLabel(n), `Zaznacz armię — ${expectedCount('formatJednostkiCount', n)}`, `formatZaznaczArmieLabel(${n})`);
  }
});

test('English count labels are unchanged by the Polish forms', () => {
  I.setLanguage('en');
  assert.equal(port.formatJednostkiCount(1), '1 unit');
  assert.equal(port.formatJednostkiCount(22), '22 units');
  assert.equal(port.formatMiastaCount(22), '22 cities');
  assert.equal(port.formatKolejkiCount(22), '22 queues');
  I.setLanguage('pl');
});
