'use strict';
// L3 (r3): zasłona „Kliknij aby kontynuować” po wczytaniu zapisu (hot-seat).
// Tylko istniejące hooki testowe (?civTest=1 + ?playtest=mapa):
//  - __hotSeatTestDebug.seedSecondSeat / snapshotVisibleState (hotSeatHandoffOpen),
//  - __truceTestDebug.saveForTest / loadForTest (realne persistSaveToSlot / loadGameFromSlot).
// Przypadki: (A) jednoosobowa — po wczytaniu BEZ zasłony; (B) hot-seat (2 ludzi), ten sam aktywny gracz — zasłona.
// Nie mierzone tutaj: wczytanie z menu głównego (wymaga przejścia menu) — NIE ZMIERZONO.
// Usage: node live-l3.cjs <indexHtmlAbs> <outDirAbs> [gra/node_modules dir]
const path = require('path');
const fs = require('fs');
const INDEX = process.argv[2];
const OUT = process.argv[3];
const GRA_NM = process.argv[4] || path.resolve(__dirname, '../../../../../gra/node_modules');
const { chromium } = require(path.join(GRA_NM, 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function veilState(page) {
  return page.evaluate(() => {
    const st = window.__hotSeatTestDebug.snapshotVisibleState();
    const txt = (document.body.innerText || '');
    return { hotSeatHandoffOpen: st.hotSeatHandoffOpen, domKliknij: txt.includes('Kliknij aby kontynuować') };
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    headless: true, executablePath: '/usr/bin/google-chrome',
    args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const errors = [];
  const res = {};
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__hotSeatTestDebug && !!window.__truceTestDebug
      && !!window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0,
      undefined, { timeout: 900000 });
    await wait(800);
    // Wstęp: zamknij ewentualne okno startowe, jeśli istnieje (nie zmienia stanu gry).
    await page.evaluate(() => { try { window.__truceTestDebug.suppressVictoryForTest(); } catch (_e) { /* brak hooka */ } });

    // (A) jednoosobowa: zapis i wczytanie.
    res.A_before = await veilState(page);
    res.A_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('l3-single'));
    await page.evaluate(() => window.__truceTestDebug.loadForTest('l3-single'));
    await wait(1200);
    res.A_after_load = await veilState(page);

    // (B) hot-seat: drugi człowiek (owner 7, istniejący hak testowy), aktywny ten sam fotel (0).
    res.B_awaiting_before = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState().awaitingFirstPlayerCity);
    const aiCityId = await page.evaluate(() => (window.__cityStateStartUnitsTestDebug.dumpState().cities.find((c) => c.ownerId === 1) || {}).id || null);
    res.B_reassigned_city = aiCityId;
    await page.evaluate((cid) => window.__hotSeatTestDebug.seedSecondSeat(7, cid ? { reassignCityId: cid } : {}), aiCityId);
    res.B_awaiting_after_seed = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState().awaitingFirstPlayerCity);
    res.B_save = await page.evaluate(() => window.__truceTestDebug.saveForTest('l3-hs'));
    await page.evaluate(() => window.__truceTestDebug.loadForTest('l3-hs'));
    await wait(1200);
    res.B_after_load = await veilState(page);
    if (res.B_after_load.hotSeatHandoffOpen || res.B_after_load.domKliknij) {
      await page.screenshot({ path: path.join(OUT, 'l3-1-zaslona-po-wczytaniu.png') });
    }
    res.B_veil_dismissed = null;
    if (res.B_after_load.hotSeatHandoffOpen) {
      const btn = await page.$('text=Kliknij aby kontynuować');
      if (btn) { await btn.click().catch(() => {}); await wait(500); }
      res.B_after_dismiss = await veilState(page);
    }
  } catch (e) {
    res.error = String((e && e.message) || e).slice(0, 800);
  } finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'l3-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 6000));
    await browser.close();
  }
})();
