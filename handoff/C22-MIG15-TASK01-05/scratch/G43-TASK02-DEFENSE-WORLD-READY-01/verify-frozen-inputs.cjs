'use strict';

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '../../The-Game');
const tree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const files = [
  'gra/src/main.ts',
  'gra/src/ui/mapLoadingOverlay.ts',
  'gra/src/ui/newGameFlow.ts',
  'gra/data/e-start-params.json',
];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const result = { tree, repository: repo, source: {} };
for (const name of files) {
  const spec = `${tree}:${name}`;
  const bytes = execFileSync('git', ['-C', repo, 'cat-file', 'blob', spec], { maxBuffer: 128 * 1024 * 1024 });
  const blob = execFileSync('git', ['-C', repo, 'rev-parse', spec], { encoding: 'utf8' }).trim();
  result.source[name] = { gitBlob: blob, bytes: bytes.length, sha256: sha(bytes) };
}
const localMainCopy = path.resolve(__dirname, '../G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01/frozen-copy/gra/src/main.ts');
const localMainBytes = fs.readFileSync(localMainCopy);
result.source['prior-local-main-copy'] = { path: localMainCopy, bytes: localMainBytes.length, sha256: sha(localMainBytes), matchesTreeBlob: sha(localMainBytes) === result.source['gra/src/main.ts'].sha256 };
result.claimedPriorInputMainTsSha256 = 'b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78';
result.claimedPriorInputMatchesTreeBlob = result.claimedPriorInputMainTsSha256 === result.source['gra/src/main.ts'].sha256;
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
