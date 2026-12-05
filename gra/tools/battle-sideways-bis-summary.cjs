'use strict';
// battle-sideways-bis-summary: one table row per bisect directory (<dir>/<sha>/*.json from battle-sideways-probe).
// Columns: real steps | NORMAL (not routed) non-archer pre-contact: toward/flat/away/osc % | NORMAL contact-phase steps
// (steps taken while an enemy is adjacent = post-strike continuation) | share of contact steps among all normal steps
// | median own steps to first contact | retargets/unit.
// Usage: node tools/battle-sideways-bis-summary.cjs <bisDir> [sha ...]
const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2];
const shas = process.argv.length > 3 ? process.argv.slice(3) : fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isDirectory());
const pct = (x, n) => (n ? (100 * x / n).toFixed(1) : '-');
const med = a => { if (!a.length) return '-'; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log('commit      | reps | steps | pre-contact normal non-archer: n  toward% flat% away% osc% | normal contact steps (share%) | med contact steps | nearestChanges/unit');
for (const sha of shas) {
  const d = path.join(dir, sha);
  if (!fs.existsSync(d)) continue;
  const files = fs.readdirSync(d).filter(f => f.endsWith('.json'));
  if (!files.length) { console.log(sha.padEnd(11), '| NO JSON'); continue; }
  const reps = JSON.parse(fs.readFileSync(path.join(d, files[0]), 'utf8'));
  const A = { n: 0, fwd: 0, lat: 0, bwd: 0, osc: 0 };
  let contactNormal = 0, allNormal = 0, steps = 0;
  const cs = []; let nc = 0, nu = 0;
  for (const rep of reps) {
    steps += rep.steps;
    for (const [k, v] of Object.entries(rep.byCaller || {})) {
      const parts = k.split('/');
      if (parts.includes('ROUTED')) continue;
      allNormal += v.n;
      const contact = parts[parts.length - 1] === 'contact';
      if (contact) contactNormal += v.n;
      else if (parts[0] !== 'lucznik') for (const m of Object.keys(A)) A[m] += m === 'n' ? v.n : v[m];
    }
    for (const u of rep.units || []) { if (u.contactSteps != null) cs.push(u.contactSteps); nc += u.nearestChanges; nu++; }
  }
  console.log(`${sha.padEnd(11)} | ${reps.length}    | ${String(Math.round(steps / reps.length)).padStart(5)} | ${String(Math.round(A.n / reps.length)).padStart(6)} ${pct(A.fwd, A.n).padStart(6)} ${pct(A.lat, A.n).padStart(5)} ${pct(A.bwd, A.n).padStart(5)} ${pct(A.osc, A.n).padStart(5)} | ${String(Math.round(contactNormal / reps.length)).padStart(5)} (${pct(contactNormal, allNormal)}) | ${med(cs)} | ${(nc / Math.max(1, nu)).toFixed(1)}`);
}
