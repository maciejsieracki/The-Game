'use strict';
// LASTCITY3: tabela serii x ziarno. Uzycie: node an-lc3.js <katalog out> [prefix serii...]
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const dir = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => /^run-.*\.json(\.gz)?$/.test(f)).sort();
const rows = [];
for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f));
  const r = JSON.parse((f.endsWith('.gz') ? zlib.gunzipSync(raw) : raw).toString());
  const m = f.match(/^run-(.+?)-egipt-(\d+)-(\w+)\.json/);
  const label = m[1], seed = m[2], diff = m[3];
  let revoltTurn = null, firstWarn = null, firstWarnUi = null, minPor = null, minPorT = null, maxPop = 0, maxGrace = null, garrMin = null, garrDeadT = null, warnTurns = 0, uiTurns = 0;
  let popAtRevolt = null, porAtRevolt = null, graceSeq = [], garrAtRevolt = null;
  let lastAlive = null;
  for (const p of r.perTurn) {
    const h = (p.humanCities || [])[0];
    if (p.owner) for (const o of p.owner) if (o.newOwner === -99 && o.oldOwner === 0 && revoltTurn === null) { revoltTurn = o.turn; popAtRevolt = o.population; porAtRevolt = o.porPct; garrAtRevolt = (lastAlive ? lastAlive.garr : null); }
    if (!h || h.rebelState) { if (!h) continue; }
    if (p.lc3 && revoltTurn === null) {
      lastAlive = { garr: p.lc3.garr };
      if (garrMin === null || p.lc3.garr < garrMin) garrMin = p.lc3.garr;
      if (p.lc3.garr === 0 && garrDeadT === null) garrDeadT = p.turn;
    }
    if (revoltTurn !== null && p.turn >= revoltTurn) continue;
    if (typeof h.porPct === 'number' && (minPor === null || h.porPct < minPor)) { minPor = h.porPct; minPorT = p.turn; }
    if (h.population > maxPop) maxPop = h.population;
    if (typeof h.revoltGraceRemaining === 'number') { if (maxGrace === null || h.revoltGraceRemaining > maxGrace) maxGrace = h.revoltGraceRemaining; graceSeq.push(p.turn + ':' + h.revoltGraceRemaining); }
    if (h.revoltWarning) { warnTurns++; if (firstWarn === null) firstWarn = p.turn; }
    if (p.lc3 && (p.lc3.bodyWarn)) { uiTurns++; if (firstWarnUi === null) firstWarnUi = p.turn; }
  }
  const last = r.perTurn[r.perTurn.length - 1];
  rows.push({ label, seed, diff, done: r.done, lastT: last ? last.turn : null, revoltTurn, popAtRevolt, porAtRevolt, minPor, minPorT, maxPop, maxGrace, firstWarn, firstWarnUi, warnTurns, uiTurns, garrMin, garrDeadT, garrAtRevolt, graceSeq: graceSeq.join(' '), err: r.error ? r.error.slice(0, 80) : '' });
}
const want = process.argv.slice(3);
console.log('| seria | ziarno | diff | do tury | bunt (tura) | pop w buncie | por% w buncie | min por% (tura) | maxPop | pierwsze ostrzezenie (silnik/UI) | tury ostrz. silnik/UI | maxGrace | garnizon min / pierwsza tura 0 | uwagi |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const x of rows) {
  if (want.length && !want.includes(x.label)) continue;
  console.log(`| ${x.label} | ${x.seed} | ${x.diff} | ${x.lastT}${x.done ? '' : '*'} | ${x.revoltTurn === null ? 'brak do T' + x.lastT : 'T' + x.revoltTurn} | ${x.popAtRevolt ?? '-'} | ${x.porAtRevolt ?? '-'} | ${x.minPor === null ? '-' : x.minPor.toFixed(1) + ' (T' + x.minPorT + ')'} | ${x.maxPop} | ${x.firstWarn ?? '-'} / ${x.firstWarnUi ?? '-'} | ${x.warnTurns} / ${x.uiTurns} | ${x.maxGrace ?? '-'} | ${x.garrMin ?? '-'} / ${x.garrDeadT ?? '-'} | ${x.err} |`);
}
