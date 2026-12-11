'use strict';
// usage: node measure2.cjs <graRoot> <outJsonl> <label>
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const out = process.argv[3];
const label = process.argv[4];
const esbuild = require(path.join('/home/user/The-Game/.claude/worktrees/wf_9d91f885-3fe-3/gra/node_modules', 'esbuild'));
const entry = path.join('/home/user/vb-lakes4-meas', `entry-${label}.ts`);
const bundle = path.join('/home/user/vb-lakes4-meas', `bundle-${label}.cjs`);
fs.writeFileSync(entry, "export { generujSwiat } from '" + root + "/src/map/generator';\nexport { hexKey, HEX_DIRECTIONS } from '" + root + "/src/map/gen-helpers';\nexport { TerenBazowy } from '" + root + "/src/types/hex';\n", 'utf8');
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, absWorkingDir: root, nodePaths: ['/home/user/The-Game/.claude/worktrees/wf_9d91f885-3fe-3/gra/node_modules'], loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent' });
const M = require(bundle);
const DENS = { rivers: 'high', forest: 'high', desert: 'high', relief: 'high' };
const WATER = (h) => h.terenBazowy === M.TerenBazowy.Morze || h.terenBazowy === M.TerenBazowy.PlytkieMorze;
const pk = (k) => k.split(',').map(Number);
const dist = (a, b) => { const [aq, ar] = pk(a), [bq, br] = pk(b); const dq = aq - bq, dr = ar - br, ds = -(aq + ar) + (bq + br); return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds)); };
function hexHash(hexes) {
  const keys = Object.keys(hexes).sort(); let h = 0;
  for (const k of keys) { const x = hexes[k]; const s = `${k}:${x.terenBazowy}:${x.nakladka ?? ''}:${x.rzeka?.obecna ? 'R' : ''}`; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return (h >>> 0).toString(16);
}
function strHash(arr) { let h = 0; const s = arr.join('|'); for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
function metrics(map) {
  const hexes = map.hexes; const keys = Object.keys(hexes);
  let land = 0; const water = new Set();
  for (const k of keys) { if (WATER(hexes[k])) water.add(k); else land++; }
  const border = new Set(); const q = [];
  for (const k of water) { const [a, b] = pk(k); if (M.HEX_DIRECTIONS.some(([dq, dr]) => !hexes[M.hexKey(a + dq, b + dr)])) { border.add(k); q.push(k); } }
  for (let i = 0; i < q.length; i++) { const [a, b] = pk(q[i]); for (const [dq, dr] of M.HEX_DIRECTIONS) { const nk = M.hexKey(a + dq, b + dr); if (water.has(nk) && !border.has(nk)) { border.add(nk); q.push(nk); } } }
  const inland = [...water].filter((k) => !border.has(k));
  const riverKeysArr = keys.filter((k) => hexes[k].rzeka?.obecna).sort();
  const riverSet = new Set(riverKeysArr);
  const inlandSeaSample = [...border];
  let minRiver = null, minSea = null;
  for (const l of inland) {
    for (const rk of riverKeysArr) { const d = dist(l, rk); if (minRiver === null || d < minRiver) minRiver = d; }
    for (const sk of inlandSeaSample) { const d = dist(l, sk); if (minSea === null || d < minSea) minSea = d; }
  }
  let natInWater = 0; for (const k of inland) if (hexes[k].nakladka && hexes[k].nakladka !== 'brak') natInWater++;
  return { land, landInlandWater: inland.length, riverPaths: (map.riverPaths || []).length, riverHexes: riverKeysArr.length, riverKeysHash: strHash(riverKeysArr), minLakeToRiver: minRiver, minLakeToSea: minSea, lakeWithNakladka: natInWater, hash: hexHash(hexes) };
}
const jobs = [];
for (const s of [42, 7, 123, 777, 1, 2024]) jobs.push({ s, size: 'standardowy', typ: 'kontynenty' });
for (const s of [42, 123, 777]) jobs.push({ s, size: 'standardowy', typ: 'pangea' });
for (const s of [42, 123, 777]) jobs.push({ s, size: 'malenki', typ: 'kontynenty' });
for (const j of jobs) {
  const t0 = Date.now();
  const map = M.generujSwiat(j.s, j.size, j.typ, { worldDensity: DENS });
  const ms = Date.now() - t0;
  fs.appendFileSync(out, JSON.stringify({ label, ...j, ms, ...metrics(map) }) + '\n');
}
console.log('DONE', label);
