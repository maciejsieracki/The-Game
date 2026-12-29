'use strict';

// Source-shaped public DOM defense. Inputs 7660/7680 are loaded read-only and hash-pinned.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-05';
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
const PUBLIC_CITY_TAB_BUTTON = '.civ-cs-tab[role="tab"][data-tab="miasto"]';
function clickVisibleCityTab(page, expectedCity) {
  const panel = readCityPanel(page, expectedCity);
  readUniqueVisible(panel, PUBLIC_CITY_TAB_BUTTON);
  const buttons = panel.querySelectorAll(PUBLIC_CITY_TAB_BUTTON);
  if (buttons.length !== 1) throw new Error(`BLOCK: public Miasto tab button matched ${buttons.length}; expected exactly one`);
  const button = buttons[0];
  if (button.hasAttribute('disabled')) throw new Error('BLOCK: public Miasto tab button is disabled');
  button.click();
  return panel;
}
function readSnapshotAfterTabClick(page, expectedCity) {
  clickVisibleCityTab(page, expectedCity);
  return readPublicSnapshot(page, expectedCity);
}
function validateFromPublicReads(beforePage, acceptedPage, readbackPage, expected) {
  return validateTransaction({ ...expected,
    before: readSnapshotAfterTabClick(beforePage, expected.expectedCity),
    afterAccept: readSnapshotAfterTabClick(acceptedPage, expected.expectedCity),
    afterReadback: readSnapshotAfterTabClick(readbackPage, expected.expectedCity),
  });
}
async function hostVisibleText(locator, field) {
  const count = await locator.count();
  if (count !== 1) throw new Error(`BLOCK: public ${field} locator matched ${count}; expected exactly one`);
  if (!(await locator.isVisible())) throw new Error(`BLOCK: public ${field} locator is hidden`);
  const visual = await locator.evaluate(inspectPublicVisibility, false);
  if (!visual.ok) throw new Error(`BLOCK: public ${field} is not visually exposed (${visual.reason})`);
  const text = (await locator.innerText()).trim();
  if (!text) throw new Error(`BLOCK: public ${field} locator has empty text`);
  return text;
}
async function findHostCityPanel(page, expectedCity) {
  const panels = page.locator(CITY_SELECTOR);
  const candidates = [];
  for (let i = 0, count = await panels.count(); i < count; i++) {
    const panel = panels.nth(i);
    if (!(await panel.isVisible())) continue;
    const name = await hostVisibleText(panel.locator(SOURCE_SELECTORS.cityNameWithinPanel), 'city name');
    if (name === expectedCity) candidates.push(panel);
  }
  if (candidates.length !== 1) throw new Error(`BLOCK: expected exactly one visible host city panel named ${JSON.stringify(expectedCity)}; matched ${candidates.length}`);
  return candidates[0];
}
async function openHostCityTab(page, expectedCity) {
  const panel = await findHostCityPanel(page, expectedCity);
  const button = panel.locator(PUBLIC_CITY_TAB_BUTTON);
  const label = await hostVisibleText(button, 'Miasto tab button');
  if (label !== 'Miasto') throw new Error(`BLOCK: unexpected visible city tab label ${JSON.stringify(label)}`);
  if (await button.isDisabled()) throw new Error('BLOCK: public Miasto tab button is disabled');
  let clicked = false;
  if (await button.getAttribute('aria-selected') !== 'true') {
    const targetState = await button.evaluate(inspectPublicVisibility, true);
    if (!targetState.ok) throw new Error(`BLOCK: public Miasto button cannot be safely clicked (${targetState.reason})`);
    await button.click(); // ordinary Playwright action; no force and no visibility mutation
    clicked = true;
  }
  const owner = panel.locator(OWNER_SELECTOR);
  if (await owner.count() !== 1) throw new Error(`BLOCK: owner badge after public tab click matched ${await owner.count()}; expected exactly one`);
  await owner.waitFor({ state: 'visible', timeout: 5000 });
  const ownerState = await owner.evaluate(inspectPublicVisibility, false);
  if (!ownerState.ok) throw new Error(`BLOCK: owner badge remains visually hidden after public Miasto tab click (${ownerState.reason})`);
  return { panel, clicked };
}
async function readHostPublicSnapshot(page, expectedCity) {
  const { panel, clicked } = await openHostCityTab(page, expectedCity);
  const cityName = await hostVisibleText(panel.locator(SOURCE_SELECTORS.cityNameWithinPanel), 'city name after tab click');
  const ownerBadge = await hostVisibleText(panel.locator(OWNER_SELECTOR), 'owner badge after tab click');
  const owner = ownerBadge.replace(/^Właściciel:\s*/i, '').trim();
  if (!owner) throw new Error('BLOCK: public owner label is empty');
  const balanceLocator = page.locator(BALANCE_SELECTOR);
  const visibleBalance = await hostVisibleText(balanceLocator, 'treasury value');
  const details = await balanceLocator.evaluate(element => {
    const chip = element.closest('.civ-hud-chip[data-act="skarbiec"]');
    return chip ? { aria: chip.getAttribute('aria-label') || '', title: chip.getAttribute('title') || '' } : { aria: '', title: '' };
  });
  const balance = /Dokładnie:/i.test(details.aria) ? details.aria : (/Dokładnie:/i.test(details.title) ? details.title : visibleBalance);
  return { cityName, ownerTexts: [owner], balance, tabAction: { publicControl: PUBLIC_CITY_TAB_BUTTON, clicked } };
}
async function validateHostPublicSnapshots(pageBefore, pageAccepted, pageReadback, expected) {
  return validateTransaction({ ...expected,
    before: await readHostPublicSnapshot(pageBefore, expected.expectedCity),
    afterAccept: await readHostPublicSnapshot(pageAccepted, expected.expectedCity),
    afterReadback: await readHostPublicSnapshot(pageReadback, expected.expectedCity),
  });
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'attach-existing-host-chrome-public-dom-only', status: 'BLOCK',
    startedUtc: new Date().toISOString(), productStateChanged: false, browserLaunched: false,
    sourceBuildRelation: 'UNKNOWN', productSession: 'UNKNOWN', productTurn: 'UNKNOWN', publicSnapshot: null, reason: null };
  let browser;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required');
    const endpoint = process.env.C22_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: C22_CDP_ENDPOINT must identify an already-running approved host Chrome');
    const expectedCity = process.env.C22_EXPECTED_CITY_NAME;
    if (!expectedCity) throw new Error('BLOCK: C22_EXPECTED_CITY_NAME is required to select the city by its visible title');
    report.inputs = verifyInputs();
    const hostPackage = path.resolve(ROOT, 'G30-host-pw1561', 'node_modules', 'playwright-core');
    const manifestPath = path.join(hostPackage, 'package.json');
    const manifestBytes = fs.statSync(manifestPath).size;
    const manifestHash = sha256File(manifestPath);
    if (manifestBytes !== 1454 || manifestHash !== '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27') {
      throw new Error('BLOCK: host Playwright package pin mismatch');
    }
    const pw = require(hostPackage);
    if (require(manifestPath).version !== '1.56.1') throw new Error('BLOCK: host Playwright version is not 1.56.1');
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const page = browser.contexts().flatMap(context => context.pages()).find(item => /^http:\/\/(127\.0\.0\.1|localhost):/.test(item.url()));
    if (!page) throw new Error('BLOCK: no loopback game page in existing host Chrome');
    const snapshot = await readHostPublicSnapshot(page, expectedCity);
    report.publicSnapshot = { cityName: snapshot.cityName, ownerText: snapshot.ownerTexts[0],
      balancePublicText: snapshot.balance, tabAction: snapshot.tabAction };
    report.status = 'PUBLIC_DOM_OBSERVED';
    report.reason = 'One public Miasto-tab path and visible city/owner/treasury read completed. This is not acceptance, settlement, or game qualification.';
  } catch (error) { report.reason = String(error && error.message || error); }
  finally {
    // Close only this Playwright client transport. Do not send Browser.close to the existing host.
    if (browser && browser._connection && typeof browser._connection.close === 'function') browser._connection.close();
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.status === 'PUBLIC_DOM_OBSERVED' ? 0 : 2;
}
function inspectPublicVisibility(target, requireHitTarget) {
  if (!target || !target.ownerDocument) return { ok: false, reason: 'element-without-document' };
  const view = target.ownerDocument.defaultView;
  for (let node = target; node && node.nodeType === 1; node = node.parentElement) {
    if (node.getAttribute('aria-hidden') === 'true') return { ok: false, reason: 'aria-hidden-ancestor' };
    const style = view.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return { ok: false, reason: 'css-hidden-ancestor' };
    if (Number(style.opacity) === 0) return { ok: false, reason: 'zero-opacity-element-or-ancestor' };
  }
  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { ok: false, reason: 'empty-layout-box' };
  if (requireHitTarget) {
    const hit = target.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    if (!hit || (hit !== target && !target.contains(hit))) return { ok: false, reason: 'interaction-point-occluded' };
  }
  return { ok: true, reason: 'visible' };
}

