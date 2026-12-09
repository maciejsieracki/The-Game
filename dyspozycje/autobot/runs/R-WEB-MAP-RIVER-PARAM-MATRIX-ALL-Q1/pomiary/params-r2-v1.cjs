'use strict';
// R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1 (obrona r2): addendum do PARAMETRY-MACIERZE.md.
// (1) rozklad mas lądu z realnych map (pliki masy-*.json z params-mass-v1.cjs),
// (2) macierze G-MEAS-* liczone REALNYMI funkcjami gra/src dla zmierzonej masy,
// (3) macierze profilu rzek masa x profil i profil per mapa (funkcje nieeksportowane: KOPIA 1:1 z gen-helpers.ts),
// (4) niezalezna kontrola 15 komorek: wywolania funkcji z etykiet wierszy/kolumn, porownanie z parametry-macierze.json.
// Uzycie: ESBUILD_PATH=<esbuild/lib/main.js> node params-r2-v1.cjs <katalog-gra> <katalog-bundla-poza-repo> <katalog-z-masy-json> <katalog-runu>
const path = require('path');
const fs = require('fs');
const esbuild = require(process.env.ESBUILD_PATH);
const here = __dirname;
const [gra, bundleDir, massDir, runDir] = process.argv.slice(2);
const bundle = path.join(bundleDir, 'params-r2-bundle-v1.cjs');
esbuild.buildSync({
  entryPoints: [path.join(here, 'params-r2-entry-v1.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const F = require(bundle);

const TIER = { 'Mało': 'low', 'Normalnie': 'medium', 'Dużo': 'high' };
const LEVELS = ['Mało', 'Normalnie', 'Dużo'];
const TYPES = ['pangea', 'kontynenty', 'wyspy', 'ziemia'];
const SIZE_KEYS = ['malenki', 'maly', 'standardowy', 'duzy', 'ogromny', 'superogromny'];
const SIZE_LBL = { malenki: 'malenki 76×52', maly: 'maly 108×74', standardowy: 'standardowy 168×120', duzy: 'duzy 240×168', ogromny: 'ogromny 336×238', superogromny: 'superogromny 672×476' };
const dimsOf = (k) => F.ROZMIAR_DIMS[k];

// ---- (1) dane pomiarowe ----
const meas = {};
for (const f of fs.readdirSync(massDir).filter((x) => /^[ABC]-.*\.json$/.test(x))) {
  for (const r of JSON.parse(fs.readFileSync(path.join(massDir, f), 'utf8')).wiersze) {
    const key = `${r.typ}|${r.rozmiar}`;
    (meas[key] = meas[key] || []).push(r);
  }
}
const seedRows = (typ, size) => (meas[`${typ}|${size}`] || []).slice().sort((a, b) => a.ziarno - b.ziarno);
const ref = (typ, size) => seedRows(typ, size).find((r) => r.ziarno === 42); // masa referencyjna = ziarno 42
const slash = (arr) => arr.join(' / ');

// ---- (2) macierze z pomiaru ----
const mats = [];
const addM = (m) => mats.push(m);
addM({
  id: 'M-MASS-COUNT', parametr: 'liczba mas lądu (spójne składowe) po generacji — ZMIERZONE',
  rowHdr: 'typ lądu', colHdr: 'rozmiar', rows: TYPES, cols: SIZE_KEYS,
  f: (t, s) => { const rs = seedRows(t, s); return rs.length ? slash(rs.map((r) => r.liczbaMas)) : 'NIE_ZMIERZONO'; },
  uwaga: 'Wartość: ziarna 42 / 7 / 123 (dla Ogromny i Super Huge tylko 42 — czas, patrz M-MASS-TIME).',
});
addM({
  id: 'M-MASS-MAX', parametr: 'największa masa lądu (hexy) — ZMIERZONE',
  rowHdr: 'typ lądu', colHdr: 'rozmiar', rows: TYPES, cols: SIZE_KEYS,
  f: (t, s) => { const rs = seedRows(t, s); return rs.length ? slash(rs.map((r) => r.najwieksza)) : 'NIE_ZMIERZONO'; },
  uwaga: 'Porównaj z arytmetycznym lądem w G-TYP-LAND: największa masa jest wyraźnie mniejsza niż cały ląd dla Wysp i Kontynentów.',
});
addM({
  id: 'M-MASS-MED', parametr: 'mediana masy lądu (hexy) — ZMIERZONE',
  rowHdr: 'typ lądu', colHdr: 'rozmiar', rows: TYPES, cols: SIZE_KEYS,
  f: (t, s) => { const rs = seedRows(t, s); return rs.length ? slash(rs.map((r) => r.mediana)) : 'NIE_ZMIERZONO'; },
  uwaga: 'Wartość: ziarna 42 / 7 / 123.',
});
addM({
  id: 'M-MASS-TIME', parametr: 'czas generacji mapy (ms, pojedynczy proces, 4 procesy równolegle na 4 rdzeniach) — ZMIERZONE',
  rowHdr: 'typ lądu', colHdr: 'rozmiar', rows: TYPES, cols: SIZE_KEYS,
  f: (t, s) => { const rs = seedRows(t, s); return rs.length ? slash(rs.map((r) => r.czasMs)) : 'NIE_ZMIERZONO'; },
  uwaga: 'Czas informacyjny: rzeki liczone w tej samej generacji (riversMain/riversFill). Nie jest parametrem gry.',
});

// G-MEAS-* : wartości realnych funkcji dla masy referencyjnej (ziarno 42, największa masa)
const rowsTS = [];
for (const t of TYPES) for (const s of SIZE_KEYS) rowsTS.push({ t, s });
const tsLbl = ({ t, s }) => `${t} · ${SIZE_LBL[s]}`;
const refMass = ({ t, s }) => { const r = ref(t, s); return r ? r.najwieksza : null; };

addM({
  id: 'G-MEAS-QUOTA', parametr: 'riversQuotaForLandMass(największa masa zmierzona, poziom) — realna funkcja', zrodlo: 'gen-helpers.ts:5418',
  rowHdr: 'typ · rozmiar', colHdr: 'poziom „Rzeki”', rows: rowsTS, cols: LEVELS,
  rowLabel: tsLbl, colLabel: (l) => l,
  f: (x, l) => { const m = refMass(x); return m == null ? 'NIE_ZMIERZONO' : F.riversQuotaForLandMass(m, TIER[l]); },
  uwaga: 'Wejście: największa masa lądu z ziarna 42 (M-MASS-MAX). Zamiast arytmetycznego lądu z G-TYP-QUOTA.',
});
addM({
  id: 'G-MEAS-MOUTH', parametr: 'maxMouthGapForLandSize(największa masa zmierzona, w, h) — realna funkcja', zrodlo: 'gen-helpers.ts:5860',
  rowHdr: 'typ · rozmiar', colHdr: 'wynik', rows: rowsTS, cols: ['odstęp ujść'],
  rowLabel: tsLbl, colLabel: (l) => l,
  f: (x) => { const m = refMass(x); if (m == null) return 'NIE_ZMIERZONO'; const [w, h] = dimsOf(x.s); return F.maxMouthGapForLandSize(m, w, h); },
});
addM({
  id: 'G-MEAS-COVERAVG', parametr: 'riverInteriorCoverGoal(największa masa, pole mapy, poziom).avg — realna funkcja', zrodlo: 'gen-helpers.ts:12179',
  rowHdr: 'typ · rozmiar', colHdr: 'poziom „Rzeki”', rows: rowsTS, cols: LEVELS,
  rowLabel: tsLbl, colLabel: (l) => l,
  f: (x, l) => { const m = refMass(x); if (m == null) return 'NIE_ZMIERZONO'; const [w, h] = dimsOf(x.s); return Number(F.riverInteriorCoverGoal(m, w * h, TIER[l]).avg.toFixed(4)); },
});
addM({
  id: 'G-MEAS-OVER5', parametr: 'riverInteriorCoverGoal(największa masa, pole mapy, poziom).over5Share — realna funkcja', zrodlo: 'gen-helpers.ts:12179',
  rowHdr: 'typ · rozmiar', colHdr: 'poziom „Rzeki”', rows: rowsTS, cols: LEVELS,
  rowLabel: tsLbl, colLabel: (l) => l,
  f: (x, l) => { const m = refMass(x); if (m == null) return 'NIE_ZMIERZONO'; const [w, h] = dimsOf(x.s); return Number((F.riverInteriorCoverGoal(m, w * h, TIER[l]).over5Share * 100).toFixed(4)) + '%'; },
});

// ---- (3) profil rzek: KOPIE 1:1 z gen-helpers.ts (funkcje nieeksportowane) ----
const HUGE_LAND_MASS_HEXES = 4800; const LARGE_MAP_TOTAL_LAND_HEXES = 5000; const LARGE_MAP_MASS_HEXES = 800; // gen-helpers.ts:10436-10438
function riverRoundProfile(massSize, perf) { // gen-helpers.ts:10440-10452
  if (perf.pangeaSingleMass) return 'pangea';
  if (massSize >= HUGE_LAND_MASS_HEXES) return 'huge-mass';
  if (perf.largeMapPerf) {
    if (massSize >= 2000 || perf.totalLandHexes >= LARGE_MAP_TOTAL_LAND_HEXES) return 'huge-mass';
    if (massSize >= LARGE_MAP_MASS_HEXES) return 'large-map';
    return 'large-map';
  }
  return 'normal';
}
function idleBreakLimit(profile, massSize) { // gen-helpers.ts:10454-10460
  if (profile === 'pangea') return 1;
  if (profile === 'huge-mass') return 2;
  if (profile === 'large-map') return 2;
  return massSize >= HUGE_LAND_MASS_HEXES ? 3 : 999;
}
function massRiverCoveragePasses(massSize, profile = 'normal') { // gen-helpers.ts:10463-10480 (fragment)
  const base = Math.max(6, Math.min(24, 6 + Math.floor(Math.sqrt(massSize / 300))));
  if (profile === 'normal') return base;
  if (profile === 'large-map') return Math.max(3, Math.min(8, 3 + Math.floor(Math.sqrt(massSize / 700))));
  if (profile === 'huge-mass') return Math.max(2, Math.min(5, 2 + Math.floor(Math.sqrt(massSize / 1200))));
  if (profile === 'pangea') return Math.max(3, Math.min(8, 3 + Math.floor(Math.sqrt(massSize / 6000))));
  return Math.max(2, Math.min(4, 2 + Math.floor(Math.sqrt(massSize / 2500))));
}
function riverProximityMaxRounds(massSize, profile = 'normal') { // gen-helpers.ts:10471-10481
  const base = Math.max(16, Math.min(48, 12 + Math.floor(massSize / 350)));
  if (profile === 'normal') return Math.min(52, base + 6);
  if (profile === 'large-map') return Math.max(6, Math.min(14, 6 + Math.floor(massSize / 1200)));
  if (profile === 'huge-mass') return Math.max(6, Math.min(12, 6 + Math.floor(massSize / 2000)));
  return Math.max(3, Math.min(6, 3 + Math.floor(massSize / 4000)));
}
function riverTraceBudgetForSeaDist(sea, minLen, maxLen, largeMapPerf) { // gen-helpers.ts:10386-10397
  const raw = Math.max(maxLen, minLen + 24, Math.ceil(sea * 3) + minLen);
  const inlandBonus = Math.min(16, Math.floor(sea / 3));
  if (!largeMapPerf) return raw + inlandBonus;
  return Math.max(maxLen, Math.min(raw, maxLen + Math.ceil(sea * 2) + 24)) + inlandBonus;
}
const PROFILES = ['normal', 'large-map', 'huge-mass', 'pangea'];
const MASSES = [57, 100, 400, 930, 1100, 2000, 4800, 5000];
addM({
  id: 'P-MASS-PROFILE', parametr: 'masa × profil: idleBreakLimit / massRiverCoveragePasses / riverProximityMaxRounds (KOPIA funkcji nieeksportowanych)', zrodlo: 'gen-helpers.ts:10436-10481',
  rowHdr: 'masa lądu (hexy)', colHdr: 'profil', rows: MASSES, cols: PROFILES,
  rowLabel: (m) => `${m} pól`, colLabel: (p) => p,
  f: (m, p) => `idle ${idleBreakLimit(p, m)} / passes ${massRiverCoveragePasses(m, p)} / rundy ${riverProximityMaxRounds(m, p)}`,
  uwaga: 'Wzory ręcznie skopiowane 1:1 z gen-helpers.ts (nie wywołanie gry). Wartości dla ustalonych mas — zgodnie z pkt B dispatchu.',
});
addM({
  id: 'P-MAP-PROFILE', parametr: 'profil rzek per mapa (riverRoundProfile) dla największej masy zmierzonej', zrodlo: 'gen-helpers.ts:10404-10452 (kopia), newGameMapDefaults.ts:294 (realne areaScale)',
  rowHdr: 'typ · rozmiar', colHdr: 'wynik', rows: rowsTS, cols: ['profil · idle · passes · rundy'],
  rowLabel: tsLbl, colLabel: (l) => l,
  f: (x) => {
    const r = ref(x.t, x.s); if (!r) return 'NIE_ZMIERZONO';
    const [w, h] = dimsOf(x.s); const area = F.riverMapAreaScale(w, h);
    const perf = { pangeaSingleMass: r.liczbaMas === 1, largeMapPerf: area >= 1.35, totalLandHexes: r.lad };
    const p = riverRoundProfile(r.najwieksza, perf);
    return `${p} · idle ${idleBreakLimit(p, r.najwieksza)} · passes ${massRiverCoveragePasses(r.najwieksza, p)} · rundy ${riverProximityMaxRounds(r.najwieksza, p)}`;
  },
  uwaga: 'pangeaSingleMass = masa jedna (ziarno 42); largeMapPerf = areaScale ≥ 1,35 (realne riverMapAreaScale).',
});
addM({
  id: 'D-SEATRACE', parametr: 'riverTraceBudgetForSeaDist(odległość od morza, minLen, maxLen, largeMapPerf) — KOPIA funkcji (Normalnie)', zrodlo: 'gen-helpers.ts:10386-10397; minLen/maxLen realne (resolveRiverMapParams)',
  rowHdr: 'rozmiar', colHdr: 'odległość od morza (hexy)', rows: SIZE_KEYS, cols: [5, 10, 20, 40],
  rowLabel: (s) => SIZE_LBL[s], colLabel: (d) => `${d}`,
  f: (s, d) => {
    const [w, h] = dimsOf(s); const p = F.resolveRiverMapParams('medium', w, h); const area = F.riverMapAreaScale(w, h);
    return riverTraceBudgetForSeaDist(d, p.minLen, p.maxLen, area >= 1.35);
  },
  uwaga: 'Budżet śladu rzeki w krokach. Poziom Normalnie; minLen/maxLen z realnego resolveRiverMapParams.',
});

// ---- render ----
const esc = (s) => String(s);
function renderM(m) {
  const rl = m.rowLabel || ((x) => (typeof x === 'string' ? (SIZE_LBL[x] || x) : x));
  const cl = m.colLabel || ((x) => (typeof x === 'string' ? (SIZE_LBL[x] || x) : x));
  const head = `| ${m.rowHdr} \\ ${m.colHdr} | ${m.cols.map((c) => cl(c)).join(' | ')} |`;
  const sep = `|---|${m.cols.map(() => '---').join('|')}|`;
  const body = m.rows.map((r) => `| ${rl(r)} | ${m.cols.map((c) => esc(m.f(r, c))).join(' | ')} |`);
  return [`### ${m.id} — ${m.parametr}`, '', `Źródło: \`${m.zrodlo || 'pomiar'}\``, m.uwaga ? `\nUwaga: ${m.uwaga}` : '', '', head, sep, ...body, ''].join('\n');
}
const out = [];
out.push('# Addendum R2 — rozkład mas lądu i macierze z realnych map (R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1, obrona r2)', '');
out.push('Wszystkie wartości z tego pliku są liczone skryptem `pomiary/params-r2-v1.cjs` z danych `pomiary/masy-*.json` (surowe wyjście `pomiary/params-mass-v1.cjs`, realny `generateMap` + `groupLandMassKeys` z gra/src). Gra nie jest zmieniana.', '');
out.push('Typ lądu: masa referencyjna to największa spójna masa lądu z ziarna 42 (realny pomiar). Macierze G-MEAS-* zastępują przybliżenie „cały ląd = jedna masa” (G-TYP-* w PARAMETRY-MACIERZE.md, które należy traktować jako NIEAKTUALNE dla Wysp i Kontynentów).', '');
for (const m of mats) out.push(renderM(m));

// ---- (4) niezależna kontrola: 15 komórek, wywołania z etykiet ----
const jsonMats = JSON.parse(fs.readFileSync(path.join(runDir, 'parametry-macierze.json'), 'utf8')).macierze;
const jm = (id) => jsonMats.find((x) => x.id === id);
const parseSize = (lbl) => SIZE_KEYS.find((k) => lbl.startsWith(k));
const parseLevel = (lbl) => lbl.split(' · ').pop();
const parseMass = (lbl) => Number(lbl.split(' ')[0]);
const checkers = {
  'A-AREA': (row) => F.riverMapAreaScale(...dimsOf(parseSize(row))),
  'B01-minLen': (row, col) => F.resolveRiverMapParams(TIER[col], ...dimsOf(parseSize(row))).minLen,
  'B02-maxLen': (row, col) => F.resolveRiverMapParams(TIER[col], ...dimsOf(parseSize(row))).maxLen,
  'B03-mainCell': (row, col) => F.resolveRiverMapParams(TIER[col], ...dimsOf(parseSize(row))).mainCell,
  'B10-minInlandFromSea': (row, col) => F.resolveRiverMapParams(TIER[col], ...dimsOf(parseSize(row))).minInlandFromSea,
  'B14-expandSourceRadius': (row, col) => F.resolveRiverMapParams(TIER[col], ...dimsOf(parseSize(row))).expandSourceRadius,
  'F-QUOTA': (row, col) => F.riversQuotaForLandMass(parseMass(row), TIER[col]),
  'F-MOUTHGAP': (row, col) => F.maxMouthGapForLandSize(parseMass(row), ...dimsOf(col)),
  'F-COVERAVG': (row, col) => F.riverInteriorCoverGoal(parseMass(row), ...((d) => [d[0] * d[1]])(dimsOf(parseSize(col))), TIER[parseLevel(col)]).avg,
  'F-COVEROVER5': (row, col) => F.riverInteriorCoverGoal(parseMass(row), ...((d) => [d[0] * d[1]])(dimsOf(parseSize(col))), 'high').over5Share,
  'D-MEDNET': (row, col) => (col === 'mediumTributaryMinNetLen' ? F.mediumTributaryMinNetLen(...dimsOf(parseSize(row))) : F.mainRiverCoastMouthMaxGapForDims(...dimsOf(parseSize(row)))),
};
// Komórki kandydujące (ta sama pula dla wszystkich sprawdzanych macierzy)
const pool = [];
for (const id of Object.keys(checkers)) {
  const m = jm(id); if (!m) continue;
  m.wiersze.forEach((r, i) => m.kolumny.forEach((c, j) => pool.push({ id, r, c, cell: m.komorki[i][j] })));
}
let seed = 2026; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const picks = [];
const used = new Set();
while (picks.length < 15) { const k = Math.floor(rnd() * pool.length); if (used.has(k)) continue; used.add(k); picks.push(pool[k]); }
const tolOk = (a, b) => (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) <= Math.max(0.0015, 0.001 * Math.abs(b)) : a === b;
const checkRows = [];
let okCount = 0;
for (const p of picks) {
  const direct = checkers[p.id](p.r, p.c);
  const ok = tolOk(typeof direct === 'number' ? Number(direct.toFixed(4)) : direct, p.cell);
  if (ok) okCount++;
  checkRows.push(`| ${p.id} | ${p.r} | ${p.c} | ${p.cell} | ${typeof direct === 'number' ? Number(direct.toFixed(4)) : direct} | ${ok ? 'TAK' : 'NIE'} |`);
}
out.push('## Kontrola niezależna (15 komórek, losowanie LCG seed 2026)', '');
out.push('Wywołania realnych funkcji z etykiet wiersza/kolumny (osobny kod, nie ta sama ścieżka co generator macierzy). Próbka losowana z puli komórek macierzy: A-AREA, B01, B02, B03, B10, B14, F-QUOTA, F-MOUTHGAP, F-COVERAVG, F-COVEROVER5, D-MEDNET.', '');
out.push('| macierz | wiersz | kolumna | wartość w macierzy | wywołanie bezpośrednie | zgodność |', '|---|---|---|---|---|---|');
out.push(...checkRows, '', `WYNIK KONTROLI: ${okCount}/15 zgodnych.`, '');

fs.writeFileSync(path.join(runDir, 'PARAMETRY-MACIERZE-R2.md'), out.join('\n') + '\n');
const jsonOut = { ticket: 'R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1', wersja: 'r2', masy: meas, macierze: mats.map((m) => ({ id: m.id, parametr: m.parametr, wiersze: m.rows.map((r) => (m.rowLabel ? m.rowLabel(r) : r)), kolumny: m.cols.map((c) => (m.colLabel ? m.colLabel(c) : c)), komorki: m.rows.map((r) => m.cols.map((c) => m.f(r, c))) })), kontrola: { wynik: `${okCount}/15`, probka: checkRows } };
fs.writeFileSync(path.join(runDir, 'parametry-macierze-r2.json'), JSON.stringify(jsonOut, null, 2) + '\n');
process.stdout.write(`kontrola ${okCount}/15; macierze R2: ${mats.length}\n`);
