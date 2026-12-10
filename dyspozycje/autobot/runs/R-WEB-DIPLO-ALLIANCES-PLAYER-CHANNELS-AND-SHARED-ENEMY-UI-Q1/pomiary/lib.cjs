'use strict';
/**
 * lib.cjs — wspólne pomocnicze funkcje harnessu KROKU 5 (ALLYUI r4). NIE zmienia gry (gra/ nietknięte).
 * Korzysta z istniejących narzędzi gra/tools (runner ekonomii, _live-ready, measure-*) i z istniejących
 * haków ?civTest=1 / ?playtest=mapa. Uruchamiać z katalogu gra/ (node_modules z playwright).
 */
const path = require('path');
const fs = require('fs');
const GRA = process.env.ALLYUI_GRA || path.resolve(__dirname, '../../../../../gra');
const { chromium } = require(path.join(GRA, 'node_modules/playwright'));
const econ = require(path.join(GRA, 'tools/ai-economy-measure-run.cjs'));
const { closeCivWelcome, prepareEndTurnGate } = require(path.join(GRA, 'tools/_live-ready.cjs'));
const { rejectAwaitingAiOffers } = require(path.join(GRA, 'tools/measure-reject-offers.cjs'));
const { acceptForcedPeace } = require(path.join(GRA, 'tools/measure-forced-peace.cjs'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DIST = process.env.ALLYUI_DIST || '/home/user/allyui-dist';
const OUT = process.env.ALLYUI_OUT || path.resolve(__dirname, '..');
const LOG = (...a) => { const s = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); console.log(s); };

async function launch(dpr = 2) {
  const browser = await chromium.launch({
    headless: true, executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--mute-audio'],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr });
  const consoleErrors = []; const warns = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
    if (m.type() === 'warning' && /\[EndTurn\] blocked/.test(m.text())) warns.push(m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => consoleErrors.push('[pageerror] ' + String(e && e.message).slice(0, 300)));
  return { browser, page, consoleErrors, warns };
}

async function bootPlaytest(page) {
  await page.goto('file://' + DIST + '/index.html?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__eraTestDebug && !!window.__aiTradeWiringTestDebug
    && window.__eraTestDebug.getWorldState().citiesLen > 0, null, { timeout: 180000 });
  await wait(500);
  await closeCivWelcome(page);
  // mapa testowa ma 2 miasta i kończy grę zwycięstwem już przy 1. EOT -> hak istniejący (R-WEB-TRUCE-Q1)
  await page.evaluate(() => { const t = window.__truceTestDebug; if (t && t.suppressVictoryForTest) t.suppressVictoryForTest(); });
}

async function turnOf(page) { return page.evaluate(() => window.__aiTradeWiringTestDebug.state().turn); }

async function clearBattles(page, ctx) {
  let n = 0; let clean = 0;
  for (let k = 0; k < 200; k++) {
    await econ.closeEndTurnModals(page, ctx);
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen && !bs.resolving) { if (++clean >= 2) break; await wait(150); continue; }
    clean = 0;
    const act = await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const b = document.querySelector('.pb-overlay [data-act="auto"]');
      if (b) { b.click(); return 'auto'; }
      if (h.closeBattleSummary()) return 'summary';
      if (h.flushBattles()) return 'flush';
      return 'wait';
    });
    if (act === 'auto') n++;
    await wait(act === 'wait' ? 300 : 150);
  }
  return n;
}

/** Jedna tura jak gracz: bramka NNS, blokady modalne, bitwy, (opcjonalnie) odrzucenie ofert, koniec tury. */
async function playTurn(page, ctx, opt = {}) {
  const before = await turnOf(page);
  await prepareEndTurnGate(page);
  await econ.closeEndTurnModals(page, ctx);
  await clearBattles(page, ctx);
  if (opt.rejectOffers) await rejectAwaitingAiOffers(page, new Set());
  await acceptForcedPeace(page, ctx, wait);
  const can = await page.evaluate(() => window.__aiTradeWiringTestDebug.canEnd());
  if (!can) return { ok: false, why: 'cannot-end', turn: before };
  await page.evaluate(() => window.__aiTradeWiringTestDebug.endTurn());
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    const adv = await page.evaluate((t) => window.__aiTradeWiringTestDebug.state().turn > t
      && !window.__aiTradeWiringTestDebug.isEndTurnInProgress(), before);
    if (adv) return { ok: true, turn: await turnOf(page) };
    await econ.closeEndTurnModals(page, ctx);
    await wait(250);
  }
  return { ok: false, why: 'timeout', turn: before };
}

async function shot(page, name) {
  const dir = path.join(OUT, 'zrzuty'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, name);
  await page.screenshot({ path: f });
  LOG('zrzut', f, fs.statSync(f).size);
  return f;
}

async function dumpStuck(page, warns) {
  return page.evaluate(() => ({
    battle: window.__aiTradeWiringTestDebug.battleState(),
    pending: window.__aiTradeWiringTestDebug.state().pending,
    table: window.__aiTradeWiringTestDebug.state().tableLen,
    nns: (() => { try { return window.__aiTradeWiringTestDebug.nnsDiag(); } catch (e) { return String(e); } })(),
    overlays: Array.from(document.querySelectorAll('body > div')).filter((d) => d.offsetParent !== null && d.getBoundingClientRect().width > 200)
      .map((d) => (d.className || d.id || d.tagName) + ':' + (d.textContent || '').slice(0, 80)),
  })).then((d) => Object.assign(d, { warns: warns.slice(-3) }));
}

module.exports = { GRA, wait, LOG, launch, bootPlaytest, turnOf, clearBattles, playTurn, shot, dumpStuck, econ, closeCivWelcome, prepareEndTurnGate, DIST, OUT };
