'use strict';
/**
 * R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (decyzja Q130=A).
 * Lucznicy atakujacego, ktorych linie tworzy piechota zamrozona przez blokade muru (M2), maja wyjsc na pozycje strzalu i strzelac.
 * Koniec bitwy bez zmian: atakujacy wygrywa tylko gdy wszyscy obroncy sa wyeliminowani (martwi lub rozbici, _checkEnd),
 * w pozostalych przypadkach remis po 150 rundach.
 *
 * Sondy (fixture, tools/battle-siege-archers-advance-when-infantry-frozen-entry.ts):
 *   sc=siege-archers-advance-frozen  -- sonda zasiegu (8 tur): lucznicy maja wejsc na kol. >= 37 i strzelac.
 *   sc=siege-archers-mixed&static=1  -- straznik galezi niezamrozonej: niezamrozona linia (f1) stoi na kol. 33; lucznik nie
 *                                       wychodzi przed nia (maxExcess <= 0), a strzelac nie moze (brak pozycji przed linia).
 *                                       Wykrywa mutacje MA (+8 kolumn luzu w straznik): maxExcess 4, strzaly 10.
 * Pelna bitwa presetu r3 (tools/battle-siege-archers-advance-when-infantry-frozen-preset-entry.ts = prawdziwa bitwa 3D, Skip):
 *   siege=1 atkhp=1 defhp=0.04 (28 vs 28, mur). Ziarna 3 i 5: wygrana atakujacego i 0 obroncow wyeliminowanych
 *   (martwi lub rozbici); ziarno 1: remis po 150 rundach z zywymi obroncami; ziarna 2 i 4 wygrana atakujacego.
 *   K4 (scenario=oblezenie_machiny: 3 katapulty, taran, 2 wieze): wygrana atakujacego, ziarna 1, 3, 5.
 *
 * Tryby (zmienne srodowiskowe, do dowodow czerwony/zielony i mutacji; zrodlo gry nietkniete):
 *   BEL_BASE_SRC=<plik battleScene.ts bazy d12fdc95e>  -- podmiana zrodla gry na baze (oczekiwany FAIL asercji presetu i sondy zasiegu)
 *   SIEGE_MUT=M1|M2|MA  -- mutacje (M1: brak linii -> false; M2: usuniety filtr M2; MA: +8 kolumn luzu w straznik niezamrozonej linii)
 * Uruchom z gra/: node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs
 * Pelny przebieg presetu trwa kilka minut: uruchamiaj w tle (nohup) i odpytuj plik logu.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const { mutPlugin } = require('./battle-engagement-lock-run.cjs');

const root = path.resolve(__dirname, '..');
const ENTRY_HTML = 'tools/battle-siege-archers-advance-when-infantry-frozen-entry.html';
const PRESET_HTML = 'tools/battle-siege-archers-advance-when-infantry-frozen-preset-entry.html';

const MUTS = {
  M1: [['if (allies.length === 0) return true;', 'if (allies.length === 0) return false;']],
  M2: [['&& !u.rangedBase && !isSiegeUnit(u.bu)\n        && !this._siegeApproachRestricted(u));', '&& !u.rangedBase && !isSiegeUnit(u.bu));']],
  MA: [['return progress(candidateCol) <= meleeLaneProgress;', 'return progress(candidateCol) <= meleeLaneProgress + 8;']],
};

function srcPlugin(file) {
  return { name: 'siege-base-src', enforce: 'pre', load(id) { return id.includes('battleScene.ts') && !id.includes('?') ? fs.readFileSync(file, 'utf8') : null; } };
}

function buildPlugins() {
  const plugins = [];
  if (process.env.BEL_BASE_SRC) plugins.push(srcPlugin(process.env.BEL_BASE_SRC));
  if (process.env.SIEGE_MUT) plugins.push(mutPlugin(MUTS[process.env.SIEGE_MUT]));
  return plugins;
}

async function runProbes(queries, { maxMs = 240000 } = {}) {
  const server = await createServer({ root, plugins: buildPlugins(), configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = {};
  try {
    for (const qs of queries) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${ENTRY_HTML}?${qs}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__fxReady === true, undefined, { timeout: 60000 });
      await page.waitForFunction(() => window.__fx && window.__fx.done === true, undefined, { timeout: maxMs, polling: 500 });
      const r = await page.evaluate(() => JSON.parse(JSON.stringify(window.__fx)));
      await page.close();
      results[qs] = { ...r, pageErrors: errors };
    }
  } finally { await browser.close(); await server.close(); }
  return results;
}

/** Pelna bitwa presetu r3 (prawdziwa bitwa 3D w Chromium). Zwraca wynik i stan jednostek na koniec. */
async function runPresetBattles(queries, { maxMs = 500000 } = {}) {
  const server = await createServer({ root, plugins: buildPlugins(), configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = {};
  try {
    for (const qs of queries) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${PRESET_HTML}?${qs}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e && window.__e2e.ready === true, undefined, { timeout: 60000 });
      await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: maxMs, polling: 500 });
      const r = await page.evaluate(() => JSON.parse(JSON.stringify({ result: window.__e2e.result, extra: window.__e2e.extra ?? null })));
      await page.close();
      results[qs] = { ...r, pageErrors: errors };
    }
  } finally { await browser.close(); await server.close(); }
  return results;
}

