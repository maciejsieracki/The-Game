'use strict';
/**
 * P2/P3 (r5) — sonda na żywym bundlu (?playtest=mapa): otwiera audiencję AI, zrzuca teksty/selecty,
 * próbuje dojść do listy ofert handlu; P3: zapis->wczytanie przez __tradeEraSaveLoadTestDebug.
 * Użycie: node p2-live-probe.cjs <playwrightDir> <bundleDir> <outDir> [tag]
 */
const fs = require('fs'), path = require('path');
const [pw, bundle, outArg, tag = 'cand'] = process.argv.slice(2);
const out = path.resolve(outArg);
const { chromium } = require(path.join(pw, 'node_modules/playwright'));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.HOTSEAT_CHROME_PATH || '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto('file://' + path.join(bundle, 'index.html') + '?playtest=mapa', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__audienceRelTestDebug && !!window.__eraTestDebug && !!window.__tradeEraSaveLoadTestDebug
    && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__eraTestDebug.getWorldState().turn === 1, undefined, { timeout: 500000 });
  await wait(500);
  const res = { tag, pageErrors: errs };
  res.pick = await page.evaluate(() => window.__tradeEraSaveLoadTestDebug.pickPeacefulAiOwner());
  await page.evaluate((id) => { window.__tradeEraSaveLoadTestDebug.injectLegacyTradeOffers(id, 2, 1); window.__audienceRelTestDebug.openAudience(id); }, res.pick);
  await wait(1500);
  res.buttons = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter(b => b.offsetParent).map(b => (b.textContent || '').trim().slice(0, 40)).slice(0, 80));
  res.selects = await page.evaluate(() => Array.from(document.querySelectorAll('select')).map(s => Array.from(s.options).map(o => o.textContent)));
  await page.screenshot({ path: path.join(out, `p2-live-audiencja-${tag}.png`) });
  // Klik „Umowa wymiany surowców" -> lista ofert; rozwiń „Surowce" (kategorie Dobra handlowe)
  try {
    await page.locator('button:has-text("Umowa wymiany surowców")').first().click({ timeout: 5000 });
    await wait(1500);
    res.afterTradeClick = {
      selects: await page.evaluate(() => Array.from(document.querySelectorAll('select')).map(s => Array.from(s.options).map(o => o.textContent))),
      visibleText: await page.evaluate(() => Array.from(document.querySelectorAll('[class*="dipl"],[class*="nego"],[class*="audience"]')).map(e => (e.innerText || '').slice(0, 600)).filter(Boolean).slice(0, 6)),
    };
    await page.screenshot({ path: path.join(out, `p2-live-handel-${tag}.png`) });
  } catch (e) { res.tradeClickError = String(e).slice(0, 300); }
  try {
    const sur = page.locator('summary:has-text("Surowce"), button:has-text("▸Surowce")').first();
    await sur.click({ timeout: 3000 });
    await wait(800);
    res.afterSurowce = await page.evaluate(() => (document.body.innerText.match(/(Sól|Koń|Żelazo|Ruda[^\n]{0,20})[^\n]{0,20}/g) || []).slice(0, 40));
  } catch (e) { res.surowceError = String(e).slice(0, 200); }
  fs.writeFileSync(path.join(out, `p2-live-probe-${tag}.json`), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
