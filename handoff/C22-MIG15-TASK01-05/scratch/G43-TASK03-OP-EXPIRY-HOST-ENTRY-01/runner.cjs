'use strict';
// C22/MIG15/TASK03/G43/OP/EXPIRY-HOST-ENTRY/01
// Read-only existing-Chrome adapter. Never launches Chrome or performs UI actions.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const reader = require('../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs');
const KEY = 'C22/MIG15/TASK03/G43/OP/EXPIRY-HOST-ENTRY/01';
const BUILD = path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const PW_VERSION = '1.56.1';
const PINS = [
  ['index.html', 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  ['audio-pack-1.js', 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  ['audio-pack-2.js', 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  ['audio-pack-3.js', 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
];
const INPUTS = [
  ['TASK02/runner.cjs', '../MIG15-CFBE/TASK02/runner.cjs', 0, ''],
  ['TASK02/package.json', '../MIG15-CFBE/TASK02/package.json', 0, ''],
  ['TASK03/turn-snapshot-guard.cjs', '../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs', 4316, 'ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0'],
  ['TASK03/EVAL pinned report', '../G43-TASK03-EVAL-TURN-GUARD-CHECK-01/pinned-report-seq9126.md', 0, ''],
];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
function pinFile(file, bytes, digest) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned input ${file}`);
  const data = fs.readFileSync(file), actual = { bytes: data.length, sha256: sha(data) };
  if ((bytes && actual.bytes !== bytes) || (digest && actual.sha256 !== digest)) throw new Error(`BLOCK: input pin mismatch ${file}: ${JSON.stringify(actual)}`);
  return actual;
}
function verifyInputs() {
  const buildFiles = PINS.map(([name, bytes, digest]) => ({ name, ...pinFile(path.join(BUILD, name), bytes, digest) }));
  const task02 = path.resolve(__dirname, '../MIG15-CFBE/TASK02');
  const task02Runner = pinFile(path.join(task02, 'runner.cjs'), 14653, '43da1948bacc91db4a570c60d39246ba78c1d6ab2c6073128ac99a63835bc57a');
  const task02Package = pinFile(path.join(task02, 'package.json'), 264, 'afd31e1f2c320799d473f34bb8383a615c163414cbc27b4573bfdb0372d3dc3f');
  const packageData = JSON.parse(fs.readFileSync(path.join(task02, 'package.json'), 'utf8'));
  if (packageData.dependencies?.['playwright-core'] !== PW_VERSION) throw new Error('BLOCK: TASK02 playwright-core pin mismatch');
  const guard = pinFile(path.resolve(__dirname, '../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs'), 4316, 'ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0');
  const evalReport = pinFile(path.resolve(__dirname, '../G43-TASK03-EVAL-TURN-GUARD-CHECK-01/pinned-report-seq9126.md'), 3642, '23a3cc845b11417087da40875c55b2a7d8597223f26cece9acf1e0ea30f8e20d');
  return { buildFiles, task02: { runner: task02Runner, package: task02Package }, guard, evalReport };
}
function checkObservation(mode, expectedOfferId, observed) {
  if (!['refusal', 'expiry', 'war-return'].includes(mode)) return { status: 'BLOCK', reason: 'unsupported observation path' };
  if (!observed || observed.status !== 'READY') return { status: 'BLOCK', reason: 'turn snapshot reader did not return READY', observed: observed || null };
  if (!Number.isSafeInteger(observed.turn)) return { status: 'BLOCK', reason: 'visible turn unavailable' };
  if (!expectedOfferId) return { status: 'BLOCK', reason: 'recorded exact offer ID is required' };
  const matching = (observed.offers || []).filter(x => x.id === expectedOfferId);
  if (matching.length !== 1) return { status: 'BLOCK', reason: 'exact offer ID is missing or ambiguous on the visible page', expectedOfferId, visibleOfferIds: (observed.offers || []).map(x => x.id) };
  return { status: 'OBSERVED_ONLY', mode, turn: observed.turn, offerId: expectedOfferId, offer: matching[0], warText: observed.warText || '', note: 'One public read only; no action or state transition was attempted. This is not a host pass.' };
}
function newRunDir() {
  const root = path.join(__dirname, 'runs'); fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dir); return dir;
}
function contractCheck() {
  const inputs = verifyInputs();
  const negatives = [
    checkObservation('refusal', 'offer-1', { status: 'BLOCK' }).status === 'BLOCK',
    checkObservation('expiry', '', { status: 'READY', turn: 8, offers: [] }).status === 'BLOCK',
    checkObservation('war-return', 'offer-1', { status: 'READY', turn: 8, offers: [{ id: 'offer-1' }, { id: 'offer-1' }] }).status === 'BLOCK',
    checkObservation('refusal', 'offer-1', { status: 'READY', turn: 8, offers: [{ id: 'offer-2' }] }).status === 'BLOCK',
    checkObservation('expiry', 'offer-1', { status: 'READY', turn: 8, offers: [{ id: 'offer-1' }] }).status === 'OBSERVED_ONLY',
    checkObservation('war-return', 'offer-1', { status: 'READY', turn: 8, offers: [{ id: 'offer-1' }], warText: 'Rozejm' }).status === 'OBSERVED_ONLY',
  ];
  if (!negatives.every(Boolean)) throw new Error('offline negative contract failed');
  process.stdout.write(JSON.stringify({ key: KEY, result: 'OFFLINE_CONTRACT_OK', fixtureCases: negatives.length, hostPass: false, inputs }, null, 2) + '\n');
}
async function hostRun(mode, expectedOfferId) {
  const out = newRunDir();
  const report = { key: KEY, status: 'BLOCK', mode: 'host-existing-chrome-read-only', observationPath: mode || null, expectedOfferId: expectedOfferId || null, startedUtc: new Date().toISOString(), hostPass: false, errors: [], inputPins: null };
  const save = () => fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  try {
    if (!['refusal', 'expiry', 'war-return'].includes(mode)) throw new Error('BLOCK: use refusal, expiry, or war-return observation path');
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1' || !process.env.CFBE_CDP_ENDPOINT) throw new Error('BLOCK: approved host lock and existing Chrome CDP endpoint are required');
    report.inputPins = verifyInputs();
    const pwPkg = require('playwright-core/package.json');
    if (pwPkg.version !== PW_VERSION) throw new Error(`BLOCK: playwright-core ${pwPkg.version}; expected ${PW_VERSION}`);
    report.runnerSha256 = sha(fs.readFileSync(__filename));
    report.playwrightCore = pwPkg.version;
    const { chromium } = require('playwright-core');
    browser = await chromium.connectOverCDP(process.env.CFBE_CDP_ENDPOINT, { timeout: 15000 });
    const context = browser.contexts()[0];
    const page = context?.pages().find(p => /^http:\/\/(127\.0\.0\.1|localhost):/.test(p.url()));
    if (!page) throw new Error('BLOCK: no already-open loopback frozen-build page');
    report.pageUrl = page.url();
    const observed = await page.evaluate(reader.readPublicState);
    report.observed = observed;
    const result = checkObservation(mode, expectedOfferId, observed);
    report.observation = result;
    report.status = result.status === 'OBSERVED_ONLY' ? 'OBSERVED_ONLY' : 'BLOCK';
    if (report.status === 'BLOCK') report.errors.push(result.reason || 'observation blocked');
    report.endedUtc = new Date().toISOString(); save();
    if (report.status === 'BLOCK') {
      try { await page.screenshot({ path: path.join(out, 'diagnostic.png'), fullPage: true }); report.diagnosticPng = 'diagnostic.png'; save(); }
      catch (e) { report.errors.push(`diagnostic screenshot unavailable: ${e.message}`); save(); }
      process.exitCode = 2;
    }
    process.stdout.write(JSON.stringify({ status: report.status, hostPass: false, resultPath: path.join(out, 'result.json'), diagnosticPng: report.diagnosticPng || null }) + '\n');
  } catch (e) {
    report.errors.push(String(e.message || e)); report.endedUtc = new Date().toISOString(); save();
    if (browser) {
      try { const page = browser.contexts()[0]?.pages().find(p => /^http:\/\/(127\.0\.0\.1|localhost):/.test(p.url())); if (page) { await page.screenshot({ path: path.join(out, 'diagnostic.png'), fullPage: true }); report.diagnosticPng = 'diagnostic.png'; save(); } } catch (_) {}
    }
    process.stderr.write(`${report.errors[0]}\n`); process.exitCode = 2;
  } finally { if (browser) { try { browser.disconnect(); } catch (_) {} } }
}
if (require.main === module) {
  if (process.argv[2] === '--contract-check') contractCheck();
  else if (process.argv[2] === '--host-run') hostRun(process.argv[3], process.argv[4]).catch(e => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 2; });
  else { process.stderr.write('usage: node runner.cjs --contract-check | --host-run <refusal|expiry|war-return> <exact-offer-id>\n'); process.exitCode = 2; }
}
module.exports = { checkObservation };


