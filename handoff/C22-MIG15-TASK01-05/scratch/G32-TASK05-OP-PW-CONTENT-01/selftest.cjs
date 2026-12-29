'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { makeManifest, verifyManifest } = require('./pw-content-manifest.cjs');
const base = fs.mkdtempSync(path.join(__dirname, 'selftest-junction-'));
const pkg = path.join(base, 'pkg'); const outside = path.join(base, 'outside');
fs.mkdirSync(pkg); fs.mkdirSync(outside); fs.writeFileSync(path.join(pkg, 'package.json'), '{"name":"fixture","version":"1"}\n'); fs.writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 1;\n');
const manifest = makeManifest(pkg); const before = fs.readFileSync(path.join(pkg, 'package.json'), 'utf8');
fs.writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 2;\n');
const codeChange = verifyManifest(manifest, pkg);
if (codeChange.ok || !codeChange.packageJsonUnchanged || !codeChange.changed.includes('index.js')) throw new Error('NEGATIVE_CODE_CHANGE_FAILED');
fs.writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 1;\n');
fs.writeFileSync(path.join(outside, 'secret.js'), 'outside\n');
let refusal;
try { fs.symlinkSync(outside, path.join(pkg, 'escape'), 'junction'); makeManifest(pkg); throw new Error('OUTSIDE_LINK_ACCEPTED'); }
catch (e) { if (e.message === 'OUTSIDE_LINK_ACCEPTED') throw e; if (!/^REFUSE_LINK:/.test(e.message)) throw e; refusal = e.message; }
process.stdout.write(JSON.stringify({ codeChangeDetected: true, packageJsonUnchanged: before === fs.readFileSync(path.join(pkg, 'package.json'), 'utf8'), changedFiles: codeChange.changed, outsideLinkRefused: true, refusal }) + '\n');