/** Obroncy wyeliminowani = martwi, rozbici (routed) lub bez HP (zgodnie z _checkEnd: dead || routed). Zwraca liczbe ZYWYCH obroncow. */
function defendersAlive(extra) {
  const rows = (extra && Array.isArray(extra.def)) ? extra.def : null;
  if (!rows) return NaN;
  return rows.filter(u => !u.dead && !u.routed && u.hp > 0).length;
}

// Uwaga (zarzut 3 Evaluatora): fixture sc=siege-full daje ten sam wynik dla ziaren 1-5 (seed nie zmienia tej sceny),
// wiec jest tylko testem dymnym. Dowodem na pelnej bitwie sa PRESET_QS nizej (asercje na ziarnach 1, 2, 3, 4, 5 i K4).
const QUERIES = [
  'sc=siege-archers-advance-frozen&fz=36&ac=28',
  'sc=siege-archers-advance-frozen&fz=36&ac=27',
  'sc=siege-archers-mixed&static=1&ax=28&fl=33&turns=8',
  'sc=siege-archers-mixed&static=1&ax=30&fl=33&turns=8',
  'sc=siege-archers-mixed',
  'sc=siege-full&fz=36&ac=28&seed=1',
  'sc=siege-full&fz=36&ac=28&seed=2',
  'sc=siege-full&fz=36&ac=28&seed=3',
  'sc=siege-full&fz=36&ac=28&seed=4',
  'sc=siege-full&fz=36&ac=28&seed=5',
];

const PRESET_BASE = 'mode=skip&siege=1&atkhp=1&defhp=0.04&trfrom=99999&mut=';
const PRESET_QS = [
  `${PRESET_BASE}&seed=1`, `${PRESET_BASE}&seed=2`, `${PRESET_BASE}&seed=3`, `${PRESET_BASE}&seed=4`, `${PRESET_BASE}&seed=5`,
  `${PRESET_BASE}&scenario=oblezenie_machiny&seed=1`, `${PRESET_BASE}&scenario=oblezenie_machiny&seed=3`, `${PRESET_BASE}&scenario=oblezenie_machiny&seed=5`,
];

