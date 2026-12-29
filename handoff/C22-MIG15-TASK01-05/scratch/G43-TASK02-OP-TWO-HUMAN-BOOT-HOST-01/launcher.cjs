'use strict';

const entry = require('./entry.cjs');

if (require.main === module) {
  if (process.argv[2] === '--host-run') void entry.hostRun();
  else if (process.argv[2] === '--offline-check') {
    const pins = entry.verifyBuild();
    process.stdout.write(`${JSON.stringify({ taskKey: entry.KEY, result: 'PASS_OFFLINE_BUILD_PINS', chromeLaunched: false, hostTransportUsed: false, transportExpectedAtHost: '8892', buildPins: pins }, null, 2)}\n`);
  } else {
    process.stderr.write('Usage: node launcher.cjs --offline-check | --host-run\n');
    process.exitCode = 2;
  }
}

module.exports = { createPinnedServer: entry.createPinnedServer, listenLoopback: entry.listenLoopback, runHost: entry.hostRun };
