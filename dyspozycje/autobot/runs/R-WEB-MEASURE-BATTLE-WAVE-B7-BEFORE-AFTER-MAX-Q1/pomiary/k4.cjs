'use strict';
// K4: agregacja wynikow probe mode=battle (baza vs kandydat) po scenariuszu.
const fs = require('fs');
const dir = process.argv[2];
const load = (f) => JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
const trees = { base: load('base-battles.json'), cand: load('cand-battles.json') };
const med = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const scen = {};
const errs = {};
for (const [tree, res] of Object.entries(trees)) {
  for (const [key, v] of Object.entries(res)) {
    const name = key.split('#')[1];
    const seed = Number(key.match(/seed=(\d+)/)[1]);
    if (v.error || !v.result) { (errs[tree] = errs[tree] || []).push({ name, seed, err: String(v.error || 'brak wyniku').slice(0, 200) }); continue; }
    const r = v.result;
    const aliveA = r.alive.atk, aliveD = r.alive.def;
    const totA = Number(key.match(/atk=([^&]*)/)[1].split(',').reduce((s, p) => s + Number(p.split(':')[1]), 0));
    const totD = Number(key.match(/def=([^&]*)/)[1].split(',').reduce((s, p) => s + Number(p.split(':')[1]), 0));
    const outcome = aliveA > 0 && aliveD > 0 ? 'nierozstrzygniete' : aliveA > 0 ? 'atakujacy' : aliveD > 0 ? 'obronca' : 'remis';
    const rec = { seed, rounds: r.rounds, finished: r.finished, outcome, aliveA, aliveD, totA, totD,
      survivorShareLoser: outcome === 'atakujacy' ? aliveD / totD : outcome === 'obronca' ? aliveA / totA : null,
      winnerLosses: outcome === 'atakujacy' ? totA - aliveA : outcome === 'obronca' ? totD - aliveD : null,
      violations: r.violations, ms: r.ms, pageErrors: v.pageErrors.length, stat: r.stat };
    scen[name] = scen[name] || {};
    scen[name][tree] = scen[name][tree] || [];
    scen[name][tree].push(rec);
  }
}
const out = {};
for (const [name, byTree] of Object.entries(scen)) {
  out[name] = {};
  for (const tree of ['base', 'cand']) {
    const recs = byTree[tree] || [];
    const rs = recs.map((x) => x.rounds);
    out[name][tree] = {
      n: recs.length,
      medRounds: med(rs), minRounds: Math.min(...rs), maxRounds: Math.max(...rs),
      atkWins: recs.filter((x) => x.outcome === 'atakujacy').length,
      defWins: recs.filter((x) => x.outcome === 'obronca').length,
      undecided: recs.filter((x) => x.outcome === 'nierozstrzygniete').length,
      meanSurvivorShareLoser: mean(recs.map((x) => x.survivorShareLoser).filter((x) => x !== null)),
      meanWinnerLosses: mean(recs.map((x) => x.winnerLosses).filter((x) => x !== null)),
      violationsSum: recs.reduce((s, x) => s + x.violations, 0),
      pageErrorsSum: recs.reduce((s, x) => s + x.pageErrors, 0),
      medWallMs: med(recs.map((x) => x.ms)),
      perSeed: recs.map((x) => ({ seed: x.seed, rounds: x.rounds, outcome: x.outcome, aliveA: x.aliveA, aliveD: x.aliveD, violations: x.violations })),
    };
  }
}
fs.writeFileSync(dir + '/k4-summary.json', JSON.stringify({ errors: errs, scenarios: out }, null, 1));
for (const [name, t] of Object.entries(out)) {
  for (const tree of ['base', 'cand']) {
    const s = t[tree];
    console.log(name, tree, 'n=' + s.n, 'medRounds=' + s.medRounds, '[' + s.minRounds + '-' + s.maxRounds + ']', 'atkWin=' + s.atkWins, 'defWin=' + s.defWins, 'undec=' + s.undecided,
      'survLoser=' + s.meanSurvivorShareLoser.toFixed(3), 'winLoss=' + s.meanWinnerLosses.toFixed(2), 'viol=' + s.violationsSum, 'pgErr=' + s.pageErrorsSum, 'wallMs=' + s.medWallMs);
  }
}
console.log('ERRORS', JSON.stringify(errs).slice(0, 800));
