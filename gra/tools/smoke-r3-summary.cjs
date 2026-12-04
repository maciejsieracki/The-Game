'use strict';
/**
 * smoke-r3-summary.cjs -- R-WEB-FULL-GAME-SMOKE-60T-MAX (runda 3): zbiorcza analiza 8 partii (ziarna x {kand, base}).
 * Tylko ODCZYT. Wejscie: katalog <root> z podkatalogami `<kand|base>-<ziarno>` (wyjscie smoke-maxsettings-driver.cjs
 * = ai-economy-measure-run.cjs: seed<S>.jsonl / .summary.json / .events.log / .console.json / .probe.jsonl / .settings-readback.json).
 * Uzycie: node smoke-r3-summary.cjs <root> [--json <plik>] [--seeds 4242,1337,7,2026]
 * UWAGA (obrona r3, zarzut 5): dowody w evidence/r3 sa ZACOMMITOWANE jako *.gz. Przed uruchomieniem
 * rozpakuj je na KOPII katalogu (np. `gunzip -k -r <kopia>`); na plikach .gz narzedzie zwraca BRAK i puste kolumny.
 */
const fs = require('fs');
const path = require('path');

const ROOT = process.argv[2];
const argv = process.argv;
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const SEEDS = opt('seeds', '4242,1337,7,2026').split(',').map(Number);
const VARS = ['kand', 'base'];
const MARKS = [10, 20, 30, 40, 50, 60];
const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const readJson = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (_) { return null; } };
const readLines = p => { try { return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean); } catch (_) { return []; } };
const parseLine = l => { try { return JSON.parse(l.slice(l.indexOf('{'))); } catch (_) { return {}; } };

