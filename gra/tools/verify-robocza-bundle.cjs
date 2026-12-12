'use strict';
/** Weryfikuje gra-robocza/Gra-ROBOCZA.html vs ROBOCZA-MANIFEST.json */
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const directory = process.argv[3] || path.join(root, 'gra-robocza');
const htmlPath = path.join(directory, 'Gra-ROBOCZA.html');
const manifestPath = path.join(directory, 'ROBOCZA-MANIFEST.json');
const marker = process.argv[2] || '';

if (!fs.existsSync(htmlPath)) {
  console.error('FAIL: brak', htmlPath);
  process.exit(1);
}

const buf = fs.readFileSync(htmlPath);
const md5 = crypto.createHash('md5').update(buf).digest('hex');
const text = buf.toString('utf8');
const lines = text.split(/\r?\n/).length;
const stampMatch = text.match(/title="md5=([a-f0-9]+)"/);
const stampMd5 = stampMatch ? stampMatch[1] : null;

let manifestMd5 = null;
if (fs.existsSync(manifestPath)) {
  try {
    manifestMd5 = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).md5;
  } catch (_) { /* ignore */ }
}

function verifyGitCandidate(buf, mf) {
  const assert = require('node:assert/strict');
  const hash = (bytes, alg) => crypto.createHash(alg).update(bytes).digest('hex');
  const text = buf.toString('utf8');
  assert.equal(mf.schema, 'hutnictwo-git-rc1');
  assert(!text.includes('CIV-BUILD-STAMP-PENDING'), 'PENDING');
  assert(!text.includes('__dealsLiveDebug'), 'test diagnostics');
  const blocks = text.match(/<!-- CIV-BUILD-STAMP -->[\s\S]*?<!-- \/CIV-BUILD-STAMP -->\n/g) || [];
  assert.equal(blocks.length, 1, 'single stamp');
  const label = mf.buildStamp + ' PL · MD5 przed stemplem ' + mf.preStamp.md5.slice(0, 12);
  assert(blocks[0].includes('title="MD5 przed stemplem: ' + mf.preStamp.md5 + '"'), 'stamp MD5');
  assert(blocks[0].includes('>ROBOCZA · ' + label + '</div>'), 'stamp label');
  const body = text.replace(blocks[0], '');
  assert.equal(body.split(label).length, 2, 'menu stamp');
  const raw = Buffer.from(body.replace(label, 'CIV-BUILD-STAMP-PENDING'));
  assert.equal(raw.length, mf.preStamp.sizeBytes);
  for (const alg of ['md5', 'sha256']) {
    assert.equal(hash(raw, alg), mf.preStamp[alg], 'pre-stamp ' + alg);
    assert.equal(hash(buf, alg), mf[alg], 'file ' + alg);
    assert.equal(hash(buf, alg), mf[alg === 'md5' ? 'bundleMd5' : 'bundleSha256']);
  }
  assert.equal(buf.length, mf.sizeBytes);
  assert.equal(buf.length, mf.bundleBytes);
  assert.equal(mf.bundles.length, 10);
  assert(mf.bundles.every(b => b.file === 'Gra-ROBOCZA.html' && b.md5 === mf.md5 && b.sizeBytes === buf.length));
  console.log('STAMP OK (pre-stamp MD5/SHA-256, final MD5/SHA-256)');
}

if (process.argv[3] || text.includes('MD5 przed stemplem:') ||
    (fs.existsSync(manifestPath) && fs.readFileSync(manifestPath, 'utf8').includes('hutnictwo-git-rc1'))) {
  verifyGitCandidate(buf, JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
}

const okManifest = !manifestMd5 || manifestMd5 === md5;
const okStamp = !stampMd5 || stampMd5 === md5;
const okMarker = !marker || text.includes(marker);

// R-WEB-UI-ARMY-RELEASE-ROBOCZA-Q1 (zarzut Evaluatora 2): wpisy bundles[] w manifescie
// musza wskazywac ten sam md5 i rozmiar co plik (top-level md5 to za malo).
let bundlesMismatch = [];
try {
  const mf = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const b of Array.isArray(mf.bundles) ? mf.bundles : []) {
    if (b.file !== 'Gra-ROBOCZA.html') continue;
    if (b.md5 !== md5 || b.sizeBytes !== buf.length) bundlesMismatch.push(b.href || b.file);
  }
} catch (_) { /* brak manifestu -- obsluzone przez okManifest */ }
const okBundles = bundlesMismatch.length === 0;

console.log('file:', htmlPath);
console.log('lines:', lines);
console.log('md5:', md5);
console.log('stamp md5:', stampMd5 ?? '(brak)');
console.log('manifest md5:', manifestMd5 ?? '(brak)');
console.log('manifest match:', okManifest ? 'OK' : 'MISMATCH');
console.log('stamp match:', okStamp ? 'OK' : 'WARN (użyj manifest/certutil)');
console.log('bundles[] match:', okBundles ? 'OK' : 'MISMATCH: ' + bundlesMismatch.join(', '));

if (!okManifest || !okMarker || !okBundles) process.exit(1);
console.log('VERIFY OK');
