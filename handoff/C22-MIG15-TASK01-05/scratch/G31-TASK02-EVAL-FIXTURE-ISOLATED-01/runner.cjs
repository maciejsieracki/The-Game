'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const DIR = __dirname;
const ROOT = path.resolve(DIR, '..', '..');
const OUT = path.join(DIR, 'report.json');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const input = p => path.join(ROOT, p);
const fixturePaths = ['G30-host-fixture02-a.cjs','G30-host-fixture02-a.cjs.json','G30-host-fixture02-b.cjs','G30-host-fixture02-b.cjs.json','G30-host-fixture02-c.cjs','G30-host-fixture02-c.cjs.json'].map(p => path.join('scratch', p));
function write(report) { fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8'); process.stdout.write(JSON.stringify(report, null, 2) + '\n'); }
function offline() {
  const startedUtc = new Date().toISOString();
  const evidence = fixturePaths.map(rel => {
    const p = input(rel); if (!fs.existsSync(p)) throw new Error(`BLOCK: missing fixture ${rel}`);
    const value = rel.endsWith('.json') ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
    return { path: rel, bytes: fs.statSync(p).size, sha256: sha(p), ...(value ? { status: value.status, error: value.error || '' } : {}) };
  });
  const hostDefense = path.join(DIR, 'defense.cjs');
  const before = process.argv;
  process.argv = [process.execPath, hostDefense, '--host-run', '--contract-check'];
  const api = require(hostDefense);
  process.argv = before;
  if (!api || typeof api.hostRun !== 'function' || typeof api.contractCheck !== 'function') throw new Error('BLOCK: safe import exports unavailable');
  const check = spawnSync(process.execPath, [hostDefense, '--contract-check'], { cwd: ROOT, encoding: 'utf8', timeout: 20000, windowsHide: true });
  if (check.status !== 0 || !check.stdout.includes('OFFLINE_CONTRACT_OK')) throw new Error(`BLOCK: offline contract check failed: ${check.stderr || check.stdout}`);
  const parsed = JSON.parse(check.stdout);
  const result = { taskKey: 'C22/MIG15/TASK02/G31/OP/FIXTURE-ISOLATED/01', mode: 'offline-single-report-await-host', status: 'BLOCK_HOST_REQUIRED', startedUtc, endedUtc: new Date().toISOString(), browserLaunched: false, productPageTouched: false, productStateChanged: false, argvImport: 'PASS_NO_SIDE_EFFECTS', offlineContract: parsed.result, fixtureEvidence: evidence, hostReport: 'host-report.json', closure: 'pending approved host Chrome result' };
  write(result);
}
function closeReport() {
  const startedUtc = new Date().toISOString();
  const offlineReport = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  const hostPath = path.join(DIR, 'host-report.json');
  if (!fs.existsSync(hostPath)) throw new Error('BLOCK: host-report.json missing; host must run own Chrome fixture');
  const host = JSON.parse(fs.readFileSync(hostPath, 'utf8'));
  const pass = host.status === 'PASS_ISOLATED_DOM_REJECTIONS' && host.browserLaunched === false && host.productPageTouched === false && host.productStateChanged === false;
  const result = { ...offlineReport, mode: 'offline-plus-host-closed', status: pass ? 'PASS_ISOLATED_DOM_REJECTIONS' : 'BLOCK_HOST_RESULT', closedUtc: new Date().toISOString(), hostEvidence: host, closure: pass ? 'single report closed with isolated DOM evidence' : 'host evidence did not satisfy closure contract' };
  write(result);
  if (!pass) process.exitCode = 2;
}
if (process.argv.includes('--offline-check')) offline();
else if (process.argv.includes('--close')) closeReport();
else { process.stderr.write('Usage: node scratch/G31-TASK02-OP-FIXTURE-ISOLATED-01/runner.cjs --offline-check | --close\n'); process.exitCode = 2; }
