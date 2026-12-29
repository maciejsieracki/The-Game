'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const defense = require(path.join(__dirname, 'defense.cjs'));
process.argv = [process.execPath, __filename, '--host-run'];
const before = process.argv.slice();
const beforeExit = process.exitCode;
const original = defense.loadOriginal();
assert.equal(process.argv.includes('--host-run'), true, 'host-run argv restored for caller');
assert.equal(process.exitCode, beforeExit, 'no nested hostRun changed exitCode');
assert.equal(typeof original.readHostPublicSnapshot, 'function');
assert.equal(typeof original.validateHostPublicSnapshots, 'function');
setTimeout(() => {
  assert.equal(process.exitCode, beforeExit, 'no delayed nested hostRun changed exitCode');
  process.stdout.write(JSON.stringify({ result: 'PASS_NESTED_IMPORT_ARGV_ISOLATED', originalExports: ['readHostPublicSnapshot','validateHostPublicSnapshots'], callerArgvPreserved: JSON.stringify(process.argv) === JSON.stringify(before), chromeLaunched: false }) + '\n');
}, 40);
