'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'selectors.json'), 'utf8'));
const expectedBuild = {
  id: 'cfbe-task14-6d5853d1',
  files: [
    ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
    ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
    ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
    ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
  ],
};

function readUniqueVisible(page, selector) {
  const elements = page.querySelectorAll(selector);
  if (!elements || elements.length !== 1) throw new Error(`BLOCK: selector matched ${elements ? elements.length : 0}; expected exactly one`);
  const element = elements[0];
  if (!element || !element.isConnected || element.getClientRects().length === 0) {
    throw new Error('BLOCK: selector target is not connected and visibly rendered');
  }
  const text = String(element.innerText || element.textContent || '').trim();
  if (!text) throw new Error('BLOCK: visible selector target has empty text');
  return text;
}

function element(text, visible = true) {
  return { isConnected: true, getClientRects: () => visible ? [{ width: 10, height: 10 }] : [], innerText: text, textContent: text };
}
function pageFor(selector, elements) {
  return { querySelectorAll: requested => requested === selector ? elements : [] };
}
function mustBlock(fn, message) {
  assert.throws(fn, error => error instanceof Error && error.message.startsWith('BLOCK:'), message);
}

assert.equal(config.taskKey, 'C22/MIG15/TASK02/G30/OP/PUBLIC-SELECTOR-CONFIG/01');
assert.equal(config.build.id, expectedBuild.id);
assert.deepEqual(config.build.files.map(f => [f.name, f.bytes, f.sha256]), expectedBuild.files);
assert.deepEqual(config.publicSelectors, {
  balance: '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val',
  cityPanel: '#cs-miasto',
  cityNameWithinPanel: '#cname',
  ownerBadgeWithinPanel: '.mbadge',
  ownerBadge: '#cs-miasto .mbadge',
});

for (const key of ['balance', 'ownerBadge']) {
  const selector = config.publicSelectors[key];
  assert.equal(readUniqueVisible(pageFor(selector, [element(key === 'balance' ? '1 234 zł' : 'Ateny · Grecy')]), selector).length > 0, true,
    `${key}: one connected visible target is accepted`);
  mustBlock(() => readUniqueVisible(pageFor(selector, [element('first'), element('duplicate')]), selector),
    `${key}: duplicate targets are refused`);
  mustBlock(() => readUniqueVisible(pageFor(selector, [element('hidden', false)]), selector),
    `${key}: invisible target is refused`);
  mustBlock(() => readUniqueVisible(pageFor(selector, []), selector),
    `${key}: missing target is refused`);
}

process.stdout.write('PASS: pinned selector config; balance/owner uniqueness and visible-text acceptance; duplicate, missing, and invisible refusal. Synthetic DOM only.\n');