function analyze(v, seed) {
  const d = path.join(ROOT, v + '-' + seed);
  const rec = { v, seed, exists: fs.existsSync(d) };
  if (!rec.exists) return rec;
  const f = ext => path.join(d, `seed${seed}.${ext}`);
  const rows = readLines(f('jsonl')).map(l => JSON.parse(l));
  const sum = readJson(f('summary.json'));
  rec.rows = rows.length;
  rec.firstTurn = rows.length ? rows[0].turn : null;
  rec.lastTurn = rows.length ? rows[rows.length - 1].turn : null;
  // summary bywa nadpisany przez wznowienie (resumed run: mapHash=null, wallSec=0) -- mapHash/wallSec z PIERWSZEGO PODSUMOWANIA w stdout.log
  let first = null;
  try { const m = /\[econ\] PODSUMOWANIE (\{.*\})/.exec(fs.readFileSync(path.join(d, 'stdout.log'), 'utf8')); if (m) first = JSON.parse(m[1]); } catch (_) { /* brak */ }
  rec.summary = sum ? { endTurn: (first || sum).endTurn, stop: (first || sum).stop, mapHash: (first && first.mapHash) || sum.mapHash, wallSec: (first || sum).wallSec, counters: (first || sum).counters, resumedOverwrite: !!(first && sum && sum.resumed) } : null;
  const ev = readLines(f('events.log'));
  rec.blockers = ev.filter(l => /endturn-blocker/.test(l)).map(parseLine).map(b => (b.type || '?') + '@' + b.turn);
  rec.consoleErrorEvents = ev.filter(l => / console-error /.test(l)).length;
  rec.pageErrorEvents = ev.filter(l => / pageerror /.test(l)).length;
  rec.crashEvents = ev.filter(l => / crash /.test(l)).length;
  const cj = readJson(f('console.json'));
  rec.console = cj ? { unique: cj.unique, total: cj.total, byType: cj.items.reduce((a, x) => { a[x.type] = (a[x.type] || 0) + x.count; return a; }, {}), items: cj.items.map(x => ({ type: x.type, count: x.count, firstTurn: x.firstTurn, text: x.text.slice(0, 160) })) } : null;
  rec.readback = readJson(f('settings-readback.json'));
  // anomalie liczbowe
  const bad = { nonFinite: 0, negTreasury: 0, negGranary: 0, examples: [] };
  for (const r of rows) for (const o of (r.owners || [])) {
    for (const k of ['skarbiec', 'spichlerz', 'jednostkiWojskowe', 'jednostkiCywilne', 'miasta', 'sumaLudkow']) {
      if (typeof o[k] !== 'number' || !Number.isFinite(o[k])) { bad.nonFinite++; if (bad.examples.length < 5) bad.examples.push({ turn: r.turn, owner: o.owner, k, v: o[k] }); }
    }
    if (typeof o.skarbiec === 'number' && o.skarbiec < 0) bad.negTreasury++;
    if (typeof o.spichlerz === 'number' && o.spichlerz < 0) bad.negGranary++;
  }
  rec.anomalies = bad;
  const turns = rows.map(r => r.turn);
  rec.turnGaps = []; for (let i = 1; i < turns.length; i++) if (turns[i] !== turns[i - 1] + 1) rec.turnGaps.push([turns[i - 1], turns[i]]);
  rec.secMed = med(rows.map(r => r.sec).filter(x => typeof x === 'number'));
  rec.secMax = Math.max(0, ...rows.map(r => r.sec || 0));
  const at = t => rows.find(r => r.turn === t);
  const own = (r, id) => r && r.owners.find(o => o.owner === id);
  rec.playerCities = {}; rec.aiCities = {}; rec.wars = {};
  for (const t of MARKS) {
    const r = at(t);
    if (!r) { rec.playerCities[t] = null; rec.aiCities[t] = null; rec.wars[t] = null; continue; }
    const p = own(r, 0);
    rec.playerCities[t] = p ? p.miasta : 0;
    rec.aiCities[t] = r.owners.filter(o => o.owner > 0 && o.miasta > 0).length;
    rec.wars[t] = r.wars ? r.wars.active : null;
  }
  rec.warsMax = Math.max(0, ...rows.map(r => (r.wars && r.wars.active) || 0));
  // utrata miasta gracza (z rzedow) + dziennik zmian wlasciciela (probe)
  rec.playerLossTurn = null;
  for (let i = 1; i < rows.length; i++) {
    const a = own(rows[i - 1], 0), b = own(rows[i], 0);
    if (a && b && a.miasta > 0 && b.miasta === 0) { rec.playerLossTurn = rows[i].turn; break; }
  }
  const probe = readLines(f('probe.jsonl')).map(l => JSON.parse(l));
  rec.probeRows = probe.length;
  const changes = []; const campByTurn = {};
  for (const p of probe) { campByTurn[p.turn] = p.campaigns; for (const c of p.newOwnerChanges || []) changes.push({ turn: p.turn, ...c }); }
  rec.ownerChanges = changes.length;
  rec.ownerChangesByPath = changes.reduce((a, c) => { a[c.path] = (a[c.path] || 0) + 1; return a; }, {});
  rec.playerCityLosses = changes.filter(c => c.oldOwner === 0).map(c => ({ turn: c.turn, city: c.cityId, from: c.oldOwner, to: c.newOwner, path: c.path, population: c.population, barbarian: c.newOwner === -1 }));
  rec.playerCityGains = changes.filter(c => c.newOwner === 0).map(c => ({ turn: c.turn, city: c.cityId, from: c.oldOwner, path: c.path }));
  // zajecia PUSTYCH miast (przed tura: wojsko==0 w miastaWojsko poprzedniego wiersza)
  const empties = [];
  for (const c of changes) {
    if (c.path !== 'applyCityCaptureToMap') continue;
    const prev = at(c.turn - 1);
    const po = own(prev, c.oldOwner);
    const entry = po && (po.miastaWojsko || []).find(x => x.cityId === c.cityId);
    const camps = campByTurn[c.turn];
    const camp = Array.isArray(camps) ? camps.find(x => x.owner === c.newOwner) : null;
    empties.push({ turn: c.turn, city: c.cityId, from: c.oldOwner, to: c.newOwner, garrisonBefore: entry ? entry.wojsko : null, victimIsPlayer: c.oldOwner === 0, byBarbarian: c.newOwner === -1, campaignOfCapturer: camp ? { stage: camp.stage, gather: camp.gather, target: camp.target } : null });
  }
  rec.captures = empties;
  rec.aiTakesEmptyCity = empties.filter(e => e.garrisonBefore === 0 && !e.byBarbarian);
  rec.aiTakesEmptyPlayerCity = rec.aiTakesEmptyCity.filter(e => e.victimIsPlayer);
  rec.playerCityEmptyTurns = rows.filter(r => { const p = own(r, 0); return p && (p.miastaWojsko || []).some(x => x.wojsko === 0); }).map(r => r.turn);
  // garnizony AI w T50..T60
  rec.aiGarrisonT50_60 = {};
  for (let t = 50; t <= 60; t++) {
    const r = at(t); if (!r) continue;
    let n = 0, empty = 0, sum = 0; const per = {};
    for (const o of r.owners) if (o.owner > 0) for (const c of (o.miastaWojsko || [])) { n++; sum += c.wojsko; if (c.wojsko === 0) empty++; per[c.cityId] = c.wojsko; }
    rec.aiGarrisonT50_60[t] = { cities: n, empty, mean: n ? +(sum / n).toFixed(2) : null, per };
  }
  rec.hashes = rows.reduce((a, r) => { a[r.turn] = r.stateHash; return a; }, {});
  rec._rows = rows;
  return rec;
}

