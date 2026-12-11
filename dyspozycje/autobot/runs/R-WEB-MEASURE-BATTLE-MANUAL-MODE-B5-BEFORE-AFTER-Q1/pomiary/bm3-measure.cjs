'use strict';
// R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1: runner pomiaru bitwy recznej (tylko odczyt; zero zmian gry).
// Uruchamiany z kopii poza repo: ROOT=<kopia>/gra, skrypt skopiowany do ROOT/tools/ (wrapper bm-run.sh).
// Env: BM_MODES="move,attack"  BM_SEEDS="1,2,3,4,5,6,7,8"  BM_SCEN="0,1"  BM_SHIM=0|1  BM_CAP=8  BM_SPEED=8
//      BM_MAX_MS=240000  BM_OUT=plik.json  BM_TAG=base|cand
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium')].find(p => p && fs.existsSync(p));
const MODES = (process.env.BM_MODES || 'move,attack').split(',');
const SEEDS = (process.env.BM_SEEDS || '1,2,3,4,5,6,7,8').split(',').map(Number);
const CAP = Number(process.env.BM_CAP || 8);
const SPEED = Number(process.env.BM_SPEED || 8);
const SHIM = process.env.BM_SHIM === '1' ? '1' : '0';
const blowStat = (bl, side) => { const b = (bl || []).filter(x => x.side === side); return { n: b.length, hits: b.filter(x => x.hit).length, dmg: b.reduce((t, x) => t + x.dmg, 0), kills: b.filter(x => x.killed).length }; };
const MAX_MS = Number(process.env.BM_MAX_MS || 240000);
const TAG = process.env.BM_TAG || 'x';
const TRACE = process.env.BM_TRACE === '1' ? '1' : '0';
const MUT = process.env.BM_MUT || '';
const DIFF = process.env.BM_DIFF || '1';
const SPEEDIDX = process.env.BM_SPEEDIDX || '';
const SCEN = [
  { name: 'piechota lustro: Hastati 6 vs Hastati 6', atk: 'Hastati:6', def: 'Hastati:6' },
  { name: 'mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4', atk: 'Hastati:6,Lucznik:4', def: 'Hastati:6,Lucznik:4' },
];
const only = process.env.BM_SCEN ? process.env.BM_SCEN.split(',').map(Number) : null;

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = [];
  try {
    for (const [si, sc] of SCEN.entries()) {
      if (only && !only.includes(si)) continue;
      for (const seed of SEEDS) {
        for (const mode of MODES) {
          const page = await browser.newPage({ viewport: { width: 480, height: 360 } });
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          const url = `http://127.0.0.1:${server.httpServer.address().port}/tools/bm3-entry.html?mode=${mode}&seed=${seed}&atk=${sc.atk}&def=${sc.def}&cap=${CAP}&speed=${SPEED}&shim=${SHIM}&trace=${TRACE}&mut=${MUT}&diff=${DIFF}${SPEEDIDX !== '' ? '&speedIdx=' + SPEEDIDX : ''}`;
          const t0 = Date.now();
          await page.goto(url, { waitUntil: 'load', timeout: 60000 });
          await page.waitForFunction(() => window.__bm?.ready === true, undefined, { timeout: 60000 });
          let timedOut = false;
          try { await page.waitForFunction(() => window.__bm.done === true, undefined, { timeout: MAX_MS, polling: 500 }); } catch { timedOut = true; }
          const d = await page.evaluate(() => ({ result: window.__bm.result, endAlive: window.__bm.endAlive, endHp: window.__bm.endHp, blows: window.__bm.blows, rows: window.__bm.rows, ends: window.__bm.ends, orders: window.__bm.orders, attackLog: window.__bm.attackLog, rounds: window.__bm.rounds, trace: window.__bm.trace }));
          await page.close();
          // Zywi: stan koncowy (endAlive, rundy 2). Fallback na poczatek ostatniej rundy tylko dla starych plikow.
          const atkAlive = d.endAlive ? d.endAlive.atk : ((d.rounds.at(-1) || {}).nAtk ?? null);
          const defAlive = d.endAlive ? d.endAlive.def : ((d.rounds.at(-1) || {}).nDef ?? null);
          const rec = {
            tag: TAG, shim: SHIM, mut: MUT, diff: DIFF, speedIdx: SPEEDIDX, scen: sc.name, seed, mode, timedOut, wallMs: Date.now() - t0, errors,
            result: d.result, rounds: d.rounds.length, roundsLast: d.rounds.at(-1)?.round ?? null,
            playerOrders: d.orders.length, strikes: d.attackLog.length,
            strikesAtk: d.attackLog.filter(a => a.side === 'atk').length, strikesDef: d.attackLog.filter(a => a.side === 'def').length,
            atkAliveEnd: atkAlive, defAliveEnd: defAlive,
            defMoves: d.rows.filter(r => r.side === 'def').reduce((s, r) => s + r.steps, 0),
            atkMoves: d.rows.filter(r => r.side === 'atk').reduce((s, r) => s + r.steps, 0),
            // R2: ciosy i obrazenia (cios = jedno wywolanie _singleBlow; trafienie = dmg>0; chybienie = dmg 0).
            blowsAtk: blowStat(d.blows, 'atk').n, hitsAtk: blowStat(d.blows, 'atk').hits, dmgAtk: blowStat(d.blows, 'atk').dmg,
            blowsDef: blowStat(d.blows, 'def').n, hitsDef: blowStat(d.blows, 'def').hits, dmgDef: blowStat(d.blows, 'def').dmg,
            killsAtk: blowStat(d.blows, 'atk').kills, killsDef: blowStat(d.blows, 'def').kills,
            // R2: HP na koncu bitwy (stan koncowy). Suma HP zywych i liczba jednostek po stronie.
            endHp: d.endHp ?? null,
          };
          out.push({ ...rec, trace: d.trace, rows: d.rows, orders: d.orders, attackLog: d.attackLog, blows: d.blows });
          console.log(JSON.stringify({ ...rec, rows: undefined, trace: undefined, orders: undefined, attackLog: undefined, blows: undefined, endHp: undefined }));
        }
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  if (process.env.BM_OUT) fs.writeFileSync(process.env.BM_OUT, JSON.stringify(out));
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
