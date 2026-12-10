'use strict';
// L2 (r3): zapis -> wczytanie z zasobami Ruda żelaza (klucz ruda_zelaza) i legacy kluczem 'ruda' (miedź).
// Ograniczenie: sprawdzamy stan zasobów gracza przed zapisem i po wczytaniu (istniejący hak
// __aiTradeWiringTestDebug.setStock/stock, ?civTest=1) oraz brak błędów strony. Nie mierzymy
// trwałości otwartej OFERTY w koszyku (brak hooka odczytu koszyka) — to pozostaje NIE ZMIERZONO.
// Usage: node live-l2.cjs <indexHtmlAbs> <outDirAbs> [gra/node_modules dir]
const path = require('path');
const fs = require('fs');
const INDEX = process.argv[2];
const OUT = process.argv[3];
const GRA_NM = process.argv[4] || path.resolve(__dirname, '../../../../../gra/node_modules');
const { chromium } = require(path.join(GRA_NM, 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PLAYER = 0;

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
    await page.waitForFunction(() => !!window.__truceTestDebug && !!window.__aiTradeWiringTestDebug
      && !!window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0,
      undefined, { timeout: 900000 });
    await wait(800);
    res.setStock = {
      ruda_zelaza: await page.evaluate((p) => window.__aiTradeWiringTestDebug.setStock(p, 'ruda_zelaza', 4), PLAYER),
      ruda: await page.evaluate((p) => window.__aiTradeWiringTestDebug.setStock(p, 'ruda', 2), PLAYER),
    };
    res.before = {
      ruda_zelaza: await page.evaluate((p) => window.__aiTradeWiringTestDebug.stock(p, 'ruda_zelaza'), PLAYER),
      ruda: await page.evaluate((p) => window.__aiTradeWiringTestDebug.stock(p, 'ruda'), PLAYER),
    };
    res.saveOk = await page.evaluate(() => window.__truceTestDebug.saveForTest('l2-rudy'));
    // Zmiana zasobu po zapisie, żeby wczytanie miało co przywrócić.
    await page.evaluate((p) => window.__aiTradeWiringTestDebug.setStock(p, 'ruda_zelaza', 0), PLAYER);
    await page.evaluate(() => window.__truceTestDebug.loadForTest('l2-rudy'));
    await wait(1500);
    res.after = {
      ruda_zelaza: await page.evaluate((p) => window.__aiTradeWiringTestDebug.stock(p, 'ruda_zelaza'), PLAYER),
      ruda: await page.evaluate((p) => window.__aiTradeWiringTestDebug.stock(p, 'ruda'), PLAYER),
    };
    res.roundTripOk = res.after.ruda_zelaza === res.before.ruda_zelaza && res.after.ruda === res.before.ruda;
    res.uiTextRudaZelaza = await page.evaluate(() => (document.body.innerText || '').includes('Ruda żelaza'));
  } catch (e) {
    res.error = String((e && e.message) || e).slice(0, 800);
  } finally {
    res.pageErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'l2-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 6000));
    await browser.close();
  }
})();