const results = {};
for (const seed of SEEDS) for (const v of VARS) results[v + '-' + seed] = analyze(v, seed);

// porownanie kand vs base przy rownym mapHash
const pairs = [];
for (const seed of SEEDS) {
  const k = results['kand-' + seed], b = results['base-' + seed];
  const p = { seed, mapHashKand: k.summary && k.summary.mapHash, mapHashBase: b.summary && b.summary.mapHash };
  p.sameMap = !!p.mapHashKand && p.mapHashKand === p.mapHashBase;
  if (p.sameMap) {
    const common = Object.keys(k.hashes).map(Number).filter(t => b.hashes[t] !== undefined).sort((x, y) => x - y);
    p.turnsCompared = common.length;
    p.firstStateHashDiff = common.find(t => k.hashes[t] !== b.hashes[t]) || null;
    const kr = Object.fromEntries(k._rows.map(r => [r.turn, r])), br = Object.fromEntries(b._rows.map(r => [r.turn, r]));
    const diffs = [];
    for (const t of common) {
      for (const ko of kr[t].owners) {
        const bo = br[t].owners.find(o => o.owner === ko.owner);
        if (!bo) { diffs.push({ turn: t, owner: ko.owner, field: 'owner-missing-in-base' }); continue; }
        for (const fld of ['miasta', 'jednostkiWojskowe', 'jednostkiCywilne', 'skarbiec', 'spichlerz', 'sumaLudkow', 'rekruci']) {
          if (ko[fld] !== bo[fld]) diffs.push({ turn: t, owner: ko.owner, field: fld, kand: ko[fld], base: bo[fld] });
        }
        const kg = JSON.stringify((ko.miastaWojsko || []).map(c => [c.cityId, c.wojsko])), bg = JSON.stringify((bo.miastaWojsko || []).map(c => [c.cityId, c.wojsko]));
        if (kg !== bg) diffs.push({ turn: t, owner: ko.owner, field: 'garnizony', kand: (ko.miastaWojsko || []).filter(c => !(bo.miastaWojsko || []).some(x => x.cityId === c.cityId && x.wojsko === c.wojsko)).map(c => c.cityId + ':' + c.wojsko).slice(0, 6), base: (bo.miastaWojsko || []).filter(c => !(ko.miastaWojsko || []).some(x => x.cityId === c.cityId && x.wojsko === c.wojsko)).map(c => c.cityId + ':' + c.wojsko).slice(0, 6) });
      }
    }
    const key = c => `${c.turn}|${c.city}|${c.from}->${c.to}`;
    const kset = new Map(k.captures.map(c => [key(c), c])), bset = new Map(b.captures.map(c => [key(c), c]));
    p.captureKandOnly = [...kset.entries()].filter(([x]) => !bset.has(x)).map(([, c]) => c);
    p.captureBaseOnly = [...bset.entries()].filter(([x]) => !kset.has(x)).map(([, c]) => c);
    p.firstDataDiffTurn = diffs.length ? Math.min(...diffs.map(x => x.turn)) : null;
    p.dataDiffTurns = [...new Set(diffs.map(x => x.turn))].slice(0, 30);
    p.dataDiffSample = diffs.slice(0, 12);
    p.dataDiffCount = diffs.length;
  }
  pairs.push(p);
}

