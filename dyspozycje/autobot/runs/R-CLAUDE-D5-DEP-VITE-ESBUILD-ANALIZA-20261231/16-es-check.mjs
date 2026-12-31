import { parse } from 'acorn';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
const root = process.argv[2];
const ver = Number(process.argv[3] || 2020);
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') && files.push(p); } };
walk(root);
let bad = 0;
for (const f of files) {
  try { parse(readFileSync(f, 'utf8'), { ecmaVersion: ver, sourceType: 'module', allowHashBang: true }); }
  catch (e) { bad++; console.log('ERR', f, e.message); }
}
console.log(`root=${root} ecma=${ver} js=${files.length} niesparsowane=${bad}`);
