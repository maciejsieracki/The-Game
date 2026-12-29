'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const workspace = path.resolve(__dirname, '../..');
const defense = path.join(workspace, 'scratch/G43-TASK03-DEFENSE-STANDALONE-IMPORT-01');
const task3op = path.join(workspace, 'scratch/G43-TASK03-OP-REFUSAL-RECEIPT-PATCH-01');
const task1 = path.join(workspace, 'scratch/G43-TASK01-OP-PUBLIC-OFFER-IDENTITY-PATCH-01');
const correction = path.join(defense, 'refusal-receipt-standalone.patch');
const task1Patch = path.join(task1, 'public-offer-identity.patch');
const frozenMain = path.join(defense, 'frozen-copy/gra/src/main.ts');
const afterMain = path.join(defense, 'after-copy/gra/src/main.ts');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
const git = (args, cwd, input) => execFileSync('git', args, { cwd, input, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: input === undefined ? ['ignore','pipe','pipe'] : ['pipe','pipe','pipe'] });
const pin = (file, bytes, digest) => {
  const data = fs.readFileSync(file);
  assert.equal(data.length, bytes, `size pin: ${file}`);
  assert.equal(sha(data), digest, `SHA-256 pin: ${file}`);
  return data;
};

const inputPins = [
  [path.join(defense, 'defense-regression.cjs'), 6736, '278acb859fb9aa4002991baa7eee4d1929a8fc5b313b2e0fbf14201ce2be77cf'],
  [path.join(defense, 'README.md'), 1605, 'a4e7c659f04dbe016f0fcdbf7ee45ffe92f038dcbc397b30e37140362e487250'],
  [correction, 3459, '769ee78473a208a38eea09fe5a18e950b2754dc2c00a4dbb19f7c6d1d37e6900'],
  [path.join(defense, 'RESULT.md'), 1881, 'fff599a65fc5d5f2501601989d260e0be3e233fa245c0b34195cf04962345939'],
  [path.join(defense, 'SHA256SUMS.txt'), 1654, 'af9695ce0f9ab9c610ee2a4a7fcfe50b38bb7462821da7d07155654a1d0fc2c3'],
  [path.join(task3op, 'refusal-receipt.patch'), 3045, '3a020d9f1dbbe22da7812b4b0ccf5c820d658c362db236e1f97023aec1eae897'],
  [task1Patch, 8660, '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c'],
  [path.join(task1, 'regression-tests.cjs'), 6911, '142c1f94d3b19935310eec4c055eefd599570b253fe28650abb1f168add25123'],
  [path.join(task1, 'SHA256SUMS.txt'), 1253, '96574f5d882493deaf6f6853a782b6e5b514a61241e9683459797faa28a68196'],
];
for (const [file, bytes, digest] of inputPins) pin(file, bytes, digest);
const baseBytes = pin(frozenMain, 3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
pin(afterMain, 3120181, 'bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998');
pin(path.join(defense, 'frozen-copy/gra/src/game/diplomacy-peace-lock.ts'), 18510, 'd200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d');
pin(path.join(task1, 'frozen-copy/gra/src/main.ts'), 3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7');
pin(path.join(task1, 'frozen-copy/gra/src/ui/diplomacyPendingHud.ts'), 3264, '56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81');

const gameRepo = path.join(workspace, 'The-Game');
assert.equal(git(['-C', gameRepo, 'rev-parse', 'cfbe3ae0']).trim(), 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81');
const showFrozen = file => execFileSync('git', ['-C', gameRepo, 'show', `cfbe3ae0:${file}`], { maxBuffer: 8 * 1024 * 1024 });
assert.equal(sha(showFrozen('gra/src/main.ts')), sha(baseBytes), 'main.ts matches frozen cfbe tree');
assert.equal(sha(showFrozen('gra/src/game/diplomacy-peace-lock.ts')), 'd200e2dee64f41cf9aa99086b08c299cc9d2fb4b0513eea31e68e744813ab04d');
assert.equal(sha(showFrozen('gra/src/ui/diplomacyPendingHud.ts')), '56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81');
assert.equal(sha(showFrozen('gra/src/game/diplomacy-peace-lock.ts')), sha(fs.readFileSync(path.join(defense, 'frozen-copy/gra/src/game/diplomacy-peace-lock.ts'))));

const beforeText = baseBytes.toString('utf8');
const afterText = read(afterMain);
const correctionText = fs.readFileSync(correction, 'utf8');
const diffPaths = [...correctionText.matchAll(/^(?:---|\+\+\+) [ab]\/([^\t\r\n]+)/gm)].map(match => match[1]);
assert.ok(diffPaths.length >= 2 && diffPaths.every(file => file === 'gra/src/main.ts'), 'corrected standalone patch changes main.ts only');
assert.equal((correctionText.match(/^@@ /gm) || []).length, 3, 'patch only changes import, expiry wrapper, and refusal receipt hunks');
assert.match(beforeText, /truceEndTickPair,/);
assert.doesNotMatch(beforeText, /truceEndOfferExpiredForReceipt/);
assert.match(afterText, /import \{ truceEndOfferExpired as truceEndOfferExpiredForReceipt \} from '\.\/game\/diplomacy-peace-lock';/);
assert.match(afterText, /truceEndOfferExpiredForReceipt\(priorOffer\.turn, turn\)/);
assert.equal((afterText.match(/truceEndOfferExpiredForReceipt/g) || []).length, 2, 'one alias import and one call; no unresolved alias');
assert.match(correctionText, /truceEndOfferExpired as truceEndOfferExpiredForReceipt/);
assert.match(beforeText, /truceEndTickPair\(ports, ids\[i\]!, ids\[j\]!, turn\);/);
assert.match(afterText, /tickTrucePairAndRecordOfferExpiry\(ports, ids\[i\]!, ids\[j\]!\);/);
assert.match(beforeText, /for \(const aiId of aiIds\) truceEndTickPair\(ports, humanId, aiId, turn\);/);
assert.match(afterText, /for \(const aiId of aiIds\) tickTrucePairAndRecordOfferExpiry\(ports, humanId, aiId\);/);
const expiryStart = afterText.indexOf('function tickTrucePairAndRecordOfferExpiry(');
const writerStart = afterText.indexOf('function recordTruceOfferReceipt(', expiryStart);
const clearStart = afterText.indexOf('function clearTruceEndOffer(', writerStart);
const expiryBody = afterText.slice(expiryStart, writerStart);
const writer = afterText.slice(writerStart, clearStart);
assert.ok(expiryStart >= 0 && writerStart > expiryStart && clearStart > writerStart);
assert.match(expiryBody, /truceEndTickPair\(ports, a, b, turn\);/);
assert.ok(expiryBody.indexOf('truceEndTickPair(ports, a, b, turn)') < expiryBody.indexOf('recordTruceOfferReceipt('), 'expiry receipt follows actual tick');
assert.match(expiryBody, /!truceEndOfferExpiredForReceipt\(priorOffer\.turn, turn\)/);
assert.match(expiryBody, /liveOffer\?\.inboxId === priorOffer\.inboxId\) return;/, 'still-live offer blocks expiry receipt');
assert.match(expiryBody, /recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/);
const refusal = afterText.slice(afterText.indexOf("if (p.cmdType === 'zaproponuj_pokoj' && isTruceEndInbox)"));
assert.match(refusal, /truceEndToWar\(ME\(\), p\.ownerId\);\s*if \(truceOffer\?\.inboxId === p\.id\)\s*\{\s*recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\);/);
assert.equal((afterText.match(/function recordTruceOfferReceipt\(/g) || []).length, 1, 'one receipt writer');
assert.equal((afterText.match(/recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/g) || []).length, 1);
assert.equal((afterText.match(/recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\)/g) || []).length, 1);
assert.match(writer, /const relation = getDiploRelation\(fromOwnerId, toOwnerId\);/);
assert.match(writer, /truce-offer-receipt-\$\{cause\}-\$\{inboxId\}/);
assert.match(writer, /if \(warEventLog\.some\(event => event\.id === eventId\)\) return;/, 'deduplication by cause and offer ID');
assert.match(writer, /Oferta \$\{inboxId\}: \$\{ownerDiploLabel\(fromOwnerId\)\} -> \$\{ownerDiploLabel\(toOwnerId\)\}/);
assert.match(writer, /Odmowa.*Wygasniecie.*turn.*relation\.status/s);
assert.match(writer, /turnCreated: turn/);
assert.doesNotMatch(writer, /termsAmount|termsCurrency|termsPayer|reason\b|civName|allWiarygodnoscOwnerIds|aiOwnerCivMap/);

const helper = read(path.join(defense, 'frozen-copy/gra/src/game/diplomacy-peace-lock.ts'));
assert.match(helper, /export function truceEndOfferExpired\(offerTurn: number, currentTurn: number\): boolean \{\s*return Number\.isFinite\(offerTurn\) && currentTurn > offerTurn;/);
const expired = (offerTurn, currentTurn) => Number.isFinite(offerTurn) && currentTurn > offerTurn;
assert.equal(expired(20, 19), false);
assert.equal(expired(20, 20), false);
assert.equal(expired(20, 21), true);
assert.equal(expired(Number.NaN, 21), false);

function applyOrder(parent, order) {
  const folder = path.join(parent, order);
  const mainPath = path.join(folder, 'gra/src/main.ts');
  const uiPath = path.join(folder, 'gra/src/ui/diplomacyPendingHud.ts');
  fs.mkdirSync(path.dirname(mainPath), { recursive: true });
  fs.mkdirSync(path.dirname(uiPath), { recursive: true });
  fs.writeFileSync(mainPath, baseBytes);
  fs.writeFileSync(uiPath, showFrozen('gra/src/ui/diplomacyPendingHud.ts'));
  execFileSync('git', ['init', '-q'], { cwd: folder, stdio: 'ignore' });
  const patches = order === 'task1-task3' ? [task1Patch, correction] : [correction, task1Patch];
  for (const patchFile of patches) {
    execFileSync('git', ['apply', '--check'], { cwd: folder, input: fs.readFileSync(patchFile), stdio: ['pipe', 'pipe', 'pipe'] });
    execFileSync('git', ['apply'], { cwd: folder, input: fs.readFileSync(patchFile), stdio: ['pipe', 'pipe', 'pipe'] });
  }
  const bytes = fs.readFileSync(mainPath);
  const combined = bytes.toString('utf8');
  assert.match(combined, /truceEndOfferExpired,/);
  assert.match(combined, /truceEndOfferExpired as truceEndOfferExpiredForReceipt/);
  assert.equal((combined.match(/function recordTruceOfferReceipt\(/g) || []).length, 1);
  assert.equal((combined.match(/recordTruceOfferReceipt\(priorOffer\.inboxId, priorOffer\.fromOwnerId, priorOffer\.toOwnerId, 'expiry'\)/g) || []).length, 1);
  assert.equal((combined.match(/recordTruceOfferReceipt\(truceOffer\.inboxId, truceOffer\.fromOwnerId, truceOffer\.toOwnerId, 'refusal'\)/g) || []).length, 1);
  return { bytes: bytes.length, sha256: sha(bytes) };
}
const temp = fs.mkdtempSync(path.join(__dirname, '_patch-orders-'));
let first;
let second;
try {
  first = applyOrder(temp, 'task1-task3');
  second = applyOrder(temp, 'task3-task1');
} finally {
  const resolved = path.resolve(temp);
  assert.ok(resolved.startsWith(path.resolve(__dirname) + path.sep));
  fs.rmSync(resolved, { recursive: true, force: true });
}
assert.deepEqual(first, second, 'both separate patch orders produce byte-identical source');
assert.deepEqual(first, { bytes: 3180109, sha256: '0bb4ae34f9c752ed8fd720059d3575ece36d7a097a7eb8c183ac32d6b9dae113' });

process.stdout.write(JSON.stringify({ result: 'PASS_INDEPENDENT_IMPORT_AND_COMPOSITION_CHECKS', checks: ['corrected-expiry-import-resolves', 'task1-patch-exact-pin-9403', 'both-application-orders-on-fresh-cfbe-copies', 'unchanged-tick-and-refusal-transition-calls', 'one-deduplicated-receipt-writer', 'expiry-next-turn-boundary', 'exact-offer-id-parties-current-turn-cause-post-state', 'no-offer-terms-or-third-party-leakage'], standaloneImport: 'RESOLVED', orders: ['TASK01_THEN_TASK03', 'TASK03_THEN_TASK01'], combinedBytes: first.bytes, combinedSha256: first.sha256, productApplied: false, productRuntimeUsed: false }, null, 2) + '\n');
