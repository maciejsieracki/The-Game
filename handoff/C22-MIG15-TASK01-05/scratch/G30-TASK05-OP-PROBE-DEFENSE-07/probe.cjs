'use strict';

// Host-only probe. It reads rendered public DOM and uses ordinary city-list
// controls. It does not read app globals, test hooks, or hidden state.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const TASK_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-07';
const BUILD = path.resolve(process.env.CFBE_FROZEN_BUILD || path.join(__dirname, '..', 'host-task14-cfbe3ae0-02'));
const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
const PLAYWRIGHT_PINS = [
  { name: 'package.json', bytes: 1454, sha256: '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27' },
  { name: 'lib/client/Browser.js', bytes: 6105, sha256: '17be22b81b9aaed6dd9cb9d7d774007ef1d911db986ce9ee597677f5b3ce3d29' },
  { name: 'lib/client/connection.js', bytes: 12281, sha256: 'c3c11953b34ca18ef2d28515fab5d2806944474694d55805f73f8d2abafa94a2' },
  { name: 'lib/client/browserType.js', bytes: 8961, sha256: 'a5c3aa4c7580393175b900c6931ba1c7fc28d65757d46d9bf8b22080475961c2' },
  { name: 'lib/client/channelOwner.js', bytes: 7703, sha256: '7052cae26b3fc156572494b9cf8a6cdddc8d3845aea7dec9ef7642f44f866c7e' },
];

