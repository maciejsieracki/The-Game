/**
 * i18n-unused-keys.test.mjs: the classes of the unused-keys report on small data (R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyze, frontPrefixes, kindOf, nameCandidates, proposal, rustPrefixes } from './i18n-unused-keys.mjs';

const FRONT = 'src-tauri/frontend-v2/src/ui/panel.ts';
const RUST = 'rust-port/engine/src/menu.rs';
const at = { file: 'common.ftl', line: 1 };

test('a name counts only when it stands alone', () => {
  const names = nameCandidates("t('ng-step-a'); x = `${p}-ui-x`; y = 'sld-load-title';");
  assert.ok(names.has('ng-step-a'));
  assert.ok(names.has('ui-x'), 'edge hyphens of a template piece are not part of the name');
  assert.ok(names.has('sld-load-title'));
  assert.ok(!names.has('sld-load'), 'a longer name does not use its prefix');
});

test('kinds: production, tests, docs and locales are told apart', () => {
  assert.equal(kindOf(FRONT), 'front');
  assert.equal(kindOf('src-tauri/frontend-v2/src/ui/panel.test.mjs'), 'test');
  assert.equal(kindOf('src-tauri/frontend-v2/tools/i18n-keys.mjs'), 'test');
  assert.equal(kindOf(RUST), 'rust');
  assert.equal(kindOf('rust-port/i18n/tests/i18n.rs'), 'test');
  assert.equal(kindOf('docs/notes.md'), 'doc');
  assert.equal(kindOf('locales/pl/common.ftl'), null);
  assert.equal(kindOf('dyspozycje/autobot/x.md'), null);
});

test('dynamic prefixes come from templates, concatenation, translator calls and helper arguments', () => {
  const tpl = frontPrefixes("t(`tile-yield-${id}`); const k = 'data-' + kind + '-' + slug; named(t, 'tile-improvement', key);", FRONT);
  const byPrefix = Object.fromEntries(tpl.prefixes.map((p) => [p.prefix, p.origin]));
  assert.equal(byPrefix['tile-yield-'], 'translator');
  assert.equal(byPrefix['data-'], 'template');
  assert.equal(byPrefix['tile-improvement'], 'argument');
  assert.equal(tpl.unknown.length, 0);
  const plain = frontPrefixes("t('plain-key'); t(someVar);", FRONT);
  assert.deepEqual(plain.prefixes, []);
  assert.equal(plain.unknown.length, 1, 'a translator call with a variable key is listed, not guessed');
});

test('rust format strings give prefixes; escaped braces do not', () => {
  const found = rustPrefixes('let a = format!("ng-step-{}", n); let b = "{{x}}";', RUST);
  assert.deepEqual(found.map((p) => p.prefix), ['ng-step-']);
});

test('classes: used, dynamic, test-only, unused; an unused name inside a longer one is not class e', () => {
  const keys = new Map([
    ['ui-used', at], ['ui-rust', at], ['ui-tests', at], ['ui-tile-1', at], ['ui-orphan', at], ['ui-orphan-long', at],
    ['tile-improvement-farma', at], ['ui-dyn-a', at],
  ]);
  const sources = [
    { path: FRONT, kind: 'front', text: "t('ui-used'); t(`ui-tile-${id}`); named(t, 'tile-improvement', k); ui-orphan-long" },
    { path: RUST, kind: 'rust', text: 'let m = "ui-rust";' },
    { path: 'src-tauri/frontend-v2/src/ui/panel.test.mjs', kind: 'test', text: "t('ui-tests')" },
    { path: 'docs/notes.md', kind: 'doc', text: 'see ui-orphan-long' },
  ];
  const { rows } = analyze({ keys, sources });
  const cls = Object.fromEntries(rows.map((r) => [r.key, r.cls]));
  assert.equal(cls['ui-used'], 'a');
  assert.equal(cls['ui-rust'], 'b');
  assert.equal(cls['ui-tests'], 'd');
  assert.equal(cls['ui-tile-1'], 'c', 'a dynamically built key is never reported as certainly unused');
  assert.equal(cls['tile-improvement-farma'], 'c', 'a helper stem builds the key');
  assert.equal(cls['ui-dyn-a'], 'e');
  assert.equal(cls['ui-orphan'], 'd', 'the name occurs inside ui-orphan-long, so the grep test fails');
  assert.equal(rows.find((r) => r.key === 'ui-orphan').kinds, 'substring');
  assert.equal(cls['ui-orphan-long'], 'a');
});

test('proposal text follows the class', () => {
  assert.match(proposal({ cls: 'e', kinds: '' }), /orphan/);
  assert.match(proposal({ cls: 'd', kinds: 'test' }), /keep/);
  assert.match(proposal({ cls: 'c', kinds: '' }), /uncertain/);
});