// Tiny structural DOM model for source-derived markup. querySelectorAll parses the supported
// CSS subset and walks parent/child nodes; it never maps selector strings directly to values.
class Element {
  constructor(tag, attrs = {}, text = '') { this.tag = tag.toLowerCase(); this.nodeType = 1; this.attrs = { ...attrs }; this.children = []; this.parentNode = null; this.ownText = text; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  removeAttribute(name) { delete this.attrs[name]; }
  click() { if (this.getClientRects().length && !this.hasAttribute('disabled') && typeof this.onClick === 'function') { this.clickCount = (this.clickCount || 0) + 1; this.onClick(); } }
  get parentElement() { return this.parentNode instanceof Element ? this.parentNode : null; }
  get ownerDocument() { let n = this; while (n.parentNode) n = n.parentNode; return n instanceof Document ? n : null; }
  contains(other) { return this === other || descendants(this).some(child => child === other); }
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
  getBoundingClientRect() { return { left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 }; }
  querySelectorAll(selector) { return descendants(this).filter(node => matchesSelector(node, selector)); }
  closest(selector) { let n = this; while (n instanceof Element) { if (matchesSelector(n, selector)) return n; n = n.parentNode; } return null; }
}
class Document {
  constructor() { this.children = []; this.parentNode = null; this.nodeType = 9; this.defaultView = { getComputedStyle: node => {
    const raw = node.getAttribute('style') || '';
    const read = (name, fallback) => raw.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i'))?.[1].trim() || fallback;
    return { display: read('display', 'block'), visibility: read('visibility', 'visible'), opacity: read('opacity', '1') };
  } }; this.hitTarget = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  querySelectorAll(selector) { return this.children.flatMap(child => [child, ...descendants(child)]).filter(node => matchesSelector(node, selector)); }
  elementFromPoint() { return this.hitTarget; }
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
function createCityPanel(doc, { name = 'Test City', owner = 'Gracz', balance = '100', exact = '', hideCityButton = false,
  zeroOpacityButton = false, zeroOpacityDrawer = false, ariaHiddenDrawer = false, occludeCityButton = false,
  duplicateCityButton = false, hideOwnerBadge = false, zeroOpacityOwner = false, ariaHiddenCityTab = false,
  omitOwner = false, duplicateOwner = false, hiddenPanel = false } = {}) {
  const hud = doc.appendChild(el('div', { class: 'civ-hud' }));
  const chip = hud.appendChild(el('span', { class: 'civ-hud-chip civ-hud-chip-click', 'data-act': 'skarbiec', 'aria-label': exact }));
  chip.appendChild(el('span', { class: 'civ-hud-chip-val' }, balance));
  const drawer = doc.appendChild(el('div', { class: 'civ-cs-drawer', role: 'dialog', 'aria-label': 'Panel miasta',
    ...(hiddenPanel ? { hidden: '' } : {}), ...(zeroOpacityDrawer ? { style: 'opacity:0' } : {}), ...(ariaHiddenDrawer ? { 'aria-hidden': 'true' } : {}) }));
  const header = drawer.appendChild(el('div', { id: 'hdr' }));
  header.appendChild(el('span', { id: 'cname' }, name));
  header.appendChild(el('div', { class: 'mbadge' })).appendChild(el('b', {}, '3'));
  const tablist = drawer.appendChild(el('div', { class: 'civ-cs-tabs', role: 'tablist' }));
  const tabLabels = { plony: 'Plony', produkcja: 'Produkcja', miasto: 'Miasto', okolica: 'Okolica' };
  const tabIds = ['plony', 'produkcja', 'miasto', 'okolica'];
  const tabButtons = [];
  for (const id of tabIds) {
    const attrs = { class: `civ-cs-tab${id === 'plony' ? ' on' : ''}`, 'data-tab': id, role: 'tab', 'aria-selected': String(id === 'plony') };
    if (id === 'miasto' && hideCityButton) attrs.hidden = '';
    if (id === 'miasto' && zeroOpacityButton) attrs.style = 'opacity:0';
    const button = tablist.appendChild(el('button', attrs));
    button.appendChild(el('span', { class: 'civ-cs-tab-inner' })).appendChild(el('span', { class: 'civ-cs-tab-lbl' }, tabLabels[id]));
    tabButtons.push(button);
  }
  if (duplicateCityButton) {
    const duplicate = tablist.appendChild(el('button', { class: 'civ-cs-tab', 'data-tab': 'miasto', role: 'tab', 'aria-selected': 'false' }));
    duplicate.appendChild(el('span', { class: 'civ-cs-tab-lbl' }, 'Miasto'));
    tabButtons.push(duplicate);
  }
  const scroll = drawer.appendChild(el('div', { class: 'civ-cs-drawer-scroll' }));
  const panels = new Map();
  for (const id of tabIds) {
    const panel = scroll.appendChild(el('div', { class: 'civ-cs-tab-panel', 'data-tab': id, role: 'tabpanel', ...(id !== 'plony' ? { hidden: '' } : {}) }));
    panels.set(id, panel);
  }
  const productionTab = panels.get('produkcja');
  productionTab.appendChild(el('div', { class: 'mbadge' }, 'Kolejka produkcji'));
  const cityTab = panels.get('miasto');
  if (ariaHiddenCityTab) cityTab.setAttribute('aria-hidden', 'true');
  cityTab.appendChild(el('div', { class: 'panel', id: 'cs-spoleczenstwo' }));
  if (!omitOwner) {
    const ownerBadge = cityTab.appendChild(el('div', { class: 'mbadge muted', style: `align-self:flex-start;${zeroOpacityOwner ? 'opacity:0' : ''}`, ...(hideOwnerBadge ? { hidden: '' } : {}) }, 'Właściciel: '));
    ownerBadge.appendChild(el('b', { class: 'gold' }, owner));
    if (duplicateOwner) {
      const secondBadge = cityTab.appendChild(el('div', { class: 'mbadge muted', style: 'align-self:flex-start;' }, 'Właściciel: '));
      secondBadge.appendChild(el('b', { class: 'gold' }, owner));
    }
  }
  // Mirror the production click path: button handler selects data-tab and rerenders visibility.
  for (const button of tabButtons) button.onClick = () => {
    const tab = button.getAttribute('data-tab');
    const active = tabButtons.find(item => item.getAttribute('aria-selected') === 'true')?.getAttribute('data-tab');
    if (!tab || tab === active) return;
    for (const item of tabButtons) {
      const selected = item.getAttribute('data-tab') === tab;
      item.setAttribute('aria-selected', String(selected));
      item.setAttribute('class', `civ-cs-tab${selected ? ' on' : ''}`);
    }
    for (const [id, panel] of panels) {
      if (id === tab) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
    }
  };
  doc.hitTarget = tabButtons.find(button => button.getAttribute('data-tab') === 'miasto') || null;
  if (occludeCityButton) {
    const overlay = doc.appendChild(el('div', { class: 'test-overlay', style: 'position:fixed;inset:0;z-index:9999;' }, 'overlay'));
    doc.hitTarget = overlay;
  }
  return drawer;
}
function createPage(options = {}) { const doc = new Document(); createCityPanel(doc, options); return doc; }
class DomLocator {
  constructor(nodes) { this.nodes = nodes; }
  locator(selector) { return new DomLocator(this.nodes.flatMap(node => node.querySelectorAll(selector))); }
  async count() { return this.nodes.length; }
  nth(index) { return new DomLocator(this.nodes[index] ? [this.nodes[index]] : []); }
  async isVisible() { return this.nodes.length === 1 && this.nodes[0].getClientRects().length > 0; }
  async innerText() { return this.nodes.length === 1 ? this.nodes[0].innerText : ''; }
  async getAttribute(name) { return this.nodes.length === 1 ? this.nodes[0].getAttribute(name) : null; }
  async isDisabled() { return this.nodes.length !== 1 || this.nodes[0].hasAttribute('disabled'); }
  async click() { if (!(await this.isVisible()) || this.nodes[0].hasAttribute('disabled')) throw new Error('BLOCK: synthetic host locator click unavailable'); this.nodes[0].click(); }
  async evaluate(callback, arg) { if (this.nodes.length !== 1) throw new Error('BLOCK: synthetic host evaluate requires one element'); return callback(this.nodes[0], arg); }
  async waitFor(options = {}) { if (options.state === 'visible' && !(await this.isVisible())) throw new Error('BLOCK: synthetic locator did not become visible'); }
}
class DomPage {
  constructor(document) { this.document = document; }
  locator(selector) { return new DomLocator(this.document.querySelectorAll(selector)); }
}
function mustBlock(fn, regex, label) { let message = ''; try { fn(); } catch (error) { message = String(error.message || error); } assert.match(message, regex, `${label}: ${message || 'unexpected PASS'}`); return message; }
function mustBlockAsync(fn, regex, label) { return fn().then(() => { throw new Error(`${label}: unexpected PASS`); }, error => { const message = String(error.message || error); assert.match(message, regex, `${label}: ${message}`); return message; }); }
async function selfTest() {
  const pins = verifyInputs();
  assert.equal(config.publicSelectors.cityPanel, '#cs-miasto');
  const oldSelectorCount = createPage().querySelectorAll(config.publicSelectors.cityPanel).length;
  assert.equal(oldSelectorCount, 0, 'old config root is absent from the source-shaped tree');
  const before = createPage({ name: 'Test City', owner: 'AI', balance: '1k', exact: 'Skarbiec: Dokładnie: 1 000' });
  const accepted = createPage({ name: 'Test City', owner: 'Gracz', balance: '980' });
  const readback = createPage({ name: 'Test City', owner: 'Gracz', balance: '980' });
  const expected = { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 };
  const valid = validateFromPublicReads(before, accepted, readback, expected);
  assert.equal(valid.result, 'PASS');
  assert.equal(valid.balanceBefore, 1000, 'exact compact amount comes from public enclosing-chip aria-label');
  assert.equal(valid.observedBalanceDelta, -20);

  const hostBeforeDoc = createPage({ owner: 'AI', balance: '1k', exact: 'Skarbiec: Dokładnie: 1 000' });
  const hostAcceptedDoc = createPage({ owner: 'Gracz', balance: '980' });
  const hostReadbackDoc = createPage({ owner: 'Gracz', balance: '980' });
  const hostValid = await validateHostPublicSnapshots(new DomPage(hostBeforeDoc), new DomPage(hostAcceptedDoc), new DomPage(hostReadbackDoc), expected);
  assert.equal(hostValid.result, 'PASS');
  assert.equal(hostBeforeDoc.querySelectorAll(PUBLIC_CITY_TAB_BUTTON)[0].clickCount, 1, 'host adapter clicks the visible public tab once before each read');

  const defaultHiddenOwner = mustBlock(() => readPublicSnapshot(createPage(), 'Test City'),
    /not connected and visibly rendered/, 'owner hidden before UI action');
  const openedPage = createPage({ owner: 'Gracz' });
  const opened = readSnapshotAfterTabClick(openedPage, 'Test City');
  assert.equal(opened.ownerTexts[0], 'Gracz');
  assert.equal(openedPage.querySelectorAll(PUBLIC_CITY_TAB_BUTTON)[0].getAttribute('aria-selected'), 'true');
  const hiddenButton = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ hideCityButton: true })), 'Test City'),
    /public Miasto tab button locator is hidden/, 'hidden city button');
  const zeroOpacityButton = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ zeroOpacityButton: true })), 'Test City'),
    /zero-opacity-element-or-ancestor/, 'zero-opacity city button');
  const zeroOpacityAncestor = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ zeroOpacityDrawer: true })), 'Test City'),
    /zero-opacity-element-or-ancestor/, 'zero-opacity city dialog ancestor');
  const ariaHiddenAncestor = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ ariaHiddenDrawer: true })), 'Test City'),
    /aria-hidden-ancestor/, 'aria-hidden city dialog ancestor');
  const occludedButton = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ occludeCityButton: true })), 'Test City'),
    /interaction-point-occluded/, 'occluded city button point');
  const ambiguousButton = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ duplicateCityButton: true })), 'Test City'),
    /public Miasto tab button locator matched 2/, 'ambiguous city button');

  const foreignCity = mustBlock(() => readPublicSnapshot(createPage({ name: 'Other City' }), 'Test City'),
    /expected exactly one visible city panel.*matched 0/, 'foreign city');
  const hiddenOwner = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ hideOwnerBadge: true })), 'Test City'),
    /did not become visible/, 'hidden owner');
  const zeroOpacityOwner = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ zeroOpacityOwner: true })), 'Test City'),
    /zero-opacity-element-or-ancestor/, 'zero-opacity owner badge');
  const ariaHiddenOwnerAncestor = await mustBlockAsync(() => readHostPublicSnapshot(new DomPage(createPage({ ariaHiddenCityTab: true })), 'Test City'),
    /aria-hidden-ancestor/, 'aria-hidden owner ancestor');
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
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'PUBLIC_CLICK_TO_HOST_ADAPTER_SELF_TEST_PASS', productRuntime: 'NOT_RUN',
    sourceHead: '0168941e3d084207402bd8fc4c21457764b3f703', oldRootMatches: oldSelectorCount,
    correctedSelectors: { cityPanel: CITY_SELECTOR, cityName: SOURCE_SELECTORS.cityNameWithinPanel, owner: OWNER_SELECTOR, balance: BALANCE_SELECTOR },
    valid, hostAdapter: hostValid, tabAction: { publicControl: PUBLIC_CITY_TAB_BUTTON, defaultOwnerHidden: defaultHiddenOwner, clickThenRead: 'PASS' },
    negatives: { hiddenButton, zeroOpacityButton, zeroOpacityAncestor, ariaHiddenAncestor, occludedButton, ambiguousButton,
      foreignCity, hiddenOwner, zeroOpacityOwner, ariaHiddenOwnerAncestor, wrongOwner, missingOwner, missingCity, hiddenCity,
      ambiguousOwner, duplicateCity: duplicateCityMessage }, pins }, null, 2) + '\n');
}
module.exports = { readHostPublicSnapshot, validateHostPublicSnapshots, readPublicSnapshot, validateFromPublicReads };
if (process.argv.includes('--self-test')) selfTest().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
else if (process.argv.includes('--host-run')) hostRun();
else if (require.main === module) { process.stderr.write('Usage: node probe.cjs --self-test\n'); process.exitCode = 2; }
