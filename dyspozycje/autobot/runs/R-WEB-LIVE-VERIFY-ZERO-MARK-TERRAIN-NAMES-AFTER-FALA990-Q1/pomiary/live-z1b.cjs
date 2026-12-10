'use strict';
// Z1b (kontrola pozytywna: scenarioSeed stawia Warzelnię soli w zasięgu miasta = aktywny dostęp do Soli) — zero-stock
// Z1 (zero-stock): zapas 0 vs 3 Soli/Konia/Żelaza w oknie „Umowa wymiany surowców" (aid 14).
// Używa WYŁĄCZNIE istniejących haków testowych (jak live-l1.cjs w R-WEB-LIVE-VERIFY-TRADE-LABELS-...).
// Usage: node live-z1.cjs <indexHtmlAbs> <outDirAbs> <gra/node_modules dir>
const path = require('path');
const fs = require('fs');
const INDEX = process.argv[2];
const OUT = process.argv[3];
const GRA_NM = process.argv[4];
const { chromium } = require(path.join(GRA_NM, 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PLAYER = 0;
const KEYS = ['sol', 'kon', 'zelazo'];

async function btn14(page) {
  return page.evaluate(() => {
    const b = document.querySelector('button[data-aid="14"]');
    return b ? { found: true, disabled: b.disabled } : { found: false };
  });
}

async function measure(page, qty, res) {
  for (const k of KEYS) {
    await page.evaluate(([p, key, q]) => window.__aiTradeWiringTestDebug.setStock(p, key, q), [PLAYER, k, qty]);
  }
  const out = { qty };
  let chosen = null;
  for (const o of [1, 2, 3, 4, 5]) {
    await page.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o);
    await wait(800);
    const b = await btn14(page);
    if (b.found && !b.disabled) { chosen = o; break; }
    await page.evaluate(() => window.__audienceRelTestDebug.closeAudience());
    await wait(300);
  }
  out.owner = chosen;
  if (chosen === null) { out.error = 'brak aktywnego przycisku 14'; res.runs.push(out); return; }
  out.audienceHits = await page.evaluate(() => {
    const t = document.body.innerText || '';
    return ['Sól', 'Koń', 'Żelazo', 'Ruda żelaza', '×0', '×3'].map((w) => ({ w, n: t.split(w).length - 1 }));
  });
  await page.evaluate(() => document.querySelector('button[data-aid="14"]:not([disabled])').click());
  await page.waitForSelector('.civ-diplo-basket', { timeout: 30000 });
  await wait(300);
  const resChip = await page.$('.civ-diplo-basket .cdb-chip-typ[data-value="surowiec_ilosc"]');
  if (resChip) await resChip.click();
  await wait(300);
  out.resChips = await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-basket .cdb-chip-resqty'))
    .map((c) => (c.textContent || '').trim()));
  out.basketText = await page.evaluate(() => (document.querySelector('.civ-diplo-basket')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1200));
  out.bodyHits = await page.evaluate(() => {
    const t = document.body.innerText || '';
    return ['Sól', 'Koń', 'Żelazo', '×0', '×3'].map((w) => ({ w, n: t.split(w).length - 1 }));
  });
  await page.screenshot({ path: path.join(OUT, 'z1b-' + qty + '-koszyk.png') });
  res.runs.push(out);
  await page.evaluate(() => document.querySelectorAll('.civ-diplo-basket, .civ-diplo-basket-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => window.__audienceRelTestDebug.closeAudience()).catch(() => {});
  await wait(300);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    headless: true, executablePath: '/usr/bin/google-chrome',
    args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const errors = [];
  const res = { runs: [] };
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
    for (const o of [1, 2, 3, 4, 5]) {
      await page.evaluate((x) => window.__dyploMapaOdkrycieTestDebug.prepareContact(x), o);
    }
    res.seed = await page.evaluate(() => window.__ledgerTestDebug.scenarioSeed(0));
    await measure(page, 0, res);
    await measure(page, 3, res);
  } catch (e) {
    res.error = String((e && e.message) || e).slice(0, 800);
  } finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'z1b-result.json'), JSON.stringify(res, null, 2));
    console.log(JSON.stringify(res, null, 2).slice(0, 8000));
    await browser.close();
  }
})();
