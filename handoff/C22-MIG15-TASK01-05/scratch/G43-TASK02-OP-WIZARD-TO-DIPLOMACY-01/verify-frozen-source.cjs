'use strict';

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '../../The-Game');
const tree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const paths = [
  'gra/src/main.ts',
  'gra/src/ui/newGameFlow.ts',
  'gra/src/ui/mapLoadingOverlay.ts',
  'gra/src/ui/interHumanDiplomacyHud.ts',
  'gra/data/e-start-params.json',
];
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sources = {};
for (const sourcePath of paths) {
  const spec = `${tree}:${sourcePath}`;
  const blobBytes = execFileSync('git', ['-C', repo, 'cat-file', 'blob', spec], { maxBuffer: 128 * 1024 * 1024 });
  const blob = execFileSync('git', ['-C', repo, 'rev-parse', spec], { encoding: 'utf8' }).trim();
  sources[sourcePath] = { blob, bytes: blobBytes.length, sha256: sha256(blobBytes) };
}
const expectedMainSha = '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7';
if (sources['gra/src/main.ts'].sha256 !== expectedMainSha) throw new Error('CFBE_MAIN_BLOB_SHA_MISMATCH');
const previousInputClaim = 'b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78';
const result = {
  taskKey: 'C22/MIG15/TASK02/G43/OP/WIZARD-TO-DIPLOMACY/01',
  tree,
  repo,
  sources,
  priorInputPinCaveat: { claimedMainTsSha256: previousInputClaim, matchesRawCfbeMainBlob: previousInputClaim === expectedMainSha },
};
const outputPath = path.join(__dirname, 'source-verification.json');
fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
