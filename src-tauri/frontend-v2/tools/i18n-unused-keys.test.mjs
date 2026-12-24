/**
 * i18n-unused-keys.test.mjs: the classes of the unused-keys report on small data (R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  NAME_SCAN_LIMIT, analyze, frontPrefixes, gitGrep, kindOf, listSources, nameCandidates, proposal, rustPrefixes,
} from './i18n-unused-keys.mjs';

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

test('a parenthesised template key keeps its static prefix (staticText of i18n-keys.mjs)', () => {
  const found = frontPrefixes('t((`tile-${id}`));', FRONT);
  assert.deepEqual(found.prefixes.map((p) => [p.prefix, p.origin]), [['tile-', 'translator']]);
  assert.equal(found.unknown.length, 0);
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

test('prefixes report how many keys they cover, so an unexplained prefix is visible', () => {
  const keys = new Map([['tile-yield-a', at], ['tile-yield-b', at], ['zz-other', at]]);
  const { prefixes } = analyze({ keys, sources: [{ path: FRONT, kind: 'front', text: 't(`tile-yield-${id}`); t(`gone-${x}`);' }] });
  assert.deepEqual(prefixes.map((p) => [p.prefix, p.keysWithPrefix]), [['tile-yield-', 2], ['gone-', 0]]);
});

test('class e: a file over the name-scan limit is seen by the grep test, so its key is not class e', () => {
  const dir = mkdtempSync(join(tmpdir(), 'civ-unused-keys-'));
  try {
    const root = `${dir}/`;
    execFileSync('git', ['init', '-q', dir]);
    writeFileSync(`${dir}/small.ts`, "t('ui-small-orphan-x');\n");
    writeFileSync(`${dir}/big.html`, `${'x'.repeat(NAME_SCAN_LIMIT + 1)}\nui-big-only\n`);
    const { sources, large } = listSources(root);
    assert.deepEqual(large, ['big.html']);
    assert.deepEqual(sources.map((s) => s.path), ['small.ts']);
    assert.deepEqual(gitGrep('ui-big-only', root), ['big.html']);
    assert.deepEqual(gitGrep('ui-nowhere-at-all', root), []);
    const keys = new Map([['ui-big-only', at], ['ui-nowhere-at-all', at]]);
    const grepKey = (key) => gitGrep(key, root);
    const { rows } = analyze({ keys, sources, grepKey });
    const byKey = Object.fromEntries(rows.map((r) => [r.key, [r.cls, r.kinds]]));
    assert.deepEqual(byKey['ui-big-only'], ['d', 'substring'], 'written in a big file: not class e');
    assert.deepEqual(byKey['ui-nowhere-at-all'], ['e', '']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('class e: a tracked file that a sparse checkout leaves out is still searched (the index is read)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'civ-unused-keys-'));
  try {
    const root = `${dir}/`;
    execFileSync('git', ['init', '-q', dir]);
    writeFileSync(`${dir}/skipped.html`, '<p>ui-only-in-skipped-dir</p>\n');
    execFileSync('git', ['-C', dir, 'add', 'skipped.html']);
    rmSync(`${dir}/skipped.html`);
    assert.deepEqual(gitGrep('ui-only-in-skipped-dir', root), ['skipped.html']);
    assert.deepEqual(gitGrep('ui-nowhere-at-all', root), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('class e with the plain text written in front code is flagged, not proposed for removal', () => {
  const keys = new Map([
    ['ui-zelazo', { file: 'ui-cards.ftl', line: 3, text: '\u017Belazo' }],
    ['ui-plain-orphan', { file: 'ui-cards.ftl', line: 4, text: 'Nigdzie' }],
  ]);
  const sources = [{ path: FRONT, kind: 'front', text: "const EPOKA = [{ epoka: '\u017Belazo' }];" }];
  const { rows } = analyze({ keys, sources, grepKey: () => [] });
  const zelazo = rows.find((r) => r.key === 'ui-zelazo');
  assert.equal(zelazo.cls, 'e');
  assert.equal(zelazo.kinds, 'value-in-front');
  assert.deepEqual(zelazo.evidence, [FRONT]);
  assert.match(proposal(zelazo), /check by hand/);
  assert.match(proposal(rows.find((r) => r.key === 'ui-plain-orphan')), /orphan/);
});

test('proposal text follows the class and does not assign a cause to test-only keys', () => {
  assert.match(proposal({ cls: 'e', kinds: '' }), /orphan/);
  assert.match(proposal({ cls: 'd', kinds: 'test' }), /keep/);
  assert.doesNotMatch(proposal({ cls: 'd', kinds: 'test' }), /panel|connected/);
  assert.match(proposal({ cls: 'c', kinds: '' }), /uncertain/);
});