(async () => {
  const fails = [];
  const results = await runProbes(QUERIES);
  for (const q of QUERIES) {
    const r = results[q];
    if (!r || !r.result) { fails.push(`${q}: brak wyniku (${r && r.error ? String(r.error).slice(0, 160) : 'brak'})`); continue; }
    const x = r.result;
    if (r.pageErrors && r.pageErrors.length) fails.push(`${q}: bledy strony ${r.pageErrors.join(' | ')}`);
    if (q.includes('siege-archers-advance-frozen')) {
      console.log('SONDA ' + q + ' ' + JSON.stringify({ archerCols: x.archerCols, archerShots: x.archerShots, frontCols: x.frontCols }));
      if (!(x.archerShots > 0)) fails.push(`${q}: lucznicy atakujacego nie strzelili ani razu (kolumny ${x.archerCols.join(',')})`);
      if (!x.archerCols.some(c => c >= 37)) fails.push(`${q}: lucznicy nie weszli na pozycje strzalu (kolumny ${x.archerCols.join(',')}, ma byc >= 37)`);
    } else if (q.includes('siege-archers-mixed')) {
      console.log('SONDA ' + q + ' ' + JSON.stringify({ maxExcess: x.maxExcess, archerShots: x.archerShots, archerCols: x.archerCols, lineCol: x.lineCol }));
      if (x.maxExcess > 0) fails.push(`${q}: lucznik wyszedl przed niezamrozona linie (o ${x.maxExcess} kol.)`);
    } else if (q.includes('siege-full')) {
      console.log('PELNA-FIXTURE ' + q + ' ' + JSON.stringify(x));
      assert.ok(x.finished || x.rounds >= 150, 'bitwa nie zakonczona i brak limitu rund');
      if (x.winner === 'atakujacy' && x.defAlive > 0) fails.push(`${q}: atakujacy wygral przy zywych obroncach (${x.defAlive})`);
      if (x.winner === 'remis' && x.defAlive === 0) fails.push(`${q}: remis przy 0 zywych obroncach`);
    }
  }

  // Pelna bitwa presetu r3 (asercje dowodowe dla zarzutow Evaluatora r2: wygrana tylko po wyeliminowaniu wszystkich obroncow).
  const presets = await runPresetBattles(PRESET_QS);
  for (const qs of PRESET_QS) {
    const r = presets[qs];
    const tag = 'PRESET ' + qs;
    if (!r || !r.result) { fails.push(`${tag}: brak wyniku`); continue; }
    const x = r.result; const alive = defendersAlive(r.extra);
    console.log(tag + ' ' + JSON.stringify({ winner: x.winner, rounds: x.rounds, defOnMap: x.defOnMap, defendersAlive: alive }));
    if (r.pageErrors && r.pageErrors.length) fails.push(`${tag}: bledy strony ${r.pageErrors.join(' | ')}`);
    if (!Number.isFinite(alive)) { fails.push(`${tag}: brak stanu jednostek (extra)`); continue; }
    const seed = Number(/seed=(\d+)/.exec(qs)[1]);
    const k4 = qs.includes('scenario=oblezenie_machiny');
    if (k4 || seed === 2 || seed === 3 || seed === 4 || seed === 5) {
      if (x.winner !== 'atakujacy') fails.push(`${tag}: oczekiwana wygrana atakujacego, jest ${x.winner}`);
      if (alive !== 0) fails.push(`${tag}: wygrana atakujacego przy ${alive} zywych obroncach (ma byc 0)`);
    }
    if (!k4 && seed === 1) {
      if (x.winner !== 'remis') fails.push(`${tag}: oczekiwany remis po 150 rundach, jest ${x.winner}`);
      if (!(alive > 0)) fails.push(`${tag}: remis, ale 0 zywych obroncow`);
      if (x.rounds !== 150) fails.push(`${tag}: remis po ${x.rounds} rundach, ma byc 150`);
    }
  }

  if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exitCode = 1; }
  else console.log('PASS battle-siege-archers-advance-when-infantry-frozen (' + QUERIES.length + ' sond/fixture, ' + PRESET_QS.length + ' pelnych bitew presetu)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
