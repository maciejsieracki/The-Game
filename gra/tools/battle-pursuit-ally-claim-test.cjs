'use strict';
/**
 * R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (r3): TEST BEHAWIORALNY na prawdziwej scenie 3D (Chromium).
 * Zjawisko: zwyciezca (pieszy) STOI przy ZYWYM rozbitym wrogu, bo pole pierwszego kroku jego sciezki poscigu zajal w tej samej
 * fali AUTO zaakceptowany plan sojusznika (arbitraz zerowal plan zamiast szukac innego kroku).
 * Miara: liczba planow 'hold' zwyciezcy z intencja ataku i zajetym przez SOJUSZNIKA polem pierwszego kroku, przy zywym rozbitym wrogu.
 *  (a) kod:      suma po scenariuszach x ziarnach <= HOLD_MAX_CODE  (baza przed poprawka: ~160-230)
 *  (b) mutacja PURSUIT_REPLAN -> false (przywraca stare zachowanie): suma >= HOLD_MIN_MUT  (test MUSI zaczerwienic)
 *  (c) regula 50% z DANYCH: kroki uciekiniera w turze <= max(1, floor(units.json 'Ruch w bitwie (heksy)' x combat-params ucieczka.mnoznik_ruchu))
 *  (d) tylko RAPORT (nie asercja): udzial krokow zmieniajacych wiersz (r) zwyciezcow kod vs mutacja. Szum > 3 pp; BATTLEREG nierozstrzygniety.
 * Uruchom z gra/: node tools/battle-pursuit-ally-claim-test.cjs     BPA_PART=code|mut  BPA_SEEDS=1,2,3,4,5  BPA_MAX_MS=280000
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium')].find(p => p && fs.existsSync(p));
const SEEDS = (process.env.BPA_SEEDS || '1,2,3,4,5').split(',').map(Number);
const MAX_MS = Number(process.env.BPA_MAX_MS || 280000);
const PART = process.env.BPA_PART || 'all';
const HOLD_MAX_CODE = 25;
const HOLD_MIN_MUT = 100;
const CASES = [
  { name: 'A W14 vs W14 Rownina', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina' },
  { name: 'B W14 vs W14 Las', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', tiles: 'las' },
  { name: 'F W14 vs W14 rozbicie od tury 2', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', force: 'Warrior', forceRound: 2 },
];
const units = JSON.parse(fs.readFileSync(path.join(root, 'data', 'units.json'), 'utf8'));
const combat = JSON.parse(fs.readFileSync(path.join(root, 'data', 'combat-params.json'), 'utf8'));
const normalOf = n => Number(units.find(x => x['Nazwa EN'] === n || x['Jednostka'] === n)['Ruch w bitwie (heksy)']);
const fleeLimit = n => Math.max(1, Math.floor(normalOf(n) * Number(combat.ucieczka.mnoznik_ruchu)));

function mutPlugin() {
  return { name: 'bpa-mut', enforce: 'pre', transform(code, id) {
    return id.includes('battleScene.ts') ? { code: code.replace('/*PURSUIT_REPLAN*/ true', 'false'), map: null } : null;
  } };
}

async function runPart(mutated) {
  const server = await createServer({ root, plugins: mutated ? [mutPlugin()] : [], configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const agg = { holds: 0, fleeBreaches: 0, fleeUnitRounds: 0, fleeMax: 0, steps: 0, lateral: 0, battles: 0 };
  try {
    for (const c of CASES) for (const seed of SEEDS) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      const qs = new URLSearchParams({ atk: c.atk, def: c.def, seed: String(seed), teren: c.teren, mode: 'skip' });
      if (c.force) { qs.set('force', c.force); qs.set('forceRound', String(c.forceRound)); }
      if (c.tiles) qs.set('tiles', c.tiles);
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-flee-vs-pursuer-browser-entry.html?${qs}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
      await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: MAX_MS, polling: 500 });
      const res = await page.evaluate(() => window.__e2e.result);
      await page.close();
      assert.deepEqual(errors, [], 'bledy strony: ' + errors.join('; '));
      agg.battles++;
      for (const p of res.plans) {
        if (p.kind === 'hold' && !p.routed && p.routedEnemies > 0 && p.intent && p.intent.kind === 'attack'
          && p.claim && p.claim.side === p.side) agg.holds++;
      }
      const flee = {};
      for (const m of res.moves) {
        if (m.routed) { const k = m.id + '|' + m.round; flee[k] = flee[k] || { n: m.nazwa, s: 0 }; flee[k].s++; }
        else { agg.steps++; if (m.from[1] !== m.to[1]) agg.lateral++; }
      }
      for (const f of Object.values(flee)) {
        agg.fleeUnitRounds++; agg.fleeMax = Math.max(agg.fleeMax, f.s);
        if (f.s > fleeLimit(f.n)) agg.fleeBreaches++;
      }
    }
  } finally { await browser.close(); await server.close(); }
  agg.lateralPct = agg.steps ? 100 * agg.lateral / agg.steps : 0;
  return agg;
}

(async () => {
  let code = null, mut = null;
  if (PART === 'all' || PART === 'code') { code = await runPart(false); console.log('KOD', JSON.stringify(code)); }
  if (PART === 'all' || PART === 'mut') { mut = await runPart(true); console.log('MUTACJA PURSUIT_REPLAN=false', JSON.stringify(mut)); }
  if (code) {
    assert.ok(code.holds <= HOLD_MAX_CODE, `(a) planow hold przy zywym rozbitym (pole zajete przez sojusznika) = ${code.holds} > ${HOLD_MAX_CODE}`);
    assert.equal(code.fleeBreaches, 0, '(c) uciekinier przekroczyl 50% ruchu z danych');
    assert.ok(code.fleeUnitRounds > 100, 'za malo jednostkotur uciekinierow');
  }
  if (mut) {
    assert.ok(mut.holds >= HOLD_MIN_MUT, `(b) mutacja nie zaczerwienila testu: hold=${mut.holds} < ${HOLD_MIN_MUT}`);
    assert.equal(mut.fleeBreaches, 0, '(c) uciekinier (mutacja) przekroczyl 50%');
  }
  // (d) NIE jest asercja: miara udzialu krokow bocznych ma szum niedeterministycznej bitwy (+-2-4 pp przy tych samych ziarnach,
  // R-WEB-BATTLE-FLEE-...-Q1 r3 zarzut 1/6). Tylko raport; brak regresu BATTLEREG NIE jest tym testem rozstrzygniety.
  if (code && mut) console.log(`(d, tylko raport) boczne kroki: kod ${code.lateralPct.toFixed(1)}% vs mutacja ${mut.lateralPct.toFixed(1)}%`);
  console.log('PASS battle-pursuit-ally-claim-test');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