const merged = new Map();
for (const r of Object.values(results)) if (r.console) for (const it of r.console.items) {
  const nk = it.type + '|' + it.text.replace(/\d+(\.\d+)?/g, '#').slice(0, 140);
  const m = merged.get(nk) || { type: it.type, text: it.text.slice(0, 140), kand: 0, base: 0, games: 0 };
  m[r.v] += it.count; m.games++; merged.set(nk, m);
}
const consoleMerged = [...merged.values()].sort((a, b) => (b.kand + b.base) - (a.kand + a.base));
for (const r of Object.values(results)) delete r._rows;
const out = { root: ROOT, results, pairs, consoleMerged };
const jf = opt('json', null);
if (jf) fs.writeFileSync(jf, JSON.stringify(out, null, 1));

// tabela markdown
const L = [];
L.push('| Ziarno | Wariant | mapHash | tura koncowa / stop | miasta gracza T10..T60 | miasta AI T10..T60 | wojny T40/50/60 (max) | utrata miasta gracza | blokady | czas tury med/max s | konsola err/warn |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const seed of SEEDS) for (const v of VARS) {
  const r = results[v + '-' + seed];
  if (!r.exists) { L.push(`| ${seed} | ${v} | BRAK | | | | | | | | |`); continue; }
  const s = r.summary || {};
  const loss = r.playerCityLosses.length ? r.playerCityLosses.map(x => `T${x.turn} ${x.city} ${x.from}->${x.to} (${x.path})`).join('; ') : 'brak';
  const cn = r.console ? `${(r.console.byType.error || 0) + r.pageErrorEvents}/${r.console.byType.warning || 0}` : 'n/d';
  L.push(`| ${seed} | ${v} | ${s.mapHash || 'n/d'} | ${s.endTurn || r.lastTurn}/${s.stop === null ? 'null' : (s.stop ? JSON.stringify(s.stop.reason) : 'brak summary')} | ${MARKS.map(t => r.playerCities[t]).join(',')} | ${MARKS.map(t => r.aiCities[t]).join(',')} | ${[40, 50, 60].map(t => r.wars[t]).join('/')} (${r.warsMax}) | ${loss} | ${r.blockers.join(', ') || '-'} | ${r.secMed}/${r.secMax} | ${cn} |`);
}
console.log(L.join('\n'));
console.log('\nPARY kand vs base:');
for (const p of pairs) console.log(JSON.stringify({ seed: p.seed, sameMap: p.sameMap, mapHashKand: p.mapHashKand, mapHashBase: p.mapHashBase, turnsCompared: p.turnsCompared, firstStateHashDiff: p.firstStateHashDiff, firstDataDiffTurn: p.firstDataDiffTurn, dataDiffTurns: p.dataDiffTurns }));
