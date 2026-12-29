'use strict';

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '../../The-Game');
const tree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const files = [
  'gra/src/main.ts',
  'gra/src/ui/hud.ts',
  'gra/src/ui/bottomBarHud.ts',
  'gra/src/ui/mapLoadingOverlay.ts',
];
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sources = {};
for (const rel of files) {
  const spec = `${tree}:${rel}`;
  const bytes = execFileSync('git', ['-C', repo, 'cat-file', 'blob', spec], { maxBuffer: 128 * 1024 * 1024 });
  const blob = execFileSync('git', ['-C', repo, 'rev-parse', spec], { encoding: 'utf8' }).trim();
  const digest = sha256(bytes);
  const target = path.join(__dirname, 'frozen-copy', ...rel.split('/'));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
  sources[rel] = { blob, bytes: bytes.length, sha256: digest, copyPath: path.relative(__dirname, target).replace(/\\/g, '/') };
}
if (sources['gra/src/main.ts'].sha256 !== '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7') {
  throw new Error('CFBE_MAIN_BLOB_SHA_MISMATCH');
}
const result = { taskKey: 'C22/MIG15/TASK02/G43/DEFENSE/VISIBLE-TURN/01', tree, sources,
  provenanceCaveat: { priorClaimedMainTsSha256: 'b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78', matches: false } };
fs.writeFileSync(path.join(__dirname, 'source-verification.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
