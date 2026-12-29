'use strict';
const fs = require('node:fs');
const { PREP_KEY, parsePrepReport } = require('../G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-lib.cjs');
const KEY = 'C22/MIG15/TASK03/G30/OP/HOST-PREP-CONTEXT-PRODUCER/DEFENSE-01';
const reportPath = process.argv[2];
if (!reportPath) {
  process.stderr.write(JSON.stringify({ key: KEY, verdict: 'BLOCK', error: 'exact saved 7864 preparation JSON path required; fixture is not accepted as that evidence' }) + '\n');
  process.exitCode = 2;
} else {
  try {
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    if (report.key !== PREP_KEY) throw new Error('BLOCK: input is not the original 7864 preparation report key');
    const checked = parsePrepReport(report);
    if (!checked.ok) throw new Error(`BLOCK: 7929 gate rejected original report: ${checked.reason}`);
    process.stdout.write(JSON.stringify({ key: KEY, verdict: 'PASS', verifiedBy: '7929 parsePrepReport', sender: checked.sender, recipient: checked.recipient, runTag: checked.runTag, offerIds: checked.offerIds }) + '\n');
  } catch (error) {
    process.stderr.write(JSON.stringify({ key: KEY, verdict: 'BLOCK', error: error.message }) + '\n');
    process.exitCode = 2;
  }
}
