'use strict';
const fs = require('fs');
const [, , treeGra, qsFile, outFile] = process.argv;
const { runProbes } = require(treeGra + '/tools/battle-engagement-lock-run.cjs');
const qs = JSON.parse(fs.readFileSync(qsFile, 'utf8'));
const t0 = Date.now();
runProbes(qs, { maxMs: 480000 }).then((r) => { fs.writeFileSync(outFile, JSON.stringify(r, null, 1)); console.log('DONE', ((Date.now() - t0) / 1000).toFixed(1), 's'); })
  .catch((e) => { console.error('ERR', (e && e.stack) || e); process.exitCode = 1; });
