'use strict';
/**
 * R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 (decyzja Q130=A).
 * Lucznicy atakujacego, ktorych linie tworzy piechota zamrozona przez blokade muru (M2), maja wyjsc na pozycje strzalu i strzelac.
 * Koniec bitwy bez zmian: atakujacy wygrywa tylko gdy obroncy nie zostaja zywi (wg _checkEnd), w pozostalych przypadkach remis po 150 rundach.
 *
 * Sondy: tools/battle-siege-archers-advance-when-infantry-frozen-entry.ts (WLASNY plik wejsciowy, nie rusza battle-engagement-lock-entry.ts).
 *   sc=siege-archers-advance-frozen  -- sonda zasiegu (8 tur): lucznicy maja wejsc na kol. >= 37 i strzelac.
 *   sc=siege-archers-mixed           -- straznik galezi niezamrozonej: lucznik nie wychodzi przed niezamrozona linie.
 *   sc=siege-full&seed=N             -- pelna bitwa na tym samym ustawieniu (do 150 rund, ziarno wplywa na walke): asercja zwyciestwa
 *                                       atakujacego tylko przy 0 zywych obroncach. Ziarno 3 i 5 sa osobnymi przebiegami (w przeciwienstwie do sondy zasiegu).
 *
 * Tryby (zmienne srodowiskowe, do dowodow czerwony/zielony i mutacji; kopie w pamieci, zrodlo nietkniete):
 *   BEL_BASE_SRC=<plik battleScene.ts bazy d12fdc95e>   -- podmiana zrodla gry na baze (oczekiwany FAIL sondy zasiegu)
 *   SIEGE_MUT=M1  -- w galezi "brak linii" zwraca false (oczekiwany FAIL sondy zasiegu)
 *   SIEGE_MUT=M2  -- usuniety filtr _siegeApproachRestricted (oczekiwany FAIL sondy zasiegu)
 * Uruchom z gra/: node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs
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

const MUTS = {
  M1: [['if (allies.length === 0) return true;', 'if (allies.length === 0) return false;']],
  M2: [['&& !u.rangedBase && !isSiegeUnit(u.bu)\n        && !this._siegeApproachRestricted(u));', '&& !u.rangedBase && !isSiegeUnit(u.bu));']],
};

function srcPlugin(file) {
  return { name: 'siege-base-src', enforce: 'pre', load(id) { return id.includes('battleScene.ts') && !id.includes('?') ? fs.readFileSync(file, 'utf8') : null; } };
}

async function runProbes(queries, { maxMs = 240000 } = {}) {
  const plugins = [];
  if (process.env.BEL_BASE_SRC) plugins.push(srcPlugin(process.env.BEL_BASE_SRC));
  if (process.env.SIEGE_MUT) plugins.push(mutPlugin(MUTS[process.env.SIEGE_MUT]));
  const server = await createServer({ root, plugins, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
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

const QUERIES = [
  'sc=siege-archers-advance-frozen&fz=36&ac=28',
  'sc=siege-archers-advance-frozen&fz=36&ac=27',
  'sc=siege-archers-mixed',
  'sc=siege-full&fz=36&ac=28&seed=1',
  'sc=siege-full&fz=36&ac=28&seed=2',
  'sc=siege-full&fz=36&ac=28&seed=3',
  'sc=siege-full&fz=36&ac=28&seed=4',
  'sc=siege-full&fz=36&ac=28&seed=5',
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
      console.log('PELNA ' + q + ' ' + JSON.stringify(x));
      assert.ok(x.finished || x.rounds >= 150, 'bitwa nie zakonczona i brak limitu rund');
      if (x.winner === 'atakujacy' && x.defAlive > 0) fails.push(`${q}: atakujacy wygral przy zywych obroncach (${x.defAlive})`);
      if (x.winner === 'remis' && x.defAlive === 0) fails.push(`${q}: remis przy 0 zywych obroncach`);
    }
  }
  if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exitCode = 1; }
  else console.log('PASS battle-siege-archers-advance-when-infantry-frozen (' + QUERIES.length + ' zapytan)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
