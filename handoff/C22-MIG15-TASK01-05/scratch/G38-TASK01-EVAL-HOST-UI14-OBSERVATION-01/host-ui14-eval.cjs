'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..', '..');
const reportPath = path.join(root, 'scratch', 'host-8329-a.json');
const expectedReportSha = '7d7aaf0e6309e8b2c647937c4f0debe7bbc5a906532b2d5e0a0ad22af322de25';
const apiPins = {
  g32: { path: 'scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs', bytes: 12641, sha256: '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1' },
  ui14: { path: 'scratch/G33-TASK01-OP-TURN-CONTINUITY-01/ui14-driver.cjs', bytes: 1988, sha256: '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf' },
};
const buildPins = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
function sha(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function checkPin(file, bytes, expected) {
  const data = fs.readFileSync(file);
  if (data.length !== bytes || sha(data) !== expected) throw new Error(`pin mismatch: ${file}`);
  return { path: file, bytes: data.length, sha256: sha(data) };
}
function checkReport(report) {
  if (report.taskKey !== 'C22/MIG15/TASK01/G37/OP/LOOPBACK-HOST-ENTRY/01') throw new Error('wrong task key');
  if (report.result !== 'OBSERVED' || report.runtimePassClaim !== false) throw new Error('unexpected report status/claim');
  if (!report.targetId || report.targetId !== report.capture?.targetId) throw new Error('target substitution or missing capture target');
  if (report.capture.navigationCount !== 1 || report.capture.refetched !== false || report.capture.ok !== true) throw new Error('capture boundary/provenance mismatch');
  if (report.ui14?.reachedFirstTurn !== true || report.ui14.turnBoundary !== 'initial-game-to-first-turn-city-placement') throw new Error('first-turn boundary not reported');
  const files = report.capture.files;
  if (!Array.isArray(files) || files.length !== buildPins.length) throw new Error('captured file set mismatch');
  for (const pin of buildPins) {
    const item = files.find(file => file.name === pin.name);
    if (!item || item.bytes !== pin.bytes || item.sha256 !== pin.sha256 || item.status !== 200 || !item.requestId) throw new Error(`captured response pin mismatch: ${pin.name}`);
  }
  return true;
}
function evaluate() {
  checkPin(reportPath, 2672, expectedReportSha);
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  checkReport(report);
  const observedApis = {};
  for (const [name, pin] of Object.entries(apiPins)) observedApis[name] = checkPin(path.join(root, pin.path), pin.bytes, pin.sha256);
  const buildDir = path.join(root, 'scratch', 'host-task14-cfbe3ae0-02');
  const observedBuild = buildPins.map(pin => checkPin(path.join(buildDir, pin.name), pin.bytes, pin.sha256));
  return { report: { path: reportPath, bytes: 2672, sha256: expectedReportSha }, targetId: report.targetId, turnBoundary: report.ui14.turnBoundary, apiPins: observedApis, buildPins: observedBuild };
}
module.exports = { apiPins, buildPins, checkPin, checkReport, evaluate, expectedReportSha, reportPath };
if (require.main === module) process.stdout.write(`${JSON.stringify(evaluate(), null, 2)}\n`);
