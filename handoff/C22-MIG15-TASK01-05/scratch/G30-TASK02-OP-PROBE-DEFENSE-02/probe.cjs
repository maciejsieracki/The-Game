'use strict';

// Wiring defense: use the exact public selector config/reader and validator source without edits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-02';
const ROOT = path.resolve(__dirname, '..');
const CONFIG_DIR = path.join(ROOT, 'G30-TASK02-OP-SELECTOR-CONFIG');
const VALIDATOR_DIR = path.join(ROOT, 'G30-TASK02-OP-PROBE-DEFENSE-01');
const CONFIG_PATH = path.join(CONFIG_DIR, 'selectors.json');
const CONFIG_TEST_PATH = path.join(CONFIG_DIR, 'selector-config.test.cjs');
const VALIDATOR_PATH = path.join(VALIDATOR_DIR, 'probe.cjs');
const INPUT_PINS = [
  { path: CONFIG_PATH, bytes: 1340, sha256: '6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432' },
  { path: CONFIG_TEST_PATH, bytes: 3110, sha256: '6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c' },
  { path: VALIDATOR_PATH, bytes: 6317, sha256: '665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0' },
];
function sha256File(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyInputs() {
  return INPUT_PINS.map(pin => {
    const bytes = fs.statSync(pin.path).size;
    const sha256 = sha256File(pin.path);
    if (bytes !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: input pin mismatch for ${path.basename(pin.path)}`);
    return { file: path.relative(ROOT, pin.path).replace(/\\/g, '/'), bytes, sha256 };
  });
}
function loadFunctions(file, names, dirname) {
  const source = fs.readFileSync(file, 'utf8') + `\nmodule.exports = { ${names.join(', ')} };\n`;
  const sandboxProcess = { argv: ['node', path.basename(file), '--library-only'], exitCode: undefined,
    stdout: { write() {} }, stderr: { write() {} } };
  const sandboxModule = { exports: {} };
  vm.runInNewContext(source, { require, process: sandboxProcess, module: sandboxModule, __dirname: dirname, console },
    { filename: file, timeout: 5000 });
  return sandboxModule.exports;
}
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const { readUniqueVisible } = loadFunctions(CONFIG_TEST_PATH, ['readUniqueVisible'], CONFIG_DIR);
const { validateTransaction } = loadFunctions(VALIDATOR_PATH, ['validateTransaction'], VALIDATOR_DIR);

function exactBalancePublicText(page, visibleValue) {
  // Use the configured value span as the anchor, then read the enclosing chip's public
  // accessible label/title. `exactCompactNote` is emitted there for compact values.
  const valueEl = page.querySelectorAll(config.publicSelectors.balance)[0];
  const chip = valueEl && typeof valueEl.closest === 'function'
    ? valueEl.closest('.civ-hud-chip[data-act="skarbiec"]') : null;
  const aria = chip && chip.getAttribute('aria-label') || '';
  const title = chip && chip.getAttribute('title') || '';
  const exactSource = /Dokładnie:/i.test(aria) ? aria : (/Dokładnie:/i.test(title) ? title : visibleValue);
  return exactSource;
}
function readPublicSnapshot(page, expectedCity) {
  const panelSelector = config.publicSelectors.cityPanel;
  const citySelector = `${panelSelector} ${config.publicSelectors.cityNameWithinPanel}`;
  const cityName = readUniqueVisible(page, citySelector);
  if (cityName !== expectedCity) throw new Error(`BLOCK: public city name mismatch: ${JSON.stringify(cityName)}`);
  const ownerText = readUniqueVisible(page, config.publicSelectors.ownerBadge);
  const owner = ownerText.replace(/^Właściciel:\s*/i, '').trim();
  if (!owner) throw new Error('BLOCK: public owner label is empty');
  const balanceVisible = readUniqueVisible(page, config.publicSelectors.balance);
  const balance = exactBalancePublicText(page, balanceVisible);
  return { cityName, ownerTexts: [owner], balance };
}
function validateFromPublicReads(beforePage, acceptPage, readbackPage, expected) {
  return validateTransaction({ ...expected,
    before: readPublicSnapshot(beforePage, expected.expectedCity),
    afterAccept: readPublicSnapshot(acceptPage, expected.expectedCity),
    afterReadback: readPublicSnapshot(readbackPage, expected.expectedCity),
  });
}
function publicElement(text, options = {}) {
  const attrs = options.attrs || {};
  const parent = options.parent || null;
  return { isConnected: options.connected !== false, innerText: text, textContent: text,
    getClientRects: () => options.visible === false ? [] : [{ width: 10, height: 10 }],
    closest: selector => selector === '.civ-hud-chip[data-act="skarbiec"]' ? parent : null,
    getAttribute: name => attrs[name] ?? null };
}
function publicPage({ city = 'Test City', owners = ['Właściciel: AI'], balance = '100', exact = '' }) {
  const ownerEls = owners.map(text => publicElement(text));
  const chip = { getAttribute: name => name === 'aria-label' ? exact : null };
  const balanceEl = publicElement(balance, { parent: chip });
  const cityEl = publicElement(city);
  return { querySelectorAll(selector) {
    if (selector === config.publicSelectors.balance) return [balanceEl];
    if (selector === `${config.publicSelectors.cityPanel} ${config.publicSelectors.cityNameWithinPanel}`) return [cityEl];
    if (selector === config.publicSelectors.ownerBadge) return ownerEls;
    return [];
  } };
}
function selfTest() {
  const inputPins = verifyInputs();
  assert.equal(config.publicSelectors.balance, '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val');
  const valid = validateFromPublicReads(
    publicPage({ owners: ['Właściciel: AI'], balance: '100' }),
    publicPage({ owners: ['Właściciel: Gracz'], balance: '80' }),
    publicPage({ owners: ['Właściciel: Gracz'], balance: '80' }),
    { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 },
  );
  assert.equal(valid.result, 'PASS');
  assert.equal(valid.observedBalanceDelta, -20);
  assert.equal(valid.balanceAfterReadback, 80);

  let ambiguousOwnerMessage = '';
  try { readPublicSnapshot(publicPage({ owners: ['Właściciel: Gracz', 'Właściciel: AI'] }), 'Test City'); }
  catch (error) { ambiguousOwnerMessage = String(error.message || error); }
  assert.match(ambiguousOwnerMessage, /^BLOCK: selector matched 2/);

  let unchangedBalanceMessage = '';
  try {
    validateFromPublicReads(
      publicPage({ owners: ['Właściciel: AI'], balance: '100' }),
      publicPage({ owners: ['Właściciel: Gracz'], balance: '100' }),
      publicPage({ owners: ['Właściciel: Gracz'], balance: '100' }),
      { expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20 },
    );
  } catch (error) { unchangedBalanceMessage = String(error.message || error); }
  assert.match(unchangedBalanceMessage, /balance delta 0 does not equal expected -20/);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'INTEGRATION_SELF_TEST_PASS', runtime: 'SYNTHETIC_DOM_ONLY',
    callPath: '7660 readUniqueVisible + configured selectors -> public snapshot extraction -> 7680 validateTransaction',
    valid, ambiguity: { result: 'BLOCK_AS_EXPECTED', message: ambiguousOwnerMessage },
    unchangedPaidBalance: { result: 'REJECTED_AS_EXPECTED', message: unchangedBalanceMessage }, inputPins }, null, 2) + '\n');
}
if (process.argv.includes('--self-test')) selfTest();
else { process.stderr.write('Usage: node probe.cjs --self-test\n'); process.exitCode = 2; }


