'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const opDir = path.resolve(__dirname, '../G43-TASK03-OP-EXPIRY-HOST-ENTRY-01');
const { checkObservation } = require(path.join(opDir, 'runner.cjs'));
let n = 0;
function test(name, fn) { fn(); n++; process.stdout.write(`PASS ${name}\n`); }
function pin(file, size, hash) {
  const data = fs.readFileSync(file);
  assert.equal(data.length, size, `${path.basename(file)} bytes`);
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'), hash, `${path.basename(file)} SHA-256`);
}
test('all six OP artifact byte/hash pins', () => {
  pin(path.join(opDir, 'runner.cjs'), 8929, '95fd2cf7738acabffc0ead4de0676553cc0e4a449b033983b5a7e35ebf2d530b');
  pin(path.join(opDir, 'test-runner.cjs'), 1735, 'c9d4fb6ed489807a03160ec765a5448b7afe26bb116bf50d194046ae6178a36d');
  pin(path.join(opDir, 'package.json'), 241, '08c168f2a0247aabe185aaaafe82a517ddd57ef2f16a0fb1c34520a45db62dfc');
  pin(path.join(opDir, 'README.md'), 2474, 'd70d3b8f5f4eaaa499080c73e5c521c64244bb87df3c8e3fef7a51aaf5b22364');
  pin(path.join(opDir, 'RESULT.md'), 2730, 'ac3763b485b89db086aa3253a862b018cc7b95e0193e0546480f78a20b3fee8a');
  pin(path.join(opDir, 'SHA256SUMS.txt'), 457, 'ecad478eac0f2bde463b02d518c3748c8da6dbfd4e3c396b3fdda0824d67e24d');
});
test('frozen build, TASK02 runner/package, pinned reader, and EVAL report integrations', () => {
  const base = path.resolve(__dirname, '..');
  pin(path.join(base, 'host-task14-cfbe3ae0-02/index.html'), 21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
  pin(path.join(base, 'host-task14-cfbe3ae0-02/audio-pack-1.js'), 39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d');
  pin(path.join(base, 'host-task14-cfbe3ae0-02/audio-pack-2.js'), 39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0');
  pin(path.join(base, 'host-task14-cfbe3ae0-02/audio-pack-3.js'), 11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb');
  pin(path.join(base, 'MIG15-CFBE/TASK02/runner.cjs'), 14653, '43da1948bacc91db4a570c60d39246ba78c1d6ab2c6073128ac99a63835bc57a');
  pin(path.join(base, 'MIG15-CFBE/TASK02/package.json'), 264, 'afd31e1f2c320799d473f34bb8383a615c163414cbc27b4573bfdb0372d3dc3f');
  const pkg = JSON.parse(fs.readFileSync(path.join(base, 'MIG15-CFBE/TASK02/package.json'), 'utf8'));
  assert.equal(pkg.dependencies['playwright-core'], '1.56.1');
  pin(path.join(base, 'G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs'), 4316, 'ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0');
  pin(path.join(base, 'G43-TASK03-EVAL-TURN-GUARD-CHECK-01/pinned-report-seq9126.md'), 3642, '23a3cc845b11417087da40875c55b2a7d8597223f26cece9acf1e0ea30f8e20d');
});
test('frozen visible offer template uses the reader selector and public identity fields', () => {
  const base = path.resolve(__dirname, '..');
  const source = fs.readFileSync(path.join(base, 'G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/frozen-diplomacyAudience.ts'), 'utf8');
  const build = fs.readFileSync(path.join(base, 'host-task14-cfbe3ae0-02/index.html'), 'utf8');
  for (const token of ['da-card them', 'da-col-negot', 'data-negot-id', 'da-meta']) {
    assert.ok(source.includes(token), `frozen TS template includes ${token}`);
    assert.ok(build.includes(token), `pinned build includes ${token}`);
  }
  assert.match(fs.readFileSync(path.join(base, 'G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs'), 'utf8'), /querySelectorAll\('\.da-col-negot \.da-negot\.incoming\[data-negot-id\]'\)/);
});test('missing requested ID and missing visible offer block', () => {
  assert.equal(checkObservation('expiry', '', { status: 'READY', turn: 8, offers: [] }).status, 'BLOCK');
  assert.equal(checkObservation('refusal', 'id-1', { status: 'READY', turn: 8, offers: [] }).status, 'BLOCK');
});
test('exact visible offer ID is required; mismatch/duplicate block', () => {
  assert.equal(checkObservation('refusal', 'id-1', { status: 'READY', turn: 8, offers: [{ id: 'id-2' }] }).status, 'BLOCK');
  assert.equal(checkObservation('expiry', 'id-1', { status: 'READY', turn: 8, offers: [{ id: 'id-1' }, { id: 'id-1' }] }).status, 'BLOCK');
});
test('refusal and expiry paths remain distinct observation labels and do not claim PASS', () => {
  const snapshot = { status: 'READY', turn: 8, offers: [{ id: 'id-1' }] };
  const refusal = checkObservation('refusal', 'id-1', snapshot);
  const expiry = checkObservation('expiry', 'id-1', snapshot);
  assert.equal(refusal.status, 'OBSERVED_ONLY'); assert.equal(refusal.mode, 'refusal');
  assert.equal(expiry.status, 'OBSERVED_ONLY'); assert.equal(expiry.mode, 'expiry');
  assert.notEqual(refusal.mode, expiry.mode);
});
test('war-return is a separate read label; optional war text does not imply a transition', () => {
  const result = checkObservation('war-return', 'id-1', { status: 'READY', turn: 8, offers: [{ id: 'id-1' }] });
  assert.equal(result.status, 'OBSERVED_ONLY'); assert.equal(result.mode, 'war-return');
  assert.equal(result.warText, ''); assert.match(result.note, /not a host pass/i);
});
test('reader failure and unsupported path block', () => {
  assert.equal(checkObservation('refusal', 'id-1', null).status, 'BLOCK');
  assert.equal(checkObservation('unrecognized', 'id-1', { status: 'READY', turn: 8, offers: [{ id: 'id-1' }] }).status, 'BLOCK');
});
test('adapter and documentation declare read-only behavior and no action execution', () => {
  const src = fs.readFileSync(path.join(opDir, 'runner.cjs'), 'utf8');
  const readme = fs.readFileSync(path.join(opDir, 'README.md'), 'utf8');
  assert.match(src, /connectOverCDP/); assert.match(src, /page\.evaluate\(reader\.readPublicState\)/);
  assert.doesNotMatch(src, /\.click\s*\(|\.goto\s*\(|\.reload\s*\(/);
  assert.match(readme, /does not click, send, change turns, navigate, mutate the product/i);
  assert.match(readme, /does not trigger those transitions/i);
});
test('host mode checks pre-existing host prerequisites and records diagnostic screenshot on an attached-page BLOCK', () => {
  const src = fs.readFileSync(path.join(opDir, 'runner.cjs'), 'utf8');
  assert.match(src, /CFBE_HOST_FLOCK_HELD/); assert.match(src, /CFBE_CDP_ENDPOINT/);
  assert.match(src, /chromium\.connectOverCDP/);
  assert.match(src, /page\.screenshot\(\{ path: path\.join\(out, 'diagnostic\.png'/);
  assert.match(src, /status: 'BLOCK'.*hostPass: false/s);
  assert.match(src, /hostPass: false/);
});
test('no runtime host command or browser was invoked by this offline evaluation', () => {
  assert.equal(process.env.CFBE_CDP_ENDPOINT, undefined);
  assert.equal(process.env.CFBE_HOST_FLOCK_HELD, undefined);
  assert.equal(fs.existsSync(path.join(opDir, 'runs')), false, 'no OP runtime receipt directory created');
});
process.stdout.write(`G43_EXPIRY_ENTRY_EVAL_OK ${n}; exact pins, synthetic observations, static read-only/diagnostic checks; hostPass=false\n`);

