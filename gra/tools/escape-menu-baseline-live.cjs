'use strict';
/**
 * escape-menu-baseline-live.cjs — R-WEB-ESCAPE-MENU-BASELINE-Q1 (pomiar na żywo, bez zmian w gra/src).
 * Realny headless Chromium na bundle Vite (?playtest=mapa), zbudowanym do katalogu przekazanego argumentem.
 * Stany: (a) zwykła partia na mapie, Escape; (b) menu pauzy otwarte, Escape;
 * (c) modal zapisu (civ-sl) otwarty z menu, Escape; (d) po porażce i „Wróć na mapę”, Escape.
 * Usage: node tools/escape-menu-baseline-live.cjs <scratchDirAbs> <outJsonAbs> <outDirAbs>
 */
const path = require('path');
const fs = require('fs');
const FALLBACK_CHROME = (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium');
const SCRATCH = process.argv[2];
const OUT = process.argv[3];
const OUT_DIR = process.argv[4];
const OUT_HTML = 'file://' + path.join(SCRATCH, 'index.html') + '?playtest=mapa';
const OVERLAY_LOSE = '#__victory_screen__.vsc-overlay.lose';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchBrowser(chromium) {
  try { return await chromium.launch({ headless: true }); }
  catch (e) {
    return await chromium.launch({
      headless: true, executablePath: FALLBACK_CHROME,
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    });
  }
}

async function gotoPlaytestMapa(page) {
  await page.goto(OUT_HTML, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.civ-hud, .civ-ux-frame, .civ-cs', { timeout: 120000 });
  for (let i = 0; i < 900; i++) {
    if ((await page.locator('text=Tworzenie świata').count()) === 0) break;
    await wait(1000);
  }
  await page.waitForFunction(
    () => !!window.__eraTestDebug && !!window.__defeatTestDebug
      && window.__eraTestDebug.getWorldState().citiesLen > 0
      && window.__eraTestDebug.getWorldState().turn === 1,
    undefined, { timeout: 900000 },
  );
  await page.evaluate(() => window.__defeatTestDebug.setPlayerEraForTest(1));
  await wait(300);
}

async function probe(page) {
  return page.evaluate((ov) => ({
    pauseBox: document.querySelectorAll('.civ-pause-box').length,
    saveDialog: document.querySelectorAll('.civ-sl').length,
    victoryLoseOverlay: document.querySelectorAll(ov).length,
    activeTag: document.activeElement ? document.activeElement.tagName : null,
  }), OVERLAY_LOSE);
}

async function pressEsc(page) {
  await page.keyboard.press('Escape');
  await wait(500);
}

async function endTurnToLose(page) {
  await page.evaluate(() => {
    const cid = window.__defeatTestDebug.ownerCityIds(0)[0];
    window.__defeatTestDebug.captureCityByBarbarians(cid);
  });
  await page.evaluate(() => window.__eraTestDebug.endTurn());
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    if ((await page.locator(OVERLAY_LOSE).count()) > 0) break;
    await wait(200);
  }
  await wait(400);
}

(async () => {
  const { chromium } = require('playwright');
  const result = { rows: [], errors: [] };
  const browser = await launchBrowser(chromium);
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (e) => result.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') result.errors.push('console.error: ' + m.text()); });
  try {
    await gotoPlaytestMapa(page);
    // (a) zwykła partia na mapie, bez okien
    const a0 = await probe(page);
    await pressEsc(page);
    const a1 = await probe(page);
    result.rows.push({ state: 'a: zwykła partia, Escape', before: a0, after: a1, menuOpened: a1.pauseBox > 0 });
    await page.screenshot({ path: path.join(OUT_DIR, 'a-normal-escape.png') }).catch(() => {});

    // (b) menu pauzy otwarte przyciskiem HUD, potem Escape
    await page.locator('[data-act="menu"]').first().click();
    await wait(400);
    const b0 = await probe(page);
    await pressEsc(page);
    const b1 = await probe(page);
    result.rows.push({ state: 'b: menu pauzy otwarte, Escape', before: b0, after: b1, menuClosed: b1.pauseBox === 0 });

    // (c) modal zapisu z menu, potem Escape
    await page.locator('[data-act="menu"]').first().click();
    await wait(400);
    await page.locator('.civ-pause-box [data-act="save"]').first().click();
    await wait(400);
    const c0 = await probe(page);
    await pressEsc(page);
    const c1 = await probe(page);
    result.rows.push({ state: 'c: modal zapisu otwarty, Escape', before: c0, after: c1 });
    await pressEsc(page);
    const c2 = await probe(page);
    result.rows.push({ state: 'c2: drugi Escape po zamknięciu modalu', after: c2, menuOpened: c2.pauseBox > 0 });

    // (d) porażka -> „Wróć na mapę” -> Escape
    await endTurnToLose(page);
    const d0 = await probe(page);
    const back = page.locator('button:has-text("Wróć na mapę")').first();
    if (await back.count()) { await back.click(); await wait(500); }
    const d1 = await probe(page);
    await pressEsc(page);
    const d2 = await probe(page);
    result.rows.push({ state: 'd: po porażce, przed powrotem', before: d0 });
    result.rows.push({ state: 'd: po „Wróć na mapę”', after: d1 });
    result.rows.push({ state: 'd: po powrocie, Escape', before: d1, after: d2, menuOpened: d2.pauseBox > 0 });
    // kontrola: przycisk Menu nadal działa po porażce
    await page.locator('[data-act="menu"]').first().click().catch(() => {});
    await wait(400);
    result.rows.push({ state: 'd-kontrola: przycisk Menu po powrocie', pauseBoxAfterButton: (await probe(page)).pauseBox });
  } catch (e) {
    result.fatal = String((e && e.stack) || e);
  } finally {
    await browser.close().catch(() => {});
    fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
  }
})();
