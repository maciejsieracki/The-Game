'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const scratch = path.resolve(__dirname, '..');
const defense = fs.readFileSync(path.join(scratch, 'G31-TASK02-OP-FIXTURE-ISOLATED-01', 'defense.cjs'), 'utf8');
const original = fs.readFileSync(path.join(scratch, 'G30-TASK02-OP-PROBE-DEFENSE-05', 'probe.cjs'), 'utf8');
assert.match(defense, /const probe = require\(ORIGINAL\);/);
assert.match(original, /else if \(process\.argv\.includes\('--host-run'\)\) hostRun\(\);/);
const sandbox = { process: { argv: ['node', 'probe.cjs', '--host-run'], exitCode: undefined }, require: { main: {} }, calls: 0,
  hostRun() { this.calls += 1; } };
vm.runInNewContext("if (process.argv.includes('--self-test')) {} else if (process.argv.includes('--host-run')) hostRun(); else if (require.main === module) {}", {
  process: sandbox.process, require: sandbox.require, module: {}, hostRun: () => { sandbox.calls += 1; }
});
assert.equal(sandbox.calls, 1, 'requiring the original dispatch under --host-run invokes hostRun');
process.stdout.write(JSON.stringify({ result: 'FAIL_IMPORT_SIDE_EFFECT_REPRODUCED', chrome: 'NOT_USED', defenseRequiresOriginalDuringHostRun: true,
  originalUnconditionalArgvDispatch: true, simulatedHostRunCalls: sandbox.calls }) + '\n');

