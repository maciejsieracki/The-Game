'use strict';

// Source-shaped public DOM defense. Inputs 7660/7680 are loaded read-only and hash-pinned.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-03';
const ROOT = path.resolve(__dirname, '..');
const CONFIG_DIR = path.join(ROOT, 'G30-TASK02-OP-SELECTOR-CONFIG');
const VALIDATOR_DIR = path.join(ROOT, 'G30-TASK02-OP-PROBE-DEFENSE-01');
const CONFIG_PATH = path.join(CONFIG_DIR, 'selectors.json');
const CONFIG_TEST_PATH = path.join(CONFIG_DIR, 'selector-config.test.cjs');
const VALIDATOR_PATH = path.join(VALIDATOR_DIR, 'probe.cjs');
const CITY_SOURCE = path.resolve(ROOT, '..', 'The-Game', 'gra', 'src', 'ui', 'cityPanel.ts');
const HUD_SOURCE = path.resolve(ROOT, '..', 'The-Game', 'gra', 'src', 'ui', 'hud.ts');
const CHIP_SOURCE = path.resolve(ROOT, '..', 'The-Game', 'gra', 'src', 'ui', 'hudChip6c.ts');
const BUILD_INDEX = path.resolve(ROOT, 'host-task14-cfbe3ae0-02', 'index.html');
const INPUT_PINS = [
  { path: CONFIG_PATH, bytes: 1340, sha256: '6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432' },
  { path: CONFIG_TEST_PATH, bytes: 3110, sha256: '6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c' },
  { path: VALIDATOR_PATH, bytes: 6317, sha256: '665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0' },
  { path: CITY_SOURCE, bytes: 649023, sha256: '1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f' },
  { path: HUD_SOURCE, bytes: 120452, sha256: 'd541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77' },
  { path: CHIP_SOURCE, bytes: 6177, sha256: '696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd' },
  { path: BUILD_INDEX, bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
];
const SOURCE_SELECTORS = Object.freeze({
  cityPanel: '.civ-cs-drawer[role="dialog"][aria-label="Panel miasta"]',
  cityNameWithinPanel: '#cname',
  ownerWithinPanel: '.civ-cs-tab-panel[data-tab="miasto"] .mbadge:has(> b.gold)',
});
function sha256File(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyInputs() {
  return INPUT_PINS.map(pin => {
    if (!fs.existsSync(pin.path)) throw new Error(`BLOCK: missing pinned input ${path.basename(pin.path)}`);
    const bytes = fs.statSync(pin.path).size;
    const sha256 = sha256File(pin.path);
    if (bytes !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: input pin mismatch for ${path.basename(pin.path)}`);
    return { file: path.relative(ROOT, pin.path).replace(/\\/g, '/'), bytes, sha256 };
  });
}
function loadFunctions(file, names, dirname) {
  const source = fs.readFileSync(file, 'utf8') + `\nmodule.exports = { ${names.join(', ')} };\n`;
  const isolatedProcess = { argv: ['node', path.basename(file), '--library-only'], exitCode: undefined,
    stdout: { write() {} }, stderr: { write() {} } };
  const isolatedModule = { exports: {} };
  vm.runInNewContext(source, { require, process: isolatedProcess, module: isolatedModule, __dirname: dirname, console },
    { filename: file, timeout: 5000 });
  return isolatedModule.exports;
}
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const { readUniqueVisible } = loadFunctions(CONFIG_TEST_PATH, ['readUniqueVisible'], CONFIG_DIR);
const { validateTransaction } = loadFunctions(VALIDATOR_PATH, ['validateTransaction'], VALIDATOR_DIR);

// The 7660 balance selector remains valid. City selectors are replaced in this copy because
// source 6d5853d1 renders a dialog, not #cs-miasto. Selector matching below operates on a tree.
const BALANCE_SELECTOR = config.publicSelectors.balance;
const CITY_SELECTOR = SOURCE_SELECTORS.cityPanel;
const OWNER_SELECTOR = SOURCE_SELECTORS.ownerWithinPanel;
function publicBalanceText(page, visibleValue) {
  const valueElement = page.querySelectorAll(BALANCE_SELECTOR)[0];
  const chip = valueElement && valueElement.closest('.civ-hud-chip[data-act="skarbiec"]');
  const aria = chip && chip.getAttribute('aria-label') || '';
  const title = chip && chip.getAttribute('title') || '';
  return /Dokładnie:/i.test(aria) ? aria : (/Dokładnie:/i.test(title) ? title : visibleValue);
}
function readCityPanel(page, expectedCity) {
  const panels = page.querySelectorAll(CITY_SELECTOR).filter(panel => panel.isConnected && panel.getClientRects().length > 0);
  const candidates = [];
  for (const panel of panels) {
    const name = readUniqueVisible(panel, SOURCE_SELECTORS.cityNameWithinPanel);
    if (name === expectedCity) candidates.push(panel);
  }
  if (candidates.length !== 1) throw new Error(`BLOCK: expected exactly one visible city panel named ${JSON.stringify(expectedCity)}; matched ${candidates.length}`);
  return candidates[0];
}
function readPublicSnapshot(page, expectedCity) {
  const panel = readCityPanel(page, expectedCity);
  const cityName = readUniqueVisible(panel, SOURCE_SELECTORS.cityNameWithinPanel);
  const ownerBadge = readUniqueVisible(panel, OWNER_SELECTOR);
  const owner = ownerBadge.replace(/^Właściciel:\s*/i, '').trim();
  if (!owner) throw new Error('BLOCK: public owner label is empty');
  const visibleBalance = readUniqueVisible(page, BALANCE_SELECTOR);
  const balance = publicBalanceText(page, visibleBalance);
  return { cityName, ownerTexts: [owner], balance };
}
function validateFromPublicReads(beforePage, acceptedPage, readbackPage, expected) {
  return validateTransaction({ ...expected,
    before: readPublicSnapshot(beforePage, expected.expectedCity),
    afterAccept: readPublicSnapshot(acceptedPage, expected.expectedCity),
    afterReadback: readPublicSnapshot(readbackPage, expected.expectedCity),
  });
}

// Tiny structural DOM model for source-derived markup. querySelectorAll parses the supported
// CSS subset and walks parent/child nodes; it never maps selector strings directly to values.
class Element {
  constructor(tag, attrs = {}, text = '') { this.tag = tag.toLowerCase(); this.attrs = { ...attrs }; this.children = []; this.parentNode = null; this.ownText = text; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n instanceof Document; }
  get textContent() { return this.ownText + this.children.map(child => child.textContent).join(''); }
  get innerText() { return this.textContent; }
  getAttribute(name) { return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null; }
  hasAttribute(name) { return Object.hasOwn(this.attrs, name); }
  getClientRects() {
    let n = this;
    while (n instanceof Element) {
      if (n.hasAttribute('hidden') || /(?:^|;)\s*display\s*:\s*none(?:;|$)/i.test(n.getAttribute('style') || '')) return [];
      n = n.parentNode;
    }
    return this.isConnected ? [{ width: 10, height: 10 }] : [];
  }
  querySelectorAll(selector) { return descendants(this).filter(node => matchesSelector(node, selector)); }
  closest(selector) { let n = this; while (n instanceof Element) { if (matchesSelector(n, selector)) return n; n = n.parentNode; } return null; }
}
class Document {
  constructor() { this.children = []; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  querySelectorAll(selector) { return this.children.flatMap(child => [child, ...descendants(child)]).filter(node => matchesSelector(node, selector)); }
}
function descendants(element) { return element.children.flatMap(child => [child, ...descendants(child)]); }
function splitSelector(selector) {
  const parts = []; let part = ''; let bracket = 0; let paren = 0; let quote = '';
  for (const ch of selector.trim()) {
    if (quote) { part += ch; if (ch === quote) quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; part += ch; continue; }
    if (ch === '[') bracket++; else if (ch === ']') bracket--;
    else if (ch === '(') paren++; else if (ch === ')') paren--;
    if (/\s/.test(ch) && bracket === 0 && paren === 0) { if (part) parts.push(part), part = ''; }
    else part += ch;
  }
  if (part) parts.push(part);
  return parts;
}
function matchesCompound(node, compound) {
  const has = compound.match(/:has\(\s*>\s*([^)]*)\)/);
  let base = has ? compound.replace(has[0], '') : compound;
  const tag = base.match(/^[a-zA-Z][\w-]*/)?.[0];
  if (tag && node.tag !== tag.toLowerCase()) return false;
  const id = base.match(/#([\w-]+)/)?.[1];
  if (id && node.getAttribute('id') !== id) return false;
  for (const match of base.matchAll(/\.([\w-]+)/g)) if (!(node.getAttribute('class') || '').split(/\s+/).includes(match[1])) return false;
  for (const match of base.matchAll(/\[([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\]/g)) {
    const got = node.getAttribute(match[1]);
    if (got === null) return false;
    const expected = match[2] ?? match[3] ?? match[4]?.trim();
    if (expected !== undefined && got !== expected) return false;
  }
  if (has) {
    const childSelector = has[1].trim();
    if (!node.children.some(child => matchesCompound(child, childSelector))) return false;
  }
  return true;
}
function matchesSelector(node, selector) {
  const chain = splitSelector(selector);
  if (!chain.length || !matchesCompound(node, chain.at(-1))) return false;
  let ancestor = node.parentNode;
  for (let i = chain.length - 2; i >= 0; i--) {
    while (ancestor instanceof Element && !matchesCompound(ancestor, chain[i])) ancestor = ancestor.parentNode;
    if (!(ancestor instanceof Element)) return false;
    ancestor = ancestor.parentNode;
  }
  return true;
}
function el(tag, attrs = {}, text = '') { return new Element(tag, attrs, text); }
function createCityPanel(doc, { name = 'Test City', owner = 'Gracz', balance = '100', exact = '', hideOwnerTab = false,
  omitOwner = false, duplicateOwner = false, hiddenPanel = false } = {}) {
  const hud = doc.appendChild(el('div', { class: 'civ-hud' }));
  const chip = hud.appendChild(el('span', { class: 'civ-hud-chip civ-hud-chip-click', 'data-act': 'skarbiec', 'aria-label': exact }));
  chip.appendChild(el('span', { class: 'civ-hud-chip-val' }, balance));
  const drawer = doc.appendChild(el('div', { class: 'civ-cs-drawer', role: 'dialog', 'aria-label': 'Panel miasta', ...(hiddenPanel ? { hidden: '' } : {}) }));
  const header = drawer.appendChild(el('div', { id: 'hdr' }));
  header.appendChild(el('span', { id: 'cname' }, name));
  header.appendChild(el('div', { class: 'mbadge' })).appendChild(el('b', {}, '3'));
  const scroll = drawer.appendChild(el('div', { class: 'civ-cs-drawer-scroll' }));
  const productionTab = scroll.appendChild(el('div', { class: 'civ-cs-tab-panel', 'data-tab': 'produkcja', role: 'tabpanel', hidden: '' }));
  productionTab.appendChild(el('div', { class: 'mbadge' }, 'Kolejka produkcji'));
  const cityTab = scroll.appendChild(el('div', { class: 'civ-cs-tab-panel', 'data-tab': 'miasto', role: 'tabpanel', ...(hideOwnerTab ? { hidden: '' } : {}) }));
  cityTab.appendChild(el('div', { class: 'panel', id: 'cs-spoleczenstwo' }));
  if (!omitOwner) {
    const ownerBadge = cityTab.appendChild(el('div', { class: 'mbadge muted', style: 'align-self:flex-start;' }, 'Właściciel: '));
    ownerBadge.appendChild(el('b', { class: 'gold' }, owner));
    if (duplicateOwner) {
      const secondBadge = cityTab.appendChild(el('div', { class: 'mbadge muted', style: 'align-self:flex-start;' }, 'Właściciel: '));
      secondBadge.appendChild(el('b', { class: 'gold' }, owner));
    }
  }
  return drawer;
}
function createPage(options = {}) { const doc = new Document(); createCityPanel(doc, options); return doc; }
function mustBlock(fn, regex, label) { let message = ''; try { fn(); } catch (error) { message = String(error.message || error); } assert.match(message, regex, `${label}: ${message || 'unexpected PASS'}`); return message; }
function selfTest() {
  const pins = verifyInputs();
  assert.equal(config.publicSelectors.cityPanel, '#cs-miasto');
  const oldSelectorCount = createPage().querySelectorAll(config.publicSelectors.cityPanel).length;
  assert.equal(oldSelectorCount, 0, 'old config root is absent from the source-shaped tree');
  const before = createPage({ name: 'Test City', owner: 'AI', balance: '1k', exact: 'Skarbiec: Dokładnie: 1 000' });
  const accepted = createPage({ name: 'Test City', owner: 'Gracz', balance: '980' });
  const readback = createPage({ name: 'Test City', owner: 'Gracz', balance: '980' });
  const valid = validateFromPublicReads(before, accepted, readback,
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 });
  assert.equal(valid.result, 'PASS');
  assert.equal(valid.balanceBefore, 1000, 'exact compact amount comes from public enclosing-chip aria-label');
  assert.equal(valid.observedBalanceDelta, -20);

  const foreignCity = mustBlock(() => readPublicSnapshot(createPage({ name: 'Other City' }), 'Test City'),
    /expected exactly one visible city panel.*matched 0/, 'foreign city');
  const hiddenOwner = mustBlock(() => readPublicSnapshot(createPage({ hideOwnerTab: true }), 'Test City'),
    /not connected and visibly rendered/, 'hidden owner');
  const wrongOwner = mustBlock(() => validateFromPublicReads(createPage({ owner: 'AI', balance: '100' }), createPage({ owner: 'AI', balance: '80' }), createPage({ owner: 'AI', balance: '80' }),
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 }), /owner after acceptance is/, 'wrong owner');
  const missingOwner = mustBlock(() => readPublicSnapshot(createPage({ omitOwner: true }), 'Test City'),
    /selector matched 0/, 'missing owner');
  const missingCityName = new Document();
  const missingNamePanel = createCityPanel(missingCityName);
  const nameNode = missingNamePanel.querySelectorAll('#cname')[0];
  nameNode.parentNode.children = nameNode.parentNode.children.filter(child => child !== nameNode);
  nameNode.parentNode = null;
  const missingCity = mustBlock(() => readPublicSnapshot(missingCityName, 'Test City'), /selector matched 0/, 'missing city name');
  const hiddenCity = mustBlock(() => readPublicSnapshot(createPage({ hiddenPanel: true }), 'Test City'), /matched 0/, 'hidden city panel');
  const ambiguousOwner = mustBlock(() => readPublicSnapshot(createPage({ duplicateOwner: true }), 'Test City'),
    /selector matched 2/, 'ambiguous owner');
  const duplicateCity = new Document();
  createCityPanel(duplicateCity, { name: 'Test City' }); createCityPanel(duplicateCity, { name: 'Test City' });
  const duplicateCityMessage = mustBlock(() => readPublicSnapshot(duplicateCity, 'Test City'),
    /expected exactly one visible city panel.*matched 2/, 'ambiguous city');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'SOURCE_SHAPED_DOM_SELF_TEST_PASS', productRuntime: 'NOT_RUN',
    sourceHead: '0168941e3d084207402bd8fc4c21457764b3f703', oldRootMatches: oldSelectorCount,
    correctedSelectors: { cityPanel: CITY_SELECTOR, cityName: SOURCE_SELECTORS.cityNameWithinPanel, owner: OWNER_SELECTOR, balance: BALANCE_SELECTOR },
    valid, negatives: { foreignCity, hiddenOwner, wrongOwner, missingOwner, missingCity, hiddenCity, ambiguousOwner, duplicateCity: duplicateCityMessage }, pins }, null, 2) + '\n');
}
if (process.argv.includes('--self-test')) selfTest();
else { process.stderr.write('Usage: node probe.cjs --self-test\n'); process.exitCode = 2; }
