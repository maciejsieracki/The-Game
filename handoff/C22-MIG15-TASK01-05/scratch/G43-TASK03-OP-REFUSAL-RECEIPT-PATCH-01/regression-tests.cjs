'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = __dirname;
const frozen = path.join(root, 'frozen-copy/gra/src/main.ts');
const after = path.join(root, 'after-copy/gra/src/main.ts');
const patch = path.join(root, 'refusal-receipt.patch');
const beforeText = fs.readFileSync(frozen, 'utf8');
const afterText = fs.readFileSync(after, 'utf8');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const before = fs.readFileSync(frozen);

assert.equal(before.length, 3118332, 'frozen main.ts size');
assert.equal(hash(before), '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7', 'frozen main.ts SHA-256');
assert.match(beforeText, /truceEndTickPair\(ports, ids\[i\]!, ids\[j\]!, turn\);/);
assert.match(beforeText, /for \(const aiId of aiIds\) truceEndTickPair\(ports, humanId, aiId, turn\);/);
assert.doesNotMatch(beforeText, /function recordTruceOfferReceipt/);
assert.doesNotMatch(beforeText, /truce-offer-receipt-/);

assert.doesNotMatch(afterText, /truceEndTickPair\(ports, ids\[i\]!, ids\[j\]!, turn\);/);
assert.match(afterText, /tickTrucePairAndRecordOfferExpiry\(ports, ids\[i\]!, ids\[j\]!\);/);
assert.match(afterText, /tickTrucePairAndRecordOfferExpiry\(ports, humanId, aiId\);/);
assert.match(afterText, /truceEndOfferExpired\(priorOffer\.turn, turn\)/);
assert.match(afterText, /recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/);
assert.match(afterText, /if \(truceOffer\?\.inboxId === p\.id\)[\s\S]{0,180}recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\)/);
assert.match(afterText, /const relation = getDiploRelation\(fromOwnerId, toOwnerId\);/);
assert.match(afterText, /Wygasniecie.*stan relacji: \$\{relation\.status\}/);
assert.match(afterText, /Oferta \$\{inboxId\}: \$\{ownerDiploLabel\(fromOwnerId\)\} -> \$\{ownerDiploLabel\(toOwnerId\)\}/);
assert.match(afterText, /truce-offer-receipt-\$\{cause\}-\$\{inboxId\}/);
assert.doesNotMatch(afterText.slice(afterText.indexOf('function recordTruceOfferReceipt'), afterText.indexOf('function clearTruceEndOffer')), /termsAmount|termsCurrency|reason:/);

const diffPaths = [...fs.readFileSync(patch, 'utf8').matchAll(/^(?:---|\+\+\+) [ab]\/([^\t\r\n]+)/gm)].map(match => match[1]);
assert.ok(diffPaths.length >= 2 && diffPaths.every(name => name === 'gra/src/main.ts'), 'only the main.ts source overlap is patched');
const check = spawnSync('git', ['apply', '--check', patch], { cwd: path.join(root, 'frozen-copy'), encoding: 'utf8' });
assert.equal(check.status, 0, `git apply --check failed: ${check.stderr || check.stdout}`);

process.stdout.write(JSON.stringify({ result: 'BEFORE_AFTER_REGRESSION_PASS', sourceFiles: ['gra/src/main.ts'], gitApplyCheck: 'PASS', changedBytes: fs.statSync(after).size, browserUsed: false, productChanged: false }, null, 2) + '\n');
