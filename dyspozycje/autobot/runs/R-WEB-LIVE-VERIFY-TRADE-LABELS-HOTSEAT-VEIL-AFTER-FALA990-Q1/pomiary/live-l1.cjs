'use strict';
// L1 (r3): lista ofert w prawdziwym oknie negocjacji (audiencja -> „Umowa wymiany surowców", aid 14).
// Bez nowego haka w grze. Używane WYŁĄCZNIE istniejące hooki testowe:
//  - __audienceRelTestDebug.setupThirdParties / getContacts / openAudience / closeAudience,
//  - __dyploMapaOdkrycieTestDebug.prepareContact (kontakt z AI; ta sama funkcja co tools/diplo-live-verify-s2c-s3c.cjs),
//  - __aiTradeWiringTestDebug.setStock (zasób właściciela; ta sama funkcja co tools/measure-ai-trade-offer-frequency.cjs).
// Ścieżki względne do tego pliku; katalog gra/node_modules można podać jako 3. argument.
// Usage: node live-l1.cjs <indexHtmlAbs> <outDirAbs> [gra/node_modules dir]
const path = require('path');
const fs = require('fs');
const INDEX = process.argv[2];
const OUT = process.argv[3];
const GRA_NM = process.argv[4] || path.resolve(__dirname, '../../../../../gra/node_modules');
const { chromium } = require(path.join(GRA_NM, 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PLAYER = 0;
const STOCK_KEYS = ['sol', 'kon', 'zelazo', 'ruda', 'ruda_zelaza', 'ruda_cyny'];

async function btn14(page) {
  return page.evaluate(() => {
    const b = document.querySelector('button[data-aid="14"]');
    return b ? { found: true, disabled: b.disabled, title: (b.getAttribute('title') || '').slice(0, 220) } : { found: false };
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    headless: true, executablePath: '/usr/bin/google-chrome',
    args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const errors = [];
  const res = { pre: {}, owners: {}, stock: {} };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__audienceRelTestDebug && !!window.__eraTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1,
      undefined, { timeout: 900000 });
    await wait(500);
    await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
    res.contactsBefore = await page.evaluate(() => window.__audienceRelTestDebug.getContacts());
    // PRZED kontaktem: stan przycisku 14 dla ownera 1 (przyczyna blokady).
    await page.evaluate(() => window.__audienceRelTestDebug.openAudience(1));
    await wait(800);
    res.pre[1] = await btn14(page);
    await page.evaluate(() => window.__audienceRelTestDebug.closeAudience());
    await wait(300);
    for (const o of [1, 2, 3, 4, 5]) {
      await page.evaluate((x) => window.__dyploMapaOdkrycieTestDebug.prepareContact(x), o);
    }
    res.contactsAfter = await page.evaluate(() => window.__audienceRelTestDebug.getContacts());
    // Zasoby gracza (×N) — istniejący hak setStock.
    for (const k of STOCK_KEYS) {
      res.stock[k] = await page.evaluate(([p, key]) => window.__aiTradeWiringTestDebug.setStock(p, key, 3), [PLAYER, k]);
    }
    let chosen = null;
    for (const o of [1, 2, 3, 4, 5]) {
      await page.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o);
      await wait(800);
      res.owners[o] = await btn14(page);
      if (res.owners[o].found && !res.owners[o].disabled && chosen === null) {
        chosen = o;
        await page.screenshot({ path: path.join(OUT, 'l1-1-audiencja-owner' + o + '.png') });
        break;
      }
      await page.evaluate(() => window.__audienceRelTestDebug.closeAudience());
      await wait(300);
    }
    res.chosenOwner = chosen;
    if (chosen === null) throw new Error('żaden kontakt nie ma aktywnego przycisku 14');
    await page.click('button[data-aid="14"]:not([disabled])');
    await page.waitForSelector('.civ-diplo-basket', { timeout: 30000 });
    await wait(300);
    const resChip = await page.$('.civ-diplo-basket .cdb-chip-typ[data-value="surowiec_ilosc"]');
    if (resChip) await resChip.click();
    await wait(300);
    res.basketResourceChips = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-basket .cdb-chip-resqty'))
      .map((c) => (c.textContent || '').trim()));
    res.bodyLabels = await page.evaluate(() => {
      const t = document.body.innerText || '';
      const hits = [];
      for (const w of ['Sól', 'Koń', 'Żelazo', 'Ruda miedzi', 'Ruda żelaza', 'Ruda cyny', '×0', '×3', 'hex.zloze', 'Płytkie morze', 'Polarny', 'Śnieg']) {
        hits.push({ w, n: t.split(w).length - 1 });
      }
      return hits;
    });
    res.basketText = await page.evaluate(() => (document.querySelector('.civ-diplo-basket')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1500));
    await page.screenshot({ path: path.join(OUT, 'l1-2-koszyk.png') });
  } catch (e) {
    res.error = String((e && e.message) || e).slice(0, 800);
  } finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'l1-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 8000));
    await browser.close();
  }
})();
