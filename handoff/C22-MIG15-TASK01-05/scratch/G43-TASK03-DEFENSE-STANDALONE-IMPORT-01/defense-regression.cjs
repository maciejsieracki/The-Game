'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = __dirname;
const opDir = path.resolve(root, '../G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01');
const task1Dir = path.resolve(root, '../G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const frozen = path.join(root, 'frozen-copy/gra');
const frozenMain = path.join(frozen, 'src/main.ts');
const frozenPeace = path.join(frozen, 'src/game/diplomacy-peace-lock.ts');
const task1Patch = path.join(task1Dir, 'public-offer-identity.patch');
const task3Patch = path.join(root, 'refusal-receipt-standalone.patch');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
const runGit = (args, cwd) => {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  return result.stdout;
};
const runPatch = (cwd, patchFile, check) => {
  const args = ['apply'];
  if (check) args.push('--check');
  const result = spawnSync('git', args, { cwd, input: fs.readFileSync(patchFile), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, `git ${args.join(' ')} (${path.basename(patchFile)}) failed: ${result.stderr || result.stdout}`);
};

const frozenBytes = fs.readFileSync(frozenMain);
assert.equal(frozenBytes.length, 3118332);
assert.equal(sha(frozenBytes), '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
const task1Bytes = fs.readFileSync(task1Patch);
assert.equal(task1Bytes.length, 8660, 'pinned Task01 patch size');
assert.equal(sha(task1Bytes), '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c', 'pinned Task01 patch SHA-256');
const baseText = read(frozenMain);
const afterText = read(path.join(root, 'after-copy/gra/src/main.ts'));
const helperText = read(frozenPeace);
assert.match(helperText, /export function truceEndOfferExpired\(offerTurn: number, currentTurn: number\): boolean \{\s*return Number\.isFinite\(offerTurn\) && currentTurn > offerTurn;/);
const truceEndOfferExpired = (offerTurn, currentTurn) => Number.isFinite(offerTurn) && currentTurn > offerTurn;
assert.equal(truceEndOfferExpired(17, 16), false, 'before deadline remains active');
assert.equal(truceEndOfferExpired(17, 17), false, 'offer does not expire on its own turn');
assert.equal(truceEndOfferExpired(17, 18), true, 'offer expires on following turn');
assert.equal(truceEndOfferExpired(Number.NaN, 18), false, 'invalid turn is not expiry');

assert.doesNotMatch(baseText, /truceEndOfferExpired/);
assert.match(afterText, /import \{ truceEndOfferExpired as truceEndOfferExpiredForReceipt \} from '\.\/game\/diplomacy-peace-lock';/);
assert.match(afterText, /!truceEndOfferExpiredForReceipt\(priorOffer\.turn, turn\)/);
const diffPaths = [...read(task3Patch).matchAll(/^(?:---|\+\+\+) [ab]\/([^\t\r\n]+)/gm)].map(match => match[1]);
assert.ok(diffPaths.length >= 2 && diffPaths.every(name => name === 'gra/src/main.ts'), 'standalone diff changes only main.ts');
assert.equal((afterText.match(/function recordTruceOfferReceipt\(/g) || []).length, 1, 'one receipt writer');
assert.equal((afterText.match(/recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/g) || []).length, 1, 'one expiry receipt call site');
assert.match(afterText, /truceOffer\?\.inboxId === p\.id[\s\S]{0,180}recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\)/);
const recordStart = afterText.indexOf('function recordTruceOfferReceipt(');
const recordEnd = afterText.indexOf('function clearTruceEndOffer(', recordStart);
const record = afterText.slice(recordStart, recordEnd);
assert.match(record, /const relation = getDiploRelation\(fromOwnerId, toOwnerId\);/);
assert.match(record, /truce-offer-receipt-\$\{cause\}-\$\{inboxId\}/);
assert.match(record, /if \(warEventLog\.some\(event => event\.id === eventId\)\) return;/, 'same cause/offer ID cannot emit a duplicate receipt');
assert.match(record, /Odmowa.*Wygasniecie.*stan relacji: \$\{relation\.status\}/);
assert.match(record, /ownerDiploLabel\(fromOwnerId\).*ownerDiploLabel\(toOwnerId\)/s);
assert.doesNotMatch(record, /termsAmount|termsCurrency|termsPayer|reason\b|allWiarygodnoscOwnerIds|aiOwnerCivMap/);

runGit(['init', '-q'], path.join(root, 'frozen-copy'));
runPatch(path.join(root, 'frozen-copy'), task3Patch, true);

function applyOrder(folder, patches) {
  const mainFile = path.join(folder, 'gra/src/main.ts');
  fs.copyFileSync(frozenMain, mainFile);
  fs.copyFileSync(path.join(frozen, 'src/ui/diplomacyPendingHud.ts'), path.join(folder, 'gra/src/ui/diplomacyPendingHud.ts'));
  assert.equal(sha(fs.readFileSync(mainFile)), sha(frozenBytes), 'composition folder starts as fresh cfbe copy');
  runGit(['init', '-q'], folder);
  for (const patchFile of patches) {
    runPatch(folder, patchFile, true);
    runPatch(folder, patchFile, false);
  }
  const combined = fs.readFileSync(mainFile);
  const combinedText = combined.toString('utf8');
  assert.match(combinedText, /truceEndOfferExpired,/);
  assert.match(combinedText, /truceEndOfferExpired as truceEndOfferExpiredForReceipt/);
  assert.equal((combinedText.match(/function recordTruceOfferReceipt\(/g) || []).length, 1, 'combined source contains one receipt writer');
  assert.equal((combinedText.match(/recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/g) || []).length, 1, 'combined source has one expiry receipt call');
  assert.equal((combinedText.match(/recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\)/g) || []).length, 1, 'combined source has one refusal receipt call');
  return { bytes: combined.length, sha256: sha(combined) };
}
const orderTask1ThenTask3 = applyOrder(path.join(root, 'apply-task01-then-task03'), [task1Patch, task3Patch]);
const orderTask3ThenTask1 = applyOrder(path.join(root, 'apply-task03-then-task01'), [task3Patch, task1Patch]);
assert.deepEqual(orderTask1ThenTask3, orderTask3ThenTask1, 'patch orders produce identical combined source');

process.stdout.write(JSON.stringify({ result: 'DEFENSE_REGRESSION_PASS', standaloneImport: 'PASS', bothPatchOrders: 'PASS', exactExpiryBoundary: 'PASS', exactOfferIdentityAndNoLeakage: 'PASS', receiptWriters: 1, duplicateReceiptWriters: 0, combinedBytes: orderTask1ThenTask3.bytes, combinedSha256: orderTask1ThenTask3.sha256, productChanged: false }, null, 2) + '\n');
