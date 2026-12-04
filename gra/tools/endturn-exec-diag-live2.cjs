'use strict';
/**
 * endturn-exec-diag-live2.cjs -- R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1 r2 (obrona, zarzut 1 i 3).
 * Zywy Chromium na bundle Vite (?playtest=mapa&civTest=1&civSeed=<seed>). Dla N tur wola advanceTurn()
 * z endturn-exec-diag-harness.cjs (klik prawdziwego przycisku + obsluga blokad jak gracz), zapisuje
 * kazdy wpis dziennika (w tym blokady typu 'battle') oraz stan bitew i obecnosc overlay zwyciestwa.
 * Usage (z gra/): node tools/endturn-exec-diag-live2.cjs <distAbs> <seed> <turns> <outJsonAbs>
 */
const path = require('path');
const fs = require('fs');
const GRA_DIR = path.resolve(__dirname, '..');
const DIST = process.argv[2];
const SEED = Number(process.argv[3] || 4242);
const TURNS = Number(process.argv[4] || 8);
const OUT = process.argv[5];
const { advanceTurn } = require('./endturn-exec-diag-harness.cjs');

async function main() {
  const { chromium } = require(path.join(GRA_DIR, 'node_modules', 'playwright'));
  let browser;
  try { browser = await chromium.launch({ headless: true }); }
  catch (e) {
    browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome',
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  }
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  const url = 'file://' + path.join(DIST, 'index.html') + `?playtest=mapa&civTest=1&civSeed=${SEED}`;
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.civ-bottom-bar .end-turn', { timeout: 300000 });
  await page.waitForFunction(() => !!window.__aiTradeWiringTestDebug && !!window.__eraTestDebug, undefined, { timeout: 600000, polling: 500 });
  const { closeCivWelcome } = require('./_live-ready.cjs');
  const welcomeClosed = await closeCivWelcome(page);
  const foundCity = await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity()).catch(e => 'ERR ' + e.message);
  const gateInit = await page.evaluate(() => { const h = window.__aiTradeWiringTestDebug; return { canEnd: h.canEnd(), nns: h.nnsDiag ? h.nnsDiag() : null, inProg: h.isEndTurnInProgress() }; }).catch(e => 'ERR ' + e.message);
  console.log('init welcomeClosed=' + welcomeClosed + ' foundCity=' + foundCity + ' gate=' + JSON.stringify(gateInit));
  const log = [];
  const perTurn = [];
  const logFn = e => log.push(e);
  for (let i = 0; i < TURNS; i++) {
    await closeCivWelcome(page).catch(() => 0);
    const snap = await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const bs = h.battleState();
      const ov = document.querySelector('.vsc-overlay.win');
      return { turn: h.state().turn, battle: bs, winOverlay: !!ov, winText: ov ? (ov.innerText || '').slice(0, 160) : null };
    }).catch(e => ({ err: e.message }));
    const res = await advanceTurn(page, { log: logFn, maxAttempts: 40, turnTimeoutMs: 120000 }).catch(e => ({ advanced: false, reason: 'EXC ' + e.message }));
    perTurn.push({ i, before: snap, res: { advanced: res.advanced, turnBefore: res.turnBefore, turnAfter: res.turnAfter, reason: res.reason, handled: res.handled } });
    console.log(`[turn ${i}] ${JSON.stringify(perTurn[perTurn.length - 1].res)} battle=${JSON.stringify(snap.battle)} win=${snap.winOverlay}`);
    if (!res.advanced) break;
  }
  const out = { seed: SEED, turns: TURNS, perTurn, errors: errors.slice(0, 20), logTail: log.slice(-40) };
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
  console.log('errors:', JSON.stringify(errors.slice(0, 10)));
  await browser.close();
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