function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyBuild() {
  return PINS.map(pin => {
    const file = path.join(BUILD, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned build file ${pin.name}`);
    const actual = { name: pin.name, bytes: fs.statSync(file).size, sha256: digest(file) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) throw new Error(`BLOCK: build pin mismatch ${JSON.stringify(actual)}`);
    return actual;
  });
}
function outputDir() {
  const root = path.join(__dirname, 'runs');
  fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dir);
  return dir;
}
function clean(value) { return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''; }

// Exact callback passed to page.evaluate. Queue and general identities are
// taken from visible labels. Position and data-gen are retained as metadata,
// but cannot substitute for a missing or ambiguous visible label.
function readPublicCityPanel(expectedCity) {
  const intersects = (rect, clip, clipX, clipY) => {
    const clipped = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    if (clipX) { clipped.left = Math.max(clipped.left, clip.left); clipped.right = Math.min(clipped.right, clip.right); }
    if (clipY) { clipped.top = Math.max(clipped.top, clip.top); clipped.bottom = Math.min(clipped.bottom, clip.bottom); }
    return clipped.right > clipped.left && clipped.bottom > clipped.top ? clipped : null;
  };
  const visible = element => {
    if (!element || element.getClientRects().length === 0) return false;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const rect = element.getBoundingClientRect();
    let visibleRect = intersects(rect, { left: 0, top: 0, right: viewportWidth, bottom: viewportHeight }, true, true);
    if (!visibleRect) return false;
    let node = element;
    while (node) {
      if (node.getAttribute('aria-hidden') === 'true') return false;
      const style = getComputedStyle(node);
      const opacity = Number(style.opacity);
      if (style.visibility === 'hidden' || style.display === 'none' || !Number.isFinite(opacity) || opacity <= 0) return false;
      if (node !== element) {
        const overflowX = style.overflowX || style.overflow || 'visible';
        const overflowY = style.overflowY || style.overflow || 'visible';
        const clipsX = ['hidden', 'clip', 'scroll', 'auto'].includes(overflowX);
        const clipsY = ['hidden', 'clip', 'scroll', 'auto'].includes(overflowY);
        if (clipsX || clipsY) {
          const parentRect = node.getBoundingClientRect();
          const clipLeft = parentRect.left + node.clientLeft;
          const clipTop = parentRect.top + node.clientTop;
          const clipRect = { left: clipLeft, top: clipTop, right: clipLeft + node.clientWidth, bottom: clipTop + node.clientHeight };
          visibleRect = intersects(visibleRect, clipRect, clipsX, clipsY);
          if (!visibleRect) return false;
        }
      }
      node = node.parentElement;
    }
    return true;
  };
  const text = element => (element && (element.innerText || element.textContent) || '').replace(/\s+/g, ' ').trim();
  if (typeof expectedCity !== 'string' || !expectedCity.trim()) throw new Error('BLOCK: expected active-city label is empty');
  const cityTitleElements = Array.from(document.querySelectorAll('.civ-cs-drawer[role="dialog"] span#cname'));
  if (cityTitleElements.length !== 1) throw new Error(`BLOCK: public span#cname DOM identity is absent or ambiguous, including hidden duplicates; count=${cityTitleElements.length}`);
  if (!visible(cityTitleElements[0])) throw new Error('BLOCK: public span#cname is hidden or outside the viewport');
  const activeCityTitle = text(cityTitleElements[0]);
  if (!activeCityTitle) throw new Error('BLOCK: public span#cname has an empty visible label');
  if (activeCityTitle !== expectedCity.trim()) throw new Error(`BLOCK: active city mismatch before queue/leader measurement: expected=${JSON.stringify(expectedCity.trim())} actual=${JSON.stringify(activeCityTitle)}`);
  const queueRows = Array.from(document.querySelectorAll('.qitem[data-recruit-idx]'))
    .filter(visible)
    .map(element => {
      const labelElement = Array.from(element.children).find(child => child.tagName === 'SPAN' && !child.className);
      return {
        position: Number(element.getAttribute('data-recruit-idx')) + 1,
        visibleId: text(labelElement),
        ariaLabel: element.getAttribute('aria-label') || null,
      };
    });
  const generals = Array.from(document.querySelectorAll('[data-erp="gen"][aria-pressed]'))
    .filter(visible)
    .map(element => {
      const labelElement = Array.from(element.children).find(child => child.tagName === 'SPAN' && child.getAttribute('aria-hidden') !== 'true' && !(child.classList && child.classList.contains('erp-gen-badge')));
      return {
        visibleId: text(labelElement),
        selected: element.getAttribute('aria-pressed') === 'true',
        publicDomId: element.getAttribute('data-gen') || null,
      };
    });
  return { activeCityTitles: [activeCityTitle], queueRows, generals, activeCityVerifiedBeforeMeasurement: true };
}

function validateExpectedPanel(panel, expected) {
  if (!expected || typeof expected.city !== 'string' || !clean(expected.city)) throw new Error('BLOCK: expected active-city label is empty');
  if (typeof expected.leader !== 'string' || !clean(expected.leader)) throw new Error(`BLOCK: expected leader identity is empty for ${expected.city}`);
  if (!Array.isArray(expected.queue) || expected.queue.length === 0 || expected.queue.some(x => typeof x !== 'string' || !clean(x))) throw new Error(`BLOCK: expected queue identities are missing or empty for ${expected.city}`);
  if (new Set(expected.queue.map(clean)).size !== expected.queue.length) throw new Error(`BLOCK: expected queue identities are ambiguous for ${expected.city}`);
  if (!Array.isArray(panel.activeCityTitles) || panel.activeCityTitles.length !== 1) throw new Error(`BLOCK: public span#cname active-city identity is absent or ambiguous: ${JSON.stringify(panel.activeCityTitles)}`);
  if (clean(panel.activeCityTitles[0]) !== clean(expected.city)) throw new Error(`BLOCK: expected active city ${JSON.stringify(expected.city)} but public span#cname shows ${JSON.stringify(panel.activeCityTitles[0])}`);
  if (!Array.isArray(panel.queueRows) || panel.queueRows.length !== expected.queue.length || panel.queueRows.length === 0) throw new Error(`BLOCK: visible queue count for ${expected.city} does not match expected count`);
  const positions = panel.queueRows.map(row => row.position);
  if (positions.some((position, index) => position !== index + 1)) throw new Error(`BLOCK: queue positions are missing or non-contiguous for ${expected.city}: ${JSON.stringify(positions)}`);
  const actualQueue = panel.queueRows.map(row => clean(row.visibleId));
  if (actualQueue.some(label => !label)) throw new Error(`BLOCK: queue row has an empty visible identity for ${expected.city}`);
  if (new Set(actualQueue).size !== actualQueue.length) throw new Error(`BLOCK: visible queue identities are ambiguous for ${expected.city}: ${JSON.stringify(actualQueue)}`);
  if (JSON.stringify(actualQueue) !== JSON.stringify(expected.queue.map(clean))) throw new Error(`BLOCK: visible queue identity/order mismatch for ${expected.city}: expected=${JSON.stringify(expected.queue)} actual=${JSON.stringify(actualQueue)}`);
  if (!Array.isArray(panel.generals) || panel.generals.length === 0) throw new Error(`BLOCK: no public leader controls are visible for ${expected.city}`);
  const generalIds = panel.generals.map(general => clean(general.visibleId));
  if (generalIds.some(label => !label)) throw new Error(`BLOCK: a public leader control has an empty visible identity for ${expected.city}`);
  if (new Set(generalIds).size !== generalIds.length) throw new Error(`BLOCK: public leader identities are ambiguous for ${expected.city}: ${JSON.stringify(generalIds)}`);
  const selected = panel.generals.filter(general => general.selected);
  if (selected.length !== 1) throw new Error(`BLOCK: expected exactly one selected public leader for ${expected.city}, found ${selected.length}`);
  if (clean(selected[0].visibleId) !== clean(expected.leader)) throw new Error(`BLOCK: public selected leader mismatch for ${expected.city}: expected=${JSON.stringify(expected.leader)} actual=${JSON.stringify(selected[0].visibleId)}`);
  return { city: expected.city, queue: actualQueue, leader: clean(selected[0].visibleId), positions };
}
function expectBlock(fn, label) {
  let blocked = false;
  try { fn(); } catch (error) { blocked = String(error.message || error).startsWith('BLOCK:'); }
  if (!blocked) throw new Error(`FAIL: negative control was accepted: ${label}`);
  return { id: label, status: 'PASS_REJECTED' };
}
function expectedFromEnv(prefix) {
  const city = process.env[`${prefix}_CITY_LABEL`];
  const leader = process.env[`${prefix}_LEADER_LABEL`];
  let queue;
  try { queue = JSON.parse(process.env[`${prefix}_QUEUE_LABELS_JSON`] || ''); }
  catch { throw new Error(`BLOCK: ${prefix}_QUEUE_LABELS_JSON must be a JSON string array from the approved fixture`); }
  if (!Array.isArray(queue)) throw new Error(`BLOCK: ${prefix}_QUEUE_LABELS_JSON must be a JSON string array from the approved fixture`);
  return { city, leader, queue };
}

function callbackTest() {
  function element(label, attrs = {}, children = []) {
    return {
      tagName: attrs.tagName || 'SPAN', className: attrs.class || '', innerText: label, textContent: label, children,
      classList: { contains: name => String(attrs.class || '').split(/\s+/).includes(name) },
      getClientRects: () => attrs.hidden ? [] : [{}], getAttribute: name => attrs[name] ?? null,
      getBoundingClientRect: () => attrs.rect || { top: 10, left: 10, right: 110, bottom: 30, width: 100, height: 20 },
      styleVisibility: attrs.visibility || 'visible', styleDisplay: attrs.display || 'block', styleOpacity: attrs.opacity === undefined ? '1' : String(attrs.opacity), parentElement: null,
    };
  }
  function makePanel({ city = 'City A', cityTitles = [{ text: city }], headings = [city], queue = ['Swordsman', 'Archer'], leader = 'General Ada', generals = ['General Ada', 'General Boudica'], parentOpacity = '1' } = {}) {
    const rows = queue.map((label, index) => {
      const name = element(label);
      return element('', { tagName: 'DIV', class: 'qitem', 'data-recruit-idx': String(index) }, [element('⋮⋮', { class: 'qitem-grip' }), name]);
    });
    const generalButtons = generals.map(label => {
      const name = element(label);
      return element('', { tagName: 'BUTTON', 'data-erp': 'gen', 'aria-pressed': String(label === leader), 'data-gen': label.toLowerCase().replace(/\s+/g, '-') }, [name]);
    });
    const cityTitleElements = cityTitles.map(value => {
      const item = typeof value === 'string' ? { text: value } : value;
      return element(item.text, { tagName: 'SPAN', id: 'cname', hidden: item.hidden, visibility: item.visibility, display: item.display, opacity: item.opacity, rect: item.rect, 'aria-hidden': item.ariaHidden ? 'true' : null });
    });
    const header = element('', { tagName: 'DIV', id: 'hdr' }, cityTitleElements);
    const drawer = element('', { tagName: 'DIV', class: 'civ-cs-drawer', role: 'dialog', opacity: parentOpacity }, [header]);
    const headingElements = headings.map(label => element(label, { tagName: 'H2' }));
    const root = element('', { tagName: 'BODY' }, [...headingElements, ...rows, ...generalButtons, drawer]);
    function descendants(node) { return node.children.flatMap(child => { child.parent = node; child.parentElement = node; return [child, ...descendants(child)]; }); }
    const allElements = descendants(root);
    const queryLog = [];
    const document = { querySelectorAll(selector) {
      queryLog.push(selector);
      if (selector === '.qitem[data-recruit-idx]') return allElements.filter(node => node.classList.contains('qitem') && node.getAttribute('data-recruit-idx') !== null);
      if (selector === '[data-erp="gen"][aria-pressed]') return allElements.filter(node => node.getAttribute('data-erp') === 'gen' && node.getAttribute('aria-pressed') !== null);
      if (selector === '.civ-cs-drawer[role="dialog"] span#cname') {
        return allElements.filter(node => {
          if (node.tagName !== 'SPAN' || node.getAttribute('id') !== 'cname') return false;
          let parent = node.parent;
          while (parent) {
            if (parent.classList.contains('civ-cs-drawer') && parent.getAttribute('role') === 'dialog') return true;
            parent = parent.parent;
          }
          return false;
        });
      }
      return [];
    } };
    document.documentElement = { clientWidth: 1000, clientHeight: 700 };
    const context = { document, window: { innerWidth: 1000, innerHeight: 700 }, getComputedStyle: element => ({ visibility: element.styleVisibility, display: element.styleDisplay, opacity: element.styleOpacity }) };
    const serialized = readPublicCityPanel.toString();
    return {
      queryLog,
      read(expectedCity) { return vm.runInNewContext(`(${serialized})(${JSON.stringify(expectedCity)})`, context, { timeout: 1000 }); },
    };
  }
  const expectedA = { city: 'City A', queue: ['Swordsman', 'Archer'], leader: 'General Ada' };
  const expectedB = { city: 'City B', queue: ['Spearman', 'Scout'], leader: 'General Boudica' };
  const fixtureA = makePanel();
  const fixtureB = makePanel({ city: 'City B', queue: expectedB.queue, leader: expectedB.leader, generals: ['General Ada', 'General Boudica'] });
  const panelA = fixtureA.read(expectedA.city);
  const panelB = fixtureB.read(expectedB.city);
  validateExpectedPanel(panelA, expectedA);
  validateExpectedPanel(panelB, expectedB);
  function rejectBeforeMeasurement(fixture, expectedCity, label) {
    const before = fixture.queryLog.length;
    const result = expectBlock(() => fixture.read(expectedCity), label);
    const calls = fixture.queryLog.slice(before);
    if (calls.length !== 1 || calls[0] !== '.civ-cs-drawer[role="dialog"] span#cname') throw new Error(`FAIL: ${label} read queue/leader before rejecting active-city identity: ${JSON.stringify(calls)}`);
    return { ...result, status: 'PASS_REJECTED_BEFORE_MEASUREMENT', selectorsRead: calls };
  }
  const negatives = [
    expectBlock(() => validateExpectedPanel(panelA, expectedB), 'reject-swapped-city-queue-and-leader'),
    expectBlock(() => validateExpectedPanel(panelA, { ...expectedA, queue: ['Archer', 'Swordsman'] }), 'reject-swapped-queue-order'),
    expectBlock(() => validateExpectedPanel(panelA, { ...expectedA, leader: 'General Boudica' }), 'reject-swapped-leader'),
    expectBlock(() => validateExpectedPanel(makePanel({ queue: ['', 'Archer'] }).read(expectedA.city), expectedA), 'reject-empty-queue-label'),
    expectBlock(() => validateExpectedPanel(makePanel({ queue: ['Swordsman', 'Swordsman'] }).read(expectedA.city), { ...expectedA, queue: ['Swordsman', 'Swordsman'] }), 'reject-ambiguous-queue-identity'),
    expectBlock(() => validateExpectedPanel(makePanel({ generals: ['General Ada', 'General Ada'] }).read(expectedA.city), expectedA), 'reject-ambiguous-leader-identity'),
    expectBlock(() => validateExpectedPanel(makePanel({ leader: '' }).read(expectedA.city), expectedA), 'reject-missing-selected-leader'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [] }), expectedA.city, 'reject-missing-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City Z' }] }), expectedA.city, 'reject-foreign-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A', hidden: true }] }), expectedA.city, 'reject-hidden-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A', visibility: 'hidden' }] }), expectedA.city, 'reject-css-hidden-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A', rect: { top: 900, left: 10, right: 110, bottom: 920, width: 100, height: 20 } }] }), expectedA.city, 'reject-city-element-outside-viewport-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A', opacity: 0 }] }), expectedA.city, 'reject-opacity-zero-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A' }], parentOpacity: '0' }), expectedA.city, 'reject-opacity-zero-city-parent-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A' }, { text: 'City A' }] }), expectedA.city, 'reject-ambiguous-city-elements-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [{ text: 'City A' }, { text: 'City A', hidden: true }] }), expectedA.city, 'reject-hidden-duplicate-city-element-before-measurement'),
    rejectBeforeMeasurement(makePanel({ cityTitles: [], headings: ['City A'] }), expectedA.city, 'reject-heading-only-city-lookalike-before-measurement'),
  ];
  process.stdout.write(JSON.stringify({ test: 'callback-serialization-and-premeasurement-city-identity-gate', status: 'PASS', exactCallback: true, closureDependencies: 0, acceptedPanels: ['City A', 'City B'], gateOrder: fixtureA.queryLog, negatives }, null, 2) + '\n');
}

