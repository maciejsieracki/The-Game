'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');
const root = __dirname;
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex');
const size = f => fs.statSync(path.join(root, f)).size;
const expect = (f, bytes, sha) => {
  const actual = {bytes: size(f), sha256: hash(f)};
  if (actual.bytes !== bytes || actual.sha256 !== sha) throw new Error(`pin mismatch ${f}: ${JSON.stringify(actual)}`);
  return actual;
};
const host = expect('host-result.json', 4322, '9b8991d05884e59322b31edd44a892f5e601b46ed77493c50d5f726344f19af3');
const frozenMain = expect('frozen-source-main.ts', 3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
const pinText = fs.readFileSync(path.join(root, 'op-artifact-pins.json'), 'utf8');
const pins = JSON.parse(pinText.charCodeAt(0) === 0xFEFF ? pinText.slice(1) : pinText);
if (pins.baseCommit !== 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81' || pins.sourceMainSha256 !== frozenMain.sha256) throw new Error('OP source provenance mismatch');
const candidate = '914ae4662b9858a8b31fe9da1c567d4bec8c64f586fcf749926603cf627ea89a';
const proc = spawnSync('git', ['-C', path.resolve(root, '..', '..', 'The-Game'), 'cat-file', '-t', candidate], {encoding:'utf8'});
const candidateAvailable = proc.status === 0;
const result = {
  status: candidateAvailable ? 'CANDIDATE_PRESENT_REQUIRES_REVIEW' : 'BLOCK_CANDIDATE_UNAVAILABLE',
  candidate,
  candidateObjectType: candidateAvailable ? proc.stdout.trim() : null,
  candidateGitExit: proc.status,
  hostResult: host,
  frozenSourceMain: frozenMain,
  route: 'conditional public path only: interhuman toolbar -> .ihd-open-trade -> visible enabled button[data-aid="14"] -> .civ-diplo-basket-overlay; stop before submit',
  liveActions: false,
};
console.log(JSON.stringify(result, null, 2));
if (!candidateAvailable) process.exitCode = 2;


