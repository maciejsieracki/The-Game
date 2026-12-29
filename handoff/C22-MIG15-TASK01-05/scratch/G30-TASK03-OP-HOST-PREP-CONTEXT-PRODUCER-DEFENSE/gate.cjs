'use strict';
const fs = require('node:fs');
const { PRODUCER_KEY, validateBundle } = require('./producer-lib.cjs');

const file = process.argv[2];
if (!file) {
  process.stderr.write(JSON.stringify({ key: PRODUCER_KEY, verdict: 'BLOCK', error: 'pass bundle.json for offline validation' }) + '\n');
  process.exitCode = 2;
} else {
  try {
    const bundle = JSON.parse(fs.readFileSync(file, 'utf8'));
    const result = validateBundle(bundle);
    if (!result.ok) throw new Error(result.reason);
    process.stdout.write(JSON.stringify({ key: PRODUCER_KEY, verdict: 'PASS', sender: result.parsed.sender, recipient: result.parsed.recipient, runTag: result.parsed.runTag, offerIds: result.parsed.offerIds }) + '\n');
  } catch (error) {
    process.stderr.write(JSON.stringify({ key: PRODUCER_KEY, verdict: 'BLOCK', error: error.message }) + '\n');
    process.exitCode = 2;
  }
}
