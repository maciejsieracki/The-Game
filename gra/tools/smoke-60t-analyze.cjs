'use strict';
const fs = require('fs'), path = require('path');
const S = process.argv[2];
const SEEDS = [4242, 1337, 7, 2026];
const VARS = ['kand', 'base'];
const T_MARK = [10, 20, 30, 40, 50, 60];
const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const parseLine = l => { try { return JSON.parse(l.slice(l.indexOf('{'))); } catch (e) { return {}; } };
const out = {};
for (const seed of SEEDS) for (const v of VARS) {
  const d = path.join(S, 'runs', v + '-' + seed);
  const rec = { seed, v, exists: fs.existsSync(d) };
  if (!rec.exists) { out[v + seed] = rec; continue; }
  const jl = path.join(d, 'seed' + seed + '.jsonl');
  const raw = fs.existsSync(jl) ? fs.readFileSync(jl, 'utf8') : '';
  const rows = raw.trim() ? raw.trim().split('\n').map(l => JSON.parse(l)) : [];
  rec.rows = rows.length; rec.lastTurn = rows.length ? rows[rows.length - 1].turn : null;
  const sumP = path.join(d, 'seed' + seed + '.summary.json');
  const sum = fs.existsSync(sumP) ? JSON.parse(fs.readFileSync(sumP, 'utf8')) : null;
  rec.done = !!sum; rec.stop = sum ? sum.stop : 'BRAK SUMMARY';
  rec.endTurn = sum ? sum.endTurn : null; rec.mapHash = sum ? sum.mapHash : null; rec.wallSec = sum ? sum.wallSec : null;
  rec.counters = sum ? sum.counters : null;
  const ev = path.join(d, 'seed' + seed + '.events.log');
  const evs = fs.existsSync(ev) ? fs.readFileSync(ev, 'utf8').split('\n').filter(Boolean) : [];
  const cerr = evs.filter(l => / console-error /.test(l));
  rec.consoleErr = cerr.length; rec.pageErr = evs.filter(l => / pageerror /.test(l)).length;
  rec.uniqConsoleErr = [...new Set(cerr.map(l => l.slice(l.indexOf('console-error') + 14, l.indexOf('console-error') + 200)))].slice(0, 5);
  rec.blocked = evs.filter(l => /endturn-blocked/.test(l)).length;
  rec.blockers = evs.filter(l => /endturn-blocker/.test(l)).map(parseLine).map(b => b.type + '@' + b.turn);
  rec.handledSum = evs.filter(l => /endturn-result/.test(l)).map(parseLine).reduce((s, r) => s + (r.handled || 0), 0);
  rec.attemptsMax = Math.max(0, ...rows.map(r => r.helperAttempts || 0));
  rec.secMed = med(rows.map(r => r.sec).filter(x => typeof x === 'number'));
  rec.secMax = Math.max(0, ...rows.map(r => r.sec || 0));
  const at = t => rows.find(r => r.turn === t);
  rec.playerCities = {}; rec.aiCities = {}; rec.wars = {}; rec.playerRekruci = {};
  for (const t of T_MARK) {
    const r = at(t);
    if (!r) { rec.playerCities[t] = 'brak'; continue; }
    const p = r.owners.find(o => o.owner === 0);
    rec.playerCities[t] = p ? p.miasta : 0;
    rec.playerRekruci[t] = p ? p.rekruci : null;
    rec.aiCities[t] = r.owners.filter(o => o.owner > 0 && o.miasta > 0).length;
    rec.wars[t] = r.wars ? r.wars.active : null;
  }
  let lossTurn = null;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].owners.find(o => o.owner === 0), b = rows[i].owners.find(o => o.owner === 0);
    if (a && b && a.miasta > 0 && b.miasta === 0) { lossTurn = rows[i].turn; break; }
  }
  rec.playerLossTurn = lossTurn;
  const caps = [];
  for (let i = 1; i < rows.length; i++) {
    const pa = rows[i - 1].owners.find(o => o.owner === 0), pb = rows[i].owners.find(o => o.owner === 0);
    const idsA = new Set(((pa && pa.miastaWojsko) || []).map(c => c.cityId));
    const idsB = new Set(((pb && pb.miastaWojsko) || []).map(c => c.cityId));
    for (const id of idsA) if (!idsB.has(id)) {
      let who = null;
      for (const o of rows[i].owners) if (o.owner !== 0 && (o.miastaWojsko || []).some(c => c.cityId === id)) who = o.owner;
      caps.push({ turn: rows[i].turn, city: id, to: who });
    }
  }
  rec.capEvents = caps.slice(0, 10);
  const bad = [];
  for (const w of ['NaN', 'undefined', 'Infinity']) {
    const n = (raw.match(new RegExp('\\b' + w + '\\b', 'g')) || []).length;
    if (n) bad.push(w + ':' + n);
  }
  let negRes = 0;
  for (const r of rows) for (const o of r.owners) if (o.skarbiec < 0 || o.spichlerz < 0) negRes++;
  rec.negResRows = negRes;
  const turns = rows.map(r => r.turn);
  let gap = 0;
  for (let i = 1; i < turns.length; i++) if (turns[i] !== turns[i - 1] + 1) gap++;
  rec.turnGaps = gap; rec.anomalies = bad;
  out[v + seed] = rec;
}
fs.writeFileSync(path.join(S, 'analysis.json'), JSON.stringify(out, null, 1));
for (const k in out) {
  const r = out[k];
  console.log(k, 'rows', r.rows, 'last', r.lastTurn, 'stop', r.stop, 'map', r.mapHash, 'pl', JSON.stringify(r.playerCities), 'ai', JSON.stringify(r.aiCities), 'wars', JSON.stringify(r.wars), 'loss', r.playerLossTurn, 'cap', JSON.stringify(r.capEvents || []).slice(0, 200), 'blk', r.blocked, JSON.stringify(r.blockers), 'sec', r.secMed, r.secMax, 'ce', r.consoleErr, r.pageErr, 'anom', JSON.stringify(r.anomalies), r.negResRows, r.turnGaps);
}
