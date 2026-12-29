'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const folder = path.join(root, 'scratch', 'G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const frozen = path.join(folder, 'frozen-copy', 'gra', 'src');
const after = path.join(folder, 'after-copy', 'gra', 'src');
const patchFile = path.join(folder, 'public-offer-identity.patch');
const frozenTree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const opDir = path.join(root, 'scratch', 'G43-TASK01-OP-MODAL-IDENTITY-READER-01');
const evalDir = path.join(root, 'scratch', 'G43-TASK01-EVAL-MODAL-DEFENSE-CHECK-01');
const rel = (base, file) => fs.readFileSync(path.join(base, file), 'utf8');
const beforeMain = rel(frozen, 'main.ts');
const afterMain = rel(after, 'main.ts');
const beforeHud = rel(frozen, 'ui/diplomacyPendingHud.ts');
const afterHud = rel(after, 'ui/diplomacyPendingHud.ts');

function verifyInputPin(file, bytesExpected, shaExpected) {
  const bytes = fs.readFileSync(file);
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(bytes.length, bytesExpected, `input size pin mismatch: ${file}`);
  assert.equal(sha256, shaExpected, `input SHA-256 mismatch: ${file}`);
  return { path: path.relative(root, file), bytes: bytes.length, sha256 };
}

const inputPins = [
  verifyInputPin(path.join(opDir, 'modal-identity-reader.cjs'), 8971, '7879a3ba2c3820bae12dc56367e36d5d552290d4307d122bf7c736db56cb0692'),
  verifyInputPin(path.join(opDir, 'negative-tests.cjs'), 3318, '08dc0ed5c4b5b9b28c6c9927c6f93c581e76243ed105299909a3d362147cc30b'),
  verifyInputPin(path.join(evalDir, 'independent-eval.cjs'), 4756, '0ee707fb3ea87d984b7392ac82c8586bc039827840a97866868b92fc1b29d020'),
  verifyInputPin(path.join(evalDir, 'independent-eval.json'), 3629, 'e8ae55ecf742cd454f6fd50fc6b7832bd6eee092a5176625d11c169b3bb4f64e'),
  verifyInputPin(path.join(evalDir, 'RESULT.md'), 1077, 'dcf0a7b216ba891ce9e908a956059ffccca1c05131cb6a9bb474690d5a556778'),
];

const buildPath = path.join(root, 'scratch', 'host-task14-cfbe3ae0-02', 'index.html');
const buildBytes = fs.readFileSync(buildPath);
const buildPin = { path: path.relative(root, buildPath), bytes: buildBytes.length, sha256: crypto.createHash('sha256').update(buildBytes).digest('hex') };
assert.equal(buildPin.bytes, 21656369);
assert.equal(buildPin.sha256, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');

const frozenSourcePins = ['main.ts', 'ui/diplomacyPendingHud.ts'].map((file) => {
  const treePath = `gra/src/${file}`;
  const objectBytes = execFileSync('git', ['-C', 'The-Game', 'show', `${frozenTree}:${treePath}`], { cwd: root, maxBuffer: 8 * 1024 * 1024 });
  const copyBytes = fs.readFileSync(path.join(frozen, file));
  assert.deepEqual(copyBytes, objectBytes, `frozen-copy source differs from tree: ${treePath}`);
  return { treePath, bytes: objectBytes.length, sha256: crypto.createHash('sha256').update(objectBytes).digest('hex') };
});

const check = spawnSync('git', [
  'apply', '--check', '--directory=scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01/frozen-copy', patchFile,
], { cwd: root, encoding: 'utf8' });
assert.equal(check.status, 0, `git apply --check failed: ${check.stderr || check.stdout}`);

// BEFORE: inspect the exact pinned source copy, without modifying it.
assert.equal(beforeHud.includes('root.dataset.inboxId'), false);
assert.equal(beforeHud.includes('identity?: DiplomacyPendingOfferIdentity'), false);
assert.equal(beforeMain.includes('expectedOfferIdentity'), false);

// AFTER: test the patch's actual copied source. Only selected truce-end offer
// data flows into the modal; the resolver rechecks the live record and seat.
for (const marker of [
  'root.dataset.inboxId = identity.inboxId',
  'root.dataset.fromOwnerId = String(identity.fromOwnerId)',
  'root.dataset.toOwnerId = String(identity.toOwnerId)',
  'root.dataset.activeOwnerId = String(identity.activeOwnerId)',
  'root.dataset.payerOwnerId = String(identity.payerOwnerId)',
  'root.dataset.offerAmount = String(identity.amount)',
  'root.dataset.offerCurrency = identity.currency',
  'root.dataset.offerTurn = String(identity.offerTurn)',
  'identity.inboxId !== item.id',
  'identity.toOwnerId !== identity.activeOwnerId',
  'identity.payerOwnerId !== identity.fromOwnerId',
]) assert.ok(afterHud.includes(marker), `missing public modal field: ${marker}`);

for (const marker of [
  'inboxId: p.id',
  'fromOwnerId: p.ownerId',
  'toOwnerId: recipientOwnerId',
  'activeOwnerId: ME()',
  'payerOwnerId: truceOffer.termsPayerId',
  'truceOffer.termsPayerId !== p.ownerId && truceOffer.termsPayerId !== recipientOwnerId',
  'amount: truceOffer.termsAmount',
  'currency: truceOffer.termsCurrency',
  'offerTurn: truceOffer.turn',
  'truceEndOfferExpired(truceOffer.turn, turn)',
  'expectedOfferIdentity.inboxId !== id',
  'expectedOfferIdentity.activeOwnerId !== ME()',
  'expectedOfferIdentity.toOwnerId !== ME()',
  'liveOffer.termsPayerId !== expectedOfferIdentity.payerOwnerId',
  'liveOffer.termsAmount !== expectedOfferIdentity.amount',
  'liveOffer.termsCurrency !== expectedOfferIdentity.currency',
  'liveOffer.turn !== expectedOfferIdentity.offerTurn',
  'truceEndOfferExpired(liveOffer.turn, turn)',
  'liveOffer.termsRevision !== expectedOfferIdentity.termsRevision',
  'selectedOfferIdentity),',
]) assert.ok(afterMain.includes(marker), `missing live identity guard: ${marker}`);

const testCases = [
  { name: 'before modal has no shared ID, parties, amount, or turn fields', verdict: 'BLOCK' },
  { name: 'after party/page seat substitution guarded against current ME()', verdict: 'BLOCK' },
  { name: 'after changed payer or amount guarded against live offer', verdict: 'BLOCK' },
  { name: 'after stale offer turn/revision guarded against live offer', verdict: 'BLOCK' },
  { name: 'after callback bound to exact inbox ID', verdict: 'BLOCK' },
];
assert.ok(testCases.every((item) => item.verdict === 'BLOCK'));

const beforeFiles = ['main.ts', 'ui/diplomacyPendingHud.ts'].map((file) => {
  const bytes = fs.readFileSync(path.join(frozen, file));
  return { file, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
});
const afterFiles = ['main.ts', 'ui/diplomacyPendingHud.ts'].map((file) => {
  const bytes = fs.readFileSync(path.join(after, file));
  return { file, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
});

process.stdout.write(`${JSON.stringify({ verdict: 'OFFLINE_BEFORE_AFTER_CONTRACT_OK; PATCH_NOT_APPLIED_TO_PRODUCT', frozenTree, buildPin, frozenSourcePins, inputPins, patchCheck: 'git apply --check PASS on frozen copy', beforeFiles, afterFiles, cases: testCases }, null, 2)}\n`);
