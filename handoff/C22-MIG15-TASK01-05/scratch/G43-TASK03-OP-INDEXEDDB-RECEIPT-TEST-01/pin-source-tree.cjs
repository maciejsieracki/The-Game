'use strict';
// Reproducible source-tree pin generator; excludes Git metadata and dependencies/build output.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../G43-TASK03-OP-SAVE-RECEIPT-PATCH-01/gra');
function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    if (entry.isDirectory() && ['.git', 'node_modules', 'dist'].includes(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file, out);
    else if (entry.isFile()) out.push({ path: path.relative(root, file).replace(/\\/g, '/'), bytes: fs.statSync(file).size, sha256: digest(file) });
  }
  return out;
}
const manifest = { root: 'scratch/G43-TASK03-OP-SAVE-RECEIPT-PATCH-01/gra', exclusions: ['.git', 'node_modules', 'dist'], files: walk(root) };
const file = path.join(__dirname, 'source-tree-manifest.json');
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
process.stdout.write(JSON.stringify({ file, fileCount: manifest.files.length, manifestBytes: fs.statSync(file).size, sha256: digest(file) }) + '\n');
