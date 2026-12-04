'use strict';
const { chromium } = require(process.env.PW_PATH || 'playwright');
const path = require('path');
const fs = require('fs');
const GRA = path.join(__dirname);
const { closeCivWelcome } = require(path.join(GRA, '_live-ready.cjs'));
const URL_ = process.env.ENDTURN_URL || 'http://127.0.0.1:8765/index.html?playtest=mapa&civTest=1&civSeed=4242';
const EV = process.env.ENDTURN_EV || '/tmp/claude-0-endturn-q1/ev';
fs.mkdirSync(EV, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const scen = process.argv[2] || 'audience';
const log = [];
const L = (k, v) => { log.push({ k, v }); console.log(k, JSON.stringify(v)); };

async function turnOf(page) {
  return page.evaluate(() => {
    const h = window.__aiTradeWiringTestDebug;
    return h ? { turn: h.info().turn, canEnd: h.canEnd(), inProg: h.isEndTurnInProgress(), nns: h.nnsGateBlocked() } : null;
  });
}
async function waitTurn(page, t0, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await turnOf(page);
    if (s && s.turn > t0) return s.turn;
    await wait(300);
  }
  return null;
}
async function state(page) {
  return page.evaluate(() => {
    const aud = document.querySelector('.civ-diplo-aud');
    const tn = document.getElementById('civ-tech-discovery-notice-host');
    const am = document.getElementById('civ-amp-title');
    const btn = document.querySelector('button.end-turn[data-end]');
    let hit = null;
    let covered = null;
    if (btn) {
      const r = btn.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      hit = el ? (el.closest('button.end-turn[data-end]') ? 'BUTTON' : (el.tagName + '.' + el.className)) : null;
      covered = !(el && el.closest('button.end-turn[data-end]'));
    }
    return {
      audOpen: !!aud && getComputedStyle(aud).display !== 'none',
      techOpen: !!tn,
      armyOpen: !!am,
      btnFound: !!btn,
      btnAria: btn ? btn.getAttribute('aria-disabled') : null,
      btnHit: hit,
      btnCovered: covered,
    };
  });
}
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on('console', m => {
    const t = m.text();
    if (/EndTurn/i.test(t)) log.push({ console: t.slice(0, 200) });
  });
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__aiTradeWiringTestDebug, null, { timeout: 180000 });
  await wait(1500);
  L('welcomeClosed', await closeCivWelcome(page));
  const info = await page.evaluate(() => window.__aiTradeWiringTestDebug.info());
  L('info', { turn: info.turn, aiOwners: info.aiOwners, me: info.me });
  const ai = info.aiOwners.find(x => x !== info.me) ?? 1;
  await page.waitForFunction(() => !document.querySelector('.civ-map-load-overlay'), null, { timeout: 120000 }).catch(() => L('overlayWaitTimeout', true));
  const fc = await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity());
  L('foundFirstCity', fc);
  await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
  await wait(1000);
  let s0 = await turnOf(page);
  if (!s0.canEnd) {
    await page.evaluate(() => window.__nnsMeasureDebug && window.__nnsMeasureDebug.setPlayerTreasury(5000));
    await page.evaluate(() => window.__nnsMeasureDebug && window.__nnsMeasureDebug.setPlayerGranary(999));
    s0 = await turnOf(page);
  }
  L('baseCanEnd', s0);
  const tStart = s0.turn;

  if (scen === 'audience') {
    await page.evaluate((o) => window.__truceTestDebug.openAudience(o), ai);
  } else if (scen === 'tech') {
    L('prepNonEra', await page.evaluate(() => window.__eraTestDebug.prepareNonEraCompletion()));
    await page.evaluate(() => window.__eraTestDebug.endTurn());
    L('techTurnAfterEnd', await waitTurn(page, tStart, 90000));
    L('tdnDom', await page.evaluate(() => ({ tdn: document.querySelectorAll('[class*=tdn]').length, host: !!document.getElementById('civ-tech-discovery-notice-host'), isOpen: null })));
    L('researched', await page.evaluate(() => ({ st: window.__eraTestDebug.getPlayerState(), toast: window.__eraTestDebug.getToast && window.__eraTestDebug.getToast() })));
    for (let i = 0; i < 20; i++) { const q = await state(page); if (q.techOpen) break; await wait(1000); }
    await wait(1500);
  }
  await wait(800);
  const st = await state(page);
  L('openState', { scen, ...st });
  const t1 = (await turnOf(page)).turn;

  await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const focusTag = await page.evaluate(() => document.activeElement && document.activeElement.tagName);
  L('focusBeforeN', focusTag);
  await page.keyboard.press('n');
  await wait(3000);
  const b1 = await turnOf(page);
  await wait(2000);
  const b2 = await turnOf(page);
  const stN = await state(page);
  L('afterKeyN', { turnBefore: t1, turnAfter1: b1.turn, turnAfter2: b2.turn, inProg: b2.inProg, ...stN });
  const bb = await page.locator('button.end-turn[data-end]').first().boundingBox().catch(() => null);
  L('mouseBox', bb);
  await page.screenshot({ path: path.join(EV, scen + '-after-N.png') });
  fs.writeFileSync(path.join(EV, scen + '-log.json'), JSON.stringify(log, null, 1));
  await browser.close();
})().catch(e => {
  console.error('ERR', (e && e.stack) || e);
  process.exit(1);
});
