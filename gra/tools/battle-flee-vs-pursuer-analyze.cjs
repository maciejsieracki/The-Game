'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 2): analiza surowego wyjscia
// battle-flee-vs-pursuer-measure.cjs. Zero zmian gry. Liczby liczone wylacznie z rawMoves
// (kazdy krok _doMove), limit z DANYCH (units.json x combat-params.json), nie z pola gry.
// Usage (z gra/): node tools/battle-flee-vs-pursuer-analyze.cjs <RAW_JSON>
const fs = require('node:fs');
const path = require('node:path');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dataDir = path.resolve(__dirname, '..', 'data');
const units = JSON.parse(fs.readFileSync(path.join(dataDir, 'units.json'), 'utf8'));
const combat = JSON.parse(fs.readFileSync(path.join(dataDir, 'combat-params.json'), 'utf8'));
const MNOZNIK = Number(combat.ucieczka.mnoznik_ruchu);
// Hook zapisuje nazwe angielska (ru.bu.nazwa); dopasowanie po "Nazwa EN" albo "Jednostka".
const rowFor = n => units.find(x => x['Nazwa EN'] === n || x['Jednostka'] === n);

const byCase = {};
const stepDistFlee = {};
const stepDistWin = {};
for (const run of raw.runs) {
  const c = (byCase[run.case] ??= { seeds: [], flee: {}, win: {}, timedOut: 0, pageErrors: 0 });
  c.seeds.push(run.seed);
  if (run.timedOut) c.timedOut++;
  c.pageErrors += run.errors.length;
  const ws = run.summary && run.summary.winner === 'atakujacy' ? 'atk' : (run.summary && run.summary.winner === 'obronca' ? 'def' : null);
  const bu = {};
  for (const m of run.rawMoves) {
    const u = (bu[m.id] ??= { nazwa: m.nazwa, side: m.side, normal: m.normal, fleeCap: m.fleeCap, routedPerRound: {}, allPerRound: {}, firstRouted: null });
    u.allPerRound[m.round] = (u.allPerRound[m.round] || 0) + 1;
    if (m.routed) {
      u.routedPerRound[m.round] = (u.routedPerRound[m.round] || 0) + 1;
      if (u.firstRouted === null) u.firstRouted = m.round;
    }
  }
  for (const u of Object.values(bu)) {
    const row = rowFor(u.nazwa);
    const base = row ? Number(row['Ruch w bitwie (heksy)']) : null;
    const dataCap = base === null ? null : Math.max(1, Math.floor(base * MNOZNIK));
    const key = `${u.nazwa} (strona ${u.side})`;
    if (u.firstRouted !== null) {
      const f = (c.flee[key] ??= { unitRounds: 0, steps: 0, max: 0, aboveDataCap: 0, aboveGameCap: 0, normal: u.normal, base, dataCap, gameCap: u.fleeCap, normalNotEqualBase: 0 });
      for (const v of Object.values(u.routedPerRound)) {
        f.unitRounds++; f.steps += v; f.max = Math.max(f.max, v);
        if (dataCap !== null && v > dataCap) f.aboveDataCap++;
        if (v > u.fleeCap) f.aboveGameCap++;
        stepDistFlee[v] = (stepDistFlee[v] || 0) + 1;
      }
      if (u.normal !== base) f.normalNotEqualBase++;
    } else if (u.side === ws) {
      // Zwyciezcy STOJACY w turze nie sa rejestrowani (hook na _doMove) -- ograniczenie pomiaru.
      const w = (c.win[key] ??= { unitRounds: 0, steps: 0, max: 0 });
      for (const v of Object.values(u.allPerRound)) {
        w.unitRounds++; w.steps += v; w.max = Math.max(w.max, v);
        stepDistWin[v] = (stepDistWin[v] || 0) + 1;
      }
    }
  }
}

const avg = (s, n) => (n ? (s / n).toFixed(2) : '-');
for (const [name, c] of Object.entries(byCase)) {
  console.log(`\n== ${name} | seeds ${c.seeds.join(',')} | timeouts ${c.timedOut} | pageerrors ${c.pageErrors}`);
  for (const [k, f] of Object.entries(c.flee)) {
    console.log(`  UCIEKA ${k}: normal=${f.normal} dane_base=${f.base} limit_z_danych=${f.dataCap} limit_gry=${f.gameCap} ` +
      `jednostkotur_zrootowanych=${f.unitRounds} krokow=${f.steps} srednio=${avg(f.steps, f.unitRounds)} max=${f.max} ` +
      `ponad_dane=${f.aboveDataCap} ponad_gra=${f.aboveGameCap} normal_neq_dane=${f.normalNotEqualBase}`);
  }
  for (const [k, w] of Object.entries(c.win)) {
    console.log(`  WYGRYWA ${k}: jednostkotur_z_ruchem=${w.unitRounds} krokow=${w.steps} srednio=${avg(w.steps, w.unitRounds)} max=${w.max}`);
  }
}
const dist = d => JSON.stringify(Object.fromEntries(Object.entries(d).sort((a, b) => a[0] - b[0])));
console.log(`\nROZKLAD krokow na jednostkotura (zrootowani, tylko rundy z ruchem): ${dist(stepDistFlee)}`);
console.log(`ROZKLAD krokow na jednostkotura (zwyciezcy nie-zrootowani, tylko rundy z ruchem): ${dist(stepDistWin)}`);
