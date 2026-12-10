'use strict';
/**
 * P3 (r5) — zapis->wczytanie na żywym bundlu kandydata przez istniejący hak __tradeEraSaveLoadTestDebug:
 * oferta handlu AI->gracz (drewno/kamień — hak nie pozwala wstrzyknąć ruda_zelaza bez zmiany gra/) zapisana i wczytana,
 * porównanie dumpTradeOffers przed/po + brak pageerror. Użycie: node p3-saveload.cjs <playwrightDir> <bundleDir> <outDir> [tag]
 */
const fs = require('fs'), path = require('path');
const [pw, bundle, outArg, tag = 'cand'] = process.argv.slice(2);
const out = path.resolve(outArg);
const { chromium } = require(path.join(pw, 'node_modules/playwright'));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.HOTSEAT_CHROME_PATH || '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto('file://' + path.join(bundle, 'index.html') + '?playtest=mapa', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__tradeEraSaveLoadTestDebug && !!window.__eraTestDebug
    && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1, undefined, { timeout: 500000 });
  await wait(500);
  const res = { tag, pageErrors: errs };
  const id = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.pickPeacefulAiOwner());
  res.aiOwner = id;
  await page.evaluate((i) => window.__tradeEraSaveLoadTestDebug.injectLegacyTradeOffers(i, 2, 1), id);
  res.before = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.dumpTradeOffers());
  res.saved = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.quickSave('p3-measure'));
  res.peek = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.peekSlot('p3-measure'));
  let loadErr = null;
  try { await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.loadSlot('p3-measure')); } catch (e) { loadErr = String(e).slice(0, 300); }
  res.loadError = loadErr;
  await wait(1500);
  res.after = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.dumpTradeOffers());
  res.pageErrorsAfter = errs.slice();
  fs.writeFileSync(path.join(out, `p3-saveload-${tag}.json`), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
