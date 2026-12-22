/**
 * i18n-overlay.test.mjs: the reverse codemod used by the byte-copy gates, and safety of the UI texts it covers
 * (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { convert } from './i18n-codemod.mjs';
import { keyUses } from './i18n-keys.mjs';
import { loadMessages, OVERLAY_MARK, pinnedBytes, reverseI18n } from './i18n-overlay.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const messages = new Map(loadMessages('pl'));
const mark = `import { t } from '../i18n'; ${OVERLAY_MARK}`;
const back = (body) => reverseI18n(`${mark}\n${body}`, messages);

test('reverses every form the codemod writes', () => {
  assert.equal(back("const a = () => t('ccn-close');"), "const a = () => 'Zamknij';");
  assert.equal(back("const a = () => `<b>${t('ccn-close')}</b>`;"), 'const a = () => `<b>Zamknij</b>`;');
  assert.equal(back("const a = () => /*q'*/`<b>${t('ccn-close')}</b>` + x;"), "const a = () => '<b>Zamknij</b>' + x;");
  assert.equal(back("const a = () => `${t('ttr-turn', { n: String(turn + 1) })}`;"), 'const a = () => `Przejście · tura ${turn + 1}`;');
  assert.equal(back("const W = 'Nauka';\nconst a = () => `${/*=W*/t('nk-word')}`;"), "const W = 'Nauka';\nconst a = () => `${W}`;");
});

test('refuses what it cannot prove', () => {
  assert.throws(() => back("const a = () => t('no-such-key');"), /no message "no-such-key"/);
  assert.throws(() => back("const W = 'Inne';\nconst a = () => `${/*=W*/t('nk-word')}`;"), /constant W does not hold/);
  assert.throws(() => back("const a = () => `${t('ttr-turn')}`;"), /cannot be expanded/);
  const untouched = "const a = () => t('ccn-close');";
  assert.equal(reverseI18n(untouched, messages), untouched, 'a file without the overlay mark is left alone');
});

test('reverses the value, count, getter, constant and escape forms', () => {
  assert.equal(
    reverseI18n([
      `import { valueLabel } from './i18nValues'; ${OVERLAY_MARK}`,
      `import { formatArmiaLabel } from './formatPlI18n'; ${OVERLAY_MARK}`,
      'const a = () => `${valueLabel(u.title)} — ${formatArmiaLabel(2)}`;',
    ].join('\n'), messages),
    "import { formatArmiaLabel } from './formatPl';\nconst a = () => `${u.title} — ${formatArmiaLabel(2)}`;",
  );
  assert.equal(back("const o = { get a() { return t('ccn-close'); } };"), "const o = { a: 'Zamknij' };");
  const two = new Map(messages).set('x-two', 'Zażółć gęślą');
  assert.equal(
    reverseI18n(`${mark}\nexport const W =\n  'Zażółć '\n  + 'gęślą';\nconst a = () => /*=W*/t('x-two');`, two),
    "export const W =\n  'Zażółć '\n  + 'gęślą';\nconst a = () => W;",
  );
  assert.equal(
    reverseI18n(`${mark}\nconst a = () => t('x-two'/*uU*/);`, new Map([['x-two', 'ż']])),
    "const a = () => '\\u017C';",
  );
});

test('only the exact overlay import lines are removed: nothing can hide behind the mark', () => {
  for (const line of [
    `import './evil'; globalThis.x = 1; ${OVERLAY_MARK}`,
    `import './evil'; ${OVERLAY_MARK}`,
    `import { t } from './evil'; ${OVERLAY_MARK}`,
    `import { t, evil } from '../i18n'; ${OVERLAY_MARK}`,
    `import { t } from '../i18n'; evil(); ${OVERLAY_MARK}`,
    `import { valueLabel } from './evil'; ${OVERLAY_MARK}`,
    `import { evil } from './i18nValues'; ${OVERLAY_MARK}`,
    `import { formatArmiaLabel } from './formatPlI18n'; evil(); ${OVERLAY_MARK}`,
  ]) {
    assert.ok(back(line).split('\n').includes(line), line);
  }
  // At most one import of each kind is removed.
  assert.equal(back(mark), mark);
  const values = `import { valueLabel } from './i18nValues'; ${OVERLAY_MARK}`;
  assert.equal(back(`${values}\n${values}`), values);
});

test('refuses calls whose extra code would be dropped', () => {
  const turn = (args) => back(`const a = () => \`\${t('ttr-turn', ${args})}\`;`);
  assert.throws(() => turn('{ n: String(1) }, evil()'), /too many arguments/);
  assert.throws(() => turn('{ n: String(evil()), n: String(1) }'), /repeated argument/);
  assert.throws(() => turn('{ n: String(1), m: String(evil()) }'), /unused arguments/);
  assert.throws(() => turn('{ n: String(1), ...evil() }'), /unsupported argument/);
  assert.throws(() => turn('evil()'), /object literal/);
});

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