function contractCheck() {
  const buildFiles = verifyBuild();
  const html = fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8');
  const required = ['data-recruit-idx', 'data-erp="gen"', 'aria-pressed=', 'role="button"', 'className="sl-item"'];
  const missing = required.filter(token => !html.includes(token));
  if (missing.length) throw new Error(`BLOCK: pinned build lacks public DOM token(s): ${missing.join(', ')}`);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'OFFLINE_CONTRACT_PASS', productRuntime: 'NOT_RUN', buildFiles, publicDomTokens: required, activeCityRuntimeCheck: 'NOT_OBSERVED; host DOM must contain exactly one visible span#cname for expected city before measurements', cityTitleBundleLiteralCheck: 'NOT_USED; string presence/absence is not treated as runtime DOM evidence' }, null, 2) + '\n');
}

function staticServer() {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent((request.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(BUILD, name);
    if (!file.startsWith(path.resolve(BUILD) + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.statusCode = 404; return response.end(); }
    response.setHeader('Content-Type', path.extname(file) === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server)); });
}
function verifyPlaywrightPins(packageDir) {
  const pkg = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
  if (pkg.version !== '1.56.1') throw new Error(`BLOCK: playwright-core version ${pkg.version}; expected 1.56.1`);
  return PLAYWRIGHT_PINS.map(pin => {
    const file = path.join(packageDir, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned Playwright module ${pin.name}`);
    const actual = { name: pin.name, bytes: fs.statSync(file).size, sha256: digest(file) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) throw new Error(`BLOCK: Playwright module content pin mismatch ${JSON.stringify(actual)}`);
    return actual;
  });
}
function loadPlaywrightCore() {
  const packageDir = path.resolve(process.env.CFBE_PLAYWRIGHT_CORE_DIR || path.join(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core'));
  verifyPlaywrightPins(packageDir);
  return require(packageDir).chromium;
}
// Playwright's public Browser.close() sends Browser.close over CDP when
// attached with connectOverCDP. Close only this client's local connection.
// This private hook is deliberately pinned to the host's playwright-core 1.56.1.
function detachOverCDP(browser) {
  if (!browser) return;
  const connection = browser._connection;
  if (!connection || typeof connection.close !== 'function') throw new Error('BLOCK: pinned Playwright local CDP connection close is unavailable');
  connection.close(new Error('C22 probe detached from shared host Chrome'));
}
async function connectHostPage(chromium, endpoint) {
  let browser;
  try {
    browser = await chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const context = browser.contexts()[0];
    if (!context) throw new Error('BLOCK: host Chrome has no browser context');
    const page = await context.newPage();
    return { browser, context, page };
  } catch (error) {
    if (browser) {
      try { detachOverCDP(browser); }
      catch (detachError) { error.detachError = String(detachError && detachError.message || detachError); }
    }
    throw error;
  }
}
async function cdpTeardownTest() {
  const source = fs.readFileSync(__filename, 'utf8');
  const packageDir = path.resolve(process.env.CFBE_PLAYWRIGHT_CORE_DIR || path.join(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core'));
  const playwrightPins = verifyPlaywrightPins(packageDir);
  if (/\bbrowser\s*\.\s*close\s*\(/.test(source)) throw new Error('FAIL: browser.close can remotely close shared Chrome');
  const extract = name => {
    const start = source.indexOf(`async function ${name}()`);
    if (start < 0) throw new Error(`FAIL: missing host path ${name}`);
    const open = source.indexOf('{', start);
    let depth = 0, quote = '', escaped = false;
    for (let i = open; i < source.length; i++) {
      const ch = source[i];
      if (quote) { if (escaped) escaped = false; else if (ch === '\\') escaped = true; else if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (ch === '{') depth++;
      if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
    }
    throw new Error(`FAIL: unterminated host path ${name}`);
  };
  for (const name of ['visibilityHostTest', 'hostRun']) {
    const body = extract(name);
    if (!body.includes('connectHostPage(') || !body.includes('detachOverCDP(browser)')) throw new Error(`FAIL: ${name} does not use guarded attach/page creation and local final detach`);
    if (/\bbrowser\s*\.\s*close\s*\(/.test(body)) throw new Error(`FAIL: remote close in ${name}`);
  }
  let localClose = 0, remoteClose = 0;
  const fakeBrowser = (pageFactory = async () => ({ id: 'page' })) => ({
    _connection: { close() { localClose++; } },
    close() { remoteClose++; },
    contexts() { return [{ newPage: pageFactory }]; },
  });
  let connectErrorSeen = false;
  try { await connectHostPage({ connectOverCDP: async () => { throw new Error('simulated connectOverCDP rejection before browser handle'); } }, 'fake'); }
  catch (error) { connectErrorSeen = error.message.includes('simulated connectOverCDP rejection'); }
  if (!connectErrorSeen || localClose !== 0 || remoteClose !== 0) throw new Error(`FAIL: pre-handle connect rejection counts local=${localClose} remote=${remoteClose}`);
  const failedBrowser = fakeBrowser(async () => { throw new Error('simulated newPage rejection'); });
  let pageErrorSeen = false;
  try { await connectHostPage({ connectOverCDP: async () => failedBrowser }, 'fake'); }
  catch (error) { pageErrorSeen = error.message.includes('simulated newPage rejection'); }
  if (!pageErrorSeen || localClose !== 1 || remoteClose !== 0) throw new Error(`FAIL: newPage rejection counts local=${localClose} remote=${remoteClose}`);
  const goodBrowser = fakeBrowser();
  const opened = await connectHostPage({ connectOverCDP: async () => goodBrowser }, 'fake');
  if (opened.browser !== goodBrowser || opened.page.id !== 'page') throw new Error('FAIL: successful connect/page did not return handles');
  detachOverCDP(opened.browser);
  if (localClose !== 2 || remoteClose !== 0) throw new Error(`FAIL: success cleanup counts local=${localClose} remote=${remoteClose}`);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'PASS', playwrightPins, assertions: ['no browser.close anywhere in source', 'both host paths use guarded connect/page helper and final local detach', 'connectOverCDP rejection before handle propagates with zero local/remote closes', 'newPage rejection locally detaches with zero remote closes', 'successful helper cleanup locally detaches with zero remote closes'] }) + '\n');
}
function domFixture(title, drawerStyle = 'position:fixed;left:8px;top:8px;width:220px;height:80px;', inside = '') {
  return `<!doctype html><meta charset="utf-8"><body style="margin:0"><div class="civ-cs-drawer" role="dialog" style="${drawerStyle}"><div id="hdr">${inside || `<span id="cname" style="display:block;height:20px;line-height:20px">${title}</span>`}</div></div></body>`;
}
async function visibilityHostTest() {
  const report = { taskKey: TASK_KEY, mode: 'host-existing-chrome-real-browser-dom-fixtures', status: 'BLOCK', startedUtc: new Date().toISOString(), buildFiles: [], cases: [], errors: [] };
  const out = outputDir();
  report.outputDir = out;
  const save = () => fs.writeFileSync(path.join(out, 'visibility-dom-result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser, page;
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: shared approved-host lock is not confirmed');
    if (!process.env.CFBE_CDP_ENDPOINT) throw new Error('BLOCK: approved existing-host Chrome CDP endpoint is not supplied');
    report.buildFiles = verifyBuild();
    const chromium = loadPlaywrightCore();
    const attached = await connectHostPage(chromium, process.env.CFBE_CDP_ENDPOINT);
    browser = attached.browser;
    page = attached.page;
    const partial = domFixture('City A', 'position:fixed;left:8px;top:8px;width:220px;height:40px;overflow:hidden;', '<div style="height:30px"></div><span id="cname" style="display:block;height:20px;line-height:20px">City A</span>');
    const nested = domFixture('City A', 'position:fixed;left:8px;top:8px;width:240px;height:80px;overflow:auto;', '<div style="height:10px"></div><div id="middle" style="height:55px;width:200px;overflow:auto"><div style="height:10px"></div><div id="inner" style="height:30px;width:180px;overflow:auto"><div style="height:15px"></div><span id="cname" style="display:block;height:20px;line-height:20px">City A</span><div style="height:60px"></div></div><div style="height:100px"></div></div><div style="height:40px"></div>');
    const cases = [
      { id: 'plain-visible-title', html: domFixture('City A'), expected: 'visible' },
      { id: 'fully-hidden-parent', html: domFixture('City A', 'display:none;position:fixed;left:8px;top:8px;width:220px;height:80px;'), expected: 'blocked' },
      { id: 'off-viewport-title', html: domFixture('City A', 'position:fixed;left:8px;top:900px;width:220px;height:80px;'), expected: 'blocked' },
      { id: 'opacity-zero-parent', html: domFixture('City A', 'position:fixed;left:8px;top:8px;width:220px;height:80px;opacity:0;'), expected: 'blocked' },
      { id: 'fully-clipped-by-overflow-parent', html: domFixture('City A', 'position:fixed;left:8px;top:8px;width:220px;height:20px;overflow:hidden;', '<div style="height:30px"></div><span id="cname" style="display:block;height:20px">City A</span>'), expected: 'blocked' },
      { id: 'partially-clipped-by-overflow-parent', html: partial, expected: 'visible' },
      { id: 'nested-scroll-partial-clip', html: nested, expected: 'visible', setup: () => { document.querySelector('.civ-cs-drawer').scrollTop = 5; document.querySelector('#middle').scrollTop = 5; document.querySelector('#inner').scrollTop = 0; } },
      { id: 'nested-scroll-scrolled-into-view', html: nested, expected: 'visible', setup: () => { document.querySelector('.civ-cs-drawer').scrollTop = 5; document.querySelector('#middle').scrollTop = 5; document.querySelector('#inner').scrollTop = 10; } },
      { id: 'nested-scroll-fully-clipped', html: nested, expected: 'blocked', setup: () => { document.querySelector('.civ-cs-drawer').scrollTop = 5; document.querySelector('#middle').scrollTop = 5; document.querySelector('#inner').scrollTop = 70; } },
    ];
    for (const test of cases) {
      await page.setContent(test.html, { waitUntil: 'load' });
      if (test.setup) await page.evaluate(test.setup);
      await page.evaluate(() => {
        const nativeQuery = document.querySelectorAll.bind(document);
        window.__c22DomQueryLog = [];
        document.querySelectorAll = selector => { window.__c22DomQueryLog.push(selector); return nativeQuery(selector); };
      });
      let actual = 'visible', observation = null;
      try { observation = await page.evaluate(readPublicCityPanel, 'City A'); }
      catch (error) { actual = 'blocked'; observation = String(error.message || error); }
      const queries = await page.evaluate(() => window.__c22DomQueryLog);
      if (actual !== test.expected) throw new Error(`FAIL ${test.id}: expected ${test.expected}, got ${actual} (${JSON.stringify(observation)})`);
      if (actual === 'blocked' && (queries.length !== 1 || queries[0] !== '.civ-cs-drawer[role="dialog"] span#cname')) throw new Error(`FAIL ${test.id}: queue/leader selectors ran before city rejection: ${JSON.stringify(queries)}`);
      if (actual === 'visible' && JSON.stringify(queries) !== JSON.stringify(['.civ-cs-drawer[role="dialog"] span#cname', '.qitem[data-recruit-idx]', '[data-erp="gen"][aria-pressed]'])) throw new Error(`FAIL ${test.id}: unexpected DOM query order: ${JSON.stringify(queries)}`);
      report.cases.push({ id: test.id, status: 'PASS', expected: test.expected, actual, queries, observation });
    }
    report.status = 'PASS';
  } catch (error) {
    report.errors.push(String(error && error.stack || error));
    report.status = String(error && error.message || error).startsWith('FAIL ') ? 'FAIL' : 'BLOCK';
  } finally {
    report.endedUtc = new Date().toISOString();
    save();
    try { if (page) await page.close(); }
    finally { detachOverCDP(browser); }
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: out }) + '\n');
  if (report.status !== 'PASS') process.exitCode = report.status === 'FAIL' ? 1 : 2;
}
async function clickCity(page, label) {
  const city = page.getByRole('button', { name: label, exact: false }).filter({ hasText: label });
  const count = await city.count();
  if (count !== 1) throw new Error(`BLOCK: public city-list control for ${JSON.stringify(label)} matched ${count} elements; no city selection was performed`);
  await city.click();
  await page.waitForTimeout(500);
}
async function readAndValidate(page, expected) {
  const panel = await page.evaluate(readPublicCityPanel, expected.city);
  const accepted = validateExpectedPanel(panel, expected);
  return { ...accepted, observed: panel };
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, status: 'BLOCK', mode: 'existing-host-chrome-public-dom-only', startedUtc: new Date().toISOString(), buildFiles: [], assertions: [], negativeControls: [], errors: [] };
  const out = outputDir();
  report.outputDir = out;
  const save = () => fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser, server;
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: shared approved-host lock is not confirmed');
    if (!process.env.CFBE_CDP_ENDPOINT) throw new Error('BLOCK: approved host Chrome CDP endpoint is not supplied');
    const expectedA = expectedFromEnv('C22_CITY_A');
    const expectedB = expectedFromEnv('C22_CITY_B');
    if (clean(expectedA.city) === clean(expectedB.city)) throw new Error('BLOCK: expected active-city labels must be distinct');
    if (JSON.stringify(expectedA.queue.map(clean)) === JSON.stringify(expectedB.queue.map(clean))) throw new Error('BLOCK: fixture queue identities must differ between A and B to detect a swapped city readback');
    report.expectedFixture = { cityA: expectedA, cityB: expectedB };
    report.buildFiles = verifyBuild();
    const chromium = loadPlaywrightCore();
    const attached = await connectHostPage(chromium, process.env.CFBE_CDP_ENDPOINT);
    browser = attached.browser;
    server = await staticServer();
    const page = attached.page;
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/?playtest=mapa`, { waitUntil: 'load', timeout: 180000 });
      const citiesButton = page.getByRole('button', { name: /miasta/i });
      if (await citiesButton.count() !== 1) throw new Error('BLOCK: public Miasta control is absent or ambiguous');
      await citiesButton.click();
      await page.getByRole('button', { name: expectedA.city, exact: false }).waitFor({ state: 'visible', timeout: 30000 });
      await clickCity(page, expectedA.city);
      const a1 = await readAndValidate(page, expectedA);
      await citiesButton.click();
      await clickCity(page, expectedB.city);
      const b = await readAndValidate(page, expectedB);
      await citiesButton.click();
      await clickCity(page, expectedA.city);
      const a2 = await readAndValidate(page, expectedA);
      if (JSON.stringify(a1) !== JSON.stringify(a2)) throw new Error(`FAIL: city A identity/queue readback changed after A→B→A: first=${JSON.stringify(a1)} second=${JSON.stringify(a2)}`);
      report.assertions.push({ id: 'expected-active-city-and-visible-queue-leader-identities', status: 'PASS', firstA: a1, cityB: b, secondA: a2 });
      report.negativeControls = [
        expectBlock(() => validateExpectedPanel(a1.observed, expectedB), 'reject-swapped-city-B-expectation-on-city-A-readback'),
        expectBlock(() => validateExpectedPanel(b.observed, expectedA), 'reject-swapped-city-A-expectation-on-city-B-readback'),
        expectBlock(() => validateExpectedPanel(a1.observed, { ...expectedA, queue: expectedB.queue, leader: expectedB.leader }), 'reject-swapped-queue-and-leader-identities'),
      ];
      report.callbackSerialization = { exactPageEvaluateCallback: readPublicCityPanel.name, checkedBy: 'node:vm fresh realm', status: 'PASS' };
      report.status = 'PASS';
    } finally { await page.close(); }
  } catch (error) {
    report.errors.push(String(error && error.stack || error));
    report.status = String(error && error.message || error).startsWith('FAIL:') ? 'FAIL' : 'BLOCK';
  } finally {
    report.endedUtc = new Date().toISOString();
    save();
    if (server) await new Promise(resolve => server.close(resolve));
    detachOverCDP(browser);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, outputDir: out }) + '\n');
  if (report.status !== 'PASS') process.exitCode = report.status === 'FAIL' ? 1 : 2;
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--callback-test') callbackTest();
else if (process.argv[2] === '--cdp-teardown-test') cdpTeardownTest().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
else if (process.argv[2] === '--visibility-host-test') visibilityHostTest().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
else if (process.argv[2] === '--host-run') hostRun().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
else { process.stderr.write('usage: node probe.cjs --contract-check | --callback-test | --cdp-teardown-test | --visibility-host-test | --host-run\n'); process.exitCode = 2; }
