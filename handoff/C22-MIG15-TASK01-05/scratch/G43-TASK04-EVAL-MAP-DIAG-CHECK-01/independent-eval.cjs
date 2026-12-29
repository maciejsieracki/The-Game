'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..', 'G43-TASK04-OP-MAP-RENDER-DIAGNOSTIC-01');
const digest = b => crypto.createHash('sha256').update(b).digest('hex');
const pin = p => { const b = fs.readFileSync(p); return { path: p, bytes: b.length, sha256: digest(b) }; };

const manifestText = fs.readFileSync(path.join(root, 'MANIFEST.sha256'), 'utf8');
const consumed = [];
for (const line of manifestText.split(/\r?\n/).filter(Boolean).slice(1)) {
  const m = line.match(/^(\d+) ([0-9a-f]{64}) (.+)$/);
  assert.ok(m, `invalid OP manifest line: ${line}`);
  const p = path.join(root, m[3]);
  const actual = pin(p);
  assert.equal(actual.bytes, Number(m[1]), `${m[3]} byte count`);
  assert.equal(actual.sha256, m[2], `${m[3]} SHA-256`);
  consumed.push(actual);
}
assert.equal(consumed.length, 16, 'all listed OP artifacts and fixtures were verified');

const upstreamOriginal = path.resolve(__dirname, '..', 'G43-TASK04-EVAL-JOURNAL-CHECK-01', 'RESULT.md');
const upstreamCopy = path.join(root, 'UPSTREAM-JOURNAL-BLOCK.md');
assert.deepEqual(fs.readFileSync(upstreamCopy), fs.readFileSync(upstreamOriginal), 'preserved seq9227 upstream BLOCK must be byte-identical');
const pointGatePath = path.resolve(__dirname, '..', 'G43-TASK04-EVAL-POINT-GATE-CHECK-01', 'RESULT.md');
const priorBlocks = [pin(upstreamOriginal), pin(pointGatePath)];

const renderer = fs.readFileSync(path.join(root, 'render-readiness.cjs'), 'utf8');
const runner = fs.readFileSync(path.join(root, 'same-page-city-host.cjs'), 'utf8');
assert.match(renderer, /CANVAS_READBACK_BLANK_TIMEOUT/);
assert.match(renderer, /RENDER_OVERLAY_ACTIVE_TIMEOUT/);
assert.match(renderer, /RENDER_READY_STABLE/);
assert.match(renderer, /clickCount:\s*0,\s*approvalPath:\s*false/);
assert.match(runner, /if \(args\.diagnosticOnly === true\) return runDiagnosticOnlyHost\(env\);/);
assert.ok(runner.indexOf('if (args.diagnosticOnly === true) return runDiagnosticOnlyHost(env);') < runner.indexOf('runUi14FirstTurn(page)'), 'diagnostic branch precedes interactive setup');

function run(name) {
  const result = spawnSync(process.execPath, [path.join(root, name)], { cwd: path.resolve(__dirname, '..', '..'), encoding: 'utf8', timeout: 120000 });
  assert.equal(result.error, undefined, `${name}: ${result.error?.message}`);
  assert.equal(result.status, 0, `${name} exited ${result.status}:\n${result.stdout}\n${result.stderr}`);
  return { command: `node ${name}`, exitCode: result.status, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
}
const checks = [run('render-readiness.test.cjs'), run('same-page-city-host.test.cjs')];
const result = {
  key: 'C22/MIG15/TASK04/G43/EVAL/MAP-DIAG-CHECK/01',
  verdict: 'PASS_OFFLINE_RENDER_DIAGNOSTIC_SCOPE; UPSTREAM_EVAL_BLOCK_PRESERVED',
  opManifest: { ...pin(path.join(root, 'MANIFEST.sha256')), artifacts: consumed },
  upstreamBlocks: priorBlocks,
  upstreamJournalBlockByteIdentical: true,
  checks,
  boundaries: ['offline only', 'fake CDP only', 'no Chrome/host/product', 'mapStateEstablished remains false', 'P8 HOLD'],
};
fs.writeFileSync(path.join(__dirname, 'offline-eval.json'), JSON.stringify(result, null, 2) + '\n');
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