test('every converted source reverses to text without t() calls', () => {
  const converted = walk(join(root, 'src')).filter((f) => f.endsWith('.ts') && readFileSync(f, 'utf8').includes(OVERLAY_MARK));
  assert.ok(converted.length > 0);
  for (const file of converted) {
    const source = pinnedBytes(readFileSync(file)).toString('utf8');
    assert.ok(!source.includes(OVERLAY_MARK) && !/(?<![\w.$])(t|tx|i18nT)\('[a-z0-9]/.test(source), file);
  }
});

test('English UI texts: same variables as Polish and no new markup or attribute delimiters', () => {
  const locales = new URL('../../../locales/', import.meta.url);
  const entries = (lang, file) => new Map([...readFileSync(new URL(`${lang}/${file}`, locales), 'utf8')
    .matchAll(/^([a-z0-9][a-z0-9_-]*) = (.*)$/gm)].map((m) => [m[1], m[2].replace(/\{"(?:[^"\\]|\\.)*"\}/g, '')]));
  const files = readdirSync(new URL('en/', locales)).filter((n) => n.startsWith('ui-'));
  assert.ok(files.length >= 4, files.join());
  for (const file of files) {
    const pl = entries('pl', file);
    for (const [key, text] of entries('en', file)) {
      const vars = (s) => [...s.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]).sort().join();
      assert.equal(vars(text), vars(pl.get(key)), `${file} ${key}`);
      for (const c of ['<', '>', '"', '&', '`']) {
        if (!pl.get(key).includes(c)) assert.ok(!text.includes(c), `${file} ${key}: ${c}`);
      }
    }
  }
});

// A translated text must never become an identifier (R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222).
test('the key rule reports every identifier position and leaves drawn texts alone', () => {
  const uses = (code) => keyUses(`import { t as i18nT } from '../i18n';\n${code}`, 'x.ts').length;
  for (const code of [
    "extra(unit, t('a'));", "unitExtraField(u, tx('a'));", "data[i18nT('a')];", "const o = { [t('a')]: 1 };",
    "x === t('a');", "switch (x) { case t('a'): break; }", "map.get(t('a'));", "list.includes(valueLabel(x));",
    "el.className = t('a');", "el.id = `p-${t('a')}`;", "el.dataset.kind = t('a');", "el.classList.add(t('a'));",
    "el.setAttribute('data-x', t('a'));", "const s = { key: t('a') };", "const s = { className: x || t('a') };",
    "const h = `<div class=\"${t('a')}\">`;", "const h = '<div class=\"b ' + esc(t('a')) + '\">';",
    "const h = `<div id=\"${t('a')}-row\">`;", "const h = `<input name=${t('a')}>`;", "const h = `<i data-racje-key=\"${t('a')}\">`;",
    "const h = `<i data-${t('a')}=\"1\">`;", "function f() { const k = t('a'); return data[k]; }",
    "function f() { const c = i18nT('a'); return `<b class=\"${c}\"></b>`; }",
  ]) assert.ok(uses(code) > 0, code);
  for (const code of [
    "el.textContent = t('a');", "const h = `<b class=\"x\" title=\"${t('a')}\">${t('a')}</b>`;",
    "row(t('a'), extra(unit, 'Klasa'));", "el.setAttribute('aria-label', t('a'));", "map.set('k', t('a'));",
    "const s = { label: t('a') };", "if (label !== '') draw(t('a'));", "const h = `<i data-lock-hint=\"${t('a')}\">`;",
    "function f() { const label = t('a'); return `<b class=\"x\">${label}</b>`; }",
  ]) assert.equal(uses(code), 0, code);
});

// Reviewed places where a translated text is compared on purpose; each entry has to say why it holds in EN.
const ALLOWED_KEY_USES = [
  // formatBuildingUpkeepRowHtml returns valueLabel(BUILDING_UPKEEP_ZERO_LABEL): both sides are translated alike.
  ['src/ui/cityPanel/k05b-karty.ts', 'comparison: upkeepLine !== valueLabel(BUILDING_UPKEEP_ZERO_LABEL)'],
];

test('no source uses a translated text as a data key, lookup value, class, id or data-*', () => {
  const found = walk(join(root, 'src'))
    .filter((f) => f.endsWith('.ts'))
    .flatMap((f) => keyUses(readFileSync(f, 'utf8'), f)
      .map((hit) => [f.slice(root.length).replaceAll('\\', '/'), hit.replace(/^\d+: /, '')]));
  assert.deepEqual(found, ALLOWED_KEY_USES);
});

test('the codemod cannot produce a translated identifier', () => {
  const entries = [['Klasa', 'x-klasa'], ['wykonaj', 'x-wykonaj'], ['poziom', 'x-poziom']];
  const source = [
    "import { esc } from './esc';",
    'export function draw(unit) {',
    "  const value = extra(unit, 'Klasa');",
    "  return '<button class=\"wykonaj\">wykonaj</button><i data-racje-key=\"poziom\">poziom</i>' + row('Klasa', value);",
    '}',
  ].join('\n');
  const out = convert(source, entries, 'src/ui/x.ts');
  assert.ok(out.includes("extra(unit, 'Klasa')"), out);
  assert.ok(out.includes('class="wykonaj">${t(\'x-wykonaj\')}</button>'), out);
  assert.ok(out.includes('data-racje-key="poziom">${t(\'x-poziom\')}</i>'), out);
  assert.ok(out.includes("row(t('x-klasa'), value)"), out);
  assert.deepEqual(keyUses(out, 'src/ui/x.ts'), []);

  const indirect = "export function draw(data) {\n  const key = 'Klasa';\n  return data[key];\n}";
  assert.throws(() => convert(indirect, [['Klasa', 'x-klasa']], 'src/ui/x.ts'), /would become an identifier/);
});
