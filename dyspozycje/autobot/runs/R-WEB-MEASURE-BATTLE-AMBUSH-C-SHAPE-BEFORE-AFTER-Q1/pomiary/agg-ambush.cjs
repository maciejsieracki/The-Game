'use strict';
// Agregacja wynikow sondy ambush-measure: baza vs kandydat, po scenariuszu i trybie zasadzki.
// Uzycie: node agg-ambush.cjs <katalog-pomiary>  -> wypisuje tabele i zapisuje ambush-summary.json
const fs = require('fs');
const dir = process.argv[2];
const load = (f) => JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
const trees = { base: load('base-ambush.json'), cand: load('cand-ambush.json') };
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const hexD = (a, b) => { const dq = a.q - b.q, dr = a.r - b.r, ds = -dq - dr; return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2; };
const summary = {};
const errors = {};
for (const [tree, res] of Object.entries(trees)) {
  for (const [key, v] of Object.entries(res)) {
    const name = key.split('#')[1];
    const amb = key.split('#')[2].replace('amb=', '');
    const seed = Number(key.match(/seed=(\d+)/)[1]);
    if (v.error || !v.result || v.pageErrors.length) {
      (errors[tree] = errors[tree] || []).push({ key, err: String(v.error || v.pageErrors.join(' | ') || 'brak wyniku').slice(0, 200) });
      if (!v.result) continue;
    }
    const r = v.result;
    const aliveA = r.alive.atk, aliveD = r.alive.def;
    const outcome = aliveA > 0 && aliveD > 0 ? 'nierozstrzygniete' : aliveA > 0 ? 'zastawiajacy' : aliveD > 0 ? 'zaskoczeni' : 'remis';
    const atk = r.start.filter((u) => u.side === 'atk');
    const def = r.start.filter((u) => u.side === 'def');
    let minGap = null;
    for (const a of atk) for (const d of def) { const h = hexD(a, d); if (minGap === null || h < minGap) minGap = h; }
    const rec = { seed, rounds: r.rounds, finished: r.finished, outcome, aliveA, aliveD, totA: r.totals.atk, totD: r.totals.def, minGap, ms: r.ms, pageErrors: v.pageErrors.length };
    summary[name] = summary[name] || {};
    summary[name][amb] = summary[name][amb] || {};
    summary[name][amb][tree] = summary[name][amb][tree] || [];
    summary[name][amb][tree].push(rec);
  }
}
const out = {};
for (const [name, byAmb] of Object.entries(summary)) {
  out[name] = {};
  for (const [amb, byTree] of Object.entries(byAmb)) {
    out[name][amb] = {};
    for (const tree of ['base', 'cand']) {
      const recs = byTree[tree] || [];
      if (!recs.length) continue;
      const rs = recs.map((x) => x.rounds);
      out[name][amb][tree] = {
        n: recs.length,
        medRounds: med(rs), minRounds: Math.min(...rs), maxRounds: Math.max(...rs),
        zastawiajacyWin: recs.filter((x) => x.outcome === 'zastawiajacy').length,
        zaskoczeniWin: recs.filter((x) => x.outcome === 'zaskoczeni').length,
        undecided: recs.filter((x) => x.outcome === 'nierozstrzygniete').length,
        meanAliveA: mean(recs.map((x) => x.aliveA)), meanAliveD: mean(recs.map((x) => x.aliveD)),
        meanMinGap: mean(recs.map((x) => x.minGap)),
        pageErrorsSum: recs.reduce((s, x) => s + x.pageErrors, 0),
        perSeed: recs.map((x) => ({ seed: x.seed, rounds: x.rounds, outcome: x.outcome, aliveA: x.aliveA, aliveD: x.aliveD, minGap: x.minGap })),
      };
    }
  }
}
fs.writeFileSync(dir + '/ambush-summary.json', JSON.stringify({ errors, scenarios: out }, null, 1));
for (const [name, byAmb] of Object.entries(out)) {
  for (const [amb, byTree] of Object.entries(byAmb)) {
    for (const tree of ['base', 'cand']) {
      const s = byTree[tree];
      if (!s) continue;
      console.log(name, 'amb=' + amb, tree, 'n=' + s.n, 'medRounds=' + s.medRounds, '[' + s.minRounds + '-' + s.maxRounds + ']',
        'zastaw=' + s.zastawiajacyWin, 'zaskocz=' + s.zaskoczeniWin, 'undec=' + s.undecided,
        'aliveA=' + s.meanAliveA.toFixed(2), 'aliveD=' + s.meanAliveD.toFixed(2), 'minGap=' + s.meanMinGap, 'pgErr=' + s.pageErrorsSum);
    }
  }
}
console.log('ERRORS', JSON.stringify(errors).slice(0, 800));
