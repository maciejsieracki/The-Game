'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function walkPackage(packageRoot) {
  const root = fs.realpathSync(packageRoot);
  const entries = [];
  function visit(abs, rel) {
    for (const dirent of fs.readdirSync(abs, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name, 'en'))) {
      const child = path.join(abs, dirent.name);
      const childRel = rel ? `${rel}/${dirent.name}` : dirent.name;
      const st = fs.lstatSync(child);
      if (st.isSymbolicLink()) throw new Error(`REFUSE_LINK:${childRel}`);
      if (dirent.isDirectory()) { visit(child, childRel); continue; }
      if (!dirent.isFile()) throw new Error(`REFUSE_NONREGULAR:${childRel}`);
      const real = fs.realpathSync(child);
      const relative = path.relative(root, real);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`REFUSE_OUTSIDE:${childRel}`);
      const data = fs.readFileSync(child);
      entries.push({ path: childRel, size: data.length, sha256: sha256(data) });
    }
  }
  visit(root, '');
  return { root, entries };
}
function makeManifest(packageRoot) {
  const { entries } = walkPackage(packageRoot);
  const packageJson = entries.find(e => e.path === 'package.json');
  if (!packageJson) throw new Error('REFUSE_MISSING_PACKAGE_JSON');
  const body = { schema: 'pw-content-manifest/v1', packageRoot: path.resolve(packageRoot), fileCount: entries.length, packageJsonSha256: packageJson.sha256, files: entries };
  body.contentSha256 = sha256(Buffer.from(JSON.stringify({ files: entries }), 'utf8'));
  return body;
}
function verifyManifest(manifest, packageRoot) {
  const actual = makeManifest(packageRoot);
  const expectedMap = new Map(manifest.files.map(e => [e.path, e]));
  const actualMap = new Map(actual.files.map(e => [e.path, e]));
  const missing = [...expectedMap.keys()].filter(k => !actualMap.has(k));
  const added = [...actualMap.keys()].filter(k => !expectedMap.has(k));
  const changed = [...expectedMap.keys()].filter(k => actualMap.has(k) && (expectedMap.get(k).size !== actualMap.get(k).size || expectedMap.get(k).sha256 !== actualMap.get(k).sha256));
  return { ok: missing.length === 0 && added.length === 0 && changed.length === 0, missing, added, changed, packageJsonUnchanged: manifest.packageJsonSha256 === actual.packageJsonSha256, expectedContentSha256: manifest.contentSha256, actualContentSha256: actual.contentSha256 };
}
if (require.main === module) {
  const [mode, packageRoot, manifestPath] = process.argv.slice(2);
  try {
    if (mode === 'build' && packageRoot && manifestPath) {
      const m = makeManifest(packageRoot); fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2) + '\n', { flag: 'wx' });
      process.stdout.write(JSON.stringify({ ok: true, fileCount: m.fileCount, packageJsonSha256: m.packageJsonSha256, contentSha256: m.contentSha256 }) + '\n');
    } else if (mode === 'verify' && packageRoot && manifestPath) {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); const v = verifyManifest(m, packageRoot); process.stdout.write(JSON.stringify(v) + '\n'); if (!v.ok) process.exitCode = 2;
    } else { throw new Error('usage: pw-content-manifest.cjs build <package-root> <new-manifest.json> | verify <package-root> <manifest.json>'); }
  } catch (e) { process.stderr.write(`${e.message}\n`); process.exitCode = 1; }
}
module.exports = { makeManifest, verifyManifest, walkPackage };
