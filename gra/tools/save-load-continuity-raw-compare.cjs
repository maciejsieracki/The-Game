'use strict';
/**
 * Byte-exact r5 comparison of two independent continuity A runs. Raw inputs are never
 * rewritten; the report records hashes/lengths plus the legacy canonFull comparison.
 * Usage: node tools/save-load-continuity-raw-compare.cjs --a A1.json --b A2.json --save 3 --out report.json
 */
const fs = require('fs');
const crypto = require('crypto');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : d; };
const A_PATH = arg('a', '');
const B_PATH = arg('b', '');
const SAVE = Number(arg('save', '3'));
const OUT = arg('out', '');
if (!A_PATH || !B_PATH) throw new Error('required: --a <A.json> --b <A-prime.json>');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
const a = read(A_PATH); const b = read(B_PATH);
const ar = (a.refs || []).find((r) => r.save === SAVE);
const br = (b.refs || []).find((r) => r.save === SAVE);
if (!ar || !br) throw new Error(`missing save=${SAVE} reference`);
const keys = ['turns', 'rawFullDumps', 'rawSnapshots', 'dumps'];
for (const k of keys) if (!Array.isArray(ar[k]) || !Array.isArray(br[k])) throw new Error(`missing array ${k}; raw run capture required`);
const n = Math.min(ar.turns.length, br.turns.length, ar.rawSnapshots.length, br.rawSnapshots.length, ar.rawFullDumps.length, br.rawFullDumps.length, ar.dumps.length, br.dumps.length);
function firstPathDiff(x, y, limit = 12) {
  const out = []; const stack = [[x, y, '$']];
  while (stack.length && out.length < limit) {
    const [u, v, p] = stack.pop();
    if (JSON.stringify(u) === JSON.stringify(v)) continue;
    if (u && v && typeof u === 'object' && typeof v === 'object' && Array.isArray(u) === Array.isArray(v)) {
      const ks = new Set([...Object.keys(u), ...Object.keys(v)]);
      for (const k of [...ks].reverse()) stack.push([u[k], v[k], Array.isArray(u) ? `${p}[${k}]` : `${p}.${k}`]);
    } else out.push({ path: p, a: u === undefined ? '(missing)' : JSON.stringify(u)?.slice(0, 120), b: v === undefined ? '(missing)' : JSON.stringify(v)?.slice(0, 120) });
  }
  return out;
}
const rows = [];
for (let i = 0; i < n; i++) {
  const rawFullA = ar.rawFullDumps[i]; const rawFullB = br.rawFullDumps[i];
  const rawSnapA = ar.rawSnapshots[i]; const rawSnapB = br.rawSnapshots[i];
  const canonA = JSON.stringify(ar.dumps[i]); const canonB = JSON.stringify(br.dumps[i]);
  const snapObjA = JSON.parse(rawSnapA); const snapObjB = JSON.parse(rawSnapB);
  rows.push({
    turnA: ar.turns[i], turnB: br.turns[i],
    rawSnapshotBytesEqual: rawSnapA === rawSnapB,
    rawSnapshotA: { bytes: Buffer.byteLength(rawSnapA), sha256: hash(rawSnapA) },
    rawSnapshotB: { bytes: Buffer.byteLength(rawSnapB), sha256: hash(rawSnapB) },
    rawSnapshotFirstDiffs: rawSnapA === rawSnapB ? [] : firstPathDiff(snapObjA, snapObjB),
    rawUnitsCitiesBytesEqual: rawFullA === rawFullB,
    rawUnitsCitiesA: { bytes: Buffer.byteLength(rawFullA), sha256: hash(rawFullA) },
    rawUnitsCitiesB: { bytes: Buffer.byteLength(rawFullB), sha256: hash(rawFullB) },
    rawUnitsCitiesFirstDiffs: rawFullA === rawFullB ? [] : firstPathDiff(JSON.parse(rawFullA), JSON.parse(rawFullB)),
    canonUnitsCitiesEqual: canonA === canonB,
  });
}
const result = {
  mode: 'A==A-prime byte-exact', save: SAVE, seedA: a.seed, seedB: b.seed,
  cfgUsedA: a.cfgUsed, cfgUsedB: b.cfgUsed,
  turnsA: ar.turns, turnsB: br.turns, comparedTurns: n,
  byteExactRawSnapshotTurns: rows.filter((x) => x.rawSnapshotBytesEqual).length,
  byteExactRawUnitsCitiesTurns: rows.filter((x) => x.rawUnitsCitiesBytesEqual).length,
  canonicalUnitsCitiesTurns: rows.filter((x) => x.canonUnitsCitiesEqual).length,
  rows,
};
const out = JSON.stringify(result, null, 2);
if (OUT) fs.writeFileSync(OUT, out + '\n');
console.log(out);
process.exitCode = n === 10 && a.seed === b.seed && result.canonicalUnitsCitiesTurns === 10 ? 0 : 1;
