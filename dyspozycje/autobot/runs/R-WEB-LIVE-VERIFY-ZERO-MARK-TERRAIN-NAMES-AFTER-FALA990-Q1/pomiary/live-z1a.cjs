'use strict';
// Z1a (r3): kontrola pozytywna x0 — AKTYWNY dostep do Konia (stadnina na zlozu konia, postawiona REALNYM applyBuildRequest + koniec tury),
// zapas Konia 0 -> lista dobr audiencji/karta umowy powinna miec "Koń ×0"; zapas 3 -> "×3". Czyta textContent (bez text-transform).
// Usage: node live-z1a.cjs <indexHtmlAbs> <outDirAbs> <gra/node_modules>
const path = require('path'); const fs = require('fs');
const INDEX = process.argv[2], OUT = process.argv[3];
const { chromium } = require(path.join(process.argv[4], 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const errors = []; const res = {};
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__audienceRelTestDebug && !!window.__buildRequestTestDebug && !!window.__aiTradeWiringTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1, undefined, { timeout: 900000 });
    await wait(500);
    await page.evaluate(() => {
      const b = window.__buildRequestTestDebug;
      b.unlockAllTech(); b.setPlayerPracaPool(100000); b.setPlayerEra(3);
    });
    const hexes = await page.evaluate(() => window.__buildRequestTestDebug.findTestHexes());
    res.hexes = hexes;
    const hx = hexes.unworkedHex;
    res.force = await page.evaluate(({ q, r }) => window.__buildRequestTestDebug.forceHorseDeposit(q, r), hx);
    await page.evaluate(({ q, r }) => window.__buildRequestTestDebug.applyBuildRequest({ type: 'buildImprovement', key: 'stadnina', q, r, hexKey: q + ',' + r, kosztPraca: 10, action: 'ulepszenie' }), hx);
    res.layersAfterBuild = await page.evaluate(({ q, r }) => window.__buildRequestTestDebug.getPlacedLayers(q, r), hx);
    res.toast = await page.evaluate(() => window.__buildRequestTestDebug.getToast());
    for (let i = 0; i < 6; i++) {
      const L = await page.evaluate(({ q, r }) => window.__buildRequestTestDebug.getPlacedLayers(q, r), hx);
      if (L.includes('stadnina')) break;
      await page.evaluate(() => window.__eraTestDebug.endTurn());
      await wait(2500);
    }
    res.layersAfterTurns = await page.evaluate(({ q, r }) => window.__buildRequestTestDebug.getPlacedLayers(q, r), hx);
    res.world = await page.evaluate(() => window.__eraTestDebug.getWorldState());
    await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
    for (const o of [1, 2, 3, 4, 5]) await page.evaluate((x) => window.__dyploMapaOdkrycieTestDebug.prepareContact(x), o);
    res.stocks = {};
    for (const stockVal of [0, 3]) {
      await page.evaluate((v) => { window.__aiTradeWiringTestDebug.setStock(0, 'kon', v); window.__aiTradeWiringTestDebug.setStock(0, 'sol', v); }, stockVal);
      res.stocks[stockVal] = await page.evaluate(() => ({ kon: window.__aiTradeWiringTestDebug.stock(0, 'kon'), sol: window.__aiTradeWiringTestDebug.stock(0, 'sol') }));
      let opened = null;
      for (const o of [1, 2, 3, 4, 5]) {
        await page.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o);
        await wait(900);
        const b = await page.evaluate(() => { const bb = document.querySelector('button[data-aid="14"]'); return bb ? !bb.disabled : null; });
        if (b) { opened = o; break; }
        await page.evaluate(() => window.__audienceRelTestDebug.closeAudience()); await wait(300);
      }
      const key = 'v' + stockVal; res[key] = { opened };
      if (opened === null) continue;
      const grab = async () => page.evaluate(() => {
        const t = (document.body.textContent || '').replace(/\s+/g, ' ');
        const m = {}; for (const w of ['Sól ×0', 'Koń ×0', 'Żelazo ×0', 'Sól ×3', 'Koń ×3', 'Żelazo ×3', 'Dobra handlowe']) m[w] = t.split(w).length - 1;
        const re = /(Sól|Koń|Żelazo)[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{0,6}×\d+/g;
        return { counts: m, items: t.match(re) || [] };
      });
      res[key].audience = await grab();
      await page.screenshot({ path: path.join(OUT, 'z1a-' + stockVal + '-audiencja.png') }).catch(() => {});
      await page.click('button[data-aid="14"]:not([disabled])');
      await page.waitForSelector('.civ-diplo-basket', { timeout: 30000 }); await wait(300);
      res[key].basketNoChip = await grab();
      const chip = await page.$('.civ-diplo-basket .cdb-chip-typ[data-value="surowiec_ilosc"]'); if (chip) await chip.click(); await wait(300);
      res[key].basket = await grab();
      res[key].chips = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-basket .cdb-chip-resqty')).map((c) => (c.textContent || '').trim()));
      await page.evaluate(() => window.__audienceRelTestDebug.closeAudience()); await wait(400);
      await page.keyboard.press('Escape'); await wait(300);
    }
  } catch (e) { res.error = String((e && e.message) || e).slice(0, 800); }
  finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'z1a-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 7000));
    await browser.close();
  }
})();
