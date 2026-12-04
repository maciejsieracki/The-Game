'use strict';
// R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1 runda 2 — pomiar na zywo: 4 scenariusze x 3 wejscia.
// Uzycie: node endturn-modal-live-probe2.cjs <control|audience|tech|army> <key|click|hook>
// Wejscia: key = klawisz N (page.keyboard), click = prawdziwy klik myszą w przycisk „Zakończ turę”,
// hook = __eraTestDebug.endTurn() (ta sama funkcja advanceSeat co klawisz N).
// Zmienne: ENDTURN_URL (bundle bez wstrzykniec, ?civTest=1), ENDTURN_ARMY_URL (bundle z sonda __endturnModalProbe.openArmy),
// ENDTURN_EV (katalog zrzutow i logow). Zero zmian gra/src: sonda tylko OTWIERA okno; nie zmienia reguł.
const { chromium } = require(process.env.PW_PATH || 'playwright');
const path = require('path');
const fs = require('fs');
const { closeCivWelcome } = require(path.join(__dirname, '_live-ready.cjs'));
const scen = process.argv[2] || 'control';
const input = process.argv[3] || 'key';
const BASE = process.env.ENDTURN_URL || 'http://127.0.0.1:8765/index.html?playtest=mapa&civTest=1&civSeed=4242';
const ARMY = process.env.ENDTURN_ARMY_URL || 'http://127.0.0.1:8766/index.html?playtest=mapa&civTest=1&civSeed=4242';
const URL_ = scen === 'army' ? ARMY : BASE;
const EV = process.env.ENDTURN_EV || '/tmp/claude-0-endturn-q1-r2/ev';
fs.mkdirSync(EV, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const log = [];
const L = (k, v) => { log.push({ k, v }); console.log(k, JSON.stringify(v)); };

async function turnOf(page) {
  return page.evaluate(() => {
    const h = window.__aiTradeWiringTestDebug;
    return h ? h.info().turn : null;
  });
}
async function modalState(page) {
  return page.evaluate(() => {
    const aud = document.querySelector('.civ-diplo-aud');
    const tn = document.getElementById('civ-tech-discovery-notice-host');
    const am = document.getElementById('civ-amp-title');
    const btn = document.querySelector('button.end-turn[data-end]');
    let hit = null;
    if (btn) {
      const r = btn.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      hit = el ? (el.closest('button.end-turn[data-end]') ? 'BUTTON' : 'OVERLAY:' + el.tagName + '.' + String(el.className).slice(0, 40)) : null;
    }
    return {
      audOpen: !!aud && getComputedStyle(aud).display !== 'none',
      techOpen: !!tn,
      armyOpen: !!am,
      btnHit: hit,
      btnAria: btn ? btn.getAttribute('aria-disabled') : null,
    };
  });
}
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on('console', m => { const t = m.text(); if (/EndTurn/i.test(t)) log.push({ console: t.slice(0, 200) }); });
  page.on('pageerror', e => L('pageerror', String(e).slice(0, 200)));
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__aiTradeWiringTestDebug, null, { timeout: 180000 });
  await wait(1500);
  L('welcomeClosed', await closeCivWelcome(page));
  const info = await page.evaluate(() => window.__aiTradeWiringTestDebug.info());
  const ai = info.aiOwners.find(x => x !== info.me) ?? 1;
  await page.waitForFunction(() => !document.querySelector('.civ-map-load-overlay'), null, { timeout: 120000 }).catch(() => L('overlayWaitTimeout', true));
  L('foundFirstCity', await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity()));
  await page.evaluate(() => window.__truceTestDebug.suppressVictoryForTest());
  await wait(1000);
  // otwarcie okna (bez konca tury)
  if (scen === 'audience') {
    await page.evaluate((o) => window.__truceTestDebug.openAudience(o), ai);
  } else if (scen === 'tech') {
    await page.evaluate(() => window.__eraTestDebug.openTechDiscovery('Brązownictwo'));
  } else if (scen === 'army') {
    L('armyOpenRes', await page.evaluate(() => window.__endturnModalProbe.openArmy()));
  }
  await wait(1500);
  const t1 = await turnOf(page);
  const st0 = await modalState(page);
  L('before', { scen, input, turn: t1, ...st0 });
  if (scen !== 'control') {
    const open = st0.audOpen || st0.techOpen || st0.armyOpen;
    L('modalOpenVerified', open);
    if (!open) {
      fs.writeFileSync(path.join(EV, scen + '-' + input + '-log.json'), JSON.stringify(log, null, 1));
      await browser.close();
      return;
    }
  }
  if (input === 'key') {
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    L('focusBeforeN', await page.evaluate(() => document.activeElement && document.activeElement.tagName));
    await page.keyboard.press('n');
  } else if (input === 'click') {
    const bb = await page.locator('button.end-turn[data-end]').first().boundingBox();
    L('clickAt', bb);
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  } else if (input === 'hook') {
    await page.evaluate(() => window.__eraTestDebug.endTurn());
  }
  await wait(3000);
  const b1 = await turnOf(page);
  const s1 = await modalState(page);
  await wait(3000);
  const b2 = await turnOf(page);
  const s2 = await modalState(page);
  L('after', { scen, input, turnBefore: t1, turnRead1: b1, turnRead2: b2, read1: s1, read2: s2, tourPassed: b2 > t1 });
  await page.screenshot({ path: path.join(EV, scen + '-' + input + '-after.png') });
  fs.writeFileSync(path.join(EV, scen + '-' + input + '-log.json'), JSON.stringify(log, null, 1));
  await browser.close();
})().catch(e => { console.error('ERR', (e && e.stack) || e); process.exit(1); });
