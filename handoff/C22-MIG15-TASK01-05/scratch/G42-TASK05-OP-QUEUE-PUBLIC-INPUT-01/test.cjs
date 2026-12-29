'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const { extractPublicInput, browserSnippet, TASK_KEY } = require('./queue-public-input.cjs');

const HERE = __dirname;
const BUILD = path.resolve(HERE, '..', 'host-task14-cfbe3ae0-02');
const TREE = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const check = (name, fn) => { fn(); process.stdout.write(`PASS ${name}\n`); };

function node(attrs = {}, children = [], value = '', opts = {}) {
  return {
    ...opts,
    value,
    textContent: opts.textContent || '',
    innerText: opts.innerText || opts.textContent || '',
    isConnected: true,
    getAttribute(key) { return Object.hasOwn(attrs, key) ? String(attrs[key]) : null; },
    querySelectorAll(selector) {
      const matches = el => {
        if (selector === '[data-erp-root]') return el.getAttribute('data-erp-root') !== null;
        if (selector === '[data-erp="gen"]') return el.getAttribute('data-erp') === 'gen';
        if (selector === '[data-unit]') return el.getAttribute('data-unit') !== null;
        if (selector === '[data-erp="qty"]') return el.getAttribute('data-erp') === 'qty';
        if (selector === '[data-recruit-idx]') return el.getAttribute('data-recruit-idx') !== null;
        return false;
      };
      return descendants(children).filter(matches);
    },
  };
}
function descendants(xs) { return xs.flatMap(x => [x, ...descendants(x.children || [])]); }
function publicTemplate({ selectedId = 'general-42', queue = true } = {}) {
  const qtyA = node({ 'data-erp': 'qty' }, [], '2');
  const qtyB = node({ 'data-erp': 'qty' }, [], '0');
  const genA = node({ 'data-erp': 'gen', 'data-gen': 'general-41', 'aria-pressed': 'false' });
  const genB = node({ 'data-erp': 'gen', 'data-gen': 'general-42', 'aria-pressed': selectedId === 'general-42' ? 'true' : 'false' });
  const genC = node({ 'data-erp': 'gen', 'data-gen': 'general-43', 'aria-pressed': selectedId === 'general-43' ? 'true' : 'false' });
  const rowA = node({ 'data-unit': 'Spearman' }, [qtyA]);
  const rowB = node({ 'data-unit': 'Archer' }, [qtyB]);
  const root = node({ 'data-erp-root': '' }, [genA, genB, genC, rowA, rowB]);
  const queueRow = node({ 'data-recruit-idx': '0' }, [], '', { textContent: 'Spearman 80 1 tura' });
  return node({}, [root, ...(queue ? [queueRow] : [])]);
}

check('pinned-build-files', () => {
  for (const [name, bytes, digest] of PINS) {
    const file = path.join(BUILD, name);
    assert.equal(fs.statSync(file).size, bytes, `${name} byte size`);
    assert.equal(sha(fs.readFileSync(file)), digest, `${name} SHA-256`);
  }
});

check('pinned-frozen-source-contract', () => {
  const panel = fs.readFileSync(path.join(HERE, 'frozen-empireRecruitPanel.ts'), 'utf8');
  const city = fs.readFileSync(path.join(HERE, 'frozen-cityPanel.ts'), 'utf8');
  const general = fs.readFileSync(path.join(HERE, 'frozen-recruit-general.ts'), 'utf8');
  const gameRepo = path.resolve(HERE, '..', '..', 'The-Game');
  for (const [file, gitPath] of [
    ['frozen-empireRecruitPanel.ts', 'gra/src/ui/empireRecruitPanel.ts'],
    ['frozen-cityPanel.ts', 'gra/src/ui/cityPanel.ts'],
    ['frozen-recruit-general.ts', 'gra/src/game/recruit-general.ts'],
  ]) {
    const frozenBytes = cp.execFileSync('git', ['-C', gameRepo, 'show', `${TREE}:${gitPath}`]);
    assert.deepEqual(fs.readFileSync(path.join(HERE, file)), frozenBytes, `${file} exact frozen-tree bytes`);
  }
  assert.match(panel, /data-erp="gen" data-gen=/);
  assert.match(panel, /aria-pressed="\$\{on\}"/);
  assert.match(panel, /data-unit="\$\{esc\(r\.id\)\}"/);
  assert.match(panel, /data-erp="qty"/);
  assert.match(city, /qi\.dataset\.recruitIdx = String\(i\)/);
  assert.doesNotMatch(city, /qi\.dataset\.(?:orderId|followGeneral|rallyGeneralId)/);
  assert.match(general, /return \{ followGeneral: true, rallyGeneralId: generalId \}/);
  const treeType = cp.execFileSync('git', ['-C', gameRepo, 'cat-file', '-t', TREE], { encoding: 'utf8' }).trim();
  assert.equal(treeType, 'tree', 'cfbe3ae0 must remain the exact frozen source tree');
});

check('public-leader-and-drafts-plus-required-queue-block', () => {
  const result = extractPublicInput(publicTemplate());
  assert.equal(result.taskKey, TASK_KEY);
  assert.equal(result.status, 'BLOCK');
  assert.equal(result.selectedGeneralId, 'general-42');
  assert.deepEqual(result.draftOrders.map(x => [x.unitTypeId, x.quantity]), [['Spearman', 2], ['Archer', 0]]);
  assert.ok(result.blockers.some(x => /no public stable order ID/.test(x)));
  assert.ok(result.blockers.some(x => /no public followGeneral intent/.test(x)));
  assert.ok(result.blockers.some(x => /no public rallyGeneralId intent/.test(x)));
});

check('missing-selected-leader-ID-blocks', () => {
  const doc = publicTemplate({ selectedId: null });
  const baseQuery = doc.querySelectorAll;
  doc.querySelectorAll = selector => {
    const found = baseQuery(selector);
    if (selector === '[data-erp="gen"]') return found.map((el, i) => i === 1
      ? { ...el, getAttribute: name => name === 'data-gen' ? '' : el.getAttribute(name) }
      : el);
    return found;
  };
  const result = extractPublicInput(doc);
  assert.equal(result.status, 'BLOCK');
  assert.ok(result.blockers.some(x => /selected leader ID is missing/.test(x)));
});

check('missing-queue-blocks', () => {
  const result = extractPublicInput(publicTemplate({ queue: false }));
  assert.equal(result.status, 'BLOCK');
  assert.ok(result.blockers.some(x => /no visible city recruitment queue entries/.test(x)));
});

check('host-console-snippet-is-self-contained', () => {
  const snippet = browserSnippet();
  assert.doesNotMatch(snippet, /window\.__|localStorage|sessionStorage/);
  assert.doesNotThrow(() => new Function('document', `return ${snippet};`));
});

process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_PASS_WITH_REQUIRED_PUBLIC_QUEUE_BLOCK', chromeOpened: false, privateGlobalsRead: false }, null, 2) + '\n');
