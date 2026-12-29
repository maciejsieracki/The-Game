'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const workspace = path.resolve(__dirname, '../..');
const task3 = path.join(workspace, 'scratch/G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01');
const task1 = path.join(workspace, 'scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const frozenMain = path.join(task3, 'frozen-copy/gra/src/main.ts');
const after3 = path.join(task3, 'after-copy/gra/src/main.ts');
const patch3 = path.join(task3, 'refusal-receipt.patch');
const patch1 = path.join(task1, 'public-offer-identity.patch');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
const runGit = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 });
const pin = (file, bytes, digest) => {
  const data = fs.readFileSync(file);
  assert.equal(data.length, bytes, `size pin: ${file}`);
  assert.equal(sha(data), digest, `SHA-256 pin: ${file}`);
  return data;
};

const inputPins = [
  [path.join(task3, 'README.md'), 1841, '86daf492f55049696e7e56e313ca063cad38bb2c134cadac8005a19ab916195a'],
  [path.join(task3, 'RESULT.md'), 1801, '6717a49f0e996a6fb6476ad5aeb7b84641706aa50e24d105a0a9ec66b9c1889e'],
  [path.join(task3, 'SHA256SUMS.txt'), 868, '105ab59c461e37f73b27d2777169923f91aa97021a6e8df88bd0bd7e925cfef6'],
  [patch3, 3045, '3a020d9f1dbbe22da7812b4b0ccf5c820d658c362db236e1f97023aec1eae897'],
  [path.join(task3, 'regression-tests.cjs'), 3065, '1f0dbc4b6c06bbf88153b65f2ba11edad6b1e599b3b400a6ff5d18a10f8316d6'],
  [patch1, 8660, '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c'],
  [path.join(task1, 'SHA256SUMS.txt'), 1253, '96574f5d882493deaf6f6853a782b6e5b514a61241e9683459797faa28a68196'],
  [path.join(task1, 'regression-tests.cjs'), 6911, '142c1f94d3b19935310eec4c055eefd599570b253fe28650abb1f168add25123'],
];
for (const [file, bytes, digest] of inputPins) pin(file, bytes, digest);
pin(frozenMain, 3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
pin(after3, 3120069, '3c8933f2f16532c6dfca9aac7e0924db214cf41d33d510cdb1d718e966a9e310');
pin(path.join(task1, 'frozen-copy/gra/src/main.ts'), 3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
pin(path.join(task1, 'frozen-copy/gra/src/ui/diplomacyPendingHud.ts'), 3264, '56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81');
pin(path.join(task1, 'after-copy/gra/src/main.ts'), 3121456, '318b9e0882ad1b2813b0c40a821f15e5d17e5ee5b7fd4aee90c1b62e7e7f368f');

const tree = runGit(['-C', path.join(workspace, 'The-Game'), 'rev-parse', 'cfbe3ae0']).trim();
assert.equal(tree, 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81', 'frozen source tree');
const mainBlob = runGit(['-C', path.join(workspace, 'The-Game'), 'rev-parse', 'cfbe3ae0:gra/src/main.ts']).trim();
assert.equal(mainBlob, 'f12b03f9613eb4487666a18c196b63fa9589b14c', 'frozen main.ts Git blob');
const frozenMainFromGit = execFileSync('git', ['-C', path.join(workspace, 'The-Game'), 'show', 'cfbe3ae0:gra/src/main.ts'], { maxBuffer: 8 * 1024 * 1024 });
assert.equal(sha(frozenMainFromGit), '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7', 'OP base bytes equal cfbe3ae0 source');
const peaceSource = execFileSync('git', ['-C', path.join(workspace, 'The-Game'), 'show', 'cfbe3ae0:gra/src/game/diplomacy-peace-lock.ts']);
assert.equal(peaceSource.length, 18510, 'frozen expiry helper size');
assert.equal(sha(peaceSource), 'd200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d', 'frozen expiry helper SHA-256');
const peaceText = peaceSource.toString('utf8');
assert.match(peaceText, /export function truceEndOfferExpired\(offerTurn: number, currentTurn: number\): boolean \{\s*return Number\.isFinite\(offerTurn\) && currentTurn > offerTurn;/);
const expired = (offerTurn, currentTurn) => Number.isFinite(offerTurn) && currentTurn > offerTurn;
assert.equal(expired(17, 17), false, 'offer does not expire on its own turn');
assert.equal(expired(17, 18), true, 'offer expires on the following turn');
assert.equal(expired(17, 16), false, 'offer is not expired before boundary');
assert.equal(expired(Number.NaN, 18), false, 'invalid offer turn does not count as expiry');

const base3 = read(frozenMain);
const standalone3 = read(after3);
assert.doesNotMatch(base3, /truceEndOfferExpired/);
assert.match(standalone3, /!truceEndOfferExpired\(priorOffer\.turn, turn\)/);
const importBlock = base3.match(/import \{[\s\S]*?\} from '\.\/game\/diplomacy-peace-lock';/)[0];
assert.doesNotMatch(importBlock, /truceEndOfferExpired/, 'Task03 patch alone leaves helper unimported');
const task1After = read(path.join(task1, 'after-copy/gra/src/main.ts'));
assert.match(task1After, /truceEndOfferExpired,/);

const recordStart = standalone3.indexOf('function recordTruceOfferReceipt(');
const recordEnd = standalone3.indexOf('function clearTruceEndOffer(', recordStart);
const record = standalone3.slice(recordStart, recordEnd);
assert.ok(recordStart >= 0 && recordEnd > recordStart, 'receipt function found');
assert.match(record, /const relation = getDiploRelation\(fromOwnerId, toOwnerId\);/);
assert.match(record, /id: eventId/);
assert.match(record, /ownerDiploLabel\(fromOwnerId\).*ownerDiploLabel\(toOwnerId\)/s);
assert.match(record, /Odmowa.*Wygasniecie.*turn.*relation\.status/s);
assert.match(record, /turnCreated: turn/);
assert.doesNotMatch(record, /termsAmount|termsCurrency|termsPayer|reason\b|civName|allWiarygodnoscOwnerIds|aiOwnerCivMap/);
assert.match(standalone3, /truceEndToWar\(ME\(\), p\.ownerId\);\s*if \(truceOffer\?\.inboxId === p\.id\)\s*\{\s*recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\);/);
const expiryStart = standalone3.indexOf('function tickTrucePairAndRecordOfferExpiry(');
const expiryEnd = standalone3.indexOf('\n    function recordTruceOfferReceipt(', expiryStart);
const expiryWrapper = standalone3.slice(expiryStart, expiryEnd);
assert.ok(expiryStart >= 0 && expiryEnd > expiryStart, 'expiry wrapper found');
assert.ok(expiryWrapper.indexOf('truceEndTickPair(ports, a, b, turn)') < expiryWrapper.indexOf('recordTruceOfferReceipt('), 'expiry receipt follows actual tick');
assert.match(expiryWrapper, /liveOffer\?\.inboxId === priorOffer\.inboxId\) return;/, 'same still-live offer blocks expiry receipt');
assert.match(expiryWrapper, /recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/);

const diff3 = read(patch3);
const diff1 = read(patch1);
const diffPaths = patch => [...patch.matchAll(/^(?:---|\+\+\+) [ab]\/([^\t\r\n]+)/gm)].map(m => m[1]);
assert.ok(diffPaths(diff3).length >= 2 && diffPaths(diff3).every(p => p === 'gra/src/main.ts'), 'Task03 patch only changes main.ts');
assert.ok(diffPaths(diff1).includes('gra/src/main.ts') && diffPaths(diff1).includes('gra/src/ui/diplomacyPendingHud.ts'), 'Task01 changed paths recorded');

function collisionSequence(order) {
  const temp = fs.mkdtempSync(path.join(__dirname, '_apply-check-'));
  try {
    const root = path.resolve(temp);
    assert.ok(root.startsWith(path.resolve(__dirname) + path.sep), 'temporary patch copy stays inside EVAL folder');
    const mainPath = path.join(root, 'gra/src/main.ts');
    const hudPath = path.join(root, 'gra/src/ui/diplomacyPendingHud.ts');
    fs.mkdirSync(path.dirname(mainPath), { recursive: true });
    fs.mkdirSync(path.dirname(hudPath), { recursive: true });
    fs.copyFileSync(frozenMain, mainPath);
    fs.copyFileSync(path.join(task1, 'frozen-copy/gra/src/ui/diplomacyPendingHud.ts'), hudPath);
    runGit(['init', '-q'], root);
    const files = order === 'task1-task3' ? [patch1, patch3] : [patch3, patch1];
    for (const patchFile of files) {
      runGit(['apply', '--check', patchFile], root);
      runGit(['apply', patchFile], root);
    }
    const combined = fs.readFileSync(mainPath);
    assert.match(combined.toString('utf8'), /truceEndOfferExpired,/);
    assert.match(combined.toString('utf8'), /recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/);
    return { bytes: combined.length, sha256: sha(combined) };
  } finally {
    const resolved = path.resolve(temp);
    assert.ok(resolved.startsWith(path.resolve(__dirname) + path.sep), 'cleanup target stays inside EVAL folder');
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}
const order1 = collisionSequence('task1-task3');
const order2 = collisionSequence('task3-task1');
assert.deepEqual(order1, order2, 'separate patches compose identically in either order');

process.stdout.write(JSON.stringify({ result: 'PASS_INDEPENDENT_SOURCE_CHECKS_WITH_STANDALONE_IMPORT_NOTE', checks: ['seq9437-9441-pins', 'seq9399-9404-task01-pins', 'cfbe3ae0-frozen-main-blob', 'expiry-same-turn-fails-next-turn-expires', 'refusal-exact-inbox-id-after-truce-end', 'expiry-receipt-after-real-tick-and-clear', 'actual-parties-current-turn-cause-post-operation-status', 'no-offer-terms-or-third-party-fields', 'task01-task03-separate-patches-compose-both-orders'], standaloneTask03MissingImport: true, combinedSourceBytes: order1.bytes, combinedSourceSha256: order1.sha256, productApplied: false, productRuntimeUsed: false }, null, 2) + '\n');
