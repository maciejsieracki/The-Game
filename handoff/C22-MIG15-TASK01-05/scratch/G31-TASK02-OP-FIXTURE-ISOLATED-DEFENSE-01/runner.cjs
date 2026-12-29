'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const DIR = __dirname;
const ROOT = path.resolve(DIR, '..', '..');
const OUT = path.join(DIR, 'report.json');
const TASK = 'C22/MIG15/TASK02/G31/OP/FIXTURE-ISOLATED/DEFENSE-01';
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const fixturePaths = ['G30-host-fixture02-a.cjs','G30-host-fixture02-a.cjs.json','G30-host-fixture02-b.cjs','G30-host-fixture02-b.cjs.json','G30-host-fixture02-c.cjs','G30-host-fixture02-c.cjs.json'].map(p => path.join(ROOT, 'scratch', p));
const EXPECTED_CASES = [
  ['public-click','PASS'], ['overlay','PASS_REFUSED'], ['opacity-button','PASS_REFUSED'], ['opacity-ancestor','PASS_REFUSED'],
  ['aria-hidden-ancestor','PASS_REFUSED'], ['wrong-city-before-click','PASS_REFUSED'], ['wrong-owner-via-original-validator','PASS_REJECTED'],
  ['wrong-balance-via-original-validator','PASS_REJECTED'], ['stale-readback-via-original-validator','PASS_REJECTED'], ['stale-selected-hidden-tab','PASS_REFUSED'],
];
function write(report) { fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8'); process.stdout.write(JSON.stringify(report, null, 2) + '\n'); }
function readFixtures() {
  return fixturePaths.map(p => {
    if (!fs.existsSync(p)) throw new Error(`BLOCK: missing fixture ${path.relative(ROOT, p)}`);
    const data = fs.readFileSync(p);
    let evidence = { path: path.relative(ROOT, p).replace(/\\/g, '/'), bytes: data.length, sha256: sha(p) };
    if (p.endsWith('.json')) { const j = JSON.parse(data.toString('utf8')); evidence = { ...evidence, status: j.status, error: j.error || '' }; }
    return evidence;
  });
}
function offline() {
  const fixtures = readFixtures();
  const negativePath = path.join(DIR, 'import-negative.cjs');
  const neg = spawnSync(process.execPath, [negativePath], { cwd: ROOT, encoding: 'utf8', timeout: 20000, windowsHide: true });
  if (neg.status !== 0 || !neg.stdout.includes('PASS_NESTED_IMPORT_ARGV_ISOLATED') || neg.stderr) throw new Error(`BLOCK: nested import negative test failed: ${neg.stderr || neg.stdout}`);
  const defensePath = path.join(DIR, 'defense.cjs');
  const check = spawnSync(process.execPath, [defensePath, '--contract-check'], { cwd: ROOT, encoding: 'utf8', timeout: 20000, windowsHide: true });
  if (check.status !== 0) throw new Error(`BLOCK: offline contract check failed: ${check.stderr || check.stdout}`);
  const parsed = JSON.parse(check.stdout);
  const report = { taskKey: TASK, mode: 'offline-defense-await-host', status: 'BLOCK_HOST_REQUIRED', startedUtc: new Date().toISOString(), endedUtc: new Date().toISOString(), browserLaunched: false, productPageTouched: false, productStateChanged: false, nestedRequireArgvNegative: 'PASS_NESTED_IMPORT_ARGV_ISOLATED', offlineContract: parsed.result, offlinePins: parsed.pins, fixtureEvidence: fixtures, hostReport: 'host-report.json', closure: 'pending host run under flock with isolated Chrome identity attestation' };
  write(report);
}
function validateHost(host, offlineReport) {
  if (host.taskKey !== TASK || host.status !== 'PASS_ISOLATED_DOM_REJECTIONS') return 'host status/key not PASS';
  if (host.browserLaunched !== false || host.productPageTouched !== false || host.productStateChanged !== false) return 'unsafe host/product state flags';
  if (!Number.isFinite(Date.parse(host.startedUtc)) || !Number.isFinite(Date.parse(host.endedUtc)) || Date.parse(host.endedUtc) < Date.parse(host.startedUtc)) return 'invalid host timestamps';
  if (JSON.stringify(host.inputPins) !== JSON.stringify(offlineReport.offlinePins)) return 'host input pins differ from offline pins';
  const got = (host.cases || []).map(x => [x.case, x.status]);
  if (JSON.stringify(got) !== JSON.stringify(EXPECTED_CASES)) return 'host case inventory/status mismatch';
  if (host.hostFlock?.attestation !== 'wsl-flock:/workspace/scratch/c22-heavy.lock' || host.hostFlock?.lockPath !== '/workspace/scratch/c22-heavy.lock' || host.hostFlock?.wrapper !== 'wsl.exe -d Ubuntu --exec flock -n') return 'host flock attestation missing';
  const c = host.hostChrome;
  if (!c || c.endpoint !== 'http://127.0.0.1:9222' || !c.expectedProfile || c.expectedProfile !== c.observedProfile) return 'Chrome identity/profile mismatch';
  if (!Array.isArray(c.initialPages) || c.initialPages.length !== 1 || c.initialPages[0].url !== 'about:blank') return 'initial Chrome page audit mismatch';
  if (!Array.isArray(c.commandLine) || !c.commandLine.includes('--enable-automation') || !c.commandLine.includes('--remote-debugging-address=127.0.0.1') || !c.commandLine.includes('--remote-debugging-port=9222')) return 'Chrome command line identity mismatch';
  const dirs = c.commandLine.filter(x => x.toLowerCase().startsWith('--user-data-dir='));
  if (dirs.length !== 1 || path.resolve(dirs[0].slice('--user-data-dir='.length)).replace(/[\\/]+$/, '').toLowerCase() !== c.expectedProfile) return 'Chrome profile command line mismatch';
  return null;
}
function closeReport() {
  const offlineReport = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  const hp = path.join(DIR, 'host-report.json');
  if (!fs.existsSync(hp)) throw new Error('BLOCK: host-report.json missing; no host Chrome result');
  const host = JSON.parse(fs.readFileSync(hp, 'utf8'));
  const issue = validateHost(host, offlineReport);
  const closed = { ...offlineReport, mode: 'offline-plus-host-closed', status: issue ? 'BLOCK_HOST_RESULT' : 'PASS_ISOLATED_DOM_REJECTIONS', closedUtc: new Date().toISOString(), hostEvidence: host, closure: issue ? `BLOCK: ${issue}` : 'PASS: full case inventory, immutable inputs, loopback profile identity, initial-page audit, and host flock attestation validated' };
  write(closed);
  if (issue) process.exitCode = 2;
}
if (process.argv.includes('--offline-check')) offline();
else if (process.argv.includes('--close')) closeReport();
else { process.stderr.write('Usage: node scratch/G31-TASK02-OP-FIXTURE-ISOLATED-DEFENSE-01/runner.cjs --offline-check | --close\n'); process.exitCode = 2; }
