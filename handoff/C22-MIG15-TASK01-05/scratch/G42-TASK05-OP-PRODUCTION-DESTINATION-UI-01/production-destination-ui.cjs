'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK05/G42/OP/PRODUCTION-DESTINATION-UI/01';
const TREE = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const HEAD = '0168941e3d084207402bd8fc4c21457764b3f703';
const BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02');
const OUTPUT_PINS = Object.freeze({
  'index.html': [21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  'audio-pack-1.js': [39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  'audio-pack-2.js': [39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  'audio-pack-3.js': [11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
});
const SOURCE_PINS = Object.freeze({
  'gra/src/ui/armyStackHud.ts': [22210, 'f69bb9444a67cbc809dc57b74a241b29c3bfc809d0a87a76f4dd91441193b2eb'],
  'gra/src/ui/empireRecruitPanel.ts': [30087, '4d078ffbcd9acd73a9fa7b854aad8c0cc0c51c5c2faaad2da15d1e263e516e7a'],
});
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const block = message => { throw new Error(`BLOCK: ${message}`); };
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();

function verifyPins() {
  for (const [file, [bytes, digest]] of Object.entries(OUTPUT_PINS)) {
    const data = fs.readFileSync(path.join(BUILD, file));
    if (data.length !== bytes || sha256(data) !== digest) block(`frozen build output pin mismatch: ${file}`);
  }
  const candidate = path.resolve(__dirname, '..', 'candidate-mig15');
  const cp = require('node:child_process');
  const head = cp.execFileSync('git', ['-C', candidate, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const tree = cp.execFileSync('git', ['-C', candidate, 'write-tree'], { encoding: 'utf8' }).trim();
  if (head !== HEAD || tree !== TREE) block(`candidate identity mismatch: HEAD=${head} indexTree=${tree}`);
  for (const [file, [bytes, digest]] of Object.entries(SOURCE_PINS)) {
    const data = fs.readFileSync(path.join(candidate, file));
    if (data.length !== bytes || sha256(data) !== digest) block(`frozen source pin mismatch: ${file}`);
  }
  return { head, indexTree: tree, buildFiles: Object.fromEntries(Object.entries(OUTPUT_PINS).map(([name, [bytes, digest]]) => [name, { bytes, sha256: digest }])) };
}

// Serialized into the page; public, rendered DOM only. In this build, one
// .civ-army-stack renders its visible cards under .ash-cards. A commander card
// has data-commander="true" and data-unit=<public unit instance ID>.
function readPublicUi() {
  const visible = node => Boolean(node && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
  const text = node => (node.innerText || node.textContent || '').replace(/\s+/g, ' ').trim();
  const generalButtons = [...document.querySelectorAll('[data-erp="gen"][data-gen][aria-pressed="true"]')].filter(visible);
  const stacks = [...document.querySelectorAll('.civ-army-stack')].filter(visible).map(stack => {
    const cards = [...stack.querySelectorAll('.ash-cards > [data-unit]')].filter(visible);
    const commanders = cards.filter(card => card.getAttribute('data-commander') === 'true').map(card => ({
      id: card.getAttribute('data-unit'), label: card.getAttribute('aria-label') || card.getAttribute('title') || text(card),
    }));
    return {
      title: text(stack.querySelector('.ash-title')),
      commanders,
      unitNames: cards.filter(card => card.getAttribute('data-commander') !== 'true')
        .map(card => text(card.querySelector('.ash-card-name'))),
      visibleCardCount: cards.length,
    };
  });
  return { selectedGeneralIds: generalButtons.map(button => button.getAttribute('data-gen')), stacks };
}

function composition(snapshot, generalId, unitType) {
  if (!snapshot || !Array.isArray(snapshot.selectedGeneralIds) || !Array.isArray(snapshot.stacks)) block('public army panel snapshot missing or malformed');
  const matches = snapshot.stacks.filter(stack => Array.isArray(stack.commanders) && stack.commanders.some(c => c.id === generalId));
  if (matches.length !== 1) block(`general ${generalId} has ${matches.length} visible army-stack matches; need exactly one`);
  const stack = matches[0];
  if (stack.commanders.length !== 1) block(`army stack for ${generalId} has ${stack.commanders.length} commanders; per-general composition is ambiguous`);
  if (!Array.isArray(stack.unitNames) || stack.unitNames.some(name => !clean(name))) block(`army stack for ${generalId} has missing visible unit names`);
  return { generalId, stackTitle: clean(stack.title), unitType, count: stack.unitNames.filter(name => clean(name) === clean(unitType)).length, visibleUnitNames: stack.unitNames.map(clean) };
}

function evaluateDelivery(before, after, unitType) {
  if (before.selectedGeneralIds.length !== 1) block(`before snapshot selected general is absent or ambiguous: ${before.selectedGeneralIds.length}`);
  const targetId = before.selectedGeneralIds[0];
  const selectedBefore = composition(before, targetId, unitType);
  const selectedAfter = composition(after, targetId, unitType);
  const othersBefore = before.stacks.flatMap(stack => stack.commanders.map(c => c.id)).filter(id => id !== targetId);
  if (othersBefore.length !== 1) block(`expected exactly one second general, found ${othersBefore.length}`);
  const secondId = othersBefore[0];
  const secondBefore = composition(before, secondId, unitType);
  const secondAfter = composition(after, secondId, unitType);
  if (selectedAfter.count !== selectedBefore.count + 1) block('target general composition did not gain exactly one requested unit; selection change alone is not delivery evidence');
  if (secondAfter.count !== secondBefore.count) block('second general composition changed; delivery destination is not isolated');
  return { targetId, secondId, unitType, before: [selectedBefore, secondBefore], after: [selectedAfter, secondAfter] };
}

function validateReread(delivery, reread) {
  const selected = composition(reread, delivery.targetId, delivery.unitType);
  const second = composition(reread, delivery.secondId, delivery.unitType);
  const expectedSelected = delivery.after[0].count;
  const expectedSecond = delivery.after[1].count;
  if (selected.count !== expectedSelected || second.count !== expectedSecond) block('reread composition does not preserve the observed target and second-general counts');
  return { selected, second };
}

function testOffline() {
  const pins = verifyPins();
  const snap = (selectedId, a, b) => ({ selectedGeneralIds: [selectedId], stacks: [
    { title: 'Army · A', commanders: [{ id: 'general-a', label: 'General A' }], unitNames: a },
    { title: 'Army · B', commanders: [{ id: 'general-b', label: 'General B' }], unitNames: b },
  ] });
  const before = snap('general-a', ['Spearman'], ['Spearman', 'Archer']);
  const delivered = snap('general-b', ['Spearman', 'Archer'], ['Spearman', 'Archer']);
  let noCompositionChangeRejected = false;
  try { evaluateDelivery(before, snap('general-b', ['Spearman'], ['Spearman', 'Archer']), 'Archer'); }
  catch (error) { noCompositionChangeRejected = /selection change alone is not delivery evidence/.test(error.message); }
  if (!noCompositionChangeRejected) throw new Error('offline negative failed: selected general change without composition delta was accepted');
  const result = evaluateDelivery(before, delivered, 'Archer');
  const reread = validateReread(result, delivered);
  return { taskKey: KEY, verdict: 'OFFLINE_PASS', checks: ['frozen source/output pins and candidate identity', 'one target unit added to bound selected general', 'second general unchanged', 'reread counts preserved', 'selection-only negative rejected'], sourcePins: { head: pins.head, indexTree: pins.indexTree }, browserUsed: false };
}

function env(name) { if (!process.env[name]) block(`missing ${name}`); return process.env[name]; }
async function hostRun() {
  const pins = verifyPins();
  const modulePath = env('C22_PLAYWRIGHT_MODULE');
  if (!path.isAbsolute(modulePath)) block('C22_PLAYWRIGHT_MODULE must be an absolute host-provided path');
  const pw = require(require.resolve(modulePath));
  if (!pw.chromium || typeof pw.chromium.connectOverCDP !== 'function') block('host Playwright module lacks chromium.connectOverCDP');
  const endpoint = env('C22_CDP_ENDPOINT');
  const unitType = env('C22_PRODUCTION_UNIT_TYPE');
  const secondGeneralId = env('C22_SECOND_GENERAL_ID');
  const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
  let page;
  try {
    const contexts = browser.contexts();
    if (contexts.length !== 1) block(`expected one existing host Chrome context, found ${contexts.length}`);
    const pinnedUrl = pathToFileURL(path.join(BUILD, 'index.html')).href;
    const matches = contexts[0].pages().filter(candidate => candidate.url().startsWith(pinnedUrl));
    if (matches.length !== 1) block(`expected one already-open public tab for pinned build ${pinnedUrl}; found ${matches.length}`);
    page = matches[0];
    const before = await page.evaluate(readPublicUi);
    if (before.selectedGeneralIds.length !== 1) block(`public recruitment UI must show one selected general; found ${before.selectedGeneralIds.length}`);
    const targetId = before.selectedGeneralIds[0];
    if (targetId === secondGeneralId) block('second general ID equals currently selected general ID');
    const beforeTarget = composition(before, targetId, unitType);
    const beforeSecond = composition(before, secondGeneralId, unitType);
    const deadline = Date.now() + 180000;
    let afterProduction;
    while (Date.now() < deadline) {
      await page.waitForTimeout(1000);
      const current = await page.evaluate(readPublicUi);
      try {
        const proof = evaluateDelivery(before, current, unitType);
        afterProduction = { snapshot: current, proof };
        break;
      } catch (error) {
        if (!/^BLOCK: target general composition did not gain exactly one/.test(error.message)) throw error;
      }
    }
    if (!afterProduction) block('public composition did not show one new requested unit in the originally selected general within 180 seconds');
    const rereadSnapshot = await page.evaluate(readPublicUi);
    const reread = validateReread(afterProduction.proof, rereadSnapshot);
    const result = {
      taskKey: KEY, verdict: 'PUBLIC_COMPOSITION_DELIVERY_OBSERVED', captureMode: 'public-rendered-DOM-read-only',
      utc: new Date().toISOString(), sourcePins: { head: HEAD, indexTree: TREE, ...pins },
      before: { target: beforeTarget, second: beforeSecond },
      afterProduction: afterProduction.proof.after,
      reread: [reread.selected, reread.second],
      notes: ['No production/order/send controls were clicked.', 'Delivery evidence is the visible composition count delta for the bound general; selected-general change alone is rejected.'],
    };
    const output = path.join(__dirname, 'host-result.json');
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    process.stdout.write(JSON.stringify({ verdict: result.verdict, output, outputBytes: fs.statSync(output).size, outputSha256: sha256(fs.readFileSync(output)) }, null, 2) + '\n');
  } finally {
    if (page) await page.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

if (require.main === module) {
  if (process.argv.includes('--offline-test')) {
    try { process.stdout.write(JSON.stringify(testOffline(), null, 2) + '\n'); }
    catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
  } else if (process.argv.includes('--host-run')) {
    hostRun().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  } else {
    process.stderr.write('Usage: node production-destination-ui.cjs --offline-test | --host-run\n');
    process.exitCode = 2;
  }
}

module.exports = { KEY, composition, evaluateDelivery, validateReread, testOffline, readPublicUi, verifyPins };
