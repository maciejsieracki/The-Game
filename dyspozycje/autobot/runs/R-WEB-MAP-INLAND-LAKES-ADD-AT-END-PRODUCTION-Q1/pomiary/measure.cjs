'use strict';
// usage: node measure.cjs <graRoot> <outJsonl>
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const out = process.argv[3];
const esbuild = require(path.join(root, 'node_modules', 'esbuild'));
const entry = path.join(root, 'tools', `.lk-measure-entry-${process.pid}.ts`);
const bundle = path.join(root, 'tools', `.lk-measure-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry, "export { generujSwiat } from '../src/map/generator';\nexport { hexKey, HEX_DIRECTIONS } from '../src/map/gen-helpers';\nexport { TerenBazowy } from '../src/types/hex';\n", 'utf8');
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, absWorkingDir: root, loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent' });
const M = require(bundle);
const DENS = { rivers: 'high', forest: 'high', desert: 'high', relief: 'high' };
const WATER = (h) => h.terenBazowy === M.TerenBazowy.Morze || h.terenBazowy === M.TerenBazowy.PlytkieMorze;
const pk = (k) => k.split(',').map(Number);
function hexHash(hexes) {
  const keys = Object.keys(hexes).sort(); let h = 0;
  for (const k of keys) { const x = hexes[k]; const s = `${k}:${x.terenBazowy}:${x.nakladka ?? ''}:${x.rzeka?.obecna ? 'R' : ''}`; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return (h >>> 0).toString(16);
}
function metrics(map) {
  const hexes = map.hexes; const keys = Object.keys(hexes);
  let land = 0; const water = new Set();
  for (const k of keys) { if (WATER(hexes[k])) water.add(k); else land++; }
  const border = new Set(); const q = [];
  for (const k of water) { const [a, b] = pk(k); if (M.HEX_DIRECTIONS.some(([dq, dr]) => !hexes[M.hexKey(a + dq, b + dr)])) { border.add(k); q.push(k); } }
  for (let i = 0; i < q.length; i++) { const [a, b] = pk(q[i]); for (const [dq, dr] of M.HEX_DIRECTIONS) { const nk = M.hexKey(a + dq, b + dr); if (water.has(nk) && !border.has(nk)) { border.add(nk); q.push(nk); } } }
  const inland = [...water].filter((k) => !border.has(k));
  // jeziora = spójne komponenty wody wewnętrznej
  const seen = new Set(); let lakes = 0;
  for (const k of inland) { if (seen.has(k)) continue; lakes++; const st = [k]; seen.add(k); while (st.length) { const c = st.pop(); const [a, b] = pk(c); for (const [dq, dr] of M.HEX_DIRECTIONS) { const nk = M.hexKey(a + dq, b + dr); if (inland.includes(nk) && !seen.has(nk)) { seen.add(nk); st.push(nk); } } } }
  let riverHexes = 0; for (const k of keys) if (hexes[k].rzeka?.obecna) riverHexes++;
  const riverPaths = (map.riverPaths || []).length;
  return { land, landInlandWater: inland.length, lakeComponents: lakes, riverPaths, riverHexes, hash: hexHash(hexes) };
}
const jobs = [];
for (const s of [42, 7, 123, 777, 1, 2024]) jobs.push({ s, size: 'standardowy', typ: 'kontynenty' });
for (const s of [42, 123, 777]) jobs.push({ s, size: 'standardowy', typ: 'pangea' });
for (const s of [42, 123, 777]) jobs.push({ s, size: 'malenki', typ: 'kontynenty' });
const lines = [];
for (const j of jobs) {
  const t0 = Date.now();
  const map = M.generujSwiat(j.s, j.size, j.typ, { worldDensity: DENS });
  const ms = Date.now() - t0;
  const r = { ...j, ms, ...metrics(map) };
  lines.push(JSON.stringify(r));
  fs.appendFileSync(out, JSON.stringify(r) + '\n');
}
try { fs.unlinkSync(entry); fs.unlinkSync(bundle); } catch (_) {}
console.log('DONE', lines.length);
